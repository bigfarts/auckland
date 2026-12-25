// node test/port-workshop.mjs [controls.json from port-workshop.py]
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
import {workshop,workshopHeight,workshopHost,workshopSpans} from '../src/auckland/architecture-port-workshop-plan.js'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {archived,indices,distant} from '../scripts/auckland/roof-halls-mesh.mjs'

const {get,world,area}=district(),s=get('1_-2'),id=3920705
const [x0,z0,t]=workshop.axis,c=Math.cos(t),sn=Math.sin(t)
const point=(u,v)=>[x0+c*u-sn*v,z0+sn*u+c*v]
const [X,Z]=point(94,-12)
area(X,Z,250)
const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/sheets/1_-2.js','utf8').split('"')[3],'base64'))
const bare=unpackSheet(raw)
const m=[...world.houses(X,Z,80,true)].find(q=>q.id===id)
const base=bare.b.find(r=>r[0]===id)
assert.deepEqual(m.r.slice(0,12),base)
assert.equal(m.r[13].length,51)
for(const r of [base,m.r]){
  assert(workshopHost(r))
  for(const edit of [r=>r[1][3]++,r=>r[11][0][5]++,r=>r[3]++,r=>r[5]++,r=>r[9]='current',
    r=>r[10][2][0]++,r=>r[13]?r[13][2]++:r.push([])]){
    const copy=structuredClone(r)
    edit(copy)
    assert(!workshopHost(copy)&&!workshopHost(copy,true))
  }
}
const {n,p,size,raw:bytes}=archived('1_-2')
const packet=outlook(bytes,false).city
const {first,end,r}=previous(1,-2,p,n,size).find(q=>q.r?.[0]===id)
assert(workshopHost(r,true)&&!workshopHost(r))
assert.deepEqual(r[1],base[1])
assert.deepEqual(r[11],base[11])
const bad=Buffer.from(p)
bad[first]^=4
assert(!previous(1,-2,bad,n,size).some(q=>q.r?.[0]===id))
let prior
try{
  workshopSpans[0]=0
  prior=outlook(archived('1_-2').raw,false).city
}finally{workshopSpans[0]=n}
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
  [41.107,-55.065,14.563],[50.878,-53.997,15.994],[68.933,-42.136,15.6],[80.061,29.045,14.445],
  [88.014,-9.859,18.521],[102.933,8.986,18.316],[117.002,5.949,10.207],[127.05,-5.018,12.262],
  [113.835,12.142,19.896],[126.146,24.928,19.95],[95.961,29.86,15.26],[109.009,28.087,15.169],
  [148.984,-13.932,14.818],[153.937,2.027,9.122],[106.059,14.155,8.579]
].map(([x,z,h])=>[...point(x,z),h])
const report=errors=>{
  const all=errors.filter(Number.isFinite).sort((a,b)=>a-b)
  return [all.length,all[Math.floor(all.length*.5)],all[Math.floor(all.length*.95)]]
}
const before=rays(controls,true)
before.mesh(prior.position,original,1800,-1800,1/32)
const baseline=report(before.error())
console.log('Old packed count, median and P95',baseline)
const clear=[],court=[],apron=[],lights=[]
for(let a=105.49;a<112.72;a+=.29)for(let b=8.75;b<16.58;b+=.29)court.push(point(a,b))
for(let a=37.08;a<69.72;a+=.137)apron.push([...point(a,42.73),7.171+.0008*(a-36)-.49044*.63])
for(let j=1;j<m.r[13].length;j+=5){
  const x=s.x+m.r[13][j]*.1,z=s.z+m.r[13][j+1]*.1
  lights.push([x,z,workshopHeight(x,z)+.037])
}
const paths=[]
for(const q of world.segments(X,Z,105)){
  if(![1153134764,1153134859,1153134860].includes(q.id))continue
  for(const w of [-q.half,0,q.half]){
    const path=[]
    for(let u=0;u<q.len;u+=.18){
      const x=q.ax+q.tx*u-w*q.tz,z=q.az+q.tz*u+w*q.tx
      if(Math.hypot(x-X,z-Z)>76)continue
      clear.push([x,z])
      path.push(toVilla(x,z))
    }
    if(path.length)paths.push(path)
  }
}
const tris=[]
for(const level of [0,1,2,3]){
  const test=rays(controls,true),obstructions=rays(clear,'levels'),pass=rays(court,'levels')
  const awning=rays(apron,true),panels=rays(lights,true)
  let total=0
  function cast(p,i,x,z,scale=1){
    for(const target of [test,obstructions,awning,panels])target.mesh(p,i,x,z,scale)
    pass.mesh(p.map((y,j)=>j%3===1?-y:y),i,x,z,scale)
    total+=i.length/3
  }
  if(level===3)cast(packet.position,fresh,1800,-1800,1/32)
  else{
    const b=new District(world,m.x-.022,m.z-.022,.044,level,2)
    homes(b)
    const {parts,solids}=b.finish()
    assert(!solids.length)
    // Preserve the finish on every walking tier. A single untextured
    // metal block can pass the roof checks and hide the recessed leaves.
    const triangles=id=>(parts.find(q=>q.id===id)?.i.length??0)/3
    assert(triangles('batten')>=130&&triangles('plaster')>=60)
    assert(triangles('urbanGlass')>=12&&triangles('archSign')>=94)
    const glass=parts.find(q=>q.id==='urbanGlass')
    assert(glass.u.every((v,k)=>k%2||Math.floor(v/512)===25))
    if(!level)assert(triangles('archRecess')>630)
    const elevation=rays([[13.32,8.418],[23.54,6.47],[18.35,8.17],[8.57,7.42]],'levels')
    for(const g of parts){
      assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite)&&g.u.every(Number.isFinite))
      cast(g.p,g.i,b.ox,b.oz)
      if(g.id==='archRecess')continue
      const p=[]
      for(let k=0;k<g.p.length;k+=3){
        const x=g.p[k]+b.ox-x0,z=g.p[k+2]+b.oz-z0
        p.push(z*c-x*sn,x*c+z*sn,g.p[k+1])
      }
      elevation.mesh(p,g.i,0,0)
    }
    const [left,right,centre,edge]=elevation.error()
    for(const y of [left,right])assert(y>131.14&&y<131.22)
    for(const y of [centre,edge])assert(y>131.41&&y<131.44)
  }
  const [hits,median,p95]=report(test.error())
  console.log('New',level,total,hits,median,p95,'awning',Math.max(...awning.error()),'lights',Math.max(...panels.error()))
  assert.equal(hits,controls.length)
  assert(median<.064&&median<baseline[1]*.3&&p95<.156)
  assert(awning.error().every(e=>e<.04)&&panels.error().every(e=>e<.025))
  assert(pass.error().every(y=>Math.abs(y+8.326)<.025))
  assert(obstructions.error().every(y=>y===-Infinity))
  tris.push(total)
}
console.log('Geometry',{tris,probes:clear.length,court:court.length,apron:apron.length})
assert(tris.every((n,k)=>n>0&&n<[6330,4010,2310,410][k]))
assert(clear.length>4200&&court.length===700&&apron.length>225)

