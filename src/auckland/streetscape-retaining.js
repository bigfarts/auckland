import {apronBanks} from './terrain-apron-banks.js'
import {victoriaBanks,victoriaApron} from './station-victoria-grade.js'
import {serviceBanks} from './terrain-service-ridges.js'
import {wellesleyBanks,wellesleyEdge,wellesleyGrade} from './terrain-wellesley-cut.js'
import {surfaceAt} from './archive.js'
import {originalSummitBank} from './maungakiekie-road.js'
import {installMotorwayBanks} from './terrain-link-walls.js'
import {sealDistance} from './road-footprint.js'
import {nearAlbert} from './streetscape-albert-levels.js'
import {westStreet} from './streetscape-west-road.js'
import {westEdge,westWall} from './streetscape-west.js'
import {junctionBank,junctionFloor} from './streetscape-junction-cut.js'
import {clinicBanks} from './streetscape-eden.js'
import {campusBanks} from './streetscape-princes.js'
import {barrackBanks} from './streetscape-barracks-plan.js'
import {maioroBank,maioroGrade} from './terrain-maioro.js'
import {ballastBank,ballastGrade} from './terrain-ballast.js'
import {kingslandBank,kingslandGrade} from './terrain-kingsland.js'
import {parkingBanks,parkingLine} from './terrain-parking.js'
import {lambieBanks,lambieGrade,lambieWall} from './terrain-lambie.js'
import {lynnBanks,replacesLine,lynnTerrain} from './streetscape-lynn.js'

// A metre-spaced bare-earth grid turns even a vertical wall into a grass
// ramp. OSM retaining lines locate the break. Estimate each intact grade
// independently from the survey, preserving the surveyed height away from
// it. Use the same break for walking, footings and terrain triangulation.
const radius=3.35
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>t<0?0:t>1?1:t
const cell=(x,z)=>Math.floor(x/20)*32768+Math.floor(z/20)

function clear(world,x,z,tx,tz){
  if(nearAlbert(x,z,5)||x> -570&&x<245&&z> -365&&z<234)return false
  for(const r of world.segments(x,z)){
    const {k,flags}=r
    if(flags&6||k>14&&k!==16&&k!==17&&k!==21)continue
    const parallel=Math.abs(tx*r.tx+tz*r.tz)>.79
    const margin=k<10||k===16?r.half+.18:parallel?.55:r.half+.23
    const dx=x-r.ax,dz=z-r.az
    const u=Math.max(0,Math.min(r.len,dx*r.tx+dz*r.tz))
    if((dx-u*r.tx)**2+(dz-u*r.tz)**2<margin*margin)return false
  }
  return sealDistance(world,x,z,.36)>.215
}

function stations(s,p){
  const out=[]
  let u=0
  for(let i=2;i<p.length;i+=2){
    const dx=(p[i]-p[i-2])*.1,dz=(p[i+1]-p[i-1])*.1
    const l=Math.hypot(dx,dz)
    if(l<.05)continue
    // A tiny common bias keeps lines snapped to 100 mm survey coordinates
    // away from grid-vertex degeneracies. Both blocks use the same bias.
    const x=s.x+p[i-2]*.1+.00217,z=s.z+p[i-1]*.1+.00073
    const count=Math.ceil(l/1.48)
    for(let j=out.length?1:0;j<=count;j++){
      const t=j/count
      out.push({x:x+dx*t,z:z+dz*t,u:u+l*t})
    }
    u+=l
  }
  return out
}

// Only add fall protection beside an elevated public route. A mapped
// fence or rail already occupying this edge takes priority.
function guard(world,s,x,z,nx,nz){
  const lane=world.roadAt(x+nx*1.29,z+nz*1.29,3,r=>!(r.flags&6)&&r.k>=3&&r.k<=13)
  if(!lane||(lane.x-x)*nx+(lane.z-z)*nz<.67)return false
  if(world.blocked(x+nx*.12,z+nz*.12,.213))return false
  for(const [k,,,p] of s.l){
    if(k!==4&&k!==5&&k!==8&&k!==10)continue
    for(let i=2;i<p.length;i+=2){
      const dx=(p[i]-p[i-2])*.1,dz=(p[i+1]-p[i-1])*.1
      const u=x-s.x-p[i-2]*.1,v=z-s.z-p[i-1]*.1
      const t=clamp((u*dx+v*dz)/Math.max(.01,dx*dx+dz*dz))
      if((u-t*dx)**2+(v-t*dz)**2<1.43)return false
    }
  }
  return true
}

