// node test/port-office.mjs [witnesses.json from port-office.py]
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
import {cargo,cargoOffice,cargoSpans,applyCargoOffice} from '../src/auckland/architecture-port-office-plan.js'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {archived,indices,distant} from '../scripts/auckland/roof-halls-mesh.mjs'

const {get,world,area}=district(),key='2_-2',s=get(key),id=3920709
const [x0,z0,t]=cargo.axis,c=Math.cos(t),sn=Math.sin(t)
const point=(u,v)=>[x0+c*u-sn*v,z0+sn*u+c*v]
const [X,Z]=point(129,-51.8)
area(X,Z,210)
const read=path=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+path+'.js','utf8').split('"')[3],'base64'))
const raw=read('sheets/'+key),source=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
const m=[...world.houses(X,Z,51,true)].find(q=>q.id===id)
const base=source.b.find(r=>r[0]===id)
assert(cargoOffice(m.r)&&!cargoOffice(base))
assert.deepEqual(unpackSheet(raw).b.find(r=>r[0]===id),m.r)
assert.deepEqual(s.d,source.d)
assert.equal(s.b.filter(q=>q[0]===id).length,1)
assert(!JSON.parse(read('skyline')).skyline.some(([i,j,rows])=>rows.some(r=>r[0]===id)))
for(const edit of [r=>r[1][3]++,r=>r[2]++,r=>r[3]++,r=>r[5]++,r=>r[6]++,r=>r[9]='current',
  r=>r[10].push([23,[1,2,3]]),r=>r[11].push([123,456]),r=>r.push([])]){
  const copy=structuredClone(base),other=structuredClone(m.r)
  edit(copy);edit(other)
  const rows=[structuredClone(copy)]
  applyCargoOffice(rows)
  assert.deepEqual(rows,[copy])
  assert(!cargoOffice(other))
}
const {n,p,size,raw:bytes}=archived(key)
const packet=outlook(bytes,false).city
const {first,end,r}=previous(2,-2,p,n,size).find(q=>q.r?.[0]===id)
assert.deepEqual(r,m.r)
const bad=Buffer.from(p)
bad[first]^=4
assert(!previous(2,-2,bad,n,size).some(q=>q.r?.[0]===id))
let prior
try{
  cargoSpans[0]=0
  prior=outlook(archived(key).raw,false).city
}finally{cargoSpans[0]=n}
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
const controls=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):[
  [2431.924,-1276.803,11.097],[2432.994,-1268.678,12.997],[2436.001,-1256.417,10.735],
  [2445.951,-1268.793,11.806],[2447.636,-1259.467,12.474],[2456.711,-1268.841,10.871],
  [2456.858,-1256.369,12.53],[2464.287,-1258.156,12.3],[2469.687,-1253.137,12.182],
  [2469.488,-1264.466,8.412],[2466.991,-1246.779,8.529],[2461.171,-1248.956,8.515],
  [2426.999,-1276.321,7.077],[2429.327,-1280.65,6.248],[2429.464,-1274.986,6.418],
  [2425.373,-1267.318,5.58],[2424.834,-1269.317,5.378]]
