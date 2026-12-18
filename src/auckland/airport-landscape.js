import {airportPoint,localAirport} from './airport-plan.js'
import {hash} from './world.js'

// Raised objects on these paved areas in the height survey include
// aircraft, boarding bridges, passenger stairs and stands. Preserve the
// trees around the public forecourts and at the inlet margins.
export function airportHardstand(x,z){
  if(x<1070||x>4830||z<15894||z>17952)return false
  const [u,v]=localAirport(x,z)
  if(v>=604&&v<962)return u> -1948&&u<1784
  if(v>=962||u< -776||u>1303)return false
  if(u< -337)return v> -85
  if(u< -111)return v>154
  if(u<303)return v>286
  if(u<686)return v>476
  if(u<824)return v>312
  return u>1198&&v>311&&v<533
}

// Mature pōhutukawa moved into the new public plaza. Approximate tree
// wells follow the published Isthmus landscape plan, omitting clashes
// with the as-built sheltered links. The ordinary crown renderer carries
// all 21 trees through the survey worker and the distant tree layer.
// www.nzila.co.nz/showcase/auckland-airport-transport-hub-01
export const pohutukawa=[
  [-87.02,-62.06,7.34,3.99],[-91.79,-45.77,8.83,4.47],[-96.31,-31.51,7.97,4.46],
  [-98.41,13.72,8.1,4.54],[-55.06,-57.22,7.33,3.97],[-47.69,-29.91,8.74,4.12],
  [-46.02,20.39,6.93,3.71],[-54.61,37.06,7.83,4.16],[-46.71,66.49,6.77,3.97],
  [-55.82,79.72,8.46,4.233],[-83.94,67.31,7.64,3.973],[-30,80.31,7.941,3.63],
  [-14.24,94.26,7.82,4.28],[29.15,95.36,8.66,4.361],[53.26,95.86,9.17,4.649],
  [76.51,94.81,8.16,4.49],[94.72,96.91,7.36,3.983],[137.91,93.94,7.21,4.278],
  [165.82,92.81,8.37,4.715],[196.43,93.12,7.561,4.214],[227.91,72.73,8.03,4.361]
]

export function* airportTrees(site,r){
  const b=site.block
  if(Math.abs(b.cx-2792)>r+216||Math.abs(b.cz-16402)>r+149)return
  for(const [u,v,h,rx] of pohutukawa){
    const [x,z]=airportPoint(u,v)
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const key=hash(x,z,8932)
    const t={x,z,y:b.ground(x,z)+.184,h,rx,rz:rx*(.857+.019*(key%9)),
      key,dx:0,dz:0,form:key%3?'coast':'rock',deck:true,reference:true,light:10.34}
    site.reserve(t)
    yield t
  }
}

