// Weatherboard gables on open structures and sashes with a pitched
// head. All measurements use the same surveyed wing frame as the roof.
import {level,knots} from './architecture-wing-math.js'
import {shade} from '../mesh.js'
import {panelPaint,sampledTones} from './architecture-street-cladding.js'
import {roomCoordinates} from './architecture-rooms.js'

// The sill and both sloping heads cut one aperture. Keep neighbouring
// panes in the same room even where a pane crosses the centreline.
export function pitchedLight(b,p,q){
  const {l,r,a,c,bar,peak:[rise,side]}=q
  const x=(l+r)*.5,high=c+rise
  const top=u=>high-rise*Math.abs(u-x)/(r-x)
  const trim=p.frame,back=-.136
  const sash=(L,R,z,col,room)=>{
    const knots=L<x&&R>x?[L,x,R]:[L,R]
    for(let j=1;j<knots.length;j++){
      const U=knots[j-1],V=knots[j],A=top(U),D=top(V)
      const u=(U-l)/(r-l),v=(V-l)/(r-l)
      b.face(room?'housePane':'paint',col,[U,a,z],[V,a,z],[V,D,z],[U,A,z],
        [u,0,v,0,v,(D-a)/(high-a),u,(A-a)/(high-a)])
    }
  }
  const from=b.batches.get('housePane')?.u.length??0
  const bounds=[l,...bar,r]
  for(let i=1;i<bounds.length;i++){
    const L=bounds[i-1],R=bounds[i]
    const open=b.level<2&&(side<0&&i===1||side>0&&i===bounds.length-1)
    if(!open){
      sash(L,R,-.091,0x5a6264,true)
      continue
    }
    // The angle is approximate. A solid reveal behind the open leaf
    // stops light leaking through the unmodelled roof void.
    sash(L,R,back,0x23252c,false)
    const hinge=side<0?L:R
    b.at(hinge,0,.027,side*1.12,()=>b.at(-hinge,0,0,0,()=>{
      sash(L,R,0,0x535c60,true)
      b.box((L+R)*.5,a+.033,0,R-L,.072,.066,trim)
      b.line(L,top(L)-.034,0,R,top(R)-.034,0,.064,.064,trim)
      for(const u of [L,R])b.box(u,(a+top(u))*.5,0,.054,top(u)-a,.064,trim)
    }))
  }
  roomCoordinates(b,from,p,{x,y:(a+high)*.5})
  for(const u of bounds){
    const width=u===l||u===r?.092:.072
    b.box(u,(a+top(u))*.5,-.039,width,top(u)-a+.036,.213,trim)
    if(!b.level)b.box(u,(a+top(u))*.5,-.081,width+.018,top(u)-a,.046,shade(trim,.378))
  }
  for(const [i,j] of [[l,x],[x,r]]){
    b.line(i,top(i),-.028,j,top(j),-.028,.103,.242,trim)
    if(!b.level)b.line(i,top(i)+.056,.058,j,top(j)+.056,.058,.021,.109,shade(trim,.746))
  }
  b.box(x,a-.008,-.014,r-l+.167,.087,.292,trim)
  if(!b.level)b.box(x,a-.063,.026,r-l+.076,.038,.112,shade(trim,.713))
}

