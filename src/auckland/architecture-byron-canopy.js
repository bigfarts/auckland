import {byron,origin,run,crest,eave,turn,lip,heel,ridge,valley,postDepth} from './architecture-byron-plan.js'
import {byronArcade} from './architecture-byron-arcade.js'

const white=0xd8d6cb,shadow=0xaaa89f,underside=0xcecdc7
const rim=22.674
const end=12.898

// The south hip is glazed. Sparse bars follow the fall of each pane.
// Keep the joints in the same positions on the three walking meshes.
function glass(batch,f,l,c,r){
  const a=[l,eave,lip],m=[c,crest,turn],b=[r,eave,lip]
  if(f.far)return f.face(0x3e535a,a,b,m,null,25)
  const pt=([u,y,v])=>{
    const [x,z]=byron.point(u,v)
    return [x,y,z]
  }
  batch.face('paua',0x6c868f,pt(a),pt(b),pt(m))
  for(let i=-5;i<=5;i++){
    if(f.coarse&&i%2)continue
    const t=(Math.abs(i)+.2)/6,x=c+i*run/12
    f.line([x,eave,lip],[x,crest+(eave-crest)*t,turn+(lip-turn)*t],.053,shadow)
  }
  for(const t of [.25,.5,.75]){
    const a=t*run*.5,h=crest+(eave-crest)*t,v=turn+(lip-turn)*t
    f.line([c-a,h,v],[c+a,h,v],.062,white)
  }
}

// Cantilevered steel over the public pavement. Only the five inner
// uprights are at grade. Keep the outside truss above the footway.
function truss(f,l,r){
  const back=[l,eave-.061,postDepth],toe=[l,rim-.079,end]
  f.line(back,[r,eave-.061,postDepth],.163,white,.254)
  f.line(toe,[r,rim-.079,end],.195,white,.194)
  if(f.far)return
  const step=(r-l)/10,d=postDepth+.065
  f.line([l,22.131,d],[r,22.131,d],.154,white)
  for(let k=0;k<10;k++){
    const x=l+k*step
    f.line([x,k%2?22.131:eave-.105,d],[x+step,k%2?eave-.105:22.131,d],.077,white)
  }
  f.line([l,eave,postDepth],[l,rim,end],.128,white)
  f.line([l,22.131,postDepth],[l,rim-.101,end],.101,white)
}

function canopy(batch,f,l,r){
  const c=(l+r)/2
  const cover=(a,b,d,e,col=white)=>{
    f.face(col,a,b,d,e)
    if(!f.far)f.face(underside,a,e,d,b)
  }
  const a=[l,ridge,0],d=[c,ridge,0],b=[r,ridge,0]
  const A=[l,eave,valley],D=[c,crest,heel],B=[r,eave,valley]
  const U=[l,eave,lip],V=[r,eave,lip],R=[c,crest,turn]
  cover(a,A,D,d)
  cover(d,D,B,b)
  cover(A,U,R,D)
  cover(D,R,V,B)
  glass(batch,f,l,c,r)
  cover(U,[l,rim,end],[r,rim,end],V,0x707578)
  if(!f.far){
    for(const [p,q] of [[a,A],[b,B],[A,U],[B,V],[A,D],[B,D],[U,R],[V,R],[D,R]])f.line(p,q,.103,white)
    if(!f.coarse)for(const x of [l+.5,c-.5,c+.5,r-.5]){
      f.line([x,eave-.039,lip],[x,rim-.043,end],.058,white)
    }
  }
  truss(f,l,r)
}

export function byronCanopy(b,f){
  for(let k=0;k<=4;k++){
    const x=origin+k*run
    if(k<4)canopy(b,f,x,x+run)
    f.box(x,18.73,postDepth,.223,eave-18.73,.223,white)
    if(!f.far){
      f.box(x,18.71,postDepth,.308,1.027,.308,0x858580)
      b.hit(...byron.point(x,postDepth),.308,.308,-byron.axis[2])
    }
  }
  if(!f.far){
    const r=origin+4*run
    f.line([r,eave,postDepth],[r,rim,end],.122,white)
    f.line([r,22.131,postDepth],[r,rim-.101,end],.101,white)
    byronArcade(b,f)
  }
}
