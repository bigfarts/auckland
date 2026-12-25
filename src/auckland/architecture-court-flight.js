// Te Oneroa Way. Offsets are across and along the mapped walk, in metres.
// The 2024 laser reaches under the northern block, below its upper storeys.
// Keep the upper survey shell, solid ground wall and open arcade distinct.
import {structureStamp,laneStamp} from './architecture-plan-stamp.js'

const verified=new WeakMap()
const length=Math.hypot(13.55,1.1)
export const flight={x:-481.65,z:-19061.4,tx:-13.55/length,tz:1.1/length,
  edge:5,inset:3.93,soffit:19.71}

export function courtFlight(tile){
  if(tile?.i!==-1||tile.j!==-16)return false
  if(verified.has(tile))return verified.get(tile)
  const r=tile.r?.find(r=>r[0]===775440809)
  const lower=tile.b.find(r=>r[0]===-775440810)
  const upper=tile.b.find(r=>r[0]===-775440808)
  const clear=!!(r&&laneStamp(r)===1818361203&&
    lower&&structureStamp(lower)===385183746&&lower[3]===42&&lower[6]===5&&
    upper&&structureStamp(upper)===2824626097&&upper[3]===149&&upper[6]===5)
  verified.set(tile,clear)
  return clear
}

export function courtArcade(m){
  if(m.id===-775440808&&courtFlight(m.s))return flight
}

// Leave the diagonal street crossfall at the first nosings. In the
// footprint of the flight only, lower the smoothed terrain just beneath
// the rigid treads. The last step meets flat paving on the upper court.
export function courtGrade(tile,x,z,h){
  if(!courtFlight(tile))return h
  const dx=x-flight.x,dz=z-flight.z
  const t=dx*flight.tx+dz*flight.tz,v=dx*flight.tz-dz*flight.tx
  const weight=Math.min(1,(t+1.73)/1.05,(6.94-t)/1.45,(v+6.7)/1.28,(4.33-v)/1.05)
  if(weight<=0)return h
  const toe=14.341+v*.08165
  const y=Math.max(toe,Math.min(16.087,13.45+t*.567))
  return h+(y-h)*weight
}
