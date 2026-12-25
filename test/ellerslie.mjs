// node test/ellerslie.mjs [controls.json from scripts/auckland/ellerslie.py]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {shapeHash} from '../src/auckland/architecture-clearance.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {Earthworks} from '../src/auckland/express.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {loadingID,loadingPlan,loadingPage,loadingUV as uv,loadingXZ as point,loadingColumn,
  registerLoading,extraLoading,padHeight} from '../src/auckland/architecture-loading-plan.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {archived,indices,distant} from '../scripts/auckland/roof-halls-mesh.mjs'

const {area,world,get}=district()
const [X,Z]=point(50,-17)
area(X,Z,241)
const s=get('4_4'),m=[...world.houses(X,Z,80,true)].find(q=>q.id===loadingID)
assert(loadingPage(s)&&loadingPlan(m.r))
assert.equal(s.b.filter(r=>r[0]===loadingID).length,1)
const old=m.r.slice()
old[3]=old[4]=97
assert(!registerLoading(structuredClone(old),[]))
const wrong=structuredClone(old)
wrong[1][0]++
assert(!registerLoading(wrong,s.r))
assert(registerLoading(old,s.r)&&loadingPlan(old))
const {p,n,size,raw}=archived('4_4')
assert(loadingPlan(extraLoading(4,4,p,n,size,shapeHash)))
const packet=outlook(raw,false).city
assert(!extraLoading(4,3,p,n,size,shapeHash))
assert(!extraLoading(4,4,p,n,size,()=>0))
const {position,count}=distant(s,m.r)
let offset=-1
outer:for(let i=n*3;i<=packet.position.length-position.length;i+=3){
  for(let k=0;k<position.length;k++)if(packet.position[i+k]!==position[k])continue outer
  assert.equal(offset,-1)
  offset=i/3
}
assert(offset>=n)
const fresh=indices(packet,offset,offset+count)
const sample=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):null
const controls=sample?.roof??[
  [2,-7,35.68],[19,-21,35.76],[24,-30,35.71],[14,-4,35.71],
  [43,-2,39.805],[54,-32,39.94],[78,-28,39.99],[89,-7,39.84],
  [54,4.125,34.621],[63.1,6.69,34.48],[12.74,-14.39,37.89],
  [44.53,-24.33,41.44],[57.18,-23,41.18],[75.02,-22.94,41.19]
].map(([u,d,h])=>[...point(u,d),h])
const stats=arr=>{
  const sorted=Array.from(arr).sort((a,b)=>a-b),n=sorted.length
  return {n,miss:sorted.filter(x=>!Number.isFinite(x)).length,
    hits:sorted.filter(x=>x<=.15).length,median:sorted[n>>1],p95:sorted[Math.floor(.95*n)]}
}
const road=gunzipSync(Buffer.from(readFileSync('Auckland-data/freeways.js','utf8').split('"')[3],'base64'))
const ew=new Earthworks(road),fw=world.motorways
assert(fw.ellerslie&&ew.fw.ellerslie)
const shape=()=>ew.shape({position:[],colour:[],n:0},4,4)
const correct=shape()
ew.fw.shoulders=new Map()
const original=shape()
const surface=(data,q)=>{
  const test=rays(data,true)
  test.mesh(q.points,q.index,0,0)
  return stats(test.error())
}
if(sample){
  for(const name of ['main','ramp']){
    const q=sample[name]
    const old=surface(q,original),fit=surface(q,correct)
    console.log(name,'archive',old,'fit',fit)
    assert.equal(fit.miss,0)
    assert(fit.hits>q.length*.99&&fit.hits>old.hits&&fit.median<.037&&fit.p95<.11)
  }
}
const near=fw.routes.get(478029718),through=fw.routes.get(1533831670),joined=fw.routes.get(1533831671)
const edge=(q,i,d)=>{
  const p=fw.station(q.first+q.count-1-i)
  return [p.x+d*p.nx,p.z+d*p.nz,p.y+d*p.bank]
}
const meet=(a,b)=>assert(Math.hypot(...a.map((v,i)=>v-b[i]))<.0001)
for(let i=0;i<=14;i++){
  const p=fw.station(near.first+near.count-1-i),q=fw.station(through.first+through.count-1-i)
  meet(edge(near,i,-p.right),edge(through,i,q.left))
  if(!i){
    const r=fw.station(joined.first)
    meet(edge(near,0,p.left),edge(joined,joined.count-1,r.left))
    meet(edge(through,0,-q.right),edge(joined,joined.count-1,-r.right))
  }
}
const lanes=[],soffit=[]
for(const r of [near,through,joined]){
  for(let j=1;j<r.count;j++){
    const a=fw.station(r.first+j-1),b=fw.station(r.first+j)
    const u=uv(a.x,a.z)[0]
    if(u< -8||u>109)continue
    for(let t=0;t<1;t+=1/16)for(let lane=0;lane<=8;lane++){
      const pt=p=>{
        const d=p.left-lane*(p.left+p.right)/8
        return [p.x+p.nx*d,p.z+p.nz*d]
      }
      const A=pt(a),B=pt(b)
      lanes.push(A.map((v,j)=>v+t*(B[j]-v)))
    }
  }
}
for(let u=47.8;u<64.9;u+=.19)for(let d=.24;d<8.23;d+=.22)soffit.push(point(u,d))
const blocked=[],tris=[]
for(const level of [0,1,2,3]){
  const check=rays(controls,true),pass=rays(soffit,'levels'),clear=rays(lanes,'levels')
  let total=0
  function cast(p,i,x,z,scale=1){
    total+=i.length/3
    check.mesh(p,i,x,z,scale)
    clear.mesh(p,i,x,z,scale)
    pass.mesh(p.map((v,k)=>k%3===1?-v:v),i,x,z,scale)
  }
  if(level===3)cast(packet.position,fresh,5400,5400,1/32)
  else{
    const b=new District(world,m.x-.022,m.z-.022,.044,level,2)
    homes(b)
    const {parts,solids}=b.finish()
    if(!level)blocked.push(...solids)
    for(const g of parts){
      assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite)&&g.u.every(Number.isFinite))
      cast(g.p,g.i,b.ox,b.oz)
    }
  }
  const result=stats(check.error())
  const low=-Math.max(...pass.error()),high=-Math.min(...pass.error())
  console.log(level,total,result,'underside',low,high)
  assert(clear.error().every(y=>y===-Infinity))
  assert.equal(result.miss,0)
  assert(result.hits>=.95*result.n&&result.median<.042&&result.p95<.12)
  assert(low>33.28&&high<34.76&&high>34.5)
  tris.push(total)
}

