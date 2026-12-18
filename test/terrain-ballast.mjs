// Exercise the actual split terrain packets on both sides of the
// Mt Albert 120 m tile edge. Registration in the retained top and toe
// matters even where they differ by a full storey in one grid cell.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {meshVertex,groundStep,groundAt} from '../src/auckland/streetscape-height.js'
import {retain,cutSampler} from '../src/auckland/streetscape-cut.js'
import {districtHeights} from './district-heights.mjs'
import {ballastBank,ballastPaint} from '../src/auckland/terrain-ballast.js'
import {stations,groundPoint} from '../src/auckland/station-index.js'
import {deck} from '../src/auckland/airport-finish.js'

const {world,area}=district()
const mt=stations.get('Mt Albert')[0]
const wp=(u,v)=>groundPoint(mt,u,v)
area(-3180,3000,240)
const edges=[]
ballastBank(e=>edges.push(e))
for(const level of [0,1,2]){
  const blocks=[2880,3000].map(z=>new District(world,-3240,z,120,level,1))
  for(const b of blocks){
    const step=groundStep(b),n=120/step+1
    const heights=new Float32Array(n*n)
    for(let i=0;i<heights.length;i++){
      heights[i]=meshVertex(b,b.ox+(i%n)*step,b.oz+Math.floor(i/n)*step,step)
    }
    const cuts=retain(b,heights,new Int16Array(n*n*2),n,step)
    assert(cuts.cuts.length>=8&&b.batches.get('aggregate')?.i.length>40)
    b.hitGrid=cutSampler(cuts,heights,n)
    b.n=n
  }
  const ray=districtHeights(blocks)
  let all=0,caps=0,worst=0,split=0
  for(const e of edges){
    if(!e.guard)continue
    const {a,b,dx,dz,nx,nz}=e
    for(let i=0;i<20;i++){
      const t=i/19,u=a.x+t*dx,v=a.z+t*dz
      const hi=a.hi+t*(b.hi-a.hi),lo=a.lo+t*(b.lo-a.lo)
      let cap=0
      ray(u,v,(_,y)=>{cap=Math.max(cap,y-hi)})
      if(cap>.08)caps++
      for(const r of [-2.17,-1.1,-.353,.331,.78,1.79,2.728]){
        const x=u+r*nx,z=v+r*nz
        const block=blocks[z<3000?0:1],n=block.n
        const d=groundAt(block,x,z),goal=r<0?lo:hi
        worst=Math.max(worst,Math.abs(d-goal))
        const step=groundStep(block)
        const f=(x-block.ox)/step,g=(z-block.oz)/step
        const j=Math.floor(f),k=Math.floor(g)
        const h=block.hitGrid((k*(n-1)+j)*2+(f-j+g-k>1?1:0),f,g)
        if(h!=null){
          assert(Math.abs(h-d)<.0001,'Wall sampler mismatch at '+[u,v,r,d,h])
          split++
        }
        all++
      }
    }
  }
  assert(all>=1400&&split>230&&worst<.045)
  if(level<2)assert(caps>208,'Missing upper edge cap')
  const at=(u,v)=>{
    const [x,z]=wp(u,v)
    return groundAt(blocks[z<3000?0:1],x,z)+.132
  }
  // Independent laser returns along both paved surfaces and the
  // surveyed bottom landing of the entrance stair.
  for(const [u,hi,lo] of [[-97,49.97,47.2],[-90,49.96,46.79],[-82,49.96,46.16],
    [-78,49.99,45.83],[-74,50.02,45.46],[-69,49.96,45.12],[-66,50,45.05]]){
    assert(Math.abs(at(u,-16)-hi)<.092)
    assert(Math.abs(at(u,-12)-lo)<.092)
  }
  assert(Math.abs(at(-70.731,-20.878)-50.242)<.076)
  console.log({level,all,split,caps,worst})
}

// Verify all ten stripe endpoints against the upper shelf. The door
// line beside the steps is a clear zone, not another parking bay.
const lines=[]
const ctx={
  save(){},restore(){},transform(){},setLineDash(){},closePath(){},fill(){},
  beginPath(){this.path=[]},moveTo(u,v){this.path.push([[u,v]])},
  lineTo(u,v){this.path.at(-1)?.push([u,v])},
  stroke(){if(this.strokeStyle===deck.roadWhite)lines.push(...this.path)}
}
ballastPaint(ctx,{cx:-3180,cz:3060,size:120})
assert.equal(lines.length,10)
for(const ends of lines)for(const [u,v] of ends){
  assert(u< -73.46&&Math.abs(world.terrain(...wp(u,v))+.132-49.98)<.165)
}
