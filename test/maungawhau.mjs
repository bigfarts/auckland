import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {bridgeMeshes} from '../src/auckland/bridges.js'
import {treesIn} from '../src/auckland/forest.js'
import {groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {gridSampler} from '../src/auckland/paving.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {columnSite} from '../src/auckland/streetscape-columns.js'
import {tihiDrive} from '../src/auckland/maungawhau-paint.js'
import {bedPlants,gardenRocks} from '../src/auckland/maungawhau-beds.js'
import {ascent,bankPoint} from '../src/auckland/maungawhau-ascent.js'
import {tihiWalk} from '../src/auckland/maungawhau.js'
import {tihiDecks,tihiFloor,inCrater} from '../src/auckland/maungawhau-level.js'
import {sections,tihiWay} from '../src/auckland/maungawhau-survey.js'
import {walkFloor,promenadeName} from '../src/auckland/coastal-boardwalk-level.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'

const {area,world}=district()
area(1245,2310,460)
const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=> -Infinity,rebuild(){}},
  stats:{compile:0},ready:[],reindex:true,groups:new Map()})


const key=(x,z)=>Math.floor(x/120)*65536+Math.floor(z/120)
const grids=new Map(),surfaces=[]
let triangles=0

// Project real walking positions to the emitted tread or slab. Preserve
// the diagonal so the top of a crossfall cannot hide a missing span.
function projection(ox,oz,{p,i}){
  return (x,z)=>{
    x-=ox;z-=oz
    let y=-Infinity
    for(let j=0;j<i.length;j+=3){
      const a=i[j]*3,b=i[j+1]*3,c=i[j+2]*3
      const dx=x-p[a],dz=z-p[a+2]
      const u=p[b]-p[a],v=p[b+2]-p[a+2]
      const r=p[c]-p[a],s=p[c+2]-p[a+2]
      const det=u*s-v*r
      if(det> -1.e-8)continue
      const l=(dx*s-dz*r)/det,m=(u*dz-v*dx)/det
      if(l>=0&&m>=0&&l+m<=1)y=Math.max(y,p[a+1]*(1-l-m)+p[b+1]*l+p[c+1]*m)
    }
    return y
  }
}
for(let ox=1080;ox<=1320;ox+=120)for(let oz=2160;oz<=2400;oz+=120){
  const b=new District(world,ox,oz,120,0,1)
  const step=groundStep(b),n=120/step+1
  const h=new Float32Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)h[i+j*n]=meshVertex(b,ox+i*step,oz+j*step,step)
  grids.set(key(ox,oz),gridSampler(b,h,n,step))
  tihiWalk(b)
  assert.equal(b.crowns.length,0,'ground packet cannot transfer uninstanced plants')
  path.groups.set(key(ox,oz),{solids:b.obstacles})
  for(const [id,g] of b.batches){
    assert([g.p,g.i,g.n,g.c,g.u].every(q=>q.every(Number.isFinite)),id)
    if(['tihiDeck','aggregate','tidalConcrete','tihiMesh'].includes(id))surfaces.push(projection(ox,oz,g))
    triangles+=g.i.length/3
  }
}
path.apply(1)
// The planting is in a separate object worker, where the instance
// builder must turn every plant group into a transferable typed array.
for(const level of [0,1,2]){
  const b=new District(world,1200,2280,120,level,1)
  bridgeMeshes(b)
  if(level<2)assert(b.crowns.length>20)
  treesIn(b,true)
  for(const group of b.finish().trees)assert(group.data.buffer instanceof ArrayBuffer)
}

const eye=path.view.camera.position
assert(tihiWay(843114268)&&tihiWay(1592924296))
assert(!tihiWay(1592924334)&&!tihiWay(4828459))
assert.equal(promenadeName(1289.4,2211.8),'Maungawhau / Mount Eden')
assert.equal(tihiFloor(1289.4,2211.8),180.805)
assert.equal(tihiFloor(1257,2399.3),195.621)
assert.equal(sections[1].reduce((n,p)=>n+Math.abs(p[6]||0),0),107)
assert(triangles>13000&&triangles<62000)
assert(tihiDrive(4828459)&&tihiDrive(976502363)&&tihiDrive(590305700))
assert(tihiDrive(9779433)&&!tihiDrive(304033994))
assert(bedPlants.length>=250&&gardenRocks.length>=125)

