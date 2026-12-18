import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {gridSampler} from '../src/auckland/paving.js'
import {pupuke} from '../src/auckland/coastal-reef.js'
import {reefFloor,mould} from '../src/auckland/coastal-reef-level.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'
const {area,world}=district()
area(mould.x,mould.z)
function site(ox,oz,level){
  const b=new District(world,ox,oz,120,level,1)
  const step=groundStep(b),n=120/step+1
  const y=new Float32Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)y[i+j*n]=meshVertex(b,b.ox+i*step,b.oz+j*step,step)
  const grid=gridSampler(b,y,n,step)
  const count=pupuke(b,grid,()=>true,new Uint8Array(121*121*3).fill(255))
  return {b,grid,count}
}
const path=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera:{position:{x:0,y:0,z:0}}},gardenSteps:{at:()=> -Infinity}})

// Vertical projection onto the emitted triangles, including the well.
function surface(b,name){
  const {p,i}=b.batches.get(name)
  return (x,z)=>{
    x-=b.ox;z-=b.oz
    let h=-Infinity
    for(let k=0;k<i.length;k+=3){
      const a=3*i[k],c=3*i[k+1],d=3*i[k+2]
      const u=x-p[a],v=z-p[a+2]
      const s=p[c]-p[a],t=p[c+2]-p[a+2]
      const f=p[d]-p[a],g=p[d+2]-p[a+2]
      const det=s*g-t*f
      if(Math.abs(det)<1.e-8)continue
      const q=(u*g-v*f)/det,r=(s*v-t*u)/det
      if(q>=0&&r>=0&&q+r<=1)h=Math.max(h,p[a+1]*(1-q-r)+p[c+1]*q+p[d+1]*r)
    }
    return h
  }
}

const {b,grid}=site(2520,-8280,0)
const rock=surface(b,'outcrop'),steel=surface(b,'metal')
let walked=0,maxStep=0,maxGap=0,open=0
function walk(points){
  for(const list of [points,points.slice().reverse()]){
    let prior=null
    for(const [x,z] of list){
      const [u,v]=toVilla(x,z)
      assert(!path.blocked(u,v,prior),[x,z,prior].join(' '))
      const level=path.floor(u,v,prior)
      if(prior!==null)maxStep=Math.max(maxStep,Math.abs(level-prior))
      if(Math.hypot(x-mould.x,z-mould.z)<=mould.r){
        assert(Math.abs(level+home.alt-mould.y)<.001)
        open++
      }else{
        const y=Math.max(grid(x,z)+.132,rock(x,z))
        maxGap=Math.max(maxGap,Math.abs(y-level-home.alt))
      }
      prior=level
      walked++
    }
  }
}
for(const offset of [-.31,0,.31]){
  walk(Array.from({length:79},(_,i)=>[2558.09+i*.041,mould.z+offset]))
}
walk(Array.from({length:161},(_,i)=>{
  const z=mould.z-4+i*.05
  const x=z< -8271?2558.05+(z+8271)*5/19.3:2558.05+(z+8271)*.75/8.35
  return [x,z]
}))
assert(open>80&&maxStep<.132&&maxGap<.14)
for(let i=0;i<56;i++){
  const a=i*Math.PI/28
  const x=mould.x+.332*Math.cos(a),z=mould.z+.332*Math.sin(a)
  assert(Math.abs(steel(x,z)-mould.y)<.009)
  assert(rock(x,z)<mould.y-.33)
}
assert(!Number.isFinite(steel(mould.x,mould.z)))
assert.equal(reefFloor(2557,-8271),-Infinity)
assert.equal(reefFloor(2559,-8279.6),-Infinity)
let peaks=0,triangles=0
for(const level of [0,1,2]){
  for(const z of [-8280,-8160,-8040]){
    const {b,count}=site(2520,z,level)
    if(!level)peaks+=count
    let faces=0
    for(const {p,i,n} of b.batches.values()){
      assert(p.every(Number.isFinite)&&n.every(Number.isFinite))
      faces+=i.length/3
    }
    assert(faces<[22800,7800,3610][level])
    if(z===-8280)assert(b.batches.has('metal'))
    else assert.equal(pupuke(b,()=>0,()=>false),0)
    triangles+=faces
  }
}
assert(peaks>250&&peaks<=438)
console.log({walked,maxStep,maxGap,open,peaks,triangles})
