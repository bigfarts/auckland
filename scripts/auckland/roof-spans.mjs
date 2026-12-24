import {oldTerraces} from '../../src/auckland/architecture-attached-far.js'
import {oldRoofLevels} from '../../src/auckland/roof-levels.js'
import {oldHalls} from '../../src/auckland/architecture-hall-far.js'
import {oldOutbuilding} from '../../src/auckland/architecture-shed-far.js'
import {serviceOutlook} from '../../src/auckland/architecture-service-far.js'
import {oldFickling} from '../../src/auckland/architecture-link-fickling.js'
import {oldFolds} from '../../src/auckland/architecture-fold-plan.js'
import {pakurangaRanges} from '../../src/auckland/terrain-pakuranga-survey.js'
import {stationRanges} from '../../src/auckland/outlook-station-ranges.js'
import {oldEnvelopes} from '../../src/auckland/architecture-recovery-far.js'
import {registeredBuildings} from '../../src/auckland/architecture-registration.js'
import {shapeHash,obsoleteShapes} from '../../src/auckland/architecture-clearance.js'

export function previous(i,j,p,n,size){
  const first=oldTerraces(i,j,p,n,size,oldEnvelopes(i,j,p,n))
  const halls=oldHalls(i,j,p,n,size,oldRoofLevels(i,j,p,n,size,first))
  const sheds=serviceOutlook(i,j,p,n,size,oldOutbuilding(i,j,p,n,size,halls))
  const folded=oldFolds(i,j,p,n,size,oldFickling(i,j,p,n,size,sheds))
  const roofs=registeredBuildings(i,j,p,n,size,folded)
  const cleared=pakurangaRanges(i,j,p,n,size,obsoleteShapes(i,j,p,n,size,roofs),shapeHash)
  return stationRanges(i,j,p,n,size,cleared)||[]
}
