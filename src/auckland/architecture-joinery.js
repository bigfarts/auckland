import {pick,shade,rand} from '../mesh.js'
import {recess,footing} from './architecture-recess.js'
import {door,sash,veranda} from '../villa.js'
import {clamp} from './world.js'
import {landing} from './architecture-steps.js'
import {bead,lining} from './architecture-panelling.js'
import {bayWindow} from './architecture-bays.js'
import {leadlights,streetDoor,streetSash} from './architecture-victorian.js'
import {bungalowPot} from './vegetation-pots.js'
import {pavilionHood} from './architecture-pavilions.js'
import {suburbanHood} from './architecture-suburbs.js'
import {groupedLight} from './architecture-casements.js'
import {cottagePorch,cottageDoor} from './architecture-cottages.js'
import {gallery,leanVeranda,bungalowPosts,verandaTrim,hood} from './architecture-canopies.js'

const white=0xf4f3eb
const latch=0xbaac90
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

function panelDoor(b,p,x,y,h,detail,covered=false){
  const timber=pick(paint)
  const w=.946
  const main=p.eraStyle==='country'||p.eraStyle==='ranch'&&p.salt%3?p.stain:p.old?timber:p.modern?p.accent:timber
  b.box(x,y+h*.5,.068,w+.219,h+.132,.119,p.trim)
  b.box(x,y+h*.5,.133,w+.063,h+.031,.069,0x2c302c)
  b.box(x,y+h*.5,.174,w,h,.055,main)
  const panel=p.modern?6:4
  for(let i=0;i<panel;i++){
    const cy=y+h*(i+.5)/panel
    if(i===panel-1&&!p.modern)rectangle(b,'glass',x,cy,.213,w-.19,h/panel-.091,0x839491)
    else if(p.modern)strip(b,x,cy-.5*h/panel,.21,w,.014,shade(main,.467))
    else b.box(x,cy,.208,w-.153,h/panel-.07,.023,shade(main,1.134))
  }
  if(p.modern)rectangle(b,'glass',x-.246,y+h*.55,.223,.154,h*.69,0x667772)
  if(!detail){
    strip(b,x+.333,y+.998,.242,.064,.187,latch)
    strip(b,x+.271,y+1.04,.254,.166,.035,latch)
    return
  }
  b.box(x+.328,y+.998,.219,.061,.196,.041,latch,'metal')
  b.pipe([x+.322,y+1.028,.217],[x+.322,y+1.028,.33],.021,latch,'metal')
  if(p.modern)b.pipe([x+.322,y+.833,.301],[x+.322,y+1.376,.301],.022,0xa4a9a3,'metal')
  else b.box(x+.268,y+1.031,.319,.16,.033,.037,latch,'metal')
  if(covered)return
  bead(b,x-.628,x+.628,y+h+.031,y+h+.097,.042,.219,p.trim)
  bead(b,x-.639,x+.639,y+h+.083,y+h+.111,.018,.244,p.frame)
  b.box(x+.739,y+1.871,.089,.166,.24,.091,p.frame)
  b.box(x+.739,y+1.886,.143,.136,.117,.051,0xf5e9cb)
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
  const head=y+clamp(high-.4,2.104,old?2.626:2.484)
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
  const top=head+(p.modern?.132:.397)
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
  const high=p.old&&!p.cottage&&s.room>=2.835
  const half=high?.736:.557
  const height=clamp(s.room-.166,1.803,2.183)
  return {l:s.x-half,r:s.x+half,a:s.y-.008,c:s.y+(high?2.624:height+.059),high,height}
}

