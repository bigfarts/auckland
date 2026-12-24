// A short, freestanding letterbox wall, concrete landing and flat steel
// handrail. Work in the door's own elevation to preserve registration
// across the housing, boundary, shadow and pedestrian passes.
import {gateScreens} from './architecture-entry-gates.js'
import {veneerUV} from './architecture-veneer.js'
import {hash} from './world-math.js'

const dark=0x303335,steel=0x414448,concrete=0xaba598
function letterWall(b,p,s,grade){
  const {x,z,y,width:w,depth:d}=s.court.wall
  const l=x-w*.5,r=x+w*.5,a=z-d
  const low=Math.min(grade(l,z),grade(r,z),grade(l,a),grade(r,a))-.11
  const tone=0xbfb59e
  if(b.level){
    b.box(x,(y+low)*.5,z-d*.5,w,y-low,d,tone,'plaster',.574)
  }else{
    const skin={...p,brick:true,wallCourse:.082}
    function side(u,v,X,Z,start,size){
      const top=y-.024
      b.face('homeBrick',tone,[u,low,v],[X,low,Z],[X,top,Z],[u,top,v],
        veneerUV(skin,start,start+size,low,top),[.534,.534,.947,.947])
    }
    side(l,z,r,z,l,w)
    side(r,z,r,a,r,d)
    side(r,a,l,a,r+d,w)
    side(l,a,l,z,l-d,d)
    b.box(x,y-.011,z-d*.5,w+.016,.026,d+.016,0xb5af9f,'plaster')
  }
  b.hit(x,z-d*.5,w,d)
  if(b.level<2){
    // Recess the slot into the folded faceplate. No invented unit number.
    b.box(x,y-.227,z+.009,.473,.17,.021,dark)
    b.box(x,y-.211,z+.022,.383,.042,.008,0x111210)
    b.box(x,y-.183,z+.034,.406,.013,.03,steel)
    if(!b.level){
      b.box(x,y-.145,z+.014,.481,.013,.042,0x595b59)
      for(const a of [-.211,.211])b.box(x+a,y-.264,z+.021,.011,.011,.007,0x979586)
      b.box(x,y-.316,z-d-.006,.424,.43,.016,steel)
    }
  }
}

function handrail(b,s){
  const {x,y,depth,count,run,rise,width,l,turn}=s
  if(!turn&&count<3)return
  // The two types use the same rail profile. The flat row turns across
  // the elevation, while the gables have an open return on their left.
  const u=turn?s.originX:x-width*.5+.049
  const z=turn?depth-.049:depth
  const last=count*run,high=y+.885
  const point=(t,h)=>turn?[u+t,h,z]:[u,h,z+t]
  const start=turn?l-u+.063:-depth+.056
  for(const t of [start,0,last-.032]){
    const floor=t>0?y-count*rise:y
    const h=t>0?high-count*rise:high
    b.box(...point(t,(floor+h)*.5),.043,h-floor,.045,dark)
    if(!b.level)b.box(...point(t,floor+.008),.077,.017,.078,steel)
  }
  b.line(...point(start,high),...point(0,high),.032,.045,dark)
  b.line(...point(0,high),...point(last+.067,high-count*rise-.047),.032,.045,dark)
  const [a,,c]=point((start+last)*.5,0)
  b.hit(a,c,turn?last-start:.052,turn?.052:last-start)
}

function planting(b,s,grade){
  const {bed,wall}=s.court
  const l=wall.x+wall.width*.5,r=bed?bed.r:s.turn?s.x+3.612:s.e.w*.5-.134
  const z=bed?bed.z:wall.z
  const y=bed?bed.y-.083:grade((l+r)*.5,z*.5)+.149
  if(bed){
    const low=Math.min(grade(l,z),grade(r,z),grade(l,0),grade(r,0))-.106
    // A narrow rendered lip holds the planting above the sloping path.
    b.box((l+r)*.5,(low+bed.y)*.5,z-.067,r-l,bed.y-low,.134,0x908e84,'plaster',.55)
    for(const x of [l+.062,r-.062])b.box(x,(low+bed.y)*.5,(z-.134)*.5,
      .124,bed.y-low,z-.134,0x948f86,'plaster',.55)
    b.box((l+r)*.5,(low+y)*.5,(z-.134)*.5,r-l-.246,y-low,z-.134,0x51483a,'rock',.63)
    b.hit((l+r)*.5,z*.5,r-l,z)
  }
  if(b.level||!b.crowns)return
  const count=Math.max(1,Math.round((r-l)/.432))
  for(let i=0;i<count;i++){
    const t=l+(r-l)*(i+.5)/count
    const key=hash(s.e.cx,s.e.cz,Math.round(t*42))
    const d=z*(.235+.053*(key%8))
    const a=b.local(t,bed?y-.14:grade(t,d),d)
    const size=.304+(key%8)*.017
    b.crowns.push({x:a.x,z:a.z,y:a.y,key,deck:true,form:'sedge',h:size,
      rx:size*.921,rz:size*.837,light:6.83+(key%6)*.272,dx:0,dz:0})
    if(!bed)continue
    // A narrow second tufted strip at the foot of the retaining wall.
    const toe=z+.128+(key%5)*.015
    const g=b.local(t,grade(t,toe),toe)
    b.crowns.push({x:g.x,z:g.z,y:g.y,key:key^71,deck:true,form:'sedge',h:size*.813,
      rx:size*.875,rz:size*.622,light:6.57+(key%7)*.193,dx:0,dz:0})
  }
}

export function entryMasonry(b,p,s,grade){
  if(b.level>1)return
  letterWall(b,p,s,grade)
  if(s.court.gate)return gateScreens(b,s,grade)
  handrail(b,s)
  planting(b,s,grade)
}
