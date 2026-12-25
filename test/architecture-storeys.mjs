// node test/architecture-storeys.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {withSeed} from '../src/mesh.js'
import {hash} from '../src/auckland/world.js'
import {roofColour} from '../src/auckland/homes.js'
import {corners,edges,edgeLevel,eaveDrop} from '../src/auckland/roofs.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {terrainBand} from '../src/auckland/architecture-foundation.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {measuredHeight} from '../src/auckland/architecture-ridges.js'
import {houseStoreys,wingStoreys} from '../src/auckland/architecture-storeys.js'

// The fascia continues beyond the plate. A centimetre at the entry
// should not cost the upper storey if the room behind it fits.
const home={modern:true},band={mean:0,foot:-.47}
const r=[1,[],0,50,71,0,1,2]
for(const floor of [.309,.321,.327,.349,.357]){
  const q=houseStoreys(home,r,5,4.946,floor,.054)
  assert.equal(q.rows,2)
  assert.equal(q.level,floor)
  assert(Math.abs(q.level+q.room*2-4.946)<1e-6)
  assert.equal(wingStoreys(q,3.574,band).rows,1)
}
assert.equal(houseStoreys(home,r,5,4.946,.327,0).rows,1)
assert.equal(houseStoreys(home,r,5,4.946,.613,.054).rows,1)
assert.equal(houseStoreys({old:true},r,5,4.946,.327,.054).rows,1)
// A separate measured upper ring is already built by upperReturn().
const cap=r.slice()
cap[10]=[[72,[]]]
assert.equal(houseStoreys(home,cap,5,4.946,.327,.054).rows,1)
const wing=houseStoreys(home,[1,[],0,40,70,0,1,1],4,4.725,.327,.416)
assert.equal(wing.rows,1)
assert.equal(wingStoreys(wing,3.584,band).rows,1)
assert.equal(wingStoreys(wing,5.001,band).rows,2)
assert.equal(wingStoreys(wing,5.001,{...band,mean:.788}).rows,1)

// Depth used to bury a plinth at distance may move the bottom of the
// foundation, but a two-storey wing must stay put as the walker approaches.
const lowGrade=t=>-.44+.033*t
const section=[0,1,2].map(level=>terrainBand(lowGrade,9.13,null,level))
assert(section[1].foot<section[0].foot&&section[2].foot<section[1].foot)
const stack={rows:2,room:3.25,nominal:2,level:.2,recovered:false,raised:Infinity}
for(const q of section.slice(1)){
  assert.equal(q.storeyFoot,section[0].foot)
  assert.deepEqual(wingStoreys(stack,5.26,q),wingStoreys(stack,5.26,section[0]))
}

// Measure the actual glazed faces on the registered edges. Side walls
// can use a procedural shell at distance. The main street elevations
// must retain the upper openings at both close and intermediate detail.
const {area,world}=district()
let high=0,low=0
for(const [id,x,z,upper,lower] of [
  [4100157,14706.85,13356.7,[0,2],[]],
  [4100198,14836.65,13384.65,[3,5],[7,8,9]],
  [4100220,14665.8,13295.3,[2,4],[]],
  [4100224,14639.95,13291.15,[1,7],[]],
  [4100425,14987.45,13420.3,[5,7],[]]
]){
  area(x,z,218)
  const m=[...world.houses(x,z,1)].find(q=>q.id===id)
  const {r}=m,base=r[2]*.1,outline=corners(r[1],m.s)
  const drop=eaveDrop(r),skin=measuredHeight(r[12],outline,r[3]*.1,drop)
  skin.wall=r[3]*.1-drop;skin.style=r[8]
  for(const level of [0,1]){
    const lines=edges(outline),b=new District(world,x-30,z-30,60,level,1)
    const layout=frontage(b,m,lines),steps=stepPlan(world,m,layout)
    const threshold=steps.y
    withSeed(hash(x,z,id),()=>residence(b,m,outline,lines,base,null,roofColour(r[5])))
    assert.equal(stepPlan(world,m,layout).y,threshold)
    const {p,n}=b.batch('housePane')
    for(const k of [...upper,...lower]){
      const e=lines[k]
      if(level&&e.nx*layout.front.nx+e.nz*layout.front.nz<=.677)continue
      let head=-Infinity
      for(let i=0;i<p.length;i+=3){
        if(n[i]*e.nx+n[i+2]*e.nz<.98)continue
        const dx=p[i]+b.ox-e.cx,dz=p[i+2]+b.oz-e.cz
        if(Math.abs(dx*e.nx+dz*e.nz)>.23||Math.abs(dx*e.nz-dz*e.nx)>e.w*.5)continue
        head=Math.max(head,p[i+1]-base)
      }
      const label=[id,k,level,head].join(' ')
      assert(Number.isFinite(head)&&head<edgeLevel(e,skin)-.05,label)
      if(upper.includes(k)){
        assert(head>3.95,label)
        high++
      }else{
        assert(head<3.12,label)
        low++
      }
    }
  }
}
// Elevated drives still need their full roller and clear jambs when a
// lower entrance gains a second storey. Probe the actual rear lintel.
for(const [id,x,z] of [
  [3767284,-10975.75,-3182.4],[3680378,-10022.5,-3147.25],
  [3848498,-1295.8,-16084.75],[4080862,16257.55,5943.2]
]){
  area(x,z,218)
  const m=[...world.houses(x,z,1)].find(q=>q.id===id)
  const {r}=m,base=r[2]*.1,outline=corners(r[1],m.s)
  for(const level of [0,1]){
    const b=new District(world,x-30,z-30,60,level,1),lines=edges(outline)
    const g=frontage(b,m,lines).garage
    withSeed(hash(m.x,m.z,id),()=>residence(b,m,outline,lines,base,null,roofColour(r[5])))
    let head=-Infinity
    const {p}=b.batch('paint')
    for(let i=0;i<p.length;i+=3){
      const dx=p[i]+b.ox-g.x,dz=p[i+2]+b.oz-g.z
      const u=dx*g.nz-dz*g.nx,v=dx*g.nx+dz*g.nz
      if(Math.abs(v+.306)<.001&&Math.abs(Math.abs(u)-g.w*.5-.014)<.001)
        head=Math.max(head,p[i+1]-base-g.y)
    }
    assert(head>1.95&&head<2.36,[id,level,head].join(' '))
  }
}
console.log({high,low,raisedGarages:8})
