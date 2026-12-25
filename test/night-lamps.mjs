import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {kind,decodeLamps,lampSelection,shopLights} from '../src/auckland/night-lamps-data.js'
import {distantStreets,distanceSelection} from '../src/auckland/night-lamps-distance.js'
import {streetResponse} from '../src/auckland/night-lamps.js'
import {rainLight} from '../src/auckland/night-lamps-rain.js'
import {apronPosts,edgeLights,fieldGrades} from '../src/auckland/night-lamps-airport.js'
import {pathPosts,alfredPosts} from '../src/auckland/night-lamps-campus-paths.js'
import {princesPosts} from '../src/auckland/night-lamps-campus-sites.js'
import {campusLampPosts,bronzeLantern,glennLights,houseLantern} from '../src/auckland/night-lamps-campus.js'
import {campbellEntry} from '../src/auckland/architecture-campbell-entry.js'
import {campbellLocal} from '../src/auckland/architecture-campbell-plan.js'
import {foyerFixtures} from '../src/auckland/night-lamps-campbell.js'
import {princesParking} from '../src/auckland/streetscape-princes.js'
import {glennFrame} from '../src/auckland/university-glenn-plan.js'
import {housePoint,angle as houseAngle} from '../src/auckland/university-house-plan.js'
import {airportPoint} from '../src/auckland/airport-plan.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {lightpathLenses,underpassLights} from '../src/auckland/night-lamps-lightpath.js'
import {home,toVilla,toRegion} from '../src/auckland/archive.js'
import {graftonLamps,graftonUV,graftonLength} from '../src/auckland/architecture-grafton-plan.js'
import {lampWash} from '../src/wgsl/lamps.wgsl.js'
import {washSites} from '../src/auckland/night-lamps-wash.js'
import {ocLevels,bracketLights,ocPits} from '../src/auckland/night-lamps-oconnell.js'
import {oc,ocPoint,adminUplights,generalUplights} from '../src/auckland/architecture-public-oconnell-plan.js'
import {oConnell} from '../src/auckland/architecture-public-oconnell.js'
import {pakurangaLights,pakurangaAxes} from '../src/auckland/terrain-pakuranga.js'
import {pakurangaPiers} from '../src/auckland/terrain-pakuranga-piers.js'
import {tauraLocal,tauraPaths} from '../src/auckland/terrain-taurarua.js'
import {freyPoint} from '../src/auckland/architecture-public-frey-plan.js'
import {melvilleCentre} from '../src/auckland/architecture-public-melville.js'
import {freyLedges,freySlot,grassLamps} from '../src/auckland/night-lamps-frey.js'
import {hallRows} from '../src/auckland/night-lamps-frey-wash.js'
import {capitol,festoonSpan} from '../src/auckland/architecture-public-capitol-plan.js'
import {lampShadows} from '../src/auckland/night-lamps-shadows.js'
import {movingOptics,vehicleShape} from '../src/auckland/night-lamps-vehicles.js'
import {ferries,ferryLights,navigationLamps,cabinLight,ferryPoint} from '../src/auckland/quay-ferries.js'
import {seaway,seawayLighting} from '../src/auckland/ferry-seaway.js'
import {ferryOptics} from '../src/auckland/night-lamps-ferries.js'
import {ships} from '../src/auckland/freighters.js'
import {stationStrip,shelterLights,shelterLens} from '../src/auckland/night-lamps-strips.js'
import {stationLights} from '../src/auckland/station-lights.js'
import {roomCoordinates} from '../src/auckland/architecture-rooms.js'
import {roomApertures,windowOptics} from '../src/auckland/night-lamps-rooms.js'
import {District} from '../src/auckland/batch.js'
import {motorwayMeshes} from '../src/auckland/viaduct.js'
import {survey,junctions} from '../src/auckland/streetscape-survey.js'
import {signposts} from '../src/auckland/streetscape-signs.js'
import {utilities} from '../src/auckland/streetscape-power.js'
import {hash} from '../src/auckland/world.js'

const census=gunzipSync(readFileSync(new URL('../public/assets/light/night-lamps.bin',import.meta.url)))
const table=decodeLamps(census)
const {world,area}=district()
const bridges=world.bridges

// A malformed or incomplete batch must never be decoded into coordinates.
assert.throws(()=>decodeLamps(census.subarray(0,9)),/Invalid/)
assert.throws(()=>decodeLamps(census.subarray(0,-1)),/Invalid/)
assert.equal(table.pages.reduce((n,p)=>n+p.length,0),table.count)
assert.ok(table.count>100000&&table.pages.length>800)

// Check all motorway outreach lenses with the live upper decks and spans.
// The 11.7 m heads belong to the motorway meshes, the 11.5 m ones to
// streetscape columns. Exclude the underlying road from the height query.
let motorway=0,tunnel=0
for(const {ox,oz,start,length} of table.pages){
  const {v}=table
  for(let i=start;i<start+length*9;i+=9){
    const type=v.getUint8(i+8)
    if(type!==kind.tunnel&&(type!==kind.motorway||v.getUint8(i+7)!==117))continue
    const x=ox-55+v.getUint16(i,true)*.02,z=oz-55+v.getUint16(i+2,true)*.02
    const y=v.getInt16(i+4,true)/32
    if(type===kind.tunnel){
      const bore=world.motorways.at(x,z,y-7,y-5.35,.1)
      assert.ok(bore?.inside)
      const offset=bore.route.id===100761682?1.81:0
      assert.ok(Math.abs(Math.abs(bore.off)-offset)<.018)
      assert.ok(Math.abs(y-bore.height-5.4)<.022)
      tunnel++
      continue
    }
    const low=y-10.7
    assert(!bridges.obstructs(x,z,low,y+1.79,.4),'Lamp through local bridge at '+[x,z,y])
    assert(!world.motorways.obscures(x,z,low,10.68,.4,null,0),'Lamp through motorway at '+[x,z,y])
    motorway++
  }
}
assert.ok(motorway>5000)
assert.ok(tunnel>2000)

// A post may clear the edge of an upper deck while its arm reaches
// into the deck. Check both the stored lights above and the live mesh.
for(const [x,z,y,id] of [[628.48,380.9,55.59,372291684],[4235.46,11863.02,19.53,119980171],
  [-4339.56,1682.86,18.87,340075349]]){
  area(x,z,140)
  const upper=world.motorways.at(x,z,y-10.7,y+1,.4)
  assert.equal(upper?.route.id,id)
  assert(world.motorways.obscures(x,z,y-10.7,10.68,.4,null,0))
  let count=0
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const b=new District(world,60*(Math.floor(x/60)+i),60*(Math.floor(z/60)+j),60,0,1)
    b.line=(a,h,c,d,k,f,width,depth,tint)=>{
      if(tint!==0xd0cdc0)return
      count++
      const distance=Math.hypot(x-.5*(a+d),z-.5*(c+f),y-.5*(h+k-width))
      assert(distance>1,'Live motorway lamp still intersects deck '+id)
    }
    motorwayMeshes(b)
  }
  assert(count,'Missing nearby lamps for deck test '+id)
}

