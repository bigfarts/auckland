import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {treesIn} from '../src/auckland/forest.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {bandSite,platformFloor} from '../src/auckland/architecture-bandstands-plan.js'
import {pergola,walkHeight,pergolaApproach} from '../src/auckland/architecture-pergola-plan.js'
import {oxideApproach} from '../src/auckland/architecture-pergola.js'
import {roadLayers} from '../src/auckland/paving.js'
import {laneStamp} from '../src/auckland/architecture-plan-stamp.js'

const {world,area}=district()
const [x,z,a]=pergola.axis
const pt=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
const uv=(X,Z)=>[(X-x)*Math.cos(a)+(Z-z)*Math.sin(a),(Z-z)*Math.cos(a)-(X-x)*Math.sin(a)]
area(x,z,164)
const {r,s}=[...world.houses(x,z,18)].find(m=>m.id===pergola.id)
assert.equal(bandSite(r),pergola)
assert(!bandSite([r[0],r[1],r[2]+1]))
assert.equal(platformFloor(x,z,{at:()=>({b:[]})}),null)
const lane=s.r.find(t=>t[0]===12263863)
assert.equal(laneStamp(lane),880530726)
assert.deepEqual(lane[7].slice(-6),[21028,16467,22528,16287,22699,16246])
const axial=roadLayers(new District(world,3420,4380,60,0,1)).items
assert.deepEqual(axial.filter(t=>t.oxide).map(t=>t.id),[12263863])
const basalt=s.l.filter(q=>q[2]==='rock'&&q[0]===5&&q[1]===11)
assert.equal(basalt.length,3)
const changed={b:[r],r:[[12263863,12,156,2,1024,50,'',
  [19106,16703,19137,16700,19219,16693,19244,16690,21028,16468,22525,16261,22699,16246]]]}
const prior=structuredClone(changed)
pergolaApproach(changed)
assert.deepEqual(changed,prior)

// Independent landing and tread medians. These are the returns on the
// centre line of the path, excluding the step edges and canopy.
for(const [u,h] of [[-21,89.006],[-14,88.858],[12,88.404],[14,88.319],
  [15,88.197],[16,88.069],[17,87.938],[18,87.831],[20.5,87.743],[24.5,87.68],[29,87.638]])
  assert(Math.abs(platformFloor(...pt(u,0),world)-h)<.039)

// The graded oxide walk crosses one terrain seam. Check every
// top triangle against the supporting triangles on both sides.
for(const level of [0,1]){
  let triangles=0
  for(const ox of [3360,3480]){
    const b=new District(world,ox,4320,120,level,1)
    const ground=(x,z)=>groundAt(b,x,z)
    oxideApproach(b,ground)
    const [{p,n,i,id}]=b.finish().parts
    assert.equal(id,'aggregate')
    const vertex=k=>[p[3*k]+ox,p[3*k+1],p[3*k+2]+b.oz]
    for(let j=0;j<i.length;j+=3){
      if(n[3*i[j]+1]<80)continue
      const a=vertex(i[j]),d=vertex(i[j+1]),c=vertex(i[j+2])
      for(const t of [.25,.5,.75])for(const w of [0,.5,1]){
        const [x,y,z]=a.map((v,k)=>v*(1-t)+t*(d[k]*w+c[k]*(1-w)))
        assert(y-ground(x,z)>.142)
      }
      triangles++
    }
  }
  assert.equal(triangles,2160)
}

const counts=[]
let expected
for(const level of [0,1,2]){
  const b=new District(world,Math.floor(x)-1,Math.floor(z)-1,3,level,1)
  homes(b)
  const data=b.finish()
  let n=0,highest=-Infinity,clear=Infinity
  for(const {p,i,u,n:ns,id} of data.parts){
    assert(p.every(Number.isFinite)&&u.every(Number.isFinite)&&i.every(k=>k<p.length/3))
    assert(!['screenGlass','housePane','archIron','retailGlass'].includes(id))
    n+=i.length/3
    for(let k=0;k<p.length;k+=3){
      assert(Math.hypot(ns[k],ns[k+1],ns[k+2])>=124)
      highest=Math.max(highest,p[k+1])
      const [s,t]=uv(p[k]+b.ox,p[k+2]+b.oz)
      if(id!=='aggregate'&&Math.abs(t)<1.935&&s<10.82)
        clear=Math.min(clear,p[k+1]-walkHeight(s))
    }
  }
  assert(data.parts.find(q=>q.id==='garden').i.length>3000)
  if(level<2)assert(data.parts.some(q=>q.id==='twine'))
  assert(clear>2.1&&clear<2.6)
  assert(highest>92&&highest<92.9)
  assert(n<[20500,9500,4000][level])
  counts.push(n)
  expected??=b.obstacles
  assert.deepEqual(b.obstacles,expected)
  if(level===2)continue
  // Actual pavement versus both sets of supporting ground triangles.
  for(let j=-120;j<=163;j++)for(let k=-55;k<=55;k++){
    const [u,v]=pt(j*.2,k*.2)
    const h=platformFloor(u,v,world)
    if(h!==null)assert(h-groundAt(b,u,v)>.14)
  }
}

const solids=[]
for(const ox of [3480,3540]){
  const b=new District(world,ox,4380,60,0,1)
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
for(const v of [0,.42,-.42,1.6,-1.6])walk([[-25,v],[31.25,v]])
for(const u of [20.75,24.4])walk([[u,-14],[u,14]])
const centre=[]
for(let j=8;j<lane[7].length;j+=2)
  centre.push(uv(2400+lane[7][j]*.05,3600+lane[7][j+1]*.05))
walk(centre)
assert(rise<.142)
for(const v of [-1,1]){
  assert(walker.blocked(...toVilla(...pt(11.22,v*.864)).slice(0,2)))
  assert(walker.blocked(...toVilla(...pt(0,v*3.21)).slice(0,2)))
}

// The signed historical page did not contain the small shelter.
// Compare against the fresh shell and ensure no duplicate envelope.
const file=new URL('../Auckland-data/outlook/2_3.js',import.meta.url)
const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
const city=outlook(raw,false).city
const direct=blocks([[2,3,[r]]])
const points=[]
for(let k=0;k<city.position.length;k+=3){
  const p=city.position.subarray(k,k+3)
  if(Math.hypot(3000+p[0]/32-x,4200+p[2]/32-z)<12)points.push([...p])
}
const model=[]
for(let k=0;k<direct.position.length;k+=3)
  model.push([direct.position[k]-3000,direct.position[k+1],direct.position[k+2]-4200].map(t=>Math.round(t*32)))
assert(model.length>=96)
assert.deepEqual(points,model)
console.log({samples,rise,counts,packed:points.length})
