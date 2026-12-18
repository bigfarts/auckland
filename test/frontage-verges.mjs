// Surveyed wide grass berms. The front wall belongs behind the public
// walkway, with usable gates where both meet the private approach.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {lotFront} from '../src/auckland/streetscape-lot-lines.js'
import {nearSegment} from '../src/auckland/world.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {boundaryRuns,boundaries} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'

// A title 9.7 m back with a surveyed path 7.4 m behind the kerb.
// A drive, a bridge, a side-street path and an unknown centreline
// cannot extend the search, even if their apparent setback is similar.
{
  const guides=Buffer.alloc(10)
  for(const [k,t] of [92,194,408,194].entries())guides.writeInt16LE(t,2*k)
  guides[8]=1
  const s={i:0,j:0,x:0,z:0,parcels:guides}
  function test(path,k,tx,flags=0){
    const model={
      near:()=>[s],
      roadAt:(x,z,r,match,centre)=>{
        assert.equal(x,12.5)
        assert.equal(z,path)
        assert(centre&&r<1.4)
        const road={k,tx,tz:Math.sqrt(1-tx*tx),flags}
        return match(road)?{road}:null
      }
    }
    return lotFront(model,12.5,0,1,0,0,1,path,16,path+1.24)
  }
  assert(Math.abs(test(7.4,12,-1).d-9.7)<1e-8)
  assert(Math.abs(test(7.4,12,1).d-9.7)<1e-8)
  assert(!test(7.4,21,1))
  assert(!test(7.4,12,1,2))
  assert(!test(7.4,12,.763))
  assert(!test(8.7,12,1))
  assert(!test(5.2,12,1))
  assert(!test(0,12,1))
}

const samples=[
  [3977982,-616.4,510.7,8.620],
  [3935005,-2116,620.3,8.962],
  [4093066,7126.4,12934.7,9.170],
  [4036245,-2299.1,426.6,8.836],
  [3979992,-123.1,-339.2,10.081],
  [3922496,-44.6,-99.7,9.087],
  [3922490,97.7,-179,9.508],
  [3891268,-2126.8,-9702.5,8.743],
  [4038952,15397.2,12238.1,9.201],
  [3881370,3357.8,-4390.9,9.100],
  [2702149,-18449.2,-9718.7,9.162],
  [3979065,-1054.8,-216.6,9.177]
]
const {world,area}=district()
let frames=0,paths=0
for(const [id,x,z,setback] of samples){
  area(x,z,315)
  const m=[...world.houses(x,z,12)].find(m=>m.id===id)
  for(const level of [0,1]){
    const b=new District(world,x-30,z-30,60,level,1)
    const q=frontagePlan(b,m)
    assert(q.lot&&q.foot&&Math.abs(q.rim-setback)<.005,'Wrong setback at '+id)
    assert(q.rim>=q.path+1.16&&q.rim<=q.path+3.2)
    const p=q.lot.guide
    assert(nearSegment(q.x+q.rim*q.nx,q.z+q.rim*q.nz,p.ax,p.az,p.bx,p.bz)<1e-6)
    const masks=accessPaths(b,12),fences=boundaryRuns(b,12)
    boundaries(b,survey(b,31))
    for(const path of q.paths){
      assert(masks.includes(path))
      paths++
      for(let k=1;k<=38;k++){
        const X=path.ax+(path.bx-path.ax)*k/38,Z=path.az+(path.bz-path.az)*k/38
        const d=(X-q.x)*q.nx+(Z-q.z)*q.nz
        if(Math.abs(d-q.rim)>1.74)continue
        assert(!fences.some(e=>nearSegment(X,Z,e.ax,e.az,e.bx,e.bz)<.327**2),'Closed approach '+id)
        for(const [a,c,w,h,r] of b.obstacles){
          const u=(X-a)*Math.cos(r)-(Z-c)*Math.sin(r)
          const v=(X-a)*Math.sin(r)+(Z-c)*Math.cos(r)
          assert(Math.abs(u)>w+.188||Math.abs(v)>h+.188,'Blocked approach '+id)
        }
      }
    }
    frames++
  }
}
console.log(frames,'wide verge frames',paths,'clear approaches')
