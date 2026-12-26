// The upper envelope of a gable is a succession of surveyed straight roof
// segments. Clip each lapped board to that polyline. The top row may
// taper to a point while the grain continues around the middle joint.
import {shade} from '../mesh.js'
import {clamp,noise} from './world.js'
import {bead,boardOffset,gableCourse} from './architecture-panelling.js'
import {veneerUV} from './architecture-veneer.js'
import {recess} from './architecture-recess.js'

export function gableLaps(b,e,l,r,u,v,base,p,col,course){
  const shingle=p.craft&&p.material==='siding'&&e.w>3.21&&p.salt%4!==0&&p.wallCourse==null&&!p.mappedWall
  const pitch=shingle?.189:(course?.span??gableCourse(p).span)/21
  const offset=shingle?.026:p.old?.029:.022
  const A=u-base,C=v-base,high=Math.max(A,C)
  const rise=C-A,w=r-l
  if(high<.068||w<.017||high>8.75)return false
  const {x,z,nx,nz}=e
  const on=(s,h,d)=>[x+nz*s+nx*d,base+h,z-nx*s+nz*d]
  const at=(h)=>l+w*clamp((h-A)/rise,0,1)
  const left=h=>rise>.00001?at(h):l
  const right=h=>rise<-.00001?at(h):r
  const lap=.014
  for(let j=0;j*pitch<high+lap;j++){
    const a=j*pitch-lap,c=Math.min(a+pitch,high),k=Math.min(A,C)
    const seed=noise(j,18,p.salt)
    const tone=shade(col,shingle?.834+.157*seed:.943+.104*seed)
    const depth=t=>.004+offset*(1-(t-a)/pitch)
    // A new stagger each row, preserving grain across a change of slope.
    const uv=(s,h)=>shingle?[s+(j%2)*.0675+j*.405,seed+h]:[(j+.199+.721*(h-a)/pitch)/21,seed+s/2.4]
    const strip=(m,n)=>{
      if(n-m<.0003)return
      const i=left(m),u=right(m),s=left(n),t=right(n)
      if(u-i<.0005)return
      const d=depth(m),f=depth(n)
      const P=on(i,m,d),Q=on(u,m,d),R=on(t,n,f),S=on(s,n,f)
      const lighting=(q,h)=>.657+.294*clamp((A+rise*(q-l)/w-h)/.813,0,1)
      const light=[lighting(i,m),lighting(u,m),lighting(t,n)*.873,lighting(s,n)*.873]
      b.face(shingle?'batten':'siding',tone,P,Q,R,t-s<.0005?null:S,
        [...uv(i,m),...uv(u,m),...uv(t,n),...uv(s,n)],light)
      if(m===a)b.face('paint',shade(tone,.476),on(i,m,.002),on(u,m,.002),Q,P)
    }
    if(k>a&&k<c){strip(a,k);strip(k,c)}
    else strip(a,c)
  }
  return true
}

