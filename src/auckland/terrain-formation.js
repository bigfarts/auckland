import {ballastPaint} from './terrain-ballast.js'
import {kingslandPaint} from './terrain-kingsland.js'

// Open cuttings where the bare-earth surface rolls across the railway.
// The sampled profile is continuous through the adjacent surveyed track
// sections. Use only those sections, never the parallel covered lines.
const cuttings=new Map([
  // Newmarket and Greenlane. The upper road obscures the formation.
  [313804749,[[2024,2093]]],
  [192619008,[[2024,2093],[3673,3704]]],
  // Westfield yard and the west main alongside Middlemore.
  [273183724,[[10128,10153]]],
  [1178755055,[[12019,12104]]],
  // The North Auckland Line passes through several deep hillside cuts.
  [89903386,[[-70709,-70342]]],
  [417836175,[[-43524,-43440]]],
  [645454349,[[-35114,-35084],[-34788,-34778],[-34317,-34275],[-34053,-34024]]],
  [645492623,[[-52703,-52684]]],
  [645513442,[[-62779,-62761]]]
])
export function formationCut(id,z){
  const rows=cuttings.get(id)
  if(rows)for(const [a,b] of rows){
    const d=Math.max(a-z,z-b)
    if(d>=11)continue
    const f=Math.max(0,d/11)
    return 1-f*f*(3-2*f)
  }
  return 0
}

// Some ground-level road polygons include the approaches to overpasses.
// Keep the surveyed ballast continuous below those two crossings. Do
// not remove the rail crossing panels at genuine level intersections.
const strips=[
  [2597.67,2019.41,2610.64,2057.76,4.78],
  [4087.85,3674.05,4128.62,3701.98,2.28],
  [4081.65,3679.60,4114.50,3705.35,2.28]
].map(([x,z,a,b,r])=>{
  const d=Math.hypot(a-x,b-z)
  return {x,z,a,b,r,d,tx:(a-x)/d,tz:(b-z)/d}
})
export function separatedRail(x,z){
  if(!(x>2592&&x<2616&&z>2014&&z<2063||x>4078&&x<4132&&z>3670&&z<3709))return false
  for(const s of strips){
    const u=x-s.x,v=z-s.z
    const t=Math.max(0,Math.min(s.d,u*s.tx+v*s.tz))
    if((u-t*s.tx)**2+(v-t*s.tz)**2<s.r*s.r)return true
  }
  return false
}
export function formationPaint(g,b){
  ballastPaint(g,b)
  kingslandPaint(g,b)
  const pad=b.size*.5+8
  for(const s of strips){
    if(b.cx<s.x-pad||b.cz<s.z-pad||b.cx>s.a+pad||b.cz>s.b+pad)continue
    g.save()
    g.beginPath()
    g.lineCap='round'
    g.strokeStyle='#005600'
    g.lineWidth=s.r*2
    g.moveTo(s.x,s.z)
    g.lineTo(s.a,s.b)
    g.stroke()
    g.restore()
  }
}
