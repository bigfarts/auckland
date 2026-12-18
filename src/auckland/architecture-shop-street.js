// The road and level tags belong to this exact mapped name point.
// A moved or renamed shop automatically falls back to building geometry.
import {points,streets} from './architecture-shop-street-data.js'

export function markedStreet({x,z,name}){
  let code=Math.imul(x,0x5bd1e995)^Math.imul(z,0x6c8e9cf5)
  for(let i=0;i<name.length;i++)code=Math.imul(code^name.charCodeAt(i),0x01000193)
  code>>>=0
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
