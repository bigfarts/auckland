// node scripts/auckland/parking-lines.mjs [--check]
// Reconcile AT loading areas and parallel mobility spaces with the actual
// kerb in the walking mesh. Source coordinates are rounded decimetres.
// Offline so an unconfirmed or obstructed bay can be left out altogether.
import {writeFileSync,readFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {usableRoad,vehicleAccess,accessPaths} from '../../src/auckland/streetscape-access.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {markings} from '../../src/auckland/streetscape-markings.js'
import {trackNear} from '../../src/auckland/streetscape-track-grade.js'
import {nearSegment} from '../../src/auckland/world.js'

function bayBox(ring){
  // Minimum area enclosing rectangle of each survey loading polygon.
  let best,area=0
  for(let i=2;i<ring.length;i+=2){
    const ax=ring[i-2],az=ring[i-1],dx=ring[i]-ax,dz=ring[i+1]-az
    area+=ax*dz-az*dx
    const len=Math.hypot(dx,dz)
    if(len<4)continue
    const tx=dx/len,tz=dz/len
    let lo=0,hi=0,min=0,max=0
    for(let j=0;j<ring.length;j+=2){
      const x=ring[j]-ax,z=ring[j+1]-az,u=x*tx+z*tz,v=x*tz-z*tx
      lo=Math.min(lo,u);hi=Math.max(hi,u)
      min=Math.min(min,v);max=Math.max(max,v)
    }
    const a=(hi-lo)*.1,b=(max-min)*.1
    if(best&&best.area<=a*b)continue
    const u=(lo+hi)*.05,v=(min+max)*.05
    best={x:.1*ax+u*tx+v*tz,z:.1*az+u*tz-v*tx,tx:a>b?tx:tz,tz:a>b?tz:-tx,
      width:Math.min(a,b),length:Math.max(a,b),area:a*b}
  }
  if(!best||best.area===0)return
  return {...best,ratio:Math.abs(area)*.005/best.area}
}

const {world,area}=district(),transport=world.transport
const failed={},rows=[]
const W=(x,z,radius=6)=>sealDistance(world,x,z,radius)
const walkable=r=>usableRoad(r)&&r.name&&!(r.flags&64)&&r.k>=3&&r.speed<=65
const skip=name=>{failed[name]=(failed[name]||0)+1}

function target(p){
  const {x,z,spaces}=p
  if(!isFinite(x+z)||!spaces&&(p.width<1.568||p.width>4.178||p.length<4.2||p.length>44.1||p.ratio<.786))return skip('shape')
  area(x,z,135)
  const near=world.roadAt(x,z,15,walkable,true)
  if(!near||Math.abs(near.side)<2.28||near.d-Math.abs(near.side)>.65)return skip('road')
  const r=near.road,side=Math.sign(near.side)
  const ax=r.tx*side,az=r.tz*side
  if(!spaces&&Math.abs(ax*p.tx+az*p.tz)<.936)return skip('crosswise')
  if(world.motorways?.ids.has(r.id))return skip('motorway')
  const initial=W(x,z)
  if(initial>(spaces?1.24:1.05)||initial<(spaces?-3.527:-3.242))return skip('offset')
  const length=spaces?6.381*spaces:p.length
  const half=length*.5
  const m=Math.ceil(half/.741)
  let norm=0,sum=0,sq=0
  const samples=[]
  // Signed distances on the kerb normal converge rapidly to the edge.
  // A flare, median or side street can take this search off the footway.
  for(let i=-m;i<=m;i++){
    const t=half*i/m
    const u=x+t*ax,v=z+t*az
    let h=-initial
    for(let j=0;j<3;j++)h-=W(u+az*h,v-ax*h,2.51)
    if(Math.abs(h+initial)>1.27||Math.abs(W(u+az*h,v-ax*h,.35))>.039)return skip('flare')
    sum+=h;norm+=t*h;sq+=t*t
    samples.push([t,h])
  }
  const delta=sum/samples.length,rate=norm/sq
  if(Math.abs(rate)>.257||samples.some(([t,h])=>Math.abs(h-delta-t*rate)>.289))return skip('curved')
  const dist=Math.hypot(1,rate)
  const tx=(ax+az*rate)/dist,tz=(az-ax*rate)/dist,nx=tz,nz=-tx
  const u=x+az*delta,v=z-ax*delta
  const project=(t,d)=>[u+tx*t-nx*d,v+tz*t-nz*d]
  const roadWidth=Math.abs(near.side)+delta
  const divided=r.flags&1
  const clearance=divided?(r.lanes-1)*1.53+1.1:r.lanes>3?5.93:r.lanes===3?2.892:2.522
  const width=Math.min(2.78,Math.max(2.134,p.width||2.42),roadWidth-clearance)
  if(width<2.02)return skip('narrow')
  for(let i=-m;i<=m;i++){
    const t=half*i/m
    const rim=W(...project(t,.345),1.14)
    if(rim>-.096||rim<-.708||W(...project(t,width),3.48)>-1.894)return skip('island')
  }
  const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  // Segregated bikeways and flush tram rails stand above the paint
  // texture. Leave out a bay if the current street section cannot
  // accommodate the surveyed berth without obstructing either one.
  const paths=[...world.segments(x,z,half+18)].filter(e=>!(e.flags&6)&&
    (e.flags&16384||/cycleway|cycle track/i.test(e.name)))
  for(let i=-m;i<=m;i++){
    const t=half*i/m
    for(const d of [.18,width*.5,width]){
      const [a,c]=project(t,d)
      if(trackNear(world,a,c,1.277))return skip('rail')
      for(const e of paths)if(nearSegment(a,c,e.ax,e.az,e.bx,e.bz)<
        (Math.max(1.264,e.half)+.273)**2)return skip('bikeway')
    }
  }
  const {places,stops}=markings(b)
  function overlaps(q,radius,across=radius){
    const dx=q.x-u,dz=q.z-v
    return Math.abs(dx*tx+dz*tz)<half+radius&&Math.abs(dx*nx+dz*nz+width*.5)<width*.5+across
  }
  if(places.some(q=>overlaps(q,3.487,2.91)))return skip('crossing')
  if(stops.some(q=>{
    const along=(q.kerbX-u)*tx+(q.kerbZ-v)*tz
    const dot=q.tx*tx+q.tz*tz
    const gap=Math.abs((q.kerbX-u)*nx+(q.kerbZ-v)*nz)
    if(gap>3.143||Math.abs(dot)<.86)return false
    return Math.abs(along-7.5*dot)<half+8.5
  }))return skip('stop')
  const access=accessPaths(b,36)
  const arms=[]
  for(const e of world.segments(x,z,half+16)){
    if(vehicleAccess(e))access.push(e)
    else if(usableRoad(e)&&e.id!==r.id&&Math.abs(tx*e.tx+tz*e.tz)<.88)arms.push(e)
  }
  for(const e of arms.concat(access))for(let i=-m;i<=m;i++){
    const t=half*i/m
    const [a,c]=project(t,width*.5)
    if(nearSegment(a,c,e.ax,e.az,e.bx,e.bz)<(e.half+1.045)**2)return skip(arms.includes(e)?'junction':'drive')
  }
  rows.push({u,v,tx,tz,length,width,spaces:spaces||0})
}
const loads=transport.zones.filter(([kind])=>kind==='loading').map(([,q])=>bayBox(q))
const acc=transport.mobility.at(0,0,100000).filter(p=>p.type.includes('Parallel Parking')&&!p.type.includes('Car Park'))
for(const p of acc.concat(loads))if(p)target(p)

// Checked on the 7.5 cm LINZ 2024–25 urban orthophotos. Keyed by
// fitted kerb midpoint (dm) so replacement footprints don't inherit
// old markings. Offsets to verified road letters are in centimetres.
// Omit conflicting cycle lanes, crossings, stop boxes and former bays.
const checked={
  '-87175,-17808':'ends','-85937,88939':'ends','-60013,56044':'ends','-44411,73210':'ends',
  '-44225,74279':'ends','-6818,-7428':'ends','-1803,35478':'ends','-1053,26089':'ends',
  '1511,-158555':'ends','9533,29698':'ends','12263,-4014':'ends','21051,-77569':'ends',
  '28199,1266':'ends','30242,74770':'ends','43214,-28518':'ends','82119,100675':'ends',
  '96068,129485':'ends','126361,185237':'ends','128988,176094':'ends','129108,387288':'ends',
  '129097,387400':'ends','131800,384548':'ends','140870,50745':'ends','159533,45046':'ends',
  '162489,235907':'ends','166126,230754':'ends','166349,230949':'ends','167382,231541':'ends',
  '167280,232774':'ends','167040,232119':'omit','167393,232775':'ends','167768,233658':'ends',
  '167696,234897':'ends','168483,232931':'ends','168125,234042':'ends','169345,233143':'ends',
  '169570,234783':'ends','172300,271817':'ends','233367,-77594':'ends','-264086,-202971':'hatch',
  '-45431,-301972':'hatch','3179,2379':'hatch','15114,-11068':'hatch','75187,-7840':'hatch',
  '161670,45133':'hatch','169028,237222':'hatch','7078,10963':['LZ5',-60],'22514,8711':['LZ5',-135],
  '24175,16131':['LZ5',-570],'24642,13775':'omit','24429,12586':['LZ5',-465],'23326,11866':['LZ5',-225],
  '27155,-931':['LZ5',35],'26341,-2643':['LZ5',0],'18783,-13343':['LZ5',-150],'14852,-11157':['LZ5',-195],
  '16867,-10351':['LZ5',-480],'17251,-10441':['LZ5',-705],'6943,-12671':['LZ5',-337],'8654,-13581':['LZ5',-307],
  '8488,-10069':['LZ5',-637],'6711,-8232':['full',0],'16542,-14159':['LZ15',-337],'16052,-14326':['LZ15',-345],
  '13015,-2984':'omit','13301,-6526':'omit','80645,96887':'omit','99473,131514':'omit',
  '164528,230436':'omit','11091,1796':'omit','13182,-6549':'omit','13283,-6477':'omit',
  '8679,10213':'omit','21540,9457':'omit','22230,12772':'omit','23417,11924':'omit',
  '25379,11101':'omit','41163,27422':'omit','26079,-3182':'omit','16737,-13849':'omit',
  '19654,-9121':'omit','14129,-9537':'omit','13927,-8764':'omit','13612,-7703':'omit',
  '10883,-7086':'omit','3984,-15900':'omit','5987,-17637':'omit','6204,-17560':'omit',
  '6412,-17487':'omit','6616,-17416':'omit','6846,-17207':'omit','7038,-17139':'omit',
  '7470,-17114':'omit','9582,-13259':'omit','6370,1611':'omit','17314,-3601':'omit',
  '19396,-5883':'omit','11886,-3032':'omit','-2023,397':'omit','10520,19334':'omit',
  '20370,-9526':'omit','3113,2310':'omit','12303,-4123':'omit','4512,-15028':'omit',
  '5921,-16328':'omit','21989,-3827':'omit','426,5314':'omit','659,5272':'omit',
  '-1543,7395':'omit','95582,126333':'omit','42788,27662':'omit','18169,6569':'omit',
  '18598,-5132':'omit','-44265,73614':'ends'
}
const loc=new URL('../../src/auckland/streetscape-bays-data.js',import.meta.url)
const data=[]
const fitted=[]
for(const p of rows){
  const {u,v,tx,tz,length,width,spaces}=p
  const measure=checked[Math.round(u*10)+','+Math.round(v*10)]
  if(measure==='omit'){skip('review');continue}
  // A pair of restrictions can refer to the same bay at different
  // times. Keep a single outline and give the mobility stencil priority.
  if(fitted.some(q=>{
    const x=u-q.u,z=v-q.v
    return Math.abs(x*tz-z*tx)<Math.max(q.width,width)+.106&&
      Math.abs(x*tx+z*tz)<(length+q.length)*.5+.231
  }))continue
  const code=Array.isArray(measure)?measure[0]:measure||''
  const shift=Array.isArray(measure)?measure[1]:0
  const row=[Math.round(u*100),Math.round(v*100),Math.round(Math.atan2(tz,tx)*1e5),
    Math.round(length*100),Math.round(width*100),spaces,code]
  if(shift)row.push(shift)
  data.push(JSON.stringify(row))
  fitted.push({...p,code,shift})
}
const output='// AT loading zones and mobility spaces. Generated by parking-lines.mjs.\n'+
  '// Kerb midpoint (cm), heading (1e-5 rad), length and width (cm),\n'+
  '// mobility space count, marking type and optional offset along kerb (cm).\n'+
  'export default [\n  '+data.join(',\n  ')+'\n]\n'
if(process.argv.includes('--check')){
  if(readFileSync(loc,'utf8')!==output)throw Error('Parking survey changed')
}else writeFileSync(loc,output)
console.log({excluded:failed,loading:fitted.filter(r=>!r.spaces).length,accessible:fitted.filter(r=>r.spaces).length,
  stencils:fitted.reduce((a,b)=>a+b.spaces,0),letters:fitted.filter(r=>r.code==='full'||r.code.startsWith('LZ')).length})
