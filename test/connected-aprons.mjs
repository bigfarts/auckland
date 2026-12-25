// node test/connected-aprons.mjs
// Trace the physical panels and the route from the road back to the door.
// All positions stay in registered metres, independent of camera distance.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {districtHeights} from './district-heights.mjs'
import {stepPlan,stoopHeight} from '../src/auckland/architecture-steps.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {aprons} from '../src/auckland/architecture-apron-sites.js'
import {slabEntry} from '../src/auckland/architecture-slab-links.js'
import {nearSegment} from '../src/auckland/world.js'
import {accessFinish} from '../src/auckland/access-surface.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {roadLayers} from '../src/auckland/paving.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {clearShutter} from '../scripts/auckland/driveway-shutter.mjs'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'
import {probeRamps} from './apron-kerb.mjs'

const {world,area}=district()
area(14600,13678,980)
const houses=new Map([...world.houses(14600,13678,915)].map(m=>[m.id,m]))
const south=[...world.tiles]
area(-4495,-27384,167)
for(const [key,sheet] of south)world.tiles.set(key,sheet)
for(const m of world.houses(-4495,-27384,140))houses.set(m.id,m)
const east=[...world.tiles]
area(-13903,-310,184)
for(const [key,sheet] of east)world.tiles.set(key,sheet)
for(const m of world.houses(-13903,-310,165))houses.set(m.id,m)
const walk=walking(world)
const gap=(x,z,p)=>Math.sqrt(nearSegment(x,z,p.ax,p.az,p.bx,p.bz))
let splays=0,branches=0,flares=0,tapers=0,maxRise=0,sampled=0,panels=0,arms=0,wide=0,ramps=0
function trace(a,c,x,z,id){
  const len=Math.hypot(a-x,c-z)
  if(len<.45)return
  const r=walk((_,d)=>[a+(x-a)*d/len,c+(z-c)*d/len],len)
  assert(!r.blocked&&r.worst<.211,'Blocked route '+[id,a,c,x,z,r.worst])
  maxRise=Math.max(maxRise,r.worst)
  sampled+=r.probes
}

