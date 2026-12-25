// node test/terminal-annex.mjs [controls.json from terminal-sheds.py]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {propertySpans,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {annexSite,annexTop,correctAnnex} from '../src/auckland/architecture-annex-plan.js'
import {portBin} from '../src/auckland/architecture-terminal-bin-plan.js'
import {loaderSite,correctLoader} from '../src/auckland/architecture-loader-plan.js'
import {eastportPass} from '../src/auckland/architecture-eastport-plan.js'
import {sealedCircuit} from '../src/auckland/quay-terminal-paint.js'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {archived,indices,distant} from '../scripts/auckland/roof-halls-mesh.mjs'

const {point,units}=annexSite
const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/sheets/1_-2.js','utf8').split('"')[3],'base64'))
const source=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
const plain=unpackSheet(Buffer.from(raw))
const row=(s,id)=>s.b.find(r=>r[0]===id),lane=s=>s.r.find(r=>r[0]===809867663)
const {get,area,world}=district(),s=get('1_-2')
area(2311,-1255,331)
const ids=units.map(q=>q.id)
assert.equal(s.b.filter(annexSite.unit).length,2)
assert.deepEqual(s.b.filter(annexSite.unit),plain.b.filter(annexSite.unit))
assert.deepEqual(s.d,source.d)
assert.deepEqual(lane(s),lane(plain))
assert.deepEqual(lane(s).slice(0,7),lane(source).slice(0,7))
assert.deepEqual(lane(s)[7].slice(0,6),lane(source)[7].slice(0,6))
assert.deepEqual(lane(s)[7].slice(22),lane(source)[7].slice(14))
assert(sealedCircuit(s,lane(s)))
assert(!sealedCircuit({...s,b:s.b.filter(q=>q[0]!==ids[1])},lane(s)))
const original=structuredClone(source)
correctLoader(original)
for(const id of ids.concat([3920719,3920705,3920715,3920717])){
  for(const j of [q=>q[3]++,q=>q[1][2]++,q=>q[9]='current']){
    const changed=structuredClone(original)
    j(row(changed,id))
    const baseline=structuredClone(changed)
    correctAnnex(changed)
    assert.deepEqual(changed,baseline)
  }
}
for(const change of [q=>q[2]++,q=>q[7][12]++]){
  const changed=structuredClone(original)
  change(lane(changed))
  const baseline=structuredClone(changed)
  correctAnnex(changed)
  assert.deepEqual(changed,baseline)
}
correctAnnex(original)
assert.deepEqual(original.b.filter(annexSite.unit),s.b.filter(annexSite.unit))
assert.deepEqual(lane(original),lane(s))

const {n,p,size,raw:bytes}=archived('1_-2')
const current=outlook(bytes,false).city
const spans=previous(1,-2,p,n,size)
for(const [first] of [...annexSite.spans.slice(2),...loaderSite.spans.slice(2)]){
  const altered=Buffer.from(p)
  altered[first]^=1
  assert(!previous(1,-2,altered,n,size).some(q=>annexSite.unit(q.r||[])))
}
let prior
try{
  annexSite.spans[0]=0
  prior=outlook(archived('1_-2').raw,false).city
}finally{annexSite.spans[0]=n}
function packets(r){
  const {first,end}=spans.find(q=>q.r?.[0]===r[0])
  assert.equal(indices(current,first,end).length,0)
  const {position,count}=distant(s,r)
  let found=-1
  outer:for(let i=n*3;i<=current.position.length-position.length;i+=3){
    for(let k=0;k<position.length;k++)if(current.position[i+k]!==position[k])continue outer
    assert.equal(found,-1)
    found=i/3
  }
  assert(found>=n)
  return [indices(prior,first,end),indices(current,found,found+count)]
}

