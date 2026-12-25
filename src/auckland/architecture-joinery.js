import {V,pick,shade,rand} from '../mesh.js'
import {recess,footing} from './architecture-recess.js'
import {sash,veranda} from '../villa.js'
import {clamp} from './world.js'
import {landing} from './architecture-steps.js'
import {groundAt} from './streetscape-height.js'
import {apronReach} from './architecture-garage-grade.js'
import {bead,lining} from './architecture-panelling.js'
import {bayWindow} from './architecture-bays.js'
import {streetDoor,streetSash} from './architecture-victorian.js'
import {bungalowPot} from './vegetation-pots.js'
import {pavilionHood} from './architecture-pavilions.js'
import {suburbanHood} from './architecture-suburbs.js'
import {groupedLight} from './architecture-casements.js'
import {garageLeaf,serviceDoor} from './architecture-garages.js'
import {entryDoor} from './architecture-entry-doors.js'
import {roomCoordinates} from './architecture-rooms.js'
import {matting} from './architecture-joinery-finish.js'
import {entryFurniture,porchPost} from './architecture-entry-fixtures.js'
import {cottagePorch,cottageDoor} from './architecture-cottages.js'
import {gallery,leanVeranda,bungalowPosts,verandaTrim,hood} from './architecture-canopies.js'

const white=0xf4f3eb
const paint=[0x384a47,0x76392f,0x2a3e43,0xc4bba8,0x714228,0x263233]
const panes=[0x4a555d,0x354247,0x4e5555,0x6a7579,0x2c3537]

function rectangle(b,id,x,y,z,w,h,col,bottom=1){
  if(w<=0||h<=0)return
  const l=x-w*.5,r=x+w*.5,a=y-h*.5,c=y+h*.5
  b.face(id,col,[l,a,z],[r,a,z],[r,c,z],[l,c,z],[0,0,1,0,1,1,0,1],[bottom,bottom,1,1])
}
const strip=(b,x,y,z,w,h,col)=>rectangle(b,'paint',x,y,z,w,h,col)
function reveal(b,x,y,z,w,h,colour){
  const l=x-w*.5,r=x+w*.5,a=y-h*.5,c=y+h*.5
  const d=z+.08
  b.face('paint',colour,[l,a,z],[l,a,d],[l,c,d],[l,c,z],null,[.48,.79,.97,.59])
  b.face('paint',colour,[r,a,d],[r,a,z],[r,c,z],[r,c,d],null,[.79,.48,.59,.97])
  b.face('paint',colour,[l,c,d],[r,c,d],[r,c,z],[l,c,z])
  b.face('paint',colour,[l,a,z],[r,a,z],[r,a,d],[l,a,d])
}

// The glass sits behind the frame and projecting sill. For secondary windows
// painted mullion strips are sufficient, avoiding dozens of invisible box faces.
export function windowFrame(b,p,x,y,w,h,detail=false,win=null){
  if(w<.39||h<.33)return
  const classic=p.period==='villa'||p.cottage
  const wide=classic||p.bungalow
  const outer=w+(wide?.201:.136)
  recess(b,p.receiver,x,y,outer,h+(wide?.177:.136),wide?.192:.121,.464)
  if(detail||wide)recess(b,p.receiver,x,y-h*.5-.075,outer+.039,.079,.207,.339)
  if(classic&&b.level===1){
    streetSash(b,p,x,y,w,h)
    return
  }
  if(classic&&detail){
    const material=b.windowKey
    b.windowKey='housePane'
    sash(b,x,y,.039,w,h,p.frame,false,rand()<.092)
    b.windowKey=material
    return
  }
  const {frame,trim}=p
  const deep=p.bungalow||classic
  const margin=deep?.155:.09
  const left=x-w*.5
  rectangle(b,'paint',x,y,.044,w+margin+.119,h+margin+.124,shade(trim,.46),.65)
  rectangle(b,'paint',x,y,.057,w+margin+.073,h+margin+.084,deep?trim:frame,.856)
  rectangle(b,'housePane',x,y,.084,w,h,shade(pick(panes),rand(.812,1.132)))
  if(detail)reveal(b,x,y,.028,w+margin+.066,h+margin+.069,trim)
  else if(groupedLight(b,p,win))return
  const col=classic?white:frame
  const bar=deep?.063:.046
  const rails=p.bungalow?3:classic||w<1.16?1:w>2.3?3:2
  for(let j=0;j<=rails;j++){
    const a=left+w*j/rails
    strip(b,a,y,.112,bar,h+.076,col)
    if(detail&&j>0&&j<rails)b.box(a,y,.111,bar*.89,h,.062,col)
  }
  for(const side of [-1,1])strip(b,x,y+side*h*.5,.111,w+.076,.058,col)
  if(classic||p.bungalow||!p.modern&&rand()<.829){
    const a=classic?0:rand(.139,.264)
    strip(b,x,y+h*a,.116,w,bar,col)
    if(p.bungalow&&detail){
      for(let j=0;j<3;j++){
        strip(b,left+(j+.5)*w/3,y+h*(.25+a*.5),.11,.027,h*(.5-a),frame)
      }
    }
  }
  if(detail||deep){
    const tint=deep?trim:p.brick?0x8f6854:frame
    b.box(x,y-h*.5-.071,.126,w+margin+.155,.087,deep?.244:.17,tint,'paint',.714)
    if(deep)b.box(x,y+h*.5+.104,.1,w+.346,.093,.215,trim)
    if(detail&&rand()<.178){
      const open=rand(.214,.81)*h
      const top=y+h*.5
      const blind=pick([0x908677,0x9d9a87,0x797364])
      for(let dy=.05;dy<open;dy+=.048)strip(b,x,top-dy,.094,w-.067,.028,blind)
      strip(b,x,top-open,.094,w-.064,.039,shade(blind,.56))
    }
  }
}

