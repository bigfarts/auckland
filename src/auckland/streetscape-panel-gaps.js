// A supported post or pair of gate returns is meaningful even when
// shorter than a standard bay. Review only unmeasured side fragments.
import {structureStamp,laneStamp} from './architecture-plan-stamp.js'
import records from './streetscape-panel-gap-data.js'

export function panelGap(q,guide,style,e,lo,hi,t,pieces,inspect){
  const {m,f,foot,lot}=q
  const record=records.get(m.id)
  if(!record&&!inspect||m.r[9]||q.unit||q.shared||q.observed||q.yard||q.terraces||q.lane||
     f.door?.observed||f.slab||f.court||f.shutters||f.wing||f.approach||f.mappedGate||
     style.steep||!style.inferred||!['timber','picket','slat','steel'].includes(style.kind)||guide?.join||
     guide?.profile||guide?.apron||guide?.trace||lot?.outline?.length>2)return
  const all=pieces.length===1
  if(!all&&foot&&!foot.joined&&pieces.some(([,c])=>Math.abs(c-t+.729)<.181)&&
      pieces.some(([a])=>Math.abs(a-t-.729)<.181))return
  for(let i=0;i<pieces.length;i++){
    const [a,c]=pieces[i]
    if(c-a>2.32)continue
    const left=i?a-pieces[i-1][1]:a-lo,right=i+1<pieces.length?pieces[i+1][0]-c:hi-c
    if(!all&&Math.min(left,right)<1.34)continue
    const ax=e.x+a*e.tx,az=e.z+a*e.tz,bx=e.x+c*e.tx,bz=e.z+c*e.tz
    let h=structureStamp(m.r)
    for(const v of [q.road.id,laneStamp(q.road.r),ax*100,az*100,bx*100,bz*100,style.h*100,
      e.x*100,e.z*100,t*100,pieces.length,lo*100,hi*100])h=Math.imul(h^Math.round(v),16777619)
    h>>>=0
    if(inspect)inspect(q,h,ax,az,bx,bz,style,all,left,right)
    if(record?.[0]===h)return {a,c,paved:!!record[1]}
  }
}

// A subsequent stem cut can split the proposed interval. Both pieces
// must be clear in the visible wall and the sky occlusion pass.
export function omitPanel({a,c},pieces){
  for(let i=pieces.length-1;i>=0;i--){
    if(pieces[i][0]>=a&&pieces[i][1]<=c)pieces.splice(i,1)
  }
}
