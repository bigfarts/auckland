// Timber cottages, early bungalows and the fittings shared between
// them. Auckland Unitary Plan Schedule 15, residential character
// statements 15.1.7.8–12. The measured house supplies all dimensions.
import {clamp,shade} from '../mesh.js'
import {bead} from './architecture-panelling.js'
import {lamp} from './architecture-canopies.js'
import {porchPost} from './architecture-entry-fixtures.js'
import {recess} from './architecture-recess.js'

const lacquer=[0x424d44,0x984c32,0x654536,0x295459,0x334652,0x754236]
const brass=0x927037

export function cottageDoor(b,p,x,y,height,z){
  const colour=lacquer[p.salt%lacquer.length]
  const h=Math.min(2.173,height)
  const q=.467,t=h*.645
  b.at(x,y,z,0,()=>{
    bead(b,-.607,.607,-.02,h+.087,-.063,.011,p.trim)
    bead(b,-.504,.504,0,h+.019,.009,.042,0x292d2d)
    bead(b,-q,q,0,h,.042,.083,colour)
    const count=p.salt%3===2?2:3
    const span=.742/count
    for(let j=0;j<count;j++){
      const l=-.371+span*j
      bead(b,l+.024,l+span-.024,.171,t-.111,.083,.094,shade(colour,.684))
      bead(b,l+.042,l+span-.041,.188,t-.132,.095,.109,shade(colour,1.136))
    }
    const c=h-.119
    bead(b,-.386,.386,t-.043,c+.037,.082,.098,p.frame)
    b.face('glass',0x526061,[-.357,t,.106],[.357,t,.106],[.357,c,.106],[-.357,c,.106],
      [0,0,1,0,1,1,0,1])
    for(let i=0;i<4;i++){
      const u=.238*(i-1.5)
      bead(b,u-.017,u+.017,t,c,.107,.124,colour)
    }
    for(const v of [t,(t+c)*.5,c])bead(b,-.363,.363,v-.017,v+.017,.108,.128,colour)
    bead(b,.357,.429,.836,1.041,.083,.118,brass)
    b.pipe([.391,.977,.116],[.391,.977,.171],.018,brass,'metal',.041,8)
    bead(b,-.434,.434,.024,.061,.082,.143,shade(colour,.671))
  })
}

// Slender strips are clipped on both axes before extrusion, so a short
// return at the corner is still a complete lattice with trimmed ends.
function trellis(b,l,r,low,high,z,trim,diamond){
  const w=r-l,h=high-low
  if(w<.167||h<.203)return
  const n=Math.max(1,Math.round(w/.158))
  const col=shade(trim,.888)
  if(diamond){
    for(const side of [-1,1]){
      for(let j=-n+1;j<Math.ceil(h*n/w);j++){
        const base=j*w/n
        const x=Math.max(0,-base),u=Math.min(w,h-base)
        if(u-x<.054)continue
        const p=t=>side===1?l+t:r-t
        b.beam(p(x),low+base+x,p(u),low+base+u,z+side*.017,.033,.027,col)
      }
    }
  }else{
    for(let j=1;j<n;j++){
      const x=l+j*w/n
      b.box(x,low+h*.5,z+.012,.032,h,.028,col)
    }
    const count=Math.max(1,Math.round(h/.147))
    for(let j=1;j<count;j++)b.box((l+r)*.5,low+j*h/count,z-.013,w,.028,.027,col)
  }
}

function cheek(b,p,width,d,h){
  if(width<.243)return
  const timber=p.trim
  const z=d-.122
  const q=.854
  const posts=[0,width]
  for(const u of posts){
    b.box(u,h*.5,z,.091,h,.092,timber,'paint',.714)
    b.box(u,.064,z,.119,.128,.122,p.frame)
    b.box(u,h-.147,z,.131,.068,.127,p.frame)
  }
  // Ground rail, cap, short panel and the patterned top of the screen.
  for(const y of [.136,q,h-.547])b.box(width*.5,y,z,width,.061,.079,timber)
  b.box(width*.5,q+.037,z,width+.073,.046,.105,p.frame)
  if(b.level)return
  const diamond=p.salt%3!==1
  trellis(b,.029,width-.029,.154,q-.016,z,timber,!diamond)
  trellis(b,.033,width-.033,h-.534,h-.088,z,timber,diamond)
  if(width>.371){
    for(const u of [0,width]){
      const direction=u===0?1:-1
      b.beam(u,h-.842,u+direction*.224,h-.538,z,.068,.073,timber)
    }
  }
}

