// node test/bowling-greens.mjs — actual paint, worker mesh and clearance.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import greens from '../src/auckland/streetscape-green-survey.js'
import others from '../src/auckland/streetscape-court-survey.js'
import {BOWLS,courts,courtPosition,courtAt,crossesCourt,onCourt} from '../src/auckland/streetscape-courts.js'
import {sportPaving} from '../src/auckland/streetscape-court-paint.js'
import {sportsGrounds,courtKits} from '../src/auckland/streetscape-court-kit.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {check} from '../scripts/auckland/green-check.mjs'

const atlas=district(),{world,area}=atlas
const registered=new Set(),seen=new Set(),inks=new Set()
for(const text of Object.values(others)){
  const bytes=Buffer.from(text,'base64')
  for(let i=0;i<bytes.length;i+=18)registered.add(bytes.readUInt32LE(i))
}

const stats={sheets:0,pitches:0,area:0,mottled:0,banks:0,boundarySamples:0,mesh:[0,0,0],low:0,high:0}
function painted(q,b,sides){
  // Use the normal painting order. A streamed block receives the
  // complete shape in its own transform, even near a sheet boundary.
  const calls=[]
  let active=false
  const brush={
    save(){},restore(){},setLineDash(){},beginPath(){},moveTo(){},lineTo(){},arc(){},rect(){},
    transform(tx,tz,nx,nz,x,z){
      active=q.x===x&&q.z===z
      if(active)assert.deepEqual([tx,tz,nx,nz],[q.tx,q.tz,-q.tz,q.tx])
    },
    fillRect(...args){if(active)calls.push([this.fillStyle,...args])},
    stroke(){assert(!active)}
  }
  sportPaving(brush,b,2)
  assert.deepEqual(calls.shift(),[q.ink,-q.left,-q.back,q.length,q.width])
  for(const side of sides){
    const [ink,x,z,l,w]=calls.shift()
    assert.equal(ink,'rgb(14,190,243)')
    assert.deepEqual([l,w],side%2?[q.length,.4]:[.4,q.width])
    assert.deepEqual([x,z],[side===0?q.right-.4:-q.left,side===1?q.front-.4:-q.back])
  }
  assert.equal(calls.length,0)
}

function banks(q,level){
  // Isolate this centre so other pitches cannot account for any
  // triangles. The half-open worker bounds own each bank just once.
  const b=new District(world,q.x-.5,q.z-.5,1,level,1)
  assert.equal([...courtKits(b)].length,0)
  const [bank,...extra]=courtKits(b,true)
  assert.equal(bank.q,q)
  assert(bank.bank&&!extra.length)
  sportsGrounds(b)
  assert.equal(b.obstacles.length,0)
  assert.deepEqual([...b.batches.keys()],['paint'])
  const {p,n,i}=b.batches.get('paint')
  assert(i.length>0&&i.length<2100&&p.every(Number.isFinite))
  stats.mesh[level]+=i.length/3
  for(let j=0;j<p.length;j+=3){
    const x=p[j]+b.ox,z=p[j+2]+b.oz,h=p[j+1]-groundAt(b,x,z)
    assert(onCourt(q,x,z,.001)&&!onCourt(q,x,z,-.17))
    assert(Math.abs(Math.hypot(n[j],n[j+1],n[j+2])-1)<1e-5)
    stats.low=Math.min(stats.low,h);stats.high=Math.max(stats.high,h)
    assert(h<-.035&&h>-.22||h>.13&&h<.33,[q.id,level,h].join(' '))
  }
}

for(const [code,text] of Object.entries(greens)){
  const i=Math.round(code/32768),j=code-i*32768
  const bytes=Buffer.from(text,'base64')
  assert.equal(bytes.length%18,0)
  stats.sheets++
  for(let offset=0;offset<bytes.length;offset+=18){
    const id=bytes.readUInt32LE(offset)
    assert(!registered.has(id)&&!seen.has(id))
    seen.add(id)
    const x=i*1200+bytes.readUInt16LE(offset+4)*.025,z=j*1200+bytes.readUInt16LE(offset+6)*.025
    area(x,z,90)
    const found=[...courts(world,x,z)].filter(q=>q.id===id)
    assert.equal(found.length,1,id+' inactive')
    const [q]=found
    assert.equal(q.kind,BOWLS)
    assert(q.x===x&&q.z===z&&q.width>10&&q.length>20&&q.radius<31.01)
    const [r,g,b]=q.ink.match(/\d+/g).map(Number)
    assert(r>=10&&r<=45&&g>=190&&g<=211&&b>=242&&b<=252)
    const pigment=bytes.readUInt16LE(offset+16)
    assert.equal(r>=28,!!(pigment>>15))
    stats.mottled+=pigment>>15
    inks.add(q.ink)
    stats.pitches++
    stats.area+=q.length*q.width
    const control=check(atlas,{id,x,z,l:q.length,w:q.width,a:Math.atan2(q.tz,q.tx)})
    assert.deepEqual(control.conflict,{})
    assert.deepEqual(control.trim,[0,0,0,0],id+' clearance')
    assert(control.grade<=.196)
    const sides=[0,1,2,3].filter(n=>q.rim>>(n*2)&3)
    stats.banks+=sides.length
    for(const u of [-1,0,1])for(const v of [-1,0,1]){
      const [a,c]=courtPosition(q,u*q.left,v*q.back)
      assert(courtAt(world,a,c,.01))
      assert(!world.blocked(a,c,.01))
      assert(![...courts(world,a,c)].some(p=>p!==q&&onCourt(p,a,c,.1)))
      stats.boundarySamples++
    }
    assert(crossesCourt(world,{ax:x-1,az:z,bx:x+1,bz:z,half:.1}))
    for(const [a,c] of [[0,0],[q.left,q.front],[-q.left,-q.back]]){
      const [cx,cz]=courtPosition(q,a,c)
      painted(q,new District(world,cx-1,cz-1,2,0,1),sides)
    }
    for(const level of [0,1,2])banks(q,level)
  }
}
stats.area=Math.round(stats.area)
stats.pigments=inks.size
console.log(stats)
assert.equal(stats.sheets,52)
assert.equal(stats.pitches,69)
assert.equal(stats.mottled,23)
assert.equal(stats.banks,246)
assert(stats.pigments>50&&Math.abs(stats.area-81867)<5)
