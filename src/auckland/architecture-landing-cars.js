import {bankSite,places,spaceRing} from './architecture-landing-bays.js'
import {occupancy,rows} from './architecture-landing-bay-data.js'
import {bayPose} from './parking-bay.js'

const pages=new WeakMap()
export function* bankParked(b){
  const s=bankSite(b)
  if(!s)return
  if(!pages.has(s)){
    const packed=atob(occupancy),poses=[]
    let i=0
    for(const place of places(rows)){
      const code=packed.charCodeAt(i++)
      if(code)poses.push(bayPose(s,spaceRing(s,place),code))
    }
    pages.set(s,poses)
  }
  for(const pose of pages.get(s))if(b.covers(pose.x,pose.z))yield pose
}
