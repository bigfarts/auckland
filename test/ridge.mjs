import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {reliefGrid,triangulate} from '../src/auckland/ridge.js'
import {apronVertex} from '../src/auckland/quay-profile.js'

const {area,world}=district()
const stats={blocks:0,triangles:0,sharedEdges:0,seamPosts:0,squareMetres:0,samples:0,peak:0,rms:0}
function verify(h,step,join,tolerance){
  const {posts,index}=triangulate(h,step,join,tolerance)
  const n=240/step+1,edges=new Set()
  const tested=new Uint8Array(n*n)
  let twiceArea=0
  // Test each interior edge in both directions. Every boundary post
  // also has to coincide with the walking surface at the next scale.
  function edge(i,j){
    const k=i*65536+j,r=j*65536+i
    if(edges.delete(r))stats.sharedEdges++
    else{assert(!edges.has(k));edges.add(k)}
  }
  for(let i=0;i<index.length;i+=3){
    const a=posts[index[i]],b=posts[index[i+1]],c=posts[index[i+2]]
    const x=a%n,z=a/n|0,u=b%n,v=b/n|0,p=c%n,q=c/n|0
    const area=(v-z)*(p-x)-(q-z)*(u-x)
    assert(area>0)
    twiceArea+=area
    edge(a,b);edge(b,c);edge(c,a)
    for(let j=Math.min(z,v,q);j<=Math.max(z,v,q);j++)for(let k=Math.min(x,u,p);k<=Math.max(x,u,p);k++){
      const w=((j-z)*(p-x)-(q-z)*(k-x))/area,l=((v-z)*(k-x)-(j-z)*(u-x))/area
      if(w<0||l<0||w+l>1)continue
      const d=Math.abs(h[a]*(1-w-l)+h[b]*w+h[c]*l-h[j*n+k])
      if((j*step)%120&&(k*step)%120&&!tested[j*n+k]){
        tested[j*n+k]=1
        stats.samples++
        stats.peak=Math.max(d,stats.peak)
        stats.rms+=d*d
      }
    }
  }
  assert.equal(tested.reduce((s,v)=>s+v,0),(n-3)**2)
  assert.equal(twiceArea*step*step,240*240*2)
  assert.equal(edges.size,960/join)
  for(const e of edges){
    const a=e>>>16,b=e&65535
    assert([join/step,n*join/step].includes(Math.abs(a-b)))
  }
  let count=0
  for(const a of posts){
    const x=a%n*step,z=(a/n|0)*step
    if(!(x%120)||!(z%120)){
      assert.equal((x+z)%join,0)
      count++
    }
  }
  assert.equal(count,6*(240/join+1)-9)
  stats.seamPosts+=count
  stats.triangles+=index.length/3
  stats.squareMetres+=240*240
  stats.blocks++
}

for(const [x,z] of [[-25360,10339],[-168,-3300],[1400,-1620],[1270,2350],[7146,-837],[-5370,5561],[0,0],[-150,120]]){
  area(x,z,612)
  for(const [dx,dz] of [[0,0],[1,0],[0,1]]){
    const u=240*(Math.floor(x/240)+dx),v=240*(Math.floor(z/240)+dz)
    const b=new District(world,u,v,240,2,2),s=world.at(u,v)
    if(!s)continue
    for(const fine of [false,true]){
      const {h,step,join,n}=reliefGrid(b,s,fine)
      for(let i=0;i<n;i+=join/step)for(let j=0;j<n;j+=120/step){
        const a=u+i*step,c=v+j*step
        assert(Math.abs(h[j*n+i]-apronVertex(a,c,b.ground(a,c),join))<.0001)
      }
      verify(h,step,join,.125)
    }
  }
}
stats.rms=Math.sqrt(stats.rms/stats.samples)
assert(stats.peak<=.5)
console.log(stats)
