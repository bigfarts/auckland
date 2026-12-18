import {stations,localPoint} from './station-index.js'

// When a running tunnel crosses a station box, its services continue
// through the box but its lining stops at the headwall. Distances are
// measured along the station axis, independent of the direction of travel.
export const chambers=[
  {s:stations.get('Waitemata')[0],l:-100.7,r:205.3,a:-10,b:31},
  {s:stations.get('Te Waihorotiu')[0],l:-97.4,r:96.4,a:-11,b:11},
  ...stations.get('Karanga-a-Hape').map(s=>({s,l:s.left-4,r:s.right+4,a:-12,b:11})),
  {s:stations.get('Maungawhau')[0],l:-99,r:90.21,a:-13,b:13},
  // OSM marks the platforms under the bridges as tunnels. Continue
  // their rail bars and clips but leave the boarding edges open.
  {s:stations.get('Panmure')[0],l:-105,r:124,a:-13.08,b:1},
  {s:stations.get('Manukau')[0],l:-161,r:99,a:-10,b:25}
]

export function chamberAt(p){
  for(const c of chambers){
    const {s,a,b,l,r}=c
    if(Math.abs(p.x-s.x)>242||Math.abs(p.z-s.z)>242)continue
    const [u,v]=localPoint(s,p.x,p.z)
    if(v<a||v>b||u<l||u>r)continue
    return c
  }
  return null
}

// Interior materials have their own lighting field; all meshes still
// batch across each worker block with the same region-space transform.
const inside={
  stationDeck:'subwayDeck',paint:'stationInside',metal:'stationInside',
  pierFace:'stationStone',aggregate:'stationStone',stripe:'stationInside'
}
export function stationInterior(b,name){
  const hall=Object.create(b)
  hall.inStation=true
  hall.batch=id=>b.batch(id==='stationDeck'&&name==='Waitemata'?'britomartDeck':inside[id]||id)
  return hall
}
