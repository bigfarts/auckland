// Every inserted T-junction must survive fan triangulation and packing.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {joinPatches} from '../src/auckland/architecture-patches.js'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const a=[0,0],b=[9,0],c=[0,9],centre=[a,b,c],f=[0,0,0,1]
const side=(...p)=>({p,f:[0,0,0,2]})
const neighbours=[side([2,0],[3,-3],[4,0]),side([3,6],[7,9],c),side([0,4],[-3,3],a),
  side([4,0],[5,-2],b),side([1,.003],[1,1],[2,1])]
for(let k=0;k<6;k++){
  const p=[...centre]
  if(k>=3)p.reverse()
  const panels=joinPatches([{p,f},...neighbours]).filter(q=>q.f===f)
  assert.equal(panels.length,5)
  let area=0
  const boundary=new Set()
  for(const {p:[u,v,w]} of panels){
    const det=(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0])
    assert(det*(k<3?1:-1)>0)
    area+=Math.abs(det)
    for(const [l,r] of [[u,v],[v,w],[w,u]]){
      const key=[l.join(),r.join()].sort().join('|')
      if(!boundary.delete(key))boundary.add(key)
    }
  }
  assert.equal(area,81)
  assert.deepEqual(boundary,new Set(['0,0|2,0','2,0|4,0','4,0|9,0','3,6|9,0','0,9|3,6','0,4|0,9','0,0|0,4']))
  centre.push(centre.shift())
}

// Actual misses before stitching. Probe the seams through the quantised
// replacement and the final index buffer, including either side of the hit.
for(const [i,j,id,x,z] of [[7,7,4043802,876.5,366.5],[-2,37,1018112,168.467,137.302]]){
  const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/'+i+'_'+j+'.js','utf8').split('"')[3],'base64'))
  const offset=16+14*raw.readUInt32LE(8),n=raw.readUInt32LE(offset)
  const row=oldEnvelopes(i,j,raw.subarray(offset+8),n).find(q=>q.r[0]===id).r
  const city=blocks([[i,j,[row]]])
  const pos=city.position.map((v,k)=>Math.round((v-(k%3===0?i*1200+600:k%3===2?j*1200+600:0))*32))
  const pixels=[]
  for(let a=-7;a<=7;a++)for(let b=-7;b<=7;b++)pixels.push([x+a*.004,z+b*.004])
  const ray=rays(pixels,'levels')
  ray.mesh(pos,city.index,600,600,1/32)
  const hits=ray.error()
  assert(hits.every(Number.isFinite))
  assert(Math.max(...hits)-Math.min(...hits)<.1)
}
console.log('Stitched three-sided cuts and 450 quantised seam probes')
