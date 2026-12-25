import {gullyBarrier} from './terrain-gully.js'
import * as T from '../../vendor/three/three.module.js'
import {SurveyWorker} from './workers.js'
import {cloudField} from './cloud-screen.js'
import {ridgeMesh,markGround} from './ridge-mesh.js'
import {Horizon} from './horizon.js'
import {openingFrame} from './panorama.js'
import {rainMaterials} from './rain-tags.js'
import {boardLevel,stokesBlocked,onPoint} from './stokes-levels.js'
import {onewaBlocked} from './onewa-levels.js'
import {Marina} from './marina.js'
import {privateAisle} from './freight-parking.js'
import {ocean} from './water.js'
import {skyline} from './tower.js'
import {harbour} from './harbour.js'
import {Commuters} from './commuters.js'
import {Trains} from './train-runtime.js'
import {Radiance} from './radiance.js'
import {tableLift} from './streetscape-tables.js'
import {mergeRise} from './streetscape-merge.js'
import {mountGates} from './streetscape-gates.js'
import {inPlaza} from './streetscape-plaza-layout.js'
import {lynnFloor,lynnBlocked,atStation} from './streetscape-lynn-levels.js'
import {campusPass} from './university-levels.js'
import {universityFloor,universityBlocked} from './university.js'
import {publicFloor,publicBlocked} from './architecture-public-walk.js'
import {stationSurface,stationBlocked,stationLabel} from './station-walk.js'
import {portersBlocked} from './terrain-porters.js'
import {silverdaleFloor,silverdaleBlocked} from './terrain-silverdale.js'
import {depotFloor,depotBlocked} from './terrain-depot-plan.js'
import {atkinFloor,atkinBlocked} from './architecture-atkin-plan.js'
import {officeFloor,officeBlocked} from './architecture-link-office-plan.js'
import {StationDisplays} from './station-displays.js'
import {porchHeight} from './architecture-steps.js'
import {GardenSteps,rampTiles,rampFloor} from './streetscape-stair-index.js'
import {nearAlbert,across,along,stairFloor,wallBlocked} from './streetscape-albert-levels.js'
import {recessAt} from './parking-recesses.js'
import {sealDistance} from './road-footprint.js'
import {variableSeal} from './streetscape-path-fit.js'
import {inPuhiCourt,puhiRise} from './maungawhau-court-plan.js'
import {vergeFloor} from './terrain-walk.js'
import {inCrater} from './maungawhau-level.js'
import {walkFloor,promenadeName} from './coastal-boardwalk-level.js'
import {reefFloor} from './coastal-reef-level.js'
import {lowerKerb,lowerRoad,wellesleyAxis,firstPortal,lastPortal} from './terrain-wellesley-cut.js'
import {princesParking} from './streetscape-princes.js'
import {insideArcade} from './architecture-walk.js'
import {memorialPlaces} from './memorial-places.js'
import {atSavage,savageFloor} from './savage-plan.js'
import {court,blockedCourt} from './architecture-signature.js'
import {daylight} from './daylight.js'
import {Transport} from './transport.js'
import {Freeways} from './freeways.js'
import {Bridges} from './bridges.js'
import {Region,clamp} from './world.js'
import {toVilla,toRegion,home} from './archive.js'
import {nearDetail} from './stream-distance.js'
import {treeMeshes} from './vegetation-lod.js'
import {bindBeds,bindSteps} from './vegetation-mulch.js'
import {landMesh,detailSurface} from './ground.js'
import {lettering} from './lettering.js'
import {meshFrom} from './materials.js'

// These raised or recessed floors replace the terrain under the walker.
// The underlying grass and road masks still describe the ground below.
// Use the same elevation for both movement and the footstep material,
// including on platforms and ramps at different levels.
function deckAt(world,u,v,prior){
  const h=prior==null?null:prior+home.alt
  return walkFloor(u,v)??boardLevel(u,v,h)??universityFloor(u,v,h)??publicFloor(u,v,world,h)??
    silverdaleFloor(u,v,h)??depotFloor(u,v,h)??atkinFloor(u,v,h)??officeFloor(u,v,h)??
    court(u,v,h)??lynnFloor(u,v,h)??stationSurface(world,u,v,h)
}

// The solids of a streamed group stay fixed until that group is
// replaced. Cache their occupied cells for the life of the group.
function solidCells(solids){
  const cells=new Map()
  for(const [x,z,w,d,a] of solids){
    const entry={x,z,w,d,s:Math.sin(a),c:Math.cos(a)}
    const r=Math.hypot(w,d)+.213
    for(let i=Math.floor((x-r)/12);i<=Math.floor((x+r)/12);i++)
      for(let j=Math.floor((z-r)/12);j<=Math.floor((z+r)/12);j++){
        const k=i*65536+j
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(entry)
      }
  }
  return cells
}

