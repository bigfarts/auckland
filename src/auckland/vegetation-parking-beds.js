// A surveyed trunk can fall inside a single broad car park polygon.
// Use the measured gaps between the heads of opposing stalls as the
// primary guide, then the parking aisle. Never move the trunk or add
// trees to make a regular row. Kerb and planting details are inferred.
// Reference checks include LINZ 2024–25 BB32_1000_0824, BA31_1000_1743.
import {parkingSurface} from './parking-surface.js'
import {stripAt,stripsIn} from './vegetation-parking-strips.js'
export {parkingDistance,parkingOutline} from './vegetation-parking-strips.js'
import {within,pathBounds,nearSegment,clamp} from './world.js'
import {District} from './batch.js'
import {PlantingSite,resolvedTrees} from './vegetation-sites.js'
import {trunkSize} from './vegetation-species.js'
import {measuredStems} from './vegetation-measured.js'
import {recoverStems} from './vegetation-recovery.js'
import {registeredPalms,palmPeak} from './vegetation-palms.js'

const indices=new WeakMap()
const none={empty:true}
const id=(x,z)=>Math.floor(x/60)*65536+Math.floor(z/60)
function index(s){
  if(indices.has(s))return indices.get(s)
  const {areas,aisles,sites}=parkingSurface(s)
  const bins=new Map()
  function add(p,k,holes){
    const a=pathBounds(p,.1,s.x,s.z)
    if(k===1&&(a.c-a.a)*(a.d-a.b)<38)return
    const item={...a,p,holes}
    if(k===2){
      // Orient the row along the short edges. Keep a common sign for
      // adjacent ways drawn in opposite directions.
      const n=(p[0]-p[2])**2+(p[1]-p[3])**2<(p[4]-p[2])**2+(p[5]-p[3])**2?0:2
      const x=p[n+2]-p[n],z=p[n+3]-p[n+1],l=Math.hypot(x,z)
      if(l<16)return
      item.tx=x/l;item.tz=z/l
    }
    const pad=k===2?8:5.48
    for(let i=Math.floor((a.a-pad)/60);i<=Math.floor((a.c+pad)/60);i++){
      for(let j=Math.floor((a.b-pad)/60);j<=Math.floor((a.d+pad)/60);j++){
        const key=i*65536+j
        if(!bins.has(key))bins.set(key,{lots:[],stalls:[]})
        const b=bins.get(key)
        if(k===2)b.stalls.push(item)
        else b.lots.push(item)
      }
    }
  }
  for(let i=0;i<areas.length;i++)if(areas[i])add(s.a[i][2],areas[i])
  for(const [,,p,holes] of sites)add(p,1,holes)
  const drives=new Set()
  for(let i=0;i<aisles.length;i++)if(aisles[i])drives.add(s.r[i][0])
  const record=bins.size?{bins,drives,cache:new Map()}:none
  indices.set(s,record)
  return record
}

function contains(s,a,x,z){
  if(x<a.a||x>a.c||z<a.b||z>a.d)return false
  const u=x-s.x,v=z-s.z
  return within(a.p,u,v,.1)&&!a.holes?.some(h=>within(h,u,v,.1))
}
function bayFrame(s,p,x,z){
  const {tx,tz}=p
  let u=0,v=0,length=0,width=0
  const points=p.p
  for(let j=0;j<8;j+=2){
    const a=s.x+points[j]*.1-x,c=s.z+points[j+1]*.1-z
    const dx=(points[(j+2)%8]-points[j])*.1,dz=(points[(j+3)%8]-points[j+1])*.1
    u+=a*tx+c*tz;v+=c*tx-a*tz
    length=Math.max(length,Math.abs(dx*tx+dz*tz))
    width=Math.max(width,Math.abs(dz*tx-dx*tz))
  }
  u*=.25;v*=.25
  const d=Math.hypot(Math.max(0,Math.abs(u)-length*.5),Math.max(0,Math.abs(v)-width*.5))
  return {tx,tz,u,v,d,length,width}
}