function wall(world,s,spec,path,put){
  const row=stations(s,path)
  if(row.length<4)return
  if(westEdge(s,path)&&world.motorways?.routes.has(119020523))return westWall(world.motorways,row,put)
  for(let i=0;i<row.length;i++){
    const p=row[i],a=row[i-1]||p,c=row[i+1]||p
    const {x,z}=p
    p.raw=surfaceAt(s,x,z)
    p.strength=0
    p.hi=p.lo=p.raw
    if(!i||i+1===row.length||x<s.x+3.6||x>s.x+1196.4||z<s.z+3.6||z>s.z+1196.4)continue
    const dx=c.x-a.x,dz=c.z-a.z,l=Math.hypot(dx,dz)
    if(l<.65*(c.u-a.u))continue
    const nx=dz/l,nz=-dx/l
    const sample=r=>surfaceAt(s,x+nx*r,z+nz*r)
    const r=sample(-1.4),f=sample(1.4)
    if(Math.abs(f-r)<.285)continue
    // A slight inward bias leaves genuinely sloping banks sloped. Broader
    // sampling on the tall cuts catches smeared or offset tops and toes.
    const spread=1.83+.82*ease((Math.abs(f-r)-.48)/2.01)
    const lower=sample(-spread),upper=sample(spread)
    const left=lower+.23*(r-lower),right=upper+.23*(f-upper)
    if((right-left)*(f-r)<.154||Math.min(left,right,p.raw)<.61)continue
    if(!clear(world,x,z,dx/l,dz/l))continue
    p.sign=Math.sign(right-left)
    p.hi=Math.max(left,right)
    p.lo=Math.min(left,right)
    p.strength=ease((p.hi-p.lo-.43)/.51)
  }
  // Do not drag a shelf through a driveway, a path crossing or the end
  // of the recorded alignment. Fade into the ordinary grade at each end.
  const profile=row.map((p,i)=>{
    const a=row[i-1],c=row[i+1]
    if(!p.strength||a.sign!==p.sign&&c.sign!==p.sign)return {...p,hi:p.raw,lo:p.raw,strength:0}
    const valid=v=>v.sign===p.sign&&v.strength>.1
    const av=valid(a)?a:p,cv=valid(c)?c:p
    const strength=p.strength*(valid(a)?1:.52)*(valid(c)?1:.52)
    return {...p,strength,hi:p.hi+.223*(av.hi+cv.hi-2*p.hi),
      lo:p.lo+.223*(av.lo+cv.lo-2*p.lo)}
  })
  for(let i=1;i<profile.length;i++){
    const a=profile[i-1],b=profile[i]
    if(!(a.strength||b.strength)||a.strength&&b.strength&&a.sign!==b.sign)continue
    const len=b.u-a.u,dx=b.x-a.x,dz=b.z-a.z
    const sign=a.strength?a.sign:b.sign
    const nx=sign*dz/len,nz=-sign*dx/len
    const rail=Math.max(a.hi-a.lo,b.hi-b.lo)>.93&&guard(world,s,(a.x+b.x)*.5,(a.z+b.z)*.5,nx,nz)
    put({a,b,len,dx,dz,nx,nz,spec,guard:rail})
  }
}

export function retainingIndex(world,s){
  if(!s)return null
  if(s.retaining!==undefined)return s.retaining
  let index=null
  const put=e=>{
    if(!index)index={grid:new Map(),edges:[]}
    index.edges.push(e)
    const {a,b}=e
    const range=e.upperWalk?5.113:e.west?7.32:e.spec==='ramp'?5.55:e.spec==='abutment'?4.7:radius
    if(e.upperWalk)index.walkRadius=range
    if(e.apron)index.apronWalk=true
    for(let i=Math.floor((Math.min(a.x,b.x)-range)/20);i<=Math.floor((Math.max(a.x,b.x)+range)/20);i++){
      for(let j=Math.floor((Math.min(a.z,b.z)-range)/20);j<=Math.floor((Math.max(a.z,b.z)+range)/20);j++){
        const key=i*32768+j
        if(!index.grid.has(key))index.grid.set(key,[])
        index.grid.get(key).push(e)
      }
    }
  }
  if(s.i===-2&&s.j===-7||s.i===-3&&s.j===-9||s.i===2&&s.j===-4)serviceBanks(s,put,(x,z)=>sealDistance(world,x,z,4))
  if(s.i===-2&&s.j===-7)apronBanks(s,put)
  installMotorwayBanks(world.motorways,s,put)
  if(s.i===0&&s.j===0)junctionBank(world.motorways,s,put)
  if(s.i===-1&&s.j===2)clinicBanks(put)
  const university=s.i===1&&s.j===-1
  const parking=university||s.i===0&&s.j===-1
  if(parking)parkingBanks(s,put)
  if(university){
    campusBanks(put)
    barrackBanks(put)
    wellesleyBanks(put)
  }
  if(s.i===-3&&s.j===2)ballastBank(put)
  if(s.i===-1&&s.j===1)kingslandBank(put)
  if(s.i===-3&&s.j===4)maioroBank(put)
  const lambie=s.j===12&&(s.i===8||s.i===9)
  if(lambie)lambieBanks(put)
  const lynn=s.j===4&&(s.i===-6||s.i===-5)
  if(lynn)lynnBanks(s,put)
  for(const [k,,spec,path] of s.l||[]){
    if(k!==6||spec==='Bluestone Wall'||lynn&&replacesLine(s,path))continue
    if(originalSummitBank(s,path))continue
    if(lambie&&lambieWall(s,path))continue
    if(parking&&parkingLine(s,path))continue
    if(university&&victoriaBanks(path,put))continue
    if(university&&path.length===4&&wellesleyEdge(s.x+(path[0]+path[2])*.05,s.z+(path[1]+path[3])*.05))continue
    wall(world,s,spec,path,put)
  }
  return s.retaining=index
}

