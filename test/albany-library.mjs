import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {lettering} from '../src/auckland/lettering.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {treesIn} from '../src/auckland/forest.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {bandSite,platformFloor} from '../src/auckland/architecture-bandstands-plan.js'
import {parkStage} from '../src/auckland/architecture-bandstands.js'
import {oldStages} from '../src/auckland/architecture-bandstands-shell.js'
import {library,profile,applyLibrary} from '../src/auckland/architecture-albany-plan.js'
import {publicShell} from '../src/auckland/architecture-public-data.js'
import {publicApproach} from '../src/auckland/architecture-public-approaches.js'

const {world,area}=district()
const [x,z,a]=library.axis
const pt=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
const uv=(X,Z)=>[(X-x)*Math.cos(a)+(Z-z)*Math.sin(a),(Z-z)*Math.cos(a)-(X-x)*Math.sin(a)]
area(x,z,210)
const m=[...world.houses(x,z,18)].find(m=>m.id===library.id)
const {r}=m
const path=m.s.r.find(t=>t[0]===1481242713)
assert.equal(bandSite(r),library)
assert.equal(r[3],30)
assert.equal(r[4],55)
assert.equal(r[7],1)
assert.equal(publicShell(r)[0],'library')
assert(!publicApproach({region:world},m))
assert.deepEqual(path[7],[6362,21011,6381,21021,6396,21044,6435,21098,6513,21209])
assert.equal(platformFloor(...pt(0,5),world),library.deck)
assert.equal(platformFloor(...pt(0,5),{at:()=>({b:[]})}),null)
assert.equal(platformFloor(...pt(0,6.57),world),null)
const original=[library.id,[3242,10614,3266,10598,3279,10616,3300,10603,3340,10664,3279,10704,3237,10642,3254,10631],225,99,110,4674119,1,3,1,'Albany Memorial Library',[],[]]
const oldPath=[1481242713,12,156,2,128,50,'',[6362,21011,6427,21075,6513,21209]]
const moved=structuredClone(original)
moved[1][8]++
const other={b:[moved],r:[structuredClone(oldPath)]}
const unmoved=structuredClone(other)
applyLibrary(other)
assert.deepEqual(other,unmoved)
other.b=[structuredClone(original)]
other.r[0][7][2]++
applyLibrary(other)
assert.deepEqual(other.b[0],r)
assert.equal(other.r[0][7].length,6)
const register=structuredClone(other)
applyLibrary(other)
assert.deepEqual(other,register)
// A serif face on a lintel or tablet must be upright. The historic
// slab mode rotates even perfectly positioned text onto the ground.
function inscription(labels){
  const noop=()=>{}
  const ctx=new Proxy({},{get:(t,k)=>t[k]??noop})
  const old=globalThis.document
  try{
    globalThis.document={createElement:()=>({getContext:()=>ctx})}
    const rows=labels.filter(q=>['Albany Memorial Library','1914','1918'].includes(q[0]))
    assert.equal(rows.length,3)
    let count=0
    lettering({add({geometry,material}){
      const {normal,position}=geometry.attributes
      for(let k=0;k<position.count;k+=4){
        assert(Math.abs(normal.getY(k))<.001)
        assert(position.getY(k+2)-position.getY(k)>.088)
        count++
      }
      material.map.dispose()
      material.dispose()
      geometry.dispose()
    }},{},rows,0)
    assert.equal(count,3)
  }finally{
    if(old===undefined)delete globalThis.document
    else globalThis.document=old
  }
}
const counts=[]
let peak,obstacles
for(const level of [0,1,2,0]){
  const b=new District(world,Math.floor(m.x)-1,Math.floor(m.z)-1,3,level,1)
  if(counts.length===3)homes(b)
  else assert(parkStage(b,r))
  let cost=0,high=0,gate=0
  const {parts,solids,labels}=b.finish()
  const controls=new Set()
  for(const {p,i,n,u,id} of parts){
    assert(i.every(k=>k<p.length/3)&&p.every(Number.isFinite)&&u.every(Number.isFinite))
    assert(!['urbanGlass','housePane','retailGlass','siding'].includes(id))
    cost+=i.length/3
    for(let k=0;k<p.length;k+=3){
      const [s,t]=uv(p[k]+b.ox,p[k+2]+b.oz)
      const h=p[k+1]
      assert(Math.hypot(n[k],n[k+1],n[k+2])>=124)
      high=Math.max(high,h)
      if(t>15.67&&t<17.91){
        gate=Math.max(gate,h)
        if(Math.abs(s)<.502)assert(h>23.824,'Stone below the opening '+[level,s,t,h])
      }
      if(id==='archSlate'){
        for(const [j,[v,y]] of profile.entries())
          if(Math.abs(t-v)<.001&&Math.abs(h-y)<.001)controls.add(j)
      }
    }
  }
  assert.equal(controls.size,3)
  if(level<2)assert(labels.some(q=>q[0]==='Albany Memorial Library'))
  if(!level&&!counts.length)inscription(labels)
  assert(high>27.94&&high<28.14)
  assert(gate>24.434&&gate<24.607)
  peak??=high
  assert.equal(peak,high)
  obstacles??=solids
  assert.deepEqual(obstacles,solids)
  counts.push(cost)
  for(const u of [-.6,0,.6])for(let v=4;v<6.5;v+=.027){
    const q=pt(u,v)
    assert(groundAt(b,...q)+.137<platformFloor(...q,world))
  }
}
assert.equal(counts.pop(),counts[0])
assert(counts.every((v,i)=>v<[9950,6400,3300][i]))
const solids=[]
for(const oz of [-14640,-14580,-14520]){
  const b=new District(world,-4500,oz,60,0,1)
  homes(b)
  treesIn(b)
  streetscape(b)
  solids.push(...b.obstacles)
}
const position={}
const walker=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  groups:new Map([[1,{solids}]]),reindex:true,ready:[],stats:{compile:0},
  view:{camera:{position}},gardenSteps:{rebuild(){},at(){return -Infinity}}
})
walker.apply()
let samples=0,rise=0
function walk(line){
  for(const path of [line,line.slice().reverse()]){
    let prior=null
    for(let j=1;j<path.length;j++){
      const [a,b]=path[j-1],[c,d]=path[j]
      const n=Math.ceil(Math.hypot(c-a,d-b)*20)
      for(let i=0;i<=n;i++){
        const u=a+(c-a)*i/n,v=b+(d-b)*i/n
        const [x,z]=toVilla(...pt(u,v))
        const h=walker.floor(x,z,prior)
        if(prior!==null){
          rise=Math.max(rise,Math.abs(h-prior))
          assert(!walker.blocked(x,z,prior),'Path blocked '+[u,v])
        }
        position.x=x
        position.z=z
        prior=h
        samples++
      }
    }
  }
}
const lane=[]
for(let j=0;j<path[7].length;j+=2)lane.push(uv(-4800+path[7][j]*.05,-15600+path[7][j+1]*.05))
walk(lane)
for(const d of [-.313,-.13,0,.13,.313])walk([[d,19.221],[d,4.33]])
walk([[7,7.632],[5,-2.36],[-4.711,-2.5],[-5.019,6.747],[.252,7.739]])
assert(rise<.187,'Largest step '+rise)
for(const [u,v] of [[0,3.83],[2.521,2.12],[-.942,5.554],[.809,6.278],[1.33,17.133],[-1.33,17.131],[2.226,16.97]])
  assert(walker.blocked(...toVilla(...pt(u,v)).slice(0,2)),'Missing collision '+[u,v])