// A registered brick pier can continue into the rake beside a field of
// boards. Interpolate only the inner edge of the existing roof strip.
// The plate, apron, outlet and ridge all keep their actual endpoints.
export function gableBands(b,e,l,r,a,d,y,{bands,low}){
  const point=s=>{
    const t=(s-l)/(r-l)
    return {x:a.x+t*(d.x-a.x),y:a.y+t*(d.y-a.y),z:a.z+t*(d.z-a.z)}
  }
  let start=0
  for(const {end,paint:p} of bands){
    const stop=end*e.w,left=Math.max(l,start),right=Math.min(r,stop)
    const sides=[start,stop]
    start=stop
    if(right-left<.00001)continue
    const u=point(left),v=point(right)
    if(Math.max(u.y,v.y)<y+.00001)continue
    if(p.brick){
      gablePanel(b,e,left,right,u,v,y,p.body,{veneer:p,low},true,false)
      continue
    }
    const course=gableCourse(p)
    if(b.level||!gableLaps(b,e,left,right,u.y,v.y,y,p,p.body,course)){
      const A=[u.x,y,u.z],B=[v.x,y,v.z],C=[v.x,v.y,v.z],D=[u.x,u.y,u.z]
      const x=course.first,s=left/2.4,t=right/2.4
      const U=x+(u.y-y)/course.span,V=x+(v.y-y)/course.span
      const material=b.level<2?'siding':'far'
      if(v.y<=y+.00001)b.face(material,p.body,A,B,D,null,[x,s,x,t,U,s],[.91,.68,.68])
      else b.face(material,p.body,A,B,C,u.y<=y+.00001?null:D,[x,s,x,t,V,t,U,s],[.91,.91,.68,.68])
    }
    if(!b.level)for(const at of sides){
      if(at<left||at>right||at<.02||at>e.w-.02)continue
      const q=point(at),h=q.y-y-.174
      if(h>.033)b.at(q.x,y,q.z,e.yaw,()=>b.box(0,h*.5,.019,.035,h,.038,p.body))
    }
  }
}

// Clip the two bends of a small head flashing where the inclined
// soffit meets the masonry. No plates across a doorway in the rake.
function drip(b,e,l,r,a,d,y,tone){
  const k=a.y-a.bottom-y-.026,h=d.y-d.bottom-y-.026
  if(k<=0&&h<=0)return
  const x=k>=0?l:l+(r-l)*k/(k-h)
  const u=h>=0?r:l+(r-l)*k/(k-h)
  if(u-x<.021)return
  const pt=(s,v,t)=>[e.x+e.nz*s+e.nx*t,y+v,e.z-e.nx*s+e.nz*t]
  const P=pt(x,0,.045),Q=pt(u,0,.045)
  b.face('paint',tone,pt(x,-.038,.045),pt(u,-.038,.045),Q,P,null,[.463,.463,.764,.764])
  b.face('paint',tone,P,Q,pt(u,.011,0),pt(x,.011,0))
}

// The running bond on the wall below is centred on e and measured
// vertically from the house datum. Vertical boards have a world offset.
// End the face precisely at the wall plate to avoid a coplanar stripe.
export function gablePanel(b,e,l,r,a,d,y,col,course,detail,clear){
  const {veneer,low,width,apron}=course
  const u=a.y>y+.0001?a.y:y,v=d.y>y+.0001?d.y:y
  let uv
  if(veneer)uv=veneerUV(veneer,l-e.w*.5,r-e.w*.5,y-low,v-low,u-low)
  else{
    const offset=boardOffset(e),s=(l+offset)/width,t=(r+offset)/width
    uv=[s,0,t,0,t,v-y,s,u-y]
    if(apron!=null&&!b.level&&clear)drip(b,e,l,r,a,d,y,apron)
  }
  const P=[a.x,y,a.z],Q=[d.x,y,d.z],R=[d.x,v,d.z],S=[a.x,u,a.z]
  const material=detail?veneer?'homeBrick':'batten':'far'
  const base=veneer?.733:.932
  if(v===y){
    uv[4]=uv[6];uv[5]=uv[7]
    b.face(material,col,P,Q,S,null,uv,[base,.693,.693])
  }else b.face(material,col,P,Q,R,u===y?null:S,uv,[u===y?.693:base,base,.693,.693])
}

const ebony=0x363634

function finial(b,p,x,peak,foot,d){
  const dark=p.salt%4===2?p.frame:p.trim
  const y=peak+.139
  b.box(x,(y+foot)*.5,d,.119,y-foot,.116,p.trim)
  if(b.level)return
  b.box(x,y-.029,d,.141,.067,.144,dark)
  b.box(x,y+.013,d,.177,.031,.173,p.trim)
  b.pipe([x,y+.021,d],[x,y+.167,d],.049,p.trim,'paint',.064,8,false)
  b.pipe([x,y+.167,d],[x,y+.336,d],.065,p.trim,'paint',.008,8)
  b.box(x,foot+.034,d,.148,.055,.148,dark)
  b.pipe([x,foot,d],[x,foot-.113,d],.064,p.trim,'paint',.033,8)
}

