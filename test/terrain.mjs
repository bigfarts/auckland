import {readFootways} from './district-footways.mjs'
// Compare the four borders of each native page, the worker copy and
// the height at fractional positions on the same painted triangle.
import assert from 'node:assert/strict'
import {gunzipSync,crc32} from 'node:zlib'
import {readFileSync,readdirSync} from 'node:fs'
import {unpackSheet,surfaceAt} from '../src/auckland/archive.js'
import {nativeGrid} from '../src/auckland/contours.js'
const all=process.argv.includes('--all')
const dir=kind=>new URL('../Auckland-data/'+kind+'/',import.meta.url)
const read=(kind,k)=>gunzipSync(Buffer.from(readFileSync(new URL(k,dir(kind)),'utf8').split('"')[3],'base64'))
let keys=readdirSync(dir('earth')).filter(n=>n.endsWith('.js'))
const area=keys.length
if(all&&!process.argv.includes('--partial'))assert.deepEqual(keys.sort(),readdirSync(dir('sheets')).filter(n=>n.endsWith('.js')).sort())
if(!all)keys=keys.filter(k=>k.split('_').every(t=>Math.abs(parseInt(t))<=3))
const hashes=new Map()
let joins=0,missing=0,tests=0,max=0,t=0,errors=0
for(const k of keys){
  const raw=read('sheets',k),grade=read('earth',k)
  const now=performance.now()
  const tile=unpackSheet(raw,false,null,grade,readFootways(k.slice(0,-3)))
  const {mesh:h,i,j,x,z}=tile
  assert(nativeGrid(h))
  const ms=performance.now()-now
  t+=ms;max=Math.max(max,ms)
  const edge=new Int16Array(1201)
  function inspect(key,base,step){
    for(let m=0;m<=1200;m++)edge[m]=h[base+step*m]
    const crc=crc32(new Uint8Array(edge.buffer))
    if(hashes.has(key)){
      if(crc!==hashes.get(key)){
        if(errors<8)console.log('Seam mismatch',key,k)
        errors++
      }
      joins++
      hashes.delete(key)
    }else hashes.set(key,crc)
  }
  inspect((2*i)+'_'+(2*j+1),0,1201)
  inspect((2*i+2)+'_'+(2*j+1),1200,1201)
  inspect((2*i+1)+'_'+(2*j),0,1)
  inspect((2*i+1)+'_'+(2*j+2),1200*1201,1)
  const sim=unpackSheet(raw,true,null,h)
  for(let m=0;m<24;m++){
    const a=(73*m+114)%1200,b=(143*m+518)%1200
    const u=(m*149%173)/173,v=(m*51%131)/131
    const start=a+b*1201
    const y=u+v<1?(1-u-v)*h[start]+h[start+1]*u+h[start+1201]*v:
      h[start+1202]*(u+v-1)+h[start+1201]*(1-u)+h[start+1]*(1-v)
    const result=surfaceAt(tile,a+x+u,b+z+v)
    const y2=surfaceAt(sim,a+x+u,b+z+v)
    assert(Math.abs(y/64+192-result)<.00001)
    assert.equal(result,y2)
    tests++
  }
}
console.log({area,examined:keys.length,joins,errors,tests,peak:max,average:t/keys.length})
assert(keys.length&&joins&&errors===0)