const file=new URL('../Auckland-data/outlook/-4_-13.js',import.meta.url)
const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
const start=16+raw.readUInt32LE(8)*14,p=raw.subarray(start+8)
const n=raw.readUInt32LE(start),len=raw.readUInt32LE(start+4)
const rows=oldStages(-4,-13,p,n,len,null)
assert.equal(oldStages(-4,-13,p,n,len,rows),rows)
assert.equal(oldStages(-4,-13,p,n+1,len,null),null)
const {first,end}=rows.find(q=>q.platform===library)
const city=outlook(raw,false).city
assert(city.index.every(k=>k<first||k>=end))
const far=blocks([[-4,-13,[r]]]),xyz=new Set()
for(const k of city.index)if(k>=n)xyz.add([...city.position.subarray(3*k,3*k+3)].join(','))
let high=0
for(let k=0;k<far.position.length;k+=3){
  const q=far.position
  const pos=[q[k]+4200,q[k+1],q[k+2]+15000]
  high=Math.max(high,q[k+1])
  assert(xyz.has(pos.map(s=>Math.round(s*32)).join(',')))
}
assert(Math.abs(high-peak)<.095)
p[first]^=1
assert.equal(oldStages(-4,-13,p,n,len,null),null)
console.log({samples,rise,counts,peak,packed:far.index.length/3})
