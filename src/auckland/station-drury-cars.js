// Parked commuter traffic is illustrative. Use the ordinary instance
// renderer and four-contact-point support. Reserve all mobility and
// motorcycle bays; the compact and medium models fit the tapered rows.
import {bayCorners,druryBays,druryLotAt} from './station-drury-bays.js'
import {lotPoint} from './station-drury-grade.js'
import {bayPose} from './parking-bay.js'
import {hash,noise} from './world.js'

const models=[0,4,2,5,0,2,4,3,2,5,4,0,3,2]
const pages=new WeakMap()
export function druryFrame(s,p){
  const ring=[]
  for(const [u,v] of bayCorners(p)){
    const [x,z]=lotPoint(u,v)
    ring.push(10*(x-s.x),10*(z-s.z))
  }
  ring.push(ring[0],ring[1])
  return ring
}
function spaces(s){
  const list=[]
  for(const p of druryBays()){
    if(p.use!=='car')continue
    // A little more demand at the station end, thinning towards the
    // far side. Keep some empty banks as well as isolated openings.
    const chance=.762-.0028*p.a-.0011*p.b
    if(noise(p.x,p.z,393691)>chance)continue
    const id=hash(p.x,p.z,68114)
    const kind=models[id%models.length],reverse=id%37<10
    const small=kind===3?128:0
    // Put the bumpers 18 cm farther from the raised bed using the
    // normal 14 mm placement increments from the occupancy decoder.
    const offset=p.road===1546506147?0:-13
    const code=(kind+1)|(reverse?8:0)|small|(offset<<8)
    const pose=bayPose(s,druryFrame(s,p),code)
    list.push(pose)
  }
  pages.set(s,list)
  return list
}
export function* druryParked(b){
  const s=druryLotAt(b)
  if(!s)return
  for(const pose of pages.get(s)||spaces(s))if(b.covers(pose.x,pose.z))yield pose
}
