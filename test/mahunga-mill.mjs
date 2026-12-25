// node test/mahunga-mill.mjs [laser.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {millPaint} from '../src/auckland/architecture-mahunga-mill-yard.js'
import {deck,deckLayouts} from '../src/auckland/airport-finish.js'
import {deckBasis} from '../src/wgsl/surfaces/ground-functions.wgsl.js'
import {mill,point,edges,axis} from '../src/auckland/architecture-mahunga-mill-plan.js'
import {mahunga} from '../src/auckland/architecture-mahunga-plan.js'
import {depotAprons} from '../src/auckland/architecture-depot-plan.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {forecourts,forecourtBays} from '../src/auckland/streetscape-access.js'
import {within} from '../src/auckland/world.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const {get,world,area}=district(),s=get('3_8')
const file=name=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const raw=file('sheets/3_8'),page=file('outlook/3_8')
const original=()=>JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
const plan=q=>q.b.find(r=>r[0]===4076293)
const prior=plan(original()),current=plan(s)
assert(mill.unit(current))
assert.equal(current[2],prior[2])
for(const q of [s,unpackSheet(raw,true),unpackSheet(raw,false)]){
  assert.deepEqual(q.b.filter(mill.unit),[current])
  assert.equal(q.b.filter(r=>r[0]===4076293).length,1)
  assert(q.b.some(mahunga.unit))
  assert.equal(q.b.length,595)
}
for(const edit of [
  q=>plan(q)[1][1]++,q=>plan(q)[9]='new',q=>plan(q)[7]++,
  q=>plan(q)[13]=[6,4,1],
  q=>q.r.find(r=>r[0]===1511159897)[7][1]++,
  q=>q.r.find(r=>r[0]===1428432986)[2]++,
  q=>q.b.find(r=>r[0]===4161649)[1][0]++
]){
  const q=original()
  edit(q)
  const body=Buffer.from(JSON.stringify(q))
  const changed=Buffer.concat([raw.subarray(0,-raw.readUInt32LE(16)),body])
  changed.writeUInt32LE(body.length,16)
  const test=unpackSheet(changed)
  assert(!test.b.some(mill.unit))
  millPaint(null,null,null,0,test)
  assert.deepEqual(plan(test)[1],plan(q)[1])
  assert(!depotAprons(mill,test,[]).length)
}
const at=16+14*page.readUInt32LE(8),n=page.readUInt32LE(at),count=page.readUInt32LE(at+4)
const p=page.subarray(at+8),city=outlook(page).city
const change=site=>registeredBuildings(3,8,p,n,count)?.filter(q=>q.r&&site.unit(q.r))??[]
assert.deepEqual(change(mill),[{first:32495,end:32661,r:current}])
assert(city.index.every(q=>q<32495||q>=32661))
for(const k of [32495,2*n+32539,5*n+32660]){
  p[k]^=1
  assert(!change(mill).length)
  assert.equal(change(mahunga).length,1)
  p[k]^=1
}
area(3740,9760,188)
const host=[...world.houses(3740,9760,96)].find(q=>q.id===4076293)
const controls=[[33,3,14.67],[29,8,15.37],[6,35,13.89],[14,20,11.9],[28,29,11.74],
  [42,38,11.57],[24,51,12.35],[29,59,15.16],[66,28,11.81],[52,67,10.5],
  [51,-3,12.47],[72.3,17.5,9.63],[6.9,21.41,16.13]]
  .map(([u,v,h])=>[...point(u,v),h])
