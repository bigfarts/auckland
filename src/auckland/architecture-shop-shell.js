// The same wall, parapet, roof and setback geometry is used by the
// walking worker and the packed skyline. A lower return is an attached
// part of the shop. It must not become the eave of the entire building.
import {shopSection} from './architecture-shop-sections.js'
import {shopElevation,currentFascia} from './architecture-shop-colours.js'
import {retailWalk} from './architecture-walk.js'
import {arcades,storeys} from './architecture-arcades.js'
import {facade} from './architecture-survey-wall.js'

function edge(a,b){
  const [x,z]=a,[u,v]=b,dx=u-x,dz=v-z,w=Math.hypot(dx,dz)
  return {x,z,u,v,w,cx:(x+u)*.5,cz:(z+v)*.5,nx:-dz/w,nz:dx/w,yaw:Math.atan2(-dz,dx)}
}
function spans(f,rear,q){
  const left=[f.x,f.z],right=[f.u,f.v],end=[rear.u,rear.v],last=[rear.x,rear.z]
  const cut=(a,b)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1]
    const k=q.depth/(-dx*f.nx-dz*f.nz)
    return [a[0]+k*dx,a[1]+k*dz]
  }
  const inside=q.wing?[cut(left,end),cut(right,last)]:[end,last]
  return [[left,right],inside,[end,last]]
}
function cover(b,tint,[l,r],[a,c],head,tail){
  const point=([x,z],y)=>[x,y,z]
  const d=Math.hypot(l[0]-a[0],l[1]-a[1],head-tail)/.882
  const w=Math.hypot(l[0]-r[0],l[1]-r[1])/.882
  const prior=b.mode
  if(b.level===3)b.mode=19
  b.face('archIron',tint,point(l,head),point(r,head),point(c,tail),point(a,tail),[0,0,w,0,w,d,0,d])
  if(b.level===3)b.mode=prior
}
function upper(w,base,low,head,tail,windows){
  const y=Math.min(head,tail)
  let prior=0
  for(const [x,width,sill,top,lights,meeting] of windows){
    const l=x-width*.5,r=x+width*.5
    if(l<prior||r>w.e.w||base+top>y-.02||base+sill<=low)continue
    w.fill(prior,l,low,y)
    w.window(l,r,low,base+top,{top:y,sill:base+sill,lights,meeting,room:true,
      seed:w.p.salt+Math.round(x*11)})
    prior=r
  }
  w.fill(prior,w.e.w,low,y)
  if(head>tail)w.poly([[0,y],[w.e.w,y],[0,head]])
  if(tail>head)w.poly([[0,y],[w.e.w,y],[w.e.w,tail]])
}

function parapet(w,tone,y,high,windows){
  const {e,p,b}=w
  w.fill(0,e.w,y,high)
  w.poly([[e.w,y-.03],[0,y-.03],[0,high],[e.w,high]],p.body,-.19)
  w.band(-.031,e.w+.031,high-.086,high+.027,.113,-.216,tone)
  if(b.level>=2)return
  w.band(0,e.w,high-.273,high-.218,.061,-.004,p.trim)
  for(let j=0;j<=windows.length;j++){
    const x=j===0?.117:j===windows.length?e.w-.117:(windows[j-1][0]+windows[j][0])*.5
    const pier=p.material==='archBlock'?y-1.068:high-.429
    w.band(x-.1,x+.1,pier,high+.101,.102,-.208,p.body)
    w.band(x-.134,x+.134,high+.077,high+.161,.136,-.238,tone)
  }
  if(tone!==p.trim)w.band(0,e.w,y-1.142,y-1.037,.154,-.016,p.trim)
  if(p.material==='archBlock'){
    w.band(0,e.w,y-1.311,y-1.142,.068,-.006,p.body)
    for(const [x,width,sill,head] of windows){
      const v=p.base+head
      w.band(x-width*.5-.126,x+width*.5+.126,v+.065,v+.185,.059,-.015,p.trim)
    }
  }
}

function shopfront(b,w,q,o,face,foot){
  const {p,e}=w
  const y=q.base+q.canopy
  const depth=face?Math.min(q.reach,face.clear):q.reach
  const thickness=o.sign.high
  let matched
  if(face&&b.level<2){
    const units=face.units.map(u=>{
      const fascia=currentFascia(o,u.label)
      if(!fascia)return u
      matched=u
      return {...u,fascia,sign:[fascia.face,fascia.ink]}
    })
    const front={...face,units,depth,thickness,head:q.canopy-thickness,retail:true}
    b.at(e.cx,q.base,e.cz,e.yaw,()=>storeys(b,e,p,front,q.base,foot-q.base,q.canopy))
    // Close the top of the shallow metal tray all the way to the wall.
    if(depth>.59)b.face('paint',0x898985,w.pos(0,y,0),w.pos(0,y,depth+.059),
      w.pos(e.w,y,depth+.059),w.pos(e.w,y,0))
  }else{
    w.fill(0,e.w,foot,y,0,0x575852)
    w.band(0,e.w,y-thickness,y,depth,0,p.trim)
  }
  return matched
}

