// node test/rail-model.mjs
// Geometry, grade, crossing and boarding tests without a browser or GPU.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {home,toRegion,toVilla} from '../src/auckland/archive.js'
import {Timetable} from '../src/auckland/train-schedule.js'
import {formation} from '../src/auckland/train-layout.js'
import {Animation,Finish} from '../src/auckland/train-body.js'
import {emu} from '../src/auckland/train-emu.js'
import {traveller} from '../src/auckland/train-people.js'
import {bogie,pantograph} from '../src/auckland/train-running.js'
import {teHuia} from '../src/auckland/train-huia.js'
import {Fleet} from '../src/auckland/train-fleet.js'
import {carPose,contactHeight,railPoint} from '../src/auckland/train-position.js'
import {doors,landing,platformFace} from '../src/auckland/train-platform.js'
import {TrainRide} from '../src/auckland/train-ride.js'
import {trainSound} from '../src/auckland/train-sound.js'
import {railOptics} from '../src/auckland/train-lamps.js'
import {RailLighting,railTransfer,applyTransfer} from '../src/auckland/train-light.js'
import {trainModels,railModel} from '../src/auckland/train-model.js'
import {gateState} from '../src/auckland/streetscape-gate-clock.js'

const source=readFileSync(new URL('../Auckland-data/rail.js',import.meta.url),'utf8')
const table=new Timetable(JSON.parse(gunzipSync(Buffer.from(source.split('"')[3],'base64'))))
const date=Date.UTC(2027,1,15),time=48468
const service=t=>table.set(date,t).find(q=>q.id===956)
const world={near(){return []}}
const near=(a,b,t=.00001)=>assert.ok(Math.abs(a-b)<t,a+' differs from '+b)
const hardware=new Set()
let triangles=0
const glassFinish=new Set([Finish.pane,Finish.screen,Finish.divider])
const actors=[traveller,i=>traveller(i,true)]
const models=[...actors,emu,i=>emu(i,true),bogie,i=>bogie(i,true),pantograph,
  ...['diesel','coach','cafe','driving'].map(type=>i=>teHuia(i,type))]
for(const generate of models){
  let prior=Infinity
  for(let j=0;j<(actors.includes(generate)?2:3);j++){
    const model=generate(j)
    assert.ok(model.opaque)
    if(j===2)assert.ok(!model.glass)
    let size=0
    for(const [layer,g] of Object.entries(model)){
      if(!g)continue
      const {position:p,normal:n,uv,surface}=g.attributes
      assert.ok(p.count<65536&&g.index.array instanceof Uint16Array)
      for(const i of g.index.array)assert.ok(i<p.count)
      for(let i=0;i<p.count;i++){
        assert.ok(Number.isFinite(Math.hypot(p.getX(i),p.getY(i),p.getZ(i))))
        near(Math.hypot(n.getX(i),n.getY(i),n.getZ(i)),1,.018)
        assert.ok(Number.isFinite(uv.getX(i)+uv.getY(i)))
        assert.equal(glassFinish.has(surface.getX(i)),layer==='glass')
        hardware.add(surface.getW(i))
      }
      size+=g.index.count/3
      g.dispose()
    }
    assert.ok(size<prior,'Every detail reduction lowers the triangle cost')
    prior=size
    triangles+=size
  }
}
assert.deepEqual(hardware,new Set(Object.values(Animation)))
const archive=readFileSync(new URL('../Auckland-data/rail-light.js',import.meta.url),'utf8')
const records=railTransfer(gunzipSync(Buffer.from(archive.split('"')[3],'base64')))
const lighting=new RailLighting(null,0)
assert.equal(records.size,trainModels.length)
for(const name of trainModels){
  const g=railModel(name,0).opaque
  if(name==='diesel'){
    const {position:p,surface:s}=g.attributes
    const sweep=new Set()
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      if(y<1)assert.ok(Math.abs(x)<(Math.abs(z)>=6.38?1.33:1.402),'Pilot inside platform cutaway')
      if(s.getW(i)!==Animation.dieselWiper)continue
      assert.ok(Math.abs(z)>8.64&&Math.abs(z)<8.9,'Wipers coincide with the cab windows')
      sweep.add(Math.sign(x)+2*Math.sign(z))
    }
    assert.equal(sweep.size,4)
  }
  if(name==='cab'||name==='trailer'){
    // Four inclined network diagrams per AM carriage. Every image faces
    // the aisle, with the western end to the left from either doorway.
    const {position:p,normal:n,uv}=g.attributes
    const maps=new Map()
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i)-2,v=uv.getY(i)
      if(u<0)continue
      const side=Math.sign(p.getX(i))
      const centre=p.getZ(i)-side*(u-.5)*1.524
      const key=side+' '+centre.toFixed(3)
      if(!maps.has(key))maps.set(key,new Set())
      maps.get(key).add(u+v*2)
      assert.ok(n.getX(i)*side<-.8&&n.getY(i)<0,'The map faces the reader')
      assert.ok(Math.abs(p.getX(i))<1.2&&Math.abs(p.getX(i))>1)
      near(p.getY(i),2.803+.292*(.965-.92*v))
    }
    assert.equal(maps.size,4)
    for(const corners of maps.values())assert.deepEqual(corners,new Set([0,1,2,3]))
  }
  lighting.register(name,0,g)
  assert.ok(applyTransfer(name,g,records),'Rebake local rail lighting for '+name)
  const light=g.attributes.railLight
  let shaded=0,open=0,lit=0
  for(let i=0;i<light.count;i++){
    if(Math.min(light.getX(i),light.getY(i))<.672)shaded++
    if(Math.max(light.getX(i),light.getY(i))>.79)open++
    if(Math.max(light.getZ(i),light.getW(i))>.037)lit++
  }
  assert.ok(shaded&&open,name+' has both sheltered and exposed vertices')
  if(['cab','trailer','coach','driving','cafe'].includes(name))
    assert.ok(lit>400,name+' has illuminated interior surfaces')
  g.dispose()
}
const state=service(time),trip=state.trip
const fleet=Object.create(Fleet.prototype)
Object.assign(fleet,{consists:[],radius:480})
const scan=t=>fleet.scan([service(t)],state.x,state.y,state.z)
assert.ok(scan(time))
assert.ok(!scan(time+1),'No mesh upload or shadow work during dwell')
assert.ok(scan(time+7),'Moving door leaves invalidate the mesh')
assert.ok(scan(time+14),'A departing consist invalidates it again')
assert.ok(fleet.scan([],state.x,state.y,state.z))
assert.ok(!fleet.scan([],state.x,state.y,state.z))

