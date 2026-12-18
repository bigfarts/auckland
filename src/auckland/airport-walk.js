import {terminalIDs,internationalID,domesticID,newPierID,intBays,domBays,localAirport,hubColumns,cores} from './airport-plan.js'
import {apronWidth,apronHeight,bridgeU,bridgeHalf,flights,linkFloor} from './airport-access.js'

// Locate a point against the nearest bay. At each bend a short wedge
// between the normal projections is still part of the public hall.
function frontage(bays,u,v,r=0){
  let best=null,dist=Infinity
  for(const b of bays){
    const [t,h]=b.near(u,v)
    const over=Math.max(0,-t,t-b.length)
    const sq=over*over+h*h
    if(sq>=dist)continue
    dist=sq
    const d=over>0?Math.sign(h)*Math.sqrt(sq):h
    best={b,t,d}
  }
  if(best.b.i===0&&best.t< -r||best.b.i===bays.length-1&&best.t>best.b.length+r)return null
  return best
}
function room(bays,u,v,r){
  const hit=frontage(bays,u,v,r)
  // Roof outlines include the long covered approaches, even beyond
  // the forecourt. Only the rear wall is solid across an entire bay.
  return !!hit&&hit.d<hit.b.depth-.412-r
}
export function airportArcade(id,x,z,r=.22){
  if(!terminalIDs.has(id))return false
  const [u,v]=localAirport(x,z)
  if(id===internationalID)return room(intBays,u,v,r)
  if(id===domesticID)return v<454||room(domBays,u,v,r)
  // The construction polygon overlaps the east end of the passenger
  // hall. Its physical return begins at u=97.79 behind the end wall.
  if(id===newPierID)return u<97.2&&v<168&&room(intBays,u,v,r)
  return true
}
function hall(u,v,r=0){
  if(u>=-192&&u<=106&&v>=23&&v<168)return frontage(intBays,u,v,r)
  if(u>=323&&u<=666&&v>=447&&v<476)return frontage(domBays,u,v,r)
}
export function airportFloor(x,z,prior){
  const [u,v]=localAirport(x,z)
  if(u< -205||u>690||v<21||v>477)return null
  const level=linkFloor(u,v,prior)
  if(level!=null)return level
  const hit=hall(u,v,.014)
  if(!hit)return null
  const {b,t,d}=hit
  if(d>b.depth-.413)return null
  if(d>=-.242)return b.level
  if(d>=-apronWidth(b,t))return apronHeight(b,d,t)
  return null
}

export function airportBlocked(x,z,r=.25){
  const [u,v]=localAirport(x,z)
  if(u< -205||u>690||v< -1||v>480)return false
  if(u> -1&&u<224&&v<87){
    for(const [x,z] of hubColumns)if(Math.abs(x-u)<.386+r&&Math.abs(z-v)<.386+r)return true
    for(const [x,z,w,d] of cores)if(Math.abs(x-u)<w*.5+r&&Math.abs(z-v)<d*.5+r)return true
  }
  if(u>415&&u<528&&v>342&&v<402){
    const x=420.81+12.701*Math.round((u-420.81)/12.701)
    if(Math.abs(u-x)<.316+r&&Math.min(Math.abs(v-349),Math.abs(v-374),Math.abs(v-397))<.316+r)return true
  }
  const edge=Math.abs(u-bridgeU)
  if(Math.abs(edge-bridgeHalf)<r+.063){
    for(const f of flights){
      const t=(v-f.toe)/(f.top-f.toe)
      if(t>.02&&t<1)return true
    }
  }
  const hit=hall(u,v,r+.12)
  if(!hit)return false
  const {b,t,d}=hit
  const half=b.length*.5
  if(d>=-.14-r&&d<=.091+r&&(!b.door||Math.abs(t-half)>2.154-r))return true
  if(d<b.depth+r&&d>=-r){
    if(d>b.depth-.73-r)return true
    if(b.i===0&&t<r+.051||b.i===(b.name==='Domestic'?domBays:intBays).length-1&&t>b.length-.051-r)return true
  }
  return false
}