const districtMesh=new District(world,X-91,Z-91,182,0,2)
streetscape(districtMesh)
const obstacles=districtMesh.finish().solids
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
let samples=0,rise=0,columns=0,clearCols=0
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
for(const p of court)assert(!walker.blocked(...toVilla(...p).slice(0,2)))
for(const u of [38,42,47,54,58,62,67])assert(walker.blocked(...toVilla(...point(u,42)).slice(0,2)))
for(const quality of [0,1]){
  const n=59,h=62,N=n*n,g=new Uint32Array(N*h)
  const options={n,h,spacing:quality?.68:1,ratio:6,below:22,quality}
  for(const [u,v] of [[55,-18],[109,12],[124,18],[145,-5]]){
    const [x,z]=point(u,v)
    g.fill(0)
    const grid=lightGrid(world,g,options,false,{x,z,y:15})
    const {step,y0}=grid,col=(j,y)=>!!g[j+Math.floor((y-y0)/step)*N]
    for(let j=0;j<N;j++){
      const a=grid.x0+(j%n+.5)*step,b=grid.z0+(Math.floor(j/n)+.5)*step
      const l=(a-x0)*c+(b-z0)*sn,r=(b-z0)*c-(a-x0)*sn
      const q=workshop.enclosed(l,r)
      if(!q||Math.min(q.right-l,l-q.left,r-q.top,q.end-r)<.32)continue
      const height=q.soffit?8.72:q.height(l,r)
      assert(col(j,height)&&!col(j,height+step))
      assert.equal(col(j,6.8),!q.soffit)
      if(q.soffit)clearCols++
      columns++
    }
  }
}
console.log('Walker and grid',{samples,rise,columns,clearCols})
assert(samples>8400&&rise<.048&&columns>17200&&clearCols>340)
