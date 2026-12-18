// Use node test/terrain-footways.mjs --all to check every affected
// grid. The default covers both sides of the harbour and the west.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {readFootways} from './district-footways.mjs'
import {unpackSheet,surfaceAt} from '../src/auckland/archive.js'
import {footwayGroup,footwayPacket} from '../src/auckland/terrain-footways.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {trackNear} from '../src/auckland/streetscape-track-grade.js'

const {world,keys}=district()
const samples=[
  ['Corinth Street',6508.659,1990.597,.382,.924,1.487],
  ['Marine Parade',-2264.024,-1110.065,-.809,-.588,1.373],
  ['Glenfield Road',-2352.793,-7368.624,.716,-.698,1.487],
  ['Auld Street',668.062,-17828.977,-.521,-.853,1.487],
  ['Avonleigh Road',-7237.806,8744.516,.781,.624,1.373],
  ['Football Road',2354.595,481.17,.828,-.56,1.487],
  ['Tahuna Street',104.975,-231.158,-.544,.839,1.373],
  ['Drake Street',440.394,-881.257,-.181,-.984,1.373]
]
const name=(x,z)=>Math.floor(x/1200)+'_'+Math.floor(z/1200)
const read=file=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+file+'.js',import.meta.url),'ascii').split('"')[3],'base64'))
const seen=new Set(),full=process.argv.includes('--all')
let cells=0,points=0,checked=0,peak=0
for(const key of keys){
  const [i,j]=key.split('_').map(Number)
  const path=footwayGroup(i,j)
  if(!path)continue
  const packet=readFootways(key)
  assert(packet&&packet===readFootways(key),key)
  if(!seen.has(path)){
    assert.equal(footwayPacket(path,packet.bytes.subarray(0,-1)),undefined)
    assert.equal(footwayPacket('footways/999_999',packet.bytes),undefined)
    seen.add(path)
  }
  const rows=samples.filter(([,x,z])=>name(x,z)===key)
  if(!full&&!rows.length)continue
  const grade=read('earth/'+key)
  const raw=read('sheets/'+key)
  const before=unpackSheet(Buffer.from(raw),false,null,grade)
  const tile=unpackSheet(raw,false,null,grade,packet)
  world.tiles.clear()
  world.tiles.set(key,tile)
  const mesh=tile.mesh
  const incoming=mesh.slice()
  // Structured-clone copies already contain the corrections.
  const worker=unpackSheet(raw,true,null,incoming,packet)
  assert(worker.mesh===incoming)
  let n=0
  for(let v=0;v<mesh.length;v++){
    if(incoming[v]!==mesh[v])assert.fail('changed a second time in the worker '+key)
    if(mesh[v]===before.mesh[v])continue
    const x=v%1201,z=Math.floor(v/1201)
    assert(x>0&&z>0&&x<1200&&z<1200)
    assert(Math.abs(mesh[v]-before.mesh[v])<=48)
    const X=x+tile.x,Z=z+tile.z
    assert(sealDistance(world,X,Z,.3)>.215,'changed road '+[X,Z])
    assert(!trackNear(world,X,Z,3.61),'changed track '+[X,Z])
    n++
  }
  assert(n>0)
  cells++
  points+=n
  for(const [road,x,z,nx,nz,w] of rows){
    const tilt=s=>Math.abs(surfaceAt(s,x+nx*w/2,z+nz*w/2)-surfaceAt(s,x-nx*w/2,z-nz*w/2))/w
    const old=tilt(before),next=tilt(tile)
    assert(old>.27&&next<.155&&next<old*.51,road+' '+old+' to '+next)
    assert(Math.abs(surfaceAt(tile,x+nz,z-nx)-surfaceAt(tile,x-nz,z+nx))<.28,road)
    peak=Math.max(peak,next)
    checked++
  }
}
assert.equal(checked,samples.length)
assert.equal(footwayGroup(1903,-731),undefined)
console.log('Footway crossfall',{checked,groups:seen.size,cells,points,peak})
