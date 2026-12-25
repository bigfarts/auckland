// node test/port-forklifts.mjs [witnesses.json from port-forklifts.py]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,unpackSheet} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {forklifts,forkHost,forkSpans,applyForklifts} from '../src/auckland/architecture-forklifts-plan.js'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {archived,indices,distant} from '../scripts/auckland/roof-halls-mesh.mjs'

const {get,world,area}=district(),key='2_-2',s=get(key),id=3920707
const [x0,z0,t]=forklifts.axis,c=Math.cos(t),sn=Math.sin(t)
const point=(u,v)=>[x0+c*u-sn*v,z0+sn*u+c*v]
const [X,Z]=point(171,-51.45)
area(X,Z,210)
const read=path=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+path+'.js','utf8').split('"')[3],'base64'))
const raw=read('sheets/'+key),source=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
const m=[...world.houses(X,Z,51,true)].find(q=>q.id===id)
const base=source.b.find(r=>r[0]===id)
assert(forkHost(m.r)&&!forkHost(base))
assert.deepEqual(unpackSheet(raw).b.find(r=>r[0]===id),m.r)
assert.deepEqual(s.d,source.d)
assert.equal(s.b.filter(q=>q[0]===id).length,1)
assert(!JSON.parse(read('skyline')).skyline.some(([i,j,rows])=>rows.some(r=>r[0]===id)))
for(const edit of [r=>r[1][3]++,r=>r[2]++,r=>r[3]++,r=>r[5]++,r=>r[6]++,r=>r[9]='current',
  r=>r[10].push([23,[1,2,3]]),r=>r[11].push([123,456]),r=>r.push([])]){
  const copy=structuredClone(base),other=structuredClone(m.r)
  edit(copy);edit(other)
  const rows=[structuredClone(copy)]
  applyForklifts(rows)
  assert.deepEqual(rows,[copy])
  assert(!forkHost(other))
}
const {n,p,size,raw:bytes}=archived(key)
const packet=outlook(bytes,false).city
const {first,end,r}=previous(2,-2,p,n,size).find(q=>q.r?.[0]===id)
assert.deepEqual(r,m.r)
assert.deepEqual([first,end],[44,120])
assert.deepEqual([r[6],r[7],r[9]],[6,1,'Centra Forklifts'])
const bad=Buffer.from(p)
bad[first]^=4
assert(!previous(2,-2,bad,n,size).some(q=>q.r?.[0]===id))
assert(previous(2,-2,bad,n,size).some(q=>q.r?.[0]===3920709))
let prior
try{
  forkSpans[0]=0
  prior=outlook(archived(key).raw,false).city
}finally{forkSpans[0]=n}
const original=indices(prior,first,end)
assert(original.length>0)
assert(!indices(packet,first,end).length)
const {position,count}=distant(s,r)
let offset=-1
outer:for(let i=n*3;i<=packet.position.length-position.length;i+=3){
  for(let k=0;k<position.length;k++)if(packet.position[i+k]!==position[k])continue outer
  assert.equal(offset,-1)
  offset=i/3
}
assert(offset>=n)
const fresh=indices(packet,offset,offset+count)
const {roof,low,west}=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):{
  roof:[[2493.113,-1236.84,9.14],[2493.552,-1239.436,9.822],[2494.846,-1241.287,10.437],[2491.309,-1240.476,9.888],
    [2494.269,-1242.62,10.674],[2492.279,-1242.368,10.461],[2490.22,-1242.126,10.208],[2493.495,-1244.453,11.082],
    [2483.309,-1240.62,9.208],[2496.117,-1246.605,11.368],[2496.146,-1247.142,11.231],[2484.303,-1242.45,9.751],
    [2487.475,-1244.068,10.482],[2490.387,-1245.623,11.117],[2492.181,-1246.791,11.552],[2495.112,-1248.939,10.848],
    [2481.826,-1243.404,9.812],[2483.194,-1244.457,10.18],[2484.852,-1245.549,10.621],[2492.8,-1249.489,10.9],
    [2497.073,-1252.289,9.833],[2484.296,-1246.254,10.771],[2487.558,-1248.024,11.477],[2490.388,-1250.092,10.959],
    [2493.169,-1252.187,10.195],[2493.167,-1252.759,10.055],[2496.097,-1254.855,9.256],[2491.123,-1252.816,10.235],
    [2492.558,-1254.23,9.758],[2487.61,-1252.293,10.672],[2493.268,-1256.484,9.137],[2488.156,-1254.302,10.13],
    [2487.944,-1255.372,9.867],[2485.951,-1255.46,10.052],[2486.898,-1257.705,9.362],[2490.133,-1238.46,9.274],
    [2493.168,-1239.934,9.901],[2489.14,-1240.39,9.639],[2488.898,-1241.026,9.809],[2487.096,-1241.18,9.674],
    [2486.713,-1241.731,9.807],[2489.765,-1243.187,10.391],[2484.453,-1242.12,9.681],[2481.005,-1241.63,9.271],
    [2484.168,-1243.114,9.94],[2491.157,-1245.194,11.02],[2483.931,-1243.551,9.985],[2481.884,-1243.549,9.815],
    [2485.163,-1245.141,10.578],[2482.965,-1245.071,10.316],[2493.815,-1248.034,11.222],[2487.725,-1247.068,11.213],
    [2489.292,-1248.295,12.079],[2492.65,-1249.231,10.998],[2485.755,-1248.171,11.317],[2485.205,-1248.575,11.376],
    [2484.962,-1249.137,11.544],[2488.46,-1250.394,11.079],[2488.074,-1250.858,11.001],[2486.29,-1251.016,11.161],
    [2491.536,-1252.458,10.267],[2498.493,-1254.328,9.215],[2494.525,-1253.992,9.679],[2490.689,-1253.693,10.047],
    [2484.864,-1253.626,10.605],[2491.79,-1255.446,9.51],[2493.388,-1256.191,9.164],[2491.0,-1256.537,9.3],
    [2487.078,-1257.221,9.473]],
  low:[[2501.438,-1247.799,5.449],[2499.346,-1248.039,5.393],[2501.797,-1250.862,5.441],[2503.268,-1252.502,5.4],
    [2501.702,-1247.322,5.434],[2500.994,-1248.743,5.42],[2499.341,-1248.805,5.349],[2500.424,-1249.625,5.444],
    [2499.773,-1251.117,5.42],[2501.232,-1252.086,5.415],[2500.665,-1253.439,5.346],[2500.18,-1242.588,5.174],
    [2498.185,-1242.281,5.151],[2500.45,-1245.303,5.164],[2498.345,-1242.233,5.114],[2499.776,-1243.208,5.156],
    [2499.242,-1244.506,5.126],[2500.488,-1245.343,5.164],[2497.564,-1236.12,5.105],[2496.976,-1236.846,5.044],
    [2498.013,-1238.946,5.095],[2495.506,-1235.604,5.011],[2497.15,-1236.479,5.038],[2496.26,-1237.857,5.052],
    [2498.427,-1238.417,5.1],[2497.354,-1239.63,5.044]],
  west:[[2479.595,-1244.414,5.122],[2479.047,-1244.796,5.116],[2479.477,-1244.907,5.148],[2480.167,-1246.786,5.134],
    [2480.184,-1247.32,5.138],[2481.179,-1249.044,5.15],[2480.942,-1249.49,5.091],[2482.088,-1251.442,5.119],
    [2481.827,-1251.852,5.127],[2481.566,-1252.678,5.115]]
}
const report=errors=>{
  const all=errors.filter(Number.isFinite).sort((a,b)=>a-b)
  return [all.length,all[Math.floor(all.length*.5)],all[Math.floor(all.length*.95)]]
}
const before=rays(roof,true)
before.mesh(prior.position,original,3000,-1800,1/32)
const baseline=report(before.error())
console.log('Old packed count, median and P95',baseline)
const clear=[],paths=[],routes=new Set(),entry=[]
for(const q of world.segments(X,Z,54)){
  const key=q.ax+','+q.az+','+q.bx+','+q.bz
  if(![1153134859,1153134861,1153134862,809867661].includes(q.id)||routes.has(key))continue
  routes.add(key)
  for(const w of [-q.half,0,q.half]){
    const path=[]
    for(let u=0;u<=q.len;u+=.14){
      const x=q.ax+q.tx*u-w*q.tz,z=q.az+q.tz*u+w*q.tx
      if(Math.hypot(x-X,z-Z)>27)continue
      clear.push([x,z]);path.push(toVilla(x,z))
    }
    if(path.length)paths.push(path)
  }
}

