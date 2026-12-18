// Export provisional or measured detached frontages. This script reads the
// same terrain, survey, parcel and kerb packets as a walking district.
import {writeFileSync,mkdirSync,readdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontagePlan,vehicleAccess} from '../../src/auckland/streetscape-access.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {edges,corners} from '../../src/auckland/roofs.js'
import {within,nearSegment} from '../../src/auckland/world.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import garageSides from '../../src/auckland/architecture-garage-data.js'
import provisional from '../../src/auckland/architecture-court-data.js'
import measured from '../../src/auckland/architecture-court-observations.js'

// Recover the unamended paths on a second run.
const detached=process.argv.includes('--detached')
if(detached)measured.clear()
else provisional.clear()
const dir=resolve(process.argv[2])
mkdirSync(dir,{recursive:true})
const keys=readdirSync('Auckland-data/detail').filter(k=>k.endsWith('.js')).map(k=>k.slice(0,-3)).sort((a,b)=>{
 const [i,j]=a.split('_').map(Number),[x,z]=b.split('_').map(Number)
 return j-z||i-x
})
const {world,get,area}=district()
const output={},counts={tested:0,candidates:0}
const rounded=v=>+v.toFixed(4)
// A rotated, detached house can overlap a neighbour's axis-aligned
// bounding box by several metres. Keep the broad phase but confirm actual
// party-wall proximity on the survey rings before excluding the title.
function attached(m,adjacent){
  if(!adjacent)return false
  const ring=m.r[1]
  for(const p of adjacent){
    const that=p.ring
    const x0=(p.x-m.s.x)*10,z0=(p.z-m.s.z)*10
    if(within(that,ring[0]-x0,ring[1]-z0,1)||
        within(ring,that[0]+x0,that[1]+z0,1))return true
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const ax=ring[j],az=ring[j+1],bx=ring[i],bz=ring[i+1]
      const dx=bx-ax,dz=bz-az
      for(let k=0,l=that.length-2;k<that.length;l=k,k+=2){
        const cx=that[l]+x0,cz=that[l+1]+z0,ex=that[k]+x0,ez=that[k+1]+z0
        if(nearSegment(ax,az,cx,cz,ex,ez)<6.2**2||
           nearSegment(cx,cz,ax,az,bx,bz)<6.2**2)return true
        const fx=ex-cx,fz=ez-cz
        if(((cx-ax)*dz-(cz-az)*dx)*((ex-ax)*dz-(ez-az)*dx)<0&&
           ((ax-cx)*fz-(az-cz)*fx)*((bx-cx)*fz-(bz-cz)*fx)<0)return true
      }
    }
  }
  return false
}

function consider(b,m){
  if(m.r[6]!==1||m.r[3]<25||m.r[7]>3||m.r[10]?.length||m.r[11]?.length)return
  if(detached){
    const size=(m.c-m.a)*(m.d-m.b)
    if(m.r[3]>73||m.r[7]>2||hasEntry(m)||garageSides.has(m.id)||
       size<72||size>585||m.r[1].length>40)return
  }
  const q=frontagePlan(b,m)
  if(!q||q.unit||q.observed||q.lane||q.shared||q.terraces||q.f.units||!q.foot||q.foot.joined||q.drive?.joined)return
  const {road,lot,x,z,nx,nz,tx,tz,f,depth,rim}=q
  if(!lot||!f.door||f.period==='villa'||f.period==='bungalow'||f.period==='shed'||q.road.k<5||
    road.speed>60||!(road.flags&128)||depth<rim+1.44||depth>24)return
  const width=lot.right-lot.left
  if(width<6.17||width>31.6||lot.guide?.join)return
  const u=(a,c)=>(a-x)*tx+(c-z)*tz,v=(a,c)=>(a-x)*nx+(c-z)*nz
  if(detached){
    const p=lot.guide
    if(!p||p.apron||p.trace||p.height||(p.frontHint>>>8)||attached(m,f.neighbours))return
    if(f.period==='terrace'||(!f.garage&&f.period!=='modern')||(f.garage&&!q.drive))return
    if(width<7.8||width>27.44||world.roadAt(x+nx*rim,z+nz*rim,4.3,vehicleAccess,true))return
    // Keep a second house or detached lock-up on one front unchanged.
    for(const other of world.houses(x+nx*(depth+1),z+nz*(depth+1),23)){
      if(other.id===m.id||![1,2,9].includes(other.r[6]))continue
      const a=u(other.x,other.z),y=v(other.x,other.z)
      if(a>lot.left+.9&&a<lot.right-.9&&y>rim&&y<depth+11)return
    }
  }
  const lines=edges(corners(m.r[1],m.s))
  const walls=[]
  for(let k=0;k<lines.length;k++){
    const e=lines[k]
    if(e.w<3.47||e.w>19.63||e.nx*nx+e.nz*nz>-.957)continue
    const t=u(e.cx,e.cz),d=v(e.cx,e.cz)
    if(t<lot.left+.72||t>lot.right-.72||d<rim+1.44||d>24)continue
    if(world.roadAt(e.cx+e.nx*2.37,e.cz+e.nz*2.37,6,vehicleAccess))continue
    const dot=e.nz*tx-e.nx*tz
    walls.push([k,t,d,e.w,dot,e.nz*nx-e.nx*nz].map(rounded))
  }
  if(!walls.length)return
  const front=lines.findIndex(e=>Math.hypot(e.cx-f.front.cx,e.cz-f.front.cz)<.01)
  if(front<0)return
  const strip=p=>p?[u(p.ax,p.az),v(p.ax,p.az),u(p.bx,p.bz),v(p.bx,p.bz),p.half,p.side?1:0].map(rounded):null
  const outline=m.r[1].map((e,k)=>e*.1+(k%2?m.s.z:m.s.x))
  const polygon=[]
  for(let k=0;k<outline.length;k+=2)polygon.push([rounded(u(outline[k],outline[k+1])),rounded(v(outline[k],outline[k+1]))])
  return {id:m.id,stamp:structureStamp(m.r),road:road.id,front,walls,
    frame:[x-m.s.x,z-m.s.z,tx,tz,nx,nz].map(rounded),bounds:[lot.left,lot.right,rim].map(rounded),
    apron:lot.guide?.apron,polygon,door:f.door.t,foot:strip(q.foot),drive:strip(q.drive),garage:f.garage?.t,period:f.period}
}

for(const [number,key] of keys.entries()){
  if(!((number+1)%100))console.log(number+1,counts)
  const s=get(key)
  if(!s||!s.parcels)continue
  const candidates=s.b.filter(r=>(detached?r[0]>0:r[0]< -1e11)&&r[6]===1)
  if(!candidates.length)continue
  const wanted=new Set(candidates.map(r=>r[0]))
  const edge=candidates.some(r=>r[1].some(x=>x<570||x>11430))
  if(edge)area(s.x+600,s.z+600,680)
  else {world.tiles.clear();world.tiles.set(key,s)}
  const b=new District(world,s.x,s.z,1200,0,1)
  for(const m of world.houses(b.cx,b.cz,600)){
    if(!wanted.has(m.id))continue
    counts.tested++
    const v=consider(b,m)
    if(v){
      const entries=output[key]??=[]
      entries.push(v)
      counts.candidates++
    }
  }
}
console.log(counts)
writeFileSync(join(dir,'frontages.json'),JSON.stringify(output)+'\n')