function additions(home,m,q,p){
  const {f}=q,e=f.front
  const steps=stepPlan(world,m,f)
  const point=(u,d)=>[e.x+e.nz*u+e.nx*d,e.z-e.nx*u+e.nz*d]
  const ray=districtHeights([home])
  const test=(u,d,h)=>{
    const [x,z]=point(u,d),hits=[]
    ray(x,z,(_,y)=>hits.push(y-steps.base))
    assert(hits.some(a=>Math.abs(a-h)<.008),[m.id,u,d,h,...hits].join(' '))
    return [x,z]
  }
  assert(!q.yard.walls.length)
  if(p.shelter){
    const [a,b,d,,h]=p.shelter.map(v=>v*.01)
    for(const u of [a+.18,b-.18])for(const v of [.35,d-.12])test(u,v,h)
    ray(...point(b+.55,.75),(_,h)=>assert(h-steps.base<.79||h-steps.base>5,'Old balcony'))
  }
  if(p.terrace){
    assert(steps.terrace)
    assert(q.paths.some(r=>r.maskOnly&&r.observed&&r.joined))
    const [a,b,d,h]=p.terrace.map(v=>v*.01)
    // Maintain separate lateral runs for the leaf, stairs and deck.
    assert(b<steps.l+e.w*.5&&b+.25<f.door.t+(e.w-f.door.w)*.5)
    assert(h<=steps.y&&steps.y-h<.2)
    let min=Infinity
    for(let i=0;i<=40;i++)for(let j=0;j<=32;j++){
      const g=groundAt(home,...point(a+(b-a)*i/40,d*j/32))
      min=Math.min(min,steps.base+h-g)
    }
    assert(min>.142,'Terrace ground interference '+min)
    for(const u of [a+.12,(a+b)*.5,b-.12])for(const v of [.16,d*.5,d-.12]){
      const [x,z]=test(u,v,h)
      assert(Math.abs(stoopHeight(world,m,x,z)-steps.base-h)<.004)
    }
    if(!home.level){
      trace(...point(f.door.t+e.w*.5,.38),...point(a+.45,.38),m.id)
      trace(...point(a+.45,.38),...point(b-.45,d-.18),m.id)
    }
  }
}
for(const [id,p] of aprons){
  const m=houses.get(id)
  assert(m)
  const sides=edges(corners(m.r[1],m.s))
  const b=new District(world,m.x-21,m.z-21,42,0,1)
  const q=frontagePlan(b,m),f=q.f
  const g=f.wing?.garage??f.garage,d=q.drive,foot=q.foot,door=f.door
  assert(f.slab&&door&&g&&foot&&d?.observed&&foot.observed,'Unregistered crossing '+id)
  assert.equal(!!f.wing,p.garage[0]!==p.front)
  assert(!(f.wing&&f.garage))
  assert(f.front.x===sides[p.front].x&&f.front.z===sides[p.front].z)
  assert(Math.abs(door.t-p.door)<.006)
  assert(Math.abs(g.t-p.garage[1])<.006&&g.w===p.garage[2])
  const cuts=q.paths.filter(r=>r.drive&&!r.joined)
  assert.equal(cuts.length,p.second?2:1)
  const pad=f.slab.pad
  assert(gap(g.x,g.z,pad)<pad.half-g.w*.5+.01)
  assert(gap(d.ax,d.az,pad)<pad.half)
  if(id===-698191055328){
    // The parallel 8C walk touches the concrete bay up to the public
    // path. An earlier narrow apron left a conspicuous strip of grass.
    for(let i=0;i<=20;i++){
      const t=.08+i*.045
      const x=pad.ax+t*(pad.bx-pad.ax),z=pad.az+t*(pad.bz-pad.az)
      assert(gap(x,z,foot)<pad.half+foot.half-.08)
    }
  }
  for(const t of [-d.half,0,d.half]){
    const s=sealDistance(world,d.bx+t*g.nz,d.bz-t*g.nx,3)
    assert(s<-.06&&s> -1.55)
  }
  if(p.mouth){
    flares++
    const length=Math.hypot(d.bx-d.ax,d.bz-d.az)
    const x=(d.bx-d.ax)/length,z=(d.bz-d.az)/length
    const e=sides[p.garage[0]]
    const heel=(d.bx-e.x)*e.nz-(d.bz-e.z)*e.nx
    assert(Math.abs(heel-p.mouth[0])<.001)
    assert.equal(d.kerbHalf,p.mouth[1])
    assert(d.kerbHalf>d.half+.19&&d.kerbRun<length)
    if(d.kerbHalf<=d.half+1){
      // Test the actual kerb lip across the full range of flares,
      // including the narrower single-bay approach on a bend.
      const b=new District(world,m.x-30,m.z-30,60,0,1)
      ramps+=probeRamps(b,cuts,cuts)
      wide++
    }
    const {kerbs}=roadLayers(b,3)
    assert(kerbs.some(({x,z,rings})=>rings.some((path,j)=>
      kerbOutline(b,x,z,path,!!j,[d],[]).events.some(v=>v.w>d.kerbHalf))),'Kerb '+id)
    const points=[]
    const ctx={save(){},restore(){},transform(){},beginPath(){},closePath(){},fill(){},
      moveTo(x,z){points.push([x,z])},lineTo(x,z){points.push([x,z])}}
    accessFinish(ctx,d,false)
    for(const sign of [-1,1]){
      assert(points.some(([u,v])=>u===sign*d.kerbHalf&&v===d.kerbRun))
      const t=sign*d.kerbHalf
      const s=sealDistance(world,d.bx+t*z,d.bz-t*x,3)
      assert(s<-.06&&s> -1.55)
      trace(d.ax+sign*d.half*.8*z,d.az-sign*d.half*.8*x,d.bx+t*.8*z,d.bz-t*.8*x,id)
    }
    if(p.splay){
      splays++
      const points=[]
      accessFinish({...ctx,clip(){},fillRect(){},quadraticCurveTo(x,z){
        points.push([(x-e.x)*e.nz-(z-e.z)*e.nx,(x-e.x)*e.nx+(z-e.z)*e.nz])
      }},pad,false)
      assert.equal(points.length,p.splay.length-2)
      for(const [i,[s,d]] of points.entries()){
        assert(Math.hypot(s-p.splay[i][0],d-p.splay[i][1])<.001)
      }
      // The complete throat must overlap the paved area, even on
      // a diagonal. Probe stations across the measured opening.
      for(let i=-16;i<=16;i++){
        const u=d.ax+z*d.half*i/16,v=d.az-x*d.half*i/16
        let inside=false
        for(let j=0,k=pad.slab.length-1;j<pad.slab.length;k=j++){
          const [a,b]=pad.slab[j],[c,h]=pad.slab[k]
          if((b>v)!==(h>v)&&u<a+(c-a)*(v-b)/(h-b))inside=!inside
        }
        assert(inside,'Private apron gap '+[id,i])
      }
    }
    if(p.taper){
      tapers++
      const slab=q.paths.find(path=>path.slab)
      const corners=[]
      let clips=0
      accessFinish({...ctx,clip(){clips++},fillRect(){},quadraticCurveTo(x,z){
        corners.push([(x-e.x)*e.nz-(z-e.z)*e.nx,(x-e.x)*e.nx+(z-e.z)*e.nz])
      }},slab,false)
      assert.equal(clips,1)
      assert.equal(corners.length,2)
      for(const [j,[s,d]] of corners.entries()){
        assert(Math.abs(s-p.taper[j])<.001&&Math.abs(d-p.pad[1])<.001)
      }
    }
  }
  for(const level of [0,1]){
    const home=new District(world,m.x-.02,m.z-.02,.04,level,1)
    homes(home)
    if(p.shelter||p.terrace)additions(home,m,q,p)
    const pack=home.finish()
    assert(clearShutter(pack,m,g),'Shutter '+[id,level])
    assert(pack.parts.every(a=>a.p.every(Number.isFinite)))
    assert(pack.gardenSteps?.some(a=>a.lip&&Math.hypot(a.x-g.x,a.z-g.z)<.55),'Missing sill '+[id,level])
    panels++
  }
  trace(g.x,g.z,d.ax,d.az,id)
  trace(d.ax,d.az,d.bx,d.bz,id)
  trace(door.x,door.z,foot.bx,foot.bz,id)
  if(p.branch){
    branches++
    const {ax,az,bx,bz}=f.slab.branch
    assert(q.paths.some(a=>a.ax===ax&&a.az===az&&a.bx===bx&&a.bz===bz&&a.observed))
    assert(gap(ax,az,foot)<.025&&gap(bx,bz,pad)<pad.half)
    trace(ax,az,bx,bz,id)
    trace(bx,bz,d.ax,d.az,id)
  }else if(p.turn){
    const [x,z]=f.slab.turn
    assert(q.paths.some(a=>a.ax===foot.bx&&a.az===foot.bz&&a.bx===x&&a.bz===z&&a.observed))
    trace(foot.bx,foot.bz,x,z,id)
    trace(x,z,d.ax,d.az,id)
  }else if(foot.joined)trace(foot.bx,foot.bz,d.ax,d.az,id)
  if(f.wing)arms++

  // A stale outline, relabelled way or a verified opening takes priority.
  const [index,station,bay,width]=p.prior
  if(p.crossStreet){
    assert.equal(f.near.road.id,p.road)
    assert.equal(f.street,f.near.road.name)
    assert.equal(f.wing.driveway,p.crossStreet[0])
    assert(Math.abs(g.nx*door.nx+g.nz*door.nz)<.08)
    assert(world.roadAt(d.bx,d.bz,1,r=>r.id===p.crossStreet[0]))
    assert((foot.bx-door.x)*door.nx+(foot.bz-door.z)*door.nz>2&&Math.hypot(foot.bx-d.bx,foot.bz-d.bz)>9)
  }
  if(p.second){
    const mate=cuts.find(c=>c!==d)
    assert(mate?.kerbRun>0&&mate.kerbHalf>mate.half)
    for(const end of ['a','b']){
      const s=end==='a'?'half':'kerbHalf'
      const span=Math.hypot(mate[end+'x']-d[end+'x'],mate[end+'z']-d[end+'z'])
      const overlap=mate[s]+d[s]-span
      assert(overlap>.013&&overlap<.15,'Adjoining widths '+overlap)
    }
    trace(mate.ax,mate.az,mate.bx,mate.bz,id)
  }
  if(p.side){
    assert.equal(f.near.road.id,p.side[0])
    assert.equal(f.slab.prior.road.id,p.road)
    assert.equal(f.street,f.slab.prior.road.name)
    assert.notEqual(f.street,f.near.road.name)
  }
  const provisional=()=>({...f,near:f.slab.prior??f.near,front:sides[index],door:{...door,t:station*.01,observed:undefined},
    garage:bay==null?null:{t:bay*.01,w:width*.01,inferred:true},wing:undefined,slab:undefined})
  function replay(model,patch,region=world){
    const candidate={...provisional(),...patch}
    slabEntry(region,model,sides,candidate)
    return !!candidate.slab
  }
  assert(replay(m))
  if(p.crossStreet){
    const stale=Object.create(world)
    stale.roadAt=(x,z,d,accept,centre)=>world.roadAt(x,z,d,
      r=>r.id!==p.crossStreet[0]&&accept(r),centre)
    assert(!replay(m,{},stale))
  }
  assert(!replay(m,{door:{...door,t:station*.01,observed:{}}}))
  const ring=m.r[1].slice()
  ring[0]++
  assert(!replay({...m,r:[id,ring,...m.r.slice(2)]}))
  assert(!replay(m,{near:{road:{...f.near.road,id:-1}}}))
}
assert.equal(aprons.length,88)
assert.equal(flares,44)
assert.equal(wide,15)
assert.equal(ramps,48)
assert.equal(tapers,2)
assert.equal(splays,2)
assert.equal(branches,1)
console.log({homes:aprons.length,panels,arms,flares,tapers,splays,branches,wide,ramps,sampled,maxRise})
