import {readCellFaces} from './architecture-cell-facets.js'
import {markEntryPage} from './architecture-entry-facets.js'
import {entryFaces} from './architecture-entry-facets-data.js'

export const extraFaces={...entryFaces}

export function extraFacetPage(i,j){
  return markEntryPage(readCellFaces(extraFaces[i+'_'+j]))
}
