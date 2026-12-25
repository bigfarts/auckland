// node test/eastport.mjs [controls.json from scripts/auckland/eastport.py]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,unpackSheet} from '../src/auckland/archive.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {annexSite} from '../src/auckland/architecture-annex-plan.js'
import {eastportHost,eastportPass,eastportRows,eastportTop,eastportSky,aisle} from '../src/auckland/architecture-eastport-plan.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const {area,world,get}=district(),s=get('1_-2')
const {point}=annexSite
const [X,Z]=point(-55,-33)
area(X,Z,325)
const id=3920719,west=-165253605588
const read=name=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+name+'.js','utf8').split('"')[3],'base64'))
const raw=read('sheets/1_-2'),original=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
const plain=unpackSheet(Buffer.from(raw))
const sky=JSON.parse(read('skyline')).skyline.find(([i,j])=>i===1&&j===-2)
const archived=sky[2].filter(q=>q[0]===id)
assert.equal(archived.length,1)
assert(!eastportHost(archived[0]))
const direct=surveyBuildings(1,-2,structuredClone(archived))
const host=s.b.find(eastportHost)
assert.deepEqual(direct,[host])
assert.deepEqual(plain.b.filter(eastportHost),[host])
assert.deepEqual(s.d,original.d)
const exit=s.b.find(q=>q[0]===west)
assert.deepEqual(exit[1].slice(0,4),[...host[1].slice(-2),...host[1].slice(-4,-2)])
const lanes=[1153134849,1153134850,1153134851]
const approaches=[1153134854,1153134847,1153134848],outputs=[1153134852,1153134855,1153134853]
for(const [k,key] of lanes.entries()){
  const find=id=>s.r.find(q=>q[0]===id)
  const segment=find(key)
  assert.deepEqual(segment.slice(1,7),[21,287,1,137,80,''])
  assert.deepEqual(segment[7],[...find(approaches[k])[7].slice(-2),...find(outputs[k])[7].slice(0,2)])
  assert.deepEqual(plain.r.find(q=>q[0]===key),segment)
}
assert.equal(s.r.length,original.r.length+3)
const streets=original.r.filter(q=>approaches.includes(q[0])||outputs.includes(q[0]))
const record=original.b.find(q=>q[0]===id)
for(const mutator of [q=>q[1][1]++,q=>q[9]='current',q=>q[10][0][0]++,q=>q.push([302])]){
  const changed=structuredClone(archived)
  mutator(changed[0])
  const same=structuredClone(changed)
  eastportSky(changed)
  assert.deepEqual(changed,same)
}
for(const [k] of streets.entries()){
  for(const update of [r=>r[k][7][0]++,r=>r[k][4]^=8,r=>r.push([lanes[k%3]])]){
    const b=structuredClone([record]),r=structuredClone(streets)
    update(r)
    const prior=structuredClone(r)
    assert.equal(eastportRows(b,r),false)
    assert.deepEqual(b,[record])
    assert.deepEqual(r,prior)
  }
}
const byID=id=>[...world.houses(X,Z,64,true)].find(m=>m.id===id)
const tower=byID(id),wing=byID(west)
const points=[],walks=[]
for(const [j] of lanes.entries()){
  for(const offset of [-1.435,0,1.435]){
    const route=[]
    for(let z=-53.6;z< -13;z+=.12){
      const [x,v]=point(aisle(j,z)+offset,z)
      if(z>=-50.08&&z<=-15.87)points.push([x,v,world.terrain(x,v)])
      route.push(toVilla(x,v))
    }
    walks.push(route)
  }
}

