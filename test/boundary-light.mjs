import assert from 'node:assert/strict'
import {boundaryContact,boundaryGrid,foundationRuns} from '../src/auckland/boundary-light.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {District} from '../src/auckland/batch.js'
import {district} from './district.mjs'

// Both the occlusion span and the coarser light field must retain cuts,
// be independent of vertex order and commute with a quarter turn.
const n=128,h=8,N=n*n,step=.0625,b={ox:0,oz:0,size:n*step}
function contact(e,base){
  const q=base||Buffer.alloc(4*N,255)
  boundaryContact(b,q,n,0,[e])
  return q
}
function field(e){
  const levels=new Int32Array(N).fill(1)
  const light=new Uint32Array(h*N)
  light.fill(0xff131414,0,2*N)
  light.fill(0xfd303333,2*N+14,3*N+14)
  boundaryGrid(b,light,levels,n,h,.37,0,0,[e])
  for(let j=0;j<N;j++)assert.equal(light[j],0xff131414)
  assert.equal(light[2*N+15],0xfd303333)
  return light
}
const run={ax:2,az:3,bx:7,bz:3,height:1.46,kind:'timber'}
const data=contact(run)
const side=(x,y)=>(x+y*n)*4+3
assert(data[side(63,48)]<184)
assert.equal(data[side(63,48)],data[side(63,47)])
for(let k=48;k<63;k++)assert(data[side(63,k)]<=data[side(63,k+1)])
assert.equal(data[side(63,62)],255)
assert.equal(data[side(117,67)],255)
const cut=Buffer.alloc(4*N,255)
cut[side(63,48)]=81
assert.equal(contact(run,cut)[side(63,48)],81)
for(let k=0;k<N;k++)assert.equal(data.readUInt16LE(4*k),65535)
assert(contact({...run,kind:'picket'})[side(63,48)]>data[side(63,48)])
assert.equal(contact({...run,kind:'open'})[side(63,48)],255)
assert(field(run).some(q=>q&&q<0xf0000000))
for(const [ax,az,bx,bz] of [[-5,2,10,8],[4,-4,2,20],[3,0,3,8],[4,2,5,7],[0,6,8,6],[5,5,5,5]]){
  const e={...run,ax,az,bx,bz},reverse={...run,bx:ax,bz:az,ax:bx,az:bz}
  assert.deepEqual(contact(e),contact(reverse))
  assert.deepEqual(field(e),field(reverse))
  const first=contact(e),turn=contact({...run,bx:bz,bz:bx,ax:az,az:ax})
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)assert.equal(first[side(i,j)],turn[side(j,i)])
}

const city=district()
let walls=0,edges=0,changed=0
for(const [x,z] of [[8142,12649],[-2752,-4605],[-277,2878],[-55,-3549],[-1421,1090],[1310,-336]]){
  city.area(x,z)
  const patch=new District(city.world,x-24,z-24,48,1,1)
  const footings=foundationRuns(patch,2),lines=boundaryRuns(patch)
  edges+=footings.length
  lines.push(...footings)
  for(const {ax,az,bx,bz,height} of lines)assert(Number.isFinite(ax+az+bx+bz+height)&&height>0)
  const coverage=Buffer.alloc(1024*1024*4,255)
  boundaryContact(patch,coverage,1024,2,lines)
  for(let i=3;i<coverage.length;i+=4){
    assert(coverage[i]>=128)
    changed+=+(coverage[i]!==255)
  }
  walls+=lines.length-footings.length
}
assert(walls>=40&&edges>=20&&changed>12000)
console.log('Boundary light',{walls,edges,changed})
