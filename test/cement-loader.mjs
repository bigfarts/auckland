// Optional held-out and platform controls from cement-terminal.py.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {correctLoader,loaderSite,terminalTop} from '../src/auckland/architecture-loader-plan.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {archived,indices,distant} from '../scripts/auckland/roof-halls-mesh.mjs'

const app=district(),{area,get,world}=app
area(2311,-1255,328)
const s=get('1_-2'),point=loaderSite.point
const old=[
  [3920715,[11090,10849,11214,10894,11126,11135,11002,11089],35,61,61,9080978,2,2,0],
  [3920717,[10835,11033,10962,11078,10938,11148,10810,11103],35,110,110,11383728,1,4,0]
]
const rows=s.b.filter(r=>loaderSite.unit(r))
// The annex registration subsequently corrects the east bend. Exercise
// the earlier loader match against both complete source routes.
const sheet=gunzipSync(Buffer.from(readFileSync('Auckland-data/sheets/1_-2.js','utf8').split('"')[3],'base64'))
const source=JSON.parse(sheet.subarray(-sheet.readUInt32LE(16)))
const roads=[809867663,884266729].map(id=>source.r.find(q=>q[0]===id))
assert.equal(rows.length,2)
const active=structuredClone({b:old,r:roads})
correctLoader(active)
assert.deepEqual(active.b,rows)
for(const i of [0,1]){
  for(const stale of [q=>q.b[i][3]++,q=>q.b[i].push('detailed'),q=>q.r[i][7][2]++,q=>q.r[i][2]++]){
    const alt=structuredClone({b:old,r:roads})
    stale(alt)
    const untouched=structuredClone(alt.b)
    correctLoader(alt)
    assert.deepEqual(alt.b,untouched)
  }
}

const {n,p,size,raw}=archived('1_-2'),city=outlook(raw,false).city
const spans=previous(1,-2,p,n,size)
for(const [first] of loaderSite.spans.slice(2)){
  const changed=Buffer.from(p)
  changed[first]^=1
  assert(!previous(1,-2,changed,n,size).some(q=>loaderSite.unit(q.r||[])))
}
function packed(r){
  const {first,end}=spans.find(q=>q.r?.[0]===r[0])
  assert.equal(indices(city,first,end).length,0)
  const {position,count}=distant(s,r)
  let found=-1
  outer:for(let i=n*3;i<=city.position.length-position.length;i+=3){
    for(let j=0;j<position.length;j++)if(city.position[i+j]!==position[j])continue outer
    assert.equal(found,-1)
    found=i/3
  }
  assert(found>=n)
  const used=indices(city,found,found+count)
  assert(used.length>0)
  return {p:city.position,i:used}
}

const [X,Z]=point(-33,-26)
const roadsAtLoader=[...world.segments(X,Z,20)].filter(q=>q.k===9&&q.len>36&&q.len<38)
assert.equal(roadsAtLoader.length,2)
const probes=[]
for(const {ax,az,len,tx,tz,half} of roadsAtLoader){
  for(let d=0;d<len;d+=.15)for(const offset of [0,.83,-.83,half-.23,.23-half]){
    const x=ax+d*tx-offset*tz,z=az+d*tz+offset*tx
    if(Math.hypot(x-X,z-Z)>10)continue
    assert(!world.blocked(x,z,.21,m=>!insideArcade(m,x,z,.21,world)))
    probes.push([x,z,world.terrain(x,z)])
  }
}
assert(probes.length>1000)
const samples=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):null
let columns=0,min=Infinity
for(const [i,r] of rows.entries()){
  const unit=loaderSite.unit(r)
  const m=[...world.houses(X,Z,55,true)].find(q=>q.r===r)
  assert.deepEqual(r.slice(6),[6,1,0])
  assert.equal(insideArcade(m,m.x,m.z,.21,world),!!unit.open)
  const controls=samples?.[i]??(unit.open?
    [[-33.4,-26.33,26.32],[-33.4,-24.45,24.76],[-38,-27,16.59]]:
    [[-20,-43,9.744],[-11,-53,8.97],[-20,-31,9.735]]).map(([x,z,h])=>[...point(x,z),h])
  for(let level=0;level<=3;level++){
    const roof=rays(controls,true),low=rays(probes,'levels')
    let n=0
    function check(g,x,z,scale=1){
      roof.mesh(g.p,g.i,x,z,scale)
      const inverted=g.p.map((v,k)=>k%3===1?-v:v)
      low.mesh(inverted,g.i,x,z,scale)
      n+=g.i.length/3
    }
    if(level===3)check(packed(r),s.x+600,s.z+600,1/32)
    else{
      const b=new District(world,m.x-.022,m.z-.022,.044,level,2)
      homes(b)
      const {parts,solids}=b.finish()
      assert(parts.every(q=>q.id!=='urbanGlass'))
      assert.equal(solids.length,unit.open?6:0)
      for(const [a,b,w,d] of solids)for(const [x,z] of probes){
        assert(Math.hypot(x-a,z-b)>Math.hypot(w,d)+.21)
      }
      for(const g of parts){
        assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite)&&g.u.every(Number.isFinite))
        check(g,b.ox,b.oz)
      }
    }
    const errors=roof.error().sort((a,b)=>a-b)
    assert(errors.every(Number.isFinite))
    const med=errors[Math.floor(errors.length*.5)],p95=errors[Math.floor(errors.length*.95)]
    console.log('Loader',r[0],level,n,'triangles',errors.length,'controls, median and P95',med.toFixed(3),p95.toFixed(3))
    assert(n<(level===3?530:2800)&&med<.05&&p95<(unit.open?.12:.055))
    let covered=0
    for(const [k,y] of low.error().entries()){
      if(!Number.isFinite(y))continue
      covered++
      min=Math.min(min,-y-probes[k][2])
    }
    if(unit.open)assert(covered>400)
    else assert.equal(covered,0)
  }

  for(const quality of [0,1]){
    const n=62,h=52,N=n*n,g=new Uint32Array(N*h)
    const options={n,h,spacing:quality?.68:1,ratio:6,below:25,quality}
    const {x0,z0,y0,step}=lightGrid(world,g,options,false,{x:m.x,z:m.z,y:17})
    const col=(k,y)=>!!g[k+Math.floor((y-y0)/step)*N]
    for(let k=0;k<N;k++){
      const x=x0+(k%n+.5)*step,z=z0+(Math.floor(k/n)+.5)*step
      if(Math.hypot(x-m.x,z-m.z)>3)continue
      const peak=terminalTop(unit,x,z)
      assert(col(k,peak)&&!col(k,peak+step))
      assert.equal(col(k,6.5),!unit.open)
      columns++
    }
  }
}
assert(columns>155&&min>4.35)
console.log('Loader route samples',probes.length,'minimum measured mesh clearance',min.toFixed(3),'light columns',columns)
