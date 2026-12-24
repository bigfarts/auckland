// Rectangular shop sections. The original ring includes all or part
// of a verandah. The upper roof falls away from its street parapet.
// Auckland 2024 LiDAR, Regional Software Holdings Limited, and NZ
// Building Outlines via LINZ (CC BY 4.0). Source checks in shop-plates.md.
import {eaveStamp} from './architecture-eaves.js'

// Original signed packed span and matching street record. A stale
// material may change independently. A changed roof plan cannot.
export const shopSpans={
  '-1_0':[265315,348513,[48118,158,4736895,[3977988,[5995,5046,6066,5142,5986,5201,5915,5105],298,30,65,9471362,4,1,1,'',[],[],[214,-51,36,-46,13,77,-95,37,-56,22,100]]]],
  '-1_2':[267558,351090,[117692,66,545572409,[3967222,[9019,11546,8780,11478,8836,11277,9075,11344],501,32,85,11112586,4,1,1]]],
  '-1_3':[290209,384105,[210530,22,2261489794,[4032728,[8351,1371,8240,1338,8254,1291,8365,1322],473,75,75,12566718,4,2,0]]]
}
const sections={
  3977988:{stamp:2886341244,edge:1,inset:4.65,depth:7.30,crest:6.51,eave:5.92,canopy:3.36,reach:4.65},
  3967222:{stamp:1068501134,edge:1,inset:.94,depth:14.12,crest:8.41,eave:6.88,canopy:3.77,reach:2.55,wing:3.45},
  4032728:{stamp:2800217356,edge:1,inset:1.34,depth:10.18,crest:7.54,eave:6.75,canopy:3.15,reach:2.55}
}
for(const [,,[,,,r]] of Object.values(shopSpans)){
  const q=sections[r[0]]
  q.base=r[2]*.1
  q.levels=2
  q.pitch=(q.crest-q.eave)/q.depth
  q.roof=r[12]
  q.tint=r[5]
}
export function shopSection(r){
  const q=sections[r[0]]
  if(!q||eaveStamp(r)!==q.stamp||r[9]||r[10]?.length||r[11]?.length||
    r[13]?.length||r[14]?.length)return
  if(q.roof?q.roof.length!==r[12]?.length||q.roof.some((x,i)=>r[12][i]!==x):r[12]?.length)return
  return q
}
