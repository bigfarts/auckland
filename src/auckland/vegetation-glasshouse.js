import {winter} from './vegetation-courts.js'
import {greenhouseFrame,hallSide,walkSide,slab} from './vegetation-glasshouse-plan.js'
import {greenhouseShell} from './vegetation-glasshouse-frame.js'
import {glasshousePool} from './vegetation-glasshouse-basin.js'
import {glasshouseBeds} from './vegetation-glasshouse-beds.js'
import {courtWalk} from './vegetation-glasshouse-walk.js'

export function winterGarden(b,m){
  const side=hallSide(m.id)
  if(side){
    const [x,z,angle]=greenhouseFrame(side)
    b.at(x,slab,z,-angle,()=>{
      greenhouseShell(b)
      if(side<0)glasshousePool(b)
      glasshouseBeds(b,side)
    })
    return true
  }
  const walk=walkSide(m.id)
  if(!walk)return false
  b.at(winter.x,slab,winter.z,-winter.angle,()=>courtWalk(b,walk<0))
  return true
}

