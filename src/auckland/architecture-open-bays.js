// A surveyed carport can occupy one end of a longer registered house.
// Keep the house's outline for its original ridge, addresses and garden.
// The solid wall, walk test, ground seal and daylight use the same cut.
import {openBays,baySpans} from './architecture-open-bays-data.js'
import {corners} from './architecture-rings.js'
import {pitchStamp} from './architecture-hips.js'
import {nearSegment,within} from './world-math.js'

const records=new Map(openBays.map(row=>[row[0],row]))
// Use the same 300 m paving lookup as the existing carports.
export const parkingCells=new Set()
for(const [key,rows] of Object.entries(baySpans)){
  const [i,j]=key.split('_').map(Number)
  for(const [,,,r] of rows.slice(2)){
    const [x,z]=r[1]
    parkingCells.add((4*i+Math.floor(x/3000))*4096+4*j+Math.floor(z/3000))
  }
}
const cache=new WeakMap()
export function parkingBay({r,s}){
  const data=records.get(r[0])
  if(!data||!s||s.x!==data[1]*1200||s.z!==data[2]*1200||r[10]?.length||r[11]?.length||
     r[14]?.length||r[9]&&!Array.isArray(r[9])||pitchStamp(r)!==data[3])return
  if(cache.has(r))return cache.get(r)
  const [,,,,cut,[h,dx,dz],tint]=data
  const original=corners(r[1],s)
  let ring=original,core
  if(cut.length){
    // The two outside corners are in the source. Measure inwards
    // along their flanks in ten-thousandths of the parent wall.
    const [k,a,b]=cut,n=original.length
    const at=j=>original[(j+n)%n]
    const point=(k,d,t)=>at(k).map((v,j)=>v+(at(k+d)[j]-v)*t*.0001)
    const left=point(k,-1,a),right=point(k+1,1,b)
    ring=[left,at(k),at(k+1),right]
    core=original.slice()
    core[k]=left
    core[(k+1)%n]=right
  }
  const [x,z]=ring[0],base=r[2]*.1
  const top=(u,v)=>base+.001*(h+(u-x)*dx+(v-z)*dz)
  const plan={ring,top,base,tint,core,wall:core?.flat()}
  cache.set(r,plan)
  return plan
}

export function bayWall(bay,e){
  return bay&&e.x===bay.ring[0][0]&&e.z===bay.ring[0][1]&&
    e.u===bay.ring[3][0]&&e.v===bay.ring[3][1]
}

export function underBay(m,x,z,r=.218){
  const bay=parkingBay(m)
  if(!bay)return false
  // The caller has already found the original solid or its outer
  // margin. Only remove the part outside the retained house walls.
  const {wall}=bay
  if(!wall)return true
  if(within(wall,x,z))return false
  for(let i=0,j=wall.length-2;i<wall.length;j=i,i+=2){
    if(nearSegment(x,z,wall[j],wall[j+1],wall[i],wall[i+1])<r*r)return false
  }
  return true
}
