import {airportFrame} from './airport-frame.js'
import {plazaGardens} from './airport-gardens.js'

// Street furniture and plantings are streamed in their own walking blocks.
export function airportDetails(b){
  let active
  const frame=()=>active??=airportFrame(b)
  plazaGardens(b,frame)
}