const [X,Z]=point(13,-36)
const loop=[...world.segments(X,Z,56)].filter(g=>g.id===809867663&&g.vertex>=6&&g.vertex<=22)
assert.equal(loop.length,9)
const probes=[]
for(const {half,ax,az,tx,tz,len} of loop){
  for(let d=0;d<len;d+=.13)for(const h of [-half,-.95,0,.95,half]){
    const x=ax+d*tx-h*tz,z=az+d*tz+h*tx
    assert(!world.blocked(x,z,.27))
    probes.push([x,z])
  }
}
assert(probes.length>2000)
const [cx,cz]=point(-44,-20),b=new District(world,cx-22,cz-22,44,0,2)
const paths=accessPaths(b,15)
const wire=[...propertySpans(b,survey(b,19),paths)].filter(q=>q.p.wire)
assert.equal(wire.length,1)
const {p:link}=wire[0]
assert(Math.abs(link.length-2.64055)<.001)
assert(!boundaryRuns(b,0).some(q=>Math.hypot(q.ax-link.ax,q.az-link.az)<.1))
const controls=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):[
  [[-60.02,-18.181,10.198],[-52.954,-19.089,10.203],[-46.019,-21.769,10.345]],
  [[19.075,-48.005,13.511],[21.945,-41.777,11.302],[28.042,-54.018,12.31],
    [30.842,-49.045,13.499],[31.858,-57.177,10.048]]
].map(rows=>rows.map(([a,c,y])=>[...point(a,c),y]))
const report=errors=>{
  const all=errors.filter(Number.isFinite).sort((a,b)=>a-b)
  return [all.length,all[Math.floor(all.length*.5)],all[Math.floor(all.length*.95)]]
}
let columns=0
for(const [k,id] of ids.entries()){
  const r=row(s,id),unit=annexSite.unit(r)
  const m=[...world.houses(X,Z,95,true)].find(q=>q.r===r)
  assert.deepEqual(r.slice(6),[6,1,0])
  assert(world.blocked(m.x,m.z,.18))
  const eaves=[]
  for(let a=0;a<16;a++){
    const [x,z]=k?point(18.46,-56.3+a):point(-63+a,-16.23)
    assert(!world.blocked(x,z,.23))
    eaves.push([x,z])
  }
  const [old,now]=packets(r)
  const measure=rays(controls[k],true)
  measure.mesh(prior.position,old,1800,-1800,1/32)
  const [hits,was]=report(measure.error())
  assert(hits>0&&was>.06)
  console.log('Prior skyline',id,hits,'of',controls[k].length,'controls, median',was.toFixed(3))
  for(const level of [0,1,2,3]){
    const test=rays(controls[k],true),road=rays(probes,'levels'),open=rays(eaves,'levels')
    let total=0
    function cast(p,i,x,z,scale=1){
      test.mesh(p,i,x,z,scale)
      road.mesh(p,i,x,z,scale)
      // At the west wing test the complete soffit above the ten
      // low island contacts. Through lanes still test every triangle.
      let soffit=i
      if(unit.through&&level!==3){
        soffit=[]
        for(let j=0;j<i.length;j+=3){
          const a=i[j],b=i[j+1],c=i[j+2]
          if(Math.max(p[3*a+1],p[3*b+1],p[3*c+1])>3.71)soffit.push(a,b,c)
        }
      }
      open.mesh(p.map((y,j)=>j%3===1?-y:y),soffit,x,z,scale)
      total+=i.length/3
    }
    if(level===3)cast(current.position,now,1800,-1800,1/32)
    else{
      const b=new District(world,m.x-.022,m.z-.022,.044,level,2)
      homes(b)
      const {parts,solids}=b.finish()
      assert.equal(solids.length,unit.barrel?8:10)
      for(const [x,z,w,d] of solids){
        if(unit.barrel){
          assert(Math.abs(Math.hypot(x-portBin.x,z-portBin.z)-3.2)<.001)
          assert(w===.245&&d===.245)
        }
        assert(probes.every(([u,v])=>Math.hypot(x-u,z-v)>1.37))
      }
      for(const g of parts){
        assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite)&&g.u.every(Number.isFinite))
        assert(g.id!=='urbanGlass'&&g.id!=='housePane')
        cast(g.p,g.i,b.ox,b.oz)
      }
    }
    assert(road.error().every(y=>!Number.isFinite(y)))
    assert(open.error().every((y,i)=>Number.isFinite(y)&&-y-world.terrain(...eaves[i])>3.8))
    const [count,med,p95]=report(test.error())
    console.log(id,level,total,'triangles, hits, median and P95',count,med.toFixed(3),p95.toFixed(3))
    assert.equal(count,controls[k].length)
    const equipment=unit.barrel?[2920,1440,840,180][level]:[520,165,165,0][level]
    assert(total<[1450,400,400,210][level]+equipment&&med<.065&&p95<.15)
  }
  for(const quality of [0,1]){
    const n=54,h=46,N=n*n,g=new Uint32Array(N*h)
    const options={n,h,spacing:quality?.68:1,ratio:6,below:25,quality}
    const {x0,z0,y0,step}=lightGrid(world,g,options,false,{x:m.x,z:m.z,y:14})
    const col=(j,y)=>!!g[j+Math.floor((y-y0)/step)*N]
    for(let j=0;j<N;j++){
      const x=x0+(j%n+.5)*step,z=z0+(Math.floor(j/n)+.5)*step
      if(Math.hypot(x-m.x,z-m.z)>3.34)continue
      const peak=annexTop(unit,x,z)
      assert(col(j,peak)&&!col(j,peak+step))
      assert.equal(col(j,6.7),!(unit.through&&eastportPass(x,z)))
      columns++
    }
  }
}
assert(columns>190)
console.log(probes.length,'lane probes,',columns,'daylight columns,',paths.length,'nearby path spans')
