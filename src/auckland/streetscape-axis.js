// Extra measurements at homes where the walking solver has no straight
// parcel guide. A change of owner, approach, metre position or direction
// invalidates the individual measurement, never a neighbouring property.
import pages from './streetscape-axis-data.js'

const decoded=new WeakMap()
function positions(tile){
  const source=pages[tile.i+'_'+tile.j]
  if(!source)return
  if(decoded.has(tile))return decoded.get(tile)
  const raw=atob(source),rows=new Map(),read=i=>raw.charCodeAt(i)
  if(raw.length%7)return
  for(let i=0;i<raw.length;i+=7){
    const stamp=read(i)|read(i+1)<<8|read(i+2)<<16|read(i+3)<<24
    if(rows.has(stamp))return
    rows.set(stamp,read(i+4)|read(i+5)<<8|read(i+6)<<16)
  }
  decoded.set(tile,rows)
  return rows
}

const registered=new WeakMap()
export function axisGuide(q){
  if(q.lot||q.unit||q.observed)return
  if(registered.has(q))return registered.get(q)
  registered.set(q,undefined)
  const rows=positions(q.m.s)
  if(!rows)return
  const ax=q.x+q.nx*q.rim,az=q.z+q.nz*q.rim,tx=-q.nz,tz=q.nx
  let stamp=2166136261
  for(const value of [q.m.id,q.road.id,Math.round(ax*1e4),Math.round(az*1e4),Math.round(tx*1e4),Math.round(tz*1e4)])
    stamp=Math.imul(stamp^value,16777619)
  const row=rows.get(stamp)
  if(row===undefined)return
  const a=((row&255)-128)/8,b=((row>>8&255)-128)/8,hint=row>>>16
  if(hint>1&&((hint&63)<14||(hint&63)>55))return
  if(hint!==1&&(Math.abs(a-b)<4.5||Math.max(Math.abs(a),Math.abs(b))>11.78))return
  // Reversed endpoints indicate a pale vertical screen confirmed
  // independently in a street photograph. Height still comes from LiDAR.
  const profile={hint,open:hint===1,pale:a>b,runs:hint===1?[]:[[Math.min(a,b),Math.max(a,b)]]}
  const guide={ax,az,tx,tz,profile}
  registered.set(q,guide)
  return guide
}