const poses=[[610,0],[-458,-3346],[1540,-1480],[-10400,-1130],[-254,3012],[10550,12165]]
function select([east,south],memory={},near=2150,far=4050){
  const [x,z]=toVilla(east,south)
  return lampSelection(table,null,{x,z},near,far,bridges,memory)
}
// The eastern Walmsley service entrance has no light standard. Keep
// the other road lights and check the old inferred lens is absent.
{
  const {entries}=select([4224.92,10734.88],{},105,105)
  const positions=[]
  for(let i=0;i<entries.length;i+=8)if(entries[i+6]===kind.arterial)
    positions.push(toRegion(entries[i],entries[i+2]))
  const near=(x,z,r)=>positions.some(([a,b])=>Math.hypot(x-a,z-b)<r)
  assert(!near(4224.92,10734.88,1))
  assert(near(4169.5,10750.9,.1)&&near(4201.14,10756.48,.1))
}
// The 22 surveyed bronze lanterns supersede the generic street posts.
// Keep the two ordinary poles beyond the span out of the deck check.
{
  const {entries}=select([1345,317],{},211,211)
  const anchors=new Set(graftonLamps)
  assert.equal(anchors.size,22)
  for(let i=0;i<entries.length;i+=8){
    const [x,z]=toRegion(entries[i],entries[i+2])
    const y=entries[i+1]+home.alt
    const [u,v]=graftonUV(x,z)
    if(y<67||u<0||u>graftonLength||Math.abs(v)>6.2)continue
    assert.equal(entries[i+6],kind.lantern,'Overlapping Grafton Bridge light at '+[x,y,z])
    const match=graftonLamps.find(([a,b,c])=>Math.hypot(a-x,b-z,c-y)<.015)
    assert.ok(anchors.delete(match),'Unexpected Grafton Bridge light at '+[x,y,z])
  }
  assert.equal(anchors.size,0)
}
const full=select(poses[0],{},120000,120000)
const seen=new Set()
const counts={}
for(let i=0;i<full.entries.length;i+=8){
  const [x,y,z,h,u,v,type,salt]=full.entries.subarray(i,i+8)
  const point=[x,y,z].join(',')
  assert.ok(Number.isFinite(x+y+z+h+salt)&&h>0&&h<45)
  assert.ok(Math.abs(Math.hypot(u,v)-1)<1e-6)
  assert.ok(!seen.has(point),'Coincident head at '+point)
  seen.add(point)
  counts[type]=(counts[type]||0)+1
  if(type===kind.aviation||type===kind.marine)assert.ok(i>=full.pools*8)
}
assert.ok(counts[kind.local]>75000&&counts[kind.tunnel]>2000)
assert.equal(pakurangaLights.length,36)
assert.equal(counts[kind.bridge],117+pakurangaLights.length)
for(const [x,z,y] of pakurangaLights){
  const [u,v]=toVilla(x,z)
  assert.ok(seen.has([u,y-home.alt,v].map(Math.fround).join(',')))
}
assert.equal(counts[kind.reflectedStrip],stationLights.filter(row=>row[6]).length)
// Both the dark spans and the short approach ramps must remain free of
// stale street lights from before the road was lifted onto the flyover.
{
  for(const {ox,oz,start,length} of table.pages){
    if(oz!==6000||ox!==9600&&ox!==10800)continue
    for(let k=start;k<start+length*9;k+=9){
      const x=ox-55+table.v.getUint16(k,true)/50,z=oz-55+table.v.getUint16(k+2,true)/50
      const p=pakurangaAxes(x,z)
      if(!p||p.u< -41||p.u>708||Math.abs(p.v)>p.half+.08)continue
      const y=table.v.getInt16(k+4,true)/32
      assert.ok(y<p.y-1.68,'Obsolete Rā Hihi lens at '+[x,z,y])
    }
  }
  area(10800,6550,520)
  const strips=[]
  for(let x=10740;x<=10860;x+=60)for(let z=6480;z<=6600;z+=60){
    const district=new District(world,x,z,60,0,1)
    pakurangaPiers(district)
    strips.push(...district.canopyLights||[])
  }
  assert.equal(strips.length,18)
  for(const [x,z,y,h] of strips){
    const p=pakurangaAxes(x,z)
    assert.ok(h>5.5&&h<9&&p.y-y>1.665&&p.y-y<2.82)
  }
}
assert.equal(counts[kind.aviation],5)
assert.equal(counts[kind.marine],2)
assert.equal(counts[kind.ribbon],300)
assert.equal(counts[kind.boarding],ferryLights.length)
assert.equal(counts[kind.strip],stationLights.filter(s=>s[5]).length)
assert.ok(counts[kind.saloon]>30)
assert.equal(counts[kind.apron],apronPosts.length)
assert.equal(counts[kind.whiteEdge]+counts[kind.blueEdge],fieldGrades.length)

// All lamps share a global twilight fade. Street lamps use a separate
// bounded correction before the fade. A heavier cloud deck can only
// advance the transition, with no change at either endpoint.
{
  const clear=new T.Vector2(),rain=new T.Vector2()
  let previous=0
  for(let n=0;n<=1000;n++){
    const light=n/1000,power=T.MathUtils.smoothstep(light,.264,.851)
    streetResponse(clear,light,power,0,0)
    streetResponse(rain,light,power,1,1)
    if(power===0||power===1){
      assert.equal(clear.lengthSq()+rain.lengthSq(),0)
      continue
    }
    assert.ok(rain.x>clear.x&&clear.x===light&&rain.y===clear.y)
    const total=power*clear.y
    assert.ok(clear.y<5&&total>=previous-1e-12&&total<=1.000001)
    assert.ok(total-previous<.009)
    previous=total
  }
  assert.ok(previous>.999999)
}