// A ridge vent, back grille and angled timber blades. This deliberately
// stays below the open-work gable screen so both have a real shadow edge.
function vent(b,p,x,y,w,h){
  const l=x-w*.5,r=x+w*.5,a=y-h*.5,c=y+h*.5
  const paint=p.old?p.trim:p.modern?p.frame:p.trim
  const blade=p.salt%4===0?p.frame:paint
  const dark=shade(ebony,.693)
  b.face('paint',dark,[l,a,.058],[r,a,.058],[r,c,.058],[l,c,.058])
  if(b.level){
    b.box(x,y,.084,w+.137,h+.119,.119,paint)
    return
  }
  for(const s of [l,r])bead(b,s-.033,s+.033,a,c+.019,.017,.119,paint)
  bead(b,l-.077,r+.077,a-.052,a+.013,.013,.166,paint)
  bead(b,l-.077,r+.077,c-.019,c+.072,.013,.169,paint)
  const n=Math.max(3,Math.round(h/.077))
  for(let i=0;i<n;i++){
    const u=a+h*(i+.083)/n,v=u+h*.71/n
    b.face('paint',blade,[l,u,.134],[r,u,.134],[r,v,.067],[l,v,.067],null,[.66,.66,.91,.91])
    b.face('paint',shade(blade,.672),[l,u-.019,.134],[r,u-.019,.134],[r,u,.134],[l,u,.134])
  }
  if(w>.74)bead(b,x-.029,x+.029,a,c,.065,.137,paint)
  recess(b,{left:l-.24,right:r+.24,base:a-.216,head:c+.147,z:.038},x,y,w+.088,h+.063,.199,.43)
}

function crest(b,p,h,X,peak,span,head){
  const gap=peak-head
  const long=gap>1.41
  const y=peak-Math.min(long?gap*.46:gap*.563,1.124)
  const breadth=span*(p.salt%3===1?.895:.73)
  const post=.321
  const front=p.salt%6===3?p.frame:p.trim
  const elbow=p.salt%4>=2
  finial(b,p,X,peak,y-.178,post)
  for(const sign of [-1,1]){
    const u=X+sign*breadth
    const edge=h(u)-.146
    const rail=elbow?Math.min(y,edge):y
    b.beam(X,rail,u,edge,.274,.073,.088,front)
    if(b.level)continue
    const count=Math.floor(breadth/.208)
    for(let j=1;j<count;j++){
      const i=breadth*j/count
      const x=X+i*sign,top=h(x)-.132
      const bot=rail+(edge-rail)*i/breadth
      if(top<=bot+.037)continue
      b.box(x,(top+bot)*.5,.265,.046,top-bot,.062,p.trim)
      if(p.salt%3===1&&top-bot>.229)b.box(x,bot+.084,.265,.069,.067,.079,front)
    }
    if(elbow){
      const q=X+sign*breadth*.482
      b.beam(X,y-.057,q,h(q)-.144,post,.071,.074,p.trim)
      if(rail<y-.184)b.box(X,(rail+y)*.5,.27,.118,y-rail+.083,.094,p.trim)
    }
  }
  if(y-head>.963&&h(X-.568)>head+1.028&&h(X+.568)>head+1.028&&p.salt%5!==1)
    vent(b,p,X,head+Math.min(.857,(y-head)*.523),gap>2.347?.877:.646,.387)
}

