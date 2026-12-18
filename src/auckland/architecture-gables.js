// The upper envelope of a gable is a succession of surveyed straight roof
// segments. Clip each lapped board to that polyline. The top row may
// taper to a point while the grain continues around the middle joint.
import {shade} from '../mesh.js'
import {clamp,noise} from './world.js'
import {bead} from './architecture-panelling.js'
import {recess} from './architecture-recess.js'

export function gableLaps(b,e,l,r,u,v,base,p,col){
  const pitch=p.old?.151:p.salt%4===0?.183:.159
  const offset=p.old?.029:.022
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
    const tone=shade(col,.943+.104*seed)
    const depth=t=>.004+offset*(1-(t-a)/pitch)
    const uv=(s,h)=>[(j+(h-a)/pitch)/21,seed+s/2.4]
    const strip=(m,n)=>{
      if(n-m<.0003)return
      const i=left(m),u=right(m),s=left(n),t=right(n)
      if(u-i<.0005)return
      const d=depth(m),f=depth(n)
      const P=on(i,m,d),Q=on(u,m,d),R=on(t,n,f),S=on(s,n,f)
      const lighting=(q,h)=>.657+.294*clamp((A+rise*(q-l)/w-h)/.813,0,1)
      const light=[lighting(i,m),lighting(u,m),lighting(t,n)*.873,lighting(s,n)*.873]
      b.face('siding',tone,P,Q,R,t-s<.0005?null:S,
        [...uv(i,m),...uv(u,m),...uv(t,n),...uv(s,n)],light)
      if(m===a)b.face('paint',shade(tone,.476),on(i,m,.002),on(u,m,.002),Q,P)
    }
    if(k>a&&k<c){strip(a,k);strip(k,c)}
    else strip(a,c)
  }
  return true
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

export function barge(b,e,skin,low,p,head){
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
