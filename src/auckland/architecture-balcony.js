// Shallow cantilever balconies. The carrier, timber or painted soffit,
// folded perimeter flashing and glass support channel are distinct layers.
// Leave the pavement beneath clear, especially over a garage approach.
import {shade} from '../mesh.js'
import {noise} from './world.js'
import {recess} from './architecture-recess.js'
import {bead} from './architecture-panelling.js'
import {terracePot} from './vegetation-pots.js'

const steel=0x303538,steelTip=0x878c89,glassEdge=0x467572
const timber=[0xa97b53,0x785841,0x9d7659,0x8a694d,0xb08d69]
const canvas=[0xbab2a5,0xc3c1b5,0x515851,0x644239,0xb2935b,0x4c6063]

// Resolve the exposed underside below the floor joists. The diagonal
// brace is an option only where there is solid wall for its lower end.
function clearBelow(plan,x,y){
  const s=plan?.steps,g=plan?.roller
  let gap=Infinity
  if(s?.leaf!=null&&Math.abs(x-s.x)<.718)gap=y-s.y-s.leaf
  if(g&&x>g.l-.14&&x<g.r+.14)gap=Math.min(gap,y-g.c+.017)
  return gap
}

function deckFloor(b,p,w,d,tint,plan,cx,y){
  const l=-w*.5,r=w*.5
  const edge=p.modern?p.frame:p.trim
  const pale=p.modern?.774:.695
  const depth=p.modern?.219:.186
  b.box(0,-.084,d*.5,w-.049,.193,d-.031,edge,'paint',pale)
  b.box(0,-depth*.5,d-.021,w,depth,.046,edge,'paint',.733)
  if(b.level)return
  const wood=p.modern&&(p.rowSalt??p.salt)%4!==1
  const col=wood?tint:p.trim
  b.face(wood?'batten':'paint',col,[l+.069,-.182,.031],[r-.069,-.182,.031],
    [r-.069,-.182,d-.047],[l+.069,-.182,d-.047],[0,0,0,w,d,w,d,0],[.38,.38,.646,.646])
  b.face('batten',tint,[l+.043,.014,d-.027],[r-.043,.014,d-.027],
    [r-.043,.014,.027],[l+.043,.014,.027],[0,0,0,w,d,w,d,0],[.994,.994,.596,.596])
  bead(b,l,r,-.048,-.008,d-.018,d+.019,shade(edge,1.153))
  bead(b,l,r,-depth,-depth+.037,d-.029,d+.011,edge)
  // Box-section support arms, tied into joists in the adjacent floor.
  for(const x of [l+.065,r-.065]){
    const gap=clearBelow(plan,cx+x,y)
    const lift=Math.min(.046,Math.max(0,.252-gap))
    b.box(x,lift-.151,d*.5,.101,.149,d,edge,'paint',.669)
    b.box(x,lift-.142,.072,.157,.19,.068,steel)
    b.box(x,lift-.151,d+.011,.061,.084,.012,shade(edge,.731))
    if(gap>.486)b.line(x,-.425,.071,x,-.207,.487,.04,.064,edge)
  }
  if(w>5.167||!wood){
    const n=Math.ceil(w/(wood?1.961:1.249))
    for(let i=1;i<n;i++){
      const x=l+w*i/n
      const lift=Math.min(.027,Math.max(0,.22-clearBelow(plan,cx+x,y)))
      b.box(x,lift-.189,d*.5,.057,.049,d-.062,edge,'paint',.57)
    }
  }
}

function panel(b,w,tint,glass,spigot){
  const l=-w*.5,r=w*.5,high=1.067
  const n=Math.max(1,Math.round(w/(glass?1.191:1.431))),step=w/n
  b.box(0,.064,0,w,.069,.066,tint)
  b.box(0,high,0,w,.047,.064,tint)
  if(glass){
    b.face('balustrade',0x8fa7ac,[l,.083,-.004],[r,.083,-.004],[r,high-.023,-.004],[l,high-.023,-.004])
    if(b.level)return
    const side=spigot?.009:.041
    const post=spigot?glassEdge:tint
    for(let i=1;i<n;i++){
      const x=l+i*step
      b.box(x,.563,0,side,.958,spigot?.013:.057,post)
    }
    if(spigot)for(let i=0;i<n;i++)for(const s of [-1,1]){
      const x=l+step*(i+.5+s*.332)
      b.box(x,.117,.006,.063,.162,.086,steel)
      b.box(x,.148,.052,.04,.054,.012,steelTip)
    }
  }else{
    const count=Math.round(w/.129)
    for(let i=1;i<count;i++){
      const u=l+w*i/count
      if(b.level)b.face('paint',tint,[u-.021,.084,0],[u+.021,.084,0],
        [u+.021,high,0],[u-.021,high,0])
      else b.box(u,.561,0,.026,.986,.046,tint,'paint',.719)
    }
  }
}

