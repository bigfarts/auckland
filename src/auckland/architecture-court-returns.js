// Ground-floor returns around the surveyed seating and public flight.
// Only the short blank portions of the two opposing walls are involved.
import {courtFlight,flight} from './architecture-court-flight.js'
import {structureStamp} from './architecture-plan-stamp.js'

export function courtShops(m,lines,fronts){
  if(m.id===-775440810&&courtFlight(m.s)){
    // The stepped seats back onto solid brick, not another shop entrance.
    const a=fronts.get(lines[4])
    if(a&&!a.units.some(u=>u.label||u.above))fronts.delete(lines[4])
  }
  if(m.id!==-775440808||!courtFlight(m.s))return
  // Already beneath the upper floor and its street canopy. Do not hang
  // a second verandah over the opening or put a door at a half-riser.
  for(const i of [0,flight.edge]){
    const a=fronts.get(lines[i])
    if(a)a.depth=0
  }
  const e=lines[flight.edge],a=fronts.get(e),u=a?.units.at(-1)
  if(!u||u.label||u.above||u.w<6.93)return
  const d=4.986
  a.returnLength=d
  u.t-=d*.5
  u.x-=e.nz*d*.5
  u.z+=e.nx*d*.5
  u.w-=d
  u.grade=16.11
  u.access=false
  u.threshold=null
}

function wall(b,l,r,a,h){
  b.face('archBrick',0xc0c1bd,[l,a,.007],[r,a,.007],[r,h,.007],[l,h,.007],
    [l,a,r,a,r,h,l,h],[.536,.536,.901,.901])
}

export function seatWall(b,m,i,e,base,head){
  if(i!==4||m.id!==-775440810||!courtFlight(m.s))return false
  b.at(e.cx,0,e.cz,e.yaw,()=>{
    const l=-e.w*.5,r=e.w*.5
    wall(b,l,r,base,head)
    if(b.level>1)return
    // The shop window ends before the downpipe. The remaining wall
    // rises behind a narrow planted margin beside the seat tiers.
    const x=l+1.74
    b.box(l+.791,16.4,.036,1.492,2.436,.079,0x272826)
    b.box(l+.797,16.419,.079,1.333,2.261,.025,0x98a1a0,'glass')
    b.pipe([x,14.626,.081],[x,head,.081],.053,0x696b68,'metal')
    if(b.level)return
    for(const y of [15.12,17.43,19.75])
      b.pipe([x,y,.081],[x,y+.054,.081],.064,0x474946,'metal')
    const t=l+3.021,y=18.41
    b.box(t,y,.038,.137,.201,.081,0x555959,'metal')
    b.box(t,y,.231,.041,.051,.434,0x7b7f7e,'metal')
    b.pipe([t,y-.171,.437],[t,y+.047,.437],.133,0x909391,'metal',.068,12)
    b.pipe([t,y-.183,.437],[t,y-.171,.437],.106,0xf8efdb,'archLantern',.106,12)
  })
  return true
}

export function flightReturn(b,e,a,base,head){
  const end=e.w*.5
  if(a.returnLength)wall(b,end-a.returnLength-.049,end,base,head)
  if(b.level)return
  for(let x=end-1.621;x> -end;x-=4.283){
    b.pipe([x,head-.027,2.13],[x,head-.016,2.13],.084,0xebe7d7,'archLantern',.084,10)
    const p=b.worldPoint(x,head-.034,2.13)
    ;(b.canopyLights??=[]).push([p.x,p.z,p.y,p.y-b.ground(p.x,p.z)-.132,e.yaw])
  }
}

// The two ends are tied back to the mezzanine. The interpolated
// roof-corner posts would stand in both the public approach and the
// centre handrail. Close the previously one-sided soffit as well.
export function courtCanopy(b,m,outline,top){
  if(m.id!==-1585467827||m.r[3]!==62||structureStamp(m.r)!==3670036741||!courtFlight(m.s))return false
  const p=outline.map(([x,z])=>[x,top-.138,z])
  b.face('paint',0xaaa99e,...p)
  const [a,,,c]=p
  b.line(...a,...c,.583,.461,0x8f9087)
  return true
}
