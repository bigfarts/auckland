// Real packet packing, including a circular bed before and after two
// clipped hedges. The offset puts a planted face across the stream edge.
import assert from 'node:assert/strict'
import {District} from '../src/auckland/batch.js'
import {meshFrom} from '../src/auckland/materials.js'
import {mulchCover,bindBeds,bedsAt,inBed} from '../src/auckland/vegetation-mulch.js'
import {plantingBed} from '../src/auckland/vegetation-soil.js'

const mat={plantQuality:1,plantBed:{userData:{}}}
const field=mulchCover(mat)
const occupied=(x,z)=>inBed(bedsAt(field,Math.floor(x),Math.floor(z))||[],x,z)

let count=0
for(const yaw of [0,Math.PI/2,.571,-1.273]){
  const block=new District({},-180,420,60,0,0)
  const site={block,elevation:(x,z)=>.018*x-.032*z,bedRadius:(x,z,r)=>r,
    probe:()=>0,clearOfPaths:()=>true,clear:()=>true,paved:()=>false}
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const x=-179.87,z=434
  const point=(u,v)=>[x+c*u+s*v,z+c*v-s*u]
  const row={yaw,rx:.58*1.29,rz:.62}
  plantingBed(site,-158,428,.72,1)
  plantingBed(site,x,z,1,2,false,row)
  plantingBed(site,...point(1.29,0),1,3,false,row)
  plantingBed(site,-132,444,.72,4,true)
  plantingBed(site,-154,439,1,5,false,{yaw,rx:.84,rz:.316})
  const packet=block.finish(),mesh=meshFrom(packet.parts[0],mat,packet)
  bindBeds(mesh,packet,mat)
  assert(occupied(-158,428)&&occupied(-132,444),'missing circular bed')
  for(let i=0;i<=100;i++){
    const u=i*.0129
    for(const sign of [-1,1]){
      assert(occupied(...point(u,.47*sign)),'unmasked soil at '+u)
      assert(!occupied(...point(u,.71*sign)),'bank cleared beyond planted area')
      count++
    }
  }
  assert(!occupied(...point(-.911,0)),'cleared beyond exposed end')
  assert(occupied(-154+s*.284,439+c*.284),'missing core of narrow bed')
  assert(!occupied(-154+s*.361,439+c*.361),'circular cut across a narrow strip')
  mesh.geometry.dispose()
  assert.equal(field.cells.size,0)
}
console.log(count,'cross sections with soil cover and clear turf')
