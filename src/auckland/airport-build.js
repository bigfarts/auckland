import {airportFrame} from './airport-frame.js'
import {airportDetails} from './airport-details.js'
import {aircraft,civilianAircraft} from './airport-aircraft.js'
import {standObjects} from './airport-apron.js'
import {airportParking} from './airport-lots.js'
import {apronLighting,fieldLights} from './airport-lighting.js'
import {airportPoint,withinAirport,internationalID,domesticID,hubID,novotelID,pullmanID,newPierID,canopyIDs,roofs,intBays,domBays} from './airport-plan.js'
import {international,domestic,concourse} from './airport-terminal.js'
import {newPier} from './airport-works.js'
import {transportHub,novotel,pullman} from './airport-hub.js'
import {pathRoof,boardingBridges,passengerBridge,canopyParking} from './airport-links.js'

export function airportBuilding(b,m){
  switch(m.id){
    case internationalID: international(airportFrame(b));break
    case domesticID: domestic(airportFrame(b));break
    case hubID: transportHub(airportFrame(b));break
    case pullmanID: pullman(airportFrame(b),m);break
    case novotelID: novotel(airportFrame(b));break
    case newPierID: newPier(airportFrame(b));break
    case 4145818: canopyParking(airportFrame(b));break
    default:return canopyIDs.has(m.id)
  }
  return true
}

// Use the very same sixty-metre ownership cells as the outlying town
// shell. Long roof spans and vehicles each have exactly one owner.
function scenery(b,owns){
  let active
  const frame=()=>active??=airportFrame(b)
  // A survey record can span 800 metres. A bay's glazing, lights and
  // adjoining pavement belong to the block where its door stands.
  for(const bays of [intBays,domBays])for(const bay of bays){
    if(owns(...airportPoint(...bay.at(bay.length*.5,1.6))))
      concourse(frame(),bays,bays===intBays,bay)
  }
  for(const [i,plane]of aircraft.entries())if(owns(plane.x,plane.z)){
    civilianAircraft(frame(),plane)
    standObjects(frame(),plane,i)
  }
  for(const p of roofs){
    if(owns(...airportPoint((p[0]+p[2])*.5,(p[1]+p[3])*.5)))pathRoof(frame(),p)
  }
  for(const p of boardingBridges){
    if(owns(...airportPoint(p[0],p[1])))passengerBridge(frame(),p)
  }
  airportParking(frame,owns)
  apronLighting(frame,owns)
  if(b.level!==3)fieldLights(b,frame)
}

export function airportObjects(b){
  if(!withinAirport(b.cx,b.cz,b.size*.5))return
  scenery(b,(x,z)=>b.covers(x,z))
  airportDetails(b)
}
export function airportOutlook(b,i,j,buildings){
  if(j!==13||i<1||i>3||buildings.some(r=>r[0]===internationalID||r[0]===4145824))return
  scenery(b,(x,z)=>{
    if(Math.floor(x/1200)!==i)return false
    b.cell(x,z)
    return true
  })
}
