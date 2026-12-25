// node test/terminal-bin.mjs [controls.json from scripts/auckland/terminal-bin.py]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {annexSite} from '../src/auckland/architecture-annex-plan.js'
import {portBin,binHeight,binRoom} from '../src/auckland/architecture-terminal-bin-plan.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const {world,area}=district()
const {x:X,z:Z}=portBin
area(X,Z,280)
const handle=[...world.houses(X,Z,36,true)].find(q=>annexSite.unit(q.r)?.barrel)
assert(handle&&binRoom(world))
assert(!binRoom({blocked:()=>true}))
assert(!binRoom({blocked:()=>false,segments:()=>[{ax:X,az:Z,bx:X+1,bz:Z,half:1}]}))
const {point}=annexSite
const [lid,open,vent]=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):[
  [[33.428,-32.948,20.798],[30.116,-33.391,20.843],[28.018,-33.529,20.801],
   [33.227,-34.45,20.802],[30.094,-35.903,20.820]],
  [[30,-34,3.32],[31,-33,3.32],[32.4,-34.8,3.32]],
  [[31.59,-32.36,22.12]]
].map(rows=>rows.map(([x,z,y])=>[...point(x,z),y]))
const sorted=values=>values.filter(Number.isFinite).sort((a,b)=>a-b)
const ground=[],budget=[]
for(const level of [0,1,2,3]){
  const roof=rays(lid,true),lower=rays(open,'levels'),high=rays(vent,true)
  let total=0
  function cast(p,i,x,z,scale=1){
    roof.mesh(p,i,x,z,scale)
    lower.mesh(p.map((y,k)=>k%3===1?-y:y),i,x,z,scale)
    high.mesh(p,i,x,z,scale)
    total+=i.length/3
  }
  if(level===3){
    const {position,index}=blocks([[1,-2,[handle.r]]])
    cast(position.map((v,k)=>Math.round(32*(v-(k%3===0?1800:k%3===2?-1800:0)))),index,1800,-1800,1/32)
  }else{
    const b=new District(world,handle.x-.022,handle.z-.022,.044,level,2)
    homes(b)
    const {parts,solids}=b.finish()
    assert.equal(solids.length,8)
    if(!level)ground.push(...solids)
    for(const g of parts)cast(g.p,g.i,b.ox,b.oz)
  }
  const errors=sorted(roof.error()),upper=sorted(high.error())
  const median=errors[Math.floor(errors.length*.5)],p95=errors[Math.floor(errors.length*.95)]
  console.log('Tier',level,'lid P50 / P95',median,p95,'fitting within .15 m',upper.filter(q=>q<.15).length)
  assert.equal(errors.length,lid.length)
  assert(median<.045&&p95<.086)
  assert(upper.filter(q=>q<.15).length>=vent.length*.66)
  assert(lower.error().every((y,k)=>Number.isFinite(y)&&-y-open[k][2]>4.7))
  budget.push(total-[1336,340,340,152][level])
}
assert(budget.every((n,j)=>n>0&&n<[2920,1440,840,180][j]))

const mesh=new District(world,X-24,Z-24,48,0,2)
streetscape(mesh)
const all=[...ground,...mesh.finish().solids].map(([x,z,w,d,a])=>({x,z,w,d,c:Math.cos(a),s:Math.sin(a)}))
const eye={}
const walker=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:{get:()=>all},groups:new Map(),
  view:{camera:{position:eye}},gardenSteps:{at(){return -Infinity}}
})
let samples=0,rise=0,columns=0
for(const across of [false,true])for(const offset of [-.22,0,.22]){
  let last=null
  for(let j=-52;j<=52;j++){
    const u=j/12
    const [x,z]=toVilla(...point(30.607+(across?u:offset),-33.829+(across?offset:u)))
    const h=walker.floor(x,z,last)
    assert(Number.isFinite(h)&&!walker.blocked(x,z,last),'Blocked at '+[x,z])
    if(last!=null)rise=Math.max(rise,Math.abs(h-last))
    last=h;eye.x=x;eye.z=z
    samples++
  }
}
for(const [x,z] of ground)assert(walker.blocked(...toVilla(x,z).slice(0,2)))
for(const quality of [0,1]){
  const n=63,h=52,N=n*n,g=new Uint32Array(N*h)
  const options={n,h,spacing:quality?.68:1,ratio:6,below:23,quality}
  const {x0,z0,y0,step}=lightGrid(world,g,options,false,{x:X,z:Z,y:14})
  const col=(j,y)=>!!g[j+Math.floor((y-y0)/step)*N]
  for(let j=0;j<N;j++){
    const x=x0+(j%n+.5)*step,z=z0+(Math.floor(j/n)+.5)*step
    if(Math.hypot(x-X,z-Z)>3.22)continue
    const [lo,hi]=binHeight(x,z)
    assert(col(j,lo)&&col(j,hi)&&!col(j,hi+step)&&!col(j,lo-step)&&!col(j,6))
    columns++
  }
}
assert(samples>600&&rise<.044&&columns>96)
console.log('Shed-side vessel',{budget,samples,rise,columns,lid:lid.length,open:open.length})
