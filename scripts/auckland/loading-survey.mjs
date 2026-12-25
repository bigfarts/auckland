// Offline survey input. Keep the moving maps, site access and the
// proposed additions separate from the ground already painted here.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {forecourts} from '../../src/auckland/streetscape-access.js'
import {parkingSurface} from '../../src/auckland/parking-surface.js'
import {siloYards} from '../../src/auckland/architecture-silo-yards.js'
import {bermSegments} from '../../src/auckland/streetscape-berms.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'

const dir=process.argv[2]
const {area,get,world}=district()
const keys=JSON.parse(readFileSync(0))
mkdirSync(dir,{recursive:true})
for(const key of keys){
  const filename=dir+'/'+key+'.json.gz'
  const s=get(key),x=s.x,z=s.z
  area(x+600,z+600,600.1)
  const dm=(X,Z)=>[Math.round(10*(X-x)),Math.round(10*(Z-z))]
  const pads=[],plants=[],kerbs=[],buildings=[],streets=[]
  for(const r of s.b)buildings.push([r[0],r[6],r[3],r[1],structureStamp(r)])
  // A neighbour's roof can extend several metres into this sheet.
  for(const m of world.houses(x+600,z+600,603,true)){
    if(m.s===s)continue
    const p=m.r[1].map((v,j)=>v+10*(j%2?m.s.z-z:m.s.x-x))
    pads.push([0,p])
  }
  for(const [id,k,w,,flags,,,line] of s.r)streets.push([id,k,w,flags,line])
  for(const q of forecourts(world,x+600,z+600,600)){
    if(q.points)pads.push([0,q.points.flatMap(p=>dm(...p))])
    else{
      const {cx,cz,nx,nz,w,depth}=q
      const p=(side,d)=>dm(cx+side*nz*(w*.5+.53)+nx*d,cz-side*nx*(w*.5+.53)+nz*d)
      pads.push([q.loading?1:0,[...p(-1,0),...p(1,0),...p(1,depth),...p(-1,depth)]])
    }
  }
  // Keep mapped parking including unmapped holes, civic and natural areas.
  for(const [k,,p] of s.a)if(k!==1&&k!==2)pads.push([0,p])
  for(const [,,p] of siloYards(s,parkingSurface(s).sites))pads.push([0,p])
  for(const q of bermSegments(world,x+600,z+600,600))plants.push([...dm(q.ax,q.az),...dm(q.bx,q.bz),q.half])
  for(const rings of s.c)kerbs.push(rings)
  const record={buildings,streets,pads,plants,kerbs}
  writeFileSync(filename,gzipSync(JSON.stringify(record),{level:1}))
}