export function cutAt(index,x,z,range=radius){
  const items=index?.grid.get(cell(x,z))
  if(!items)return null
  let best=range*range,e=null,t=0
  for(const q of items){
    const dx=x-q.a.x,dz=z-q.a.z
    const v=clamp((dx*q.dx+dz*q.dz)/(q.len*q.len))
    const d=(dx-v*q.dx)**2+(dz-v*q.dz)**2
    if(d>=best)continue
    best=d;e=q;t=v
  }
  if(!e)return null
  const upper=(x-e.a.x)*e.nx+(z-e.a.z)*e.nz>=0
  return {e,t,d:Math.sqrt(best),upper}
}
export function nearCut(world,x,z,r){
  return cutAt(retainingIndex(world,world.at(x,z)),x,z,r)
}

export function shelf(e,t,upper,original,d=0){
  // A return at an opening must not extend either ledge across the
  // stair connecting those two grades.
  if(e.stairEnd&&d>0)return original
  const {a,b}=e
  if(e.spec==='victoria'){
    // A separate stone walk sits over the centre of the cut. Keep its
    // bed continuous without pulling down the cycleway on either side.
    if(!upper)return mix(a.lo,b.lo,t)
    if(!e.portal){
      const along=(a.hi>b.hi?t:1-t)*e.len
      const w=mix(ease((radius-d)/2.37),ease((1.21-d)/.89),ease(along/2))
      return mix(original,mix(a.hi,b.hi,t),w)
    }
  }
  if(e.apron){
    // Taper sooner on the high side. The stair on the upper lawn
    // already has measured ground under both sides of its threshold.
    const fade=upper?ease((.481-d)/.366):ease((1.14-d)/.81)
    const w=mix(a.strength,b.strength,t)*fade
    return mix(original,upper?mix(a.hi,b.hi,t):mix(a.lo,b.lo,t),w)
  }
  const ramp=e.spec==='ramp'
  if(e.upperWalk){
    if(!upper){
      const w=mix(a.strength,b.strength,t)*(e.lowSeal?ease((4.128-d)/1.076):ease((5.113-d)/2.065))
      return mix(original,mix(a.lo,b.lo,t)+e.camber*d,w)
    }
    const w=mix(a.strength,b.strength,t)*ease((mix(a.reach,b.reach,t)-d)/.372)
    return mix(original,mix(a.hi,b.hi,t)+e.fall*d,w)
  }
  const falloff=ramp?(upper?ease((1.69-d)/1.4):ease((5.55-d)/3.53)):e.west?(upper?ease((5.6-d)/3.35):ease((7.32-d)/2.44)):
    e.spec==='abutment'?(upper?ease((4.7-d)/3.52):ease((4.7-d)/2.83)):
    e.clinic?ease((1.83-d)/.91):ease((radius-d)/2.37)
  const w=mix(a.strength,b.strength,t)*falloff
  const y=upper?mix(a.hi,b.hi,t):mix(a.lo,b.lo,t)-(ramp?.163*d:0)
  return mix(original,y,w)
}
export function retainedTerrain(world,s,x,z,h){
  const index=retainingIndex(world,s)
  if(!index)return h
  if(s.i===1&&s.j===-1)h=wellesleyGrade(x,z,h)
  if(s.junctionRows)h=junctionFloor(s,x,z,h)
  if(s.i===-3&&s.j===2)h=ballastGrade(x,z,h)
  if(s.i===-1&&s.j===1)h=kingslandGrade(x,z,h)
  if(s.i===-3&&s.j===4)h=maioroGrade(x,z,h)
  if(s.j===12&&(s.i===8||s.i===9))h=lambieGrade(x,z,h)
  if(s.j===4&&(s.i===-6||s.i===-5))h=lynnTerrain(x,z,h)
  const q=cutAt(index,x,z,s.i===0&&s.j===0?7.32:index.walkRadius||radius)
  if(!s.i&&!s.j&&(!q||q.e.west&&q.upper))h=westStreet(x,z,h)
  if(q&&!q.e.lynn&&!q.e.wellesley)h=shelf(q.e,q.t,q.upper,h,q.d)
  return s.i===1&&s.j===-1?victoriaApron(x,z,h):h
}