export function projectingBay(b,p,x,y,w,h,covered=false){
  return bayWindow(b,p,x,y,w,h,(span,head,sill,top,bottom,centre)=>{
    b.face('siding',p.brick?p.trim:p.body,
      [-span*.5,bottom,0],[span*.5,bottom,0],[span*.5,top,0],[-span*.5,top,0],
      [0,0,0,span/2.4,(top-bottom)/3.4,span/2.4,(top-bottom)/3.4,0],[.598,.598,.867,.867])
    windowFrame(b,p,0,(head+sill)*.5,span-.204,head-sill,centre)
    b.box(-span*.5,(top+bottom)*.5,.053,.066,top-bottom,.114,p.trim)
    b.box(0,top-.044,.054,span+.073,.129,.106,p.trim)
  },covered)
}

function panelDoor(b,p,x,y,h,detail){
  entryDoor(b,p,x,y,.047,h,false,detail,pick(paint))
  if(!detail)return
  bead(b,x-.628,x+.628,y+h+.031,y+h+.097,.042,.219,p.trim)
  bead(b,x-.639,x+.639,y+h+.083,y+h+.111,.018,.244,p.frame)
}

function skirt(b,p,l,r,depth,y,grade){
  const left=grade(l,depth),right=grade(r,depth)
  footing(b,grade,l,r,depth-.063,.231,.438)
  let bottom=Math.min(left,right,grade(l,.052),grade(r,.052),y-.227)-.147
  const step=Math.max(1,Math.ceil((r-l)/1.112))
  for(let j=1;j<step;j++){
    const a=l+(r-l)*j/step
    bottom=Math.min(bottom,grade(a,depth)-.152,grade(a,.043)-.131)
  }
  const h=y-bottom-.156
  const x=(l+r)*.5
  b.box(x,bottom+h*.5,depth*.472,r-l-.09,h,depth*.931,0x3b3731,'paint',.394)
  for(let a=y-.284;a>Math.max(bottom,y-2.48);a-=.111){
    strip(b,x,a,depth-.054,r-l-.091,.081,shade(p.trim,.778))
    if(b.level)continue
    for(const end of [l+.028,r-.028]){
      b.at(end,a,depth*.5,Math.sign(end-x)*Math.PI*.5,()=>strip(b,0,0,0,depth-.09,.079,shade(p.trim,.746)))
    }
  }
  const count=Math.max(1,Math.ceil((r-l)/2.61))
  for(let i=0;i<=count;i++){
    const x=l+.065+i*(r-l-.134)/count
    if(b.level)strip(b,x,bottom+h*.5,depth+.012,.128,h,p.trim)
    else b.box(x,bottom+h*.5,depth-.049,.128,h,.128,p.trim)
  }
}

