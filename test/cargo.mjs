import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {buildPier} from '../src/auckland/quays.js'
import {dimensions,cargoIndex,freightFinish} from '../src/auckland/freight.js'
import {ships} from '../src/auckland/freighters.js'
import {checkDigit} from '../src/auckland/freight-stamps.js'

import {carriers,carrierAt} from '../src/auckland/freight-parking.js'
import {carrierBody,parkedFleet} from '../src/auckland/freight-carriers.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {District} from '../src/auckland/batch.js'
import {pavedApron,channel} from '../src/auckland/quay-profile.js'
import {yardBays} from '../src/auckland/quay-yard-paint.js'
import {district} from './district.mjs'
import {Vector3} from '../vendor/three/three.module.js'

// BIC's published worked example, https://www.bic-code.org/bic-codes/
assert.equal(checkDigit('BICU123456'),5)

const source=readFileSync(new URL('../Auckland-data/docks.js',import.meta.url),'utf8')
const docks=JSON.parse(gunzipSync(Buffer.from(source.split('"')[3],'base64')))

// The marina uses the returned material for both the outdoor and the
// stencil-bearing versions. An undefined result fails on the first tile.
const programs=new Set()
for(const texture of [null,{}]){
  const material={}
  assert.equal(freightFinish(material,texture),material)
  programs.add(material.customProgramCacheKey())
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',
    fragmentShader:'#include <color_fragment>\n#include <normal_fragment_maps>'}
  material.onBeforeCompile(shader)
  assert.ok(shader.vertexShader.includes('panel=uv'))
  assert.ok(shader.fragmentShader.includes('diffuseColor.rgb=paint'))
  assert.ok(shader.fragmentShader.includes('ridge*inversesqrt'))
  assert.equal(shader.uniforms.freightCodes?.value,texture??undefined)
}
assert.equal(programs.size,2)

const block=cargoIndex(docks)
let units=0,chilled=0,leads=0
for(const row of docks.cargo){
  const {x,z,y,angle,full,cold,high,n}=dimensions(row)
  assert.ok(block(x,z)&&Number.isFinite(angle)&&Number.isFinite(y)&&n>0)
  const end=full?6.076:3.009
  assert.ok(block(x+end*Math.cos(angle),z+end*Math.sin(angle)))
  units+=n
  if(cold)chilled+=n
  if(row[7]){
    assert.ok(cold&&high&&full&&row[7]>0&&row[7]<200)
    leads+=n
  }
}
assert.ok(units>3500&&chilled>200&&leads>100)
const triangles=[]
for(const level of [0,1]){
  const {parts}=buildPier({x:2800,z:-1600,level,ships,decks:[],walls:[],marks:[],
    cranes:docks.cranes,cargo:docks.cargo,cold:true,lights:docks.lights})
  if(level){
    // Four walls and a roof per sealed box plus additional deck cargo.
    const p=parts.find(p=>p.id==='freight')
    assert.ok(p.i.length>units*30)
  }
  for(const {p,n,u,i} of parts){
    assert.ok(p.every(Number.isFinite)&&u.every(Number.isFinite)&&n.every(Number.isFinite))
    assert.equal(p.length,n.length)
    assert.equal(i.length%3,0)
    assert.ok(i.every(j=>3*j<p.length))
    for(let j=0;j<n.length;j+=3)assert.ok(n[j]||n[j+1]||n[j+2])
  }
  triangles.push(parts.reduce((n,p)=>n+p.i.length/3,0))
}

// The small fleet is instanced at all three levels. The spreader is
// suspended above a passable middle lane between the two sills.
const fleet=parkedFleet()
assert.equal(fleet.length,53)
assert.equal(new Set(fleet.map(b=>b.number)).size,fleet.length)
for(const type of [0,1,2])for(const level of [0,1,2]){
  const {id,p,n,u,i}=carrierBody(type,level)
  assert.equal(id,'paint')
  assert.ok(p.every(Number.isFinite)&&u.every(Number.isFinite)&&n.length===p.length)
  assert.ok(i.every(j=>j*3<p.length))
  assert.ok(i.length/3<=[5200,1450,250][level])
  assert.ok(level||u.some(a=>a< -1))
}
const {area,world}=district()
area(2875,-1117,611)
let contacts=0,sink=0
for(const [index,{x,z,m}] of fleet.entries()){
  const b=new District(world,x-60,z-60,120,0,1)
  assert.ok(pavedApron(x,z)&&!channel(x,z)&&!block(x,z))
  assert.ok(!carrierAt(x,z))
  assert.ok(Math.abs(m.determinant()-1)<1e-6)
  assert.equal(carriers[index].x,x)
  for(const d of [-2.046,2.046])for(const a of [-3.85,-1.85,1.85,3.85]){
    const p=new Vector3(d,0,a).applyMatrix4(m)
    const residual=groundAt(b,p.x,p.z)+.132-p.y
    assert.ok(residual>=0&&residual<.095,'unsupported wheel at '+[index,x,z,d,a,residual])
    assert.ok(carrierAt(p.x,p.z)&&!block(p.x,p.z))
    sink=Math.max(sink,residual)
    contacts++
  }
}

// Run the actual guide drawing through a tiny analytic canvas. Check
// all line ends against the measured shoreline, including the rolled-up
// tile resolution and the eastern transfer apron.
let marks=0
const g={
  stack:[],x:0,z:0,c:1,s:0,
  save(){this.stack.push([this.x,this.z,this.c,this.s])},
  restore(){[this.x,this.z,this.c,this.s]=this.stack.pop()},
  transform(a,b,c,d,u,v){
    const {s,c:q}=this
    this.x+=u*q-v*s;this.z+=u*s+v*q
    this.c=q*a-s*b;this.s=q*b+s*a
  },
  translate(x,z){this.transform(1,0,0,1,x,z)},
  rotate(t){this.transform(Math.cos(t),Math.sin(t),0,0,0,0)},
  beginPath(){},stroke(){},fill(){},closePath(){},
  moveTo(u,v){
    const x=this.x+u*this.c-v*this.s,z=this.z+u*this.s+v*this.c
    assert.ok(pavedApron(x,z)&&!channel(x,z),'misplaced bay marking at '+[x,z])
    marks++
  },
  lineTo(x,z){this.moveTo(x,z)},
  quadraticCurveTo(u,v,x,z){this.moveTo(x,z)},
  fillRect(x,z,w,d){this.rect(x,z,w,d)},
  rect(x,z,w,d){this.moveTo(x,z);this.moveTo(x+w,z+d);this.moveTo(x+w,z);this.moveTo(x,z+d)}
}
yardBays(g,{level:0,cx:1856,cz:-1720,size:120})
assert.equal(marks,0)
yardBays(g,{level:0,cx:3020,cz:-1372,size:1500})
assert.ok(marks>70000)
assert.equal(g.stack.length,0)
console.log({stacks:docks.cargo.length,units,chilled,leads,triangles,contacts,sinkMm:Math.round(1000*sink),marks})
