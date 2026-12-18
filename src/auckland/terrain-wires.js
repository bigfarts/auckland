import {wireLimits} from './terrain-wires-data.js'

// Clearance varies between adjacent tracks, and a single line can change
// OSM way at a bridge. Index physical limits in space, independent of
// chainage. The moving collector samples this function at its own XY.
const grid=new Map()
const cell=x=>Math.floor(x/128)
for(const [east,south,ballast,radius,mm] of wireLimits){
  const x=east*.1,z=south*.1,y=ballast*.1
  // Keep the full clearance through the next wire subdivision (7.95 m).
  const r=radius*.1+8.12,d=r+53
  const limit={x,z,y,r,d,low:Math.max(4.75,mm*.001-.24),high:mm*.001-.075}
  for(let i=cell(x-d);i<=cell(x+d);i++)for(let j=cell(z-d);j<=cell(z+d);j++){
    const key=i*32768+j
    if(!grid.has(key))grid.set(key,[])
    grid.get(key).push(limit)
  }
}

const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export function wireGrade(p){
  const spans=grid.get(cell(p.x)*32768+cell(p.z))
  if(!spans)return
  for(const s of spans){
    const x=p.x-s.x,z=p.z-s.z,y=Math.abs(p.y-s.y)
    const dist=x*x+z*z
    if(dist>s.d*s.d||y>6)continue
    const d=Math.sqrt(dist)-s.r
    const separate=(y-3)/3
    const low=ease(Math.max(d/53,separate))
    const high=ease(Math.max(d/30,separate))
    p.low=Math.min(p.low,p.y+s.low+(5.516-s.low)*low)
    p.high=Math.min(p.high,p.y+s.high+(6.686-s.high)*high)
  }
}