function porch(b,p,s,detail){
  const {x,y,l,r,depth,room:high}=s
  if(s.gallery){gallery(b,p,s);return}
  recess(b,p.receiver,(l+r)*.5,y+Math.min(high-.431,2.597),r-l,.229,.759,.514)
  if(s.lean){
    leanVeranda(b,p,s)
    bungalowPot(b,s)
    return
  }
  if(detail&&p.period==='villa'&&high>3.144&&r-l>2.59){
    veranda(b,l,r,y,depth,x,p.roof,p.frame,true,s.count>3||rand()>.458)
    verandaTrim(b,p,x,y,l,r,depth)
    return
  }
  const span=r-l,c=(l+r)*.5
  const old=p.old
  const lift=(s.leaf??0)+(p.pavilion?.261:old?.323:.151)
  const head=y+Math.max(clamp(high-.4,2.104,old?2.626:2.484),Math.min(high-.117,lift))
  const tone=old?0xa39888:0xb4afa4
  b.box(c,y-.107,depth*.5,span,.201,depth,tone,'paint',.717)
  b.box(c,y-.127,depth,span,.168,.1,p.trim)
  if(p.pavilion){
    pavilionHood(b,p,s,head)
    return
  }
  if(p.cottage){
    cottagePorch(b,p,s,head)
    bungalowPot(b,s)
    return
  }
  if(suburbanHood(b,p,s,true))return
  const outer=depth+.124
  const top=Math.min(head+(p.modern?.132:.397),y+high-.074)
  b.face('roof',p.roof,[l-.157,head+.028,outer],[r+.157,head+.028,outer],
      [r+.157,top,0],[l-.157,top,0])
  b.box(c,head-.036,outer,span+.394,.167,.147,p.frame)
  b.box(c,head-.038,depth*.49,span+.292,.067,depth+.136,p.trim)
  for(const a of [l,r]){
    b.line(a,head,outer,a,top,.03,.148,.15,p.trim)
  }
  if(p.bungalow){
    bungalowPosts(b,p,s,head)
    bungalowPot(b,s)
  }
  const posts=p.bungalow?[]:span>4.41?[l+.122,x-.843,x+.843,r-.122]:[l+.107,r-.107]
  let last=-Infinity
  for(const a of posts.sort((q,r)=>q-r)){
    if(a<l||a>r||a-last<.437)continue
    last=a
    const wide=.114
    b.box(a,(head+y)*.5,depth-.124,wide,head-y,wide,p.trim)
    if(detail)porchPost(s,a,depth-.124+wide*.5,wide)
    if(old){
      b.box(a,y+.395,depth-.124,wide*1.669,.794,wide*1.669,p.trim)
      b.box(a,y+.79,depth-.124,wide*1.832,.094,wide*1.832,p.trim)
      if(detail){
        for(const s of [-1,1])if(a+s*.477>l&&a+s*.477<r)b.beam(a,head-.431,a+s*.424,head-.083,depth-.124,.083,.095,p.trim)
      }
    }
  }
  if(detail&&old){
    for(let k=0;k<depth*9;k++)b.box(c,y-.002,.061+k*.112,span,.007,.006,shade(tone,.35))
    b.box(c,head-.187,depth-.127,span,.233,.183,p.trim)
  }
}

export function doorOpening(p,s){
  const fanlight=s.observed?.fanlight
  if(fanlight&&!p.old&&!p.cottage){
    const half=fanlight[0]*.005,c=s.observed.head*.01
    const height=fanlight[2]*.01-s.y-.064
    if(height>=1.83&&c<s.y+s.room+.08&&height<=s.leaf+.01)
      return {l:s.x-half,r:s.x+half,a:s.y-.008,c,high:false,height,casing:0,fanlight}
  }
  const high=p.old&&!p.cottage&&s.room>=2.835&&(s.shelter??s.room)>=2.739
  const half=high?.736:.557
  const height=s.leaf??clamp(s.room-.166,1.803,2.183)
  return {l:s.x-half,r:s.x+half,a:s.y-.008,c:s.y+(high?2.624:height+.059),high,height,casing:p.old?.106:.067}
}

