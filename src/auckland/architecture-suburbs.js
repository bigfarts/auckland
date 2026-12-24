// Regional joinery and entry construction. The surrounding settlement
// period is a secondary clue after the measured form and character plan.
// Door and stair axes stay fixed to their existing walkable thresholds.
import {shade} from '../mesh.js'
import {noise,clamp} from './world.js'
import {bead,facingPanel} from './architecture-panelling.js'
import {recess} from './architecture-recess.js'
import {wallBracket,porchPost} from './architecture-entry-fixtures.js'
import {lamp} from './architecture-canopies.js'

const enamel=[0xebe9d9,0xf2efe4,0xe7e6dc,0xe8eadf,0xf8f7f2]
const painted=[0x384d4c,0x424745,0x4b3d36,0x743d36,0x435568,0x8b8d7b,0x4e665c]
const stain=[0x93613d,0x895437,0x795236,0x765136,0xbe9062,0x65442e,0x895e45]
const anodised=[0x524d45,0x3d3d3a,0x9d9b8c,0x5b5341,0x453f37,0x55504b]
const iron=0x363b3c
const pewter=0x838783

// No additional random draws here. Regional wall and roof colour sampling
// stays identical for all three scene representations.
export function joineryPalette(p){
  if(!p.eraStyle)return
  const salt=p.salt
  const chalk=enamel[salt%enamel.length],colour=painted[salt%painted.length]
  p.stain=stain[(salt>>2)%stain.length]
  if(p.eraStyle==='postwar'||p.eraStyle==='colonial'){
    p.frame=chalk
    p.trim=salt%11===3?colour:chalk
    p.accent=colour
  }else if(p.eraStyle==='ranch'){
    p.frame=anodised[salt%anodised.length]
    p.trim=salt%3===0?p.frame:chalk
    p.accent=colour
  }else if(p.eraStyle==='country'){
    p.trim=chalk
    p.frame=salt%2?colour:chalk
  }
}

function strip(b,l,r,a,c,z,tint){
  if(r>l&&c>a)b.face('paint',tint,[l,a,z],[r,a,z],[r,c,z],[l,c,z])
}

// Slatted shutters sit alongside the projecting sill, not across the
// opening. Keep enough space for both shutters when lights are paired.
function shutters(b,p,q){
  const {l,r,a,c}=q
  const width=Math.min(.394,(q.step-q.w)*.5-.223)
  if(width<.218||q.h<.856||q.projected||q.sliding)return
  const tint=p.accent
  for(const side of [-1,1]){
    const x=side<0?l-.126-width*.5:r+.126+width*.5
    const L=x-width*.5,R=x+width*.5
    if(b.level){
      strip(b,L,R,a,c,.079,tint)
      continue
    }
    bead(b,L,R,a,c,.034,.076,shade(tint,.616))
    for(const u of [L+.021,R-.021])bead(b,u-.024,u+.024,a,c,.065,.116,tint)
    for(const y of [a+.029,(a+c)*.5,c-.029])bead(b,L,R,y-.027,y+.027,.068,.119,tint)
    const count=clamp(Math.round(q.h/.074),6,28)
    for(let j=1;j<count;j++){
      if(Math.abs(j/count-.5)<.046)continue
      const y=a+j/count*(c-a),h=(c-a)/count
      b.face('paint',tint,[L+.044,y-h*.439,.111],[R-.044,y-h*.439,.111],
        [R-.044,y+h*.484,.078],[L+.044,y+h*.484,.078],null,[.829,.829,.523,.523])
    }
    for(const y of [a+.198,c-.198]){
      const u=x-side*.287*width
      strip(b,u-.052,u+.052,y-.013,y+.013,.124,iron)
    }
  }
}

