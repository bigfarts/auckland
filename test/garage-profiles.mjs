// Probe the folded tracks and sill in the same coordinate frame as
// the renderer. Include both the hand-operated and powered profiles.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {withSeed} from '../src/mesh.js'
import {District} from '../src/auckland/batch.js'
import {garageOpening,roller} from '../src/auckland/architecture-joinery.js'
import {oak,alloy,cedar,ribbed} from '../src/auckland/architecture-joinery-finish.js'
import {finishSources} from './wgsl-finish.mjs'

const world={roadAt(){}}
const x=.723,base=.115,colour=0x67615e
const A=new Vector3(),B=new Vector3(),C=new Vector3(),hit=new Vector3()
const close=(a,b,e=.0001)=>assert(Math.abs(a-b)<e,[a,b])
let rays=0,vertices=0

function shoot(packet,u,y){
  const ray=new Ray(new Vector3(x+u,base+y,.7),new Vector3(0,0,-1))
  let z=-Infinity
  for(const {p,i}of packet.parts){
    for(let k=0;k<i.length;k+=3){
      A.fromArray(p,i[k]*3)
      B.fromArray(p,i[k+1]*3)
      C.fromArray(p,i[k+2]*3)
      if(ray.intersectTriangle(A,B,C,true,hit))z=Math.max(z,hit.z)
    }
  }
  assert(Number.isFinite(z),'Open track or panel')
  rays++
  return z
}

function build(w,g,p,level){
  const b=new District(world,0,0,12,level,1)
  const hole=garageOpening(g,base,3)
  withSeed(17,()=>roller(b,p,g,base,3,()=>0,hole))
  const packet=b.finish()
  assert.equal(packet.gardenSteps.length,1)
  close(packet.gardenSteps[0].half,(w+.121)*.5)
  for(const {id,p,u} of packet.parts){
    assert(['paint','metal','plaster','housePane','joinery'].includes(id))
    assert(p.every(Number.isFinite)&&u.every(Number.isFinite))
  }
  return new Map(packet.parts.map(part=>[part.id,part]))
}

function chart(part,w,h,type,salt){
  const {p,u,n}=part
  let columns,rows,rolled=false
  for(let k=0;k<p.length/3;k++){
    const s=u[k*2],t=u[k*2+1]
    const a=Math.floor(s/16),b=Math.floor(t/8)
    assert.equal(a%8,type)
    assert.equal(b%64,salt&63)
    columns??=Math.floor(a/8)
    rows??=Math.floor(b/64)
    assert(columns>=1&&rows>=3)
    assert.equal(columns,Math.floor(a/8))
    assert.equal(rows,Math.floor(b/64))
    // All facets, including the raised centres, use the same grain.
    const tx=(p[k*3]-x)/(w-.092)+.5,ty=(p[k*3+1]-base)/h
    close(s-a*16-.25,tx*columns*.151,.0006)
    close(t-b*8-.25,ty*rows*.453,.0006)
    const z=n[k*3+2]/127
    if(z<.96)rolled=true
    vertices++
  }
  assert.equal(rows,Math.round(h/(type===ribbed||type===oak?.472:.502)))
  return rolled
}

const examples=[
  // Salt, width, height, finish, pressed, glass, measured plain sheet.
  [4,4.92,2.337,alloy,true,false,false],
  [1,4.87,2.13,alloy,true,true,false],
  [1,3.12,2.13,alloy,false,false,true],
  [34,2.65,2.07,oak,false,false,false],
  [20,4.56,2.34,cedar,false,false,false],
  [28,2.83,2.13,ribbed,false,false,false],
  [96,3.15,2.337,alloy,true,true,false]
]
for(const [salt,w,h,type,pressed,light,known]of examples){
  const g={w,t:x,height:h,sectional:known?colour:undefined}
  const p={salt,id:12,body:0xd0c3b4,frame:colour,trim:0xedeae8,accent:colour,modern:salt===96}
  const near=build(w,g,p,0)
  const mid=build(w,g,p,1)
  const packet={parts:[...near.values()]}
  assert.equal(chart(near.get('joinery'),w,h,type,salt),pressed)
  assert.equal(near.has('housePane'),light)
  assert.deepEqual([...mid.keys()].sort(),['paint','plaster'])
  // Check each change in slope across the jamb and the bottom gasket.
  for(const sign of [-1,1]){
    const at=t=>shoot(packet,sign*(w*.5+.014-t),.345)
    close(at(.013),-.164)
    assert(at(.03)<-.164&&at(.03)>-.171)
    close(at(.041),-.181)
    assert(at(.065)<-.181&&at(.065)>-.196)
    close(at(.08),-.197)
  }
  const at=y=>shoot(packet,.148,y)
  assert(at(.047)>at(.058)&&at(.058)>at(.064))
  close(at(.073),-.168)
  assert(at(.085)<-.168&&at(.085)>-.197)
  if(!near.has('metal')){
    assert(p.modern&&salt%3===0)
  }else{
    // The grip sits entirely above a moving joint and clear of the
    // raised field. Even the outer rim must stay on the same section.
    const pitch=h/Math.round(h/.502)
    const y=pressed?2*pitch+.034:[oak,ribbed].includes(type)?.847:1.72*pitch
    close(shoot(packet,0,y),-.143)
    if(pressed){
      assert(shoot(packet,0,2*pitch)<-.212)
      close(shoot(packet,0,2*pitch+.011),-.197)
      close(shoot(packet,0,2*pitch+.06),-.197)
    }
  }
}
const variants=finishSources('Auckland entrance finishes')
assert.equal(variants.length,2)
for(const {fragment}of variants){
  assert(fragment.includes('let vehicleDoor'))
  assert(fragment.includes('let span = counts * vec2f(0.151f, 0.453f)'))
  assert(fragment.includes('cross(up, normal) * jnSlope.x'))
}
console.log({profiles:examples.length,rays,vertices,variants:variants.length})
