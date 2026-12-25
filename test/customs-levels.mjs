import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {readFootways} from './district-footways.mjs'
import {unpackSheet,surfaceAt} from '../src/auckland/archive.js'
import {gradeFootways} from '../src/auckland/terrain-footways.js'
import {customsGrade} from '../src/auckland/terrain-customs.js'
import {schoolGrade} from '../src/auckland/school-levels.js'
import {elevations,edge} from '../src/auckland/contours.js'

function read(layer){
  const path=new URL('../Auckland-data/'+layer+'/1_-2.js',import.meta.url)
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}

const footprint=read('sheets'),original=read('earth'),roofs=read('roofs'),footways=readFootways('1_-2')
const near=unpackSheet(footprint,false,roofs,original,footways)
const coarse=unpackSheet(read('sheets')),worker=unpackSheet(new Uint8Array(near.heights.buffer).slice(),true,roofs,near.gradeData.slice())
assert.equal(coarse.heights.buffer.byteLength,footprint.byteLength)
assert.deepEqual(near.heights,coarse.heights)
assert.deepEqual(near.mesh,worker.mesh)
const old=elevations(near.heights,original)
if(footways)gradeFootways(old,1,-2,footways)
schoolGrade(1,-2,old)
const prior={...near,mesh:old}
const variants=[near,coarse,worker]
if(read('grades'))variants.push(unpackSheet(read('sheets'),false,roofs,read('grades')))
const r=near.b.find(q=>q[0]===-450283392)
assert.equal(r[2]+r[3],90)
let changed=0
for(let k=0;k<old.length;k++){
  if(near.mesh[k]===old[k])continue
  const i=k%edge,j=Math.floor(k/edge)
  assert(i>=244&&i<=296&&j>=1072&&j<=1116)
  assert(near.mesh[k]<old[k])
  changed++
}
assert(changed>120&&changed<900)
for(const objects of [{r:near.r,b:[]},{r:[],b:near.b},{r:near.r,b:[r.slice(0,3)]}]){
  const mesh=old.slice()
  customsGrade(objects,mesh)
  assert.deepEqual(mesh,old)
}

const length=Math.hypot(40.8,14.3),u=40.8/length,v=14.3/length
function errors(tile){
  const delta=[]
  for(let s=1;s<31;s+=.15)for(const d of [1.17,2.17,3.16]){
    const x=1456.6+s*u-d*v,z=-1310.4+s*v+d*u
    delta.push(Math.abs(surfaceAt(tile,x,z)-(5.198-.040*s)))
  }
  return {peak:Math.max(...delta),mean:delta.reduce((a,b)=>a+b)/delta.length}
}
const originalError=errors(prior),corrected=variants.map(errors)
assert(originalError.peak>1.5)
for(const q of corrected)assert(q.peak<.29&&q.mean<.05,JSON.stringify(q))
console.log({changed,originalError,corrected})
