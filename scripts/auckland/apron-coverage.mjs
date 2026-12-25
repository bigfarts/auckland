// Independent worker sample for the garage slab fit. Use a second set
// of sheets and denser, offset probes. This tests full, recessed slabs
// directly, independently of whether every opening is cut by homes().
import assert from 'node:assert/strict'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage} from '../../src/auckland/architecture-front.js'
import {garageApron} from '../../src/auckland/architecture-joinery.js'
import {groundAt} from '../../src/auckland/streetscape-height.js'
import {GardenSteps} from '../../src/auckland/streetscape-stair-index.js'

const {get,world,keys}=district(),stairs=new GardenSteps(),seen=new Set()
let sheets=0,changed=0,probes=0,clipped=0,clear=0,additional=0
const counts=()=>({intrusions:0,sites:0,over10mm:0,over30mm:0})
const before=counts(),after=counts()
for(const [index,key] of keys.sort().entries()){
  if(index%17!==9)continue
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const b=new District(world,s.x,s.z,1200,0,1)
  let hits=0
  for(const m of world.houses(b.cx,b.cz,600)){
    if(![1,9].includes(m.r[6])||seen.has(m.id)||m.id<0||
      Math.min(m.a-s.x,m.b-s.z,s.x+1200-m.c,s.z+1200-m.d)<53)continue
    const f=frontage(b,m),g=f?.garage||f?.wing?.garage
    if(!g||g.service||f.units||f.shutters||g.w<1.91||!Number.isFinite(g.y))continue
    const {x,z,nx,nz,w}=g,base=m.r[2]*.1+g.y
    const grade=(u,v)=>b.ground(x+nx*v+nz*u,z+nz*v-nx*u)
    b.gardenSteps=[]
    b.at(x,0,z,Math.atan2(nx,nz),()=>garageApron(b,0,base,w,-.359,grade))
    const [p]=b.gardenSteps
    if(!p||p.steps[0]<1.3069)continue
    seen.add(m.id)
    stairs.rebuild([b])
    const [run,y]=p.steps,n=p.lip.length-1
    let peak=-Infinity,residual=-Infinity
    for(let i=1;i<20;i++)for(let j=1;j<18;j++){
      const side=p.half*(i/10-1),d=j/18
      const a=p.x+nx*d*run+nz*side,c=p.z+nz*d*run-nx*side
      const bed=groundAt(b,a,c)+.132,now=stairs.at(a,c)
      const t=i*n/20,k=Math.floor(t),l=p.lip[k],r=p.lip[k+1]
      const was=y+l*d+(r-l)*Math.max(0,t-k+d-1)
      assert(Math.abs(now-was-(p.crown||0)*2*Math.min(d,1-d))<.00001)
      if(bed>was)before.intrusions++
      if(bed>now)after.intrusions++
      peak=Math.max(peak,bed-was)
      residual=Math.max(residual,bed-now)
      probes++
    }
    if(p.crown){
      changed++
      additional+=4*n+2
      if(peak<=0)clear++
      else if(residual>0)clipped++
    }
    for(const [q,d] of [[before,peak],[after,residual]]){
      if(d>0)q.sites++
      if(d>.01)q.over10mm++
      if(d>.03)q.over30mm++
    }
    if(++hits===48)break
  }
  if(hits)sheets++
}
console.log({sheets,slabs:seen.size,changed,probes,before,after,clipped,clear,additional})