export function openGable(b,m,p,roof,section,base,elevation){
  supports(b,p,section,base,elevation)
  const e=roof.carport
  const {base:[ox,oz,c,s],carport:{head,posts,jamb,returnDepth:d,mm}}=section
  const paint={...panelPaint(sampledTones(m),e,p),material:'siding',brick:false,wallCourse:mm*.001}
  const l=-e.w*.5,r=-l,x=l+jamb[0],u=r-jamb[1]
  const top=q=>e.tier(e.cx+q*e.nz,e.cz-q*e.nx)-base
  const ground=(t,z)=>b.ground(e.cx+t*e.nz+z*e.nx,e.cz-t*e.nx+z*e.nz)-base
  b.at(e.cx,base,e.cz,e.yaw,()=>{
    const stations=e.tier.bends(e).slice(1,-1).map(q=>l+q*e.w)
    const low=Math.min(...[l,x,u,r].flatMap(t=>[ground(t,0),ground(t,-d)]))-.185
    elevation(b,paint,l,r,low,top,stations,[{l:x,r:u,a:low,c:head,d:head}])
    b.box((x+u)*.5,head+.043,-d*.5,u-x,.091,d,p.trim)
    if(b.level<2){
      b.box((x+u)*.5,head+.034,.046,u-x+.116,.094,.062,p.trim)
      b.box((x+u)*.5,head+.095,.061,u-x+.169,.031,.087,p.frame)
    }
    for(const [i,j,offset] of [[l,x,-1],[u,r,1]]){
      b.hit((i+j)*.5,-d*.5,j-i,d)
      b.box((i+j)*.5,(low+head)*.5,-d*.5,j-i,head-low,d-.032,shade(paint.body,.812))
      const stile=offset>0?i:j
      b.box(stile,(head+low)*.5,.027,.097,head-low+.082,.084,p.trim)
    }
  })
  for(const [a,v,w] of posts){
    const x=ox+c*a+s*v,z=oz+s*a-c*v,low=b.ground(x,z)-.22
    const h=e.tier(x,z)-.091
    b.at(x,0,z,Math.atan2(-s,c),()=>{
      b.hit(0,0,w,w)
      b.box(0,(h+low)*.5,0,w,h-low,w,p.trim)
    })
  }
  if(b.level<2)for(let i=0;i<2;i++){
    const end=([a,v])=>[ox+c*a+s*v,base+head+.121,oz+s*a-c*v]
    b.line(...end(posts[i]),...end(posts[i+2]),.246,.141,shade(p.trim,.91))
  }
}

// Close an exposed rear rake as well as its street-facing partner.
// The posts, low porch walls and clear opening share a single frame.
function supports(b,p,section,base,elevation){
  const {base:[ox,oz,c,s],roofs,carport:{wing,head,posts,porch}}=section
  const ground=(u,w)=>b.ground(ox+c*u+s*w,oz+s*u-c*w)-base
  function fascia(index,l,r,w,beam){
    const planes=roofs[index][1]
    const top=x=>level(planes,x,w)
    const bends=knots(planes,[l,w],[r,w]).slice(1,-1).map(t=>l+t*(r-l))
    b.at(0,0,-w,0,()=>{
      elevation(b,p,l,r,beam,top,bends,[])
      b.box((l+r)*.5,beam+.042,-.074,r-l+.112,.128,.214,p.trim)
      if(b.level<2)b.box((l+r)*.5,beam+.087,.042,r-l+.182,.036,.075,p.frame)
    })
  }
  b.at(ox,base,oz,Math.atan2(-s,c),()=>{
    const [[u,w],[x]]=posts.slice(2)
    fascia(wing,u,x,w,head)
    if(!porch)return
    const [index,l,r,a,d,left,right,rail,beam]=porch
    fascia(index,l,r,a,beam)
    const cheek=(x,z,u,w)=>{
      const low=Math.min(ground(x,z),ground(u,w))-.16
      const width=Math.hypot(x-u,z-w)
      b.at(x,0,-z,Math.atan2(w-z,u-x),()=>{
        b.hit(width*.5,0,width,.118)
        b.box(width*.5,(rail+low)*.5,-.062,width,rail-low,.107,shade(p.body,.871))
        elevation(b,p,0,width,low,()=>rail,[],[])
        b.box(width*.5,rail+.004,-.039,width+.094,.048,.213,p.trim)
      })
    }
    cheek(l,a,left,a)
    cheek(right,a,r,a)
    cheek(l,d,l,a)
    cheek(r,a,r,d)
    for(const u of [l,r]){
      const planes=roofs[index][1]
      const low=ground(u,a)-.124,h=level(planes,u,a)-.063
      b.box(u,(h+low)*.5,-a,.139,h-low,.146,p.trim)
      // Continue through the post to the rake. A bracket ending
      // below the pitched soffit must bear on this projecting beam.
      const lip=Math.min(a,roofs[index][0][2]+.079)
      const tip=a+(lip-a)*.762
      b.line(u,level(planes,u,lip)-.164,-lip,u,level(planes,u,d)-.164,-d,.186,.156,p.trim)
      if(!b.level&&a-tip>.135)
        b.line(u,beam-.246,-a,u,level(planes,u,tip)-.234,-tip,.072,.076,p.trim)
    }
    for(const u of [left,right]){
      const low=ground(u,a)-.124
      b.box(u,(low+rail)*.5,-a-.045,.089,rail-low+.023,.171,p.trim)
    }
  })
}
