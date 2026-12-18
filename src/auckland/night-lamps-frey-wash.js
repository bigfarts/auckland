import {frey,freyPoint} from './architecture-public-frey-plan.js'
import {freyLedges,freySlot,grassLamps} from './night-lamps-frey.js'

// The first two rows lie over the public portico. Only three bays
// continue through the entrance to the narrower community room.
export const hallRows=[
  {u:[-24.519,-21.342,-17.102,-12.862,-9.689],v:[1.667,-1.396],y:16.213,radius:.147},
  {u:[-21.342,-17.102,-12.862],v:[-4.654,-7.231],y:16.213,radius:.147}
]
const x0=-17.102,y0=12.363
const yaw=-Math.atan2(frey.s,frey.c)
export function freyWash(site){
  function linear([[a,b],[c,d],y],kind){
    const mid=freyPoint(.5*(a+c),.5*(b+d))
    const width=Math.hypot(c-a,d-b)
    site(...mid,y-.423,yaw+Math.atan2(b-d,c-a),kind,width+2.114,1.528,2.534)
  }
  for(const row of freyLedges)linear(row,17)
  linear(freySlot,18)
  for(const [x,z,y,a] of grassLamps)
    site(...freyPoint(x,z),y-.164,yaw+a,20,3.268,3.194,5.814)
  site(...freyPoint(x0,0),y0,yaw,19,21.108,4.147,18.512)
}
