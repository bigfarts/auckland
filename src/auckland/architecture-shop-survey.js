// Front wall and cover observations on previously domestic and shed
// plans. See scripts/auckland/shop-survey.md. © OpenStreetMap contributors,
// Auckland Council and LINZ. The old title verifies identity only.
// ID, plan, kind, eave, peak, floors, shape, title, edge, wall inset,
// canopy projection, canopy elevation over base (all dm), [x,z,display].
import {structureStamp} from './architecture-plan-stamp.js'

const measured=[
  [4032730,2654982412,9,39,58,1,2,"",1,9,24,34,[[-369.5,3723.8,3]]],
  [4032731,3157689625,9,39,57,1,2,"",1,9,24,34,[[-366.2,3720.9,0]]],
  [4032732,3606783957,9,39,57,1,2,"",1,9,24,33,[[-367.1,3715.3,3]]],
  [3765459,3893268489,9,46,58,1,3,"",3,7,31,36,[[-4808.9,4131.4,0]]],
  [3765460,2190939615,9,42,59,1,2,"",3,7,31,36,[[-4804.9,4132.5,0]]],
  [4007445,724053391,1,68,77,2,2,"",4,0,24,35,[[79.7,2120.4,0]]],
  [4007448,38311670,1,70,80,2,2,"",6,14,16,35,[[82.0,2112.6,4]]],
  [3818519,2226501789,1,51,81,2,1,"",3,0,21,26,[[1663.8,-25005.5,3]]],
  [3818522,2159090666,1,32,32,1,0,"",0,0,0,0,[[1640.8,-24991.8,12]]],
  [5359636,132645065,2,64,76,2,2,"",3,0,34,34,[[12604.6,38440.9,5],[12612.4,38442.6,14]]],
  [-159210640401,2275313166,2,68,85,2,1,"",0,0,0,0,[[-5632.2,-27083.8,3],[-5621.0,-27082.3,0]]],
  [-1348635923,2512312525,9,29,29,1,0,"",0,0,0,0,[[-12125.5,-4156.4,3]]],
  [-1187972439,3962145417,9,24,36,1,3,"",0,0,0,0,[[23171.0,-7855.9,3]]],
  [3739716,2338769310,9,26,26,1,0,"",1,0,0,0,[[-17648,-9486.8,12]]],
  [-713210238,147763827,9,31,31,1,0,"Bean n Gone",2,0,0,0,[[-705,-12127.9,2]]],
  [4187879,2581432431,1,34,49,1,2,"",13,11,18,26,[[15107.0,20626.9,1]]],
  [3865836,47836499,1,38,38,1,0,"",4,0,0,0,[[-2843.4,-15579.6,1]]],
]

const byId=new Map()
for(const [id,stamp,kind,wall,top,n,shape,title,edge,setback,reach,deck,tenants]of measured){
  // An interior type can be supported even if the sign is unknown.
  const use=['retail','','',...tenants.map(([x,z,stock])=>[x,z,'',stock])]
  byId.set(id,{id,stamp,kind,wall,top,n,shape,title,edge,inset:setback*.1,depth:reach*.1,deck:deck*.1,use})
}

export function shopSurvey(r){
  const q=byId.get(r[0])
  if(q&&q.kind===r[6]&&q.wall===r[3]&&q.top===r[4]&&q.n===r[7]&&q.shape===r[8]&&
      (r[9]||'')===q.title&&!r[10]?.length&&!r[11]?.length&&!r[13]?.length&&
      !r[14]?.length&&q.stamp===structureStamp(r))return q
}

export const observedShops=()=>byId.values()