const matrix=new T.Matrix4(),back=new T.Matrix4(),front=new T.Matrix4()
let poses=0
for(const route of table.routes){
  const cars=formation(route)
  for(const s of [0,route.end*.51,route.end]){
    for(const car of cars){
      const service={route,s}
      const tunnel=carPose(world,service,car,matrix,back,front)
      assert.ok(tunnel===0||tunnel===.5||tunnel===1)
      for(const m of [matrix,back,front])near(m.determinant(),1)
      for(const [i,b] of [[-1,back],[1,front]]){
        const at=s+car.offset+i*car.bogies
        const a=railPoint(world,route,at-car.axle),z=railPoint(world,route,at+car.axle)
        for(const [j,k] of ['x','y','z'].entries())near(b.elements[12+j],(a[k]+z[k])*.5)
      }
      if(car.type==='cab')assert.ok(Math.abs(contactHeight(service,car,matrix))<.8)
      poses++
    }
  }
}
// A real E-W trip approaching the road crossings either side of New Lynn.
for(const [x,z] of [[-5388,5562],[-4611,4562]]){
  const map=table.crossing(x,z)
  for(const r of table.routes){
    const at=r.closest(x,z,12)
    if(at&&!(at.mask&3))near(map.get(r),at.s)
  }
  const s=map.get(trip.route),arrival=trip.when(s-trip.route.half)
  const gate={}
  for(const delta of [-29,-21,-14,-4,0,6,15,20,25]){
    service(arrival+delta)
    const movement=table.approach(x,z,36)
    assert.equal(movement.id,trip.id)
    near(movement.eta,-delta)
    near(movement.clear,trip.when(s+trip.route.half)-arrival-delta)
    gateState(gate,movement,.133)
    if(delta>=-14&&delta<=6)assert.equal(gate.down,1)
    if(delta===25)assert.equal(gate.down,0)
  }
}

const cars=formation(trip.route)
const trains={table,mode:'still',reduceMotion:true,fleet:{cars:new Map([[trip.route,cars]])},
  view:{weather:{timeRate:{value:0}}},visible:[service(time)],
  departures:(...args)=>table.departures(...args),passengerSample:()=>trains.visible[0]}