// Projecting outriggers sit just under the raking barge. Vary both the
// spacing and the frieze with the depth of the gable, preserving the actual
// ridge offset on a cross gable. The posts terminate at the sloping soffit.
function craftsman(b,p,h,X,peak,span,head,w){
  const tone=p.salt%4===2?p.frame:p.trim
  const rail=p.cottage?head-.016:head-.072
  const room=peak-rail
  const half=room>1.376?.419:.314
  const vented=room>1.218&&p.salt%5!==2
  const lintel=peak-Math.min(1.306,.437*room)
  const full=p.cottage||p.salt%4===0
  const count=Math.min(6,Math.round(span/.768))
  if(vented)vent(b,p,X,lintel,half*2,.257+.22*clamp((room-1.297)*.734,0,1))
  for(const sign of [-1,1]){
    const length=w*.5-sign*X-.054
    let end=0
    const step=.145
    for(let t=step;t<length;t+=step){
      if(h(X+t*sign)<rail+.303)break
      end=t
    }
    if(end<.482)continue
    // Keep the lower separating board continuous until the actual rake,
    // even where a long measured slope meets an off-centre ridge.
    const finish=h(X+sign*length)>rail+.051?length:Math.min(length,end+.288)
    const jamb=X+sign*finish
    if(full||room>1.393){
      const l=Math.min(jamb,X),r=Math.max(jamb,X)
      bead(b,l,r,rail-.049,rail+.069,.018,.144,tone)
      if(!b.level)bead(b,l,r,rail+.057,rail+.095,.044,.191,p.trim)
    }
    const spacing=span/count
    for(let i=1; i<=18&&i*spacing<end-.036; i++){
      const u=X+sign*i*spacing
      const cap=h(u)-.147
      if(full&&cap>rail+.118){
        bead(b,u-.042,u+.042,rail+.021,cap,.012,.107,tone)
        if(!b.level&&i===1&&cap>rail+.719){
          const v=u+sign*Math.min(spacing*.78,end-i*spacing)
          b.beam(u,rail+.51,v,rail+.086,.111,.067,.065,tone)
        }
      }
      if(p.cottage||i%2===0||cap<rail+.345||b.level)continue
      const d=.498
      b.box(u,cap-.106,d*.5,.127,.134,d+.026,p.frame)
      b.line(u,cap-.433,.069,u,cap-.157,d-.126,.076,.079,p.trim)
      bead(b,u-.078,u+.078,cap-.43,cap-.074,.006,.115,p.trim)
    }
  }
  const y=vented?lintel+.346:rail+.04
  if((p.cottage||full)&&y<peak-.217)bead(b,X-.054,X+.054,y,peak-.123,.026,.126,tone)
  if(!b.level&&!p.cottage)b.box(X,peak-.298,.286,.159,.186,.554,p.frame)
}

// The visible tail of a rafter follows the same inward slope sample as its
// outer fascia. On a gable skip the rake, leaving the outriggers above.
export function rafters(b,e,p,skin,low,head,over,street,heads){
  if(b.level||!skin.style||e.w<1.536||!p.craft&&!p.cottage||!street&&p.salt%3===0)return
  const {cx,cz,nx,nz,w}=e
  const pitch=p.cottage?.716:.644
  const n=clamp(Math.round(w/pitch),2,26)
  const trim=p.salt%4===1?p.frame:p.trim
  const tip=over+.026
  for(let j=0;j<n;j++){
    const t=((j+.5)/n-.5)*w
    const x=cx+nz*t,z=cz-nx*t
    const y=skin(x,z)
    if(Math.abs(y-low-head)>.143)continue
    const slope=clamp(2*(y-skin(x-.5*over*nx,z-.5*over*nz)),-.146,.08)
    if(heads?.some(h=>(j+.5)/n>=h.a&&(j+.5)/n<=h.d&&y+Math.min(0,slope)-.305<h.top))continue
    const y0=y-low-.232
    b.line(t,y0,.018,t,y0+slope,tip,.107,.069,trim)
    if(street&&p.craft&&p.salt%4===1)
      b.box(t,y0+slope-.022,tip,.088,.102,.043,p.trim)
  }
}

