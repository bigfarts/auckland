// node test/architecture-parcel-fronts.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {within} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'
import {addresses,dwelling,frontage} from '../src/auckland/architecture-front.js'
import {parcelFront} from '../src/auckland/architecture-parcel-front.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {stoopHeight} from '../src/auckland/architecture-steps.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'

const {world,area}=district()
function scene(id,x,z){
  area(x,z,242)
  const m=[...world.houses(x,z,1)].find(h=>h.id===id)
  assert(m,'Missing house '+id)
  const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
  const lines=edges(corners(m.r[1],m.s))
  const f=frontage(b,m,lines)
  const match=(home,front)=>parcelFront(world,home,front,lines,addresses)
  const proof=match(m,f)
  assert(proof,'Missing join '+id)
  // A revised footprint or a changed street must invalidate the join.
  const r=m.r.slice()
  r[1]=r[1].slice()
  r[1][0]++
  assert(!match({...m,r},f))
  assert(!match(m,{...f,street:''}))
  homes(b)
  const mesh=b.finish()
  for(const {p} of mesh.parts)assert(p.every(Number.isFinite))
  const plates=mesh.labels.filter(row=>row[9]==='vinyl')
  return {m,b,f,proof,plates}
}

// These old candidates are inside another residence. Confirm the number
// on the rendered door, not just the lookup at the centre of the lot.
for(const [id,x,z,old,number] of [
  [2677986,-16454.7,-9385.6,'47','49'],
  [2612113,-12151,-2439.95,'96C','94'],
  [3715226,-10945.05,431.25,'18A','16']
]){
  const {m,f,proof,plates}=scene(id,x,z)
  assert.equal(proof.number,number)
  assert.equal(f.number,number)
  assert(plates.some(a=>a[0]===number))
  assert(!plates.some(a=>a[0]===old))
  const others=[...addresses(world,x,z,26)].filter(a=>a.street===f.street&&a.number===old)
  assert(others.some(a=>world.blocked(a.x,a.z,0,h=>h.id!==m.id&&dwelling(h.r))))
}

// The translated Clendon Park plan remains wholly in the original
// parcel. The nearer point at number 19 belongs to a neighbouring lot.
{
  const {m,f,proof,plates}=scene(4224118,9077.6,19455.7)
  assert.equal(f.street,'Bill Phillip Place')
  assert.equal(proof.number,'17')
  assert.equal(f.number,'17')
  assert(plates.some(p=>p[0]==='17'))
  assert(!plates.some(p=>p[0]==='19'))
  // NZ Primary Parcels, layer 50772, © LINZ, CC BY 4.0, in survey metres.
  const ring=[9077,19434.78,9087.67,19459.33,9094.69,19475.46,
    9075.22,19479.47,9061.22,19441.12,9069.79,19437.66]
  for(const [x,z] of corners(m.r[1],m.s))assert(within(ring,x,z,1))
  const points=[...addresses(world,m.x,m.z,32)].filter(a=>within(ring,a.x,a.z,1))
  assert.deepEqual(points.map(a=>[a.street,a.number]),[['Bill Phillip Place','17']])
}

let units=0,paths=0
// Survey intersections in centimetres across each measured elevation.
// Check both the thresholds and their physical number plates against
// the correct side of every shared boundary.
for(const [id,x,z,numbers,limits] of [
  [-149241578022,-16953.05,-9457.5,'29 31 33 35',[-695,-115,465]],
  [-154250281662,-11879.1,-3418.6,'1 3 5 7 9 11 13',[-1256,-756,-256,244,744,1244]],
  [-163214662656,-807,-24824,'30 28 26 24',[-787,3,792]],
  [-170261671310,8313.8,3429.8,'34 36 38 40 42 44 46',[-1275,-735,-196,255,704,1154]]
]){
  const {m,b,f,plates}=scene(id,x,z),e=f.front
  assert.deepEqual(f.units.map(u=>u.number),numbers.split(' '))
  if(frontagePlan(b,m)?.entry)paths++
  let l=-e.w*.5
  for(const [j,u] of f.units.entries()){
    const r=j<limits.length?limits[j]*.01:e.w*.5
    const {steps:s,door:d}=u
    assert(Math.abs(u.l-l)<1e-5&&Math.abs(u.r-r)<1e-5)
    assert(d.t>l+.89&&d.t<r-.89)
    assert(s.l>=l-1e-5&&s.r<=r+1e-5)
    const a=d.x+e.nx*s.depth*.5,c=d.z+e.nz*s.depth*.5
    assert(!world.blocked(a,c,0))
    assert(Math.abs(stoopHeight(world,m,a,c)-s.base-s.y)<1e-5)
    const mark=plates.find(q=>q[0]===u.number)
    assert(mark,'Missing number plate '+id+' '+u.number)
    const t=(mark[1]+b.ox-e.cx)*e.nz-(mark[3]+b.oz-e.cz)*e.nx
    assert(t>l&&t<r)
    l=r
    units++
  }
}
assert(paths>=3)
console.log({single:4,units,paths})