// Plain rendered opening with the frame, narrow top light and leaf
// at the back of the recess. Use the measured pier finish even where
// the adjoining bay and upper storey are clad in another material.
function innerDoor(b,p,s,hole){
  const {x,y}=s,{l,r,a,c,height,fanlight}=hole
  const [,depth,low,high,width]=fanlight
  const d=depth*.01+.166,lo=low*.01,hi=high*.01
  const trim=p.observedWindows?.trim??0xaaa99f
  const body=p.claddingBands?.find(q=>q.end>=.5+x/s.e.w)?.paint.body??p.body
  lining(b,l,r,a,c,-d-.08,.001,body,'plaster',body,p)
  rectangle(b,'paint',x,(a+c)*.5,-d-.061,r-l+.05,c-a+.04,0x232724)
  entryDoor(b,p,x,y,-d,height,false,true,null,trim,s.observed.screened?trim:null,r-l)
  const z=-d+.116,glass=width?width*.01:r-l-.20
  // Extend the jamb to the soffit and frame the transom with a narrow
  // gasket. Its visible edges sit a little behind the face of the leaf.
  rectangle(b,'paint',x,(lo+c)*.5,z,r-l,c-lo+.013,body,.66)
  bead(b,l+.029,r-.029,lo-.056,hi+.046,z+.003,z+.048,trim)
  rectangle(b,'paint',x,(lo+hi)*.5,z+.05,glass+.03,hi-lo+.027,0x232728)
  const start=b.batches.get('housePane')?.u.length||0
  rectangle(b,'housePane',x,(lo+hi)*.5,z+.054,glass,hi-lo,0x687478)
  roomCoordinates(b,start,p,{x,y:lo,obscure:true})
  b.box(x,y+.018,-d*.452,r-l+.016,.053,d+.097,0x787c77,'metal')
}

function recessedDoor(b,p,x,y,hole,depth,reveal,hidden){
  const {l,r,a,c,high,height}=hole
  // The survey gives the distance to the door face. The leaf sits
  // 166 mm in front of the origin used for the lining and threshold.
  const old=p.old
  const trim=(reveal?p.observedWindows?.trim:null)??(old?p.trim:p.frame)
  const d=reveal?reveal*.01+.166:old?.248:p.modern?.334:.207
  const shadeSide=p.brick?p.body:p.modern?p.accent:p.trim
  // End at the casing so the two jambs never have coincident faces.
  const casingBack=.009
  lining(b,l,r,a,c,-d-.08,casingBack,shadeSide,p.brick?'homeBrick':'paint',trim,p)
  // A concealed stop closes the reveal behind the door and the fanlight.
  rectangle(b,'paint',x,(c+a)*.5,-d-.061,r-l+.078,c-a+.096,0x202328)
  if(p.cottage)cottageDoor(b,p,x,y,height,-d)
  else entryDoor(b,p,x,y,-d,high?2.15:height,high,true,pick(paint),reveal||hidden?trim:null)
  const w=hole.casing
  for(const u of [l-w*.5,r+w*.5]){
    bead(b,u-w*.5,u+w*.5,a,c+.069,casingBack,.081,trim)
    if(old)bead(b,u-.013,u+.013,a+.168,c-.169,.081,.103,p.trim)
  }
  bead(b,l-w-.039,r+w+.039,c+.003,c+.09,.002,.117,trim)
  if(old)bead(b,l-w-.067,r+w+.067,c+.084,c+.115,.019,.147,p.trim)
  b.box(x,y+.018,-d*.39,r-l+.063,.053,d+.257,0x787c77,'metal')
  const fabric=pick([0x77543d,0x373735,0x8e704d,0x4a514c])
  if(depth>.618){
    b.box(x,y+.018,.408,.893,.022,.413,shade(fabric,.583))
    matting(b,x,y+.034,.408,fabric,p.salt)
    for(let j=-3;j<=3;j++)strip(b,x+j*.097,y+.028,.617,.012,.018,0x67513d)
  }
}
// Project a surveyed panel from the cap over the door. Its depth must
// fit under the current soffit. Follow each end of the roof section,
// including its pitch and the fall from the wall to the drip edge.
function entrySheet(b,p,s,cuts){
  const roof=s.soffit
  const [i,d,vertical,horizontal]=s.observed.sheet
  const bands=p.claddingBands
  if(!roof?.points||!bands?.[i]||roof.header||!roof.skin.style)return
  const w=s.e.w,depth=Math.min(d*.01,roof.over-.054)
  const l=w*(bands[i-1].end-.5),r=w*(bands[i].end-.5)
  const mid=vertical*.01-w*.5,h=horizontal*.01,y=s.observed.canopy[4]*.01
  if(depth<.133||cuts.some(q=>q.r>l-.09&&q.l<r+.09&&q.c>y-.08))return
  const top=(x,z)=>{
    const t=x/w+.5,k=roof.cuts.findIndex(u=>u>=t)
    const a=roof.points[k-1],c=roof.points[k]
    const level=q=>q.y+(q.outer-q.y)*z/roof.over
    return level(a)+(level(c)-level(a))*(t-roof.cuts[k-1])/(roof.cuts[k]-roof.cuts[k-1])-roof.low-.18
  }
  if(Math.min(top(l,depth),top(r,depth))<=h+.1)return
  const tint=bands[i].paint.body
  const edge=shade(tint,.433)
  const panel=(a,c,za,zc,low,highA,highC)=>{
    const u=Math.hypot(a-c,za-zc)
    b.face('plaster',tint,[a,low,za],[c,low,zc],[c,highC,zc],[a,highA,za],
      [0,low,u,low,u,highC,0,highA],[.881,.941,.732,.692])
  }
  const sections=[[l,l,0,depth],[l,mid,depth,depth],[mid,r,depth,depth],[r,r,depth,0]]
  for(const [a,c,za,zc] of sections){
    panel(a,c,za,zc,y,h-.009,h-.009)
    panel(a,c,za,zc,h+.009,top(a,za),top(c,zc))
    b.face('paint',edge,[a,h-.009,za],[c,h-.009,zc],[c,h+.009,zc],[a,h+.009,za])
  }
  bead(b,l-.011,r+.011,h+.006,h+.024,depth-.003,depth+.014,shade(tint,.871))
  const a=mid-.006,c=mid+.006,z=depth+.002
  for(const [lo,hi] of [[y,h-.009],[h+.024,top(mid,depth)]])
    b.face('paint',shade(tint,.607),[a,lo,z],[c,lo,z],[c,hi,z],[a,hi,z])
}

