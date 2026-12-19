import {createVisitor} from './walking-visitor.js'
import {supportPlane,walkingContact} from './walking-contact.js'
import {refreshVisitorMaps} from './visitor-map.js'

const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
const metres=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.alt-b.alt)

// The map uses the latest datagram immediately. Present nearby walkers
// two relay ticks behind so a 20 Hz stream can move at the display rate.
// Keep the sender's intervals, adjusting for clock drift very gradually.
// Never predict motion past the newest sample, even if a tab is suspended.
export function appendPose(track,pose,seq,now){
  const prev=track.at(-1)
  let time=now
  if(prev){
    const elapsed=(seq-prev.seq)>>>0,gap=now-prev.received
    if(gap>230||elapsed>230){
      // Leave an idle walker at rest until the start of their new step.
      track.splice(0,track.length-1)
      prev.time=now-50
    }else{
      // Earlier clients use a simple counter. Fall back to arrival spacing.
      const step=elapsed>4?elapsed:Math.max(1,gap)
      const expected=prev.time+step
      time=expected+Math.max(-1,Math.min(1,(now-expected)*.025))
    }
  }
  track.push({pose,seq,received:now,time})
  if(track.length>8)track.shift()
}
export function presentedPose(track,now,out){
  const at=now-102
  while(track.length>1&&track[1].time<=at)track.shift()
  const [a,b]=track
  if(!b||at<=a.time)return a.pose
  const t=(at-a.time)/(b.time-a.time)
  const lo=a.pose,hi=b.pose
  out.x=lo.x+(hi.x-lo.x)*t
  out.z=lo.z+(hi.z-lo.z)*t
  out.alt=lo.alt+(hi.alt-lo.alt)*t
  out.yaw=lo.yaw+turn(hi.yaw-lo.yaw)*t
  out.pitch=lo.pitch+(hi.pitch-lo.pitch)*t
  return out
}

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
      if(!people.has(id))people.set(id,{id,name,colour,speed:0,track:[],front:{},back:{}})
    }
    publish()
  }
  function move(id,sample,seq){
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
    if(p.cut)p.track.length=0
    appendPose(p.track,sample,seq,now)
    Object.assign(p,sample)
    p.target=sample
    p.last=now
    if(!mapFrame)mapFrame=requestAnimationFrame(publish)
  }
  function shadows(count){
    traffic.visibleVisitors=count
    traffic.visitorsChanged=true
  }
  function step(eye,dt,now=performance.now()){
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
        p.track.splice(0,p.track.length-1)
        p.drawn=p.target
        p.cut=false
        p.speed=0
      }else{
        const next=presentedPose(p.track,now,old===p.front?p.back:p.front)
        const length=metres(next,old)
        const angle=turn(next.yaw-old.yaw),pitch=next.pitch-old.pitch
        if(length<.0005&&Math.abs(angle)+Math.abs(pitch)<.0004&&p.speed<.012&&
          !p.avatar.settling&&!!p.plane===grounded)continue
        p.speed=Math.min(8,Math.hypot(next.x-old.x,next.z-old.z)/Math.max(dt,.001))
        p.drawn=next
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
