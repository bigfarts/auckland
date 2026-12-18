// New Lynn's concourse, island platform and Hētana entrance are part
// of the rail trench. Several separate footprints cross the opening.
import {nearLynn,originX,originZ,azimuth,lynnLocal} from './streetscape-lynn.js'
import {civilWorks} from './streetscape-lynn-structure.js'
import {facilities} from './streetscape-lynn-platform.js'
import {hall} from './streetscape-lynn-hall.js'
const footprints=new Set([-1221674363,3686981,3687315,-931360678,-159264474136])
export function stationPart(id){return footprints.has(id)}
export function newLynn(b,m){
  return stationPart(m.id)
}

export function station(b){
  if(!nearLynn(b.cx,b.cz,b.size*.5+2))return
  const [u,v]=lynnLocal(b.cx,b.cz),r=b.size*.701+6
  if(u< -484-r||u>404+r||v< -51-r||v>1+r)return
  b.at(originX,0,originZ,azimuth,()=>{
    civilWorks(b)
    if(u> -261-r&&u< -153+r)hall(b)
    if(u> -228-r&&u<31+r)facilities(b)
  })
}
