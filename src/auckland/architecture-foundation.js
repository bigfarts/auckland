import {shade} from '../mesh.js'
import {clamp} from './world.js'
import {rib,ledge} from './architecture-trims.js'

// The columns on a long frontage can straddle a lane or a cutting.
// Between the existing support samples check at the spacing of the
// survey. Extend only exposed plinths, leaving clearances, thresholds
// and storeys where they were. No extra faces are needed.
export function wallSeat(b,e,foot,bays=2){
  const steps=Math.ceil(e.w/(bays*1.09))
  let bed=Infinity
  for(let i=0;i<bays;i++)for(let j=1;j<steps;j++){
    const x=e.w*((i+j/steps)/bays-.5)
    bed=Math.min(bed,b.ground(e.cx+e.nz*x,e.cz-e.nx*x))
  }
  return bed<foot+.103?bed-.36:foot
}

// A long wall can cross an entire gully between its endpoints. Sample the
// full run against the same terrain used for steps. Bury a small allowance
// below the lowest contact to cover transitions to coarser terrain meshes.
export function terrainBand(grade,w,under,level){
  const n=Math.max(2,Math.min(96,Math.ceil(w/(level===0?.67:level===1?1.237:2.007))))
  let low=Infinity,high=-Infinity,sum=0
  const edge=[]
  for(let i=0;i<=n;i++){
    const x=w*(i/n-.5),y=grade(x,0)
    if(level<2)edge.push({x,y})
    low=Math.min(low,y)
    high=Math.max(high,y)
    sum+=y*(i===0||i===n?.5:1)
  }
  const foot=under==null?Math.min(-.47,low-.39-level*.183):.039
  // The increasingly deep skirt hides cracks against coarser terrain.
  // Its extra depth must never move a sill or buy an extra storey.
  const storeyFoot=under==null?Math.min(-.47,low-.39):.039
  return {edge,low,high,mean:sum/n,foot,storeyFoot}
}
function face(b,l,r,low,top,z,colour,id='paint',shade=.43){
  if(r<=l||top<=low)return
  b.face(id,colour,[l,low,z],[r,low,z],[r,top,z],[l,top,z],null,[shade,shade,.86,.86])
}
function vent(b,x,y,w,c){
  const l=x-w*.5,r=x+w*.5
  face(b,l-.022,r+.022,y-.106,y+.103,.018,0x57544e)
  face(b,l,r,y-.08,y+.07,.034,0x2b2c2a)
  for(let i=0;i<3;i++){
    const a=y-.057+.044*i
    face(b,l+.008,r-.008,a,a+.023,.042,c)
  }
}
function slat(b,x,z,l,r,y,col){
  if(r-l<.04)return
  const u=Math.max(x,l)
  if(r-u<.037)return
  face(b,u,r,y-.038,y+.037,z,col,'paint',.614)
  if(!b.level)b.face('paint',shade(col,.47),[u,y-.037,.002],[r,y-.037,.002],[r,y-.037,z],[u,y-.037,z])
}
function laths(b,l,r,top,edge,low,trim){
  // Clip the base of each horizontal batten to the grade. A dark reveal
  // remains behind the open strips, between the timber support piles.
  const stop=Math.max(top-1.428,low+.028)
  const tone=shade(trim,.714)
  for(let y=top-.073;y>stop;y-=.107){
    let start=edge[0].y<y?edge[0].x:null
    for(let i=1;i<edge.length;i++){
      const a=edge[i-1],d=edge[i]
      if((a.y<y)===(d.y<y))continue
      const x=a.x+(d.x-a.x)*(y-a.y)/(d.y-a.y)
      if(start!=null){slat(b,l,.062,start,Math.min(x,r),y,tone);start=null}
      else start=x
    }
    if(start!=null)slat(b,l,.062,start,r,y,tone)
  }
}
function timber(b,p,grade,l,r,top,edge,low){
  const n=Math.max(1,Math.ceil((r-l)/2.153))
  const step=(r-l-.117)/n
  const colour=p.modern?0x51483d:p.trim
  const sheltered=p.old||top-low<1.869||p.salt%3!==0
  if(sheltered)laths(b,l,r,top,edge,low,colour)
  if(step<.46)return
  let last
  for(let i=0;i<=n;i++){
    const x=l+.058+i*step
    const y=grade(x,.053)
    if(y>top-.123){last=null;continue}
    const visible=top-y
    const raw=visible>1.53
    const pile=raw?0x716052:shade(colour,.867)
    if(b.level){face(b,x-.067,x+.067,y-.069,top-.018,.078,pile);continue}
    rib(b,x,y-.109,top-.019,.126,.119,pile)
    if(visible>.612){
      b.box(x,y+.071,.065,.218,.389,.218,0x797873,'plaster',.42)
      face(b,x-.071,x+.071,y+.282,y+.336,.147,0x51504a)
    }
    if(raw&&last&&last.low<top-1.414&&step>1.116){
      const from=last.x,to=x
      const left=i%2===0
      const span=top-Math.max(last.low,y)-.537
      b.line(left?from:to,top-.194,.109,left?to:from,top-.194-span,.109,.106,.063,0x6a5947)
      if(span>1.8)b.line(left?to:from,top-.194,.117,left?from:to,top-.194-span,.117,.109,.073,0x74624f)
    }
    last={x,low:y}
  }
  if(!b.level)ledge(b,l,r,top-.032,.097,.137,colour)
}
function solid(b,p,grade,l,r,top,low){
  const n=Math.max(1,Math.floor((r-l)/1.91))
  if(r-l<.76)return
  const trim=p.modern?0x555556:p.brick?0x979080:0xb8b4a3
  const cast=top-low>.577
  const cell=(r-l)/n
  for(let i=0;i<n;i++){
    const x=l+cell*(i+.5)
    const gap=top-grade(x,.052)
    if(gap<.398)continue
    if(!p.shed&&(!p.modern||p.salt%3===1))vent(b,x,top-.229,clamp(cell*.257,.279,.525),trim)
    if(cast&&gap>1.339&&i%2===1){
      const bottom=grade(x,.061)-.117
      rib(b,x,bottom,top-.374,.168,.141,shade(trim,.71))
    }
  }
}
// The bottom room may daylight at one end and be cut into the bank at
// the other. Carry masonry up to the grade before the weatherboards
// resume. Keep a common 200 mm course datum as the floor changes from
// one room to the next. Leave the openings and floor heights alone.
function bank(b,p,edge,top,grade,plan,head){
  const {steps,garage,windows}=plan
  const colour=p.brick?0x938779:p.modern?0x888783:0x9a958a
  const cap=p.modern?0x666760:0x858375
  // Sit ahead of the 126 mm timber drip below a picture panel.
  // Keep the outer bevel inside the walking clearance of the wall.
  const depth=.131
  const runs=[]
  let last
  function course(a,c){
    const l=a.x,r=c.x
    if(Math.max(a.y,c.y)+.132<top+.158)return
    if(steps&&r>steps.l-.157&&l<steps.r+.157)return
    if(garage&&r>garage.t-garage.w*.5-.209&&l<garage.t+garage.w*.5+.209)return
    let limit=head-.374
    for(const w of windows){
      if(r<=w.l-.181||l>=w.r+.181)continue
      limit=Math.min(limit,w.projected?w.base-.167:w.a-.174)
    }
    // Both edges of the toe must bear and the coping must clear the
    // sill, including its projecting trim, on the uphill end.
    const u=grade(l,depth),v=grade(r,depth)
    const high=Math.max(a.y,c.y,u,v,grade((l+r)*.5,depth))+.132
    // Split steep banks before a panel becomes a tall parapet at
    // its downhill end. Avoid one-course jumps on nearly flat lawns.
    if(r-l>.409&&high-Math.min(u,v)>.438){
      const x=(l+r)*.5,m={x,y:grade(x,0)}
      course(a,m)
      course(m,c)
      return
    }
    let y=Math.min(Math.ceil((high+.043)*5)*.2,limit-.039)
    if(y<high+.018)return
    if(last&&last.r===l&&last.y>=high+.019&&last.y<=Math.min(high+.272,limit-.039))y=last.y
    const foot=Math.min(u,v,a.y,c.y)-.147
    if(last&&last.r===l&&last.y===y){
      last.r=r
      last.foot=Math.min(last.foot,foot)
    }else runs.push(last={l,r,y,foot})
  }
  for(let i=1;i<edge.length;i++)course(edge[i-1],edge[i])
  // Share one face along a constant course, closing only the exposed
  // part of each riser. Continue the bond through the changes of level.
  for(let i=0;i<runs.length;i++){
    const {l,r,y,foot:a}=runs[i],c=y+.037
    b.face('archBlock',colour,[l,a,depth],[r,a,depth],[r,y,depth],[l,y,depth],
      [l,a,r,a,r,y,l,y],[.431,.431,.817,.817])
    b.face('paint',cap,[l,y,depth],[r,y,depth],[r,c,.135],[l,c,.135],null,[.682,.682,.894,.894])
    b.face('paint',cap,[l,c,.135],[r,c,.135],[r,c,0],[l,c,0],null,[1,1,.714,.714])
    function close(x,next,f,d){
      const h=next&&next.l<=x&&next.r>=x?next.y+.037:a
      if(h>=c)return
      b.face('paint',colour,[x,h,f],[x,h,d],[x,c,d],[x,c,f],null,[.514,.514,.817,.817])
      const edge=[x,c,depth],u=[x,c,.135]
      b.face('paint',cap,[x,y,depth],f?edge:u,f?u:edge)
    }
    close(l,runs[i-1],0,depth)
    close(r,runs[i+1],depth,0)
  }
}

