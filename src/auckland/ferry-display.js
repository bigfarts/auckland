import * as T from '../../vendor/three/three.module.js'
import {District} from './batch.js'
import {meshFrom} from './materials.js'
import {catamaran} from './quay-catamaran.js'
import {ramp} from './quay-ferry-fittings.js'
import {FerryWash} from './ferry-wake.js'
import {regionalSun} from './daylight.js'
import {linkPaint,linkSigns} from './seaway-finish.js'
import {lowerDeck,bowRamp,blockedGate,seawayProxy,rampAngle} from './seaway-hull.js'
import {upperWorks} from './seaway-house.js'
import {deckCars} from './seaway-garage.js'

const pale=0xd4d7d2,navy=0x162b4a,window=0x2e4758
// A solid proxy keeps the pairs of hulls, bridge profile, mast and
// canopy at distance. Only boats inside the near ring carry seat rows.
function distant(b,{l,w,y,fore,aft,h,big}){
  const roof=h+.142,d=fore-2.66
  const box=(u,t,s,a,v,k,c)=>b.box(u,y+t,-s,a,v,k,c,'marine')
  for(const s of [-1,1]){
    box(s*w*.756,-y*.625,l*.465,w*.426,y*.91,l*.896,navy)
    box(s*w*.732,-y*.235,l*.474,w*.534,y*.483,l*.944,pale)
    b.line(s*w*.739,y*.573,-l*.887,s*w*.61,y*.899,-l,.783,w*.388,pale,'marine')
    box(s*(w-.067),-.167,l*.451,.154,.334,l*.887,navy)
    box(s*w*.871,roof+1.11,aft,.449,2.479,.727,navy)
  }
  box(0,-.184,l*.517,w*1.701,.384,l*.961,pale)
  box(0,.42,(fore+aft)*.5,w*1.959,.842,fore-aft,pale)
  box(0,h*.604,(fore+aft)*.5,w*1.936,h*.492,fore-aft,window)
  box(0,h-.101,(fore+1)*.5,w*1.984,.43,fore-1,pale)
  const span=big?8.017:5.163
  box(0,roof+.467,d-span*.5,w*1.696,.935,span,pale)
  box(0,roof+1.38,d-span*.5,w*1.72,1.014,span,window)
  box(0,roof+2.045,(d+aft)*.5,w*1.857,.333,d-aft+.381,pale)
  box(0,roof+3.754,d-2.148,.23,3.506,.281,pale)
  box(0,roof+4.314,d-2.148,2.016,.161,.211,pale)
}
function safetyGate(b,f,side){
  const u=side*(f.w-.341),d=f.gate
  for(const h of [.363,.687,1.04]){
    b.box(u,f.y+h,-d,.051,.054,2*f.open+.151,h>1?0xc4b9a4:0x848c8a,'marine')
  }
  b.box(u,f.y+.546,-d-f.open,.068,1.097,.066,0x909895,'marine')
}
function build(variant,f){
  const b=new District(null,0,0,0,1,1)
  const m={...f,x:0,z:0,c:1,s:0,r:0,side:f.stairSide}
  if(f.vehicle){
    if(variant==='bow'||variant==='lip')bowRamp(b,variant==='bow')
    else b.at(0,m.y,0,0,()=>{
      if(variant==='far')seawayProxy(b)
      else if(variant==='barrier')blockedGate(b)
      else{
        if(variant==='cabin')b.level=0
        lowerDeck(b)
        upperWorks(b)
      }
    })
    return b.finish().parts
  }
  if(variant==='far')distant(b,m)
  if(variant==='hull')catamaran(b,m)
  if(variant==='cabin'){
    b.level=0
    catamaran(b,m)
  }
  if(variant==='left'||variant==='right')safetyGate(b,m,variant==='left'?-1:1)
  if(variant==='ramp')b.at(0,m.y,0,0,()=>{
    ramp(b,f)
    b.level=0
    ramp(b,f)
  })
  return b.finish().parts
}
export class FerryDisplay{
  constructor(marina){
    this.marina=marina
    this.models=new Map()
    this.visible=new Map()
    this.root=new T.Group()
    this.root.name='Auckland scheduled ferries'
    marina.root.add(this.root)
    this.wash=new FerryWash(this.root,marina.view,marina.quality)
  }
  model(type,f,id){
    if(f.vehicle&&!this.marina.mat.linkPaint){
      const {view,mat}=this.marina
      mat.linkPaint=regionalSun(linkPaint(view),view.overview)
      mat.linkSigns=regionalSun(linkSigns(),view.overview)
    }
    const name=id+'/'+type+(type==='ramp'?'/'+[f.shore,f.gap,f.side].join('/'):'')
    if(!this.models.has(name)){
      const nodes=[]
      for(const part of build(type,f)){
        const mesh=meshFrom(part,this.marina.mat)
        mesh.name='Passenger ferry '+type+' '+part.id
        mesh.geometry.computeBoundingSphere()
        if(type==='far'||type==='cabin'||part.id==='ferryGlass')mesh.castShadow=false
        mesh.matrixAutoUpdate=false
        nodes.push(mesh)
      }
      this.models.set(name,nodes)
    }
    const group=new T.Group()
    group.matrixAutoUpdate=false
    for(const n of this.models.get(name))group.add(n.clone())
    return group
  }
  remove(ship){
    ship.root.removeFromParent()
    if(ship.bow)ship.root.traverse(m=>{if(m.isInstancedMesh)m.dispose()})
  }
  vehicles(level){
    const cls='parked/'+level
    if(!this.models.has(cls))this.models.set(cls,deckCars(this.marina.view.region?.traffic,level===0))
    return this.models.get(cls).clone()
  }
  ship(boat,dist){
    const q=this.marina.quality,f=boat.model,unit=boat.path.f
    const level=dist<[54,86,126][q]?0:dist<[390,687,946][q]?1:2
    const id=[unit.id,unit.l,unit.gate].join('/')
    const key=[id,level,level<2&&boat.gate?[f.shore,f.gap,f.side].join('/'):''].join(':')
    let ship=this.visible.get(boat.id)
    if(!ship||ship.key!==key){
      if(ship)this.remove(ship)
      const root=new T.Group()
      root.name='Ferry '+boat.route+' · '+boat.name
      root.matrixAutoUpdate=false
      const m={...f,y:unit.y}
      let bow
      function add(display,type){root.add(display.model(type,m,id))}
      if(level===2)add(this,'far')
      else{
        add(this,'hull')
        if(level===0)add(this,'cabin')
        if(f.vehicle){
          bow=this.model(level===0?'bow':'lip',m,id)
          bow.position.set(0,m.y+.024,-m.l)
          root.add(bow,this.vehicles(level))
          if(!boat.gate)add(this,'barrier')
        }else{
          if(!boat.gate||f.side!==-1)add(this,'left')
          if(!boat.gate||f.side!==1)add(this,'right')
          if(boat.gate)add(this,'ramp')
        }
      }
      this.root.add(root)
      ship={key,root,bow}
      this.visible.set(boat.id,ship)
    }
    if(ship.bow){
      ship.bow.rotation.x=rampAngle(boat)
      ship.bow.updateMatrix()
    }
    ship.root.position.set(f.x,f.y-unit.y,f.z)
    ship.root.rotation.y=-boat.r
    ship.root.updateMatrix()
  }
  update(active,second,x,z){
    const keep=new Set()
    const range=[2340,3920,5610][this.marina.quality]
    let changed=false
    for(const b of active){
      const d=Math.hypot(b.x-x,b.z-z,this.marina.view.region?.flyHeight||0)
      if(d>range)continue
      keep.add(b.id)
      if(!b.berthed||!this.visible.has(b.id))changed=true
      this.ship(b,d)
    }
    for(const [id,ship] of this.visible)if(!keep.has(id)){
      this.remove(ship)
      this.visible.delete(id)
      changed=true
    }
    this.wash.update(active,x,z)
    return changed
  }
}
