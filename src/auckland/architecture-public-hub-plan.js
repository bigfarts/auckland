// Long axis south, u east across the stair, v south along the garden
// facade, heights above 33 m NZVD2016. Use the very same noses in both
// meshes and walking queries, including the turn to the upper door.
import {publicRoofPlan} from './architecture-public-roofs.js'
const a=.022,c=Math.cos(a),s=Math.sin(a)
export const hub={x:-1146.565,z:2700.24,y:33,a,c,s,toe:-3.742,going:.276,
  count:17,first:.095,rise:.171,outer:-11.633,inner:-10.02,end:2.612}
export function activeHub(world){
  const r=world?.at?.(hub.x,hub.z)?.b?.find(q=>q[0]===3969248)
  return r&&publicRoofPlan(r)?.hub
}
export function hubFloor(x,z,world){
  if(x< -1151||x> -1143||z<2688||z>2691)return
  const u=(x-hub.x)*c+(z-hub.z)*s,v=(z-hub.z)*c-(x-hub.x)*s
  if(v<hub.outer||v>hub.inner||u<hub.toe||u>hub.end)return
  if(!activeHub(world))return
  return hub.y+hub.first+hub.rise*Math.min(hub.count,Math.floor((u-hub.toe)/hub.going))
}
