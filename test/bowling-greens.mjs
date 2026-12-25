// node test/bowling-greens.mjs — actual paint, worker mesh and clearance.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {landMesh} from '../src/auckland/ground.js'
import greens,{greenCaps} from '../src/auckland/streetscape-green-survey.js'
import others from '../src/auckland/streetscape-court-survey.js'
import {greenAprons} from '../src/auckland/streetscape-green-aprons.js'
import {BOWLS,courts,courtPosition,courtAt,crossesCourt,onCourt,greenAttachment} from '../src/auckland/streetscape-courts.js'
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

const stats={sheets:0,pitches:0,area:0,mottled:0,banks:0,aprons:0,probes:0,boundarySamples:0,mesh:[0,0,0],low:0,high:0}
const joins=new Set()
function checkJoins(q,pieces,bridges){
  // Match each undercoat to one entire shared edge, including the small
  // T joints. Verify that it stays under the union, and that the two
  // colours can blend without passing through a court-line material.
  const areas=pieces.map(([x,z,l,w,ink])=>[x*.01,z*.01,l*.01,w*.01,ink])
  areas.push([-q.left,-q.back,q.length,q.width,q.ink])
  const near=(x,z)=>Math.abs(x-z)<1e-6
  const rgb=s=>s.match(/\d+/g).map(Number)
  let count=0
  for(const [i,[x,z,l,w,ink]] of areas.entries())for(let j=i+1;j<areas.length;j++){
    const [a,c,h,k,other]=areas[j]
    const left=Math.max(a,x),top=Math.max(z,c)
    const r=Math.min(a+h,x+l),d=Math.min(c+k,z+w)
    if(r-left<-.0001||d-top<-.0001||near(r,left)===near(d,top))continue
    const u=near(left,r)?0.32:0,v=near(top,d)?0.32:0
    assert(l>=u&&h>=u&&w>=v&&k>=v)
    assert(bridges.some(([style,m,n,s,t])=>style===ink&&near(m,left-u)&&near(n,top-v)&&
      near(m+s,r+u)&&near(n+t,d+v)))
    const A=rgb(ink),B=rgb(other)
    for(let index=0;index<=32;index++){
      const [red,green,blue]=A.map((a,i)=>a+(B[i]-a)*index/32)
      const family=(blue-72)/16
      assert(red>.028*255&&red<.184*255&&green>.739*255&&green<.835*255)
      assert(family>10.58&&family<11.32)
    }
    joins.add(q.id+':'+i+'-'+j)
    count++
  }
  assert.equal(bridges.length,count)
}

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
  const pieces=greenAprons[q.id]?.[5]||[]
  checkJoins(q,pieces,calls.splice(0,calls.length-pieces.length-1-sides.length))
  for(const [x,z,l,w,ink] of pieces)
    assert.deepEqual(calls.shift(),[ink,x*.01,z*.01,l*.01,w*.01])
  assert.deepEqual(calls.shift(),[q.ink,-q.left,-q.back,q.length,q.width])
  for(const side of sides){
    const [ink,x,z,l,w]=calls.shift()
    assert.equal(ink,'rgb(14,190,243)')
    assert.deepEqual([l,w],side%2?[q.length,.4]:[.4,q.width])
    assert.deepEqual([x,z],[side===0?q.right-.4:-q.left,side===1?q.front-.4:-q.back])
  }
  assert.equal(calls.length,0)
}

function apron(q,sides){
  const pieces=greenAttachment(q,greenAprons)
  assert.equal(pieces,greenAprons[q.id]?.[5])
  if(!pieces)return
  for(const change of [{x:q.x+.03},{width:q.width+.01},{tx:-q.tx,tz:-q.tz},{kind:1}])
    assert.equal(greenAttachment({...q,...change},greenAprons),undefined)
  const hosts=[...courts(world,q.x,q.z,60)]
  const road=r=>!(r.flags&6)&&(r.k<=17||r.k===21)
  for(const [u,v,l,w,ink] of pieces){
    stats.aprons++
    assert(l>0&&w>0)
    const [r,g,b]=ink.match(/\d+/g).map(Number)
    assert((r===8||r>=10&&r<=27)&&g>=190&&g<=211&&b>=242&&b<=252)
    for(const a of [u,u+l])for(const c of [v,v+w]){
      const [x,z]=courtPosition(q,.01*a,.01*c)
      assert(Math.max(Math.abs(q.x-x),Math.abs(q.z-z))<33)
      // An apron corner may be outside the pitch query radius.
      assert([...courts(world,x,z,0,true)].includes(q))
      painted(q,new District(world,x-.5,z-.5,1,0,1),sides)
    }
    for(let a=u;a<=u+l;a+=14)for(let c=v;c<=v+w;c+=14){
      const [x,z]=courtPosition(q,.01*a,.01*c)
      assert(!world.blocked(x,z,.05)&&!world.roadAt(x,z,.05,road))
      assert(!hosts.some(t=>onCourt(t,x,z,-.02)))
      stats.probes++
    }
  }
}

