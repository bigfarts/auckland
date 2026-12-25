// A clipped ramp can have no guard. The last panel must support its
// own cap even when it meets a ramp in a neighbouring worker block.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {bridgeMeshes} from '../src/auckland/bridges.js'

const {area,world}=district()
const sites=new Set([1395698177,1395698174,1355036916,65623534,34268927,60729320])
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
let checked=0,worst=0
for(const pieces of world.bridges.owners.values())for(const s of pieces){
  if(!sites.has(s.route.id)||!s.end)continue
  const {route:r,a,b,x,z}=s
  area(x,z,158)
  for(const level of [0,1]){
    const block=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,level,1)
    const posts=[],pipes=[],bars=[]
    const {pipe,line}=block
    block.pipe=function(A,B,width,tint,...rest){
      if(tint===0x979996)pipes.push([A,B])
      if(tint===0x939691)bars.push([A,B])
      return pipe.call(this,A,B,width,tint,...rest)
    }
    block.line=function(...args){
      if(args[8]===0xb3b5b0)posts.push([args.slice(0,3),args.slice(3,6)])
      return line.apply(this,args)
    }
    bridgeMeshes(block)
    const before=checked
    for(const side of [-1,1]){
      const offset=side*(r.half-.029)
      const point=p=>[p.x+offset*p.nx,p.y+.052+(r.crossfall||0)*offset,p.z+offset*p.nz]
      const A=point(a),B=point(b)
      const top=[B[0],B[1]+1.183,B[2]]
      const rail=pipes.find(([,end])=>distance(end,top)<.001)
      if(!rail)continue // Omit the shared edge beside a traffic lane.
      const near=posts.filter(([,end])=>distance(top,end)<.20)
      assert.equal(near.length,1,r.id)
      const [low,high]=near[0],reach=distance(top,high)
      const t=reach/distance(A,B)
      assert(low[1]<B[1]+t*(A[1]-B[1]),r.id)
      assert(!bars.some(([p])=>distance(low,p)<.006),r.id)
      if(r.id===1395698177){
        assert.equal(side,-1)
        assert(reach<.18)
      }
      worst=Math.max(worst,reach)
      checked++
    }
    assert(checked>before,r.id)
  }
  sites.delete(r.id)
}
assert.equal(sites.size,0)
console.log({checked,worst})
