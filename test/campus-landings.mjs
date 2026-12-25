// Compare the streamed school walking profiles with real mesh triangles.
// Check the formerly displaced short hall porch and the long classroom
// walk where grass grew through the pad before the canopy was loaded.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds} from '../src/auckland/world.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {bindSteps,mulchCover,bedsAt,inBed} from '../src/auckland/vegetation-mulch.js'
import {meshFrom} from '../src/auckland/materials.js'
import {groundAt} from '../src/auckland/streetscape-height.js'

const {world,get,area}=district()
const controls=[['-10_0',3715432],['-12_-2',2666007],['-5_-11',3821501],['-1_2',3965464]]
const ways=new Map([[3715432,599024459],[3821501,1482960978]])
const A=new Vector3(),B=new Vector3(),C=new Vector3(),hit=new Vector3()
const stairs=new GardenSteps(),mat={plantQuality:2},field=mulchCover(mat)
let samples=0,panels=0,largest=0,low=Infinity
for(const [tile,id] of controls){
  const s=get(tile),r=s.b.find(r=>r[0]===id)
  const {x,z}=pathBounds(r[1],.1,s.x,s.z)
  area(x,z,150)
  const b=new District(world,x-.01,z-.01,.02,0,1)
  homes(b)
  const packet=b.finish(),profiles=packet.gardenSteps
  const strips=profiles.filter(p=>p.rear)
  assert(strips.length>=2)
  const door=profiles.find(p=>!p.lip)
  if(id===3821501){
    const slab=strips[0]
    assert(door.half>1)
    assert(Math.hypot(door.x-slab.x,door.z-slab.z)<.02,'Porch protects the wrong bay')
  }
  stairs.rebuild([packet])
  if(ways.has(id)){
    const link=strips.find(p=>p.via===ways.get(id))
    assert(link,'Missing mapped approach at '+id)
    const {x,z,tx,tz,half,steps:[run]}=link
    assert(run>.15&&run<1.6)
    for(const side of [-1,-.5,0,.5,1]){
      const a=x+half*side*tz,c=z-half*side*tx
      const target=world.roadAt(a+run*tx,c+run*tz,1,r=>r.id===link.via)
      assert(target&&target.d<target.road.half,'Incomplete contact with mapped seal')
      let before
      for(let k=-1;k<=16;k++){
        const d=k*run/16
        const y=stairs.at(a+tx*d,c+tz*d)
        assert(Number.isFinite(y))
        if(k>=0)assert(Math.abs(y-before)<.047,'Step between concrete and link')
        before=y
      }
    }
  }
  if(id===3965464){
    // The uphill side of the west-facing door was below grade. Check
    // the level sill and both drops to the sloping surface beneath it.
    const q=profiles.find(p=>!p.lip&&p.steps[0]===.384&&p.x< -470&&p.z<2993&&p.half>1)
    assert(q)
    const {x,z,tx,tz,half,steps:[,top]}=q
    assert(profiles.some(p=>p.steps[0]===.651&&p.x===x&&p.z===z))
    for(let i=-8;i<=8;i++){
      const s=half*i/8
      let prev=top
      for(const d of [.355,.417,.601,.687,.897]){
        const X=x+tx*d+tz*s,Z=z+tz*d-tx*s
        const y=Math.max(stairs.at(X,Z),groundAt(b,X,Z)+.132)
        if(d<.38)assert(Math.abs(top-y)<.0001,'Buried entry sill')
        assert(Math.abs(prev-y)<.202,'Oversized uphill tread')
        prev=y
      }
    }
  }
  mat[packet.parts[0].id]={userData:{}}
  const mesh=meshFrom(packet.parts[0],mat,packet)
  bindSteps(mesh,packet,mat)
  const rays=[]
  for(const q of strips){
    const {x,z,tx,tz,half,lip,steps:[run]}=q
    stairs.rebuild([{gardenSteps:[q]}])
    const n=lip.length-1
    panels+=n
    for(let i=0;i<n;i++)for(const f of [.17,.59,.926])for(const g of [.13,.37,.881]){
      const a=half*(2*(i+f)/n-1),d=g*run
      const X=x+d*tx+a*tz,Z=z+d*tz-a*tx,y=stairs.at(X,Z)
      assert(Number.isFinite(y))
      const delta=y-groundAt(b,X,Z)-.132
      low=Math.min(low,delta)
      largest=Math.max(largest,delta)
      assert(delta>-.012&&delta<.2,'Unfitted slab '+[id,delta])
      const cell=bedsAt(field,Math.floor(X),Math.floor(Z))
      assert(cell&&inBed(cell,X,Z),'Grass at '+[id,X,Z])
      rays.push(new Ray(new Vector3(X-b.ox,y+.01,Z-b.oz),new Vector3(0,-1,0)))
      samples++
    }
  }
  for(const {p,i,id:key} of packet.parts)if(key==='plaster'){
    for(let k=0;k<i.length&&rays.length;k+=3){
      A.fromArray(p,i[k]*3)
      B.fromArray(p,i[k+1]*3)
      C.fromArray(p,i[k+2]*3)
      for(let j=rays.length-1;j>=0;j--){
        const r=rays[j]
        if(r.intersectTriangle(A,B,C,true,hit)&&Math.abs(hit.y-r.origin.y+.01)<.00008)rays.splice(j,1)
      }
    }
  }
  assert.equal(rays.length,0,'Walking surface misses concrete at '+id)
  mesh.geometry.dispose()
  assert.equal(field.cells.size,0)
}
console.log({panels,samples,low,largest})