function recessedDoor(b,p,x,y,hole,side,depth){
  const {l,r,a,c,high,height}=hole
  const old=p.old,trim=old?p.trim:p.frame
  const d=old?.248:p.modern?.334:.207
  const shadeSide=p.brick?p.body:p.modern?p.accent:p.trim
  lining(b,l,r,a,c,-d-.08,.049,shadeSide,p.brick?'archBrick':'paint',trim)
  // A concealed stop closes the reveal behind the door and the fanlight.
  rectangle(b,'paint',x,(c+a)*.5,-d-.061,r-l+.078,c-a+.096,0x202328)
  if(p.cottage)cottageDoor(b,p,x,y,height,-d)
  else if(high){
    door(b,x,y,-d,p.frame)
    if(p.period==='villa')leadlights(b,p,x,y,-d)
  }
  else b.at(0,0,-d,0,()=>panelDoor(b,p,x,y,height,true,true))
  const w=old?.106:.067
  for(const u of [l-w*.5,r+w*.5]){
    bead(b,u-w*.5,u+w*.5,a,c+.069,.009,.081,trim)
    if(old)bead(b,u-.013,u+.013,a+.168,c-.169,.081,.103,p.trim)
  }
  bead(b,l-w-.039,r+w+.039,c+.003,c+.09,.002,.117,trim)
  if(old)bead(b,l-w-.067,r+w+.067,c+.084,c+.115,.019,.147,p.trim)
  b.box(x,y+.018,-d*.39,r-l+.063,.053,d+.257,0x787c77,'metal')
  const fabric=pick([0x77543d,0x373735,0x8e704d,0x4a514c])
  if(depth>.618){
    b.box(x,y+.018,.408,.893,.022,.413,shade(fabric,.583))
    b.box(x,y+.031,.408,.818,.017,.368,fabric)
    for(let j=-3;j<=3;j++)strip(b,x+j*.097,y+.028,.617,.012,.018,0x67513d)
  }
  const u=x+side*(high?.922:.737)
  const h=y+Math.min(c-y-.187,1.948)
  const light=p.modern?0x282d30:0x3e4544
  b.box(u,h,.077,.159,.219,.052,light)
  b.box(u,h,.151,.137,.257,.102,light)
  b.box(u,h-.033,.159,.117,.166,.123,0xf1dfba,'archLantern')
  const at=b.worldPoint(u,h-.033,.219),yaw=Math.atan2(b.m.elements[8],b.m.elements[0])
  b.canopyLights??=[]
  b.canopyLights.push([at.x,at.z,at.y,h-.033-y,yaw,.116,2])
  if(!p.modern){
    for(const s of [-1,1])b.box(u+s*.049,h-.035,.221,.012,.17,.017,light)
    b.box(u,h+.093,.163,.192,.047,.167,light)
  }
  // The escutcheon and a narrow electric bell sit beside the latch.
  const switchX=r+.024
  b.box(switchX,y+1.321,.102,.053,.119,.026,0x343a3b)
  b.box(switchX,y+1.318,.123,.027,.033,.012,0xe0dbc7)
}
export function entrance(b,p,front,s,grade,hole=null){
  if(!s)return
  const {x,y,l,r,depth,canopy,room}=s
  const {w}=front.front
  const detail=b.level===0
  const height=clamp(room-.166,1.803,2.183)
  const side=front.garage?.t>x?-1:1
  if(!hole)recess(b,p.receiver,x,y+height*.5,1.239,height+.181,.231,.419)
  if(hole)recessedDoor(b,p,x,y,hole,side,depth)
  else if(b.level===1&&p.period==='villa')streetDoor(b,p,x,y,room)
  else if(detail&&p.old&&room>=2.835)door(b,x,y,.059,p.frame)
  else panelDoor(b,p,x,y,height,detail)
  if(canopy&&!s.covered){
    porch(b,p,s,detail)
    skirt(b,p,l,r,depth,y,grade)
    for(const post of [l+.116,r-.116])if(Math.abs(post-x)>.789)b.hit(post,depth-.13,.129,.129)
  }else{
    const center=(l+r)*.5
    b.box(center,y-.093,depth*.5,r-l,.177,depth,p.old?0x867564:0xafaca4)
    const min=Math.min(grade(l,depth),grade(r,depth),grade(l,0),grade(r,0),grade(x,depth))-.101
    const gap=y-min
    if(gap>.152)b.box(center,y-gap*.5-.021,depth*.479,r-l-.076,gap,depth*.921,0x68665e,'plaster',.453)
    if(!s.flush&&!suburbanHood(b,p,s,false))hood(b,p,s)
  }
  landing(b,p,s,grade)
  if(detail&&front.number&&front.number.length<=6&&Math.abs(x)+1.18<w*.5){
    const offset=hole?.high?.943:.843
    b.box(x+side*offset,y+1.501,.102,.311,.184,.059,p.frame)
    b.label(front.number,x+side*offset,y+1.501,.135,.276,.15,white,0x333532,'shop')
  }
}

