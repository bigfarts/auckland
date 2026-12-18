import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {decodeLedges,ledgeOffset,ledgePost} from '../src/auckland/shore-ledges.js'
import {shoreCuts,splitShore} from '../src/auckland/shore-subdivide.js'
import {strandVertices} from '../src/auckland/strand.js'
import {ledgeSheets} from '../src/auckland/shore-ledge-index.js'
import {gridSampler} from '../src/auckland/paving.js'
import {meshVertex} from '../src/auckland/streetscape-height.js'

const {area,world}=district()
let total=0,expected=0,cells=0,probe=0,gap=0
const n=121,size=n-1
function check(x,z){
  const b=new District(world,x,z,size,0,1)
  const heights=new Float32Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)heights[i+j*n]=meshVertex(b,x+i,z+j,1)
  const grid=gridSampler(b,heights,n,1)
  assert.equal(shoreCuts(b,n,2,grid),undefined)
  const packet=shoreCuts(b,n,1,grid)
  if(!packet)return
  const ledges=structuredClone(packet,{transfer:Object.values(packet).map(a=>a.buffer)})
  const ground={
    positions:new Float32Array(n*n*6),uv:new Float32Array(n*n*4),
    metric:new Float32Array(n*n*4),normals:new Int16Array(n*n*6),
    colour:new Uint8Array(n*n*6),raised:new Uint8Array(n*n*2),
    index:new Uint16Array(size*size*12)
  }
  // Mark both bands. Only raised triangles in the study footprint
  // may disappear when the measured surface is installed.
  for(let i=0;i<ground.index.length;i++)ground.index[i]=(i*317+29)%(n*n*2)
  const arrays=splitShore(ground,{n,pad:2,ledges},{x,z,size})
  const {positions,raised,normals,rockTone,index}=arrays
  const field=strandVertices(null,size,positions,rockTone)
  assert.equal(rockTone.length,ledges.nodes.length/6)
  assert.deepEqual(index.subarray(0,ground.index.length/2),ground.index.subarray(0,ground.index.length/2))
  assert.equal(index.length,ground.index.length+ledges.indices.length-6*ledges.offsets.length)
  for(let i=ground.raised.length;i<raised.length;i++){
    const a=i*3
    assert.equal(raised[i],1)
    assert(Math.abs(Math.hypot(normals[a],normals[a+1],normals[a+2])-32767)<1)
    const post=ledgePost(world.at(x+60,z+60).ledges,positions[a]+x,positions[a+2]+z)
    if(post){
      const sum=field[a]+field[a+1]+field[a+2]
      if((post&63)<8)assert(sum>0&&sum<510)
      else assert.equal(sum,510)
      total++
    }
  }
  // Interpolate the user floor at the centre of every emitted facet.
  for(let i=index.length-ledges.indices.length;i<index.length;i+=3){
    const a=index[i]*3,c=index[i+1]*3,d=index[i+2]*3
    const mid=k=>(positions[a+k]+positions[c+k]+positions[d+k])/3
    const actual=world.terrain(x+mid(0),z+mid(2))+.132
    gap=Math.max(gap,Math.abs(mid(1)-actual))
    probe++
  }
  cells+=ledges.offsets.length
}

for(const key of ledgeSheets){
  const page=readFileSync(new URL('../Auckland-data/ledges/'+key+'.js',import.meta.url),'utf8')
  assert(page.startsWith('globalThis.loadAuckland("'+key+'","')&&page.trim().endsWith('");'))
  const bytes=gunzipSync(Buffer.from(page.split('"')[3],'base64'))
  const patches=decodeLedges(bytes)
  assert.throws(()=>decodeLedges(bytes.subarray(0,7)))
  assert.throws(()=>decodeLedges(bytes.subarray(0,bytes.length-1)))
  const [i,j]=key.split('_').map(Number)
  area(i*1200+600,j*1200+600,688)
  const seen=new Set()
  for(const p of patches){
    expected+=p.field.filter(v=>v!==0).length
    assert.equal(ledgeOffset(patches,p.x,p.z),0)
    assert(p.field.some(v=>Math.abs(v>>6)>6))
    for(let a=Math.floor(p.x/size);a<=Math.floor((p.x+p.w)/size);a++){
      for(let c=Math.floor(p.z/size);c<=Math.floor((p.z+p.d)/size);c++){
        const k=a*65536+c
        if(!seen.has(k))check(a*size,c*size)
        seen.add(k)
      }
    }
  }
}
assert.equal(total,expected)
assert(total>6800&&probe===18*cells&&probe>16500)
assert(gap<.009,'Elevation gap '+gap)
console.log('Intertidal ledges',total,'laser posts,',cells,'local refinements,',
  probe,'triangle centres, maximum floor gap',gap.toFixed(6),'m')