const priorLow=rays(low,true)
priorLow.mesh(prior.position,original,3000,-1800,1/32)
const priorEast=report(priorLow.error())
console.log('Former east roof coverage and errors',priorEast)
assert(priorEast[0]>0&&priorEast[0]<low.length*.56&&priorEast[1]>4.0)
const covered=[]
function strip(x,z,u,v,soffit){
  const route=[]
  for(let k=0;k<=240;k++){
    const p=point(x+(u-x)*k/240,z+(v-z)*k/240)
    route.push(toVilla(...p))
    if(soffit)covered.push([...p,soffit])
    else entry.push(p)
  }
  paths.push(route)
}
for(const z of [-61.474,-60.92,-41.67,-42.018])strip(163.69,z,178.16,z,5.15)
strip(162.266,-54.294,162.266,-44.148,4.796)
strip(179.036,-62.636,179.036,-38.14)
strip(179.648,-54.04,179.648,-38.14)
// The service-room aisle exits through the short landing above
// the crossing. Walk around the yellow barrier in both directions.
const firstLeg=paths.length
strip(183.937,-61.84,183.937,-40.092)
strip(183.937,-40.092,181.255,-40.092)
strip(181.255,-40.092,181.255,-38.162)
strip(181.255,-38.162,183.937,-38.162)
paths.push(paths.splice(firstLeg).flat())
for(const x of [180.81,181.255,181.7]){
  const begin=paths.length
  strip(x,-31.629,x,-39.606)
  strip(x,-39.606,176.426,-39.606)
  paths.push(paths.splice(begin).flat())
}

