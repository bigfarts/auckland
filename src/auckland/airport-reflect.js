import {localAirport,intBays,domBays} from './airport-plan.js'

// The reflection pass is dormant in dry weather until the camera is in
// a hall or just outside a glazed entrance. Cull in camera coordinates
// before converting to the regional survey beside the two terminals.
export function nearAirportFloor(x,y,z,toRegion){
  if(!toRegion||y< -51||y> -39||x< -3812||x> -2932||z<16312||z>16883)return false
  const [u,v]=localAirport(...toRegion(x,z))
  const bays=v<210?intBays:domBays
  for(const bay of bays){
    const [t,d]=bay.near(u,v)
    if(t> -1.8&&t<bay.length+1.8&&d> -7.2&&d<bay.depth)return true
  }
  return false
}