function dispose(group){
  group.removeFromParent()
  group.traverse(node=>{
    if(!node.isMesh)return
    if(node.userData.landShade){
      const {shade,sun}=node.userData.landShade
      shade.removeFromParent()
      sun.dirty++
    }
    if(!node.userData.shared)node.geometry.dispose()
    if(node.isInstancedMesh)node.dispose()
    if(node.material.userData.dynamic){
      node.material.map?.dispose()
      node.material.dispose()
    }
  })
}
// Upload the common street maps in the gaps between the survey fetches
// and meshing responses. Leave scene-specific and airborne maps lazy.
function prepareStreetMaps(renderer,m){
  const maps=new Set()
  for(const name of ['road','lawn','plane','garden','bark','brick','rock','plaster','roof','siding','path']){
    const mat=m[name]
    if(mat?.map)maps.add(mat.map)
    if(mat?.normalMap)maps.add(mat.normalMap)
  }
  for(const t of [m.lamina,m.roadRelief,m.barkRelief,m.stoneGrain,m.fractures,m.seaside_rock])if(t)maps.add(t)
  if(m.plantQuality)for(const {car} of m.vehicles){
    maps.add(car.headlights)
    maps.add(car.map)
  }
  function upload(){
    const start=performance.now()
    for(const t of maps){
      maps.delete(t)
      renderer.initTexture(t)
      if(performance.now()-start>6)break
    }
    if(maps.size)setTimeout(upload,0)
  }
  setTimeout(upload,0)
  return ()=>maps.clear()
}

// Load the street modules alongside textures and terrain. Wait for the
// survey before posting jobs. A failed import leaves an empty
// slot for the same one retry as a failure after the stream starts.
export function startMeshers(quality){
  const workers=[]
  for(let i=0;i<(quality?2:1);i++){
    let worker
    try{worker=new SurveyWorker()}
    catch(error){
      for(const prior of workers)prior?.terminate()
      throw error
    }
    worker.onerror=e=>{
      e.preventDefault()
      worker.terminate()
      workers[i]=null
    }
    workers.push(worker)
  }
  return workers
}