function corner(w,q,o,tenant,foot){
  const {e,b,p}=w
  const y=q.base+q.canopy
  const tint=tenant?o.sign.face:p.trim
  let l=0
  if(o.service){
    const [d,width,h]=o.service,x=e.w-d
    l=x+width*.5
    w.fill(0,x-width*.5,foot,y,0,tint,'plaster')
    w.window(x-width*.5,l,foot,q.base+h,{sill:q.base+.16,door:true,top:y,sash:tint})
    w.band(x-width*.5-.231,l+.231,q.base+h+.046,q.base+h+.216,.636,0,tint)
  }
  w.fill(l,e.w,foot,y,0,tint,'plaster')
  const [length,depth]=o.turn
  const end=e.w+q.reach+.067,low=y-o.sign.high
  w.band(e.w-length,end,low,y,depth,0,tint)
  w.poly([[end,low],[e.w,low],[e.w,y],[end,y]],tint,0,'paint')
  if(b.level>=2)return
  const start=e.w-length
  // Sheet lining and light-gauge framing below the return.
  w.poly([[start,low-.019,.036],[end,low-.019,.036],[end,low-.019,depth-.012],
    [start,low-.019,depth-.012]],0xb1aaa0,0,'paint')
  for(let k=0;k<6;k++){
    const t=start+.084+(end-start-.168)*k/5
    b.line(...w.pos(t,low-.044,.029),...w.pos(t,low-.044,depth-.021),.061,.048,0x675b52)
  }
  for(const d of [.087,depth*.47,depth-.084]){
    b.line(...w.pos(start,low-.065,d),...w.pos(end,low-.065,d),.042,.041,0x675b52)
  }
  w.fill(e.w-length+.002,e.w+q.reach-.002,y-o.sign.high,y-o.sign.high+.036,depth+.006,p.frame,'paint')
  if(tenant){
    const x=e.w-length*.5+q.reach*.5
    b.at(e.cx,0,e.cz,e.yaw,()=>b.label(tenant.label.name,x-e.w*.5,y-o.sign.high*.5,
      depth+.009,(length+q.reach)*.577,o.sign.high*.84,o.sign.ink,tint,'vinyl'))
  }
  for(const t of [e.w-length+.317,e.w-1.716]){
    b.line(...w.pos(t,y+1.1,.114),...w.pos(t,y-.112,depth-.125),.038,.038,0x666464)
  }
}

export function surveyedRow(b,m,p){
  const q=shopSection(m.r)
  if(!q)return false
  const o=shopElevation(m.id)
  const lines=retailWalk(m,b.region).lines
  if(!lines||lines.length!==4)return false
  const f=lines[q.edge],rear=lines[(q.edge+2)%4]
  const [front,joint,last]=spans(f,rear,q)
  const {base}=q,top=base+q.crest,end=base+q.eave,cap=base+q.canopy
  const foot=base-(b.level===3?6.86:1.268)
  const shell={...p,base,body:o.body,trim:o.trim,frame:o.frame,material:o.masonry??'plaster',old:false}
  const face=b.level<2?arcades(b,m,lines,p).get(f):null
  const wall=segment=>facade(b,segment,shell)
  cover(b,q.tint,front,joint,top,end)
  const a=wall(f)
  const matched=shopfront(b,a,q,o,face,foot)
  upper(a,base,cap,top,top,o.front)
  parapet(a,o.coping??(o.masonry?0x797165:o.trim),top,top+o.cap,o.front)
  const left=wall(edge(joint[0],front[0])),right=wall(edge(front[1],joint[1]))
  if(o.turn)corner(left,q,o,matched,foot)
  else left.fill(0,left.e.w,foot,cap)
  const windows=(o.side||[]).map(([u,...v])=>[left.e.w-u,...v]).reverse()
  upper(left,base,cap,end,top,windows)
  upper(right,base,foot,top,end,[])
  for(const w of [left,right]){
    const l=w===left?0:w.e.w,r=w.e.w-l
    w.bar(l,end,r,top,.016,.097,o.trim)
    w.band(Math.max(0,r-.167),Math.min(w.e.w,r+.167),top-.136,top+o.cap,.04,-.068,o.body)
  }
  const back=wall(edge(joint[1],joint[0]))
  const lower=q.wing?base+q.wing:foot
  back.fill(0,back.e.w,lower,end)
  if(q.wing){
    cover(b,q.tint,joint,last,lower,lower)
    for(const side of [edge(last[0],joint[0]),edge(joint[1],last[1]),rear])
      wall(side).fill(0,side.w,foot,lower)
  }
  return true
}
