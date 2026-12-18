import {lynnLocal,nearLynn,trenchSection} from './streetscape-lynn.js'
import {BRIDGE,TUNNEL,TRAM,WIRE,SERVICE,trackIndex,trackNear,trackPoint} from './streetscape-track-grade.js'
import {sealDistance} from './road-footprint.js'
import {groundAt} from './streetscape-height.js'
import {stationPole} from './station-index.js'
import {stationMast,stationWire} from './station-wire.js'
import {wireGrade} from './terrain-wires.js'

// Span lengths and section hardware are representative of the Auckland
// 25 kV network. The trolley tram has a single contact wire instead.
const steel=0x757c7d,joint=0x424645,cast=0xbfbeb3,porcelain=0x566c65,line=0x383932
const clamp=t=>Math.max(0,Math.min(1,t))
const masts=[3.13,-3.13,3.86,-3.86,4.45,-4.45]
const posts=[2.916,-2.916,3.528,-3.528,4.996,-4.996,5.98,-5.98]
const poleSpacing=47.681,trolleySpan=31.148
const point=(p,d,h)=>[p.x+p.nx*d,h,p.z+p.nz*d]
export function wiredProfile(e,t){
  const p=trackPoint(e,t),tram=!!(e.mask&TRAM)
  let relief=0,buried=false
  if(nearLynn(p.x,p.z,25)){
    const [u,v]=lynnLocal(p.x,p.z)
    relief=clamp((475-u)/124)*clamp((u+514)/81)
    const q=trenchSection(u)
    buried=u> -480&&u<401&&v<q.n&&v>q.s
  }
  p.trench=buried
  const spacing=tram?trolleySpan:poleSpacing
  const f=p.u/spacing-Math.floor(p.u/spacing)
  // Curves are broken at each suspension. Both contact height and
  // messenger sag are independent of the ground under an overpass.
  p.low=p.y+(tram?5.323:5.516-relief*.364)
  p.high=p.low+(tram?0:(1.17-4*f*(1-f)*.424)*(1-.588*relief))
  if(!tram){
    stationWire(p)
    wireGrade(p)
  }
  return p
}

export function poleSite(b,p,tram=false){
  const {region:w}=b
  if(p.trench)return null
  const filter=r=>!(r.flags&6)&&r.k<=17&&r.k!==15
  for(const d of tram?posts:masts){
    const x=p.x+p.nx*d,z=p.z+p.nz*d
    const y=w.terrain(x,z)
    if(y<.71||p.y-y>2.13||p.low-y<2.843)continue
    if(trackNear(w,x,z,tram?2.38:2.62,p.y)||sealDistance(w,x,z,.73)<.58)continue
    if(w.blocked(x,z,.432)||w.roadAt(x,z,.188,filter))continue
    if(w.bridges?.at(x,z,y,null,.46)||w.motorways?.obscures(x,z,y,0,.624))continue
    return {x,z,d,y}
  }
  return null
}

