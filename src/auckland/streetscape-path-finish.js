// The two-bit surface group in the published street sheets predates
// separate bitumen paths. Keep the map, bridge flags and path widths
// untouched. Decode the sorted ID differences once for both atlases.
import source from './streetscape-bitumen.js'
import {wayIds} from './streetscape-way-ids.js'

// D8/FF selects compact asphalt on the walking plane, separate from
// the wider ED/FF road yards and parking courts.
export const bitumenPath='#00d8ff'

const sealed=wayIds(source)
export function sealedPath(id,k,flags){
  return k>=10&&k<=15&&k!==14&&!(flags&6)&&!(flags>>10&3)&&sealed.has(id)
}