const checks=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):[
  [[-64,-49.35,8.95],[-58,-46.42,12.08],[-49.1,-43.54,12.21],
   [-58,-35.26,25.12],[-62.4,-31.25,25.11],[-54,-29.76,25.03]],
  [[-64.01,-39.36,26.03],[-45.72,-26.61,26.05],[-64.78,-45.78,12.76],[-53.88,-45.93,12.74]]
].map(q=>q.map(([a,b,h])=>[...point(a,b),h]))
const bearings=checks[2]??[
  [-66.45,-49.35,3.59],[-61.08,-49.42,3.631],[-55.96,-49.49,3.638],[-50.84,-49.55,3.614],[-45.14,-49.63,3.55],
  [-65.99,-16.13,3.672],[-60.57,-16.13,3.646],[-55.34,-16.13,3.682],[-50.37,-16.13,3.649],[-45.29,-16.13,3.609]
].map(([u,v,h])=>[...point(u,v),h])
assert.equal(bearings.length,10)
const summary=errors=>{
  const sorted=errors.filter(Number.isFinite).sort((a,b)=>a-b)
  return [sorted.length,sorted[Math.floor(sorted.length*.5)],sorted[Math.floor(sorted.length*.95)]]
}
const old=blocks([[1,-2,archived]]),before=rays(checks[0],true)
before.mesh(old.position,old.index,0,0)
const baseline=summary(before.error())
console.log('Old roof hits and median / P95',baseline)
const obstacles=[],tris=[]
let minimum=Infinity
for(const level of [0,1,2,3]){
  const roof=rays(checks[0],true),cabinet=rays(checks[1],true),open=rays(points,'levels')
  const pads=rays(bearings,true)
  let count=0
  function cast(p,i,x,z){
    const inverted=p.map((v,k)=>k%3===1?-v:v)
    roof.mesh(p,i,x,z)
    cabinet.mesh(p,i,x,z)
    open.mesh(inverted,i,x,z)
    if(level!==3){
      const low=[]
      for(let j=0;j<i.length;j+=3){
        const a=i[j],b=i[j+1],c=i[j+2]
        if(Math.max(p[3*a+1],p[3*b+1],p[3*c+1])<3.71)low.push(a,b,c)
      }
      pads.mesh(p,low,x,z)
    }
    count+=i.length/3
  }
  if(level===3){
    const city=blocks([[1,-2,[...direct,exit]]])
    cast(city.position,city.index,0,0)
  }else{
    for(const m of [tower,wing]){
      const b=new District(world,m.x-.022,m.z-.022,.044,level,2)
      homes(b)
      const {parts,canopyLights,solids}=b.finish()
      assert.equal(solids.length,m===tower?13:10)
      if(!level)obstacles.push(...solids)
      assert.equal(canopyLights?.length??0,level<2?(m===tower?9:3):0)
      for(const g of parts){
        assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite)&&g.u.every(Number.isFinite))
        assert(g.id!=='urbanGlass'&&g.id!=='housePane')
        cast(g.p,g.i,b.ox,b.oz)
      }
    }
  }
  const [hits,med,p95]=summary(roof.error())
  const equipment=cabinet.error()
  console.log('Roof',level,hits,'median / P95',med.toFixed(3),p95.toFixed(3),'equipment worst',Math.max(...equipment))
  assert.equal(hits,checks[0].length)
  assert(med<.06&&p95<.136&&med<baseline[1]*.4)
  assert(equipment.every(e=>e<.165))
  if(level!==3)assert(pads.error().every(e=>e<.079))
  for(const [k,y] of open.error().entries()){
    assert(Number.isFinite(y),'Missing soffit at '+points[k])
    minimum=Math.min(minimum,-y-points[k][2])
  }
  tris.push(count)
}
assert(tris.every((n,k)=>n<[6120,2100,1590,520][k]))
assert(minimum>4.23)

const districtMesh=new District(world,X-32,Z-32,64,0,2)
streetscape(districtMesh)
obstacles.push(...districtMesh.finish().solids)
const cells=new Map()
for(const [x,z,w,d,a] of obstacles){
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
let samples=0,rise=0,columns=0,clear=0
for(const route of walks)for(const line of [route,route.slice().reverse()]){
  let last=null
  for(const [x,z] of line){
    const h=walker.floor(x,z,last)
    assert(Number.isFinite(h)&&!walker.blocked(x,z,last),'Blocked at '+[x,z])
    if(last!=null)rise=Math.max(rise,Math.abs(h-last))
    eye.x=x;eye.z=z;last=h
    samples++
  }
}
for(const z of [-47,-39,-25,-19])for(const x of [-61.01,-49.26]){
  const [u,v]=point(x,z)
  assert(!eastportPass(u,v)&&walker.blocked(...toVilla(u,v).slice(0,2)))
}
for(const [x,z] of bearings)assert(walker.blocked(...toVilla(x,z).slice(0,2)))
for(const quality of [0,1]){
  const n=59,h=62,N=n*n,g=new Uint32Array(N*h)
  const options={n,h,spacing:quality?.68:1,ratio:6,below:22,quality}
  const {x0,z0,y0,step}=lightGrid(world,g,options,false,{x:X,z:Z,y:15})
  const col=(j,y)=>!!g[j+Math.floor((y-y0)/step)*N]
  for(let j=0;j<N;j++){
    const x=x0+(j%n+.5)*step,z=z0+(Math.floor(j/n)+.5)*step
    if(Math.hypot(x-X,z-Z)>8)continue
    const peak=eastportTop(x,z),through=eastportPass(x,z)
    assert(col(j,peak)&&!col(j,peak+step))
    assert.equal(col(j,6.7),!through)
    if(through)clear++
    columns++
  }
}
assert(samples>6000&&rise<.08&&columns>460&&clear>190)
console.log('Eastport', {tris,minimum,samples,rise,columns,clear})
