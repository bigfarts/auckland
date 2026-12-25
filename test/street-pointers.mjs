// node test/street-pointers.mjs
// A photographed triangle is road paint, not a new underground asset.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {observedPointers} from '../src/auckland/streetscape-pointers.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {reflectors} from '../src/auckland/streetscape-studs.js'
import {sealDistance} from '../src/auckland/road-footprint.js'

const {area,world}=district()
const controls=[
  [14900.61,13378.44,14900.46,13379.04,-0.22],
  [14882.55,13374.06,14882.70,13373.46,-0.22],
  [14706.3,13331.15,14706.45,13330.55,-0.22],
  [14676.38,13323.88,14676.53,13323.28,-0.22],
  [14638.74,13314.61,14638.59,13315.21,-0.22],
  [14354.38,13244.7,14354.52,13244.10,-0.22],
  [16679.14,4496.45,16679.26,4495.75,0.113],
  [16836.48,4479.92,16836.89,4480.50,0.113],
  [16895.0,4437.68,16895.42,4438.26,0.113]
]
for(const [x,z,u,v,stud] of controls){
  area(x,z,245)
  const ox=Math.floor(x/60)*60,oz=Math.floor(z/60)*60
  const b=new District(world,ox,oz,60,0,2)
  const paint=markings(b)
  const near=paint.markers.filter(p=>Math.hypot(p.x-x,p.z-z)<1)
  assert.equal(near.length,1)
  const p=near[0]
  assert.equal(p.median,0)
  assert(Math.hypot(x+p.tz*p.tip-u,z-p.tx*p.tip-v)<.025)
  for(const t of [0,p.inset,p.tip,stud]){
    assert(sealDistance(world,x+p.tz*t,z-p.tx*t,2)<-1.14)
  }
  const prior=[{x:x+.4,z:z-.6}]
  observedPointers(b,prior)
  assert.equal(prior.filter(q=>Math.hypot(x-q.x,z-q.z)<3.5).length,1,'duplicate marker')
  const stale=[]
  observedPointers({cx:x,cz:z,size:60,region:{roadAt(){}}},stale)
  assert.equal(stale.length,0)
  // Inspect the actual canvas path, including its signed axis.
  const stack=[]
  let basis,ring,triangles=0
  paint.paint({
    save(){stack.push(basis)},restore(){basis=stack.pop()},
    transform(...m){basis=m},beginPath(){ring=[]},
    moveTo(x,z){ring.push([x,z])},lineTo(x,z){ring.push([x,z])},
    scale(){},translate(){},rotate(){},arc(){},closePath(){},stroke(){},fillText(){},
    fillRect(){},setLineDash(){},measureText(){return {width:180}},
    fill(){
      if(this.fillStyle!=='#ffffff'||ring.length!==3||!basis)return
      const [a,b,,,cx,cz]=basis
      if(Math.hypot(cx-x,cz-z)>.001)return
      assert.equal(ring[0][0],-p.inset)
      assert(Math.hypot(cx+a*ring[2][0]-u,cz+b*ring[2][0]-v)<.025)
      triangles++
    }
  })
  assert.equal(triangles,1)
  const mask=new Uint8Array(256**2*4).fill(255)
  let caps=0
  b.face=(id,col,...points)=>{
    if(col!==0x1165d8)return
    const [sx,sz]=[0,2].map(j=>points.reduce((s,p)=>s+p[j],0)/4)
    if(Math.hypot(sx-x,sz-z)>2)return
    assert(Math.hypot(sx-x-p.tz*stud,sz-z+p.tx*stud)<.00001)
    caps++
  }
  reflectors(b,()=>0,paint,mask,256)
  assert.equal(caps,1,'blue marker on the observed side')
}
console.log(controls.length,'surveyed road pointers and reflectors')