/** The two visible ends of a wall are not always adjacent in the footprint.
 * A doorway can interrupt a run, stepped units meet at different heights,
 * and the distance mesh may omit a return. Collect the strips that were
 * actually drawn, including short sides on the other side of an opening.
 */
export function baseTrim(b,p,l,r,y,material,trim,cuts){
  const masonry=material==='archBrick'||material==='archBlock'||material==='plaster'
  const depth=masonry?.042:.093
  const colour=masonry?material==='archBrick'?0xaea396:shade(trim,.748):shade(trim,.863)
  const add=(a,c)=>{
    if(c-a<.018)return
    const left=b.worldPoint(a,y,0),right=b.worldPoint(c,y,0)
    const w=c-a,nx=(left.z-right.z)/w,nz=(right.x-left.x)/w
    p.baseTrims.push({left,right,w,nx,nz,depth,colour,masonry})
  }
  let start=l
  if(cuts)for(const q of cuts){
    if(q.a>=y+.092||q.r<=start)continue
    add(start,Math.min(q.l,r))
    start=Math.max(start,q.r)
  }
  add(start,r)
}

// Intersect the exposed faces in plan. Give both sides one common
// mitre, even where another finish stands further out from the wall.
// A very acute notch or a tiny reveal is safer with closed ends.
function mitre(a,c){
  const dot=a.nx*c.nx+a.nz*c.nz
  if(dot<-.48)return
  const sin=a.nz*c.nx-a.nx*c.nz
  let u=0,v=0
  if(Math.abs(sin)<.01){
    if(a.depth!==c.depth)return
  }else{
    u=(c.depth-dot*a.depth)/sin
    v=(a.depth-dot*c.depth)/sin
    if(Math.abs(u)>.199||Math.abs(v)>.199||u<-.44*a.w||v<-.44*c.w)return
  }
  const x=a.right.x+a.nx*a.depth+a.nz*u
  const z=a.right.z+a.nz*a.depth-a.nx*u
  c.start=a.end=[x,z]
}

