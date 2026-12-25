import {pitchStamp} from './architecture-hips.js'
import {applyPitch} from './architecture-primary.js'
import {facetPages} from './architecture-facet-data.js'

// The paired skyline row has its own facade and colour encoding.
// Retain the old envelope for entrance, finish and period selection
// just as on the previously registered intersecting ridges.
export function applyFacets(i,j,rows,page=facetPages[i+'_'+j]){
  if(!page)return
  const byID=new Map(rows.map(r=>[r[0],r]))
  for(let k=2;k<page.length;k++){
    const [,,,source,stamp]=page[k],r=byID.get(source[0])
    if(!r||r[9]||r[10]?.length||r[11]?.length||r[14]?.length||r[15]===false||pitchStamp(r)!==stamp)continue
    applyPitch(r,{stamp,wall:source[3],peak:source[4],pitch:source[12],connected:r[6]===source[6]})
    r[6]=source[6]
    r[7]=source[7]
    r[8]=source[8]
  }
}
