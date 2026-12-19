import {createVisitor} from './walking-visitor.js'
import {supportPlane,walkingContact} from './walking-contact.js'
import {refreshVisitorMaps} from './visitor-map.js'

const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
const metres=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.alt-b.alt)

// Keep the latest regional position for maps. Smooth only the drawn person,
// with no extrapolation after a stop or a gap in the datagram sequence.
export function walkingGroup(region){
  const people=new Map(),traffic=region.traffic
  let contact,changed=false,mapFrame=0,visible=0
  function publish(){
    mapFrame=0
    region.visitors=[...people.values()].filter(p=>p.target)
    refreshVisitorMaps(region)
  }
  function remove(p){
    if(p.avatar){
      if(p.avatar.root.visible)changed=true
      p.avatar.root.removeFromParent()
      p.avatar.dispose()
    }
    people.delete(p.id)
  }
  function update(members){
    for(const p of people.values())if(!members.some(m=>m.id===p.id))remove(p)
    for(const {id,name,colour} of members){
      if(!people.has(id))people.set(id,{id,name,colour,speed:0})
    }
    publish()
  }
  function move(id,sample){
    const p=people.get(id)
    if(!p)return
    const now=performance.now()
    if(p.target&&p.mode===sample.mode&&metres(p,sample)<.0001&&
      Math.abs(p.yaw-sample.yaw)+Math.abs(p.pitch-sample.pitch)<.0001){
      p.last=now
      return
    }
    if(!p.target||sample.mode!==p.mode||now-p.last>900||metres(p,sample)>Math.max(9,(now-p.last)*.151)){
      p.cut=true
    }
    Object.assign(p,sample)
    p.target=sample
    p.last=now
    if(!mapFrame)mapFrame=requestAnimationFrame(publish)
  }
  function shadows(count){
    traffic.visibleVisitors=count
    traffic.visitorsChanged=true
  }
  function step(eye,dt){
    let dirty=changed
    changed=false
    visible=0
    for(const p of people.values()){
      if(!p.target)continue
      const distance=metres(eye,p)
      // Timetables are local. Keep riders on the map instead of leaving a
      // standing figure over water or rails when a vehicle is elsewhere.
      if(distance>112||distance<.49||p.mode===2){
        if(p.avatar?.root.visible){
          p.avatar.root.visible=false
          dirty=true
        }
        p.cut=true
        continue
      }
      visible++
      if(!p.avatar){
        p.avatar=createVisitor(p.colour,p.colour,region.mat.detail)
        traffic.group.add(p.avatar.root)
      }
      const root=p.avatar.root
      root.visible=true
      const grounded=p.mode===0&&distance<30
      const old=p.drawn
      const cut=p.cut||!old
      if(cut){
        p.drawn={...p.target};p.cut=false;p.speed=0
      }else{
        const length=metres(p,old)
        const angle=turn(p.yaw-old.yaw),pitch=p.pitch-old.pitch
        if(length<.0005&&Math.abs(angle)+Math.abs(pitch)<.0004&&p.speed<.012&&
          !p.avatar.settling&&!!p.plane===grounded)continue
        const t=1-Math.exp(-dt*20)
        const rate=Math.min(8,Math.hypot(p.x-old.x,p.z-old.z)*t/Math.max(dt,.001))
        p.speed+=(rate-p.speed)*(1-Math.exp(-dt*16))
        old.x+=(p.x-old.x)*t
        old.z+=(p.z-old.z)*t
        old.alt+=(p.alt-old.alt)*t
        old.yaw+=angle*t
        old.pitch+=pitch*t
      }
      const a=p.drawn
      root.position.set(a.x,a.alt,a.z)
      root.rotation.y=a.yaw
      p.plane=grounded?supportPlane(region,a,cut?null:p.plane):null
      if(grounded&&!contact)contact=walkingContact(traffic.group)
      p.avatar.animate(dt,p.speed,a.pitch,p.mode===1,p.plane)
      dirty=true
    }
    if(dirty){
      contact?.refresh(people)
      shadows(visible)
    }
    return dirty
  }
  function dispose(){
    if(mapFrame)cancelAnimationFrame(mapFrame)
    for(const p of people.values())remove(p)
    contact?.dispose()
    delete region.visitors
    refreshVisitorMaps(region)
    shadows(0)
  }
  return {people,update,move,step,dispose}
}