const ride=Object.assign(Object.create(TrainRide.prototype),{
  trains,region:{world},available:()=>true,refresh(){},show(){},checkAt:0
})
const platform=landing(table,service(time),Math.max(...doors(cars).map(d=>d.offset)))
const [x,z]=toVilla(platform.x,platform.z)
const pos={x,z,y:platform.y-home.alt+1.67}
let yaw=0
function frame(t,dz=0){
  const active=service(t)
  trains.visible=active?[active]:[]
  const camera=ride.update(pos,yaw,0,dz,.05,false,3.6)
  if(camera)yaw=camera.yaw
  return camera
}
frame(48476)
assert.equal(ride.action.kind,'wait','Still frame with doors closed offers a later train')
assert.ok(ride.action.title.includes('13:43'))
ride.reset()
frame(time)
assert.equal(ride.action.kind,'board')
assert.ok(ride.press())
const first=frame(time)
let previous=first
for(let i=0;i<480;i++){
  const camera=frame(time,-1)
  assert.ok(Math.hypot(camera.x-previous.x,camera.z-previous.z)<.26,'Continuous gangway')
  assert.ok(Math.abs(camera.y-previous.y)<.24,'Continuous steps')
  previous=camera
}
assert.ok(Math.hypot(previous.x-first.x,previous.z-first.z)>57)
frame(48535)
assert.equal(ride.action.kind,'next')
assert.ok(ride.press())
frame(48536)
assert.equal(ride.action.kind,'cancel')
assert.ok(ride.press())
frame(48537)
assert.equal(ride.action.kind,'next')
assert.ok(ride.press())
const out=frame(48703)
assert.equal(trains.aboard,null)
const [u,v]=toRegion(out.x,out.z)
const face=platformFace(u,out.y+home.alt-1.67,v)
assert.equal(face.name,'Avondale')
assert.equal(face.number,'1')

// Time controls can skip a whole call, service or date. Alight on
// the requested platform, with no teleport to a repeating service.
for(const [seconds,request,expected] of [[trip.end+10,true,'Avondale'],[time+86400,false,'Manukau'],
  [time-420,false,'New Lynn']]){
  ride.reset()
  frame(time)
  assert.ok(ride.press())
  frame(time)
  frame(48535)
  if(request)assert.ok(ride.press())
  const result=frame(seconds)
  assert.equal(trains.aboard,null)
  const [x,z]=toRegion(result.x,result.z)
  assert.equal(platformFace(x,result.y+home.alt-1.67,z).name,expected)
}

// Te Huia runs through the survey boundary south of Pukekohe.
// Northbound Auckland calls are drop-off only. Southbound, accept a
// rider at The Strand or Puhinui and end the ride at the survey limit.
for(const [id,index,permitted] of [[0,1,false],[0,2,false],[6,2,false],[6,1,true],[6,0,true]]){
  const trip=table.services[id],route=trip.route,cars=formation(route)
  const t0=trip.arrive[index]+13
  const active=t=>table.set(date,t).find(v=>v.id===trip.id)
  const start=landing(table,active(t0),doors(cars)[0].offset)
  const [x,z]=toVilla(start.x,start.z)
  const pos={x,z,y:start.y-home.alt+1.67}
  const frame=(t,dz=0)=>{
    trains.visible=[active(t)]
    return ride.update(pos,ride.rider?.angle||0,0,dz,.05,false,3.6)
  }
  ride.reset()
  trains.fleet.cars.set(route,cars)
  frame(t0)
  if(!permitted){
    assert.notEqual(ride.action?.kind,'board')
    ride.action={kind:'board',service:trains.visible[0]}
    assert.equal(ride.press(),false,'A stale request must still respect boarding restrictions')
    continue
  }
  assert.equal(ride.action.kind,'board')
  assert.ok(ride.press())
  const rider=trains.aboard
  assert.equal(rider.cars.length,4)
  assert.ok(rider.cars.every(car=>car.type!=='diesel'))
  frame(t0)
  for(let i=0;i<120;i++)frame(t0,1)
  near(rider.chain,rider.max)
  const first=frame(t0)
  let previous=first
  for(let i=0;i<449;i++){
    const p=frame(t0,-1)
    assert.ok(Math.hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z)<.26,'Regional gangway')
    previous=p
  }
  near(rider.chain,rider.min)
  assert.ok(Math.hypot(first.x-previous.x,first.z-previous.z)>72)
  frame(trip.times[index]+100)
  assert.equal(ride.action.kind,'next')
  assert.equal(ride.action.index,2)
  if(index){
    assert.ok(ride.press())
  }else{
    frame(trip.arrive[1]+12)
    assert.equal(ride.action.kind,'next','No alighting at pickup-only Puhinui')
    assert.equal(ride.action.index,2)
    assert.ok(trains.aboard)
  }
  const out=frame(trip.arrive[2]+9)
  assert.equal(trains.aboard,null)
  const [u,v]=toRegion(out.x,out.z)
  assert.equal(platformFace(u,out.y+home.alt-1.67,v).name,'Pukekohe')
}

