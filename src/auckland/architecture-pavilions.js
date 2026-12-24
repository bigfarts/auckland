// Broad lintels and clerestory glazing belong to the lower mid-century
// houses. Fit them to each wall's recoverable ceiling and to the actual
// roof overhang. A second slope is not assumed on a flat or mono-pitch roof.
import {shade} from '../mesh.js'
import {noise} from './world.js'
import {bead} from './architecture-panelling.js'
import {wallBracket,porchPost} from './architecture-entry-fixtures.js'
import {lamp} from './architecture-canopies.js'

const shell=0xe5e2d6
const trellis=0xe2e0d4
const dark=[0x474949,0x4c453e,0x374143,0x6d624b,0x393c37,0x3f4140]
const soffit=[0x89674c,0xaa7650,0xad815a,0xd6cabb]

// Horizontal sun baffles shade the lower opening while leaving the
// upper row of lights unobstructed. Earlier eaves alone suffice on the
// little windows, or where a terrace covers the floor below.
export function sunBaffles(b,p,win,steps){
  if(b.level||!p.pavilion||!win.transom||win.sliding||win.projected||
     win.h*(1-win.transom)<.588||win.w<1.61||p.salt%5===2)return
  const {l,r,y,h,transom}=win
  const rail=y+h*(transom-.5)
  const steel=dark[p.salt%6]
  const edge=p.salt%3===1?shell:steel
  let a=l-.079,c=r+.079
  if(steps?.canopy&&steps.y<rail&&steps.y+2.766>rail){
    if(l>steps.x)a=Math.max(a,steps.r+.302)
    else if(r<steps.x)c=Math.min(c,steps.l-.302)
    else return
  }
  if(c-a<1.226)return
  const n=Math.ceil((c-a)/1.653)
  for(let j=0;j<=n;j++){
    const u=a+.083+(c-a-.166)*j/n
    b.line(u,rail-.017,.047,u,rail-.076,.593,.088,.051,steel)
    bead(b,u-.042,u+.042,rail-.139,rail+.078,.002,.094,steel)
  }
  for(let j=0;j<6;j++)b.box((a+c)*.5,rail+.034-j*.009,.071+.098*j,c-a,.037,.066,edge)
  bead(b,a-.011,c+.011,rail-.111,rail-.012,.568,.619,edge)
}

export function pavilionEdge(b,e,p,skin,low,height,depth){
  if(!p.pavilion||b.level>=2||e.w<2.17)return
  const top=t=>skin(e.cx+e.nz*t,e.cz-e.nx*t)-low
  const w=e.w
  const left=top(-.5*w),right=top(.5*w),mid=top(0)
  if(Math.max(left,right,mid)-Math.min(left,right,mid)>.219)return
  const rail=dark[p.salt%6],edge=p.salt%3===0?shell:rail
  const n=Math.min(9,Math.ceil(w/1.716))
  const x=w*.5
  const y=height-.316
  const lip=depth-.017
  const timber=soffit[p.salt%4]
  bead(b,-x,x,y-.003,y+.148,.127,lip,edge)
  if(b.level)return
  bead(b,-x,x,y-.027,y+.017,lip-.107,lip+.019,rail)
  bead(b,-x,x,y-.067,y+.113,.015,.135,rail)
  for(let j=0;j<=n;j++){
    const u=w*(j/n-.5)*(1-.28/w)
    // A projecting steel channel and its exposed bottom flange.
    bead(b,u-.038,u+.038,y-.076,y+.036,.05,depth+.076,rail)
    bead(b,u-.069,u+.069,y-.104,y-.066,.059,depth+.092,edge)
  }
  b.face('batten',timber,[-x,y-.004,.123],[x,y-.004,.123],[x,y-.004,lip-.101],[-x,y-.004,lip-.101],
    [.123,0,.123,w,lip-.101,w,lip-.101,0],[.514,.514,.796,.796])
}

// Vertical screen of pierced concrete blocks. Projecting moulds shade
// the face. Each void remains open all the way through from the garden.
function hollowScreen(b,low,top,span,seed,side){
  const l=-span*.5,r=span*.5
  const upper=top-.196,lower=low+.137
  const h=upper-lower
  const rows=Math.max(1,Math.round(h/.263))
  const cols=Math.max(1,Math.round(span/.271))
  const d=span/cols,pitch=h/rows
  const mid=(l+r)*.5
  b.box(mid,low+.082,0,span+.012,.164,.143,shell)
  b.box(mid,upper+.072,0,span+.012,.146,.137,trellis)
  const line=shade(trellis,.927)
  for(let i=0;i<=cols;i++){
    b.box(l+i*d,lower+h*.5,0,.052,h,.109,trellis,'paint',.677)
  }
  for(let j=0;j<=rows;j++){
    const t=lower+j*pitch
    b.box(mid,t,0,span,.048,.111,line)
    if(j===rows)continue
    for(let i=0;i<cols;i++){
      const corner=seed%3===0?1:(i+j)%2?1:-1
      const x=l+i*d
      const col=shade(trellis,.853+.147*noise(i,j,seed))
      const a=corner===1?x+.013:x+d-.013,u=2*x+d-a
      b.beam(a,t+.013,u,t+pitch-.013,.002,.037,.097,col)
    }
  }
  for(const u of [l,r])b.box(u,low+(top-low)*.5,-side*.041,.057,top-low,.064,shell)
}

export function pavilionHood(b,p,s,head){
  const {x,y,l,r,depth}=s
  const width=r-l,centre=(l+r)*.5
  const front=depth+.267
  const beam=dark[p.salt%6]
  const edge=p.salt%3===1?shell:beam
  const pale=p.trim
  const slab=width+.562
  const a=centre-slab*.5,c=centre+slab*.5
  const cut=head-.144
  // A monolithic cantilever or carport canopy has level fascia and
  // an inset flat pan tilted towards the wall.
  b.box(centre,head-.051,front*.5,slab,.187,front,edge,'paint',.538)
  b.face('roof',p.roof,[a,head+.046,front],[c,head+.046,front],[c,head+.057,.012],[a,head+.057,.012])
  b.box(centre,head+.042,front,slab+.021,.057,.088,pale)
  b.box(centre,cut-.033,depth-.13,width+.033,.104,.139,beam)
  const pierced=depth>.813&&width>1.928&&p.salt%3!==2
  const sign=x-l>r-x?-1:1
  for(const dir of [-1,1]){
    const u=dir===1?r-.114:l+.114
    if(pierced&&dir===sign&&Math.abs(x-u)>.723&&!b.level){
      const d=depth-.277
      wallBracket(s,u,.074,y,cut)
      b.at(u,0,d*.5+.117,dir*Math.PI*.5,()=>hollowScreen(b,y,cut,d,p.salt,dir))
      b.hit(u,d*.5+.117,.167,d)
    }else{
      b.box(u,(y+cut)*.5,depth-.134,.081,cut-y,.108,beam,'paint',.623)
      if(!b.level){
        b.box(u,y+.086,depth-.134,.134,.164,.146,0x999791)
        b.box(u+dir*.044,(y+cut)*.5,depth-.101,.036,cut-y,.074,pale)
        porchPost(s,u,depth-.064,.115)
      }
    }
  }
  if(!b.level){
    const oak=soffit[p.salt%4]
    b.face('batten',oak,[a,cut-.004,.016],[c,cut-.004,.016],[c,cut-.004,front-.047],[a,cut-.004,front-.047],
      [0,0,slab,0,slab,front,0,front],[.617,.617,.823,.823])
    lamp(b,x,cut-.006,depth*.42,y)
  }
}