// Two views of a projecting canopy can show the rolled lip and high
// flashing separately even when the hedge obscures the entire doorway.
function pitchedHood(b,s,canopy){
  const [left,right,d,low,high]=canopy
  const l=left*.01-s.e.w*.5,r=right*.01-s.e.w*.5,h=d*.01
  const a=low*.01,c=high*.01,lip=s.observed.pitched*.01,base=c-lip+a
  const metal=0x313538,soffit=0x414347
  b.face('metal',metal,[l,lip,h],[r,lip,h],[r,c,0],[l,c,0])
  b.face('paint',soffit,[l,base,0],[r,base,0],[r,a,h],[l,a,h])
  b.face('paint',metal,[l,base,0],[l,a,h],[l,lip,h],[l,c,0])
  b.face('paint',metal,[r,a,h],[r,base,0],[r,c,0],[r,lip,h])
  b.face('paint',metal,[l,a,h],[r,a,h],[r,lip,h],[l,lip,h])
  const x=(l+r)*.5
  b.box(x,lip-.019,h+.008,r-l+.038,.052,.045,shade(metal,.706),'metal')
  if(b.level===0){
    b.box(x,c+.022,.019,r-l+.022,.054,.032,metal,'metal')
    b.box(x,a+.019,h+.009,r-l+.018,.039,.022,soffit,'metal')
  }
}

export function entrance(b,p,front,s,grade,hole=null,cuts){
  if(!s)return
  const {x,y,l,r,depth,canopy,room}=s
  const detail=b.level===0
  const height=s.leaf??clamp(room-.166,1.803,2.183)
  if(!hole)recess(b,p.receiver,x,y+height*.5,1.239,height+.181,.231,.419)
  if(hole?.fanlight)innerDoor(b,p,s,hole)
  else if(hole)recessedDoor(b,p,x,y,hole,depth,s.observed?.reveal,s.observed?.pitched)
  else if(b.level===1&&p.period==='villa'&&height>=2.154)streetDoor(b,p,x,y,room)
  else if(detail&&p.old&&room>=2.835&&height>=2.15)entryDoor(b,p,x,y,.059,2.15,true,true,pick(paint))
  else panelDoor(b,p,x,y,height,detail)
  const cover=s.shelter==null?s:{...s,room:s.shelter}
  if(canopy&&!s.covered){
    porch(b,p,cover,detail)
    skirt(b,p,l,r,depth,y,grade)
    for(const post of [l+.116,r-.116])if(Math.abs(post-x)>.789)b.hit(post,depth-.13,.129,.129)
  }else{
    const center=(l+r)*.5
    b.box(center,y-.093,depth*.5,r-l,.177,depth,p.old?0x867564:0xafaca4)
    const min=Math.min(grade(l,depth),grade(r,depth),grade(l,0),grade(r,0),grade(x,depth))-.101
    const gap=y-min
    if(gap>.152)b.box(center,y-gap*.5-.021,depth*.479,r-l-.076,gap,depth*.921,0x68665e,'plaster',.453)
    footing(b,grade,l+.022,r-.022,depth-.028,.265,.432)
    const canopy=s.observed?.canopy
    if(canopy&&s.observed.pitched)pitchedHood(b,s,canopy)
    else if(canopy){
      // Three views and elevated returns put this flat fascia over
      // the entrance. No invented posts across the shutter aperture.
      const [left,right,d,low,high]=canopy
      const u=(left+right)*.005-s.e.w*.5
      const width=(right-left)*.01,a=.01*low,c=.01*high,reach=.01*d
      const trim=s.observed.screened?p.frame:p.trim
      b.box(u,(a+c)*.5,reach*.5,width,c-a,reach,trim)
      b.box(u,c-.03,reach*.5,width+.06,.067,reach+.045,shade(trim,.754))
      if(s.observed.sheet)entrySheet(b,p,s,cuts)
      if(detail)b.box(u,a+.072,reach*.5,width+.025,.024,reach+.017,shade(trim,.655))
    }else if(!hole?.fanlight&&!s.flush&&!s.observed?.platform&&!s.observed?.sheltered&&!suburbanHood(b,p,cover,false))hood(b,p,cover)
  }
  landing(b,p,s,grade)
  entryFurniture(b,p,front,s,hole,cuts,cover)
}