// Resolve measured offsets from the *inner* ends of the two stalls,
// separately from the stripe positions. An occasional mapped stall
// extends across a tree. The well takes precedence over that end only.
function frame(s,bin,t,routes,drives){
  const {x,z}=t
  const bays=[]
  for(const p of bin.stalls){
    if(Math.abs(x-p.x)>8||Math.abs(z-p.z)>8)continue
    const a=bayFrame(s,p,x,z)
    if(a.d<5.21)bays.push(a)
  }
  if(bays.length){
    const first=bays.reduce((a,b)=>a.d<=b.d?a:b)
    const {tx,tz}=first
    let left=-Infinity,right=Infinity
    for(const p of bays){
      const dot=p.tx*tx+p.tz*tz
      if(Math.abs(dot)<.947||Math.abs(p.u)>p.length*.5+1.47)continue
      const v=dot<0?-p.v:p.v
      if(v<0)left=Math.max(left,v+.5*p.width)
      else right=Math.min(right,v-.5*p.width)
    }
    const gap=right-left
    if(gap<3.846&&gap>.734&&left<.516&&right>-.516){
      return {tx,tz,pair:true,width:gap,offset:(left+right)*.5}
    }
    return {tx,tz,stall:first.d<.531}
  }
  let d=11.76,nearest
  for(const a of routes){
    if(!drives.has(a.id))continue
    const gap=Math.sqrt(nearSegment(x,z,a.ax,a.az,a.bx,a.bz))-a.half
    if(gap<d){d=gap;nearest=a}
  }
  if(nearest)return {tx:nearest.tx,tz:nearest.tz}
}

function eligible(t){
  return t.h>=3.08&&!t.wet&&!t.inferred&&!t.infill&&!t.grove&&!t.deck&&!t.mast&&
    !t.market&&!t.well&&!t.street&&!t.station&&!t.campus&&!t.bankRoot&&t.pit===undefined&&
    (!t.reference||t.direct||t.tagged)&&trunkSize(t)>0
}
function offer(site,t,s,bin,lot,drives){
  const world=site.world
  const {x,z,key}=t
  const routes=Array.from(world.segments(x,z,15)).filter(p=>!(p.flags&6))
  const fit=frame(s,bin,t,routes,drives)
  if(!fit)return
  const {tx,tz,stall,pair}=fit
  const radius=clamp(trunkSize(t)*Math.max(t.rx,t.rz)*.655,.145,.793)
  const minimum=Math.max(.562,.312+radius)
  // Separate surveyed neighbours. Do this against original observations
  // too, including a tree owned by the block on the far side of a seam.
  let reach=4.8
  function avoid(p){
    if(key!==p.key)reach=Math.min(reach,Math.hypot(p.x-x,p.z-z)*.47)
  }
  for(const p of world.trees(x,z,6))if(!palmPeak(p)&&p.h>2.83)avoid(p)
  for(const p of registeredPalms({cx:x,cz:z,region:world},6))avoid(p)
  const a=pair?clamp(fit.width*.5-.043,.627,1.163):stall?.751:.976
  const w=Math.min(reach*Math.SQRT1_2,Math.max(minimum+.117,a))
  const long=pair?1.953:stall?1.018:1.463
  let l=Math.max(w,Math.min(long,Math.sqrt(Math.max(0,reach*reach-w*w))))
  const y=world.terrain(x,z)
  if(y<.7||w<minimum)return
  const room=(u,v)=>{
    const px=x+tx*u-tz*v,pz=z+tz*u+tx*v
    if(!contains(s,lot,px,pz)||Math.abs(world.terrain(px,pz)-y)>.251)return false
    if(!site.clear(px,pz,.187,.364)||stripAt(px,pz,.193))return false
    return true
  }
  // Work from the measured size down to a single trunk collar. Probe
  // corners and edges, so a narrow path or a small turn can cut a hole.
  for(let i=0;i<4;i++){
    const width=Math.max(minimum,w*(1-i*.141))
    const length=Math.max(width,l)
    // Account for an off-centre well too. Each corner must stay on
    // this side of the midpoint between neighbouring trunk centres.
    const shift=Math.max(0,Math.min(width-minimum,Math.sqrt(Math.max(0,reach*reach-length*length))-width))
    const offset=pair?clamp(fit.offset,-shift,shift):0
    l*=.818
    const corner=Math.min(.448,width*.391)
    const end=length-.296*corner,side=width-.296*corner
    if(!room(0,0)||!room(0,offset-width)||!room(0,offset+width))continue
    if(!room(-length,offset)||!room(length,offset))continue
    if(!room(-end,offset-side)||!room(-end,offset+side)||
      !room(end,offset-side)||!room(end,offset+side))continue
    return {key,x:x-tz*offset,z:z+tx*offset,tx,tz,width:width*2,length:length*2,
      corner,stemX:x,stemZ:z,radius,pair:!!pair}
  }
}

