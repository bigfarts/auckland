import {readCellFaces} from './architecture-cell-facets.js'
import {markEntryPage} from './architecture-entry-facets.js'
import {extendedFaces} from './architecture-extended-data.js'
import {entryFaces} from './architecture-entry-facets-data.js'

export const extraFaces={...entryFaces}
export {extendedFaces}

// Later fits include hips and plans with a return. They retain the
// original facade datum and the existing stair and doorway layout.
export function extendedFacetPage(i,j){
  return markEntryPage(readCellFaces(extendedFaces[i+'_'+j]))
}

export function extraFacetPage(i,j){
  return markEntryPage(readCellFaces(extraFaces[i+'_'+j]))
}