function eyebrows(b,p,q){
  if(q.projected||q.sliding||q.h<.798||q.c+.214>=q.base+q.storey)return
  const l=q.l-.261,r=q.r+.261,y=q.c+.121
  const colour=p.salt%2?p.trim:p.frame
  const d=.273+.123*q.seed
  bead(b,l,r,y-.043,y+.018,.022,d,colour)
  if(b.level)return
  b.face('paint',shade(colour,.73),[l,y+.019,d],[r,y+.019,d],[r,y+.092,.017],[l,y+.092,.017])
  bead(b,l-.016,r+.016,y+.016,y+.036,d-.069,d+.022,p.frame)
  for(const u of [q.l-.084,q.r+.084]){
    bead(b,u-.029,u+.029,y-.196,y-.024,.016,.113,p.frame)
    b.line(u,y-.168,.083,u,y-.049,d-.083,.037,.04,p.frame)
  }
  recess(b,p.receiver,(l+r)*.5,y-.057,r-l,.089,d,.46)
}

// A horizontal panel beneath the picture bay was common on split-level
// houses. Stop at each brick pier and keep the lower weathering strip.
function picturePanel(b,p,q){
  const {l,r,a,c,storey,base}=q
  const bottom=base+.108
  if(q.projected||q.sliding||q.w<1.271||a-bottom<.318||c+.092>base+storey)return
  const L=l-.077,R=r+.077
  const colour=p.brick||p.salt%3?p.stain:p.accent
  if(!b.level){
    facingPanel(b,[],L,R,bottom,a-.072,'batten',colour,.067,p.salt%2===0)
    const n=Math.round((R-L)/.122)
    if(p.salt%2)for(let j=1;j<n;j++){
      const x=L+(R-L)*j/n
      strip(b,x-.006,x+.006,bottom,a-.073,.071,shade(colour,.56))
    }
    for(const t of [L,R])bead(b,t-.021,t+.021,bottom-.032,a-.061,.001,.094,p.frame)
  }else strip(b,L,R,bottom,a-.087,.061,colour)
  bead(b,L-.029,R+.029,bottom-.021,bottom+.026,.036,.126,p.frame)
}

export function periodWindows(b,p,e,plan,low,high){
  const style=p.eraStyle
  if(!style||e.w<2.057)return
  const {steps:s}=plan
  const grounded=plan.windows.filter(q=>Math.abs(q.base-low)<.123)
  const lead=grounded.find(q=>q.lead)||grounded[0]
  for(const q of plan.windows){
    if(q.projected||q.c>high-.113)continue
    if(style==='colonial'&&p.salt%7!==2&&q.step>1.982)shutters(b,p,q)
    if(style==='ranch'&&q===lead)picturePanel(b,p,q)
    const clear=!s||!s.canopy||q.l>s.r+.36||q.r<s.l-.36||q.base>low+.16
    if(!clear||q.w<1.164||q.step-q.w<.562)continue
    if(style==='ranch'&&q.lead&&p.salt%3||style==='country'&&q.seed>.413)eyebrows(b,p,q)
  }
  if(style==='ranch'&&lead&&!lead.projected&&lead.c+.608<high&&lead.storey>3.156&&p.salt%3!==2){
    const l=Math.max(-e.w*.5+.081,lead.l-.188),r=Math.min(e.w*.5-.081,lead.r+.188)
    const from=lead.c+.093,to=Math.min(from+.537,Math.min(high,low+lead.storey)-.213)
    if(to>from+.118){
      if(b.level)strip(b,l,r,from,to,.047,p.stain)
      else facingPanel(b,plan.cuts,l,r,from,to,'batten',p.stain,.043,true)
      bead(b,l,r,from-.034,from+.026,.014,.117,p.frame)
      for(const x of [l,r])bead(b,x-.027,x+.027,from,to,.018,.083,p.frame)
    }
  }
}