// Direct and sheltered lamps illuminate moving rain in survey coordinates.
// Recentring at walking, driving or flight speed must leave shared samples
// exactly unchanged. A clear day allocates no grid.
{
  const uniforms={streetDusk:{value:new T.Vector2()}}
  const weather={rainLevel:{value:0},localHours:{value:21.75}}
  const p=new T.Vector3(-2912,-20,18644)
  const drops=rainLight({uniforms,weather,camera:{position:p}})
  const head=type=>new Float32Array([-2912,-12,18644,8,0,1,type,.67])
  drops.select({entries:head(kind.local),pools:1})
  drops.update()
  assert.equal(uniforms.dropLight.value,null)
  weather.rainLevel.value=.65
  drops.update()
  const field=uniforms.dropLight.value
  assert.ok(field?.isData3DTexture&&field.image.data.byteLength<65536)
  function sample(a,b,c){
    const {width:n,height:m,data}=field.image
    const {x,y,z}=uniforms.dropCentre.value
    const i=(a-x+n-1)/2,j=(b-y+m-1)/2,k=(c-z+n-1)/2
    const index=4*(i+n*(j+m*k))
    return [...data.subarray(index,index+3)]
  }
  const under=sample(-2912,-18,18644)
  assert.ok(under[0]>under[1]&&under[1]>under[2]&&under[2]>0)
  assert.ok(sample(-2912,-14,18644)[0]>under[0])
  assert.ok(sample(-2904,-18,18644)[0]<under[0])
  assert.equal(sample(-2912,-8,18644)[0],0)
  weather.localHours.value=2.4
  drops.update()
  assert.ok(sample(-2912,-18,18644)[0]<under[0])
  weather.localHours.value=21.75
  drops.update()
  const stamp=field.version
  for(const speed of [0,1.79,4.84,10,16,25,50,100,145]){
    for(let i=0;i<24;i++){
      const u=i/60*speed
      p.set(-2912+16*Math.sin(u*.071),-20+2*Math.cos(u*.096),18644-17*Math.sin(u*.092))
      drops.update()
      if(speed===0)assert.equal(field.version,stamp)
      assert.deepEqual(sample(-2912,-18,18644),under)
    }
  }
  assert.ok(field.version>stamp)
  uniforms.streetDusk.value.set(.208,3)
  drops.update()
  assert.ok(!field.image.data.some(Boolean))
  uniforms.streetDusk.value.set(0,0)
  drops.select({entries:head(kind.tunnel),pools:1})
  drops.update()
  assert.ok(!field.image.data.some(Boolean))
  drops.canopies(head(kind.canopy))
  drops.update()
  assert.ok(sample(-2912,-18,18644)[0]>0)
  drops.dispose()
  assert.equal(uniforms.dropLight.value,null)
}

// Check all packed distant positions against their full-precision
// near equivalents, then check the low-power sheet culler.
function checkDistant(){
  const cells=[],distant=distantStreets(table,cells)
  assert.equal(distant.length,4*(table.count-tunnel))
  const near=new Map()
  for(let i=0;i<full.entries.length;i+=8)if(full.entries[i+6]<=kind.motorway){
    const a=full.entries
    near.set([a[i],a[i+1],a[i+2]].join(','),i)
  }
  // The wall arms belong to the detailed buildings, outside the
  // citywide binary of freestanding posts. They use the same LED optic.
  for(const [x,z,y,h,yaw] of bracketLights){
    const [u,v]=toVilla(x,z)
    const key=[u,y-home.alt,v].map(Math.fround).join(',')
    const i=near.get(key),a=full.entries
    assert.ok(near.delete(key),'No projected light for O’Connell arm '+key)
    assert.equal(a[i+6],kind.local)
    assert.ok(Math.abs(a[i+3]-h)<1e-5)
    assert.ok(Math.abs(a[i+4]-Math.sin(yaw-home.angle))<1e-5)
  }
  assert.equal(near.size,distant.length/4)
  for(let j=0;j<distant.length;j+=4){
    const i=near.get([distant[j],distant[j+1],distant[j+2]].join(','))
    const code=distant[j+3],a=(code&255)*Math.PI/128-home.angle
    assert.equal((code>>16)&3,full.entries[i+6])
    assert.ok(Math.abs(((code>>8)&255)*.1-full.entries[i+3])<.001)
    assert.ok(Math.abs(Math.sin(a)-full.entries[i+4])<.00001)
    assert.ok(Math.abs(Math.cos(a)-full.entries[i+5])<.00001)
    assert.equal(code>>18,Math.round(63*full.entries[i+7]))
  }
  const subset=new T.InstancedBufferAttribute(new Float32Array(distant.length),4)
  const choose=distanceSelection(cells,subset)
  const camera=new T.PerspectiveCamera(57,460/825,.072,19700)
  const [x,z]=toVilla(-458,-3346)
  const frustum=new T.Frustum(),matrix=new T.Matrix4(),p=new T.Vector3()
  for(const aspect of [460/825,1.96]){
    camera.aspect=aspect
    camera.updateProjectionMatrix()
    camera.position.set(x,916,z)
    camera.rotation.set(-.331,-2.61,.03,'YXZ')
    camera.updateMatrixWorld()
    const n=choose(camera)
    assert.ok(n>1000&&n<distant.length/4)
    const version=subset.version
    // Walk to the edge of the cached volume and turn in place. No
    // in-view centre may leave the set before it is rebuilt.
    camera.position.x+=134
    camera.rotation.y+=.096
    camera.updateMatrixWorld()
    assert.equal(choose(camera),n)
    assert.equal(subset.version,version)
    const visible=new Set()
    for(let i=0;i<4*n;i+=4)visible.add([subset.array[i],subset.array[i+1],subset.array[i+2]].join(','))
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(let i=0;i<distant.length;i+=4){
      p.fromArray(distant,i)
      if(frustum.containsPoint(p)&&p.distanceToSquared(camera.position)<camera.far**2)
        assert.ok(visible.has(p.toArray().join(',')))
    }
  }
}
checkDistant()

function checkApron(){
  area(2821,16945,2300)
  const grade=(x,z,level=0)=>{
    const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,level,1)
    return groundAt(b,x,z)
  }
  for(const [i,{x,z}] of edgeLights().entries()){
    assert.ok(Math.abs(grade(x,z)-fieldGrades[i]*.01)<=.0051)
    assert.ok(Math.abs(grade(x,z,1)-fieldGrades[i]*.01)<.05)
  }
  for(const [u,v,y] of apronPosts)assert.ok(Math.abs(grade(...airportPoint(u,v))-y)<.006)
}
checkApron()

function checkFerries(){
  const cache={}
  const berths=sailing=>{
    const {entries}=lampSelection(null,null,{x:0,z:0},9000,9000,bridges,cache,sailing)
    let n=0
    for(let i=6;i<entries.length;i+=8)if(entries[i]===kind.boarding)n++
    return n
  }
  assert.equal(berths(false),12)
  // The four scheduled services vacate their original berths. Only
  // the two stationary Queens Wharf boats keep a fixed pair of gates.
  assert.equal(berths(true),4)
  assert.equal(berths(false),12)
  const render=ferryOptics(1,4050)
  const [x,z]=toVilla(1600,-1560)
  const eye={x,y:3-home.alt,z}
  const f={...ferries[3],dynamic:true}
  const service={model:f,berthed:false}
  function aligned(buffer,i,[east,south,height]){
    const [u,v]=toVilla(east,south)
    assert.ok(Math.hypot(buffer[i]-u,buffer[i+1]+home.alt-height,buffer[i+2]-v)<.00025)
  }
  for(const r of [-3.04,-1.569,.043,1.9]){
    Object.assign(f,{x:f.x+14,z:f.z+8,c:Math.cos(r),s:Math.sin(r),r})
    const {cabin,running}=render([service],eye)
    assert.equal(running.size,32)
    assert.ok(cabin.size>32)
    for(const [i,p] of navigationLamps(f).entries()){
      aligned(running.data,i*8,p)
      const index={red:kind.portSide,green:kind.starboard,mast:kind.masthead,stern:kind.stern}
      assert.equal(running.data[i*8+6],index[p[3]])
      assert.ok(Math.abs(running.data[i*8+4]-Math.sin(r+home.angle))<1e-6)
      assert.ok(Math.abs(running.data[i*8+5]+Math.cos(r+home.angle))<1e-6)
    }
    let i=0
    for(const side of [-1,1])for(const j of [-1,1]){
      aligned(cabin.data,i*8,cabinLight({...f,side},j))
      assert.equal(cabin.data[i*8+6],kind.boarding)
      i++
    }
    for(;i<cabin.size/8;i++)assert.equal(cabin.data[i*8+6],kind.saloon)
  }
  assert.equal(render([{...service,berthed:true}],eye).running.size,0)
  assert.equal(render([service],{...eye,x:x+1200}).cabin.size,0)
  assert.equal(render([service],{...eye,x:x+5000}).running.size,0)
  for(const r of [-1.18,.62]){
    const model={...seaway,x:1590,z:-1557,c:Math.cos(r),s:Math.sin(r),r,dynamic:true}
    const {cabin,running}=render([{model,path:{f:seaway}}],eye)
    const rows=seawayLighting(model)
    assert.equal(cabin.size,rows.length*8)
    for(const [i,{u,d,y,kind:type}] of rows.entries()){
      aligned(cabin.data,i*8,[...ferryPoint(model,u,d),y])
      assert.equal(cabin.data[i*8+6],kind[type])
    }
    for(const [i,p] of navigationLamps(model).entries())aligned(running.data,i*8,p)
  }
  const many=Array.from({length:146},()=>service)
  assert.equal(render(many,eye).running.size,many.length*32)
  assert.equal(render([],eye).cabin.size,0)
  assert.equal(render(null,eye).running.size,0)
}
checkFerries()

