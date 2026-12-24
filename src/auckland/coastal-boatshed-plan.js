// The observed group stands on piles. The class-1 source encodes its
// roof footprint and raw terrain, including seabed beneath the shed.
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'
import {corners} from './architecture-rings.js'
import {boathouses} from './coastal-boatshed-data.js'
import {gables} from './coastal-boatshed-roofs.js'

const sites=new Map()
const reverse=ring=>{
  const a=[]
  for(let k=ring.length-2;k>=0;k-=2)a.push(ring[k],ring[k+1])
  return a
}
for(const [index,entry] of boathouses.entries()){
  const [,,,raw,stamp,way,street,bay]=entry
  const [eave,peak,front,back]=gables[index].map(v=>v*.01)
  const reversed=structureStamp([raw[0],reverse(raw[1]),raw[2]])
  const floor=index===10?1.976:2.519
  sites.set(raw[0],{index,floor,raw,stamp,reversed,way,street,bay,eave,peak,front,back})
}

// Two prior roof interventions reverse the ring and carry a residential
// swatch. Only supersede those exact plans, never a later investigation.
export function shedSpans(i,j,prior){
  if(i!==4||j!==-1)return
  const ranges=[71623,93987]
  for(const [first,count,digest,raw] of boathouses){
    const old=prior?.find(q=>q.first<first+count&&q.end>first)
    if(old){
      if(old.parts||old.first!==first||old.end!==first+count)continue
      const prior=raw[0]===4007418?[4219228,[11035979,640,15]]:
        raw[0]===3929905?[5533545,[13290696,433,12]]:null
      if(!prior)continue
      const plan=raw.slice()
      plan[1]=reverse(raw[1])
      plan[5]=prior[0]
      plan[9]=prior[1]
      if(JSON.stringify(old.r)!==JSON.stringify(plan))continue
    }
    ranges.push([first,count,digest,raw])
  }
  return ranges
}

export function boatSurvey(r){
  const q=sites.get(r[0])
  if(!q)return
  const a=q.raw,stamp=structureStamp(r)
  if(a[3]!==r[3]||a[4]!==r[4]||a[6]!==r[6]||a[7]!==r[7]||a[8]!==r[8]||
     r[9]&&!Array.isArray(r[9])||r[10]?.length||r[11]?.length||r[13]?.length||r[14]?.length||
     r[12]?.length&&JSON.stringify(a[12])!==JSON.stringify(r[12])||
     stamp!==q.stamp&&(!Array.isArray(r[9])||stamp!==q.reversed))return
  return q
}

// Five private slipways have both highway=service and leisure=slipway.
// They run straight into the bay, away from the public shared path.
// A replacement road or a changed group retains its own access records.
const tracks=new Map([[1078358823,1074797812],[1078358824,972811408],[1078358831,3466416396],
  [1078358833,4201152654],[1078358837,3649382146]])
export function privateSlips(i,j,s){
  if(i!==4||j!==-1)return
  const group=s.b.filter(r=>sites.has(r[0]))
  if(group.length!==sites.size||new Set(group.map(r=>r[0])).size!==sites.size||!group.every(boatSurvey))return
  s.r=s.r.filter(r=>!tracks.has(r[0])||r[3]!==2||r[5]!==50||r[6]||laneStamp(r)!==tracks.get(r[0]))
}

// On the road side, sealed access runs from each street threshold
// into the shared path. The smaller recessed shed is below path grade.
// Its longer approach follows the surveyed slope down between its neighbours.
// Use the actual nearest path point at each end of the curve.
export function shedApron(region,m){
  const q=boatSurvey(m.r)
  if(!q||m.s.i!==4||m.s.j!==-1)return
  const path=m.s.r.find(r=>r[0]===1208003096)
  if(!path||laneStamp(path)!==25275126)return
  const ring=corners(m.r[1],m.s),n=ring.length,pads=[]
  const recessed=q.index===10
  const next=([x,z])=>{
    const p=region.roadAt(x,z,recessed?7.5:5,r=>r.id===path[0])
    if(!p||p.d<(recessed?6.47:1.53)||p.d>(recessed?7.16:4.5))return
    const step=1-.66/p.d
    return [x+step*(p.x-x),z+step*(p.z-z)]
  }
  for(const edge of n===5?[q.street,n-1]:[q.street]){
    const a=ring[edge],b=ring[(edge+1)%n],u=next(a),v=next(b)
    if(!u||!v)return
    pads.push({points:[a,b,v,u],sealed:true})
  }
  return {pads,stalls:[]}
}
