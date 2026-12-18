import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {onHarbour,bridgeCoordinate,bridgePoint} from '../src/auckland/crossing.js'
import {stokesWalk} from '../src/auckland/stokes-boardwalk.js'
import {boardLevel,stokesBlocked,planks,railPoint} from '../src/auckland/stokes-levels.js'
import {outcrops} from '../src/auckland/coastal-mesh.js'
import {deckIndex,decodeDeck} from '../src/auckland/quay-access.js'
import {wharfX,wharfZ,wharfAngle,oneWa,rampEnd,rampY,rampZ,onewaBlocked} from '../src/auckland/onewa-levels.js'
import {openingFrame,outlook} from '../src/auckland/panorama.js'

const digits=n=>Math.round(n*10000)/10000
const source=readFileSync(new URL('../Auckland-data/docks.js',import.meta.url),'utf8')
const docks=JSON.parse(gunzipSync(Buffer.from(source.split('"')[3],'base64')))
const decks=docks.decks.map(decodeDeck),deck=deckIndex(decks)
const {world,area}=district()
assert.deepEqual([outlook.x,outlook.z,...outlook.pose],openingFrame)
area(-135,-3260)
assert.equal(world.at(-135,-3260).mesh.length,1201*1201)
const raw=world.at(-135,-3260)
assert.ok(raw.cliffs.some(([id])=>id===945992106))
assert.ok(raw.a.find(([kind,,,type])=>kind===8&&type===2))
assert.ok(world.terrain(...bridgePoint(1034,-12))>12)
assert.ok(world.terrain(...bridgePoint(1030,-12))<1.4)

let boardMetres=0,checks=0,maxStep=0,minGap=Infinity,maxGrade=0
for(const segment of planks){
  const {a,b,len,number}=segment
  boardMetres+=len
  const length=(u,v)=>Math.hypot(v.x-u.x,v.z-u.z)
  const altitude=(p,u,v)=>Math.abs((v.x-u.x)*(p.z-u.z)-(v.z-u.z)*(p.x-u.x))/length(u,v)
  // Short sides of the mitred turning landing can be significantly
  // steeper than the centre. Check both actual drawn triangles.
  const run=Math.min(altitude(a.left,b.left,b.right),altitude(b.right,a.left,a.right))
  maxGrade=Math.max(maxGrade,Math.abs(b.h-a.h)/run)
  const n=Math.ceil(Math.max(length(a.left,b.left),length(a.right,b.right))/.049)
  for(const side of [.083,.5,.917]){
    let previous
    for(let i=0;i<=n;i++){
      const left=railPoint(segment,'left',i/n),right=railPoint(segment,'right',i/n)
      const x=left.x+side*(right.x-left.x),z=left.z+side*(right.z-left.z)
      const y=boardLevel(x,z)
      assert.ok(Number.isFinite(y),'missing board at '+[number,x,z])
      assert.ok(y>=Math.min(a.h,b.h)-1.e-5&&y<=Math.max(a.h,b.h)+1.e-5)
      if(previous!=null)maxStep=Math.max(maxStep,Math.abs(y-previous))
      minGap=Math.min(minGap,y-world.terrain(x,z)-.132)
      if(side===.5){
        // The dead end by the water has a fixed railing.
        if(number||i/n*len>.19)assert.equal(stokesBlocked(x,z,y),false,'blocked at '+[x,z])
        const upper=onHarbour(x,z)
        if(upper){
          assert.equal(boardLevel(x,z,upper.height),undefined)
          assert.equal(world.bridges.at(x,z,world.terrain(x,z),upper.height).route.name,'Auckland Harbour Bridge')
          assert.ok(upper.height-y>6)
        }
        const [s,r]=bridgeCoordinate(x,z)
        assert.ok(Math.abs(s-1090.9)>5.12||Math.abs(r)>14.72)
      }
      previous=y
      checks++
    }
  }
}
assert.ok(maxStep<.005&&minGap>.1&&maxGrade<.083,JSON.stringify({maxStep,minGap,maxGrade}))
assert.ok(stokesBlocked(planks[0].a.x,planks[0].a.z,14.34))
assert.ok(stokesBlocked(-113.05,-3272.2,14.34))
assert.equal(boardLevel(-113.95,-3269.35),14.34)
assert.ok(!stokesBlocked(-113.95,-3269.35,14.34))

const c=Math.cos(wharfAngle),s=Math.sin(wharfAngle)
assert.ok(decks.some(p=>p.id===oneWa))
let last,wharfStep=0
for(let i=0;i<=504;i++){
  const u=rampEnd*i/504,v=u<29?0:rampZ(u)
  const x=wharfX+c*u+s*v,z=wharfZ-s*u+c*v
  const y=deck(x,z)
  assert.ok(y!=null&&Math.abs(y-rampY(u))<.001,'deck at '+[u,x,z])
  assert.equal(onewaBlocked(x,z),u>49.08,'unobstructed gangway to end guard at '+u)
  if(i)wharfStep=Math.max(wharfStep,Math.abs(y-last))
  last=y
}
assert.ok(wharfStep<.008)

const counts=[]
for(const level of [0,1,2]){
  const b=new District(world,-240,-3360,240,level,1)
  stokesWalk(b)
  const mask=new Uint8Array(244*244*4)
  for(let i=3;i<mask.length;i+=4)mask[i]=255
  outcrops(b,(x,z)=>world.terrain(x,z),mask,244,2)
  const {parts}=b.finish()
  for(const name of ['outcrop','lookoutDeck','lookoutRail','tidalConcrete']){
    assert.ok(parts.find(p=>p.id===name))
  }
  for(const p of parts){
    assert.ok(p.p.every(Number.isFinite)&&p.u.every(Number.isFinite)&&p.i.length%3===0)
    assert.ok(p.i.every(n=>3*n<p.p.length))
    assert.equal(p.n.length,p.p.length)
  }
  counts.push(parts.reduce((n,p)=>n+p.i.length/3,0))
}
console.log({boardMetres:digits(boardMetres),checks,maxStep:digits(maxStep),maxGrade:digits(maxGrade),
  minGap:digits(minGap),wharfChecks:505,wharfStep:digits(wharfStep),triangles:counts})
