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
import {kingslandBank} from '../src/auckland/terrain-kingsland.js'
import {connections} from '../src/auckland/station-routes.js'
import {stations,groundPoint,section} from '../src/auckland/station-index.js'
import {deck} from '../src/auckland/airport-finish.js'

const {world,area}=district()
function retained(level,origins){
  const blocks=origins.map(([x,z])=>new District(world,x,z,120,level,1))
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
  return blocks
}

const mt=stations.get('Mt Albert')[0]
const wp=(u,v)=>groundPoint(mt,u,v)
area(-3180,3000,240)
const edges=[]
ballastBank(e=>edges.push(e))
for(const level of [0,1,2]){
  const blocks=retained(level,[[-3240,2880],[-3240,3000]])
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

// Kingsland has two exposed shop foundations, a rear car park and
// two stairs. Verify the face height against the laser returns across
// the x=-600 tile boundary and through each of the unguarded sections.

const station=stations.get('Kingsland')[0],walls=[]
area(-576,1768,240)
kingslandBank(e=>walls.push(e))
for(const q of connections){
  if(q.s!==station)continue
  for(const e of walls){
    for(const side of [0,.5,1]){
      const x=e.a.x+e.dx*side-q.x,z=e.a.z+e.dz*side-q.z
      const u=x*q.tx+z*q.tz,v=z*q.tx-x*q.tz
      const d=Math.hypot(Math.max(-u,u-q.span,0),Math.max(Math.abs(v)-q.half,0))
      assert(d>.32,'Station stair meets retaining edge at '+[x+q.x,z+q.z,d])
    }
  }
}
for(const level of [0,1,2]){
  const blocks=retained(level,[[-720,1680],[-600,1680]])
  const y=(u,v)=>{
    const [x,z]=groundPoint(station,u,v)
    return groundAt(blocks[x< -600?0:1],x,z)+.132
  }
  const ray=districtHeights(blocks)
  let worst=0,all=0
  for(const [min,max,h] of [[-119.9,-90,53.32],[-89,-74.4,53.31],[-72,-59.5,53.3],[-29,-9,51.1]]){
    for(let i=0;i<=100;i++){
      const u=min+(max-min)*i/100
      const v=u< -89?-.121-.1285*(u+120.78):u< -73?-4.09:u< -31?-4.016+.799*(u+72.317)/13.163:
        -4.317+.813*(u+29.364)/20.925
      const top=y(u,v-.42),lower=y(u,v+.46)
      const target=u< -99?46.711-.044*Math.min(17,-99-u):
        u< -80?u< -91?46.291+.0525*(-91-u):45.538+.068*(-80-u):
        section(station,u).ay-.217
      assert(Math.abs(top-h)<.044,'Misaligned exposed wall crest at '+[u,v,h,top])
      const err=Math.abs(lower-target)
      worst=Math.max(worst,err)
      all+=2
    }
  }
  let hits=0
  for(const [u,v] of [[-87,-4.123],[-66,-3.633],[-25,-4.148],[-16,-3.789]]){
    const [x,z]=groundPoint(station,u,v)
    const max=u< -55?53.3:51.1
    for(let j=-5;j<=5;j++){
      ray(x+j*.021,z,(_,h)=>{if(h>=max-.02)hits++})
    }
  }
  assert(worst<.14)
  if(level<2)assert(hits>=35,'Missing Kingsland concrete cap')
  console.log({name:'Kingsland',level,all,worst,hits})
}