export class Stream{
  constructor(quality,archive,meshers){
    this.quality=quality;this.archive=archive
    this.world=new Region(archive.tiles)
    this.serial=0
    this.nextShadow=0
    this.lastPlace=null
    this.groups=new Map()
    this.obstacles=new Map()
    this.gardenSteps=new GardenSteps()
    this.stats={jobs:0,meshing:0,compile:0}
    this.wanted=new Map()
    this.pending=new Map()
    this.ready=[]
    this.queue=[]
    this.id=0
    this.worldChanged=false
    this.lastX=Infinity;this.lastZ=Infinity
    this.aheadX=this.aheadZ=0
    this.airborne=false
    this.flyHeight=0
    this.travel=0
    this.workers=meshers
    for(let j=0;j<meshers.length;j++)meshers[j]=this.startWorker(j,meshers[j])
    this.insert=s=>{for(const w of this.channels)this.sendSheet(w,s)}
    for(const s of archive.tiles.values())this.insert(s)
    archive.listeners.add(this.insert)
  }
  // Meshers can restart, and a failed light worker is terminated. Never
  // copy a fresh survey page for a channel that no longer consumes it.
  get channels(){
    const light=this.light?.worker
    return light?[...this.workers,light]:this.workers
  }
  prime(x,z,ridge){
    this.first={x,z,ridge}
    this.planJobs(x,z,290,ridge)
  }
  attach(view,mat,opts){
    const {quality,archive}=this
    this.view=view;this.mat=mat
    this.stationBoards=new StationDisplays(this)
    this.world.transport=archive.transport&&new Transport(archive.transport)
    this.world.motorways=new Freeways(archive.freeways)
    this.world.motorways.journeys=archive.journeys
    this.world.bridges=new Bridges(archive.bridges,this.world.motorways)
    mat.weather=view.weather
    mat.plantEye=view.camera.position
    mat.plantLens=view.camera
    mat.plantQuality=quality
    this.light=new Radiance(view,archive,quality,opts)
    daylight(mat,view.overview)
    rainMaterials(mat)
    this.paint=detailSurface(mat)
    this.patch=null
    const traffic=this.traffic=new Commuters(view,mat,mat.vehicles,this.world,quality,opts)
    const trains=this.trains=traffic.trains=new Trains(this,opts)
    view.vehicles=(dt,film)=>{
      trains.frame(dt,film)
      traffic.frame(dt,film)
      if(trains.active||(view.ferryActive||this.gatesMoving)&&!film)view.trafficActive=true
    }
    this.harbour=harbour(view,mat)
    if(opts.get('clouds')!=='0'){
      const sky=view.scene.children.find(o=>o.renderOrder===100).material.uniforms.sky.value
      view.uniforms.vapour.value=cloudField(sky)
      view.uniforms.shadowGain.value=.814
    }
    this.skyline=skyline(view,mat)
    this.horizon=new Horizon(view,archive.distant,archive.freeways,archive,quality,opts)
    mat.surveyReach=this.horizon.ridge
    this.surveyRadius=Math.max(508,this.horizon.ridge+108)
    this.sea=ocean(view,quality,this.horizon.outlook.sun.uniforms)
    this.marina=new Marina(this.horizon,mat,quality,opts,archive)
    mat.ortho=this.horizon.ortho
    mat.flightSun=this.horizon.outlook.sun.uniforms
    this.toLocal=toVilla
    this.toRegion=toRegion
    this.finishMaps=prepareStreetMaps(view.renderer,mat)
    if(this.light.worker){
      for(const s of archive.tiles.values())this.sendSheet(this.light.worker,s)
    }
  }
  sendSheet(w,s){
    const raw=new Uint8Array(s.heights.buffer).slice()
    const roofData=s.roofData?.slice(),gradeData=s.gradeData?.slice()
    const send=[raw.buffer]
    if(roofData)send.push(roofData.buffer)
    if(gradeData)send.push(gradeData.buffer)
    const light=w===this.light?.worker
    const pasture=light?null:s.pasture?.slice()
    if(pasture)send.push(pasture.buffer)
    const parcels=light?null:s.parcels?.slice()
    if(parcels)send.push(parcels.buffer)
    const reefs=light?null:s.reefs
    const ledges=light?null:s.ledges
    w.postMessage({task:'insert',raw,roofData,gradeData,pasture,parcels,reefs,ledges},send)
  }
  startWorker(index,early){
    const worker=early||new SurveyWorker()
    const {bridges,freeways,transport}=this.archive
    let started=false
    worker.onmessage=e=>{
      started=true
      if(e.data.error){console.error(e.data.error);this.failure=e.data.error}
      const item=worker.job
      worker.job=worker.following
      worker.following=null
      if(item){
        if(e.data.obj){
          this.stats.meshing+=e.data.obj.ms
          this.stats.jobs++
          this.ready.push([item,e.data.obj])
        }else this.pending.delete(item.key)
      }
      if(!this.failure)this.send(worker)
    }
    worker.onerror=e=>{
      // A module download can fail before the worker executes any code.
      // A fresh worker gets a fresh module graph. Keep the renderer, the
      // other worker and all completed jobs. Never retry a meshing error.
      if(!started&&early&&!e.message){
        e.preventDefault()
        worker.terminate()
        const next=this.startWorker(index)
        this.workers[index]=next
        for(const s of this.archive.tiles.values())this.sendSheet(next,s)
        if(worker.job){
          next.job=worker.job
          next.postMessage(next.job)
        }
        this.send()
        return
      }
      this.failure=e.message||'The street worker could not start'
      console.error('Meshing worker',this.failure)
    }
    worker.postMessage({task:'bridges',bridges,freeways,transport})
    return worker
  }
  motion(v,airborne){
    this.airborne=airborne
    const safety=Math.hypot(v.x,v.z)
    const lead=Math.min(.796,78/Math.max(1,safety))
    if(safety<8){this.aheadX=this.aheadZ=0;return}
    const [x,z]=toRegion(v.x*lead,v.z*lead)
    this.aheadX=x-home.x
    this.aheadZ=z-home.z
  }
  detailJob(x,z){
    if(this.flyHeight>32){
      // Millimetre paint is sub-pixel this high. Drop the patch, then
      // regenerate it at the actual landing position on descent.
      this.patchX=x;this.patchZ=z
      this.patchKey=null
      this.rapidPatch=false
      if(this.patch){
        this.mat.roadFootprint.focusPatch.value.z=0
        this.patch=null
      }
      return
    }
    const size=48,grid=12
    const u=grid*Math.round(x/grid)-size/2,v=grid*Math.round(z/grid)-size/2
    const rapid=this.quality<2&&this.travel>8
    const key='detail'+u+'_'+v+(rapid?'_low':'')
    this.rapidPatch=rapid
    this.patchKey=key
    this.patchX=u+size/2
    this.patchZ=v+size/2
    if(this.patch===key||this.pending.has(key))return
    return {task:'detail',size,x:u,z:v,level:1,rapid,key,d:-72,id:++this.id,quality:this.quality}
  }
  plan(x,z,range=290){
    this.lastX=x;this.lastZ=z
    this.retain(x,z)
    this.marina.seek(x,z)
    this.skyline(x,z)
    this.traffic.plan(x,z)
    this.trains.prime(x,z)
    this.view.dryCrossings(this.world.motorways,x,z)
    this.horizon.seek(x,z).catch(e=>console.warn('Landscape layer',e))
    this.shadowBase=this.world.terrain(x,z)-home.alt
    this.seaNearby=this.world.terrain(x,z)<4||this.world.bridges.at(x,z,-1)?.route.name==='Auckland Harbour Bridge'
    for(let j=-3;!this.seaNearby&&j<=3;j++)for(let i=-3;i<=3;i++){
      const a=x+i*62,c=z+j*62
      if(this.world.terrain(a,c)<.38){this.seaNearby=true;break}
    }
    const first=this.first
    this.first=null
    if(first&&first.x===x&&first.z===z&&first.ridge===this.horizon.ridge&&range===290)this.send()
    else this.planJobs(x,z,range,this.horizon.ridge)
    // Let the survey workers start the nearest blocks before building
    // the bridge's first set of spans on the main thread.
    this.harbour(x,z)
  }
  planJobs(x,z,range,ridge){
    const needs=[],wanted=new Map()
    // Keep the surrounding circle intact, while moving higher resolutions
    // a short way ahead along the direction of travel. Turning or releasing
    // the keys restores the usual symmetric footprint.
    const ax=this.aheadX,az=this.aheadZ
    this.leadingX=ax;this.leadingZ=az
    const d2=Math.max(.0001,ax*ax+az*az)
    const over=this.over=this.flyHeight>57
    for(const [task,size] of [['ground',120],['block',60]]){
      const radius=range+size*.72
      for(let i=Math.floor((x-radius)/size);i<=Math.floor((x+radius)/size);i++)
        for(let j=Math.floor((z-radius)/size);j<=Math.floor((z+radius)/size);j++){
          const dx=(i+.5)*size-x,dz=(j+.5)*size-z
          const now=Math.hypot(dx,dz)
          if(now>radius)continue
          const a=clamp((dx*ax+dz*az)/d2,0,1)
          const d=Math.hypot(dx-a*ax,dz-a*az)
          const key=task+i+'_'+j
          const previous=this.groups.get(key)
          const close=!over&&nearDetail(size,this.quality,dx,dz,ax,az,d,previous?.level===0)
          const medium=d<(size===120?220:135)+(previous?.level<=1?12:0)
          const level=close?0:medium?1:2
          const item={task,size,x:i*size,z:j*size,level,key,d:d*.83+now*.17,id:++this.id,quality:this.quality}
          wanted.set(key,item)
          if(previous?.level===level||this.pending.has(key))continue
          needs.push(item)
        }
    }
    if(ridge){
      const size=240,r=ridge+188
      for(let i=Math.floor((x-r)/size);i<=Math.floor((x+r)/size);i++)
        for(let j=Math.floor((z-r)/size);j<=Math.floor((z+r)/size);j++){
          const u=(i+.5)*size,v=(j+.5)*size
          const d=Math.hypot(u-x,v-z)
          if(d>r||!this.world.at(u,v))continue
          const key='ridge'+i+'_'+j
          const item={task:'ridge',size,x:i*size,z:j*size,level:2,key,d:d+173,id:++this.id,quality:this.quality}
          wanted.set(key,item)
          if(!this.groups.has(key)&&!this.pending.has(key))needs.push(item)
        }
    }
    const detail=this.detailJob(x,z)
    if(detail)needs.push(detail)
    this.wanted=wanted
    for(const [key,old] of this.groups)if(!wanted.has(key)){
      dispose(old.group);this.groups.delete(key);this.worldChanged=true
      if(old.cars?.length)this.parkChanged=true
      if(old.solids?.length||old.gardenSteps)this.reindex=true
    }
    this.queue=needs.sort((a,b)=>(a.d-(a.task==='ground'?59:0))-(b.d-(b.task==='ground'?59:0)))
    this.send()
  }
  send(active){
    // The queue includes completed replies until add() consumes them.
    // Bound held geometry while the remaining images or berths load.
    const limit=this.first?3*this.workers.length:Infinity
    for(const worker of this.workers){
      if(worker.job||!this.queue.length||this.pending.size>=limit)continue
      const item=this.queue.shift()
      worker.job=item;this.pending.set(item.key,item)
      worker.postMessage(item)
    }
    // On first load a worker can finish another block while the main
    // thread is busy assembling meshes or preparing shaders. Keep one
    // successor in its FIFO, only after the first reply (so retries
    // still replay a single job). Leave the tail free for idle workers.
    // During movement a turn can change the priority at any time.
    if(active&&!this.view?.region&&this.queue.length>this.workers.length&&this.pending.size<limit){
      const item=this.queue.shift()
      active.following=item;this.pending.set(item.key,item)
      active.postMessage(item)
    }
  }
  add(item,data){
    this.pending.delete(item.key)
    if(item.task==='detail'){
      if(item.key!==this.patchKey)return
      this.paint(data)
      this.patch=item.key
      // A paint texture changes the visible road, never its shadow or survey coverage.
      this.paintChanged=true
      return
    }
    const desired=this.wanted.get(item.key)
    if(!desired)return
    if(desired.level!==item.level){
      if(this.groups.get(item.key)?.level!==desired.level){
        this.queue.unshift(desired)
        this.send()
      }
      if(this.groups.has(item.key))return
    }
    const group=new T.Group()
    group.name='Auckland region '+item.key
    if(data.ridge)group.add(ridgeMesh(data,this.horizon,this.mat))
    if(data.base)group.add(landMesh(data.base,data,this.mat,this.horizon))
    for(const part of data.parts){
      const mesh=meshFrom(part,this.mat,data)
      if(part.id==='plantBed')bindBeds(mesh,data,this.mat)
      if(part===data.parts[0]&&(data.gardenSteps||data.slabs))bindSteps(mesh,data,this.mat)
      group.add(mesh)
    }
    if(data.labels.length)lettering(group,this.mat,data.labels,data.level,this.quality)
    if(data.decor?.length)mountGates(this,group,data)
    if(data.trees.length)treeMeshes(group,this.mat,data)
    const [x,z]=toVilla(data.x,data.z)
    group.rotation.y=-home.angle
    group.position.set(x,-home.alt,z)
    group.updateMatrixWorld(true)
    // Replacing a block creates a new group. Its coordinate frame, baked
    // meshes and vegetation origins stay put. Animated gates have their
    // own group and keep the normal per-frame transform updates.
    group.matrixAutoUpdate=false
    for(const node of group.children)if(node.isMesh||node.isLOD)node.matrixAutoUpdate=false
    const prev=this.groups.get(item.key)
    if(prev)dispose(prev.group)
    if(data.cars?.length||prev?.cars?.length)this.parkChanged=true
    if(data.solids?.length||prev?.solids?.length||data.gardenSteps||prev?.gardenSteps)this.reindex=true
    const ground=data.base||data.ridge?item:null
    this.groups.set(item.key,{group,ground,level:item.level,solids:data.solids,cars:data.cars,
      canopyLights:data.canopyLights,gardenSteps:data.gardenSteps,ramps:data.base&&rampTiles(data)})
    this.view.scene.add(group)
    this.worldChanged=true
  }
  apply(ms=4,arriving=false){
    const start=performance.now()
    while(this.ready.length){
      this.add(...this.ready.shift())
      if(performance.now()-start>=ms)break
    }
    // Neither controls nor the scene can advance during an arrival.
    // Build the collision and coverage indices once from the final set.
    if(arriving&&(this.queue.length||this.pending.size||this.ready.length)){
      this.stats.compile+=performance.now()-start
      return
    }
    if(this.reindex){
      const cells=this.obstacles
      this.gardenSteps.rebuild(this.groups.values())
      cells.clear()
      for(const g of this.groups.values()){
        if(!g.solids.length)continue
        const local=g.obstacleCells??=solidCells(g.solids)
        for(const [id,entries] of local){
          const existing=cells.get(id)
          // Adjacent blocks can both touch a 12 m cell. Preserve
          // insertion order and never append to either cached list.
          cells.set(id,existing?existing.concat(entries):entries)
        }
      }
      this.reindex=false
    }
    if(this.parkChanged){
      this.traffic.parked=Array.from(this.groups.values(),g=>g.cars).filter(c=>c?.length)
      this.traffic.dirty=true
      this.parkChanged=false
    }
    if(this.worldChanged){
      if(this.horizon.ridge)markGround(this.horizon,this.groups)
      this.horizon.outlook.coverage(this.groups)
    }
    this.stats.compile+=performance.now()-start
  }
  retain(x,z){
    const old=[...this.archive.tiles.keys()]
    this.archive.retain(x,z,1160)
    for(const key of old)if(!this.archive.tiles.has(key))
      for(const worker of this.channels)worker.postMessage({task:'free',key})
  }
  async populate(x,z,progress){
    this.horizon.ortho.flight.abandon()
    const serial=++this.serial
    // The near survey and berths determine the walkable floor. The
    // separate horizon jobs can fill in the hills at the same time.
    // Wait for both before showing the frame and computing the two casts.
    await Promise.all([
      this.neighbourhood(x,z,serial,progress),
      this.horizon.seek(x,z,true)
    ])
    if(serial!==this.serial)return
    this.finishMaps()
    this.paintChanged=false
    this.light.changed=false
    this.worldChanged=false
    this.wideX=x;this.wideZ=z;this.shadowPending=false
    this.view.refreshSun()
    this.view.resetEnvironment()
  }
  async neighbourhood(x,z,serial,progress){
    await Promise.all([this.archive.around(x,z,this.surveyRadius),this.marina.ready])
    if(serial!==this.serial)return
    this.loading=false
    this.aheadX=this.aheadZ=this.flyHeight=this.travel=0
    this.plan(x,z)
    const altitude=this.floor(...toVilla(x,z).slice(0,2))+home.alt
    this.stationBoards.update(x,z)
    const light=this.light.update(x,z,altitude,true)
    const count=this.wanted.size
    const start=performance.now()
    for(;;){
      if(serial!==this.serial)return
      if(this.failure)throw Error(this.failure)
      this.apply(24,true)
      if(this.groups.size>=9)this.view.prime?.(this.mat)
      progress?.(this.groups.size/count)
      if(performance.now()-start>90000)throw Error('Timed out generating buildings')
      if(!this.queue.length&&!this.pending.size&&!this.ready.length)break
      if(this.ready.length===0)await new Promise(done=>setTimeout(done,9))
      else await new Promise(requestAnimationFrame)
    }
    await light
    this.stats.population=performance.now()-start
  }
  tick(p){
    const [x,z]=toRegion(p.x,p.z)
    if(!this.trains)this.stationBoards.update(x,z)
    const feet=p.y+home.alt-1.67
    const land=this.airborne?this.world.terrain(x,z):feet
    const height=this.airborne?Math.max(0,feet-land):0
    const crossing=(height>32)!==(this.flyHeight>32)
    this.flyHeight=height
    if(height<=31||Math.hypot(x-this.skyX,z-this.skyZ)>43||this.skyX===undefined){
      this.light.update(x,z,height>31?land:feet,false,this.aheadX,this.aheadZ)
      this.skyX=x;this.skyZ=z
    }
    if(!this.loading&&(crossing||this.rapidPatch&&this.travel<6||Math.max(Math.abs(x-this.patchX),Math.abs(z-this.patchZ))>9)){
      const next=this.detailJob(x,z)
      if(next){
        this.queue=this.queue.filter(job=>job.task!=='detail')
        this.queue.unshift(next);this.send()
      }
    }
    const steer=Math.hypot(this.leadingX-this.aheadX,this.leadingZ-this.aheadZ)>38
    if(!this.loading&&(Math.hypot(x-this.lastX,z-this.lastZ)>17||steer||this.over!==(height>57))){
      this.loading=true
      const serial=++this.serial
      this.archive.around(x,z,this.surveyRadius).then(()=>{
        if(this.serial===serial)this.plan(x,z)
      }).catch(error=>{
        console.warn('Loading adjacent streets',error)
        this.lastX=x;this.lastZ=z
      }).finally(()=>{if(this.serial===serial)this.loading=false})
    }
    this.apply(3)
    this.horizon.ortho.flight.step(x,z,this.view.camera,height,this.loading||this.travel>1,this.world)
    const skyline=this.horizon.change||this.light.changed||this.paintChanged
    this.paintChanged=false
    this.light.changed=false
    this.horizon.change=false
    const changed=this.worldChanged
    if(!changed&&!this.shadowPending)return skyline
    this.worldChanged=false
    const busy=this.queue.length+this.pending.size+this.ready.length
    const now=performance.now()
    // The near shadow still follows the eye. Hold the 764 m district
    // shadow for up to 36 m at speed, then refresh again on slowing.
    const fast=this.quality<2&&this.travel>8
    if(fast?Math.hypot(x-this.wideX,z-this.wideZ)<36:busy&&now<=this.nextShadow){
      this.shadowPending=true
      return changed||skyline
    }
    this.shadowPending=false
    this.wideX=x;this.wideZ=z
    this.view.refreshSun()
    this.nextShadow=now+320
    return true
  }
  // Check generated objects only once a map arrival has streamed in.
  // Do not snap or turn a user-supplied camera pose.
  landing(pose,{x,z,number,street}){
    const occupied=(px,pz)=>{
      const cell=this.obstacles.get(Math.floor(px/12)*65536+Math.floor(pz/12))
      if(cell)for(const o of cell){
        const dx=px-o.x,dz=pz-o.z
        if(Math.abs(dx*o.c-dz*o.s)<o.w+.47&&Math.abs(dx*o.s+dz*o.c)<o.d+.47)return true
      }
      return false
    }
    for(const d of [0,.55,1.23,2.04]){
      if(occupied(pose[0]-Math.sin(pose[2])*d,pose[1]-Math.cos(pose[2])*d))
        return this.world.spawn(x,z,number,street,occupied)
    }
    return pose
  }
  surfaceAt(x,z,prior=null){
    const [u,v]=toRegion(x,z)
    if(deckAt(this.world,u,v,prior)!=null)return 'paving'
    const paint=this.mat.roadFootprint,tile=paint?.finePaint.value?.image,centre=paint?.focusPatch.value
    if(tile&&centre.z>0){
      const i=Math.floor(((u-centre.x)*centre.z+.5)*tile.width)
      const j=Math.floor(((v-centre.y)*centre.z+.5)*tile.height)
      if(i>=0&&j>=0&&i<tile.width&&j<tile.height){
        const k=(j*tile.width+i)*4
        if(tile.data[k]>137)return 'road'
        if(tile.data[k+1]>170)return 'paving'
        if(this.world.terrain(u,v)>.1)return 'grass'
      }
    }
    const near=this.world.roadAt(u,v,12,a=>a.k<=9&&!(a.flags&6))
    return near&&near.d<near.road.half?'road':'paving'
  }
  floor(x,z,prior=null){
    const [u,v]=toRegion(x,z)
    const floor=deckAt(this.world,u,v,prior)
    if(floor!=null)return floor-home.alt
    const ground=this.world.terrain(u,v)
    if(nearAlbert(u,v)&&Math.abs(across(u,v))<3&&along(u,v)>-2&&along(u,v)<104.6){
      const step=stairFloor(u,v,prior==null?null:prior+home.alt)
      if(step!=null)return step-home.alt
      if(sealDistance(this.world,u,v,.6)>0)return ground+.132-home.alt
    }
    // Surveyed passenger ramps may overlap a coarse bridge projection.
    // Follow the physical wharf and hinged plate, preserving a high
    // bridge above a passing vessel when the walker is on the road.
    const dock=this.marina.landing?.(u,v)
    if(dock!=null)return (this.marina.ferries?.floor(u,v)??dock)-home.alt
    const p=this.world.roadAt(u,v,14,a=>a.k<=9&&!(a.flags&6))
    let deck=this.world.bridges.at(u,v,ground,prior===null?null:prior+home.alt)
    // West Terrace projects over the motorway shoulder. Arriving on
    // foot from a map jump uses the upper street. A prior deck level
    // continues on the lower carriageway through the same plan position.
    if(prior===null&&deck?.route.id===119020523&&ground>deck.height+7)deck=null
    const floating=this.marina.floor?.(u,v,prior==null?null:prior+home.alt)
    if(floating!=null&&ground<=floating+.16&&(!deck||
       prior!=null&&Math.abs(floating-prior-home.alt)<1.21&&Math.abs(deck.height-prior-home.alt)>1.21))
      return floating-home.alt
    if(!deck&&lowerRoad(u,v)){
      const [s,side]=wellesleyAxis(u,v)
      return ground+(side<lowerKerb(s,-1)||side>lowerKerb(s,1)?.132:0)-home.alt
    }
    const bed=deck?ground:vergeFloor(this.world,u,v,ground)
    // Short mapped footbridges and steps run into covered school
    // walkways. At grade the higher surface carries the walker.
    if(deck&&(deck.route.k===12||deck.route.k===14)&&deck.height<ground+.48&&!deck.walk){
      const walk=this.gardenSteps.at(u,v,ground+.132)
      return Math.max(deck.height+.052,walk)-home.alt
    }
    if(!deck&&p){
      const rise=mergeRise(this.world,u,v,p)
      if(rise!=null)return bed+rise-home.alt
    }
    if(!deck&&inPuhiCourt(u,v))return bed+puhiRise(u,v,sealDistance(this.world,u,v,1.2))-home.alt
    if(!deck&&p){
      const ramp=rampFloor(this.groups,u,v,bed)
      if(ramp!=null)return Math.max(ramp,bed+tableLift(this.world,u,v),reefFloor(u,v),
        porchHeight(this.world,u,v)??-Infinity,this.gardenSteps.at(u,v))-home.alt
    }
    // Terminal truck guides and the one-way service aisle crossing
    // Māngere Town Centre's north walkway share the upper apron.
    // Only drop at the edge of an actual road carriageway.
    const drive=p?.road.k===9&&(!p.road.name||p.road.flags&8||privateAisle(p.road.id)||p.road.id===522446274)
    let lane=p&&p.d<p.road.half
    if(!deck&&p&&(drive||lane&&variableSeal(p.road)||
      !lane&&p.road.k>=3&&(p.d<p.road.half+2.7||recessAt(this.world,u,v))))
      lane=sealDistance(this.world,u,v,.48)<0
    return (deck?deck.height+.052:p&&(lane||princesParking(u,v,0))?bed+tableLift(this.world,u,v):
      Math.max(bed+.132,reefFloor(u,v),porchHeight(this.world,u,v)??-Infinity,this.gardenSteps.at(u,v)))-home.alt
  }
  blocked(x,z,prior=null){
    const [u,v]=toRegion(x,z)
    if(inCrater(u,v)){
      // Protect the sacred crater on foot. A map jump or a switch
      // from flight inside the rim must still allow a visitor out.
      const eye=this.view.camera?.position
      if(!eye||!inCrater(...toRegion(eye.x,eye.z)))return true
    }
    if(prior!==null&&(this.traffic.used||this.trains.fleet?.obstacles.length)){
      const eye=this.view.camera.position
      const [lastX,lastZ]=toRegion(eye.x,eye.z)
      if(this.trains.blocked(u,prior+home.alt,v,lastX,lastZ))return true
      if(this.traffic.blocked(u,prior+home.alt,v,lastX,lastZ))return true
    }
    const h=prior==null?null:prior+home.alt
    if(blockedCourt(u,v)||onewaBlocked(u,v)||this.marina.blocked?.(u,v,h))return true
    const landing=this.marina.landing?.(u,v)
    if(landing!=null)return h!=null&&Math.abs((this.marina.ferries?.floor(u,v)??landing)-h)>1.21
    if(this.marina.cargo?.(u,v)){
      const p=this.view.camera.position
      if(!this.marina.cargo(...toRegion(p.x,p.z)))return true
    }
    if(portersBlocked(this.world,u,v,h)||silverdaleBlocked(u,v,h)||depotBlocked(u,v,h))return true
    const rail=lynnBlocked(u,v,h)??stationBlocked(u,v,h)??atkinBlocked(u,v,h)??officeBlocked(u,v,h)
    if(rail!==undefined)return rail
    if(stokesBlocked(u,v,h))return true
    if(boardLevel(u,v,h)!=null)return false
    if(wallBlocked(u,v,h)||universityBlocked(u,v,.22,h)||publicBlocked(u,v,.22,h,this.world))return true
    const academic=universityFloor(u,v,h)
    if(academic!=null&&campusPass(u,v,h))return h!=null&&Math.abs(academic-h)>1.21
    const ground=academic??walkFloor(u,v)??silverdaleFloor(u,v,h)??depotFloor(u,v,h)??stairFloor(u,v,h)??court(u,v,h)??Math.max(this.world.terrain(u,v),reefFloor(u,v))
    const crossing=this.world.bridges.at(u,v,ground,h)
    if(crossing?.gully)return gullyBarrier(crossing.u,crossing.v)
    if(crossing?.symonds){
      const [s]=wellesleyAxis(u,v)
      return s<firstPortal+.407||s>lastPortal-.407
    }
    if(crossing?.walk)return Math.abs(crossing.off)>crossing.radius-.224
    if(crossing)return false
    const pier=this.marina.floor?.(u,v,h)
    if(pier!=null&&ground<=pier+.16)return h!=null&&Math.abs(pier-h)>1.21
    if(prior!==null){
      // Verified decks can stand well above the terrain. Compare the
      // move to their actual tread. Preserve the ordinary grade guard
      // outside their measured extent, including walking off a drop.
      const step=this.gardenSteps?.elevatedAt?.(u,v)??-Infinity
      const walk=publicFloor(u,v,this.world,h)??porchHeight(this.world,u,v)??-Infinity
      if(Math.abs(Math.max(ground,walk,step)-home.alt-prior)>1.21)return true
    }
    const cell=this.obstacles.get(Math.floor(u/12)*65536+Math.floor(v/12))
    if(cell)for(const o of cell){
      const clearance=(x,z)=>{
        const dx=x-o.x,dz=z-o.z
        const a=Math.abs(dx*o.c-dz*o.s)-o.w
        const c=Math.abs(dx*o.s+dz*o.c)-o.d
        return Math.min(0,Math.max(a,c))+Math.hypot(Math.max(0,a),Math.max(0,c))
      }
      const next=clearance(u,v)
      if(next>=.201)continue
      const eye=this.view.camera.position
      const here=toRegion(eye.x,eye.z)
      if(next<clearance(here[0],here[1])-.0001)return true
    }
    return ground<-.18||this.world.blocked(u,v,.22,m=>m.id!==3969914&&!insideArcade(m,u,v,.22,this.world))
  }
  label(x,z){
    const [u,v]=toRegion(x,z)
    const beach=promenadeName(u,v)
    if(beach)return beach
    if(onPoint(u,v,this.view.camera.position.y+home.alt-1.67))return 'Te Ōnewa Pā · Stokes Point'
    if(inPlaza(u,v))return 'Silo Park'
    if(this.marina.plaza?.(u,v))return 'Te Wānanga · Quay Street'
    const vessel=this.marina.atFerry?.(u,v)
    if(vessel)return vessel
    if(u>1412&&u<1437&&v> -1581&&v< -1530&&this.marina.floor?.(u,v)!=null)return 'Pier 4 · Downtown Ferry Terminal'
    if(u>1494&&u<1665&&v> -1839&&v< -1499&&(court(u,v)!=null||this.marina.floor?.(u,v)!=null))
      return v< -1607?'Te Ngau o Horotiu · Queens Wharf':'Downtown Ferry Terminal'
    if(atStation(u,v,this.view.camera.position.y+home.alt-1.67))return 'New Lynn Station'
    const station=stationLabel(u,v,this.view.camera.position.y+home.alt-1.67)
    if(station)return station
    if(u> -260&&u< -217&&v> -3349&&v< -3307&&(this.marina.floor?.(u,v)!=null||Math.hypot(u+221.68,v+3345.61)<3.19))return 'Te Onewa Northcote Point Wharf'
    if(Math.hypot(u-openingFrame[0],v-openingFrame[1])<106)return 'Harbour Bridge outlook'
    if(Math.hypot(u+497,v-2018)<92)return 'Eden Park'
    if(atSavage(u,v)&&savageFloor(u,v)!=null)return 'Michael Joseph Savage Memorial'
    if(Math.hypot(u-2875.487,v-4876.785)<55)return 'Maungakiekie'
    if(Math.hypot(u-2479.61,v-399.294)<22.5)return 'Auckland Cenotaph'
    if(u>2444&&u<2516&&v>367&&v<435&&court(u,v)!=null)return 'Auckland Museum'
    for(const p of memorialPlaces)if(Math.abs(u-p.x)<14&&Math.hypot(u-p.x,v-p.z)<14)return p.name
    const h=this.view.camera.position.y+home.alt-1.67
    const over=this.world.bridges.at(u,v,this.world.terrain(u,v),h)
    if(over?.route.name)return over.route.name
    return this.world.name(u,v)
  }
  area(x,z){
    if(this.lastPlace&&Math.hypot(this.lastPlace.x-x,this.lastPlace.z-z)<28)return this.lastPlace.name
    const [u,v]=toRegion(x,z)
    if(onPoint(u,v,this.view.camera.position.y+home.alt-1.67))return 'Northcote Point'
    if(u> -260&&u< -217&&v> -3349&&v< -3307)return 'Northcote Point'
    if(Math.hypot(u-openingFrame[0],v-openingFrame[1])<106)return 'Waitematā Harbour'
    let name='',d=950**2
    if(this.world.bridges.at(u,v,-1)?.route.name==='Auckland Harbour Bridge')return 'Waitematā Harbour'
    for(const s of this.world.near(u,v,320)){
      for(const [a,b,num,street,sub] of s.d){
        const distance=(a+s.x-u)**2+(b+s.z-v)**2
        if(sub&&distance<d){name=sub;d=distance}
      }
    }
    name=name||this.locality||'Auckland'
    this.lastPlace={x,z,name}
    return name
  }
}