export function garageOpening(garage,base,head){
  const {t:x,w}=garage,h=Math.min(garage.service?2.041:garage.height??2.337,head-base-.147)
  if(h<1.53)return null
  return {l:x-w*.5-.014,r:x+w*.5+.014,a:base-.012,c:base+h+.017,h,casing:garage.service?.027:.097}
}

// The guide folds inwards over the rubber wiper. The free edge
// just meets the shutter, 197 mm behind the outer wall.
function garageGuide(b,edge,sign,a,c,tint){
  const x=t=>edge+sign*t
  const spine=shade(tint,.653)
  const profile=[
    [x(0),-.164],[x(.026),-.164],[x(.033),-.171],
    [x(.033),-.181],[x(.053),-.181],[x(.072),-.196]
  ]
  for(let i=0;i<5;i++){
    const [l,z]=profile[sign>0?i:i+1],[r,d]=profile[sign>0?i+1:i]
    b.face('paint',i<3?spine:0x282929,[l,a,z],[r,a,d],[r,c,d],[l,c,z],
      null,[.623,.623,.876,.876])
  }
}

// A soft black contact along the sill, with a folded bottom rail
// proud of the panel. The concrete remains the only walking surface.
function garageSeal(b,x,base,w,offset,colour){
  const l=x-w*.5,r=x+w*.5
  const profile=[[.007,.20],[.044,.215],[.061,.204],[.062,.191],
    [.081,.191],[.089,.16]]
  for(let i=0;i<5;i++){
    const [a,z]=profile[i],[c,d]=profile[i+1]
    b.face('paint',i<3?0x353634:colour,
      [l,base+a,offset+z],[r,base+a,offset+z],[r,base+c,offset+d],[l,base+c,offset+d],
      null,i<3?[.45,.45,.811,.811]:[.618,.618,.924,.924])
  }
}

export function roller(b,p,g,base,head,grade,hole=null){
  const {t:x,w}=g,h=hole?.h??Math.min(g.height??2.337,head-base-.147)
  if(h<1.53)return
  if(g.service)return serviceDoor(b,p,g,base,Math.min(h,2.041),hole)
  const metal=g.sectional??g.leaf??(p.modern?p.frame:pick([0xd8d7cd,0xe9e7df,0xb8b8b1,0x70716f,0x465053]))
  const cy=base+h*.5
  const offset=hole?-.359:0
  if(hole){
    const {l,r,a,c}=hole
    const tint=p.brick?p.body:p.modern?p.accent:p.trim
    // The sloping concrete already closes the reveal at the sill.
    // A second horizontal lining would cut through its downhill end.
    lining(b,l,r,a,c,-.306,g.leaf!=null?0:.091,tint,p.brick?'homeBrick':'paint',p.trim,p,true)
    if(!b.level){
      if(g.leaf!=null){
        for(const u of [l+.03,r-.03])bead(b,u-.033,u+.033,a,c,-.236,-.163,0x2c3130)
      }else{
        garageGuide(b,l,1,a,c,p.frame||p.trim)
        garageGuide(b,r,-1,a,c,p.frame||p.trim)
      }
    }
  }else recess(b,p.receiver,x,base+h*.5,w+.139,h+.209,.281,.518)
  b.at(0,0,offset,0,()=>garageLeaf(b,p,x,base,w,h,metal,g.sectional!=null))
  // In a masonry bank the reveals are the frame. A single concrete
  // slab and lintel span the full opening, including the piers.
  if(g.leaf!=null){
    strip(b,x,base+.036,.208+offset,w,.068,0x40403d)
    return
  }
  if(b.level&&hole){
    // Hold the same opening, rebates and roller depth across the block
    // transition. The distant jambs meet the wall and the head flashing,
    // so their buried backs and caps need no triangles.
    for(const s of [-1,1]){
      const u=x+s*(w*.5+.057)
      bead(b,u-.054,u+.054,base-.069,base+h+.027,0,.1895,p.trim,.736,'stile')
    }
    bead(b,x-w*.5-.145,x+w*.5+.145,base+h+.027,base+h+.167,0,.2175,p.trim)
    strip(b,x,base+.036,.208+offset,w,.068,0x40403d)
  }else{
    for(const s of [-1,1])b.box(x+s*(w*.5+.057),cy,.123,.108,h+.137,.133,p.trim)
    b.box(x,base+h+.097,.127,w+.29,.14,.181,p.trim)
    if(hole)garageSeal(b,x,base,w,offset,shade(metal,.79))
    else b.box(x,base+.036,.171+offset,w,.068,.074,0x40403d)
  }
  if(!b.level||hole)garageApron(b,x,base,w,offset,grade)
}

