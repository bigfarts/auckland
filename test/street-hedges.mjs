// Replay the interpreted frontage against the rendered hedge vertices,
// gate width, supported garden surface and actual parcel partitions.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'
import {boundaryRuns,frontageFences} from '../src/auckland/streetscape-fronts.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {treeAxes} from '../src/auckland/vegetation-packet.js'
import {nearSegment} from '../src/auckland/world.js'

const {world,area}=district()
area(14355,13231,180)
const root=new District(world,14327,13204,80,0,1)
const homes=new Map([...world.houses(14355,13231,80)].map(m=>[m.id,m]))
const expected=[],control=[]
const solid=[...boundaryRuns(root,6),...frontageFences(root,6)]
const stats={homes:0,runs:0,plants:0,gap:Infinity}
for(const [id,u] of [[4102685,3.66],[4102686,1.28],[4102694,3.81],[4102688,3.44],[4102687,1.91],[4100081,2.91],[4100085,.94]]){
  const m=homes.get(id),q=frontagePlan(root,m)
  const {base,garden}=q.yard
  const [x,z,c,s]=base
  const xy=(u,w)=>[x+c*u+s*w,z+s*u-c*w]
  const {door}=q.f
  assert(door.observed&&!q.drive&&q.foot.maskOnly)
  assert(!surveyedYard(world,m,{...q.f,door:{...door,observed:null}}))
  assert(!surveyedYard(world,m,{...q.f,door:{...door,z:door.z+.12}}))
  assert(!surveyedYard(world,m,{...q.f,garage:{}}))
  const r=structuredClone(m.r)
  r[1][0]++
  assert(!surveyedYard(world,{...m,r},q.f))
  let previous=door
  for(const walk of q.paths.filter(p=>!p.maskOnly)){
    assert(!walk.drive&&walk.joined&&walk.observed)
    assert(Math.hypot(walk.ax-previous.x,walk.az-previous.z)<.003)
    previous={x:walk.bx,z:walk.bz}
  }
  const length=Math.hypot(previous.x-door.x,previous.z-door.z)
  assert(length>3)
  for(const [a,d,b,e,h,w] of garden){
    const n=Math.ceil(Math.hypot(b-a,e-d)/Math.min(.71,w))
    for(let i=0;i<n;i++){
      const f=(i+.5)/n
      const [ax,az]=xy(a+(b-a)*f,d+(e-d)*f)
      expected.push({u,base,x:ax,z:az,h,w})
      assert(!solid.some(p=>nearSegment(ax,az,p.ax,p.az,p.bx,p.bz)<.18**2))
    }
    stats.runs++
  }
  // The front fence pass and the parcel pass must both leave the
  // garden clear from the doorway to the sidewalk. A hedge can stop
  // at a real side return or continue past a narrow entry wing.
  const last=Math.max(q.f.front.w-.61,...garden.map(span=>span[2]))
  for(let t=.31;t<last-.19;t+=.28)for(let d=.41;d<length;d+=.28){
    const [ax,az]=xy(t,-d)
    assert(!solid.some(p=>nearSegment(ax,az,p.ax,p.az,p.bx,p.bz)<.19**2),'Obstructing fence '+id)
  }
  control.push({id,base,garden,u})
  stats.homes++
}
if(process.argv.includes('--controls')){
  console.log(JSON.stringify(control))
  process.exit(0)
}
const models=new Map(),meshes=[0,1,2].flatMap(l=>plant('hedge',l,models))
function validate(t,q){
  const [x,z,c,s]=q.base
  const axes=new Float32Array(16)
  treeAxes(axes,0,t,t.form)
  assert(Math.abs(t.h-q.h)<.001&&Math.abs(t.rz*2-q.w)<.001)
  const side=(q.x-x)*c+(q.z-z)*s-q.u
  for(const [g] of meshes){
    const p=g.attributes.position
    let top=-Infinity,minimum=Infinity
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),d=p.getZ(i)
      const dx=axes[0]*a+axes[4]*b+axes[8]*d
      const dz=axes[2]*a+axes[6]*b+axes[10]*d
      minimum=Math.min(minimum,Math.sign(side)*(side+dx*c+dz*s))
      top=Math.max(top,axes[1]*a+axes[5]*b+axes[9]*d)
    }
    assert(top<=q.h+.087)
    stats.gap=Math.min(stats.gap,minimum)
  }
}
function collect(b,inspect=false){
  const site=new PlantingSite(b),keys=[]
  treesIn(b)
  for(const t of b.crowns){
    if(t.form!=='hedge')continue
    const x=t.x+b.ox,z=t.z+b.oz
    const q=expected.find(q=>Math.hypot(x-q.x,z-q.z)<.002)
    if(!q)continue
    assert(Math.abs(site.elevation(x,z)-t.y)<.001)
    if(inspect)validate(t,q)
    keys.push(t.key)
  }
  return keys.sort()
}
const keys=collect(root,true)
stats.plants=keys.length
assert.equal(new Set(keys).size,expected.length)
assert.deepEqual(collect(new District(world,root.ox,root.oz,root.size,1,1)),keys)
const split=[14340,14360,14380].flatMap(x=>[13220,13240].flatMap(z=>collect(new District(world,x,z,20,0,1))))
assert.deepEqual(split.sort(),keys)
assert(stats.gap>.514)
console.log('Door-side hedges',stats)
