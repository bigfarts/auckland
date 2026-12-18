import {measuredFronts} from './architecture-survey-fronts-data.js'
import {structureStamp} from './architecture-plan-stamp.js'

// A matching ID alone cannot identify a wall after a footprint revision.
export function registeredFront(r){
  const q=measuredFronts[r[0]]
  if(q&&q.stamp===structureStamp(r))return q
}
