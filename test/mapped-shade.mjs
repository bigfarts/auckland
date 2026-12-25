// node test/mapped-shade.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {boundaryContact,boundaryShelter,foundationRuns} from '../src/auckland/boundary-light.js'
import {mappedScreens,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {tankSurvey} from '../src/auckland/architecture-tank-plan.js'

const {world,area,get}=district()
const block=(x,z,n=48,level=1)=>new District(world,x-n*.5,z-n*.5,n,level,1)
const sites=[
  [-5044.632,4828.599], // Great North Road
  [-2873.346,7343.070], // Commodore Drive
  [-10737.142,1786.499], // Sel Peacock Drive
  [1433.597,1159.647], // Boston Road
  [-9060.891,6003.199], // Glen Eden
  [23168.227,3315.368], // Constellation Avenue
  [1016.995,-25063.134], // Manly Park Avenue
  [-13092.544,3524.560], // San Marino Drive West
  [8470.273,1729.582], // Saint Johns Road
  [16208.150,21851.132], // Porchester Road
  [12071.133,18718.657], // Russell Road
  [9424.720,7977.697], // Bernard Street
  [952.408,-25072.922], // Ladies Mile
  [-4329.375,33386.979], // Okohaka Avenue
  [-9367.969,-11061.875] // Pāremoremo
]
const n=512
const mask=()=>Buffer.alloc(4*n*n,Buffer.from([0,32,0,255]))
const delta=[0,0],counts={}
let samples=0,metres=0
for(const [cx,cz] of sites){
  area(cx,cz,190)
  const b=block(cx,cz),q=mappedScreens(b,6)
  const walk=block(cx,cz,75,0)
  streetscape(walk)
  // Wider than the patch to include the actual owning midpoint
  // of every panel. Match both the orientation and the endpoints.
  assert(q.length)
  const solids=walk.obstacles.filter(o=>o[2]>=.16).map(([x,z,w,,yaw])=>[x,z,w,Math.cos(yaw),Math.sin(yaw)])
  for(const {ax,az,bx,bz,kind,height} of q){
    counts[kind]=(counts[kind]||0)+1
    const u=bx-ax,v=bz-az,length=Math.hypot(u,v),m=Math.ceil(length*4)
    assert(length>=.357&&height>=.55)
    metres+=length
    for(let j=0;j<=m;j++){
      const x=ax+u*j/m,z=az+v*j/m
      assert(solids.some(([a,b,w,c,s])=>Math.abs((x-a)*s+(z-b)*c)<.015&&
        Math.abs((x-a)*c-(z-b)*s)<w+.008&&Math.abs(u*s+v*c)<.01),'unmatched screen '+[x,z,kind])
      samples++
    }
  }
  for(const [j,apply] of [boundaryContact,boundaryShelter].entries()){
    const old=mask(),now=Buffer.from(old)
    apply(b,old,n,2,boundaryRuns(b).concat(foundationRuns(b,j?5:2)))
    apply(b,now,n,2)
    for(let i=0;i<now.length;i++){
      if(now[i]===old[i])continue
      assert(i%4===3&&now[i]<old[i]&&now[i]>=(j?201:128))
      delta[j]++
    }
  }
}
assert(samples>8500&&metres>1700)
assert(delta.every(v=>v>100000))
assert(counts.brick&&counts.timber&&counts.slat&&counts.sleeper)
console.log('Measured screen contacts',counts,metres.toFixed(1)+' m',samples,'matched probes',delta)

// Use a real, level section of slats to test artificial replacements.
area(...sites[0],190)
const b=block(...sites[0]),q=mappedScreens(b,6).find(e=>e.kind==='slat'&&Math.hypot(e.ax-b.cx,e.az-b.cz)<11)
const {ax,az,bx,bz}=q,length=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/length,tz=(bz-az)/length
const x=(ax+bx)*.5,z=(az+bz)*.5
const line={k:4,ax,az,bx,bz,tx,tz,length,h:1.95,spec:'slatted'}
const probe=(diff={},points=[],region=world)=>mappedScreens(Object.assign(Object.create(b),{region}),3,
  {lines:[{...line,...diff}],points,posts:[]},[])
assert.equal(probe().length,1)
for(const spec of ['gate','glass','chain_link','wire_mesh','palisade','barbed_wire','net','post_and_rail',
  'electric','steel','split_rail','bars','picket'])assert(!probe({spec}).length,spec)
assert(!probe({h:.43}).length)
assert(!probe({k:8}).length)
assert(!probe({k:10}).length)
assert(!probe({stop:{height:4.4}}).length)
const region=Object.create(world)
const key=Math.floor(x/60)*32768+Math.floor(z/60)
const y=b.ground(x,z)+6
const raised={a:{x:ax,z:az,y},b:{x:bx,z:bz,y},route:{flags:2,k:11,half:1.8},d:length,tx,tz}
region.bridges={cells:new Map([[key,[raised]]])}
assert(!probe({},[],region).length)
const split=probe({},[{k:21,x,z}])
assert.equal(split.length,2)
for(const apply of [boundaryContact,boundaryShelter]){
  const get=(runs)=>{
    const a=mask()
    apply(b,a,n,0,runs)
    const i=Math.floor((x-b.ox)/b.size*n),j=Math.floor((z-b.oz)/b.size*n)
    return a[(i+j*n)*4+3]
  }
  assert(get(probe())<225&&get(split)>=252)
}

// At the closed vessel use the actual rim, even when the map carries
// a coarser outline. Only the signed vessel has a footing.
area(-3630,-12520,180)
const tank=get('-4_-11').b.find(r=>r[0]===-1093265753)
const t=tankSurvey(tank)
function ring(r){
  const cell=block(t.x,t.z)
  cell.region=Object.assign(Object.create(world),{*houses(){yield {r}}})
  return foundationRuns(cell,2)
}
assert.equal(ring(tank).length,24)
assert(!ring([...tank.slice(0,5),tank[5]^1,...tank.slice(6)]).length)
for(const e of ring(tank))assert(Math.abs(Math.hypot(t.x-e.ax,t.z-e.az)-t.r)<1e-6)