// A raised and an extended crane at Fergusson Wharf, a mast and the
// berthed freighters. Service lenses and obstruction markers emit no
// additional downlight beyond the working floods at the same portals.
const harbour=lampSelection(null,[{ships,lights:[[3296,-1716,322,31]],
  cranes:[[31090,-17810,-1444,2,'A'],[31520,-17760,-1444,2,'B']]}],
  {x:0,z:0},120000,120000,bridges)
const quay={}
for(let i=0;i<harbour.entries.length;i+=8){
  const type=harbour.entries[i+6]
  if(type===kind.service||type===kind.warning||type===kind.flood)assert.ok(i>=harbour.pools*8)
  if(type===kind.crane||type===kind.ship||type===kind.boarding)assert.ok(i<harbour.pools*8)
  quay[type]=(quay[type]||0)+1
}
assert.equal(quay[kind.crane],14)
assert.equal(quay[kind.warning],5)
assert.equal(quay[kind.mast],1)
assert.equal(quay[kind.flood],8)
assert.equal(quay[kind.ship],10*ships.length)

// Tile reuse and jumps in either direction must agree with cold selection.
// Changes of ring must never pop an emitter inside its fully bright area.
const cache={}
for(const pose of [...poses,...poses.slice().reverse()]){
  const reused=select(pose,cache)
  assert.ok(reused.pools>0&&reused.cores>=reused.pools)
  assert.ok(reused.beams>=0&&reused.beams<=reused.pools)
  assert.deepEqual(reused,select(pose))
  const [u,v]=toVilla(...pose)
  const visible=new Set()
  for(let i=0;i<reused.entries.length;i+=8){
    const [x,y,z,h,nx,nz,type]=reused.entries.subarray(i,i+7)
    const beam=[kind.local,kind.arterial,kind.path,kind.motorway,kind.bridge,kind.mast,kind.station].includes(type)
    assert.equal(i<reused.beams*8,beam&&(x-u)**2+(z-v)**2<354**2)
    visible.add([x,y,z].join(','))
  }
  for(let i=0;i<full.entries.length;i+=8){
    const x=full.entries[i],z=full.entries[i+2],type=full.entries[i+6]
    const limit=type===kind.ribbon?717:type===kind.tunnel?2150:type===kind.aviation?14600:4050
    if((x-u)**2+(z-v)**2<limit*limit){
      assert.ok(visible.has([x,full.entries[i+1],z].join(',')),'Missing local light at '+[x,z])
    }
  }
}

// Te Ara I Whiti’s full 300 posts are continuous across the OSM way
// boundaries. Each must reference the pedestrian deck at the same level.
const line=[...lightpathLenses(bridges)].sort((a,b)=>a[5]-b[5])
assert.equal(line.length,300)
for(const [i,[x,z,y,h,yaw]] of line.entries()){
  const deck=bridges.at(x+Math.sin(yaw)*2.9,z+Math.cos(yaw)*2.9,y-10,y-h)
  assert.equal(deck?.route?.id,341356646)
  assert.ok(Math.abs(deck.height-(y-h-.052))<.15)
  if(!i)continue
  const prev=line[i-1]
  const gap=Math.hypot(x-prev[0],z-prev[1],y-prev[2])
  assert.ok(gap>1.78&&gap<2.07)
}
assert.equal([...underpassLights(bridges)].length,25)

const canopy=shopLights([[[home.x,home.z,home.alt,2.67,home.angle,.87]]])
assert.deepEqual(canopy,new Float32Array([0,0,0,2.67,0,1,kind.canopy,.87]))
const entries=shopLights([[[home.x,home.z,home.alt,2.55,home.angle,.243,1],
  [home.x,home.z,home.alt,1.93,home.angle,.116,2]]])
assert.equal(entries[6],kind.porch)
assert.equal(entries[14],kind.sconce)
const worker={box(){},m:new T.Matrix4().makeRotationY(home.angle),
  worldPoint(x,y,z){return {x:home.x+x,y:home.alt+y,z:home.z+z}}}
