// Public pedestrian levels on the City Campus. Heights are metres NZVD.
import {crossing,hitsEdge} from './university-paths.js'
import './university-quad.js'
import './university-north.js'
import './university-south.js'
import './university-engineering.js'
import './university-steps.js'
export {campusCut,campusGardenClear} from './university-paths.js'
export {openCampus} from './university-cuts.js'
export {campusPaths} from './university-treads.js'

export function campusFloor(x,z,current){
  return crossing(x,z,current)?.y??null
}

export function campusPass(x,z,current=null){
  return !!crossing(x,z,current)?.m.pass
}

export function campusBlocked(x,z,r=.218,current=null){
  return hitsEdge(x,z,r,current)
}