export function garageOpening(garage,base,head){
  const {t:x,w}=garage,h=Math.min(2.337,head-base-.147)
  if(h<1.53)return null
  return {l:x-w*.5-.014,r:x+w*.5+.014,a:base-.012,c:base+h+.017,h}
}

function leaf(b,p,x,base,w,h,metal,close){
  const cy=base+h*.5
  b.box(x,cy,.054,w+.168,h+.118,.131,0x292d2c)
  b.box(x,cy,.136,w-.106,h-.043,.052,metal,'paint',.674)
  const n=p.shed?Math.ceil(h/.113):p.modern?5:6
  for(let k=1;k<n;k++){
    const y=base+k*h/n
    strip(b,x,y,.17,w-.106,.023,shade(metal,.499))
    if(close)strip(b,x,y-.021,.175,w-.112,.012,shade(metal,1.105))
  }
  if(close&&!p.shed&&p.salt%3===1&&w>2.23){
    const m=w>=4?6:4,span=(w-.369)/m
    for(let j=0;j<m;j++){
      const u=x+span*(j-(m-1)*.5)
      b.box(u,base+h*(1-.5/n),.172,span-.051,h/n-.118,.037,shade(metal,.76))
      rectangle(b,'housePane',u,base+h*(1-.5/n),.195,span-.104,h/n-.162,0x465259)
    }
  }
  if(close)b.box(x,base+.814,.186,.226,.056,.056,0x474748)
}
export function roller(b,p,g,base,head,grade,hole=null){
  const {t:x,w}=g,h=hole?.h??Math.min(2.337,head-base-.147)
  if(h<1.53)return
  const metal=p.modern?p.frame:pick([0xd8d7cd,0xe9e7df,0xb8b8b1,0x70716f,0x465053])
  const cy=base+h*.5
  const offset=hole?-.359:0
  if(hole){
    const {l,r,a,c}=hole
    const tint=p.brick?p.body:p.modern?p.accent:p.trim
    lining(b,l,r,a,c,-.306,.091,tint,p.brick?'archBrick':'paint',p.trim)
    for(const u of [l+.03,r-.03])bead(b,u-.033,u+.033,a,c,-.236,-.163,0x2c3130)
  }else recess(b,p.receiver,x,base+h*.5,w+.139,h+.209,.281,.518)
  b.at(0,0,offset,0,()=>leaf(b,p,x,base,w,h,metal,!b.level))
  for(const s of [-1,1])b.box(x+s*(w*.5+.057),cy,.123,.108,h+.137,.133,p.trim)
  b.box(x,base+h+.097,.127,w+.29,.14,.181,p.trim)
  b.box(x,base+.036,.171+offset,w,.068,.074,0x40403d)
  if(!b.level){
    // Apron blends the level door threshold into the driveway crossfall.
    const n=Math.max(3,Math.ceil(w/.816))
    const rear=offset+.145
    for(let i=0;i<n;i++){
      const l=x+(w+.121)*(i/n-.5),r=l+(w+.121)/n
      const a=grade(l,1.093)+.148,c=grade(r,1.093)+.148,y=base+.043
      b.face('plaster',0x99988f,[l,a,1.093],[r,c,1.093],[r,y,rear],[l,y,rear],null,[.914,.923,.714,.708])
      if(i===0||i===n-1){
        const u=i===0?l:r,g=i===0?a:c
        const low=Math.min(g-.247,grade(u,.19)-.209)
        b.face('paint',0x75726a,[u,low,rear],[u,low,1.093],[u,g,1.093],[u,y,rear],null,[.318,.411,.953,.883])
      }
    }
  }
}
