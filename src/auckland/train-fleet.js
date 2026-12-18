import * as T from '../../vendor/three/three.module.js'
import {trainLabels} from './train-labels.js'
import {regionalSets} from './train-terminus.js'
import {formation} from './train-layout.js'
import {carPose,contactHeight} from './train-position.js'
import {stepTravel} from './train-platform.js'
import {railModel} from './train-model.js'
import {RailLighting} from './train-light.js'
import {trainMaterial} from './train-surface.js'
import {railShadow} from './train-contact.js'
import {Passengers} from './train-passengers.js'

const pose=new T.Matrix4(),back=new T.Matrix4(),front=new T.Matrix4()
const here=new T.Vector3()
function span(a,n){
  a.clearUpdateRanges()
  a.addUpdateRange(0,n*a.itemSize)
  a.needsUpdate=true
}

// Instances of the same body share both decal and weather materials.
// Each active bin costs one opaque draw and, for a glazed car, a pair
// of ordered transparency passes. Distant carriages use no glass.
class Bin{
  constructor(fleet,type,lod){
    const {opaque,glass}=railModel(type,lod)
    fleet.lighting.register(type,lod,opaque)
    const count=type==='bogie'||type==='rider'||type==='reader'?192:96
    const channel=()=>new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage)
    this.duty=channel()
    this.details=channel()
    const create=(g,material,group)=>{
      g.setAttribute('duty',this.duty)
      g.setAttribute('details',this.details)
      const mesh=new T.InstancedMesh(g,material,count)
      mesh.name='Auckland rail '+type+' '+lod
      mesh.receiveShadow=true
      mesh.castShadow=false
      mesh.visible=false
      mesh.count=0
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.boundingSphere=new T.Sphere()
      group.add(mesh)
      return mesh
    }
    this.mesh=create(opaque,fleet.body,fleet.group)
    if(glass){
      this.glass=create(glass,fleet.glass,fleet.panes)
      this.glass.boundingSphere=this.mesh.boundingSphere
      this.glass.name+=' glazing'
      this.glass.instanceMatrix=this.mesh.instanceMatrix
    }
    this.bounds=new T.Box3()
    this.max=count
    this.current=0
  }
  put(matrix,open,head,route,serial,next,tunnel,primary,secondary){
    if(this.current===this.max)return
    const k=this.current++
    this.mesh.setMatrixAt(k,matrix)
    this.duty.setXYZW(k,open,head,route,serial)
    this.details.setXYZW(k,next,tunnel,primary,secondary)
    this.bounds.expandByPoint(here.setFromMatrixPosition(matrix))
  }
  finish(){
    const {mesh,glass,current}=this
    mesh.visible=current>0
    mesh.count=current
    if(glass){glass.visible=mesh.visible;glass.count=current}
    if(!current)return
    this.bounds.getBoundingSphere(mesh.boundingSphere)
    mesh.boundingSphere.radius+=13.764
    this.bounds.makeEmpty()
    span(mesh.instanceMatrix,current)
    span(this.duty,current)
    span(this.details,current)
    this.current=0
  }
}