stationStrip(worker,0,3.215,0,.109,.04,3.74,0xffffff,home.alt)
const fixture=shopLights([worker.canopyLights])
assert.equal(fixture[6],kind.strip)
assert.ok(Math.abs(fixture[7]-3.74)<.0001&&Math.abs(fixture[4]-1)<.0001)
assert.ok(Math.abs(fixture[1]-3.186)<.0001&&fixture[1]===fixture[3])
stationStrip(worker,0,5.4,0,4.81,.037,.192,0xffffff,home.alt,true)
assert.equal(shopLights([worker.canopyLights])[14],kind.covered)
// Single and double-depth modular shelters use the same physical lenses
// when the worker transitions between street and pedestrian detail.
for(const depth of [.977,1.666])for(const level of [0,1]){
  const b=new District(world,-360,3360,60,level,1)
  const lenses=[]
  const yaw=2.84414
  b.box=(x,y,z,w,h,d,colour,id)=>{
    if(id==='paint'&&w===shelterLens.w)lenses.push(b.worldPoint(x,y-h*.5,z))
  }
  b.at(-359.81516,49.36597,3364.55284,yaw,()=>shelterLights(b,2.477,depth))
  const a=shopLights([b.canopyLights])
  assert.equal(a.length,8)
  assert.equal(a[6],kind.shelter)
  assert.equal(lenses.length,2)
  for(const [i,p] of lenses.entries()){
    const [x,z]=toVilla(p.x,p.z)
    const offset=shelterLens.x*(2*i-1)
    assert.ok(Math.hypot(x-a[0]-offset*a[5],p.y-home.alt-a[1],z-a[2]+offset*a[4])<.00025)
  }
}
const wash=washSites()
// Check the actual projection code after inserting the surveyed origins.
const {fragment:washFragment}=lampWash()
assert.doesNotMatch(washFragment,/--\d|\+\+\d|NaN|undefined/)
assert.ok(wash.length>=9*15&&wash.length%9===0&&wash.every(Number.isFinite))
// Match the boundary between the two Capitol survey polygons, the
// projecting marquee and the entrance recessed behind the front wall.
{
  const row=wash.findIndex((v,i)=>i%9===6&&v===15)-6
  assert.ok(row>=0)
  const [a,b,d,h,nx,nz,,width,depth]=wash.subarray(row,row+9)
  const {x,z,c,s,centre,front,door,left,right}=capitol
  for(const u of [left,centre,right])for(const v of [door,front,2.39]){
    const [east,south]=toVilla(x+c*u-s*v,z+s*u+c*v)
    const side=(east-a)*nz-(south-d)*nx
    const offset=(east-a)*nx+(south-d)*nz
    assert.ok(Math.abs(side-u+centre)<.0004&&Math.abs(offset-v+front)<.0004)
    assert.ok(Math.abs(side)<width/2&&Math.abs(offset)<depth/2)
  }
  assert.ok(b+home.alt<50.15&&b+home.alt+h>63.989)
  const road=wash.findIndex((v,i)=>i%9===6&&v===16)-6
  assert.ok(road>=0)
  const {start,step,count,span}=festoonSpan
  const u=start+.5*step*(count-1),v=festoonSpan.v+.5*span
  const [e,r]=toVilla(x+c*u-s*v,z+s*u+c*v)
  assert.ok(Math.hypot(e-wash[road],r-wash[road+2])<.0004)
  assert.ok(wash[road+7]>step*(count-1)&&wash[road+8]>span)
}

// The 14 O’Connell recessed washers share two small light volumes.
// Each centre is set out on a different pavement grade. Check against
// the built diffuser, including the sign of the front-facing axis.
{
  area(1560,-1047,220)
  for(const [i,id] of [oc.hotel,oc.general].entries()){
    const row=wash.findIndex((v,k)=>k%9===6&&v===21+i)-6
    assert.ok(row>=0)
    const [x,y,z,h,nx,nz,,w,d]=wash.subarray(row,row+9)
    const b=new District(world,1500,-1080,60,0,1)
    const lenses=[]
    const pipe=b.pipe.bind(b)
    b.pipe=(a,c,r,tint,name,...rest)=>{
      if(r===.101&&name==='archBeacon')lenses.push(b.worldPoint(a[0],.5*(a[1]+c[1]),a[2]))
      pipe(a,c,r,tint,name,...rest)
    }
    assert.ok(oConnell(b,id))
    const targets=i?generalUplights:adminUplights
    assert.equal(lenses.length,targets.length)
    for(const [j,lens] of lenses.entries()){
      const [u,v]=toVilla(lens.x,lens.z)
      const side=(u-x)*nz-(v-z)*nx
      const face=(u-x)*nx+(v-z)*nz
      assert.ok(Math.abs(side-targets[j])<.0004&&Math.abs(face+1.95-.427)<.0004)
      assert.ok(Math.abs(ocLevels[i][j]-lens.y)<.001)
      assert.ok(Math.abs(side)<w*.5&&Math.abs(face)<d*.5&&y+home.alt<lens.y&&y+home.alt+h>18.88)
    }
  }
}

{
  area(1560,-1047,220)
  const b=new District(world,1500,-1080,60,0,1)
  const fixtures=bracketLights.map(([x,z,y,h])=>{
    assert.ok(Math.abs(b.ground(x,z)+.132+h-y)<.012)
    return [x,y,z]
  })
  assert.equal(fixtures.length,4)
  for(const [,u,v,y] of ocPits){
    const [x,z]=ocPoint(u,v),[a,c]=toVilla(x,z)
    assert.ok(Math.abs(b.ground(x,z)+.146-y)<.003)
    assert.ok(wash.some((k,i)=>i%9===6&&k===23&&
      Math.hypot(a-wash[i-6],y-home.alt-.172-wash[i-5],c-wash[i-4])<.0005))
    fixtures.push([x,y,z])
  }
  const pipe=b.pipe.bind(b)
  b.pipe=(a,c,r,tint,name,...rest)=>{
    if((r===.181&&name==='archLantern'||r===.102&&name==='archBeacon')){
      const p=b.worldPoint(a[0],.5*(a[1]+c[1]),a[2])
      const index=fixtures.findIndex(([x,y,z])=>Math.hypot(p.x-x,p.y-y,p.z-z)<.001)
      assert.ok(index>=0,'Unexpected O’Connell fixture')
      fixtures.splice(index,1)
    }
    pipe(a,c,r,tint,name,...rest)
  }
  for(const id of [oc.insurance,oc.traders,oc.hotel])assert.ok(oConnell(b,id))
  assert.equal(fixtures.length,0)
}

// Compare each deferred lamp with the worker's actual diffuser centre.
// The four rill rows and the planter include a small casting offset.
{
  area(1531,-956,135)
  for(const level of [0,1,2]){
    const b=new District(world,1500,-960,60,level,1)
    const bulbs=[],lines=[]
    const pipe=b.pipe.bind(b),box=b.box.bind(b)
    b.pipe=(a,d,r,c,id,...etc)=>{
      if(id==='archLantern')bulbs.push(b.worldPoint(...a))
      return pipe(a,d,r,c,id,...etc)
    }
    b.box=(x,y,z,w,h,d,c,id,...etc)=>{
      if(id==='archLantern')lines.push(b.worldPoint(x,y,z))
      return box(x,y,z,w,h,d,c,id,...etc)
    }
    melvilleCentre(b)
    function lens(lights,x,y,z){
      const k=lights.findIndex(p=>Math.hypot(x-p.x,y-p.y,z-p.z)<.005)
      assert.ok(k>=0,'Missing Freyberg light at '+[x,y,z])
      lights.splice(k,1)
    }
    assert.equal(b.canopyLights.length,12)
    for(const [x,z,y,h,angle,power,k] of b.canopyLights){
      assert.ok(k===9&&Number.isFinite(angle)&&h>4.8&&power>0)
      lens(bulbs,x,y,z)
    }
    if(level<2){
      for(const [u,v,y] of grassLamps){
        const [x,z]=freyPoint(u,v)
        lens(bulbs,x,y-.009,z)
      }
      for(const group of hallRows)for(const u of group.u)for(const v of group.v){
        const [x,z]=freyPoint(u,v)
        lens(bulbs,x,group.y,z)
      }
      for(const [[a,d],[c,e],y] of [...freyLedges,freySlot]){
        const [x,z]=freyPoint(.5*(a+c),.5*(d+e))
        lens(lines,x,y,z)
        const [east,south]=toVilla(x,z)
        const matched=wash.findIndex((v,i)=>i%9===6&&(v===17||v===18)
          &&Math.hypot(wash[i-6]-east,wash[i-5]+home.alt+.423-y,wash[i-4]-south)<.0005)
        assert.ok(matched>0)
      }
    }
    assert.equal(bulbs.length+lines.length,0)
  }
}