// A straight apron can cut through a convex driveway. Treat the two
// ends as fixed. Split the original triangles at half run only when
// the terrain mesh is actually coming through the pour. Raising a whole
// section preserves the transverse fall, including the diagonals.
function apronCrown(b,at,e,half,lip,rear,span){
  if(!b.region.at?.(at.x,at.z)?.mesh)return 0
  // Keep the garage grade limit (420 mm over a full run), and change
  // the gradient on either side by at most nine percentage points.
  const n=lip.length-1,nx=e[8],nz=e[10]
  let cap=.058
  for(const h of lip)cap=Math.min(cap,(.42-Math.abs(h))*.5)
  // On an odd panel count the centre line crosses a diagonal. Keep
  // both halves draining in their original direction.
  const back=lip[Math.floor(n/2)],front=lip[Math.ceil(n/2)]
  if(back<0)cap=Math.min(cap,(-back-.006)*.5)
  if(front>0)cap=Math.min(cap,(front-.006)*.5)
  if(cap<.002)return 0
  let crown=0
  for(const d of [.1,.3,.5,.7,.9]){
    const v=rear+span*d
    for(let j=1;j<12;j++){
      const u=half*(j/6-1),s=j*n/12,i=Math.floor(s)
      const x=at.x+nx*v+nz*u,z=at.z+nz*v-nx*u
      const top=at.y+d*lip[i]+(lip[i+1]-lip[i])*Math.max(0,s-i+d-1)
      // Confirm only possible intrusions against the actual mesh. A
      // coarse triangle at a worker boundary can clear the slab.
      if(b.ground(x,z)+.132<=top)continue
      const bed=groundAt(b,x,z)+.132
      if(bed<=top)continue
      crown=Math.max(crown,(bed-top+.004)/(2*Math.min(d,1-d)))
      if(crown>=cap)return cap
    }
  }
  return crown
}