assert(tris.every((n,i)=>n>400&&n<[5900,1490,1490,680][i]))
assert(blocked.length===22&&lanes.length>10000)
console.log('posts, dock and lanes',blocked.length,lanes.length)
const districtMesh=new District(world,X-91,Z-91,182,0,2)
streetscape(districtMesh)
const obstacles=districtMesh.finish().solids
const cells=new Map()
for(const [x,z,w,d,a] of [...obstacles,...blocked]){
  const R=Math.hypot(w,d)+.23
  for(let u=Math.floor((x-R)/12);u<=Math.floor((x+R)/12);u++)
    for(let v=Math.floor((z-R)/12);v<=Math.floor((z+R)/12);v++){
      const key=u*65536+v
      if(!cells.has(key))cells.set(key,[])
      cells.get(key).push({x,z,w,d,s:Math.sin(a),c:Math.cos(a)})
    }
}
const eye={}
const walker=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:cells,groups:new Map(),
  view:{camera:{position:eye}},gardenSteps:{at(){return -Infinity}}
})
let samples=0,rise=0,columns=0,clearCols=0
const heights=[]
const paths=[]
for(let d=4.04;d<=6.97;d+=.2){
  const row=[]
  for(let u=7;u<64.88;u+=.132)row.push([u,d])
  paths.push(row)
}
for(let u=47.9;u<64.91;u+=.31){
  const row=[]
  for(let d=.36;d<7.95;d+=.122)row.push([u,d])
  paths.push(row)
}
for(const route of paths)for(const line of [route,route.slice().reverse()]){
  let last=null
  for(const [u,d] of line){
    const [x,z]=toVilla(...point(u,d))
    const h=walker.floor(x,z,last)
    assert(Number.isFinite(h)&&!walker.blocked(x,z,last),'Walk obstructed '+[u,d])
    if(last!=null)rise=Math.max(rise,Math.abs(h-last))
    eye.x=x;eye.z=z;last=h
    heights.push(Math.abs(h+home.alt-padHeight(u,d)))
    samples++
  }
}
assert(samples>=20000&&rise<.05&&Math.max(...heights)<.063)
console.log('walk',samples,rise,stats(heights),Math.max(...heights))
for(const p of [[47.47,8.53],[53.35,8.53],[59.21,8.53],[65.08,8.53],[15,2],[30,2],[76,3],[53,-2]]){
  assert(walker.blocked(...toVilla(...point(...p)).slice(0,2)),'Missing collision '+p)
}
for(const level of [0,1]){
  const b=new District(world,5520,5400,120,level,1)
  const errors=[]
  for(let u=2;u<66;u+=.08)for(let d=3.65;d<=(u<38?7:8.71);d+=.11){
    const [x,z]=point(u,d)
    errors.push(Math.abs(groundAt(b,x,z)+.132-padHeight(u,d)))
  }
  assert(Math.max(...errors)<.056)
  console.log('terrain',level,errors.length,Math.max(...errors))
}
if(sample){
  const pad=stats(sample.pad.map(([x,z,y])=>Math.abs(y-padHeight(...uv(x,z)))))
  console.log('pad',pad)
  assert(pad.hits>.984*pad.n&&pad.median<.03&&pad.p95<.09)
}
for(const quality of [0,1]){
  const n=65,h=62,N=n*n,g=new Uint32Array(N*h)
  const options={n,h,spacing:quality?.68:1,ratio:6,below:22,quality}
  for(const [u,v] of [[20,-10],[56,-3],[78,-23]]){
    const [x,z]=point(u,v)
    g.fill(0)
    const grid=lightGrid(world,g,options,false,{x,z,y:32})
    const {step,y0}=grid,col=(j,y)=>!!g[j+Math.floor((y-y0)/step)*N]
    for(let j=0;j<N;j++){
      const a=grid.x0+(j%n+.5)*step,b=grid.z0+(Math.floor(j/n)+.5)*step
      const [l,r]=uv(a,b)
      if(l<1||l>89||r< -38.5||Math.abs(l-39.79)<1)continue
      if(r> -1.8&&!(r>1&&r<7.8&&l>48&&l<64))continue
      const [base,top]=loadingColumn(a,b)
      assert(col(j,top)&&!col(j,top+step))
      if(base){
        assert(!col(j,31.5))
        clearCols++
      }else assert(col(j,32))
      columns++
    }
  }
}
assert(columns>13000&&clearCols>400)
console.log('shadow',columns,clearCols)