function checkCampus(){
  area(1740,-586,650)
  const heads=princesPosts.flatMap(p=>p.heads)
  assert.equal(heads.length,10)
  for(const level of [0,1]){
    const sections=new Map(),lenses=[]
    const section=(x,z)=>{
      const a=60*Math.floor(x/60),d=60*Math.floor(z/60)
      const key=a+','+d
      if(!sections.has(key))sections.set(key,new District(world,a,d,60,level,1))
      return sections.get(key)
    }
    for(const {x,y,z} of princesPosts){
      const b=section(x,z)
      assert.ok(!princesParking(x,z,.612))
      assert.ok(Math.abs(groundAt(b,x,z)+.132-y)<.052,'Lamp column ground mismatch')
    }
    for(const {x,z} of [...pathPosts,...alfredPosts])section(x,z)
    for(const [x,z] of [[1779,-552],[1778,-566],[1869,-722],[1854,-743],[1786,-489]])section(x,z)
    for(const b of sections.values()){
      const box=b.box.bind(b)
      b.box=(x,y,z,w,h,d,...args)=>{
        if(w===.21&&h===.016&&d===.328)lenses.push(b.worldPoint(x,y-.008,z))
        box(x,y,z,w,h,d,...args)
      }
      campusLampPosts(b)
      for(const batch of b.batches.values()){
        assert.ok(batch.p.every(Number.isFinite)&&batch.n.every(Number.isFinite))
        assert.ok(batch.i.every(i=>i>=0&&i*3<batch.p.length))
      }
    }
    assert.equal(lenses.length,heads.length+alfredPosts.length)
    for(const lens of heads){
      assert.ok(lenses.some(p=>Math.hypot(lens.x-p.x,lens.y-p.y,lens.z-p.z)<.0001))
      const [u,v]=toVilla(lens.x,lens.z)
      const entries=full.entries
      let count=0
      for(let i=0;i<entries.length;i+=8){
        if(Math.abs(entries[i]-u)>.012||Math.abs(entries[i+2]-v)>.012)continue
        if(Math.abs(entries[i+1]+home.alt-lens.y)>.016)continue
        assert.ok(Math.abs(entries[i+4]-Math.sin(lens.angle-home.angle))<.013)
        assert.ok(Math.abs(entries[i+5]-Math.cos(lens.angle-home.angle))<.013)
        count++
      }
      assert.equal(count,1,'Missing or duplicate Princes Street lens')
    }
    const lamps=Array.from(sections.values()).flatMap(b=>b.canopyLights||[])
    assert.equal(lamps.length,4+pathPosts.length+alfredPosts.length)
    for(const {x,z,yaw,heads:[head]} of alfredPosts){
      const expected=groundAt(section(x,z),x,z)+.132+head.h
      const u=x+Math.sin(yaw)*head.reach,v=z+Math.cos(yaw)*head.reach
      assert.ok(lenses.some(p=>Math.hypot(p.x-u,p.z-v,p.y-expected)<.001))
      const rows=lamps.filter(a=>a[6]===9&&Math.hypot(a[0]-u,a[1]-v,a[2]-expected)<.001)
      assert.equal(rows.length,1,'Alfred Street light detached from its bracket')
    }
    for(const {x,z,yaw} of pathPosts){
      const expected=groundAt(section(x,z),x,z)+3.94
      const lenses=lamps.filter(a=>a[6]===9&&Math.hypot(a[0]-x,a[1]-z)<.1)
      assert.equal(lenses.length,1,'Symonds Street lens missing or duplicated')
      assert.ok(Math.abs(lenses[0][2]-expected)<.001)
      assert.equal(lenses[0][4],yaw)
    }
    const [a,d,t]=glennFrame
    const b=section(a,d)
    b.at(a,0,d,-t,()=>glennLights(b))
    b.at(...housePoint(0,0,0),-houseAngle,()=>houseLantern(b))
    bronzeLantern(b,1743,49.84,-684,-1.938)
    const pack=shopLights([lamps,b.canopyLights])
    assert.ok(pack.every(Number.isFinite))
    const types=Array.from(pack).filter((_,i)=>i%8===6)
    assert.equal(types.filter(t=>t===kind.reflector).length,18)
    assert.equal(types.filter(t=>t===kind.opal).length,6)
    assert.equal(types.filter(t=>t===kind.bronze).length,2)
    assert.equal(types.filter(t=>t===kind.riser).length,15)
    assert.equal(types.filter(t=>t===kind.strip).length,8)
  }
  for(let type=8;type<=14;type++)assert.ok(wash.some((v,i)=>i%9===6&&v===type))
}
checkCampus()

// WebGL checks shadow samplers even before the placement file arrives
// and at high viewpoints where none of the local projectors are used.
function checkLampAtlas(quality){
  const groups=new Map(),linearOutput={value:false}
  const view={scene:new T.Scene(),region:{groups},uniforms:{linearOutput},info:{}}
  const eye={position:new T.Vector3(0,180,0)},uniforms={}
  const atlas=lampShadows(view,quality,uniforms)
  if(!quality)return assert.equal(atlas,null)
  let target,clears=0,draws=0,disposed=false
  const renderer={
    autoClear:true,
    setRenderTarget(rt){target=rt},
    clear(colour,depth,stencil){
      assert.deepEqual([colour,depth,stencil],[false,true,false])
      assert.equal(target.depthTexture.compareFunction,T.LessEqualCompare)
      clears++
    },
    render(batch){
      assert.equal(this.autoClear,false)
      assert.ok(batch.overrideMaterial.isMeshDepthMaterial)
      assert.equal(batch.children.length,1)
      draws++
    }
  }
  atlas.render(eye,renderer)
  assert.equal(clears,1)
  assert.equal(target.depthTexture,uniforms.lampOcclusion.value)
  target.addEventListener('dispose',()=>{disposed=true})
  function caster(){
    const group=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
    mesh.castShadow=true
    group.add(mesh)
    return group
  }
  const block='block'+Math.floor(home.x/60)+'_'+Math.floor(home.z/60)
  const group=caster()
  groups.set(block,{group})
  const heads=[0,3,-4].flatMap(x=>[x,8,0,8,0,1,kind.local,.7])
  atlas.select({entries:new Float32Array(heads),pools:3})
  atlas.render(eye,renderer)
  assert.equal(clears,1)
  assert.equal(view.info.lampMaps,0)
  eye.position.y=1.67
  atlas.render(eye,renderer)
  assert.equal(draws,1)
  assert.equal(view.info.lampMaps,1)
  assert.equal(view.region.worldChanged,true)
  assert.equal(renderer.autoClear,true)
  assert.equal(group.children[0].parent,group)
  linearOutput.value=true
  atlas.render(eye,renderer)
  assert.equal(draws,3)
  assert.equal(view.info.lampMaps,3)
  atlas.render(eye,renderer)
  assert.equal(draws,3)
  groups.set(block,{group:caster()})
  atlas.render(eye,renderer)
  assert.equal(draws,6)
  // Grafton and the museum have free-standing tall lanterns. The small
  // doorway lamps on the quays must not take a street projection slot.
  const lanterns=[4.2,4.959,3.82,2.468].flatMap((h,i)=>[i,h,0,h,0,1,kind.lantern,.816])
  atlas.select({entries:new Float32Array(lanterns),pools:4})
  atlas.render(eye,renderer)
  assert.equal(view.info.lampMaps,2)
  assert.equal(draws,8)
  groups.clear()
  const dock=Math.floor(home.x/400)+'_'+Math.floor(home.z/400)+':1'
  view.region.marina={groups:new Map([[dock,{nodes:caster().children}]])}
  atlas.select({entries:new Float32Array([0,8,0,8,0,1,kind.mast,.74]),pools:1})
  atlas.render(eye,renderer)
  assert.equal(draws,9)
  atlas.render(eye,renderer)
  assert.equal(draws,9)
  view.region.marina.groups.set(dock,{nodes:caster().children})
  atlas.render(eye,renderer)
  assert.equal(draws,10)
  atlas.dispose()
  assert.ok(disposed)
  assert.equal(view.info.lampMaps,0)
}
for(const q of [0,1,2])checkLampAtlas(q)