// Crossfall is small on the crown and reverses as the slope curves.
// Compare survey stations with the actual supporting mesh and walker.
// At the tie-ins the deck or the previous road owns the final grade.
let contact=0
for(let i=1;i<ascent.length;i++){
  const a=ascent[i-1],b=ascent[i]
  if(a[0]<309.5||a[0]>=421)continue
  for(let j=0;j<16;j++){
    const p=a.map((value,k)=>value+(b[k]-value)*j/16)
    for(const v of [-.6,0,.6]){
      const [x,z]=bankPoint(p,v)
      const g=grids.get(key(x,z))(x,z)
      const [u,r]=toVilla(x,z)
      const h=path.floor(u,r)+home.alt
      assert(Math.abs(h-p[9]-v*p[10])<.008)
      contact=Math.max(contact,Math.abs(h-g-.132))
    }
  }
}
assert(contact<.012)

// The lamp on the Puhi Huia bend must clear both the concrete strip
// and the wider pedestrian-priority road. Use the same survey point
// object as the column worker so attachment and spacing checks run.
{
  const b=new District(world,1200,2160,60,0,1)
  const point=survey(b,24).points.find(p=>p.k===4&&Math.hypot(p.x-1248,p.z-2167.6)<.01)
  assert(point)
  const lamp=columnSite(b,point)
  assert(lamp)
  for(const id of [590305700,9779433]){
    const near=world.roadAt(lamp.x,lamp.z,8,r=>r.id===id,true)
    assert(near.d>near.road.half+.27)
  }
}

let projections=0,minimum=Infinity
for(const e of tihiDecks){
  const n=Math.max(3,Math.ceil(e.length*8))
  for(let i=0;i<n;i++){
    const t=(i+.5)/n
    for(const w of [.172,.35,.491,.705,.824]){
      const blend=k=>(e.a[k]*(1-t)+e.b[k]*t)*(1-w)+(e.d[k]*(1-t)+e.c[k]*t)*w
      const x=blend(0),z=blend(2),y=walkFloor(x,z)
      assert(Number.isFinite(y)&&!inCrater(x,z),String([e.route,e.j,x,z]))
      const ground=grids.get(key(x,z))(x,z)+.132
      minimum=Math.min(minimum,y-ground)
      if(i%4!==1)continue
      const h=Math.max(...surfaces.map(f=>f(x,z)))
      assert(Math.abs(h-y)<.005,String([e.route,e.j,x,z,y,h]))
      projections++
    }
  }
}
assert(minimum>.005&&projections>3900,String([minimum,projections]))

