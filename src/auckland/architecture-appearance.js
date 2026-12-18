import {nativeRoofs} from './architecture-native-data.js'
import {paints,mixed,ribs} from './architecture-appearance-data.js'

// RGB values are unlit survey inputs in the same space as m.r[5].
// No cladding, trim or colour is inferred from use, age or neighbourhood.
const records=new Map(),level=new Map()
function unpack(row){
  const result={}
  if(row){
    const [roof,wall,cover,finish,spacing]=row
    if(roof!=null)result.roof=roof
    if(wall!=null)result.wall=wall
    if(cover)result.cover=cover
    if(finish)result.finish=finish
    if(spacing)result.spacing=spacing
  }
  return result
}

// slope is rise/run. Optional spacing is in metres across sheet ribs or
// along the roof plane between successive rows of tiles. Treat the
// returned record as read-only. Missing properties carry no evidence.
export function appearanceFor(fid,slope){
  if(!Number.isSafeInteger(fid))return
  const record=paints[fid],bands=mixed[fid]
  const native=record||bands?null:nativeRoofs[fid]
  if(!record&&!bands&&!native)return
  let q=records.get(fid)
  if(!q){
    q=unpack(record)
    if(native){
      q.cover=native[0]<0?'tile':'iron'
      q.spacing=Math.abs(native[0])*.001
      if(native[2]!=null)q.roof=native[2]
    }
    if(bands){
      const [pitch,low,lowRGB,high,highRGB,lowSpacing,highSpacing]=bands
      q.flat={...q,cover:low,roof:lowRGB}
      q.steep={...unpack(record),cover:high,roof:highRGB}
      if(lowSpacing)q.flat.spacing=lowSpacing
      if(highSpacing)q.steep.spacing=highSpacing
      q.pitch=pitch
    }
    records.set(fid,q)
  }
  if(!Number.isFinite(slope))return q
  const face=bands?(slope<q.pitch?q.flat:q.steep):q
  // Preserve the actual plane orientation on slopes. Below 7% measured
  // rise, use a coherent optical axis where a flat sheet was sampled.
  const across=native?.[1]!=null?native[1]*.0001:ribs[fid]
  if(face.cover==='iron'&&slope>=0&&slope<.07&&across!=null){
    if(!level.has(fid))level.set(fid,{...face,across})
    return level.get(fid)
  }
  return face
}

// Keep the world-space signature for the survey-facet callback. The
// current mixed roofs separate on pitch alone, so unknown coordinates
// do not cause a flat section to inherit its neighbour's tile material.
export function coverFor(fid,x,z,y,slope){
  return appearanceFor(fid,slope)?.cover
}