const reach=[396,657,868]
const near=[33,49,69],medium=[102,152,212]
export const viewRange=q=>reach[q]
export class Fleet{
  constructor(stream,table){
    const {view,traffic,quality,world}=stream
    this.world=world
    this.group=traffic.group
    this.radius=reach[quality]
    this.close=near[quality]
    this.medium=medium[quality]
    const panes=this.panes=new T.Group()
    panes.name='Auckland train glass'
    panes.position.copy(this.group.position)
    panes.quaternion.copy(this.group.quaternion)
    this.group.parent.add(panes)
    this.shadow=railShadow(this.group)
    this.lighting=new RailLighting(view,quality)
    const labels=this.labels=trainLabels(table)
    this.body=trainMaterial(view,labels,false)
    this.glass=trainMaterial(view,labels,true)
    this.cars=new Map(table.routes.map(r=>[r,formation(r)]))
    this.bins=new Map()
    this.nearby=[]
    this.consists=[]
    this.obstacles=[]
    this.passengers=new Passengers(quality)
    this.stats={trains:0,cars:0,passengers:0,tiers:[0,0,0],draws:0}
  }
  bucket(type,tier){
    const key=type+tier
    if(!this.bins.has(key))this.bins.set(key,new Bin(this,type,tier))
    return this.bins.get(key)
  }
  blocked(x,y,z,oldX,oldZ){
    for(const {matrix,car} of this.obstacles){
      const p=matrix.elements
      if(Math.abs(y-p[13]-1.857)>2.06)continue
      const edge=(x,z)=>{
        const dx=x-p[12],dz=z-p[14]
        const along=Math.abs(dx*p[8]+dz*p[10])-car.size*.5
        const across=Math.abs(dx*p[0]+dz*p[2])-1.385
        return Math.max(along,across)
      }
      const d=edge(x,z)
      if(d<.18&&d<edge(oldX,oldZ)-.00001)return true
    }
    return false
  }
  // A stopped train can sit at a terminal for many minutes. The clock
  // and departure displays keep ticking, without rewriting its mesh and
  // forcing a redraw of all the parked cars in the same shadow group.
  scan(active,x,y,z){
    const tracked=this.consists
    let count=0,changed=false
    for(const state of active){
      const {route,s,doors,stop,next,shunt,awaiting}=state
      if((state.x-x)**2+(state.z-z)**2+(state.y-y)**2>(this.radius+route.half)**2&&
        (!shunt||(shunt.x-x)**2+(shunt.z-z)**2>(this.radius+10)**2))continue
      const last=tracked[count++]??={}
      const engine=shunt?.s,head=shunt&&shunt.head*shunt.direction*(shunt.detached?2:1)
      if(last.state!==state||last.s!==s||last.doors!==doors||last.stop!==stop||last.next!==next||
        last.engine!==engine||last.head!==head||last.awaiting!==awaiting){
        last.engine=engine;last.head=head;last.awaiting=awaiting
        changed=true
        last.state=state;last.s=s;last.doors=doors;last.stop=stop;last.next=next
      }
    }
    const removed=tracked.length!==count
    tracked.length=count
    return changed||removed
  }
  frame(x,y,z){
    const {labels,stats}=this
    this.nearby.length=0
    this.cast=false
    this.shadow.reset()
    stats.cars=stats.draws=stats.passengers=0
    stats.tiers.fill(0)
    let barriers=0
    for(const {state} of this.consists){
      const {route}=state
      const cars=this.cars.get(route)
      const destination=labels.routes.get(route)
      const next=state.next+(state.stop?1:0)
      const display=labels.stops.get(route.calls[next])??labels.arrived
      let visible=false
      for(const car of cars){
        const diesel=car.type==='diesel'
        const shunt=diesel?state.shunt:null
        const at=shunt||route.point(state.s+car.offset)
        const dist=Math.hypot(at.x-x,at.y+1.913-y,at.z-z)
        if(dist>=this.radius)continue
        visible=true
        const tier=dist<this.close?0:dist<this.medium?1:2
        const tunnel=carPose(this.world,state,car,pose,back,front)
        let marker=car.index===0?1:car.index===cars.length-1?-1:0
        if(diesel){
          marker=shunt?(shunt.head?shunt.direction*(shunt.detached?2:1):0):state.awaiting?0:1
          marker*=car.sign
        }
        const doors=state.doors*state.side*car.sign
        const set=state.sets[car.unit]
        const role=car.type==='cab'?(car.sign>0?set.cab:2-set.cab):1
        // Negative fleet numbers identify diesel paint and fittings.
        const id=set?set.id+96*role:regionalSets[state.rake].engine*(diesel?-1:1)
        let a=0,b=0
        if(set&&tier<2&&doors){
          const side=Math.sign(doors)
          a=stepTravel(pose,car.doors[0],side)
          b=stepTravel(pose,car.doors[1],side)
        }
        this.bucket(car.type,tier).put(pose,doors,marker,destination,id,display,tunnel,a,b)
        if(tier<2&&!state.awaiting)stats.passengers+=this.passengers.put(this,state,car,pose,set?id:car.index,tunnel,x,y,z,dist)
        if(role===2){
          const lift=contactHeight(state,car,pose)
          this.bucket('collector',tier).put(pose,0,0,destination,id,display,tunnel,lift,0)
        }
        const wheels=this.bucket(car.type==='diesel'?'dieselBogie':'bogie',tier)
        const angle=-car.sign*(shunt?.s??state.s+car.offset)/car.wheel
        // Wheelset instances reuse the display and door travel channels
        // for radius and axle spacing.
        for(const axle of [back,front])wheels.put(axle,0,0,destination,id,car.wheel,tunnel,car.axle,angle)
        if(dist<158)this.shadow.stamp(pose,car)
        if(dist<132)this.cast=true
        if(dist<22){
          const o=this.obstacles[barriers++]??={matrix:new T.Matrix4()}
          o.matrix.copy(pose);o.state=state;o.car=car
        }
        stats.cars++
        stats.tiers[tier]++
      }
      if(visible)this.nearby.push(state)
    }
    this.obstacles.length=barriers
    for(const bin of this.bins.values()){
      bin.finish()
      if(bin.mesh.visible)stats.draws+=bin.glass?3:1
    }
    this.shadow.finish()
    stats.trains=this.nearby.length
    return stats
  }
}
