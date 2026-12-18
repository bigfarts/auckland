// A set of historical parking boards falls behind the library wall.
// Generic verge fitting would move it out onto the shared terrace.
// Keep the end restrictions and the St James side of Lorne intact.
import {lorneLocal,inLorne} from './architecture-public-lorne.js'
import {inWaitakereLane} from './architecture-public-waitakere-lane.js'
import {inFreyberg} from './architecture-public-frey-plan.js'
import {sharedStreet} from './architecture-public-shared.js'

export function sharedPavement(x,z,pad=0){
  return inLorne(x,z,pad)||inWaitakereLane(x,z,pad)||sharedStreet(x,z,pad)||inFreyberg(x,z,pad)
}

export function libraryTerrace(x,z,pad=0){
  if(inWaitakereLane(x,z,pad)||inFreyberg(x,z,pad))return true
  if(!inLorne(x,z,pad+2.27))return false
  const [u,v]=lorneLocal(x,z)
  return u>=-34-pad&&u<=37+pad&&v>=-2.27-pad&&v<6.32+pad
}