const laser=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
for(const level of [0,1,2,3]){
  const test=rays(controls,true),extra=laser&&rays(laser,true)
  // Horizontal raycasts from the north. Exclude structures farther
  // north from this projection when the mesh contains an entire tile.
  const north=rays([[34.23,7.26,.22],[37,6.41,-.242],[39,7.65,-.242],[42.18,6.67,.22]],true)
  const mesh=(...args)=>{
    test.mesh(...args)
    extra?.mesh(...args)
    const [p,idx,x,z,k=1]=args,d=Math.sin(axis[2]),c=Math.cos(axis[2])
    const surface=new Float64Array(p.length),triangles=[]
    for(let i=0;i<p.length;i+=3){
      const a=x+p[i]*k-axis[0],b=z+p[i+2]*k-axis[1]
      surface[i]=c*a+d*b
      surface[i+1]=d*a-c*b
      surface[i+2]=p[i+1]*k
    }
    for(let i=0;i<idx.length;i+=3){
      const tri=[idx[i],idx[i+1],idx[i+2]]
      if(tri.every(j=>Math.abs(surface[3*j+1])<2))triangles.push(...tri)
    }
    north.mesh(surface,triangles,0,0)
  }
  if(level===3)mesh(city.position,city.index,4200,10200,1/32)
  else{
    const b=new District(world,host.x-.5,host.z-.5,1,level,2)
    homes(b)
    const {parts,solids,labels}=b.finish()
    assert.equal(solids.length,0)
    assert(parts.some(q=>q.id==='urbanGlass'&&q.i.length>=48))
    assert(parts.reduce((n,q)=>n+q.i.length/3,0)<3000)
    for(const q of labels){
      assert.equal(q[9],'vinyl')
      assert(Number.isInteger(q[7])&&Number.isInteger(q[8]))
    }
    assert.deepEqual(labels.map(q=>q[0]),level<2?['Superlux']:[])
    for(const q of parts){
      assert(q.p.every(Number.isFinite))
      mesh(q.p,q.i,b.ox,b.oz)
    }
  }
  assert(north.error().every(e=>e<.04),JSON.stringify(north.error()))
  assert(test.error().every(e=>e<.059),JSON.stringify(test.error()))
  if(extra){
    const e=extra.error().sort((a,b)=>a-b),med=e[Math.floor(.5*e.length)]
    const mean=e.reduce((a,b)=>a+b,0)/e.length
    console.log(level,e.length,med,mean,e[Math.floor(.95*e.length)],e.filter(q=>q>.3).length)
    assert(Number.isFinite(mean)&&mean<.078&&med<.027&&e[Math.floor(.95*e.length)]<.097)
  }
}
const pads=[...forecourts(world,3740,9760,97)].filter(q=>q.entrance===current[0])
assert.equal(pads.length,2)
for(const [id,,flat] of depotAprons(mill,s,[])){
  assert(pads.some(q=>q.entrance===id&&q.points.every(([x,z],k)=>
    Math.hypot(x-3600-.1*flat[2*k],z-9600-.1*flat[2*k+1])<.071)))
}
const paved=(x,z)=>pads.some(q=>within(q.points.flat(),x,z))
let walked=0
const recovered=new Map()
for(const e of world.segments(3740,9760,96)){
  if(!mill.routes.some(([id])=>e.id===id))continue
  for(let t=.02;t<e.len;t+=.17){
    const x=e.ax+t*e.tx,z=e.az+t*e.tz
    if(Math.hypot(x-3740,z-9760)>61)continue
    for(const u of [-.86,0,.86]){
      const X=x+e.tz*u*e.half,Z=z-e.tx*u*e.half
      if(within(prior[1],X-s.x,Z-s.z,.1))recovered.set(e.id,(recovered.get(e.id)??0)+1)
      assert(!world.blocked(X,Z,.206,m=>m.id===4076293),JSON.stringify([e.id,x,z]))
      walked++
    }
  }
}
assert.equal(walked,3621)
assert.equal(recovered.get(1511159897),67)
assert.equal(recovered.get(1428432986),290)
console.log({walked,recovered})
for(const [a,b,c,d] of [[78.85,8.26,71.28,8.26],[79.82,17.71,71.2,17.71],
  [38.53,-18.9,38.53,-.46],[75.48,-13.12,1.07,-13.12],
  [64.2,40,74.99,40],[52,-5.6,52,-.46],[2.1,68.5,28,68.5]]){
  for(let j=0;j<=64;j++){
    const p=point(a+(c-a)*j/64,b+(d-b)*j/64)
    assert(!world.blocked(...p,.138)&&paved(...p),JSON.stringify([a,b,j]))
  }
}
const bays=[...forecourtBays(world,3740,9760,97)].filter(q=>q.id===4076293)
assert.equal(bays.length,4)
for(const {x,z,tx,tz} of bays)for(const t of [-1.24,0,1.24])for(const d of [-2.48,0,2.48]){
  const p=[x+t*tz+d*tx,z-t*tx+d*tz]
  assert(!world.blocked(...p,.17)&&paved(...p))
}
for(const [l,t,r,d] of [[74,19,71.26,19],[67.5,48.8,61.56,48.8]])for(let j=0;j<=26;j++){
  const p=point(l+(r-l)*j/26,t+(d-t)*j/26)
  assert(!world.blocked(...p,.171)&&paved(...p))
}

// Two unoccupied mobility spaces and an open, striped transfer aisle.
// No parked model or wheel stop crosses the actual route to the door.
assert.deepEqual(edges,[40.4,42.88,45.36,47.88,51.22,53.73,56.22,58.7,61.18,63.7])
for(const [i,bay] of bays.entries()){
  assert(bay.painted)
  const k=[1,5,6,8][i],v=(edges[k]+edges[k+1])*.5
  const [x,z]=point(65.06,v)
  assert(Math.hypot(x-bay.x,z-bay.z)<.001)
  assert(v+bay.width*.5<=edges[2]+1e-8||v-bay.width*.5>=edges[5]-1e-8)
}
const layout=deckLayouts.find(q=>q.origin[0]===3776&&q.origin[1]===9766)
assert.match(deckBasis,/vec2f\(3776f, 9766f\)\) < vec2f\(4f, 5.5f\)/)
const [l,t,r,d]=layout.rect
for(const site of [null,s]){
  const b=new District(world,3756,9749,42,0,1)
  const marks=[],lines=[],transforms=[]
  const g=new Proxy({
    transform(...args){transforms.push(args)},
    moveTo(x,z){this.last=[x,z]},
    lineTo(x,z){lines.push([...this.last,x,z]);this.last=[x,z]},
    arc(){marks.push(this.strokeStyle)}
  },{get:(obj,k)=>obj[k]??(()=>{})})
  const ink=site?{tar:'#d70000',roadWhite:'#ffed00',roadAmber:'#ffda00'}:deck
  millPaint(g,ink,b,0,site)
  const [a,c,m,n,x,z]=transforms[0]
  assert(Math.abs(a-n)+Math.abs(c+m)<1e-7)
  assert(Math.abs(x+(site?.x??0)-3702.5)+Math.abs(z+(site?.z??0)-9730.25)<.001)
  assert.deepEqual(transforms.slice(1).map(q=>q.slice(4)),[[66.37,46.73],[65.97,52.5]])
  assert.deepEqual(marks,Array(4).fill(ink.roadAmber))
  for(const [u,v,h,w] of lines.slice(8,17))for(const p of [point(u,v),point(h,w)]){
    assert(p[0]>3776+l&&p[0]<3776+r&&p[1]>9766+t&&p[1]<9766+d)
    assert(paved(...p)&&!world.blocked(...p,.17))
  }
  assert.equal(lines.slice(13,17).filter(([a,t,x,z])=>x>a&&t>z).length,4)
}
