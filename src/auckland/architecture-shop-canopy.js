// An awning can project from an ordinary wall even where no part of
// the footprint needs to be set back. Keep the glazing and public
// entrance on that wall. Only the soffit, fascia and lighting move.
import {eaveStamp} from './architecture-eaves.js'
import {shopCanopies} from './architecture-shop-canopy-data.js'

export function fitShopCanopies(m,lines,fronts,surveyed){
  const record=shopCanopies.get(m.id)
  if(!record||m.r[10]?.length||m.r[11]?.length||eaveStamp(m.r)!==record[0])return
  for(let i=1;i<record.length;i+=6){
    const e=lines[record[i]],a=fronts.get(e)
    // A later wall inset, a different kerb or an explicit pavement
    // survey supersedes this comparison against the old exterior.
    if(!a?.retail||surveyed&&surveyed.has(e)||a.depth!=null||a.clear<2.29||
      Math.abs(e.cx*10-record[i+1])>.501||Math.abs(e.cz*10-record[i+2])>.501||
      Math.abs(e.w*10-record[i+3])>.501)continue
    const reach=record[i+4]*.1,top=record[i+5]*.1
    if(reach>a.clear)continue
    a.depth=reach
    if(!top)continue
    // The upper edge is observed. Allow a shallow fascia and a clear
    // transom over the highest threshold on a sloping pavement.
    const grade=Math.max(...a.units.map(u=>u.grade))-m.r[2]*.1
    if(top-grade>=2.9){
      a.thickness=Math.min(.485,(top-grade)*.119)
      a.head=top-a.thickness
    }
  }
}