// Separate linear itineraries through the adjoining landings and
// flight centres. Deliberately walk in both directions on each.
function routes(sections){
  const result=[]
  const center=([x,z,u,v],off=.5)=>[x+(u-x)*off,z+(v-z)*off]
  const row=(index,off=.5)=>sections[index].map(r=>center(r,off))
  function line(name,points){
    const marked=[]
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[a,b]=points[i]
      const n=Math.ceil(Math.hypot(a-x,b-z)*12)
      for(let k=0;k<n;k++)marked.push([x+(a-x)*k/n,z+(b-z)*k/n])
    }
    result.push([name,marked])
  }
  for(const off of [.287,.5,.713]){
    const rim=row(1,off)
    line('rim '+off,[...row(0,off),...rim,...row(7,off),...row(11,off)])
    const north=row(2,off)
    line('lower '+off,[center(sections[1][33]),...north,...row(4,off)])
  }
  line('lower loop',[...row(2).slice(-2),...row(3),...row(4).slice(-2).reverse()])
  line('east spur',[[1303.42,2281.83],...row(5)])
  line('turnout',[[1314.8,2364.5],[1316,2365.44],[1318.3,2367.19]])
  line('upper spur',[[1286.27,2385.7],[1286.8,2387.234],[1287.43,2389.348]])
  line('upper east',[[1273.44,2388.54],[1273.32,2391.96],...row(10)])
  line('upper west',[[1244.62,2390.14],...row(12).reverse(),...row(14),[1227.852,2395.215]])
  line('accessible',[[1214.412,2394.043],[1215.285,2394.6],[1215.787,2395.011],...row(13).slice(0,-1),[1242.08,2412.66],...row(11).reverse()])
  line('atea',[[1214.596,2394.401],[1216.139,2394.1],...row(16),[1227.939,2396.439],[1238.224,2401.03],...row(18),...row(19),...row(22),...row(20),[1275.251,2394.29],[1273.54,2393.45],[1273.08,2388.62]])
  line('rest',row(24,.394))
  line('north link',[[1206.77,2252.74],[1207.984,2254.23],[1209.331,2256.71],[1213.096,2255.55]])
  line('south link',[[1183.02,2370.136],[1187.1,2374.699],[1199.1,2384.6],[1207.841,2390.759],[1213.157,2393.58],[1214.412,2394.043],[1215.285,2394.6],[1216.927,2394.077]])
  for(const v of [-.6,0,.6]){
    const approach=ascent.slice(0,-2).map(p=>bankPoint(p,v))
    line('ascent '+v,[...approach,[1213.157,2393.58],[1214.412,2394.043]])
  }
  line('hairpin lookout',[[1156.912,2290.312],[1158.369,2289.741],
    [1159.418,2288.531],...row(26).reverse(),[1158.647,2283.734],
    [1158.42,2281.786],[1157.51,2280.418],[1154.406,2281.34],
    [1157.615,2281.744],[1161.428,2282.186]])
  line('hairpin seats',[[1157.017,2290.591],[1159.163,2289.521],
    [1162.874,2289.07],[1161.21,2287.837],...row(26,.756).reverse(),
    [1159.496,2282.257]])
  return result
}

let samples=0,maxRise=0
for(const [name,points]of routes(sections)){
  for(const line of [points,points.slice().reverse()]){
    let last=null
    for(const [x,z]of line){
      const [u,v]=toVilla(x,z)
      const y=path.floor(u,v,last)
      assert(Number.isFinite(y)&&!path.blocked(u,v,last),String([name,x,z,y]))
      assert(!inCrater(x,z))
      const h=tihiFloor(x,z)
      if(h!=null)assert(Math.abs(h-y-home.alt)<1e-5)
      maxRise=Math.max(maxRise,Math.abs(y-(last??y)))
      eye.x=u;eye.z=v;eye.y=y+1.67
      last=y;samples++
    }
  }
}
assert(samples>44000&&maxRise<.201,String([samples,maxRise]))

// The walking boundary protects the crater interior. A pilot who
// lands within the rim can always get back to the public path.
const at=(x,z)=>{
  const [u,v]=toVilla(x,z)
  eye.x=u;eye.z=v;eye.y=path.floor(u,v)+1.67
}
at(1288.4,2211.2)
assert(path.blocked(...toVilla(1248,2314).slice(0,2)))
assert(!inCrater(1187.35,2262.15)&&!inCrater(1155.7,2294.9))
at(1248,2314)
for(let i=1;i<=640;i++){
  const x=1248-88*i/640,z=2314-11.25*i/640
  assert(!path.blocked(...toVilla(x,z).slice(0,2),eye.y-1.67),String([x,z]))
  at(x,z)
}
assert(!inCrater(1160,2302.75))
assert(path.blocked(...toVilla(1248,2314).slice(0,2)))
console.log('Maungawhau',samples,'walk samples,',projections,'deck probes,',
  triangles,'triangles, road contact',contact.toFixed(4),'m, minimum clearance',minimum.toFixed(3),'m, peak step',maxRise.toFixed(3),'m')
