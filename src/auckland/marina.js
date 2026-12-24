import * as T from '../../vendor/three/three.module.js'
import {replacedSeaWall} from './coastal-tamaki-sites.js'
import {decodeDeck,deckIndex} from './quay-access.js'
import {shedLandings} from './coastal-boatshed-piers.js'
import {plazaDeck,plazaBlocked,overDeck,westDeck} from './quay-terraces.js'
import {passengerDecks,ferryBlocked,berthLabel,ferries,scheduled} from './quay-ferries.js'
import {FerrySchedule} from './ferry-schedule.js'
import {FerryService} from './ferry-service.js'
import {FerryDisplay} from './ferry-display.js'
import {clearMoorings} from './ferry-clearance.js'
import {landingBlocked,landingDecks,landingLevel} from './ferry-landing.js'
import {ferryGlass,ferryType} from './quay-glazing.js'
import {pierBlocked} from './quay-pier-access.js'
import {queensFloat,railGuard} from './quay-queen-levels.js'
import {craft,vessel,vesselPaint} from './vessels.js'
import {meshFrom} from './materials.js'
import {regionalSun} from './daylight.js'
import {pierMaps} from './port-signs.js'
import {weather} from './quay-finish.js'
import {freightStamps} from './freight-stamps.js'
import {freightFinish,cargoIndex} from './freight.js'
import {carrierAt} from './freight-parking.js'
import {parkedFleet,carrierBody,carrierFinish} from './freight-carriers.js'
import {yardWagons,wagonAt} from './train-yard.js'
import {ships} from './freighter-plan.js'
import {shipFinish} from './freighter-paint.js'
import {walls} from './quay-profile.js'
import {QuayWorker} from './workers.js'

