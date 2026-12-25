// node test/park-shelters.mjs
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {dwelling,frontage} from '../src/auckland/architecture-front.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {gardenShelters,gardenPaving,shelterShape} from '../src/auckland/architecture-park-shelter-plan.js'
import {bandSite,platformFloor,stageVolumes} from '../src/auckland/architecture-bandstands-plan.js'
import {parkStage} from '../src/auckland/architecture-bandstands.js'
import {oldStages} from '../src/auckland/architecture-bandstands-shell.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'

const {world,area}=district()
const s=gardenShelters.find(q=>q.id===3744717)
const [x,z,a]=s.axis,c=Math.cos(a),d=Math.sin(a)
const pt=(u,v)=>[x+u*c-v*d,z+u*d+v*c]
area(x,z,180)
const m=[...world.houses(x,z,36)].find(h=>h.id===s.id)
assert.equal(bandSite(m.r),s)
assert(!dwelling(m.r)&&!frontage({region:world},m)&&insideArcade(m,x,z,.22,world))
assert.equal(platformFloor(x,z,world),s.deck)
const bad=m.r.slice()
bad[2]++
assert(!bandSite(bad))
assert.equal(platformFloor(x,z,{at:()=>({b:[bad]})}),null)

const {posts,slats}=shelterShape(s)
assert.equal(posts.length,8)
assert.equal(slats.length,10)
assert(Math.abs((s.peak-s.eave)/s.edge-.357935)<.001)
const [,axes,volumes]=stageVolumes.find(([id])=>id===s.id)
assert.deepEqual(axes,s.axis)
for(const [l,f,r,g,low,high] of volumes){
  assert(low<high&&l<r&&f<g)
  if(low<s.cornice)assert(Math.min(Math.abs(f),Math.abs(g))>2)
}
assert(volumes.some(v=>v[5]===s.peak))

// The new spur joins the existing public pavement at both edges.
// Do not draw beneath an altered walk or a replacement building.
const ring=[],ctx={save(){},restore(){},transform(){},beginPath(){},closePath(){},fill(){},
  moveTo(...p){ring.push(p)},lineTo(...p){ring.push(p)}}
for(const tile of [{b:[bad],r:m.s.r},{b:[m.r],r:[]},m.s]){
  gardenPaving(ctx,{region:{at:()=>tile},size:60,cx:x,cz:z},2,'#eee')
  assert.equal(ring.length,tile===m.s?4:0)
}
for(const [u,v] of [ring[0],ring[3]]){
  const q=world.roadAt(...pt(u,v),1,r=>r.id===s.walk.id)
  assert(q&&q.d<.075)
}

const counts=[]
let solids
for(const level of [0,1,2,0]){
  const b=new District(world,Math.floor(m.x)-1,Math.floor(m.z)-1,3,level,1)
  if(counts.length===3)homes(b)
  else assert(parkStage(b,m.r))
  const data=b.finish(),poles=new Set(),levels=new Set()
  let n=0,high=-Infinity
  for(const {i,p,n:normal,u,id} of data.parts){
    assert(i.every(t=>t<p.length/3)&&p.every(Number.isFinite)&&u.every(Number.isFinite))
    assert(!/glass|pane|siding/i.test(id))
    for(let k=0;k<p.length;k+=3){
      assert(Math.hypot(normal[k],normal[k+1],normal[k+2])>=124)
      high=Math.max(high,p[k+1])
      levels.add(Math.round(p[k+1]*1000))
      if(Math.abs(p[k+1]-s.run.top)<.001){
        const v=c*(p[k+2]+b.oz-z)-d*(p[k]+b.ox-x)
        for(const q of slats)if(Math.abs(v-q-.06)<.001)poles.add(q)
      }
    }
    n+=i.length/3
  }
  assert(Math.abs(high-s.spire)<.001)
  for(const y of [s.deck,s.cap,s.eave,s.peak])assert(levels.has(Math.round(y*1000)))
  assert.equal(poles.size,10)
  assert(n<[10000,9000,3000][level])
  assert.equal(b.crowns.length,28)
  assert.equal(b.crowns.filter(t=>t.deck).length,18)
  solids??=b.obstacles
  assert.deepEqual(b.obstacles,solids)
  counts.push(n)
  if(level<2)for(let u=-3.7;u<14.21;u+=.23)for(let v=-3.77;v<3.77;v+=.21){
    const point=pt(u,v)
    assert(groundAt(b,...point)+.137<s.deck)
    assert.equal(platformFloor(...point,world),s.deck)
  }
}
assert.equal(counts.pop(),counts[0])
assert.equal(solids.length,14)

