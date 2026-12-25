// node test/high-bay-roofs.mjs [controls.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {footprint} from '../src/survey/geometry.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {pathBounds,within} from '../src/auckland/world.js'
import {highBayPitch} from '../src/auckland/architecture-high-bay-plan.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {district} from './district.mjs'

const {world,area}=district()
const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/skyline.js','utf8').split('"')[3],'base64'))
const city=outlook(raw,true).city
const measured=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):null
const ids=new Set([4013926,4067514,4102561,4136693,-1134679022])
const p90=a=>a.sort((x,y)=>x-y)[Math.floor(a.length*.9)]
let checks=0,fittings=0,occupied=0

function voxels(fit,s){
  const {x,z}=pathBounds(fit.path,.1,s.x,s.z)
  let nTested=0
  for(const quality of [0,1]){
    const n=40,h=30,g=new Uint32Array(n*n*h)
    const opt={n,h,spacing:quality?.68:1,ratio:6,below:15,quality}
    const {x0,z0,y0,step}=lightGrid(world,g,opt,false,{x,z,y:fit.peak})
    for(let i=0;i<n*n;i++){
      const u=x0+(i%n+.5)*step,v=z0+(Math.floor(i/n)+.5)*step
      if(!within(fit.path,u-s.x,v-s.z,.1))continue
      const k=Math.floor((fit.height(u,v)-y0)/step)
      assert(k>=1&&k<h-1)
      assert(g[i+(k-1)*n*n]&&g[i+k*n*n]&&!g[i+(k+1)*n*n])
      nTested++
    }
  }
  assert(nTested>580)
  occupied+=nTested
}

function fixtures(r,s,fit){
  const items=[]
  for(let k=1;k<r[13].length;k+=5){
    const [a,b,w,d,h]=r[13].slice(k,k+5).map(q=>q*.1)
    if(!within(fit.path,a,b,.1))continue
    const x=a+s.x,z=b+s.z
    items.push([x,z,fit.height(x,z),h,w*d])
  }
  return items
}
function regular(fit,s){
  const {a,b,c,d}=pathBounds(fit.path,.1,s.x,s.z)
  const data=[]
  for(let i=1;i<26;i++)for(let j=1;j<24;j++){
    const x=a+i*(c-a)/26,z=b+j*(d-b)/24
    if(within(fit.path,x-s.x,z-s.z,.1))data.push([x,z,fit.height(x,z)])
  }
  assert(data.length>200)
  return data
}

for(const [i,j,rows] of JSON.parse(raw).skyline)for(const row of rows){
  const id=row[0]
  if(!ids.has(id))continue
  ids.delete(id)
  const {x,z}=pathBounds(row[1],.1,1200*i,1200*j)
  area(x,z,445)
  const m=[...world.houses(x,z,350,true)].find(q=>q.id===id)
  const {r,s}=m
  const fit=highBayPitch(r,s)
  assert(fit&&!highBayPitch(r,{x:s.x+1200,z:s.z}))
  assert.deepEqual(highBayPitch(row,s).data,fit.data)
  const changed=structuredClone(r)
  changed[10][fit.index][1][0]++
  assert(!highBayPitch(changed,s))
  const f=footprint(r,s)
  assert(Math.abs(f.height+f.base-fit.peak)<.001&&Math.abs(f.lower-r[3]*.1)<.001)
  voxels(fit,s)
  const lamps=fixtures(r,s,fit)
  fittings+=lamps.length
  const samples=measured?measured[id][1]:regular(fit,s)
  if(measured)assert.deepEqual(measured[id][0],[Math.round(fit.wall*10),...fit.data.slice(1)])
  const old=(r[2]+fit.rise)*.1
  const prior=p90(samples.map(q=>Math.abs(q[2]-old)))
  const errors=[]
  for(let level=0;level<5;level++){
    const query=rays(samples.concat(lamps),'levels')
    if(level<3){
      const d=new District(world,m.x-.027,m.z-.027,.054,level,2)
      homes(d)
      for(const q of d.finish().parts)query.mesh(q.p,q.i,d.ox,d.oz)
    }else{
      const far=level===4?city:blocks([[i,j,[row]]])
      query.mesh(far.position,far.index,0,0)
    }
    const hits=query.error()
    assert(hits.every(Number.isFinite))
    const e=p90(samples.map((q,k)=>Math.abs(hits[k]-q[2])))
    assert(e<.105&&e<prior*.15,id+' tier '+level+' p90 '+e)
    errors.push(+e.toFixed(3))
    for(const [k,[,,y,h,a]] of lamps.entries()){
      const rise=hits[samples.length+k]-y
      // Keep the existing skyline size cutoffs for small housings
      // and rooflights. None may hover over its old horizontal seat.
      if(level>=3&&a<(h?7.7:4.4))assert(Math.abs(rise)<.005)
      else if(h)assert(Math.abs(rise-h)<.011)
      else assert(rise>.07&&rise<.17)
    }
  }
  checks+=samples.length
  console.log(id,prior.toFixed(3),errors)
}
assert(!ids.size&&fittings===18&&(!measured||checks===11016))
console.log({checks,occupied,fittings})
