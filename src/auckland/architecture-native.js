import {nativeRoofs as original,nativeRanges as pages} from './architecture-native-data.js'
import {courseRoofs,courseRanges} from './architecture-courses-data.js'
import {exposureRoofs,exposureRanges} from './architecture-exposure-data.js'
import {shapeHash} from './architecture-clearance.js'

// Keep the first survey intact. Additional course measurements change
// only covering and repeat. Reject a different generation of a packed page.
export const nativeRoofs={...exposureRoofs,...courseRoofs,...original}
export const nativeRanges={...pages}
for(const layer of [courseRanges,exposureRanges])for(const [key,extra] of Object.entries(layer)){
  const prior=nativeRanges[key]
  if(!prior)nativeRanges[key]=extra
  else if(prior[0]===extra[0]&&prior[1]===extra[1])nativeRanges[key]=prior.concat(extra.slice(2))
}

// tx,tz is the horizontal constant-height direction, across each sheet.
// Positive pitches are rib spacings in mm, negative ones are tile laps.
// Keep the measured normal-map repeat independent of the physical panel
// width and screw spacing. Reserve a band in U far outside ordinary plans
// for the iron vertex shader. The generator caps the plan diagonal at 67 m,
// leaving over 11 m before either edge of the band, including the eaves.
export function nativeProjection(record,tx,tz,stretch){
  const [mm,axis]=record
  if(mm<0){
    const row=stretch*326/-mm
    return (x,z)=>[x*tx+z*tz,(z*tx-x*tz)*row]
  }
  if(axis!=null){
    tx=Math.cos(axis*.0001)
    tz=Math.sin(axis*.0001)
  }
  const band=(mm-144)*256
  return (x,z)=>[band+(x*tx+z*tz)/.615,(z*tx-x*tz)*stretch/.615]
}

// Applied to top faces only. Keep the archived eaves, walls, solar
// panels, decks and receiver cells intact. Bit 5 is free on a roof.
// Bit 7 already carries a survey direction instead of per-vertex UV.
export function finishNativeRoof(id,first,end,colour,uv){
  const data=nativeRoofs[id]
  if(!data)return
  const [mm,axis,tone]=data
  const u=axis==null?0:Math.round(60*Math.cos(axis*.0001))
  const v=axis==null?0:Math.round(60*Math.sin(axis*.0001))
  for(let k=first;k<end;k++){
    const j=k*4
    if((colour[j+3]&31)!==19)continue
    if(tone!=null){
      colour[j]=tone>>16
      colour[j+1]=tone>>8
      colour[j+2]=tone
    }
    if(mm<0)colour[j+3]|=32
    else if(axis!=null){
      colour[j+3]=147
      uv[2*k]=u
      uv[2*k+1]=v
    }
  }
}

export function finishPackedRoofs(i,j,p,n,size,colour,uv,replaced){
  const list=nativeRanges[i+'_'+j]
  if(!list||n!==list[0]||size!==list[1])return
  for(let k=2;k<list.length;k+=4){
    const id=list[k],first=list[k+1],count=list[k+2],end=first+count
    if(first<0||end>n||replaced?.some(row=>row.first<end&&row.end>first))continue
    if(shapeHash(p,n,first,count)!==list[k+3])continue
    finishNativeRoof(id,first,end,colour,uv)
  }
}
