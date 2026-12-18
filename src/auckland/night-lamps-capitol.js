import {capitol,capitolPoint,festoonSpan} from './architecture-public-capitol-plan.js'

// One volume follows both Capitol survey polygons, a second follows
// the canopy over Dominion Road. The same frame defines both fixtures.
const base=49.61
const half=(capitol.right-capitol.left)/2
const shift=(capitol.left+capitol.right)/2-capitol.centre
export function theatreWash(site){
  const {c,s,centre,front}=capitol
  const angle=-Math.atan2(s,c)
  site(...capitolPoint(centre,front),base,angle,15,2*(half+Math.abs(shift)+.241),14.69,14.8)
  const {start,step,count,span}=festoonSpan
  const row=start+.5*step*(count-1),mid=festoonSpan.v+.5*span
  site(...capitolPoint(row,mid),49.318,angle,16,step*count+13.18,3.724,span+.694)
}