export function barge(b,e,skin,low,p,head,secondary=false){
  if(b.level===2||e.w<3.69||p.shed||!skin.style)return
  const h=x=>skin(e.cx+e.nz*x,e.cz-e.nx*x)-low
  // Include each change of roof facet, rather than snapping the finial
  // to the nearest sampling interval on an off-centre ridge.
  let peak=-Infinity,X=0
  const sample=x=>{
    const H=h(x)
    if(H>peak){X=x;peak=H}
  }
  if(e.pitchBreaks?.length)for(const t of e.pitchBreaks)sample(e.w*(t-.5))
  else for(let i=-20;i<=20;i++)sample(e.w*i/40)
  const span=Math.min(e.w*.5-Math.abs(X),3.17)
  const gap=peak-head
  if(span<1.306||gap<.612||peak-Math.max(h(X+span),h(X-span))<.492)return
  if(secondary){
    // Plain ventilator beneath a side ridge, without a front finial.
    const y=peak-Math.min(gap*.553,1.125)
    if(gap>1.086&&Math.min(h(X-.441),h(X+.441))>y+.381)
      vent(b,p,X,y,gap>1.7?.674:.493,.331)
    return
  }
  if(p.craft||p.cottage){
    craftsman(b,p,h,X,peak,span,head,e.w)
    return
  }
  if(p.period==='villa'){
    crest(b,p,h,X,peak,span,head)
    return
  }
  if(p.modern&&(gap<1.572||p.salt%3!==0))return
  const y=peak-Math.min(gap*.564,1.174)
  const wide=p.bungalow&&gap>1.519
  if(gap>.981)vent(b,p,X,y,wide?.806:.523,wide?.483:.336)
  if(p.bungalow)for(let j=-2;j<=2;j++)if(j){
    const x=X+j*span*.336,H=h(x)
    b.box(x,H-.257,.148,.126,.147,.487,p.frame)
    if(!b.level)b.line(x,H-.548,.057,x,H-.302,.323,.066,.08,p.trim)
  }
}

// Cut matching ends in the plane of the bargeboard. Two square-cut
// lengths overlap below the apex and leave a V-shaped hole above it.
// Keep the existing cuts elsewhere, including shortened door returns.
export function rakeBoards(b,e,trim,runs){
  const {nx,nz}=e
  const section=(q,t,u)=>{
    const at=(side,depth)=>[q.u+side*t*nz+depth*nx,q.outer-q.bottom*.56+side*u,
      q.v-side*t*nx+depth*nz]
    return [at(-1,.0675),at(1,.0675),at(1,-.0055),at(-1,-.0055)]
  }
  let prev
  for(const run of runs){
    const {a,d}=run
    const x=d.u-a.u,z=d.v-a.v,y=d.outer-a.outer
    const w=x*nz-z*nx
    if(w<.12||Math.abs(y)>w*1.25||Math.abs(nx*x+nz*z)>.001){prev=null;continue}
    const len=Math.hypot(w,y)
    run.c=w/len;run.s=y/len
    if(prev?.d===a){
      const k=.0305/(1+prev.c*run.c+prev.s*run.s)
      prev.right=run.left=section(a,-k*(prev.s+run.s),k*(prev.c+run.c))
    }
    prev=run
  }
  const face=(a,d,c,f)=>b.face('paint',trim,a,d,c,f)
  for(const {a,d,c,s,left,right} of runs){
    if(!left&&!right){
      b.line(a.u+nx*.031,a.outer-a.bottom*.56,a.v+nz*.031,
        d.u+nx*.031,d.outer-d.bottom*.56,d.v+nz*.031,.061,.073,trim)
      continue
    }
    const l=left??section(a,-s*.0305,c*.0305),r=right??section(d,-s*.0305,c*.0305)
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      face(l[j],r[j],r[k],l[k])
    }
    if(!left)face(l[3],l[0],l[1],l[2])
    if(!right)face(r[0],r[3],r[2],r[1])
  }
}
