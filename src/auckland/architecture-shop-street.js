// The road and level tags belong to this exact mapped name point.
// A moved or renamed shop automatically falls back to building geometry.
import {structureStamp} from './architecture-plan-stamp.js'
import {points,streets} from './architecture-shop-street-data.js'

function pointCode({x,z,name}){
  let code=Math.imul(x,0x5bd1e995)^Math.imul(z,0x6c8e9cf5)
  for(let i=0;i<name.length;i++)code=Math.imul(code^name.charCodeAt(i),0x01000193)
  return code>>>0
}

export function markedStreet(label){
  const code=pointCode(label)
  let low=0,high=points.length/2
  while(low<high){
    const mid=(low+high)>>>1,key=points[mid*2]
    if(key<code)low=mid+1
    else if(key>code)high=mid
    else{
      const data=points[mid*2+1]
      return {street:streets[data&2047],number:data>>>11&8191,level:data>>>24&31,food:data>>>29}
    }
  }
}

// Rooms within another venue do not get a separate public display.
// Check the plan and both named POIs, leaving the source places intact.
// Plan stamp, interior point, host point. See retail-returns.md.
const interiors={
  3922378:[3111058848,4203866377,262579046]
}
export function frontageTenants(m,labels){
  const entry=interiors[m.id]
  if(!entry||m.r[6]!==4||structureStamp(m.r)!==entry[0])return labels
  const room=labels.find(q=>pointCode(q)===entry[1])
  if(!room||!labels.some(q=>pointCode(q)===entry[2]))return labels
  return labels.filter(q=>q!==room)
}