const position={}
const walker=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  groups:new Map([[1,{solids}]]),reindex:true,ready:[],stats:{compile:0},
  view:{camera:{position}},gardenSteps:{rebuild(){},at(){return -Infinity}}
})
walker.apply()
let rise=0,samples=0
function walk(line){
  for(const path of [line,line.slice().reverse()]){
    let prior=null
    for(let k=1;k<path.length;k++){
      const [p,q]=path[k-1],[t,v]=path[k]
      const count=Math.ceil(Math.hypot(p-t,q-v)*20)
      for(let j=0;j<=count;j++){
        const u=p+(t-p)*j/count,w=q+(v-q)*j/count
        const [X,Z]=toVilla(...pt(u,w)),h=walker.floor(X,Z,prior)
        if(prior!=null){
          rise=Math.max(rise,Math.abs(h-prior))
          assert(!walker.blocked(X,Z,prior),'Blocked '+[u,w,h+home.alt])
        }
        position.x=X;position.z=Z
        prior=h
        samples++
      }
    }
  }
}
for(const delta of [-.15,0,.15]){
  for(const v of [-1,1]){
    const entry=[[-16.19+delta,-6.30],[-13.29+delta,-1.4],[-12.43+delta,-.04]]
    walk([...entry,[-4,.088+delta],[0,delta],
      ...[[0,1.672],[3.4,1.672],[4.2,2.02],[5.9,2.02],[6.92,1.672],[8.2,1.672],[9.1,2.02],
        [11,2.02],[11.85,1.672],[13.1,1.672],[13.7,2.2],[15.4,2.2]].map(([u,t])=>[u,v*t+delta])])
  }
  for(const u of [0,7.46,12.32])walk([[u+delta,1.68],[u+delta,-1.68]])
}
assert(rise<.17)
for(const [u,v] of [...posts,...s.beds])assert(walker.blocked(...toVilla(...pt(u,v)).slice(0,2)),'Post or foliage '+[u,v])

const {i,j}=m.s
const file=new URL('../Auckland-data/outlook/'+i+'_'+j+'.js',import.meta.url)
const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
const start=16+raw.readUInt32LE(8)*14,p=raw.subarray(start+8)
const n=raw.readUInt32LE(start),len=raw.readUInt32LE(start+4)
const rows=oldStages(i,j,p,n,len,null)
const [{first,end,platform}]=rows
assert.equal(platform,s)
assert.equal(oldStages(i,j,p,n,len,rows),rows)
assert.equal(oldStages(i,j,p,n+1,len,null),null)
const city=outlook(raw,false).city
assert(city.index.every(k=>k<first||k>=end))
const far=blocks([[i,j,[m.r]]]),points=new Set()
for(const k of city.index)if(k>=n){
  const q=city.position
  points.add([q[3*k],q[3*k+1],q[3*k+2]].join(','))
}
for(let k=0;k<far.position.length;k+=3){
  const q=far.position
  const xyz=[q[k]-i*1200-600,q[k+1],q[k+2]-j*1200-600]
  assert(points.has(xyz.map(t=>Math.round(t*32)).join(',')))
}
p[first]^=1
assert.equal(oldStages(i,j,p,n,len,null),null)
console.log(s.id,{counts,far:far.index.length/3,solids:solids.length,samples,rise})