function pediment(b,p,s,head,depth){
  const {l,r,x,room,y}=s
  const c=(l+r)*.5,w=(r-l)*.5+.164
  const rise=clamp(room-(head-y)-.074,.127,p.eraStyle==='country'?.614:.459)
  const A=[c-w,head,depth],B=[c,head+rise,depth],C=[c+w,head,depth]
  const D=[c-w,head,.017],E=[c,head+rise,.017],F=[c+w,head,.017]
  const colour=p.roof
  const truss=p.eraStyle==='country',trim=truss?p.stain:p.trim
  const U=Math.hypot(w,rise)/.615,V=depth/.615
  b.face('roof',colour,A,B,E,D,[0,0,U,0,U,V,0,V])
  b.face('roof',colour,B,C,F,E,[0,0,U,0,U,V,0,V])
  for(const [u,v] of [[A,B],[B,C]]){
    b.line(u[0],u[1]-.042,depth,v[0],v[1]-.042,depth,.122,.096,trim)
    if(!b.level)b.line(u[0],u[1]+.019,depth+.013,v[0],v[1]+.019,depth+.013,.023,.118,p.frame)
  }
  if(!truss||b.level||rise<.273){
    b.face('paint',p.trim,[A[0],head-.024,depth-.052],[C[0],head-.024,depth-.052],
      [c,head+rise-.061,depth-.052],null,null,[.73,.73,.567])
    b.box(c,head-.042,depth*.5,2*w,.063,depth,trim,'paint',.591)
    if(!b.level&&rise>.225)for(let y=.079;y<rise-.046;y+=.089){
      const dx=w*(1-y/rise)
      strip(b,c-dx,c+dx,head+y-.006,head+y+.006,depth-.044,shade(p.trim,.673))
    }
  }else{
    b.face('paint',shade(p.trim,.746),A,D,E,B)
    b.face('paint',shade(p.trim,.746),B,E,F,C)
    b.box(c,head+.5*rise-.053,depth,.109,rise+.048,.128,trim)
    for(const sign of [-1,1])
      b.beam(c,head-.024,c+sign*w*.53,head+rise*.473-.053,depth,.081,.073,trim)
  }
  b.box(c,head-.084,depth,2*w-.031,.134,.156,trim)
  for(const u of [c-w,c+w]){
    b.box(u,head-.049,depth*.5,.109,.121,depth,trim)
    if(!b.level)b.line(u,head+.017,.031,u,head+.017,depth+.059,.052,.077,colour)
  }
  if(!b.level){
    b.pipe([c,head+rise,.035],[c,head+rise,depth+.064],.046,colour,'paint',.047,7)
    lamp(b,x,head-.083,depth*.451,y)
  }
}

function flatCap(b,p,s,h,d){
  const {l,r,x,y}=s
  const w=r-l+.327,c=(l+r)*.5
  const smooth=p.eraStyle==='recent'
  const graphite=smooth?iron:p.frame
  const timber=smooth||p.eraStyle==='ranch'
  const soffit=timber?p.stain:p.trim
  // Fit the top fold under a sloping barge while keeping the soffit
  // datum, recessed light and bracket positions fixed.
  const top=s.capLimit<h+.094?Math.max(h-.057,s.capLimit-.068):h+.094
  const base=h-.098
  b.box(c,(base+top-.018)*.5,d*.5,w,top-base-.018,d+.072,graphite)
  b.box(c,top-.018,d*.5,w+.072,.036,d+.124,shade(graphite,.81))
  b.box(c,h-.104,d*.5,w-.074,.042,d-.036,soffit)
  if(b.level)return
  if(timber)for(let u=l+.093;u<r;u+=.101){
    b.face('paint',shade(soffit,.572),[u,h-.127,.055],[u+.009,h-.127,.055],
      [u+.009,h-.127,d-.06],[u,h-.127,d-.06])
  }
  bead(b,l-.161,r+.161,h-.091,h-.067,d,d+.067,shade(graphite,.692))
  if(!smooth){
    const size=Math.min(.096,h-.144-y-(s.leaf??0))
    for(let t=l+.119;t<r;t+=.471)b.box(t,h-.119-size*.5,d*.531,.082,size,d,soffit)
  }
  lamp(b,x,h-.127,d*.514,y)
}