// Lights copy the actual moving instances after banking and pitching.
// Skip parked cars and leave simulation state and geometry untouched.
function checkVehicleLamps(){
  const shape=vehicleShape(),mesh=new T.Mesh(new T.InstancedBufferGeometry())
  assert.equal(shape.index.count,144)
  const cars=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3)
  cars.position.set(21,8,14)
  cars.rotation.y=.72
  cars.updateMatrixWorld()
  const pose=new T.Matrix4().makeRotationFromEuler(new T.Euler(.28,.39,-.09)).scale(new T.Vector3(.98,.98,.98))
  pose.setPosition(4,2,7)
  cars.setMatrixAt(0,new T.Matrix4())
  cars.setMatrixAt(1,pose)
  cars.setMatrixAt(2,new T.Matrix4().makeTranslation(168,0,0))
  const transit=new T.InstancedBufferAttribute(new Float32Array([1,0,14,1,1,0,69,-1,1,0,75,1]),4)
  const camera={position:new T.Vector3()}
  const traffic={bins:[{mesh:cars,transit}]}
  const collect=movingOptics(mesh,1)
  assert.equal(collect(traffic,camera),1)
  const pivot=mesh.geometry.getAttribute('pivot'),heading=mesh.geometry.getAttribute('heading')
  const world=pose.clone().premultiply(cars.matrixWorld)
  const p=new T.Vector3().fromBufferAttribute(pivot,0)
  const d=new T.Vector3().fromBufferAttribute(heading,0)
  assert.ok(p.distanceTo(new T.Vector3().setFromMatrixPosition(world))<.00001)
  assert.ok(d.distanceTo(new T.Vector3().setFromMatrixColumn(world,2).normalize())<.00001)
  assert.equal(pivot.getW(0),-69)
  assert.equal(transit.getZ(1),69)
  assert.equal(cars.count,3)
  cars.visible=false
  assert.equal(collect(traffic,camera),0)
  assert.equal(mesh.visible,false)
}
checkVehicleLamps()
// Read the exact same UV packing, world rotation and window width as
// the room shader. A fanlight and a non-residential pane must not add
// secondary sources, including when the block unloads and streams in.
function checkRooms(){
  const b=new District(world,0,0,60,0,1)
  const id=9171,x=3,y=4,yaw=.96,rot=-.312
  b.at(0,0,0,yaw,()=>{
    b.face('housePane',0xffffff,[2,3,0],[4,3,0],[4,5,0],[2,5,0],[0,0,1,0,1,1,0,1])
    b.face('housePane',0xffffff,[3,4,.036],[4,4,.036],[4,5,0],[3,5,0],[.5,.5,1,.5,1,1,.5,1])
    roomCoordinates(b,0,{period:'villa',id},{x,y})
    b.face('housePane',0xffffff,[7,3,0],[8,3,0],[8,5,0],[7,5,0],[0,0,1,0,1,1,0,1])
  })
  const {u,p}=b.finish().parts[0]
  const g=new T.BufferGeometry(),group=new T.Group()
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('uv',new T.BufferAttribute(u,2))
  const pane=new T.Mesh(g)
  pane.name='Auckland housePane'
  group.add(pane)
  group.rotation.y=rot
  group.position.set(8,-3,5)
  group.updateMatrixWorld()
  const a=roomApertures(group)
  assert.equal(a.length,8)
  const s=Math.sin(yaw+rot),c=Math.cos(yaw+rot)
  const want=[8+3*c,1,5-3*s,hash(x,y,id+364)&1023,s,c,1,1]
  assert.ok(a.every((v,i)=>Math.abs(v-want[i])<.00001))
  const eye=new T.Vector3(),mesh=new T.Mesh(new T.InstancedBufferGeometry(),new T.ShaderMaterial())
  let uploads=0
  const select=windowOptics(mesh,points=>{uploads++;assert.deepEqual(points,a)},1)
  const groups=new Map([['one',{group,level:0}]])
  assert.equal(select(groups,eye),1)
  assert.equal(select(groups,eye.set(2,1,2)),1)
  assert.equal(uploads,1)
  assert.equal(select(groups,eye.set(0,120,0)),0)
  assert.equal(mesh.visible,false)
  assert.equal(select(groups,eye.set(2,1,2)),1)
  group.visible=false
  assert.equal(select(groups,eye),0)
  assert.equal(uploads,2)
}
checkRooms()

// A low entry has one short aperture per pane. Untagged triangles,
// multi-storey walls, shop bays and negative UV salts must not produce
// ghost openings or cross over into the positive house identifiers.
function checkEntranceGlazing(){
  const b=new District(world,0,0,60,0,1)
  const angle=.379
  b.at(7,3,9,angle,()=>{
    const panel=(x,cols,rows,base,key)=>{
      const left=512*base,low=128*key,high=low+rows
      const right=left+cols
      b.face('urbanGlass',0xffffff,[x,0,0],[x+3,0,0],[x+3,3,0],[x,3,0],
        [left,low,right,low,right,high,left,high])
    }
    b.face('urbanGlass',0xffffff,[0,1,0],[1,1,0],[1,2,0],null,[0,0,1,0,1,1])
    panel(2,3,1,0,127)
    panel(7,2,2,0,9)
    panel(11,3,1,1,9)
    panel(15,3,1,16,9)
    panel(20,1,1,0,-4)
  })
  const {u,p}=b.finish().parts[0]
  const g=new T.BufferGeometry(),group=new T.Group()
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('uv',new T.BufferAttribute(u,2))
  const mesh=new T.Mesh(g)
  mesh.name='Auckland urbanGlass'
  group.add(mesh)
  group.position.set(-12,41,-26)
  group.updateMatrixWorld()
  const lights=roomApertures(group)
  assert.equal(lights.length,4*8)
  const c=Math.cos(angle),s=Math.sin(angle)
  for(let i=0;i<4;i++){
    const u=i===3?21.5:2.5+i
    const part=i===3?55:9+64*(i+8)
    const want=[-5+u*c,44+3*.578,-17-u*s,-1-part,s,c,(i===3?3:1)*.487,3*.367]
    assert.ok(want.every((a,k)=>Math.abs(lights[i*8+k]-a)<.00001))
  }
}
checkEntranceGlazing()