export function treeBed(site,t){
  if(!eligible(t))return
  const {x,z,key}=t
  const strip=stripAt(x,z,.039)
  if(strip)return strip
  const s=site.world.at(x,z)
  if(!s)return
  const bins=index(s)
  const bin=bins.bins?.get(id(x,z))
  if(!bin?.lots.length)return
  const prior=bins.cache.get(key)
  if(prior&&Math.abs(prior.x-x)+Math.abs(prior.z-z)<.01)return prior.bed
  const lot=bin.lots.find(a=>contains(s,a,x,z))
  if(!lot)return
  const bed=offer(site,t,s,bin,lot,bins.drives)
  bins.cache.set(key,{x,z,bed})
  return bed
}

// Only a measured crown in reach of an aisle can own an island. Most
// pages with parking polygons contain none. Skip their path, frontage
// and building clearance work entirely. Include recovered and measured
// trunks and allow the full length of a street tree's root correction.
function candidatePage(b,bin){
  const {cx,cz,region}=b
  function near(x,z,reach){
    return bin.lots.some(p=>x>=p.a-reach&&x<=p.c+reach&&z>=p.b-reach&&z<=p.d+reach)
  }
  for(const t of region.trees(cx,cz,32.85))if(t.h>=3.08&&near(t.x,t.z,t.h>=11.66?6.81:3.04))return true
  for(const t of registeredPalms(b,30))if(near(t.x,t.z,3.04))return true
  for(const t of measuredStems(cx,cz,30))if(near(t.x,t.z,2.02))return true
  for(const tile of region.near(cx,cz,32.85))for(const [kind,u,v] of tile.p){
    if(kind!==11)continue
    const x=tile.x+u*.1,z=tile.z+v*.1
    if(Math.abs(x-cx)<32.85&&Math.abs(z-cz)<32.85&&near(x,z,6.81))return true
  }
  const recovered=[]
  recoverStems(b,0,recovered)
  return recovered.some(t=>near(t.x,t.z,3.04))
}

// Resolve positions only where the query overlaps a surface car park.
// Use the same 60 m ownership and the same approved roots as the worker.
// Sizes are full dimensions with the long axis along the unit (tx,tz).
export function* parkingBeds(b,padMetres=0){
  yield* stripsIn(b,padMetres)
  const world=b.region,r=b.size*.5+padMetres
  const left=b.cx-r,right=b.cx+r,top=b.cz-r,bottom=b.cz+r
  for(let i=Math.floor((left-5)/60);i<=Math.floor((right+5)/60);i++){
    for(let j=Math.floor((top-5)/60);j<=Math.floor((bottom+5)/60);j++){
      const cx=60*i+30,cz=60*j+30
      const s=world.at(cx,cz)
      if(!s)continue
      const bin=index(s).bins?.get(id(cx,cz))
      if(!bin?.lots.length)continue
      if(!bin.page){
        const block=new District(world,cx-30,cz-30,60,0,1)
        bin.page=[]
        if(!candidatePage(block,bin))continue
        const site=new PlantingSite(block)
        for(const t of resolvedTrees(site)){
          const bed=treeBed(site,t)
          if(bed&&!bed.strip)bin.page.push(bed)
        }
      }
      for(const p of bin.page)if(p.x>=left&&p.x<right&&p.z>=top&&p.z<bottom)yield p
    }
  }
}
