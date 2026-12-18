// Setbacks are sampled from public parcel geometry. Treat these as
// limits, never as permission to close a shared entrance or driveway.
// The rear joinery tells us which units actually have a sliding door.
import {clamp,hash,nearSegment} from './world.js'
import {attachedSides} from './architecture-attached.js'
import {terracePattern} from './architecture-terrace-pattern.js'
import {lotLines} from './streetscape-lot-lines.js'
import {vergeLanes,usableRoad} from './streetscape-verge.js'
import {trunkInPath} from './vegetation-measured.js'
import {registeredPalms} from './vegetation-palms.js'
import survey from './streetscape-terrace-lines.js'

const saved=new WeakMap(),none=[]
const outside=(world,x,z,r)=>world.roadAt(x,z,r,a=>!(a.flags&6)&&(a.k<=14||a.k===21))
function point(e,u,v){
  return [e.cx+u*e.nz+v*e.nx,e.cz-u*e.nx+v*e.nz]
}

// Work in the projected screen's frame. Real fence, wall and hedge
// segments win, including those passing just behind the intended screen.
function occupied(world,ax,az,bx,bz){
  const cx=(ax+bx)*.5,cz=(az+bz)*.5
  const d=Math.hypot(ax-bx,az-bz),tx=(bx-ax)/d,tz=(bz-az)/d
  function crosses(x,z,u,v,r){
    const a=(x-cx)*tx+(z-cz)*tz,b=(u-cx)*tx+(v-cz)*tz
    const c=(x-cx)*tz-(z-cz)*tx,f=(u-cx)*tz-(v-cz)*tx
    if(Math.min(a,b)>d*.5+r||Math.max(a,b)<-d*.5-r||
      Math.min(c,f)>r||Math.max(c,f)<-r)return false
    const lo=d*.5+r
    if(Math.abs(a-b)<.002)return true
    const t=clamp((-lo-a)/(b-a),0,1),s=clamp((lo-a)/(b-a),0,1)
    const y=c+(f-c)*t,w=c+(f-c)*s
    return Math.min(y,w)<r&&Math.max(y,w)>-r
  }
  for(const s of world.near(cx,cz,d*.5+1.8)){
    for(const [k,,,p] of s.l){
      if(k<4||k>10||k===9)continue
      for(let i=2;i<p.length;i+=2){
        const r=k===7?1.065:.538
        if(crosses(s.x+p[i-2]*.1,s.z+p[i-1]*.1,s.x+p[i]*.1,s.z+p[i+1]*.1,r))return true
      }
    }
  }
  for(const type of [0,1,2])for(const p of lotLines(world,cx,cz,d*.5+28,type)){
    if(!type&&!p.height)continue
    const align=Math.abs(p.tx*tx+p.tz*tz)
    if(align<.733)continue
    if(crosses(p.ax,p.az,p.bx,p.bz,type===2?p.depth*.5+.367:.711))return true
  }
  for(const a of world.segments(cx,cz,d*.5+13)){
    if(a.flags&6||a.k>14&&a.k!==21)continue
    if(crosses(a.ax,a.az,a.bx,a.bz,a.half+.183))return true
    if(usableRoad(a))for(const p of vergeLanes(a)){
      if(crosses(p.ax,p.az,p.bx,p.bz,p.half+.179))return true
    }
  }
  for(const t of world.trees(cx,cz,d*.5+.912)){
    const r=clamp(t.h*.019,.12,.617)
    if(nearSegment(t.x,t.z,ax,az,bx,bz)<(r+.13)**2)return true
  }
  return trunkInPath(ax,az,bx,bz,.126,world)
}

function patio(world,m,q,packed){
  const {w,e}=q
  const slide=terracePattern(m,q).openings.find(o=>o.slide&&o.storey===0)
  if(!slide)return
  // A post is centred just inside its legal line. Retain the actual
  // taper, especially at a stepped facade along a straight footpath.
  const hi=w*.5-.119,lo=-hi
  let leftDepth=(packed>>8)*.025-.173,rightDepth=(packed&255)*.025-.173
  const slope=(rightDepth-leftDepth)/(hi-lo)
  // A street palm can grow right on a parcel line. Recess the whole
  // screen and its path together, leaving room for the butt and fronds.
  for(const t of registeredPalms({region:world,cx:e.cx,cz:e.cz},hi+8)){
    const x=t.x-e.cx,z=t.z-e.cz
    const u=x*e.nz-z*e.nx,v=x*e.nx+z*e.nz
    const r=t.form==='palm'?.896:.643
    if(Math.abs(u)>hi+r||v<0)continue
    const cut=leftDepth+(u-lo)*slope+r*Math.hypot(1,slope)-v
    if(cut<0)continue
    if(cut>.71)return
    leftDepth-=cut
    rightDepth-=cut
  }
  const at=u=>leftDepth+(u-lo)*slope
  const gate=clamp(slide.x+clamp(slope*1.56,-.424,.424),lo+1.13,hi-1.13)
  const depth=at(gate)
  if(depth<1.528||Math.min(leftDepth,rightDepth)<1.082)return
  const opening=clamp(w*.227,1.073,1.238)
  const [ax,az]=point(e,lo,leftDepth),[bx,bz]=point(e,hi,rightDepth)
  if(occupied(world,ax,az,bx,bz))return
  // A sight line out of the gate must remain clear. Check perpendicular
  // accesses explicitly, even for an oblique boundary near a return.
  const [x,z]=point(e,gate,depth)
  if(world.blocked(x,z,.677)||outside(world,x,z,.126))return
  const [dx,dz]=point(e,slide.x,.643)
  if(trunkInPath(dx,dz,x,z,.487,world))return
  const n=Math.ceil((hi-lo)/.541),y=world.terrain(x,z)
  if(Math.abs(y+.132-q.y)>.305+.159*depth)return
  let prev
  for(let i=0;i<=n;i++){
    const a=ax+(bx-ax)*i/n,b=az+(bz-az)*i/n
    const h=world.terrain(a,b)
    if(h<.56||Math.abs(h-y)>.421||i&&Math.abs(h-prev)>.178||world.blocked(a,b,.156))return
    prev=h
  }
  return {q,lo,hi,depth,gate,opening,leftDepth,rightDepth,slide}
}

// All dimensions in metres in the unit's wall frame, local +Z outward.
// Include the gap even before drawing any panels, so that the same
// fitted dimensions are available to paths, plants and furniture.
export function patioPlan(world,m){
  const sides=attachedSides(world,m)
  if(!sides)return none
  if(saved.has(sides))return saved.get(sides)
  const result=[]
  for(const q of sides){
    if(q.side)continue
    const packed=survey.get(hash(q.e.cx,q.e.cz,m.id))
    if(!packed)continue
    const p=patio(world,m,q,packed)
    if(p)result.push(p)
  }
  saved.set(sides,result)
  return result
}