const solids=[],tris=[]
for(const level of [0,1,2,3]){
  const upper=rays(roof,true),lower=rays(low,true),porch=rays(west,true)
  const obstruction=rays(clear,'levels'),headroom=rays(covered,'levels'),aisle=rays(entry,'levels')
  let total=0
  function cast(p,i,x,z,scale=1){
    for(const target of [upper,lower,porch,obstruction])target.mesh(p,i,x,z,scale)
    const underside=p.map((y,k)=>k%3===1?-y:y)
    headroom.mesh(underside,i,x,z,scale)
    aisle.mesh(underside,i,x,z,scale)
    total+=i.length/3
  }
  if(level===3)cast(packet.position,fresh,3000,-1800,1/32)
  else{
    const b=new District(world,m.x-.02,m.z-.02,.04,level,2)
    homes(b)
    const built=b.finish()
    assert.equal(built.solids.length,3)
    if(!level)solids.push(...built.solids)
    const count=id=>(built.parts.find(q=>q.id===id)?.i.length??0)/3
    assert(count('batten')>=36&&count('plaster')>=24&&!count('housePane')&&!count('archSign'))
    assert(count('urbanGlass')>=36&&count('roof')===16)
    if(!level)assert(count('archRecess')>159)
    for(const g of built.parts){
      assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite)&&g.u.every(Number.isFinite))
      cast(g.p,g.i,b.ox,b.oz)
    }
  }
  const [hits,median,p95]=report(upper.error()),[n,middle,high]=report(lower.error())
  const [nWest,mWest,pWest]=report(porch.error())
  console.log('New',level,total,hits,median,p95,'east',n,middle,high,'west',nWest,mWest,pWest)
  assert.equal(hits,roof.length)
  assert.equal(n,low.length)
  assert.equal(nWest,west.length)
  assert(median<.044&&median<baseline[1]*.46&&p95<.085)
  assert(middle<.046&&high<.122&&mWest<.042&&pWest<.146)
  assert(obstruction.error().every(y=>y===-Infinity))
  assert(headroom.error().every((y,k)=>y< -covered[k][2]&&y> -6.62))
  assert(aisle.error().every(y=>y< -4.71))
  tris.push(total)
}
assert(tris.every((n,k)=>n>0&&n<[2800,2150,1700,256][k]))