// Lens pairs follow instance and regional transforms. Coupled cab
// lamps remain dark. The tail emits one pair of reds.
const rig=new T.Scene()
const lights=railOptics(rig,geometry=>new T.Mesh(geometry),{},2)
const lampBin={mesh:new T.InstancedMesh(new T.BufferGeometry(),null,3),
  duty:new T.InstancedBufferAttribute(new Float32Array([0,1,0,0,0,0,0,0,0,-1,0,0]),4)}
lampBin.mesh.matrixWorld.makeTranslation(8,11,5)
lampBin.mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(0,0,54))
lampBin.mesh.setMatrixAt(2,new T.Matrix4().makeRotationY(Math.PI).setPosition(0,0,-54))
const virtual={fleet:{bins:new Map([['cab0',lampBin]])}}
assert.equal(lights(virtual,new T.Camera()),3)
const {lamp}=rig.children[0].geometry.attributes
for(const [i,x,y,z,kind] of [[0,8,14.731,70.392,1],[1,8,12.643,70.682,2],[2,8,12.785,-60.668,3]]){
  near(lamp.getX(i),x)
  near(lamp.getY(i),y)
  near(lamp.getZ(i),z)
  near(lamp.getW(i),kind)
}
assert.equal(lights(virtual,{position:new T.Vector3(401,14,104)}),0)
assert.equal(rig.children[0].visible,false)

for(const [type,expected] of [
  ['diesel',[[.124,3.571,8.792,1],[.893,1.342,8.887,2]]],
  ['driving',[[1.017,2.931,7.72,3]]],['cafe',[[1.194,2.037,10.014,3]]]
]){
  lampBin.duty.setY(2,type==='diesel'?0:-1)
  virtual.fleet.bins=new Map([[type+'0',lampBin]])
  assert.equal(lights(virtual,new T.Camera()),expected.length)
  for(const [i,[half,y,z,kind]] of expected.entries()){
    near(rig.children[0].geometry.attributes.head.getW(i),half)
    near(lamp.getX(i),8)
    near(lamp.getY(i),11+y)
    near(lamp.getZ(i),5+(kind===3?-1:1)*(54+z))
    near(lamp.getW(i),kind)
  }
}

virtual.fleet.bins=new Map([['diesel0',lampBin]])
lampBin.duty.setY(2,0)
for(const head of [-2,-1,1,2]){
  lampBin.duty.setY(0,head)
  const both=Math.abs(head)>1
  assert.equal(lights(virtual,new T.Camera()),both?3:2)
  near(lamp.getZ(0),59+8.792*Math.sign(head))
  near(lamp.getZ(1),59+8.887*Math.sign(head))
  if(both)near(lamp.getZ(2),59-8.75*Math.sign(head))
}

// Exercise the sound mix as the same train closes its doors, accelerates
// and leaves earshot. Only nearby trains should allocate audio sources.
const params=[],osc=[]
const parameter=()=>{
  const p={value:0,setTargetAtTime(v,t,delay){
    assert.ok(Number.isFinite(v+t+delay)&&delay>0)
    this.value=v
  }}
  params.push(p)
  return p
}
const context={createOscillator(){const o={frequency:parameter(),start(){}};osc.push(o);return o}}
const voices=[]
const channel=()=>{const item={gain:parameter(),pan:parameter()};voices.push(item);return item}
const sample=trainSound(context,channel,()=>({...channel(),rate:parameter()}))
assert.equal(params.length,0)
trains.mode='on'
let elapsed=0
for(let t=48468;t<48506;t+=.11){
  const q=service(t)
  trains.visible=[q]
  sample(trains,q.x+3,q.y+2,q.z,0,elapsed+=.11)
  assert.ok(voices.every(v=>v.gain.value>=0&&Math.abs(v.pan.value)<=1))
}
assert.equal(osc.length,3)
assert.ok(osc[0].frequency.value>150)
sample(trains,0,500,0,0,elapsed+1)
assert.ok(voices.every(v=>v.gain.value===0))
console.log(models.length,'rail models,',triangles,'triangles across all detail levels,',poses,'bogie pairs')
console.log('Crossing timing, idle cost, passenger controls and audio passed')
