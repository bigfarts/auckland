import {sealDistance} from './road-footprint.js'
import {surveyedPortion} from './streetscape-sections.js'
import {noSidewalk,separateSidewalk} from './streetscape-tags.js'
import {measuredSide} from './streetscape-measured-walks.js'
import {plantedMedian} from './streetscape-medians.js'
import {streetFootway,walkingPoint} from './streetscape-walkway.js'
import {footwayOffset} from './streetscape-verge.js'

// A search result denotes a place, often the centroid of a property or
// a curved street. Find a nearby piece of footpath with headroom and
// enough open space to start walking. Explicit camera poses bypass this.
const street=r=>r.k>=3&&r.k<=9&&!(r.flags&14)
const pedestrian=r=>r.k>=10&&r.k<=13&&!(r.flags&14)
const yaw=(x,z)=>Math.atan2(-x,-z)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const ahead=[.82,1.82,3.7,7.72,13.6]
const shifts=[0,-2.76,2.76,-6.32,6.32,-10.7,10.7]
function gaps(w,X,Z,r){
  const stems=[]
  for(const t of w.trees(X,Z,r)){
    if(t.h<.8)continue
    const arm=Math.max(t.rx,t.rz)
    const trunk=clamp(.038*t.h,.065,.57)
    const low=t.h<5.7
    stems.push([t.x,t.z,.61+trunk])
    if(low)stems.push([t.x+t.dx,t.z+t.dz,.46+Math.min(2.66,arm*.939)])
  }
  return (x,z)=>{
    let nearest=6
    for(let j=0;j<stems.length;j++){
      const [u,v,d]=stems[j]
      const dx=x-u,dz=z-v
      if(Math.abs(dx)>nearest+d||Math.abs(dz)>nearest+d)continue
      nearest=Math.min(nearest,Math.hypot(dx,dz)-d)
    }
    return nearest
  }
}
export function walkingPose(world,x,z,faceAddress=false,name='',occupied){
  const match=r=>street(r)&&name===r.name
  const named=name&&(world.roadAt(x,z,82,match,true)||world.roadAt(x,z,323,match,true)||
    world.roadAt(x,z,82,r=>r.k>=3&&r.k<=8&&!(r.flags&6)&&r.name===name,true))
  const trail=world.roadAt(x,z,61,pedestrian,true)
  // An address in an enclosed development can be hundreds of metres
  // from the public network. Look for its nearest usable street before
  // resorting to open terrain in the middle of a lot.
  const near=named||world.roadAt(x,z,74,street,true)||
    (!trail&&(name||faceAddress)?world.roadAt(x,z,325,r=>street(r)&&!!r.name,true)||
      world.roadAt(x,z,325,street,true):null)
  const anchor=near||trail||{x,z}
  const clearance=gaps(world,anchor.x,anchor.z,38)
  const sides=[1,-1]
  let pose,score=-Infinity
  const test=(u,v,tx,tz,value,bias=0)=>{
    const open=clearance(u,v)
    const safe=sealDistance(world,u,v,1.25)
    if(open<0||safe<.25||world.blocked(u,v,.66)||occupied?.(u,v))return
    const y=world.terrain(u,v)
    if(!(y>.06))return
    const dx=x-u,dz=z-v,d=Math.hypot(dx,dz)
    const eye=world.canopy(u,v)
    value+=Math.min(open,2.4)*.94+Math.min(safe,.86)-.164*d
    if(eye>0.79&&eye<4.99)value-=3.4
    if(faceAddress&&d<4)value-=3.2
    for(const direction of sides){
      let fx=tx*direction-tz*bias,fz=tz*direction+tx*bias
      if(faceAddress&&d>1.25){fx=dx/d;fz=dz/d}
      const scale=1/Math.hypot(fx,fz)
      fx*=scale;fz*=scale
      let gain=value,grade=0
      for(const dist of ahead){
        const px=u+fx*dist,pz=v+fz*dist
        const gap=clearance(px,pz)
        if(world.blocked(px,pz,.34)||gap<-.09||dist<1.9&&occupied?.(px,pz)){
          if(dist<2)gain-=22
          else if(!faceAddress)gain-=8.5/dist
          break
        }
        if(dist<=7.72){
          const dy=world.terrain(px,pz)-y
          if(Math.abs(dy)>.315+dist*.265){
            gain-=6/(.71+dist)
            break
          }
          if(dist>=3.7)grade=clamp(dy/dist,-.125,.116)
        }
        gain+=.87+.212*clamp(gap,0,1)
        if(faceAddress&&dist>=d)break
      }
      if(gain>score){
        score=gain
        pose=[u,v,yaw(fx,fz),grade+(faceAddress?.044:.016)]
      }
      if(faceAddress&&d>1.25)break
    }
  }
  if(near){
    const {tx,tz,half,flags}=near.road
    const facing=Math.sign(near.side)||1
    const offsets=new Set()
    for(const amount of shifts){
      const along=clamp(near.t+amount,.08,Math.max(.08,near.road.len-.08))
      if(offsets.has(along))continue
      offsets.add(along)
      const X=near.x+tx*(along-near.t),Z=near.z+tz*(along-near.t)
      for(const sign of [facing,-facing]){
        // A path surveyed in its own right takes precedence over a
        // parallel footway inferred from the street's side flags.
        const gap=footwayOffset(near.road,sign)
        const u=X+sign*tz*(half+gap),v=Z-sign*tx*(half+gap)
        let path=world.roadAt(u,v,2.8,r=>pedestrian(r)&&Math.abs(r.tx*tx+r.tz*tz)>.77,true)
        const partial=surveyedPortion(near.road,sign,along,gap)
        const separate=separateSidewalk(near.road.id,sign)
        if(!path&&(partial||separate||measuredSide(near.road.id,sign))){
          // Wide berms can put the real sidewalk several metres beyond
          // the nominal walking line. Stay strictly on the chosen side.
          const mapped=world.roadAt(u,v,7.31-gap,r=>streetFootway(r)&&Math.abs(r.tx*tx+r.tz*tz)>.897,true)
          if(mapped){
            const dx=mapped.x-X,dz=mapped.z-Z
            if(sign*(dx*tz-dz*tx)>half&&Math.abs(dx*tx+dz*tz)<2.18)path=mapped
          }
        }
        const front=faceAddress&&sign!==facing?-5.14:0
        const tone=front-.102*Math.abs(along-near.t)
        if(path){
          // At a bare roadside the only safe start may be the public
          // walk on the other side. Its OSM line sometimes sits on the
          // kerb itself. Use the same corrected centre as the paving.
          if((separate||noSidewalk(near.road.id,-sign))&&streetFootway(path.road)){
            path=walkingPoint(world,path.x,path.z,path.road.tx,path.road.tz,path.road.half)||path
          }
          test(path.x,path.z,tx,tz,6.53+tone,sign*.161)
        }
        // Keep mapped trail crossings and never use the planted centre
        // of a divided road as an inferred starting verge.
        if(partial||separate||noSidewalk(near.road.id,sign)||plantedMedian(near.road.id,sign))continue
        const footway=flags&(sign>0?256:512)
        if(footway||!path)test(u,v,tx,tz,(footway?5.23:1.13)+tone,sign*.165)
        if(!footway&&!path)test(X+tz*sign*(half+.94),Z-tx*sign*(half+.94),tx,tz,tone,sign*.14)
      }
    }
  }
  if(trail&&(!named||trail.d<near.d+1.3&&Math.hypot(trail.x-near.x,trail.z-near.z)<near.road.half+4)){
    const {tx,tz,len}=trail.road
    for(const d of shifts){
      if(trail.t+d<0||trail.t+d>len)continue
      test(trail.x+tx*d,trail.z+tz*d,tx,tz,4.56-Math.abs(d)*.076)
    }
  }
  if(pose)return pose
  // Sparse paths, reserves and dead ends can have no mapped pavement.
  // Keep the start on dry ground and away from dwellings and kerbside bays.
  const clear=near?gaps(world,x,z,37):clearance
  for(let i=0;i<=62;i++){
    const r=i*1.56
    for(let j=0;j<(r?16:1);j++){
      const a=j*Math.PI/8
      const u=x+r*Math.cos(a),v=z+r*Math.sin(a)
      if(world.terrain(u,v)<=.08||world.blocked(u,v,.48)||occupied?.(u,v)||clear(u,v)<0)continue
      if(sealDistance(world,u,v,1.25)<.25)continue
      return [u,v,r>2?yaw(x-u,z-v):0,.025]
    }
  }
  return [x,z,0,0]
}