const local=new District(world,X-34,Z-34,68,0,2)
streetscape(local)
solids.push(...local.finish().solids)
const eye={},walker=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  groups:new Map([[1,{solids}]]),reindex:true,ready:[],stats:{compile:0},
  view:{camera:{position:eye}},gardenSteps:{rebuild(){},at(){return -Infinity}}
})
walker.apply()
let samples=0,rise=0,columns=0,walls=0
for(const route of paths)for(const line of [route,route.slice().reverse()]){
  let last=null
  for(const [x,z] of line){
    const h=walker.floor(x,z,last)
    assert(Number.isFinite(h)&&!walker.blocked(x,z,last),'Blocked at '+[x,z])
    if(last!=null)rise=Math.max(rise,Math.abs(h-last))
    eye.x=x;eye.z=z;last=h;samples++
  }
}
const blocked=(a,b)=>walker.blocked(...toVilla(...point(a,b)).slice(0,2))

for(const p of [[165,-54],[169,-59],[172,-43],[182,-58],[182,-49],[182,-43]])assert(blocked(...p))
for(const p of [[171,-61.2],[181,-61.8],[168,-41.82],[179.15,-49]])assert(!blocked(...p))
for(let k=0;k<=23;k++){
  const x=182.113+k*.5,z=-39.2525-.01682*(x-182)
  assert(blocked(x,z),'missing barrier')
  assert(!blocked(x,z+.87)&&!blocked(x,z-.87),'barrier wider than its surveyed edge')
}

for(const quality of [0,1]){
  const n=55,h=51,N=n*n,g=new Uint32Array(N*h)
  for(const [u,v] of [[170.31,-51.43],[182.486,-56.17],[177.72,-44.37]]){
    const [x,z]=point(u,v)
    g.fill(0)
    const options={n,h,spacing:quality?.68:1,ratio:6,below:19,quality}
    const grid=lightGrid(world,g,options,false,{x,z,y:11})
    const {step,y0}=grid,col=(j,y)=>!!g[j+Math.floor((y-y0)/step)*N]
    for(let j=0;j<N;j++){
      const [a,b]=forklifts.local(grid.x0+(j%n+.5)*step,grid.z0+(Math.floor(j/n)+.5)*step)
      const inside=([x,z,u,v],t=.135)=>a>x+t&&a<u-t&&b>z+t&&b<v-t
      if(inside([forklifts.l,forklifts.a,forklifts.r,forklifts.d])){
        const h=forklifts.height(a,b)
        assert(col(j,4.2)&&col(j,h)&&!col(j,h+1.3))
        columns++
      }
      for(const p of forklifts.low)if(inside(p.base)){
        assert(col(j,3.8)&&col(j,p.h(a,b))&&!col(j,6.7))
        walls++
      }
      for(const p of forklifts.covers)if(inside(p.edge)){
        assert(!col(j,3.8)&&col(j,p.h(a,b)))
        walls++
      }
    }
  }
}
console.log('Walker and grid',{samples,rise,columns,walls,tris})
assert(samples>5000&&rise<.061&&columns>1250&&walls>345)
