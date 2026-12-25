// node test/boarding-approach.mjs
// Walk the stop and both adjoining entrances in the live obstacle index.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {busStop} from '../src/auckland/streetscape-stops.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {streetParking} from '../src/auckland/parking.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'

const {world,area}=district()
area(14210,13490,240)
const b=new District(world,14209,13489,2,1,1),walk=walking(world)
const a=survey(b,50).points.find(p=>p.k===3&&p.code===6901)
const q=busStop(b,a),{x,z,tx,tz,nx,nz,kerbX:k,kerbZ:v}=q
assert(q.board&&!q.shelter&&!q.plinth)
assert(Math.hypot(x-14212.736,z-13481.361)<.04)
assert(Math.abs(q.offset-1.436)<.01)
assert(!busStop(b,{...a,x:a.x+.2})?.board)
assert(!busStop(b,{...a,code:a.code+1})?.board)

const stop=(d,t)=>[k+t*tx+d*nx,v+t*tz+d*nz]
let probes=0,maxRise=0
function probe(A,B){
  const dx=B[0]-A[0],dz=B[1]-A[1],len=Math.hypot(dx,dz)
  const s=walk((_,d)=>[A[0]+dx*d/len,A[1]+dz*d/len],len)
  assert(!s.blocked&&s.worst<.202,'Blocked approach '+[A,B])
  probes+=s.probes
  maxRise=Math.max(maxRise,s.worst)
}
for(const d of [3.63,3.27,4.02])probe(stop(d,-16),stop(d,3))
for(const t of [-.8,-5.7,-8])probe(stop(0,t),stop(3.63,t))

const homes=[...world.houses(x,z,32)].filter(m=>[-709709702699,-709709705086].includes(m.id))
assert.equal(homes.length,2)
for(const m of homes){
  const e=frontagePlan(b,m),{door}=e.f,p=e.foot
  probe([door.x,door.z],[p.bx,p.bz])
  if(m.id!==-709709705086)continue
  const g=e.f.garage,r=e.drive
  assert(e.f.slab&&g&&r.observed&&p.joined)
  assert.equal(e.paths.filter(a=>a.drive&&!a.joined).length,1)
  probe([g.x,g.z],[r.ax,r.az])
  probe([r.ax,r.az],[r.bx,r.bz])
  // Contact at the back of the boarding strip as well as the kerb.
  const [,end,depth]=q.board.pad
  for(const d of [.04,depth]){
    const [a,c]=stop(d,-end)
    const side=Math.abs((a-r.ax)*g.nz-(c-r.az)*g.nx)
    assert(side<r.half,'Gap to the driveway at '+d)
  }
}

// Test the occupied parking blocks at both worker scales. Include the
// approach behind the service point and preserve the opposite kerb.
const opposite=new Set()
for(const width of [60,120]){
  let retained=0
  for(let i=Math.floor((x-34)/width);i<=Math.floor((x+34)/width);i++){
    for(let j=Math.floor((z-34)/width);j<=Math.floor((z+34)/width);j++){
      const zone=new District(world,i*width,j*width,width,0,1)
      streetParking(zone)
      for(const [id,,a,,c] of zone.cars){
        const d=(k-a)*nx+(v-c)*nz,t=(k-a)*tx+(v-c)*tz
        if(t<=-9.5||t>=29.5)continue
        assert(d<0||d>3.06,'Parking in boarding approach '+id)
        if(d>7.6&&d<10.2){retained++;opposite.add(id)}
      }
    }
  }
  assert(retained>=3)
}
console.log({probes,maxRise,opposite:opposite.size})
