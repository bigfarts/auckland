// Run node test/public-shared.mjs. Check both walking directions, the
// two actual suspended bridges and contact with public paths and kerbs.
import assert from 'node:assert/strict'
import {Ray,Vector3} from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {Stream} from '../src/auckland/stream.js'
import {District} from '../src/auckland/batch.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {sharedPaving,sharedStreet} from '../src/auckland/architecture-public-shared.js'
import {federalFrame,hotelBridges,grand as g,grandGrade,doorFront} from '../src/auckland/architecture-public-federal-plan.js'
import {federalBridge} from '../src/auckland/architecture-public-federal.js'
import {grandEntrance} from '../src/auckland/architecture-public-grand.js'
import {elliott,elliottGrade,entries,lip} from '../src/auckland/architecture-public-elliott-plan.js'
import {sharedPlacements} from '../src/auckland/architecture-public-furniture.js'
import {publicApproach,publicPaths} from '../src/auckland/architecture-public-approaches.js'
import {stationDrive,fireStationDrives} from '../src/auckland/architecture-public-drives.js'
import {publicBuilding} from '../src/auckland/architecture-public.js'
import {corners,edges} from '../src/auckland/roofs.js'

const {area,world}=district()
const stream=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},gardenSteps:{at:()=>-Infinity},obstacles:new Map()})
area(1351,-987,684)
let probes=0,step=0,length=0
for(const s of sharedPaving){
  const steps=Math.ceil(s.length/.187)
  length+=s.length
  for(const offset of [-.458,0,.458])for(const back of [true,false]){
    let prior=null
    for(let i=0;i<=steps;i++){
      const fraction=(back?steps-i:i)/steps
      const t=(1-fraction)*(s.start*offset+.015)+fraction*(s.length+s.end*offset-.015)
      const x=s.x+s.tx*t+s.tz*offset,z=s.z+s.tz*t-s.tx*offset
      assert(sharedStreet(x,z),s.name+' at '+x+','+z)
      const [u,v]=toVilla(x,z),h=stream.floor(u,v,prior)
      assert(!stream.blocked(u,v,prior),s.name+' blocked at '+x+','+z)
      const dy=prior==null?0:Math.abs(h-prior)
      assert(dy<.163,s.name+' step '+dy)
      step=Math.max(step,dy)
      assert(Math.abs(h+home.alt-world.terrain(x,z)-.132)<1e-5,s.name+' support')
      prior=h
      probes++
    }
  }
}
const [x0,z0,angle]=federalFrame,c=Math.cos(angle),s=Math.sin(angle)
const ray=new Ray(new Vector3(),new Vector3(0,1,0)),hit=new Vector3()
function intersect(b,x,y,z){
  ray.origin.set(x,y,z)
  let low=Infinity,high=0
  for(const {p:xyz,i} of b.batches.values()){
    const point=j=>new Vector3(xyz[j*3]+b.ox,xyz[j*3+1],xyz[j*3+2]+b.oz)
    for(let k=0;k<i.length;k+=3){
      if(!ray.intersectTriangle(point(i[k]),point(i[k+1]),point(i[k+2]),false,hit))continue
      low=Math.min(low,hit.y)
      high=Math.max(high,hit.y)
    }
  }
  return [low,high]
}
for(const level of [0,1,2])for(const p of hotelBridges){
  const b=new District(world,1080,-840,120,level,1)
  assert(federalBridge(b,p.id))
  for(const u of [-3.374,0,3.293]){
    const x=x0+u*c-p.v*s,z=z0+u*s+p.v*c
    const [low,high]=intersect(b,x,world.terrain(x,z)+.132,z)
    assert(low-ray.origin.y>6.8&&Math.abs(low-p.soffit)<.081,'open bridge clearance '+p.id)
    assert(Math.abs(high-p.top)<.108,'measured roof '+p.id)
  }
}
const local=(u,v)=>[g.x+u*g.c-v*g.s,g.z+u*g.s+v*g.c]
const blocked=(u,v)=>stream.blocked(...toVilla(...local(u,v)).slice(0,2),grandGrade(u,v)-home.alt)
for(const u of g.posts)assert(blocked(u,-.341),'lobby pillar')
for(const u of [g.door-1.286,g.door,g.door+1.286]){
  assert(blocked(u,doorFront(u)+.15),'closed glass doors')
  assert(!blocked(u,doorFront(u)+.497),'arrival mat')
}
for(const [u,v,x,z] of [[g.left+.682,-1.371,g.right-.516,-1.371],[g.door,3.895,g.door,-1.97]]){
  const steps=Math.ceil(Math.hypot(u-x,v-z)/.125)
  for(const back of [true,false]){
    let prior=null
    for(let j=0;j<=steps;j++){
      const t=(back?steps-j:j)/steps,U=u+(x-u)*t,V=v+(z-v)*t
      const p=toVilla(...local(U,V)).slice(0,2),h=stream.floor(...p,prior)
      assert(!stream.blocked(...p,prior),'lobby access '+U+','+V)
      if(prior!==null)assert(Math.abs(h-prior)<.094,'lobby grade')
      if(V<g.lip)assert(Math.abs(h+home.alt-grandGrade(U,V))<.012,'lobby flagstones')
      probes++
      prior=h
    }
  }
}
for(const level of [0,1,2]){
  const b=new District(world,1080,-840,120,level,1)
  grandEntrance(b,{cx:g.x,cz:g.z,yaw:-Math.atan2(g.s,g.c),w:52.458936},55.8)
  if(level<2)assert(b.labels.some(q=>q[0].includes('GRAND')))
  for(const u of [-12.134,-7.17,g.door,-1.141,5.121,10.22]){
    const v=-1.273,[x,z]=local(u,v),h=grandGrade(u,v)
    const [floor]=intersect(b,x,h-.107,z)
    const [head]=intersect(b,x,h+.142,z)
    assert(Math.abs(floor-h)<.013&&head-h>3.64&&head<=g.head+.05,'lobby canopy')
  }
}
const et=(u,v)=>[elliott.x+u*elliott.c-v*elliott.s,elliott.z+u*elliott.s+v*elliott.c]
const hotel=[...world.houses(elliott.x,elliott.z,61)].find(m=>m.id===elliott.id)
const plan=corners(hotel.r[1],hotel.s)
const outside=sharedPlacements.filter(p=>p.name==='Elliott'&&p.u<35)
for(const p of entries){
  for(const back of [true,false]){
    let prev=null
    for(let i=0;i<=54;i++){
      const t=(back?54-i:i)/54,v=(1-t)*5.56+t*(p.back+.332)
      const [x,z]=et(p.centre,v),q=toVilla(x,z).slice(0,2)
      const h=stream.floor(...q,prev)
      assert(!stream.blocked(...q,prev),'public hall approach at '+p.centre+','+v)
      for(const t of outside)assert(Math.hypot(t.x-x,t.z-z)>1.064,'outside table clearance')
      if(prev!==null)assert(Math.abs(h-prev)<.098,'hall sill to pavement')
      if(v<lip)assert(Math.abs(h+home.alt-elliottGrade(p,p.centre,v))<.016,'vestibule floor')
      prev=h
      probes++
    }
  }
  assert(stream.blocked(...toVilla(...et(p.centre,p.back+.053)).slice(0,2),null),'inner door')
}
for(const level of [0,1]){
  const b=new District(world,1200,-720,120,level,1)
  assert(publicBuilding(b,hotel,plan,edges(plan),hotel.r[2]*.1))
  assert.equal(b.labels.filter(q=>q[9]==='vertical').length,2,'the tower corner')
  assert(b.labels.some(q=>q[0]==='LOWBROW'),'horizontal shop name')
  for(const p of entries){
    const v=-.735,[x,z]=et(p.centre,v),h=elliottGrade(p,p.centre,v)
    const [floor]=intersect(b,x,h-.101,z)
    const [light]=intersect(b,x,h+.138,z)
    assert(Math.abs(floor-h)<.017,'sloping vestibule')
    assert(light-h>2.157&&light<p.head+.08,'clear space below the light fitting')
  }
}
const civic=[
  [3987692,-980.46,1135.89,'path'],[3961682,-679.56,-745.66,'path'],
  [4210992,18787.87,23847.02,'verge'],[4128401,12066.74,16406.38,'drive'],
  [3870490,-6957.08,-9044.46,'street'],[3831229,-2931.79,-5138.38,'street']
]
for(const [id,x,z,kind] of civic){
  area(x,z,171)
  const b=new District(world,Math.floor(x/120)*120,Math.floor(z/120)*120,120,0,1)
  const m=[...world.houses(x,z,76)].find(q=>q.id===id)
  assert(m)
  const p=publicApproach(b,m)
  assert.equal(p.kind,kind,String(id))
  assert([...publicPaths(b)].some(q=>q.x===p.x&&q.z===p.z))
  if(kind==='street'){
    const crossing=[...fireStationDrives(b,2)].find(q=>Math.hypot(q.ax-p.x,q.az-p.z)<.05)
    assert(crossing)
    assert.equal(crossing.half,p.width)
  }
  for(let j=0;j<=24;j++){
    const t=j/24
    assert(!world.blocked(p.x+t*(p.u*p.nz+p.v*p.nx),p.z+t*(p.v*p.nz-p.u*p.nx),.21,q=>q!==m),String(id))
  }
}
// Check the cast façade as well as the paint. A low office eave could
// previously replace a tall sectional door with an ordinary shopfront.
let aprons=0
for(const d of fireStationDrives({cx:0,cz:0,size:180000})){
  const {ax:x,az:z}=d
  area(x,z,164)
  const m=[...world.houses(x,z,104)].find(q=>stationDrive(q.id)===d)
  assert(m,'matched public frontage')
  const outline=corners(m.r[1],m.s)
  for(const level of [0,1]){
    const b=new District(world,Math.floor(x/120)*120,Math.floor(z/120)*120,120,level,1)
    const p=publicApproach(b,m)
    assert.equal(p?.kind,'street',String(m.id))
    assert(Math.hypot(p.x-x,p.z-z)<.052,'door setback '+m.id)
    assert(publicBuilding(b,m,outline,edges(outline),m.r[2]*.1))
    const g=b.batches.get('balustrade')
    assert(g?.u.filter(k=>k===4096).length>=16,'missing sectional glazing '+m.id)
    if(!level)assert(b.labels.length,'missing public name '+m.id)
    for(const {p} of b.batches.values())assert(p.every(Number.isFinite))
  }
  aprons++
}
assert(aprons>=13)
console.log(new Set(sharedPaving.map(s=>s.name)).size,'pedestrian routes,',length.toFixed(1),
  'm,',probes,'steps, peak',step.toFixed(4),'m,',hotelBridges.length,'airbridges,',
  civic.length,'public approaches and',aprons,'appliance halls')