const report=errors=>{
  const all=errors.filter(Number.isFinite).sort((a,b)=>a-b)
  return [all.length,all[Math.floor(all.length*.5)],all[Math.floor(all.length*.95)]]
}
const before=rays(controls,true)
before.mesh(prior.position,original,3000,-1800,1/32)
const baseline=report(before.error())
console.log('Old packed count, median and P95',baseline)
const clear=[],paths=[],routes=new Set()
for(const q of world.segments(X,Z,55)){
  if(![1153134859,1153134760,1153134862].includes(q.id)||routes.has(q.ax+','+q.az+','+q.bx+','+q.bz))continue
  routes.add(q.ax+','+q.az+','+q.bx+','+q.bz)
  for(const w of [-q.half,0,q.half]){
    const path=[]
    for(let u=0;u<=q.len;u+=.14){
      const x=q.ax+q.tx*u-w*q.tz,z=q.az+q.tz*u+w*q.tx
      if(Math.hypot(x-X,z-Z)>39)continue
      clear.push([x,z]);path.push(toVilla(x,z))
    }
    if(path.length)paths.push(path)
  }
}
const steps=[],awnings=[],vents=[]
for(let k=0;k<200;k++){
  const i=Math.floor(k/100)*2,[z,h]=cargo.stair[i],[v,t]=cargo.stair[i+1]
  const r=.04+.92*(k%100)/99
  steps.push([...point(156.56,z+r*(v-z)),h+(t-h)*r])
}
for(let i=0;i<40;i++){
  const a=i/40
  awnings.push([...point(141.85+a*3.1,-63.72),5.83],
    [...point(146.72+a*3.12,-63.67),5.84],[...point(143.9+a*2,-39.42),5.74],
    [...point(105.5,-43.83+a*3.48),5.023+.01371*(-1.83+a*3.48)])
}
for(const u of [109.97,117.64,123.35,129.9,136.6]){
  for(const d of [-1,1])vents.push([...point(u,-51.639+.00421*(u-128)+d*.846),13.606])
}
const solids=[],tris=[]
for(const level of [0,1,2,3]){
  const test=rays(controls,true),obstructions=rays(clear,'levels')
  const flight=rays(steps,true),awning=rays(awnings,true),fittings=rays(vents,true)
  let total=0
  function cast(p,i,x,z,scale=1){
    for(const target of [test,obstructions,flight,awning,fittings])target.mesh(p,i,x,z,scale)
    total+=i.length/3
  }
  if(level===3)cast(packet.position,fresh,3000,-1800,1/32)
  else{
    const b=new District(world,m.x-.02,m.z-.02,.04,level,2)
    homes(b)
    const built=b.finish()
    assert.equal(built.solids.length,5)
    if(!level)solids.push(...built.solids)
    const tris=id=>(built.parts.find(q=>q.id===id)?.i.length??0)/3
    assert(tris('batten')>=64&&tris('plaster')>=30&&tris('urbanGlass')>=36)
    assert.equal(tris('archSign'),0)
    if(!level)assert(tris('archRecess')>180)
    // Check the glazing is in front of the wall across each pane.
    // A downpipe in front of one would interrupt the clerestory.
    const lights=[]
    for(let j=0;j<5;j++)for(let u=.21;u<5.65;u+=.049)
      lights.push([107.069+j*6.893+u,9.436,63.172])
    const north=rays(lights,true)
    for(const g of built.parts){
      assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite)&&g.u.every(Number.isFinite))
      cast(g.p,g.i,b.ox,b.oz)
      if(g.id==='paint'||g.id==='urbanGlass'){
        const p=[]
        for(let j=0;j<g.p.length;j+=3){
          const dx=g.p[j]+b.ox-x0,dz=g.p[j+2]+b.oz-z0
          p.push(c*dx+sn*dz,sn*dx-c*dz,g.p[j+1])
        }
        north.mesh(p,g.i,0,0)
      }
    }
    assert(north.error().every(y=>y<.03))
    assert(fittings.error().every(h=>h<.01))
  }
  const [hits,median,p95]=report(test.error())
  console.log('New',level,total,hits,median,p95,'steps',Math.max(...flight.error()),'awnings',Math.max(...awning.error()))
  assert.equal(hits,controls.length)
  assert(median<.049&&median<baseline[1]*.2&&p95<.126)
  assert(obstructions.error().every(y=>y===-Infinity))
  assert(awning.error().every(e=>e<.065))
  assert(flight.error().every(e=>e<.208))
  tris.push(total)
}
assert(tris.every((n,k)=>n>0&&n<[4500,3160,2640,446][k]))

const local=new District(world,X-55,Z-55,110,0,2)
streetscape(local)
solids.push(...local.finish().solids)
const eye={},walker=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  groups:new Map([[1,{solids}]]),reindex:true,ready:[],stats:{compile:0},
  view:{camera:{position:eye}},gardenSteps:{rebuild(){},at(){return -Infinity}}
})
walker.apply()
let samples=0,rise=0,columns=0
for(const route of paths)for(const line of [route,route.slice().reverse()]){
  let last=null
  for(const [x,z] of line){
    const h=walker.floor(x,z,last)
    assert(Number.isFinite(h)&&!walker.blocked(x,z,last),'Blocked at '+[x,z])
    if(last!=null)rise=Math.max(rise,Math.abs(h-last))
    eye.x=x;eye.z=z;last=h
    samples++
  }
}
const blocked=(a,b)=>walker.blocked(...toVilla(...point(a,b)).slice(0,2))
for(const p of [[122,-48],[103,-57],[103,-49],[156.54,-56.89],[101.98,-48.7],[103.9,-41]])assert(blocked(...p))
for(const p of [[156.6,-52.31],[156.5,-49.26],[101.37,-59.12],[107.36,-63.8]])assert(!blocked(...p))
for(let z=-44.23;z< -40.16;z+=.061){
  assert(!blocked(105.5,z))
  const [a,b]=point(105.5,z)
  const [x,v]=toVilla(a,b)
  assert(5.023+.01371*(z+42)-.069-walker.floor(x,v,null)>1.802)
}

for(const quality of [0,1]){
  const n=55,h=51,N=n*n,g=new Uint32Array(N*h)
  const options={n,h,spacing:quality?.68:1,ratio:6,below:19,quality}
  for(const [u,v] of [[107,-53],[145,-51]]){
    const [x,z]=point(u,v)
    g.fill(0)
    const grid=lightGrid(world,g,options,false,{x,z,y:11})
    const {step,y0}=grid,col=(j,y)=>!!g[j+Math.floor((y-y0)/step)*N]
    for(let j=0;j<N;j++){
      const a=grid.x0+(j%n+.5)*step,b=grid.z0+(Math.floor(j/n)+.5)*step
      const l=(a-x0)*c+(b-z0)*sn,r=(b-z0)*c-(a-x0)*sn
      const q=cargo.enclosed(l,r)
      if(!q||Math.min(q.right-l,l-q.left,r-q.top,q.end-r)<.28)continue
      const height=q.height(l,r)
      assert(col(j,height)&&!col(j,height+step)&&col(j,4.32))
      columns++
    }
  }
}
console.log('Walker and grid',{samples,rise,columns,tris})
assert(samples>5400&&rise<.05&&columns>3200)