function support(b,e,p,tram){
  if(e.mask&(BRIDGE|TUNNEL))return
  const pole=poleSite(b,p,tram)
  if(!pole)return
  const {x,z,d}=pole
  if(!tram&&(stationPole(x,z)||stationMast(x,z)))return
  // A turnout may put two cantilever bases on the same shoulder.
  // Decide priority from the adjacent alignments, even when their
  // centre lines are owned by two different scenery blocks.
  const grid=trackIndex(b.region.at(x,z))?.grid
  const near=grid?.get(Math.floor(x/20)*32768+Math.floor(z/20))
  if(near)for(const other of near){
    if(other.id>=e.id||other.mask&(BRIDGE|TUNNEL|SERVICE)||!(other.mask&(WIRE|TRAM)))continue
    const light=!!(other.mask&TRAM),span=light?trolleySpan:poleSpacing
    for(let u=Math.ceil(other.a.u/span)*span;u<other.b.u;u+=span){
      const t=wiredProfile(other,(u-other.a.u)/other.len)
      if((t.x-x)**2+(t.z-z)**2>7.651**2)continue
      const site=poleSite(b,t,light)
      if(site&&(site.x-x)**2+(site.z-z)**2<1.537**2)return
    }
  }
  const y=groundAt(b,x,z)+.061
  const h=(tram?p.low+.812:p.high+.913)-y
  const side=Math.sign(d)
  b.at(x,y,z,Math.atan2(-p.nx,-p.nz),()=>{
    if(tram){
      b.pipe([0,-.092,0],[0,h,0],.081,steel,'metal',.047,b.level?5:8)
      b.pipe([0,-.117,0],[0,.357,0],.122,joint,'metal',.114,6)
    }else{
      b.box(0,.125,0,.536,.431,.526,cast,'pierFace',.667)
      if(b.level)b.box(0,h*.5,0,.219,h,.206,steel,'metal')
      else{
        b.box(0,h*.5,0,.027,h,.218,0x596061,'metal')
        for(const s of [-1,1]){
          b.box(0,h*.5,.11*s,.205,h,.023,steel,'metal')
          b.box(.142*s,.403,.138*s,.047,.13,.047,joint,'metal')
        }
        b.box(0,.342,0,.416,.073,.417,joint,'metal')
        b.box(0,h+.013,0,.235,.027,.27,silver,'metal')
      }
      for(const k of [h-.158,h-1.529])b.box(0,k,0,.257,.158,.26,joint,'metal')
    }
    b.hit(0,0,tram?.208:.463,tram?.208:.463)
  })
  if(tram){
    b.line(...point(p,d,p.low+.18),...point(p,-side*.309,p.low+.18),.064,.045,steel,'metal')
    b.line(...point(p,d,p.low+.732),...point(p,d*.286,p.low+.18),.03,.034,joint,'metal')
    b.line(...point(p,0,p.low+.18),...point(p,0,p.low),.048,.048,joint,'metal')
    return
  }
  const brace=(a,u,c,v,w,col=steel)=>b.line(...point(p,a,u),...point(p,c,v),w,w,col,'metal')
  brace(d,p.high+.742,-side*.316,p.high+.038,.047)
  brace(d,p.high-.623,d*.278,p.high+.218,.066)
  brace(d*.51,p.high-.019,d*.275,p.low+.148,.047)
  brace(d*.365,p.low+.143,0,p.low,.037,joint)
  brace(0,p.high+.105,0,p.high-.016,.046,joint)
  if(!b.level)for(const h of [.741,-.623]){
    const t=h>0?p.high+.48:p.high-.291
    b.pipe(point(p,d*.943,p.high+h*.924),point(p,d*.727,t),.053,porcelain,'metal',.053,6,false)
    for(let j=0;j<4;j++){
      const f=j*.25
      const u=d*(.937-f*.212),v=(p.high+h*.924)*(1-f)+t*f
      b.pipe(point(p,u,v),point(p,u-.024*side,v),.094,porcelain,'metal',.091,6,false)
    }
  }
}
const silver=0xa1a59f

function wireSpan(b,p,q,kind,diameter){
  const a=[p.x,p[kind],p.z],c=[q.x,q[kind],q.z]
  if(b.level){
    b.face('lookoutRail',line,a,c,[q.x,q[kind]+diameter,q.z],[p.x,p[kind]+diameter,p.z])
    return
  }
  b.line(...a,...c,diameter,diameter,line,'metal')
}
export function overhead(b,e){
  const tram=!!(e.mask&TRAM)
  if(b.level===2||!(e.mask&WIRE||tram)||tram&&e.mask&SERVICE)return
  const span=tram?trolleySpan:poleSpacing
  const pieces=tram?1:6
  let p=wiredProfile(e,0)
  function interval(q,anchor){
    const x=(p.x+q.x)*.5,z=(p.z+q.z)*.5
    if(b.covers(x,z)&&q.u-p.u>.009){
      wireSpan(b,p,q,'low',.0184)
      if(!tram){
        wireSpan(b,p,q,'high',.0173)
        if(anchor&&!b.level)b.line(p.x,p.low,p.z,p.x,p.high,p.z,.011,.011,line,'metal')
      }
    }
    p=q
  }
  const step=span/pieces
  let piece=Math.ceil(e.a.u/step)
  for(;piece*step<e.b.u;piece++){
    const t=(piece*step-e.a.u)/e.len
    const q=wiredProfile(e,t)
    if(!(piece%pieces)&&b.covers(q.x,q.z))support(b,e,q,tram)
    interval(q,true)
  }
  interval(wiredProfile(e,1),false)
}
