import {airportFrame} from './airport-frame.js'
import {plazaGardens} from './airport-gardens.js'
import {hubDetails} from './airport-concourse.js'

// Street furniture and plantings are streamed in their own walking blocks.
export function airportDetails(b){
  let active
  const frame=()=>active??=airportFrame(b)
  plazaGardens(b,frame)
  hubDetails(b,frame)
}

