import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {gullySignalPhase} from '../src/auckland/junctions.js'
import {streetNodes} from '../src/auckland/intersection.js'
import {trafficLights} from '../src/auckland/traffic-lights.js'
import {motorwayMeshes} from '../src/auckland/viaduct.js'
import {gullyMesh} from '../src/auckland/terrain-gully-deck.js'
import {gullyLevel,gullyXZ as pos,gullyUV,cycleFloor,gullyBand,rails,margins,
  gullyBarrier,islandHeight,islands,kerbRise,gullyMasts,gullyYield} from '../src/auckland/terrain-gully.js'

const {world,area}=district()
area(1723,-105,580)
const camera={position:{x:0,y:0,z:0}}
const view=Object.assign(Object.create(Stream.prototype),{world,marina:{},obstacles:new Map(),
  traffic:{used:false},trains:{},view:{camera},gardenSteps:{at:()=> -Infinity}})
const fw=world.motorways
let walked=0,maxStep=0,clearance=Infinity,triangles=0,transfers=0
const mix=(a,b,t)=>a+(b-a)*t
function follow(points,label){
  for(const arr of [points,points.slice().reverse()]){
    let prior=null
    for(const [x,z,h,epsilon=.027] of arr){
      const [a,c]=toVilla(x,z),e=(prior??h)-home.alt
      const y=view.floor(a,c,e)+home.alt
      const step=Math.abs(y-(prior??y))
      assert(Math.abs(y-h)<epsilon&&step<.19,[label,'height',x,z,y,h,step].join(' '))
      assert(!view.blocked(a,c,e),[label,'blocked',x,z,y].join(' '))
      if(prior!=null)maxStep=Math.max(maxStep,step)
      prior=y;walked++
    }
  }
}

// Across two crests on the city side and into the banking on Grafton
// Road. Include actual ground beyond the ends of the mesh.
for(const side of [-5.54,-2.23,2.56,5.83,8.09]){
  const path=[]
  for(let i=-300;i<1480;i++){
    const u=i*.1,v=side-.00266*Math.max(0,u-55)**2
    const h=gullyLevel(u,v)+islandHeight(u,v)
    if(u>=-27&&u<=143.35){
      assert(gullyBand(u,v))
      path.push([...pos(u,v),h])
    }else path.push([...pos(u,v),h,.449])
  }
  follow(path,'Wellesley '+side)
}
// Re-enter the same x,z from the cycleway. Neither the abutments nor
// the signal islands above may lift or obstruct a cyclist.
for(const u of [8.66,10,11.32]){
  const path=[]
  for(let i=-185;i<=178;i++){
    const v=i*.1,h=cycleFloor(u,v)+.132
    const [x,z]=pos(u,v)
    if(gullyBand(u,v)){
      const road=view.floor(...toVilla(x,z).slice(0,2),null)+home.alt
      const gap=road-h-.862
      clearance=Math.min(clearance,gap)
      assert(gap>3.04&&gap<4.21)
    }
    path.push([x,z,h,Math.abs(v)>11.44?.34:.031])
  }
  follow(path,'cycleway '+u)
}
// Follow the surveyed motorway centre lines through all five transfers,
// both lower roads and the diagonal across the yellow box.
for(const [id,first,last] of [[623918617,20,34],[623918631,21,35],[88776951,0,6],
  [635037677,0,10],[118776353,0,7],[384612543,0,10],[639167214,136,151],[156276568,65,86]]){
  const route=fw.routes.get(id)
  const path=[]
  for(let j=first;j<last;j++){
    const a=fw.station(route.first+j),b=fw.station(route.first+j+1)
    const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*10)
    for(let k=0;k<(j===last-1?n+1:n);k++){
      const t=k/n,x=mix(a.x,b.x,t),z=mix(a.z,b.z,t),y=mix(a.y,b.y,t)+.052
      path.push([x,z,y,.122])
      const [u,v]=gullyUV(x,z)
      // At the outer edge of the lower ramp the structure is
      // 1.33 m deep. Leave five full metres above the road.
      if(!route.gullyFrom&&gullyBand(u,v))assert(gullyLevel(u,v)-y-1.33>5)
    }
  }
  follow(path,'SH16 '+id)
  if([623918617,623918631,635037677,118776353,384612543].includes(id)){
    const j=route.gullyFrom===1?last:route.gullyFrom-1,p=fw.station(route.first+j)
    for(let k=0;k<=20;k++){
      const d=mix(-p.right,p.left,k/20)
      const [u,v]=gullyUV(p.x+p.nx*d,p.z+p.nz*d)
      const fit=Math.abs(gullyLevel(u,v)-(p.y+.052+p.bank*d))
      assert(fit<.042,[id,d,fit].join(' '))
      transfers++
    }
  }
}