function post(b,p,s,u,base,top,left){
  const {depth}=s
  const t=depth-.119,H=top-base
  const craft=p.eraStyle==='country'
  const modern=p.eraStyle==='recent'
  const column=craft?p.stain:modern?iron:p.trim
  const width=modern?.129:craft?.147:.102
  b.box(u,base+H*.5,t,width,H,width,column)
  if(b.level)return
  porchPost(s,u,t+width*.5,width)
  const leg=left?1:-1
  if(modern){
    wallBracket(s,u,.061,base)
    b.box(u,base+H*.5,.093,.121,H,.147,iron)
    if(left===!!(p.salt&1))for(let j=t-.121;j>.198;j-=.091){
      b.box(u,base+H*.5,j,.061,H,.041,shade(p.stain,.948+.119*noise(j,17,p.id)))
    }
    return
  }
  if(craft)b.beam(u,top-.478,u+leg*.464,top-.073,t,.094,.115,column)
  if(p.eraStyle==='colonial'){
    const s=.125
    for(const h of [base+.086,top-.143]){
      b.box(u,h,t,s*1.51,.124,s*1.51,column)
      b.box(u,h+.086,t,.224,.049,.225,p.trim)
    }
    for(const side of [-1,1])strip(b,u+side*.021-.006,u+side*.021+.006,base+.202,top-.242,t+width*.5+.003,shade(column,.596))
    return
  }
  const foot=base+(craft?.084:.397)
  b.box(u,(foot+base)*.5,t,craft?.142:.194,foot-base,craft?.146:.194,craft?iron:p.trim)
  b.box(u,foot,t,.206,.047,.208,craft?iron:p.trim)
  if(craft)strip(b,u-.029,u+.029,foot-.021,foot+.016,t+.109,pewter)
}

export function suburbanHood(b,p,s,posted){
  if(!p.eraStyle||s.covered||s.turn||s.flush||s.room<2.23)return false
  const {l,r,y,depth,room}=s
  const top=y+Math.max(Math.min(room-.162,p.eraStyle==='recent'?2.551:2.512),(s.leaf??0)+.185)
  const truss=(p.eraStyle==='country'||p.eraStyle==='colonial'||p.eraStyle==='postwar'&&p.salt%3===1)&&room>2.494
  const h=truss?Math.min(y+room-.223,top):top
  const d=depth+(posted?.223:.164)
  if(truss)pediment(b,p,s,h,d)
  else flatCap(b,p,s,h,d)
  const modern=p.eraStyle==='recent'
  const metal=p.eraStyle==='ranch'
  if(posted)for(const [u,left] of [[l+.108,true],[r-.108,false]])post(b,p,s,u,y,h-.088,left)
  if(!b.level){
    if(!posted)for(const u of [l+.079,r-.079]){
      wallBracket(s,u,.034,h-.56)
      b.line(u,h-.538,.102,u,h-.114,d-.096,.048,.058,modern?iron:p.frame)
      b.box(u,h-.312,.112,.067,.454,.086,modern?iron:p.frame)
    }
    if((metal||p.eraStyle==='postwar')&&posted){
      const u=p.salt%2?l+.109:r-.109
      const length=depth-.217
      wallBracket(s,u,.027,y,metal?h:y+1.467)
      b.box(u,y+.344,length*.5+.094,.087,.708,length,p.trim)
      b.box(u,y+.766,length*.5+.094,.138,.107,length,p.frame)
      if(metal)for(let z=.124;z<depth-.158;z+=.105)b.box(u,(y+h)*.5,z,.051,h-y-.154,.043,p.stain)
      else for(let k=1;k<=4;k++){
        const z=.124+k*length/5
        b.box(u,y+1.145,z,.038,.643,.042,p.trim)
      }
      b.hit(u,length*.5+.103,.105,length)
    }
    recess(b,p.receiver,(l+r)*.5,h-.064,r-l+.173,.097,.447,.369)
  }
  return true
}