// Tiling shore geometry independently keeps long fingers intact at the
// water's edge, even when their owning terrain sheet has left memory.
export function quayTiles(data,decks){
  const byCell=new Map()
  function cell(x,z,r=0){
    const i=Math.floor(x/400),j=Math.floor(z/400),key=i+'_'+j
    let group=byCell.get(key)
    if(!group){
      group={x:i*400,z:j*400,key,r:0,decks:[],walls:[],marks:[],cranes:[],cargo:[],lights:[],ships:[]}
      byCell.set(key,group)
    }
    group.r=Math.max(group.r,Math.hypot(x-group.x-200,z-group.z-200)+r)
    return group
  }
  for(const m of decks)cell(m.x,m.z,Math.hypot(m.a-m.x,m.b-m.z)).decks.push(m)
  for(const m of data.marks)cell(m[0]*.1,m[1]*.1).marks.push(m)
  for(const c of data.cranes)cell(c[0]*.1,c[1]*.1,110).cranes.push(c)
  for(const c of data.cargo??[]){
    const tile=cell(c[0]*.1,c[1]*.1,9)
    tile.cargo.push(c)
    if(c[3]&4)tile.cold=true
  }
  for(const l of data.lights??[])cell(l[0],l[1],10).lights.push(l)
  for(const w of yardWagons())(cell(w.x,w.z,11).wagons??=[]).push(w)
  for(const s of ships)cell(s.x,s.z,s.l*.55).ships.push(s)
  for(const w of walls)cell((w.x+w.u)*.5,(w.z+w.v)*.5,w.length*.501).walls.push(w)
  return [...byCell.values()]
}
function collarMaterial(){
  const canvas=document.createElement('canvas')
  const w=canvas.width=512,h=canvas.height=1024
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.fillStyle='white'
  ctx.fillRect(0,0,w,h)
  ctx.fillStyle='black'
  // Register the punched rows above and below the fold. Keep a solid
  // border for the bends. Alpha-tested shadows use the same stencil.
  const rows=[[.03,.013],[.052,.013],[.079,.028],[.191,.007],[.209,.007],[.226,.014],
    [.248,.014],[.334,.028],[.394,.013],[.417,.013],[.446,.028],[.528,.011],
    [.621,.028],[.655,.014],[.678,.014]]
  for(const [x,diameter] of rows){
    const pitch=diameter>.021?.038:diameter>.012?.024:.019
    for(const [start,finish] of [[.032,.817],[.883,1.129]]){
      const n=Math.floor((finish-start)/pitch)
      for(let k=0;k<n;k++){
        const y=start+(k+.5)*(finish-start)/n
        ctx.beginPath()
        ctx.ellipse(x*w/.745,h-y*h/1.165,diameter*w/1.49,diameter*h/2.33,0,0,Math.PI*2)
        ctx.fill()
      }
    }
  }
  const alphaMap=new T.CanvasTexture(canvas)
  alphaMap.wrapS=alphaMap.wrapT=T.RepeatWrapping
  alphaMap.anisotropy=4
  return new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,alphaMap,
    alphaTest:.564,specular:0x83848a,shininess:36})
}
function materials(view,shared){
  const lit=(mode,map=null,light=1)=>{
    const mat=new T.MeshLambertMaterial({
      side:T.DoubleSide,vertexColors:true,map,color:new T.Color(light,light,light)
    })
    return regionalSun(mode?weather(mat,mode):mat,view.overview)
  }
  const pierGlass=new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.195,
    specular:0xe1e8ea,shininess:56,side:T.DoubleSide,depthWrite:false})
  pierGlass.userData.casts=false
  const print=new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.451,
    side:T.DoubleSide,depthWrite:false})
  print.userData.casts=false
  const marks=freightStamps(T)
  const freight=freightFinish(new T.MeshLambertMaterial({vertexColors:true}),marks)
  return {ferryType:regionalSun(ferryType(),view.overview),
    ferryGlass:regionalSun(ferryGlass(view),view.overview),archLantern:shared.archLantern,
    carrier:regionalSun(carrierFinish(marks),view.overview),
    shipPlate:regionalSun(shipFinish(view),view.overview),
    shelf:lit('shelf',shared.aggregate.map,1.984),collar:regionalSun(collarMaterial(),view.overview),
    paint:lit(),freight:regionalSun(freight,view.overview),pierPrint:regionalSun(print,view.overview),pointStone:lit('point'),membrane:lit(null,null,1.377),
    pierSign:lit(null,pierMaps(),1.134),pierGlass:regionalSun(pierGlass,view.overview),harbourPile:lit('wall',shared.plaster.map,1.412),
    boards:lit('boards',shared.plaster.map,1.456),landing:lit('landing',shared.plaster.map,1.382),
    basalt:lit('wall',shared.rock.map,2.36)}
}