function screen(b,d,sign,col,tint){
  const y=1.792
  for(const z of [.087,d-.044])b.box(0,y*.5,z,.062,y,.059,col)
  for(const h of [.073,y-.023])b.box(0,h,d*.5,.063,.051,d-.047,col)
  if(b.level){
    b.box(0,y*.5,d*.5,.037,y-.087,d-.119,tint,'batten',.598)
    return
  }
  const count=Math.round((d-.159)/.087),s=(d-.153)/count
  for(let i=0;i<count;i++)b.at(0,y*.5,.109+s*(i+.448),sign*.229,()=>{
    b.box(0,0,0,.084,y-.102,.048,shade(tint,.906+.128*noise(i,0,549)),'paint',.696)
  })
}

function chair(b,x,z,angle,tone){
  b.at(x,.017,z,angle,()=>{
    b.box(0,.417,0,.473,.071,.427,tone,'paint',.68)
    b.at(0,.648,-.212,0,()=>b.box(0,0,0,.474,.419,.054,tone,'paint',.686),-.147)
    for(const side of [-1,1]){
      const u=side*.239
      b.line(u,.021,.228,u,.597,-.162,.027,.033,steel)
      b.line(u,.021,-.199,u,.561,.157,.027,.033,steel)
      b.box(u,.581,.003,.047,.031,.439,steel)
    }
  })
}
function setting(b,p,w){
  const sign=p.salt&4?-1:1
  const origin=(w*.5-1.333)*sign
  const tone=canvas[p.salt%canvas.length]
  chair(b,origin-.719,.523,.638,tone)
  chair(b,origin+.719,.523,-.638,tone)
  b.box(origin,.593,.576,.488,.055,.407,steel)
  b.box(origin,.309,.576,.048,.584,.048,steel)
  b.box(origin,.041,.576,.331,.057,.31,steel)
}

export function deck(b,p,x,y,w,plan){
  const d=1.164
  const salt=p.rowSalt??p.salt
  const tint=timber[salt%timber.length]
  const seed=noise(x,plan?.originalDeckY??y,p.id+37+(p.roomSalt||0))
  const glass=p.modern&&(p.rowDeck??seed)>.212
  const screenSide=!p.modern||seed<.435?0:p.salt%2?1:-1
  const line=p.modern?p.frame:p.trim
  const frameless=glass&&salt%4===1
  recess(b,p.receiver,x,y-.115,w,.18,.563,.549)
  b.at(x,y,0,0,()=>{
    deckFloor(b,p,w,d,tint,plan,x,y)
    b.at(0,0,d-.054,0,()=>panel(b,w,line,glass,frameless))
    for(const s of [-1,1]){
      const u=s*(w-.091)*.5
      if(s===screenSide)b.at(u,0,0,0,()=>screen(b,d,s,line,tint))
      else{
        b.box(u,.544,d-.051,.064,1.084,.068,line)
        b.box(u,.544,.069,.061,1.084,.057,line)
        b.at(u,0,d*.5,s*Math.PI*.5,()=>panel(b,d-.074,line,glass,false))
      }
    }
    if(b.level)return
    const side=p.salt&4?1:-1
    if(seed>.319&&p.salt%7!==0){
      terracePot(b,(w*.5-.497)*side,.016,.632,.173+.045*seed,p.salt)
      if(seed>.769)terracePot(b,(w*.5-.943)*side,.016,.817,.144,p.salt+1)
    }
    if(w>4.671&&seed>.511)setting(b,p,w)
  })
}
