// Ngāpipi Road, Ōrākei. Align each seaward platform to the same short
// wall as the shed. Survey sources, tide and limits in boatsheds.md.
import {corners} from './architecture-rings.js'
import {pathBounds} from './world-math.js'
import {boathouses} from './coastal-boatshed-data.js'

// The five prior 1.5 m slabs are simplified OSM pier polygons. The
// northern one is missing from the aerial and both recent sight lines.
// The other four follow the same rows, with changed widths and ends.
const previous=new Map([
  [1078358821,[49545,-2232,49430,-2204,49426,-2220,49541,-2247]],
  [1078358822,[49562,-2160,49416,-2121,49412,-2133,49540,-2166,49536,-2179,49556,-2184]],
  [1078358825,[49604,-2013,49469,-1962,49466,-1971,49600,-2023]],
  [1078358830,[49692,-1813,49578,-1744,49572,-1753,49687,-1822]],
  [1078358838,[49828,-1698,49838,-1684,49678,-1560,49668,-1572]]
])

// N to S, observed form, lateral station, start and end distance
// seaward, width, inland and outer levels, optional original way ID.
// Dimensions in metres. Elevations are estimated for the fixed tide.
const runs=[
  [3,'apron',0,.02,1.9,6.8,2.41],
  [3,'truss',-2.82,1.9,9.2,1.16,2.41,.827],
  [3,'pontoon',-2.82,9.2,18.8,2.22,.827],
  [4,'slip',0,.02,15.4,2.54,2.27,-.99],
  [4,'railed',3.36,.02,15.75,1.25,2.32,2.32,1078358822],
  [5,'slip',-.28,.02,17.4,3.87,2.28,-1.04,1078358823],
  [6,'bridge',-3.11,.02,6.19,1.06,2.32,.796],
  [6,'pontoon',-3.11,6.19,22.2,1.54,.796],
  [6,'slip',.3,.02,19.94,3.69,2.29,-1.12,1078358824],
  [7,'finger',-3.01,.02,11.02,.91,2.09,1.03,1078358825],
  [7,'slip',-.16,.02,12.84,2.97,2.29,-.85],
  [8,'apron',-.4,.02,4.09,3.78,2.39],
  [8,'slip',-.4,4.09,14.07,2.21,2.39,-.773],
  [10,'truss',-3.51,.02,8.32,1.21,2.36,.806,1078358830],
  [10,'pontoon',-3.51,8.32,17.44,2.08,.806],
  [11,'slip',.238,.02,14.2,3.26,1.75,-1.03,1078358831],
  [12,'apron',-.714,.02,3.95,4.17,2.41],
  [12,'railed',2.25,.02,19.65,1.66,2.41,2.41,1078358838],
  [12,'slip',-.7,3.95,11.88,2.49,2.41,-.82],
  [13,'apron',-.783,.02,4.88,3.95,2.38],
  [13,'slip',-.783,4.88,16.68,2.26,2.38,-.973,1078358833],
  [14,'slip',0,.02,13.91,2.53,2.28,-.97],
  [15,'apron',-.514,.02,4.55,4.19,2.36],
  [15,'slip',-.514,4.55,12.94,2.29,2.36,-.87],
  [16,'apron',-.59,.02,4.96,4.85,2.41,2.41,1078358837],
  [16,'truss',-1.815,4.96,15.52,1.26,2.41,.856],
  [16,'pontoon',-1.815,15.52,21.02,3.64,.856],
  [17,'railed',0,.02,2.21,5.38,2.37]
]

function place([num,type,lateral,start,end,width,y,outer=y,id],i){
  const [,,,r,,,,bay]=boathouses[num-1]
  const ring=corners(r[1],{x:4800,z:-1200})
  const [a,b]=ring[bay],[u,v]=ring[(bay+1)%ring.length]
  const w=Math.hypot(u-a,v-b),nx=(b-v)/w,nz=(u-a)/w
  const ax=(a+u)*.5+lateral*nz+nx*start,az=(b+v)*.5-lateral*nx+nz*start
  const len=end-start,h=width*.5
  const point=(d,s)=>[ax+nx*d+nz*s,az+nz*d-nx*s]
  const outline=[...point(0,-h),...point(0,h),...point(len,h),...point(len,-h)]
  return {id:id??-2004100000-i,kind:0,y,ring:outline,holes:[],...pathBounds(outline),
    shed:{num,type,ax,az,nx,nz,len,h,outer}}
}

export function shedLandings(decks){
  const group=decks.filter(m=>m.a<5008&&m.c>4930&&m.b< -132&&m.d> -249)
  if(group.length!==previous.size||new Set(group.map(m=>m.id)).size!==previous.size)return decks
  for(const m of group){
    const p=previous.get(m.id)
    if(!p||m.kind!==0||m.y!==1.5||m.holes.length||m.ring.length!==p.length||
       m.ring.some((v,i)=>Math.abs(v-.1*p[i])>1e-5))return decks
  }
  return decks.filter(m=>!previous.has(m.id)).concat(runs.map(place))
}

export function shedLevel(m,x,z){
  const {nx,nz,ax,az,outer,len}=m.shed
  const y=m.y+(outer-m.y)*((x-ax)*nx+(z-az)*nz)/len
  return y<.271?null:y
}
