// node test/high-bays.mjs [--survey path.json]
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {highBayFinish} from '../src/auckland/architecture-high-bay.js'
import {highBayPitch} from '../src/auckland/architecture-high-bay-plan.js'
import {measuredHeight} from '../src/auckland/architecture-ridges.js'
import {plateStamp,plateEnvelope} from '../src/auckland/architecture-plate-plan.js'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {supportedEnvelope} from '../src/auckland/architecture-support.js'
import {upperFloors} from '../src/auckland/architecture-towerlines.js'
import {pathBounds} from '../src/auckland/world.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {district} from './district.mjs'

const high=new Set([4136693,4102561,-1134679022,4013926,3990512,4067514,4079174,
  5212627,5212630,5215593,5215597,5215595])
const {world,area}=district(),survey=process.argv[2]==='--survey'
const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/skyline.js','utf8').split('"')[3],'base64'))
const sites=[]
let controls=0,faces=0,span=0,tiers=0
const cost=[0,0,0],prior=[0,0,0]
function load(m,level){
  const b=new District(world,m.x-.067,m.z-.067,.134,level,2)
  homes(b)
  return b
}

function access(d,low){
  // The opaque deck above the loading yard cannot change an existing
  // doorway. Compare the facade below the lowest contour triangle by
  // triangle. Include the automatic roller shutters and their framing.
  const floor=new Map()
  for(const [name,g] of d.batches){
    const points=[]
    for(let i=0;i<g.i.length;i+=3){
      const a=g.i[i]*3,b=g.i[i+1]*3,c=g.i[i+2]*3
      if(Math.max(g.p[a+1],g.p[b+1],g.p[c+1])>low-.125)continue
      for(const j of [a,b,c])points.push(g.p[j],g.p[j+1],g.p[j+2])
    }
    if(points.length)floor.set(name,points)
  }
  return floor
}

function check(m,far){
  const {r,id,s}=m
  const base=r[2]*.1,p=profile(m)
  assert(p.highBay&&p.form===10&&p.podium===7)
  assert.equal(highBayFinish(r),highBayFinish(far))
  assert.equal(plateStamp(r),plateStamp(far))
  for(const k of [1,2,3,4,6,7,8,9,10,11,12,13,14]){
    const stale=structuredClone(r)
    if(Array.isArray(stale[k]))stale[k].push(1)
    else stale[k]=(stale[k]??0)+1
    assert(!highBayFinish(stale))
  }
  const record=supportedEnvelope(plateEnvelope(r)),wall=record[3]*.1
  const layers=upperFloors(s,p,wall,record[10])
  const pitch=highBayPitch(r,s)
  const expected=[]
  for(const [k,{start,h,walls,ring}] of layers.entries()){
    const skin=k===pitch?.index&&measuredHeight(pitch.data,ring,pitch.wall)
    for(const e of walls){
      const cuts=skin?skin.bends(e):[0,1]
      const at=t=>[e.x+(e.u-e.x)*t,e.z+(e.v-e.z)*t]
      for(let j=1;j<cuts.length;j++){
        const [x,z]=at(cuts[j-1]),[u,v]=at(cuts[j])
        expected.push([x,base+start-.047,z,u,skin?skin(u,v):base+h,v,skin?skin(x,z):base+h])
      }
    }
  }
  tiers+=layers.length
  assert(expected.length>0)
  const {position,colour}=blocks([[s.i,s.j,[far]]])
  for(const [x,y,z,u,h,v,end] of expected){
    let match=false
    for(let i=0;i<position.length-11;i+=3){
      const form=colour[i/3*4+3]&31
      if(form!==10&&form!==18)continue
      if(Math.abs(position[i]-x)<.004&&Math.abs(position[i+2]-z)<.004&&Math.abs(position[i+1]-y)<.001&&
         Math.abs(position[i+6]-u)<.004&&Math.abs(position[i+8]-v)<.004&&
         Math.abs(position[i+7]-h)<.001&&Math.abs(position[i+10]-end)<.001){
        match=true
        break
      }
    }
    assert(match,JSON.stringify([id,x,y,z,u,h,v]))
  }
  for(let level=0;level<3;level++){
    const b=load(m,level),panels=b.batches.get('batten')
    assert(panels)
    for(const [x,y,z,u,h,v,end] of expected){
      let match=false
      const q=panels.p
      for(let j=0;j<q.length-11;j+=3){
        if(Math.abs(q[j]+b.ox-x)<.001&&Math.abs(q[j+1]-y)<.001&&Math.abs(q[j+2]+b.oz-z)<.001&&
           Math.abs(q[j+6]+b.ox-u)<.001&&Math.abs(q[j+7]-h)<.001&&
           Math.abs(q[j+8]+b.oz-v)<.001&&Math.abs(q[j+10]-end)<.001){
          match=true
          break
        }
      }
      assert(match,JSON.stringify([id,level,x,y,z,u,h,v]))
    }
    // Invalidate the single-level use claim only. Preserve all
    // coordinates, contour heights and names used by the yard signs.
    const storeys=r[7]
    let old
    try{
      r[7]++
      assert(!profile(m).highBay)
      old=load(m,level)
    }finally{r[7]=storeys}
    assert.deepEqual(access(b,base+wall),access(old,base+wall),id+' access')
    assert.deepEqual(old.obstacles,b.obstacles,id+' obstacles')
    const cover=(d,previous)=>{
      const g=d.batches.get('urbanGlass')
      if(!g)return
      for(let j=0;j<g.p.length-11;j+=12){
        const [x,y,z,u,,v,,h]=g.p.slice(j,j+8)
        const form=Math.floor(g.u[2*j/3]/512)
        if(h<=base+wall+1||form>6)continue
        assert(previous,id+' upper room')
        if(!level){
          faces++
          span+=Math.hypot(x-u,z-v)*(h-y)
        }
      }
    }
    cover(old,true)
    cover(b,false)
    for(const g of b.batches.values())assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite))
    const count=d=>[...d.batches.values()].reduce((n,g)=>n+g.i.length/3,0)
    cost[level]+=count(b)
    prior[level]+=count(old)
  }
}

for(const [i,j,rows] of JSON.parse(raw).skyline)for(const r of surveyBuildings(i,j,rows)){
  if(r[6]!==6||!r[10]?.length&&r[3]<180)continue
  controls++
  const id=r[0],s={x:i*1200,z:j*1200},m={r,id,s,...pathBounds(r[1],.1,s.x,s.z)}
  const confirmed=high.has(id)
  assert.equal(!!profile(m).highBay,confirmed,id)
  if(!confirmed&&!survey)continue
  area(m.x,m.z,560)
  const real=[...world.houses(m.x,m.z,350,true)].find(q=>q.id===id)
  if(!real&&!confirmed)continue
  assert(real)
  if(survey)sites.push({i,j,r:real.r,stamp:plateStamp(real.r),sky:plateStamp(r)})
  if(!confirmed)continue
  check(real,r)
  high.delete(id)
}
assert(!high.size&&controls>88&&faces>=1300&&span>130000)
assert(cost[0]<prior[0]&&cost[2]<=prior[2]*1.03)
if(survey)writeFileSync(process.argv[3],JSON.stringify(sites))
console.log({controls,tiers,faces,span:Math.round(span),prior,cost})