// Blend the level door threshold into the driveway crossfall.
export function garageApron(b,x,base,w,offset,grade,bank=false){
  const n=bank?Math.ceil(w/.58):b.level?2:Math.max(3,Math.ceil(w/.816))
  const rear=offset+.145
  let y=base+.043
  // The sill is level, but the other edge follows the drive. Pass
  // those same offsets to the existing pedestrian surface index.
  const at=b.worldPoint(x,y,0),e=b.m.elements,half=(w+.121)*.5
  const toe=apronReach(b.region,at,e[8],e[10],half)
  if(toe-rear<.003)return
  const lip=[]
  const span=toe-rear
  // The garage height is fitted just in front of the wall. On a
  // falling drive the paving rises behind that sample and can pass
  // through the slab under the shutter. Check the actual rear edge
  // and keep the lift under the bottom rail. Hold the toe fixed.
  let lift=0,allowance=.023
  for(let i=0;i<=n;i++){
    const u=x+2*half*(i/n-.5)
    lip.push(grade(u,toe)+.148-y)
    // Preserve short crossings, level banks and steep threshold limits.
    allowance=Math.min(allowance,Math.max(0,lip[i]+.42))
    if(!bank&&rear<0&&toe>=1.09)lift=Math.min(allowance,Math.max(lift,grade(u,rear)+.141-y))
  }
  if(lift){
    y+=lift
    for(let i=0;i<=n;i++)lip[i]-=lift
  }
  at.y+=lift
  const crown=!bank&&rear<0&&toe>=1.09?apronCrown(b,at,e,half,lip,rear,span):0
  if(toe>0){
    const slab={x:at.x+e[8]*rear,z:at.z+e[10]*rear,
      tx:e[8],tz:e[10],half,steps:[span,at.y],lip}
    if(crown)slab.crown=crown
    b.gardenSteps??=[]
    b.gardenSteps.push(slab)
  }
  // The ramp is a single pour. Interpolate the crossfall between
  // stations and carry the same two-metre surface over each diagonal.
  // The slight rotation prevents a row of evenly spaced marks.
  const step=2*half/n,du=.463,dv=.189
  const station=i=>{
    const l=Math.max(i-1,0),r=Math.min(i+1,n)
    const slope=(lip[l]-lip[r])/((r-l)*step),fall=-lip[i]/span
    return {u:(at.x%2)*.5+i*step*du,v:(at.z%2)*.5+i*step*dv,
      front:V(slope,1,fall+2*crown/span).normalize(),back:V(0,1,fall-2*crown/span).normalize(),
      mid:crown?V(slope*.5,1,fall).normalize():null}
  }
  let s=station(0)
  for(let i=0;i<n;i++){
    const l=x+(w+.121)*(i/n-.5),r=l+(w+.121)/n
    const a=lip[i]+y,c=lip[i+1]+y,t=station(i+1)
    const col=bank?0x898984:0x99988f
    const u=s.u-span*dv,v=s.v+span*du,h=t.u-span*dv,k=t.v+span*du
    if(!crown){
      b.face('plaster',col,[l,a,toe],[r,c,toe],[r,y,rear],[l,y,rear],
        [s.u,s.v,t.u,t.v,h,k,u,v],[.918,.918,.711,.711],[s.front,t.front,t.back,s.back])
    }else{
      // The original diagonal crosses the section halfway across the
      // panel, at the height of its left side. Keep that point so the
      // rise away from the sill is uniform across the entire opening.
      const z=rear+span*.5
      const L=[l,(a+y)*.5+crown,z],R=[r,(c+y)*.5+crown,z],D=[(l+r)*.5,L[1],z]
      const lu=(s.u+u)*.5,lv=(s.v+v)*.5,ru=(t.u+h)*.5,rv=(t.v+k)*.5
      const mu=(lu+ru)*.5,mv=(lv+rv)*.5,normal=s.mid.clone().add(t.mid).normalize()
      b.face('plaster',col,[l,a,toe],[r,c,toe],R,D,
        [s.u,s.v,t.u,t.v,ru,rv,mu,mv],[.918,.918,.8145,.8145],[s.front,t.front,t.mid,normal])
      b.face('plaster',col,[l,a,toe],D,L,null,
        [s.u,s.v,mu,mv,lu,lv],[.918,.8145,.8145],[s.front,normal,s.mid])
      b.face('plaster',col,L,D,[r,y,rear],[l,y,rear],
        [lu,lv,mu,mv,h,k,u,v],[.8145,.8145,.711,.711],[s.mid,normal,t.back,s.back])
      b.face('plaster',col,D,R,[r,y,rear],null,
        [mu,mv,ru,rv,h,k],[.8145,.8145,.711],[normal,t.mid,t.back])
    }
    s=t
    if(i===0||i===n-1){
      const u=i===0?l:r,g=i===0?a:c
      const low=Math.min(g-.247,grade(u,Math.min(.19,toe))-.209)
      // Paint is single-sided. Wind each cheek out toward its verge.
      if(i===0)b.face('paint',0x75726a,[u,low,rear],[u,low,toe],[u,g,toe],[u,y,rear],null,[.318,.411,.953,.883])
      else b.face('paint',0x75726a,[u,low,toe],[u,low,rear],[u,y,rear],[u,g,toe],null,[.411,.318,.883,.953])
      if(crown){
        const mid=[u,(g+y)*.5+crown,rear+span*.5]
        if(i===0)b.face('paint',0x75726a,[u,y,rear],[u,g,toe],mid,null,null,[.883,.953,.918])
        else b.face('paint',0x75726a,[u,g,toe],[u,y,rear],mid,null,null,[.953,.883,.918])
      }
    }
  }
}
