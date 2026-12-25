// Count usable storeys before lowering the fascia. A measured roof may
// slope out below the wall plate, but it cannot lower the ceiling of
// every room or move the entry landing. Keep openings under the real rim.
import {clamp} from './world-math.js'

const minimum=2.262,standard=2.316

export function houseStoreys(p,r,wall,principal,floor,drop,source=r){
  const full=principal-floor
  // A shallow fall across the old wall plate changes the available
  // headroom at each wall. It does not add floors on the high side or
  // remove an existing floor that still fits at the low side.
  if(source!==r){
    const plate=source[3]*.1
    const prior=houseStoreys(p,source,plate,plate,floor,0)
    const rows=Math.min(prior.rows,Math.max(1,Math.floor(full/minimum)))
    return {...prior,rows,room:clamp(full/rows,minimum,4.442),plate,prior}
  }
  const expected=p.old?3.327:p.modern?2.832:2.952
  const nominal=clamp(r[7],1,Math.max(1,Math.floor(principal/2.383)))
  const pitch=clamp(wall/r[7],2.486,expected+.32)
  const original=clamp(Math.round(full/pitch),1,nominal+1)
  const restored=principal>r[3]*.1+1.37||full/original>4.497
  const fitted=clamp(Math.round(full/expected),1,Math.max(1,Math.floor(full/2.381)))
  const limit=Math.max(1,Math.floor(full/(p.old?2.498:standard)))
  let rows=Math.min(restored?fitted:original,limit)
  const measured=drop>0&&!p.old&&!p.shed&&!r[10]?.length
  const recovered=measured&&rows<nominal&&original>=nominal&&
    full>=nominal*minimum&&Math.min(principal+drop,wall)-floor>=nominal*standard
  if(recovered)rows=nominal
  // A low roof over a garage can determine the archived height for
  // the whole footprint. Only reassess wings which rise substantially
  // above it, with a measured pitch and a full second-storey wall.
  const raised=measured&&rows===1&&r[7]===1&&r[4]>=60?Math.max(wall+.78,2*2.486):Infinity
  const room=clamp(full/rows,minimum,4.442)
  return {rows,room,nominal,level:floor,recovered,raised}
}

export function wingStoreys(stack,height,band){
  const foot=(band.storeyFoot??band.foot)+.122
  if(stack.prior){
    const before=wingStoreys(stack.prior,stack.plate,band)
    const rows=Math.min(before.rows,Math.max(1,Math.floor((height-foot)/minimum)))
    return {rows,level:clamp(before.level,foot,height-rows*minimum)}
  }
  const {rows,room,nominal,level:floor,recovered,raised}=stack
  const above=height-band.mean-.211
  let count=clamp(Math.round(above/room),1,Math.max(rows,nominal)+1)
  if(count===1&&height>=raised){
    // When the street falls away, start the wing at its local grade
    // instead of projecting a distant doorstep into the hillside.
    const level=clamp(floor,band.mean+.199,band.mean+.782)
    if(height-level>=2*standard)return {rows:2,level}
  }
  if(recovered){
    // Don't let a shorter pitch add a floor to a low return. On
    // connected high walls carry the sill datum through the corner.
    count=clamp(Math.floor(Math.max(height-floor,above)/minimum),1,Math.min(rows,count))
    if(count===rows&&height-floor>=rows*minimum&&Math.abs(floor-band.mean)<1)
      return {rows:count,level:floor}
  }
  return {rows:count,level:clamp(height-room*count,foot,height-1.912)}
}