// The arm of a 10.8 m SH16 mast used to poke through the southbound
// lanes. Check both ends of the height test and the actual mesh.
{
  const [x,z]=pos(115.26,-.25),deck=gullyLevel(115.26,-.25)
  assert(world.bridges.obstructs(x,z,deck-10,deck+.3,.47))
  assert(!world.bridges.obstructs(x,z,deck-4,deck-.4,.47))
  assert(!world.bridges.obstructs(x,z,deck+.3,deck+6,.47))
  const b=new District(world,1740,-120,60,0,1)
  motorwayMeshes(b)
  const p=b.batches.get('paint').p
  for(let j=0;j<p.length;j+=3){
    const [u,v]=gullyUV(p[j]+b.ox,p[j+2]+b.oz)
    if(u>90&&u<132&&gullyBand(u,v))assert(p[j+1]<gullyLevel(u,v)-.18,'motorway fixture in Wellesley Street')
  }
}
assert(gullyBarrier(...gullyYield)&&islandHeight(...gullyYield)>0)
for(const line of rails)for(const [u,v] of line)assert(gullyBarrier(u,v))
for(const strip of margins)for(const [u,l,r] of strip)assert.equal(islandHeight(u,(l+r)*.5),.128)
// Ramp splitters can overlap another median along the road axis.
// Verify the footprint and the walk height all the way to both tips.
for(const strip of islands)for(let j=1;j<strip.length;j++){
  const a=strip[j-1],b=strip[j]
  for(let i=0;i<=10;i++){
    const [u,l,r]=a.map((n,k)=>mix(n,b[k],i/10))
    for(const f of [.01,.5,.99]){
      const v=mix(l,r,f)
      assert(gullyBand(u,v),'floating kerb at '+[u,v])
      assert.equal(islandHeight(u,v),kerbRise(strip))
    }
  }
}
for(const [u,v] of gullyMasts){
  const [x,z]=pos(u,v),h=gullyLevel(u,v)+islandHeight(u,v)
  assert(gullyBand(u,v)&&gullyBarrier(u,v))
  assert(view.blocked(...toVilla(x,z).slice(0,2),h-home.alt))
}
for(const level of [0,1,2]){
  const b=new District(world,1740,-180,60,level,2)
  gullyMesh(b)
  assert.equal(b.labels.filter(([face])=>face.type==='give').length,1)
  assert(b.batches.get('stripe').i.length>1000)
  trafficLights(b)
  const gates=[...streetNodes(b,86)].filter(j=>j.gate&&gullyBand(...gullyUV(j.x,j.z)))
  assert.equal(gates.length,2)
  assert(gates.every(j=>j.offset===gullySignalPhase()))
  // Three lamps per head, no pedestrian signals on a motorway ramp.
  const heads=gullyMasts.reduce((sum,r)=>sum+1+Number(r[4]!==0),0)
  const lamps=b.batches.get('diode')
  assert.equal(lamps.p.length,heads*3*4*3)
  for(let i=1;i<lamps.c.length;i+=3)assert(lamps.c[i]>=0&&lamps.c[i]<=2)
  for(const batch of b.batches.values()){
    for(const array of [batch.p,batch.n,batch.u,batch.c])assert(array.every(Number.isFinite))
    triangles+=batch.i.length/3
  }
  const road=b.batches.get('bridgeRoad')
  assert.equal(road.lining.length*3,road.p.length*4)
  for(let i=0;i<road.lining.length;i+=4){
    const [x,w,n,k]=road.lining.slice(i,i+4)
    assert(Number.isFinite(x)&&w>=2.6&&w<=5.5&&n===5&&k>=0&&k<=1)
  }
  assert(road.i.length>3000)
  for(let i=1;i<road.n.length;i+=3)assert(road.n[i]>.91)
}
console.log('Wellesley Street, Grafton Gully Cycleway and SH16',{walked,transfers,triangles,maxStep,clearance})