// Render the two bores with the same segment ownership and every
// level of detail. Check hardware counts and clearance above the seal.
function checkWaterview(){
  const fw=world.motorways,blocks=new Set()
  for(const id of [114361176,769746816]){
    const route=fw.routes.get(id)
    for(let i=1;i<route.count;i++){
      const a=fw.station(route.first+i-1),b=fw.station(route.first+i)
      blocks.add([60*Math.floor((a.x+b.x)/120),60*Math.floor((a.z+b.z)/120)].join(','))
    }
  }
  for(const level of [0,1,2]){
    const fans=[0,0],doors=[0,0],signs=[0,0],arrows=[0,0]
    for(const key of blocks){
      const [x,z]=key.split(',').map(Number)
      const b=new District(world,x,z,60,level,1)
      const pipe=b.pipe
      b.pipe=function(a,c,r,col,id,...rest){
        if(id==='tunnelLiner'&&r===.409){
          const p=b.worldPoint(...a)
          const {route}=fw.at(p.x,p.z,p.y-5,p.y-5.068,.2)
          fans[+(route.id===769746816)]++
        }
        return pipe.call(this,a,c,r,col,id,...rest)
      }
      motorwayMeshes(b)
      const g=b.batches.get('tunnelLiner')
      if(!g)continue
      const {u,p}=g
      for(let i=0;i<p.length/3;i++){
        const v=u[i*2+1]
        if(v<30||v>38)continue
        const X=p[i*3]+x,Y=p[i*3+1],Z=p[i*3+2]+z
        const near=fw.at(X,Z,Y-5,Y-5,.5)||fw.at(X,Z,Y-3,Y-3,.5)||fw.at(X,Z,Y-1,Y-1,.5)
        assert.ok(near?.inside)
        const k=+(near.route.id===769746816)
        if(u[i*2]===-.5&&u[i*2+3]===v){
          if(v===31)signs[k]++
          if(v===33)doors[k]++
          if(v===37)arrows[k]++
        }
        if(Math.abs(near.off)>near.route.lanes*1.74)continue
        const h=Y-near.height-.052
        assert.ok(h>4.36&&h<5.58,'Tunnel fitting in lane or ceiling at '+[X,Y,Z])
      }
    }
    assert.deepEqual(fans,[30,32])
    assert.deepEqual(doors,[16,16])
    assert.deepEqual(signs,[15,15])
    assert.deepEqual(arrows,[30,30])
  }
}
checkWaterview()

// Check the rendered lens, including any new brackets on utility poles,
// against the packed positions after changes to widths or footpaths.
// Tolerances include the 2 cm plan grid and 1/32 m height precision.
const streets=[[3807,-813],[-231,2882],[4703,-3180],[-5876,5705],[9522,15521],[10494,1969],
  [15819,4620],[-9,-3569],[7257,-697],[2431,-7094],[-11100,2334]]
let fittings=0,tauraFittings=0
for(const [east,south] of streets){
  area(east,south)
  const [x,z]=toVilla(east,south)
  const {entries}=lampSelection(table,null,{x,z},281,281,bridges)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const b=new District(world,60*(Math.floor(east/60)+i),60*(Math.floor(south/60)+j),60,0,1)
    const all=survey(b,31)
    all.nodes=junctions(b)
    signposts(b,all)
    b.box=(u,y,v,w,h,d,colour)=>{
      if(colour!==0xd5d9ce||h!==.016)return
      const p=b.worldPoint(u,y-h*.5,v)
      if(east===3807){
        const base=b.worldPoint(0,0,0),stairs=tauraPaths.get(223210052),foot=stairs.rows.at(-1)
        const [t,d]=tauraLocal(base.x,base.z),[end,landing]=tauraLocal(foot.x,foot.z)
        if(Math.abs(t-end)<stairs.half+.24&&d>0){
          assert.ok(d>landing+3,'Lamp obstructs Taurarua stair approach')
          if(d<landing+9)tauraFittings++
        }
      }
      const [cx,cz]=toVilla(p.x,p.z)
      const e=b.m.elements
      const angle=Math.atan2(e[8],e[10])-home.angle
      let best=Infinity,index
      for(let k=0;k<entries.length;k+=8){
        const dd=(entries[k]-cx)**2+(entries[k+1]+home.alt-p.y)**2+(entries[k+2]-cz)**2
        if(dd<best){index=k;best=dd}
      }
      assert.ok(best<.023**2,'Stale street fitting at '+[p.x,p.y,p.z])
      assert.ok(Math.abs(entries[index+4]-Math.sin(angle))<.013)
      assert.ok(Math.abs(entries[index+5]-Math.cos(angle))<.013)
      fittings++
    }
    utilities(b,all)
  }
}
assert.ok(fittings>48)
assert.equal(tauraFittings,1)

// Every source in the double-height lobby and street soffit should
// coincide with a physical lens, including the recessed reception desk.
{
  area(1380,-410,140)
  const b=new District(world,1320,-420,60,0,1)
  const lights=[]
  for(const group of Object.values(foyerFixtures)){
    for(const u of group.u)for(const v of group.v)lights.push([u,group.y,v])
  }
  assert.equal(lights.length,32)
  function lens(x,y,z){
    const p=b.worldPoint(x,y,z)
    const [u,v]=campbellLocal(p.x,p.z)
    const i=lights.findIndex(([a,h,c])=>Math.hypot(a-u,h-p.y,c-v)<.004)
    assert.ok(i>=0,'Unlit Campbell fitting at '+[u,p.y,v])
    lights.splice(i,1)
  }
  const face=b.face.bind(b),pipe=b.pipe.bind(b)
  b.face=(id,c,a,d,e,...etc)=>{
    if(id==='archLantern'&&a[1]===e[1])lens((a[0]+e[0])/2,a[1],(a[2]+e[2])/2)
    return face(id,c,a,d,e,...etc)
  }
  b.pipe=(a,d,r,c,id,...etc)=>{
    if(id==='archLantern')lens(...a)
    return pipe(a,d,r,c,id,...etc)
  }
  campbellEntry(b)
  assert.deepEqual(lights,[])
}
console.log('Night lighting',table.count,'mapped emitters,',fittings,'street checks,',motorway,'overpass checks,',tunnel,'tunnel checks,',
  line.length,'Lightpath posts,',wash.length/9,'architectural lighting volumes')
