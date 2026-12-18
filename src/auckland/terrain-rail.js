import {trackNear} from './streetscape-track-grade.js'

// Test a column against the rail formation as well as the roads below.
// Keep the vehicle gauge and the pole-side verge free. A track on a
// separate, higher bridge is outside the proposed vertical interval.
export function pierOnTrack(region,x,z,bottom,top,radius){
  const hit=trackNear(region,x,z,2.08+radius)
  if(!hit)return false
  const y=hit.e.a.y+(hit.e.b.y-hit.e.a.y)*hit.t
  return y<top+.4&&y+6.94>bottom
}