export class Marina{
  constructor(horizon,mat,quality,opts,archive){
    this.view=horizon.view
    this.horizon=horizon
    this.root=horizon.root
    this.sun=horizon.outlook.sun
    this.groups=new Map()
    this.models=new Map()
    this.cache=new Map()
    this.queue=[]
    this.active=null
    this.x=this.z=Infinity
    this.quality=quality
    this.lastX=this.lastZ=Infinity
    if(opts.get('marina')==='0')return
    this.paint=vesselPaint(this.view)
    this.mat=materials(this.view,mat)
    this.mat.marine=this.paint
    if(opts.get('ferries')!=='0'){
      this.ferries=new FerryService(new FerrySchedule(),new FerryDisplay(this),{vehicles:opts.get('ropax')!=='0'})
      this.ferries.ready.then(()=>this.view.invalidate())
    }
    this.worker=new QuayWorker()
    this.worker.onmessage=({data})=>{
      if(data.error)console.warn('Harbour structures',data.error)
      else if(this.wanted.has(data.key))this.attach(this.active,data.parts)
      this.active=null
      this.run()
    }
    this.worker.onerror=e=>{this.active=null;console.warn('Quay worker',e.message)}
    this.ready=archive.index('docks').then(data=>{
      this.decks=shedLandings(data.decks.map(decodeDeck).filter(m=>!replacedSeaWall(m)))
      const sim=this.ferries
      const fleet=passengerDecks().filter(m=>!sim||!scheduled(ferries[m.voyage]))
      this.atFerry=(x,z)=>sim?.label(x,z)??berthLabel(fleet,x,z)
      this.decks.push(plazaDeck(),westDeck(),...fleet,...landingDecks(this.decks))
      const atPontoon=railGuard(this.decks.find(d=>d.id===queensFloat)?.edges)
      this.blocked=(x,z,h=0)=>plazaBlocked(x,z)||pierBlocked(x,z)||atPontoon(x,z)||
        ferryBlocked(x,z,!!sim,h)||landingBlocked(x,z)||((h<=6||sim?.rider!=null)&&!!sim?.blocked(x,z))
      this.plaza=overDeck
      const atDeck=deckIndex(this.decks)
      this.landing=landingLevel
      this.floor=(x,z,h=null)=>sim?.floor(x,z)??landingLevel(x,z)??atDeck(x,z,h)
      const atCargo=cargoIndex(data)
      this.cargo=(x,z)=>atCargo(x,z)||wagonAt(x,z)||carrierAt(x,z)
      this.machines=parkedFleet()
      this.tiles=quayTiles(data,this.decks)
      const publish=records=>{
        this.boats=records.map(vessel)
        this.view.info.hulls=this.boats.length
      }
      publish(sim?.loaded?clearMoorings(data.boats,sim.paths.values()):data.boats)
      if(sim&&!sim.loaded)sim.ready.then(service=>{
        if(!service)return
        const records=clearMoorings(data.boats,service.paths.values())
        if(records.length===this.boats.length)return
        publish(records)
        if(Number.isFinite(this.lastX))this.moveBoats(this.lastX,this.lastZ)
        this.view.invalidate()
      })
      if(Number.isFinite(this.lastX))this.seek(this.lastX,this.lastZ)
    }).catch(e=>console.warn('Berth survey unavailable',e))
  }
  run(){
    if(!this.active&&this.queue.length){
      const next=this.active=this.queue.shift()
      this.worker.postMessage({...next.group,key:next.key,level:next.level})
    }
  }
  attach(job,parts){
    const {x,z}=job.group
    const nodes=[],shadows=[]
    for(const part of parts){
      const n=meshFrom(part,this.mat)
      n.position.set(x,0,z)
      n.geometry.computeBoundingSphere()
      n.updateMatrix();n.matrixAutoUpdate=false
      this.root.add(n)
      nodes.push(n)
      if(job.level&&n.castShadow)shadows.push(this.sun.caster(n))
    }
    this.groups.set(job.key,{nodes,shadows})
    this.horizon.change=true
    if(job.d<413)this.view.refreshSun()
    this.view.info.quays=this.groups.size
  }
  instances(id,level,type,items){
    // A model has one geometry and one active instance buffer per level.
    // Keep the handling equipment out of the wave displacement program.
    const equipment=id>=32
    if(!this.models.has(id)){
      const geometry=equipment?meshFrom(carrierBody(type,level),this.mat).geometry:
        craft(type,level,this.paint)
      this.models.set(id,geometry)
    }
    const geometry=this.models.get(id)
    let record=this.cache.get(id)
    if(record&&record.capacity<items.length){
      this.release(record)
      record=null
    }
    if(!record){
      // The port fleet is small and fixed. Its geometry owns one extra
      // attribute for unit numbers, so keep the storage across visits.
      const capacity=equipment?this.machines.length:Math.max(4,2**Math.ceil(Math.log2(items.length*1.16)))
      const n=new T.InstancedMesh(geometry,equipment?this.mat.carrier:this.paint,capacity)
      if(equipment)geometry.setAttribute('fleetNumber',new T.InstancedBufferAttribute(new Float32Array(capacity),1))
      n.name=equipment?'Quayside straddle carriers':'Moored '+(type<3?'yachts':'launches')
      n.receiveShadow=true
      n.castShadow=level<2
      n.matrixAutoUpdate=false
      this.root.add(n)
      const shade=new T.InstancedMesh(geometry,this.sun.buildings,capacity)
      shade.matrixAutoUpdate=false
      shade.instanceMatrix=n.instanceMatrix
      this.sun.root.add(shade)
      record={capacity,n,shade}
      this.cache.set(id,record)
    }
    const {n,shade}=record
    n.visible=shade.visible=true
    n.count=shade.count=items.length
    const tint=new T.Color()
    const plates=geometry.getAttribute('fleetNumber')
    for(let i=0;i<items.length;i++){
      const b=items[i]
      if(plates)plates.setX(i,b.number)
      const light=.666+.334*((b.key>>>8)%113)/112
      n.setMatrixAt(i,b.m)
      n.setColorAt(i,tint.setRGB(light*(.973+(b.key%11)*.007),light,light*(.947+(b.key%17)*.008)))
    }
    if(plates)plates.needsUpdate=true
    n.instanceMatrix.needsUpdate=true
    n.instanceColor.needsUpdate=true
    n.computeBoundingSphere()
    shade.boundingSphere=n.boundingSphere
  }
  release({n,shade}){
    n.removeFromParent();shade.removeFromParent()
    n.dispose();shade.dispose()
  }
  moveBoats(x,z){
    const sets=new Map()
    const range=[2600,3820,5210][this.quality]
    const close=[37,69,104][this.quality],middle=[210,353,500][this.quality]
    const altitude=this.view.region?.flyHeight||0
    let visible=0
    for(const b of this.boats){
      const d=Math.hypot(x-b.x,z-b.z,altitude)
      if(d>range)continue
      const scaled=d/Math.min(2.4,Math.max(.81,b.l/12))
      const level=scaled<close?0:scaled<middle?1:2
      const k=b.type+level*8
      if(!sets.has(k))sets.set(k,[])
      sets.get(k).push(b)
      visible++
    }
    for(const b of this.machines){
      const d=Math.hypot(x-b.x,z-b.z,altitude)
      if(d>Math.min(2310,range))continue
      const level=d<close?0:d<middle?1:2
      const k=32+b.type+level*8
      if(!sets.has(k))sets.set(k,[])
      sets.get(k).push(b)
    }
    for(const [id,record] of this.cache)if(!sets.has(id)){
      record.n.visible=record.shade.visible=false
    }
    for(const [id,items] of sets)this.instances(id,(id&31)>>3,id&7,items)
    this.view.info.boats=visible
  }
  seek(x,z){
    this.lastX=x;this.lastZ=z
    if(!this.tiles||Math.hypot(x-this.x,z-this.z)<26)return
    this.x=x;this.z=z
    this.moveBoats(x,z)
    const keep=[2620,3910,5320][this.quality]
    const wanted=this.wanted=new Set()
    const todo=[]
    for(const g of this.tiles){
      const d=Math.hypot(g.x+200-x,g.z+200-z)-g.r
      const port=g.cranes.length||g.cargo.length||g.ships.length||g.wagons
      if(d>(port?Math.max(4830,keep):keep))continue
      for(let level=1;level>=0;level--){
        if(level===0&&(d>[128,208,292][this.quality]||!g.decks.length&&!g.walls.length&&!g.cranes.length&&!g.lights.length&&!g.ships.length&&!g.cold&&!g.wagons))continue
        const key=g.key+':'+level
        wanted.add(key)
        if(this.active?.key!==key&&!this.groups.has(key))todo.push({key,group:g,level,d,rank:d+(level?0:380)})
      }
    }
    for(const [key,t] of this.groups)if(!wanted.has(key)){
      for(const n of t.nodes){n.removeFromParent();n.geometry.dispose()}
      for(const n of t.shadows)n.removeFromParent()
      this.sun.dirty++
      this.groups.delete(key)
    }
    this.queue=todo.sort((a,b)=>a.rank-b.rank)
    this.run()
  }
}