export function finishBaseTrims(b,trims){
  if(!trims?.length)return
  for(const a of trims)for(const c of trims){
    if(a===c||c.start||Math.abs(a.right.y-c.left.y)>.0001)continue
    if(Math.abs(a.right.x-c.left.x)+Math.abs(a.right.z-c.left.z)>.0001)continue
    mitre(a,c)
    break
  }
  for(const {left:l,right:r,nx,nz,depth:d,colour,masonry,start,end} of trims){
    // Give the cap a small fall away from the wall. Carry the rough
    // concrete through masonry bases and retain painted timber on boards.
    const low=l.y-.046,top=l.y+.088,lip=top-.012
    const [x,z]=start??[l.x+nx*d,l.z+nz*d]
    const [u,v]=end??[r.x+nx*d,r.z+nz*d]
    const a=[x,low,z],c=[u,low,v],f=[u,lip,v],h=[x,lip,z]
    const k=[l.x,low,l.z],m=[r.x,low,r.z],n=[r.x,top,r.z],q=[l.x,top,l.z]
    const id=masonry?'plaster':'paint'
    b.face(id,colour,a,c,f,h,null,[.527,.527,.925,.925])
    b.face(id,colour,h,f,n,q,null,[1,1,.674,.674])
    b.face(id,colour,k,m,c,a,null,[.335,.335,.585,.585])
    if(!start)b.face(id,colour,k,a,h,q,null,[.365,.513,.826,.494])
    if(!end)b.face(id,colour,c,m,n,f,null,[.513,.365,.494,.826])
  }
}

export function foundation(b,p,band,l,r,top,grade,plan,head){
  const {foot,edge,low}=band
  const garage=plan?.garage,opening=plan?.roller
  if(!b.level&&head!=null&&plan&&!p.shed&&band.high+.132>top+.209&&r-l>1.23){
    bank(b,p,edge,top,grade,plan,head)
  }
  if(foot>top-.005||r-l<.01)return
  const gap=top-low-.132
  const piled=!p.shed&&!p.brick&&gap>(p.old?.347:p.modern?1.38:.732)
  const tint=piled?0x393733:p.modern?0x757674:p.brick?0xa49784:0x9a958c
  const blocks=!piled&&gap>.228&&b.level<2&&!p.shed
  // A sunken garage has a true reveal. The plinth and the board
  // against the grade must break at the same jambs as the wall.
  const base=(a,c,h)=>face(b,a,c,foot,h,.001,tint,blocks?'archBlock':'plaster',piled?.246:.437)
  if(opening&&top>opening.a){
    base(l,opening.l,top)
    base(opening.l,opening.r,opening.a)
    base(opening.r,r,top)
  }else base(l,r,top)
  if(b.level===2||gap<.231||r-l<.53)return
  const bays=garage?[[l,garage.t-garage.w*.5-.127],[garage.t+garage.w*.5+.127,r]]:[[l,r]]
  for(const [a,c] of bays){
    if(c-a<.556)continue
    if(piled)timber(b,p,grade,a,c,top,edge,low)
    else if(!b.level)solid(b,p,grade,a,c,top,low)
  }
}