// The road bed and the playing surface have different levels.
function raisedPlane(){
  const packet={width:2,mask:new Uint8Array(16),pad:0,n:2,heights:[0,1,2,3],
    slopes:new Int16Array(8),tint:new Uint16Array(4),step:1}
  const mesh=landMesh(packet,{x:0,z:0,size:1,level:0},{ortho:{at(){return {}}},plantQuality:0})
  const {position,raised}=mesh.geometry.attributes
  const first=raised.array.indexOf(1)
  assert.equal(first,4)
  return position.getY(first)-position.getY(0)
}
const plateLift=raisedPlane()
const surveyed=new Map()
function checkCap(q,b,cap,p,i){
  const y=cap*.01+plateLift
  if(!b.level){
    assert(!surveyed.has(q.id))
    surveyed.set(q.id,[p,i])
    for(const change of [{z:q.z+.03},{length:q.length-.01},{tx:-q.tx,tz:-q.tz}])
      assert.equal(greenAttachment({...q,...change},greenCaps),undefined)
  }else assert.deepEqual([p,i],surveyed.get(q.id),'surveyed bank changes with detail')

  // Sample actual top faces and embedded feet every five centimetres
  // along their indexed edges. Identical vertices across the three
  // builds also cover crossovers between fine and coarse terrain.
  const vertex=j=>[p[j*3]+b.ox,p[j*3+1],p[j*3+2]+b.oz]
  let tops=0,feet=0
  for(let j=0;j<i.length;j+=3){
    const triangle=[vertex(i[j]),vertex(i[j+1]),vertex(i[j+2])]
    const upper=triangle.every(v=>v[1]>=y-.001)
    if(upper)tops++
    for(let k=0;k<3;k++){
      const a=triangle[k],c=triangle[(k+1)%3]
      if(!upper){
        if(a[1]>=y-.001||c[1]>=y-.001)continue
        feet++
      }
      const count=Math.ceil(Math.hypot(a[0]-c[0],a[2]-c[2])/.05)
      for(let u=0;u<=count;u++){
        const [x,h,z]=a.map((v,axis)=>v+(c[axis]-v)*u/count)
        const gap=h-groundAt(b,x,z)-plateLift
        if(upper)assert(gap>=.06&&h>=y-.001&&h<y+.09)
        else assert(gap<=-.04)
      }
    }
  }
  assert(tops>180&&feet===tops)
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
  const cap=greenAttachment(q,greenCaps)
  if(cap!=null)checkCap(q,b,cap,p,i)
  stats.mesh[level]+=i.length/3
  for(let j=0;j<p.length;j+=3){
    const x=p[j]+b.ox,z=p[j+2]+b.oz,h=p[j+1]-groundAt(b,x,z)
    assert(onCourt(q,x,z,.001)&&!onCourt(q,x,z,-.17))
    assert(Math.abs(Math.hypot(n[j],n[j+1],n[j+2])-1)<1e-5)
    stats.low=Math.min(stats.low,h);stats.high=Math.max(stats.high,h)
    const above=cap==null?h:h-plateLift
    assert(h<-.035&&h>-.22||above>(cap==null?.13:.06)&&above<.33,[q.id,level,h].join(' '))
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
    apron(q,sides)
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
stats.joins=joins.size
stats.area=Math.round(stats.area)
stats.pigments=inks.size
console.log(stats)
assert.equal(stats.sheets,52)
assert.equal(stats.pitches,69)
assert.equal(stats.mottled,23)
assert.equal(stats.banks,246)
assert.equal(stats.aprons,19)
assert.equal(stats.joins,25)
assert.equal(surveyed.size,2)
assert.equal(surveyed.size,Object.keys(greenCaps).length)
assert(stats.probes>48000)
assert(stats.pigments>50&&Math.abs(stats.area-82082)<5)
