// A detailed Auckland ground patch contains two surfaces, asphalt at
// grade and the surrounding parcel 132 mm higher. Their shared border
// against a single surveyed ridge must use one elevation. Consult the
// same resident-page map as the ridge fragment shader. Interior kerbs
// and boundaries between two detailed patches retain both heights.
import {cellOf,keyOf} from './archive.js'
import {coarseHeights} from './ridge-mesh.js'

// Only the shortest relief radius (435 m on the compact profile)
// morphs to the distant terrain within reach of a detailed ground
// patch. Encode its offset in units of 1/256 m to fit one short.
export function edgeOffsets(horizon,chunk,data){
  if(!horizon?.ridge||horizon.ridge>632)return
  const {x,z}=chunk,[i,j]=cellOf(x,z)
  const sheet=horizon.near.get(keyOf(i,j))?.terrain.geometry.attributes.position.array
  const {positions:p,raised}=data
  const coarse=sheet&&coarseHeights(p,x-1200*i,z-1200*j,sheet)
  const delta=new Int16Array(raised.length)
  for(let k=0;k<delta.length;k++){
    const d=coarse?coarse[k]-p[3*k+1]:-.132*raised[k]
    delta[k]=Math.max(-32768,Math.min(32767,Math.round(d*256)))
  }
  return delta
}
