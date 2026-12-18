import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {buildPier} from '../src/auckland/quays.js'
import {dimensions,cargoIndex,freightFinish} from '../src/auckland/freight.js'
import {ships} from '../src/auckland/freighters.js'
import {checkDigit} from '../src/auckland/freight-stamps.js'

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
console.log({stacks:docks.cargo.length,units,chilled,leads,triangles})
