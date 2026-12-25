// node test/bowling-shades.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {courts,courtAt} from '../src/auckland/streetscape-courts.js'
import {sportsGrounds,courtKits} from '../src/auckland/streetscape-court-kit.js'
import {greenRoofs} from '../src/auckland/streetscape-green-roofs.js'
import {greenShades} from '../src/auckland/streetscape-green-shades.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {shadePeaks,falsePeak} from '../src/auckland/vegetation-returns.js'
import {forest} from '../src/auckland/outlook-build.js'

const {world,area}=district()
const stats={hosts:0,roofs:0,posts:0,triangles:[0,0,0],removed:0}
const footprints=[],pins=[],plateLift=.132
const roads=r=>!(r.flags&6)&&(r.k<=17||r.k===21)
const local=(r,x,z)=>[(x-r.x)*Math.cos(r.angle)-(z-r.z)*Math.sin(r.angle),
  (x-r.x)*Math.sin(r.angle)+(z-r.z)*Math.cos(r.angle)]

function exercise(q,plan,level){
  const [cx,cz,,,width,eave,rise,form]=plan
  const x=cx*.01,z=cz*.01
  const b=new District(world,x-.5,z-.5,1,level,1)
  const active=[...courtKits(b,true)].filter(k=>k.cover)
  assert.equal(active.length,1,q.id+' cover lost at '+level)
  const {cover:r}=active[0]
  assert.equal(r.x,x)
  assert.equal(r.z,z)
  assert.equal(r.w,width*.005)
  for(const changed of [{...q,x:q.x+.03},{...q,width:q.width+.01},{...q,tx:-q.tx,tz:-q.tz}]){
    assert.equal([...greenShades(b,changed)].length,0)
  }
  const other=new District(world,x-1,z-.5,1,level,1)
  assert.equal([...greenShades(other,q)].length,0)
  sportsGrounds(b)
  assert.equal(b.obstacles.length,r.feet.length)
  for(const [a,c,u,v] of b.obstacles){
    assert(!world.roadAt(a,c,.18,roads)&&!world.blocked(a,c,.18))
    assert(!courtAt(world,a,c,.23))
    assert(u<.08&&v<.08)
    assert(r.eave-groundAt(b,a,c)>1.85)
    if(!level){
      assert(!pins.some(([px,pz])=>Math.hypot(px-a,pz-c)<.35))
      pins.push([a,c])
      stats.posts++
    }
  }
  // Find the actual underside of each 86 × 88 mm post. The ground
  // tile and the furniture can be at different levels during streaming.
  const transition=Object.assign(Object.create(b),{level:b.level?0:1})
  const points=b.batches.get('metal').p
  for(const [a,c] of b.obstacles){
    let low=Infinity
    for(let j=0;j<points.length;j+=3){
      const x=b.ox+points[j],z=b.oz+points[j+2]
      if(Math.abs(Math.hypot(x-a,z-c)-Math.hypot(.043,.044))<1e-5)
        low=Math.min(low,points[j+1])
    }
    for(const t of [b,transition]){
      assert(low-groundAt(t,a,c)-plateLift<-.05)
      assert(r.eave-groundAt(t,a,c)>1.85)
    }
  }
  let high=0,sheet=0
  for(const {p,n,i} of b.batches.values()){
    assert(p.every(Number.isFinite))
    stats.triangles[level]+=i.length/3
    for(let j=0;j<p.length;j+=3){
      high=Math.max(high,p[j+1])
      if(form===2){
        // The complete panel must follow the measured fall, even if
        // parts of the apron have a slightly different ground slope.
        const [u,v]=local(r,b.ox+p[j],b.oz+p[j+2])
        if(Math.abs(Math.abs(u)-r.l)<1e-5&&Math.abs(Math.abs(v)-r.w)<1e-5&&
          Math.abs(p[j+1]-plateLift-(eave+(v>0?rise:0))*.01)<1e-5)sheet++
      }
      assert(Math.abs(Math.hypot(n[j],n[j+1],n[j+2])-1)<1e-5)
    }
  }
  assert(Math.abs(high-plateLift-(eave+rise)*.01)<.08)
  if(form===2)assert.equal(sheet,4)
  if(r.l>4){
    assert(r.feet.length>=10)
    for(let i=1;i<r.feet.length;i++)assert(r.feet[i][0]-r.feet[i-1][0]<4)
  }
  if(!level)footprints.push(r)
}

for(const [id,[tx,tz,,,,plans]] of Object.entries(greenRoofs)){
  const x=tx*.025,z=tz*.025
  area(x,z,170)
  const q=[...courts(world,x,z)].find(t=>t.id===+id)
  assert(q)
  stats.hosts++
  const lines=survey(new District(world,x-36,z-36,72,0,1),12).lines
  for(const plan of plans){
    for(const level of [0,1,2])exercise(q,plan,level)
    // In particular, the tall wire fence should pass behind all four
    // adjacent roofs, with space for both roof trim and fence posts.
    const r=footprints.at(-1)
    for(const line of lines){
      if(line.k<4||line.k>8)continue
      for(let d=0;d<=line.length;d+=.05){
        const [u,v]=local(r,line.ax+d*line.tx,line.az+d*line.tz)
        assert(Math.max(Math.abs(u)-r.l,Math.abs(v)-r.w)>.075,q.id+' fence')
      }
    }
    stats.roofs++
  }
  for(const t of correctedTrees(new District(world,x-40,z-40,80,0,1))){
    for(const r of footprints){
      const [u,v]=local(r,t.x,t.z)
      assert(Math.abs(u)>=r.l+.18||Math.abs(v)>=r.w+.18,'Crown under cover '+t.key)
    }
  }
}

for(const [ix,iz,h] of shadePeaks){
  const x=ix+.5,z=iz+.5
  area(x,z,150)
  const raw=[...world.trees(x,z,.1)].filter(t=>Math.round(t.h*5)===h)
  assert.equal(raw.length,1)
  const t=raw[0]
  assert(footprints.some(r=>{
    const [u,v]=local(r,x,z)
    return Math.abs(u)<r.l&&Math.abs(v)<r.w
  }))
  assert(falsePeak(t))
  for(const k of ['inferred','tagged','reference'])assert(!falsePeak({...t,[k]:true}))
  assert(!falsePeak({...t,h:t.h+.2}))
  const i=Math.floor(x/1200),j=Math.floor(z/1200)
  const path=new URL('../Auckland-data/outlook/'+i+'_'+j+'.js',import.meta.url)
  const bytes=gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const count=data.getUint32(8,true)
  const match=(a,c,height)=>Math.hypot(a-x,c-z)<.015&&height===Math.round(h*.8)*.25
  let original=0
  for(let o=16;o<16+count*14;o+=14){
    const a=data.getUint16(o,true)*.02-24+i*1200,c=data.getUint16(o+2,true)*.02-24+j*1200
    if(match(a,c,data.getUint8(o+6)*.25))original++
  }
  assert.equal(original,1)
  const {stem}=forest(i,j,count,data)
  for(let k=0;k<stem.length;k+=4)assert(!match(stem[k],stem[k+2],stem[k+3]))
  stats.removed++
}
assert.equal(stats.hosts,10)
assert.equal(stats.roofs,51)
assert.equal(stats.posts,119)
assert.equal(stats.removed,12)
console.log(stats)
