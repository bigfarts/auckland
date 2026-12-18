import assert from 'node:assert/strict'
import {boundaryContact,boundaryGrid,boundaryShelter,foundationRuns} from '../src/auckland/boundary-light.js'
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

// Block-scale sky exposure. A low return has less effect at the far
// side of a lawn. The finite end of each fence keeps drives open.
const turf=()=>Buffer.alloc(4*N,0).map((_,k)=>(k&3)===3?255:(k&3)===1?32:0)
const fieldAt=(runs,base=turf())=>{
  boundaryShelter(b,base,n,0,runs)
  return base
}
const tall=fieldAt([run]),low=fieldAt([{...run,height:.74}])
assert.equal(tall[side(65,47)],tall[side(65,48)])
for(let j=48;j<92;j++)assert(tall[side(65,j)]<=tall[side(65,j+1)])
assert(tall[side(65,48)]>=201&&tall[side(65,48)]<210)
assert.equal(tall[side(65,94)],255)
assert(tall[side(65,64)]<low[side(65,64)])
assert.deepEqual(fieldAt([run,run]),tall)
assert.deepEqual(fieldAt([{...run,ax:run.bx,bx:run.ax}]),tall)
assert.deepEqual(fieldAt([{...run,kind:'open'}]),turf())
const entry=fieldAt([{...run,bx:3.5},{...run,ax:5.5}])
assert(entry[side(72,48)]>=252&&entry[side(45,48)]<210)
const seal=turf()
for(let i=0;i<n;i++){
  const k=side(i,45)
  seal[k-3]=255
  seal[k+4*n]=i
}
const saved=Buffer.from(seal)
fieldAt([run],seal)
for(let i=0;i<n;i++)for(const j of [45,46])
  assert.equal(seal[side(i,j)],saved[side(i,j)])
// A continuous run crossing the tile edge is identical to a single
// rasterisation on a grid twice as wide, including its gutter.
const crossing={...run,ax:-1,az:1.9,bx:18,bz:7.9}
const combined=Buffer.alloc(4*N*4,0)
for(let k=3;k<combined.length;k+=4)combined[k]=255
boundaryShelter({...b,size:b.size*2},combined,n*2,0,[crossing])
for(let part=0;part<2;part++){
  const single=turf()
  boundaryShelter({...b,ox:part*b.size},single,n,0,[crossing])
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)
    assert.equal(single[side(i,j)],combined[4*(j*n*2+i+part*n)+3])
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