export function cottagePorch(b,p,s,ceiling){
  const {l,r,x,y,depth:d,room}=s
  const c=(l+r)*.5,w=r-l,h=ceiling-y
  const top=ceiling+Math.max(.024,Math.min(.439,room-h-.069))
  const front=d+.164
  const gable=top-ceiling>.263&&p.salt%3!==0
  const outL=l-.123,outR=r+.123
  for(const sign of [-1,1]){
    const a=sign<0?l+.093:r-.093,half=Math.abs(a-x)
    const b0=half-.716
    if(b0>.244){
      const x0=Math.min(a,x+sign*.716)
      b.at(x0,y,0,0,()=>cheek(b,p,b0,d,h))
    }else b.box(a,y+h*.5,d-.122,.122,h,.116,p.trim)
    if(!b.level)porchPost(s,a,d-.122+(b0>.244?.046:.058),b0>.244?.091:.122)
    if(!b.level&&d>1.12){
      b.at(a,y,(d-.122)*.5,sign*Math.PI*.5,()=>{
        const u=(d-.122)*.5
        b.box(0,.151,0,d-.087,.067,.095,p.trim)
        b.box(0,.898,0,d-.08,.086,.121,p.frame)
        trellis(b,-u+.028,u-.028,.162,.856,0,p.trim,p.salt%3===0)
      })
    }
  }
  b.box(c,ceiling-.074,d*.5,w+.123,.071,d+.176,shade(p.trim,.89))
  b.box(c,ceiling-.082,front,w+.292,.168,.131,p.trim)
  b.box(c,ceiling-.116,d-.119,w,.155,.159,p.frame)
  if(gable){
    b.face('batten',p.body,[outL,ceiling,front],[outR,ceiling,front],[c,top,front],null,
      [0,0,w+.246,0,(w+.246)*.5,top-ceiling])
    for(const [a,u,m,n] of [[outL,c,ceiling,top],[c,outR,top,ceiling]]){
      b.face('roof',p.roof,[a,m,front+.102],[u,n,front+.102],[u,n,-.073],[a,m,-.073])
      b.beam(a,m-.017,u,n-.017,front+.103,.129,.111,p.trim)
      if(!b.level)b.beam(a,m+.017,u,n+.017,front+.114,.038,.119,p.frame)
    }
    if(!b.level)b.pipe([c,top+.017,-.034],[c,top+.017,front+.126],.047,p.roof)
  }else{
    b.face('roof',p.roof,[outL,ceiling,front+.056],[outR,ceiling,front+.056],
      [outR,top,-.041],[outL,top,-.041])
    for(const u of [outL,outR]){
      b.line(u,ceiling-.043,front+.069,u,top-.043,-.014,.108,.094,p.trim)
      b.face('paint',p.body,[u,ceiling,0],[u,ceiling,front],[u,top,0])
    }
    if(!b.level)b.pipe([outL,ceiling-.042,front+.11],[outR,ceiling-.042,front+.11],.049,p.frame)
  }
  if(!b.level){
    lamp(b,x,ceiling-.102,d*.454,y)
    for(let i=.116;i<d;i+=.114)b.box(c,y-.003,i,w,.008,.006,0x554b45)
  }
}

// Window hoods extend beyond the jamb, with two timber knees supporting
// the outer plate. Keep them outside the covered entrance and any bay.
export function eyebrow(b,p,win,plan){
  if(b.level||win.short||win.projected||win.sliding)return
  const {l,r,c,base,storey}=win
  const steps=plan.steps
  if(steps&&steps.canopy&&base<steps.y+1&&r>steps.l-.237&&l<steps.r+.237)return
  if(!p.cottage&&(!p.craft||win.seed<.284||r-l<1.357))return
  const top=Math.min(c+.409,base+storey-.102)
  const bottom=c+.143
  if(top<=bottom+.039)return
  const d=clamp((r-l)*.241,.329,.5)
  const width=r-l+.363
  const x=(l+r)*.5
  const a=x-width*.5,u=x+width*.5
  b.face('roof',p.roof,[a,bottom,d],[u,bottom,d],[u,top,.019],[a,top,.019])
  b.box(x,bottom-.031,d-.013,width+.056,.09,.08,p.trim)
  b.box(x,bottom-.017,d*.5,width-.137,.048,d-.036,p.trim)
  for(const side of [-1,1]){
    const v=x+side*((r-l)*.5+.072)
    b.line(v,top-.029,.037,v,bottom-.023,d,.079,.081,p.frame)
    b.box(v,c-.143,.099,.094,.422,.096,p.trim)
    b.line(v,c-.264,.121,v,bottom-.029,d-.052,.063,.072,p.trim)
  }
  recess(b,p.receiver,x,c+.137,width,.076,.331,.347)
}

