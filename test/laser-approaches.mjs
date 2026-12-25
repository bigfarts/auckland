// node test/laser-approaches.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {boundaryRuns,frontageFixtures,boundaries} from '../src/auckland/streetscape-fronts.js'
import {hedgerows} from '../src/auckland/streetscape-lots.js'
import {nearSegment} from '../src/auckland/world.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {laserRuns} from '../src/auckland/streetscape-laser-runs.js'
import {slabEntry} from '../src/auckland/architecture-slab-links.js'
import {terraceShade} from '../src/auckland/architecture-terrace-shade.js'
import {corners,edges} from '../src/auckland/roofs.js'

const {world,area}=district()
const samples=[
  // Building, garage sill, crossing at the title boundary, public width,
  // whether the garage occupies a different face from the main door
  [-1424563938,-8445.53,-26541.10,-8442.03,-26543.15,3.12,true],
  [-886342454,-4198.427,-27728.051,-4205.314,-27725.027,3.28,true],
  [-1106772411,-4218.345,-27690.234,-4210.072,-27693.433,4.62,false],
  [-886342453,-4190.773,-27707.327,-4197.25,-27705.647,3.08,false],
  [-1106772409,-4224.451,-27706.783,-4218.199,-27709.912,4.78,false],
  [-886342452,-4182.883,-27685.758,-4188.8,-27682.8,2.96,true],
  [-1106729308,-4437.23,-27716.73,-4432.97,-27708.19,4.72,true],
  [-1106771052,-4389.76,-27621.22,-4393.33,-27625.41,4.18,true]
]
// Check the post against the rectangular ends of the actual paving,
// including a narrower crossing continuing beyond a broad private pad.
function postClear({x,z,r},p){
  const dx=p.bx-p.ax,dz=p.bz-p.az,len=Math.hypot(dx,dz)
  const along=((x-p.ax)*dx+(z-p.az)*dz)/len
  const lateral=Math.abs((x-p.ax)*dz-(z-p.az)*dx)/len
  const stop=len+(p.slot?.056:p.joined?p.half*.412:.16)
  return Math.hypot(Math.max(-.24-along,along-stop,0),Math.max(0,lateral-p.half))>r
}
const posts=new Map([
  [-1424563938,[-8442.42,-26546.88]],
  [-886342454,[-4206.94,-27728.07]],
  [-1106772411,[-4212.92,-27695.12]],
  [-886342453,[-4199.37,-27706.81]],
  [-1106772409,[-4220.12,-27714.45]],
  [-886342452,[-4191.22,-27683.81]],
  [-1106729308,[-4429.94,-27709.43]],
  [-1106771052,[-4389.4,-27629.54]]
])
let triangles=0
for(const [id,x,z,cx,cz,w,offset] of samples){
  area(x,z,340)
  const m=[...world.houses(x,z,21)].find(h=>h.id===id)
  assert(m)
  const lines=edges(corners(m.r[1],m.s))
  for(const level of [0,1]){
    const b=new District(world,m.x-25,m.z-25,50,level,1)
    const q=frontagePlan(b,m),f=q.f
    assert(f.door&&f.slab)
    const g=f.garage||f.wing?.garage
    assert.equal(!!f.wing,offset)
    assert(Math.hypot(g.x-x,g.z-z)<.06)
    const pad=q.paths.find(p=>p.drive&&p.joined),d=q.drive
    assert.equal(d.half*2,w)
    assert(Math.hypot(cx-d.ax,cz-d.az)<.06)
    assert.equal(q.paths.filter(p=>p.drive&&!p.joined).length,1)
    assert(nearSegment(g.x,g.z,pad.ax,pad.az,pad.bx,pad.bz)<(pad.half-g.w*.5)**2)
    assert(nearSegment(d.ax,d.az,pad.ax,pad.az,pad.bx,pad.bz)<pad.half**2)
    if(q.foot.joined)assert(nearSegment(q.foot.bx,q.foot.bz,pad.ax,pad.az,pad.bx,pad.bz)<pad.half**2)
    for(const u of [-d.half,0,d.half]){
      const gap=sealDistance(world,d.bx+g.nz*u,d.bz-g.nx*u,3)
      assert(gap<-.06&&gap> -1.55)
    }
    const paths=accessPaths(b,6),fences=boundaryRuns(b,6)
    const [mx,mz]=posts.get(id)
    const post=frontageFixtures(b,6).find(p=>p.kind==='letterbox'&&Math.hypot(p.x-mx,p.z-mz)<.16)
    assert(post&&paths.every(p=>postClear(post,p)),'letterbox clearance '+id)
    if(!level){
      const yard=new District(world,m.x-26,m.z-26,52,0,1)
      boundaries(yard,survey(yard,19))
      assert(yard.obstacles.some(([x,z])=>Math.hypot(post.x-x,post.z-z)<.02),'post collision '+id)
    }
    for(const p of q.paths){
      assert(paths.includes(p))
      for(let j=1;j<=22;j++){
        const x=p.ax+(p.bx-p.ax)*j/22,z=p.az+(p.bz-p.az)*j/22
        assert(!world.blocked(x,z,p.half-.05,a=>a.id!==id))
        assert(!fences.some(e=>nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<(p.half-.06)**2),'barrier '+id)
      }
    }
    if(id===-1424563938){
      assert(hedgerows(b).some(p=>p.height===1.17))
    }
    if(id===-1106771052){
      assert(hedgerows(b).some(p=>p.height===1.22))
      assert(fences.some(p=>p.height===.61)&&fences.some(p=>p.height===1.68))
    }
    const home=new District(world,m.x-.05,m.z-.05,.1,level,1)
    homes(home)
    const result=home.finish()
    assert(result.parts.length)
    for(const p of result.parts){
      assert(p.p.every(Number.isFinite)&&p.u.every(Number.isFinite))
      triangles+=p.i.length/3
    }
    const lip=result.gardenSteps?.find(p=>p.lip&&Math.hypot(p.x-g.x,p.z-g.z)<.55)
    assert(lip&&Math.abs(lip.half-g.w*.5)<.2,'missing garage apron '+id)
    if(id===-886342452||id===-1106772411){
      const shade=new District(world,m.x-20,m.z-20,40,level,1)
      terraceShade(shade,m,lines,m.r[2]*.1)
      const {solids,parts}=shade.finish()
      assert.equal(solids.length,id===-1106772411?4:2)
      assert(solids.every(([x,z])=>!world.blocked(x,z,.13)))
      assert(parts.every(p=>p.p.every(Number.isFinite)))
    }
    // A fresh survey must not inherit the old entrance or clipped fences.
    const moved=[...m.r]
    moved[1]=m.r[1].map((v,i)=>i===0?v+1:v)
    const stale={...f,wing:undefined,slab:undefined,front:lines.find(e=>e.x===f.front.x&&e.z===f.front.z)}
    slabEntry(world,{...m,r:moved},lines,stale)
    assert.equal(stale.slab,undefined)
    assert.equal(laserRuns({...m.s,b:[moved]}).size,0)
  }
}
console.log(samples.length,'laser-checked approaches and open frontages,',triangles,'triangles')
