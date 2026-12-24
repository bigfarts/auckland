// Fixtures are laid out inside the remaining wall pier, after door and
// window cuts. All offsets are in the measured façade frame. A light's
// optical face and the night renderer share one position.
import {clamp,shade} from '../mesh.js'
import {bead} from './architecture-panelling.js'
import {recess} from './architecture-recess.js'

const ink=0x272c2c,ivory=0xf1efe4,nickel=0xa3a095,brass=0xb89563
const steel=[0x343536,0x414444,0x4b4a46,0x2f3234,0x3a443f,0x585445]
const opal=[0xe4ddd0,0xe4e3d7,0xd3cebc,0xe9daba]
const block=(b,x,y,z,w,h,d,tint,id='paint')=>b.box(x,y,z,w,h,d,tint,id)

// A square painted lantern has flared sides, individually framed opal
// glass panels and a capped pyramidal hood. The back plate extends to
// the wall, including where horizontal boards have a projecting lap.
function lantern(b,x,y,z,body,diffuser){
  const band=(v,width)=>[[x-width,v,z+width],[x+width,v,z+width],
    [x+width,v,z-width],[x-width,v,z-width]]
  const sides=(a,c,id,tint)=>{
    for(let i=0;i<4;i++)b.face(id,tint,a[i],a[(i+1)%4],c[(i+1)%4],c[i])
  }
  const lower=band(y-.084,.042),upper=band(y+.071,.073)
  sides(lower,upper,'archSign',diffuser)
  sides(band(y+.079,.097),band(y+.141,.022),'paint',body)
  sides(band(y+.065,.097),band(y+.079,.097),'paint',body)
  block(b,x,y+.145,z,.046,.024,.046,body)
  for(let j=0;j<4;j++)b.line(...lower[j],...upper[j],.011,.011,body)
  block(b,x,y-.092,z,.105,.024,.105,body)
  block(b,x,y+.061,z*.5,.049,.024,z,body)
}

// Round bulkhead with cast rim and protective bars. The lens is a
// shallow dish with its own normals instead of the side of a cylinder.
function bulkhead(b,x,y,z,body,diffuser,guard){
  const r=.091
  b.pipe([x,y,.013],[x,y,z-.014],r,body,'paint',r+.007,10,false)
  const point=(i,z,r)=>[x+Math.cos(i*Math.PI*.2)*r,y+Math.sin(i*Math.PI*.2)*r,z]
  for(let i=0;i<10;i++){
    const a=point(i,z-.014,r+.007),q=point(i+1,z-.014,r+.007)
    const c=point(i+1,z,r-.012),d=point(i,z,r-.012)
    b.face('paint',body,a,q,c,d)
    b.face('archSign',diffuser,[x,y,z+.019],d,c)
  }
  if(guard)for(let i=-1;i<=1;i++)block(b,x,y+i*.043,z+.011,.173-.022*Math.abs(i),.009,.023,body)
}

// Outside width and height above the optical axis for each housing.
const lightWidth=[.194,.196,.095,.152]
const lightHeight=[.157,.098,.137,.121]
function sconceStyle(p){
  const key=(p.salt>>2)%8
  const old=p.old&&!p.pavilion
  return old&&key<4?0:!p.modern&&(key===5||key===4||!old&&key<2)?1:
    p.modern&&key%2?2:3
}

function sconce(b,p,x,y,base,form){
  const key=(p.salt>>2)%8
  const old=p.old&&!p.pavilion
  const tone=(!old&&key===6)?nickel:steel[(p.salt>>3)%steel.length]
  const diffuser=opal[(p.salt>>1)%opal.length]
  const z=form===0?.204:form===1?.174:.21
  const w=form===2?.094:form===1?.197:.139
  recess(b,p.receiver,x,y,w+.013,.222,.102,.578)
  block(b,x,y,.049,w*.9,.141,.121,tone)
  if(form===0)lantern(b,x,y,z,tone,diffuser)
  else if(form===1)bulkhead(b,x,y,z,tone,diffuser,key===5)
  else if(form===2){
    const h=.187+.029*(p.salt%4)
    block(b,x,y,.146,w,h,.115,tone)
    const depth=.042
    block(b,x,y,z-depth*.5,w-.011,h-.069,depth,diffuser,'archSign')
    block(b,x,y-h*.5+.022,.146,w+.001,.044,.119,tone)
    block(b,x,y+h*.5-.022,.146,w+.001,.044,.119,tone)
  }else{
    const h=p.modern?.137:.18
    block(b,x,y,.126,w,.207,.069,tone)
    block(b,x,y,.177,w-.011,h,.071,diffuser,'archSign')
    for(const side of [-1,1]){
      block(b,x,y+side*(h*.5+.014),.167,w+.013,.033,.112,tone)
      if(!p.modern)block(b,x+side*.054,y,.215,.012,h,.016,tone)
    }
    if(!p.modern&&key===3)block(b,x,y,.219,w-.009,.012,.014,tone)
  }
  const at=b.worldPoint(x,y,z),yaw=Math.atan2(b.m.elements[8],b.m.elements[0])
  b.canopyLights??=[]
  b.canopyLights.push([at.x,at.z,at.y,y-base,yaw,w,2])
}

// The backplate, two adjustable hoods and one shared light source
// occupy the same observed location on the pier beside the shutter.
function twinSpot(b,p,s,cuts){
  const [u,h]=s.observed.spots
  const x=u*.01-s.e.w*.5,y=h*.01
  if(Math.abs(x)+.18>s.e.w*.5||cuts.some(q=>q.l<x+.18&&q.r>x-.18&&q.a<y+.14&&q.c>y-.14))return
  recess(b,p.receiver,x,y,.191,.153,.117,.57)
  const body=0xbcbcb3
  b.pipe([x,y,.002],[x,y,.089],.068,body,'paint',.074,10)
  block(b,x,y-.047,.106,.048,.068,.066,body)
  for(const a of [-1,1]){
    const arm=[x+.071*a,y+.049,.109]
    b.pipe([x,y,.067],arm,.022,nickel,'metal',.021,6)
    const at=d=>[arm[0]+.042*d*a,arm[1]-.073*d,arm[2]+.102*d]
    b.pipe(arm,at(.9),.035,body,'paint',.063,10)
    b.pipe(at(.9),at(1),.065,nickel,'metal',.063,10)
    b.pipe(at(1),at(1.04),.053,ivory,'archSign',.048,10)
  }
  const at=b.worldPoint(x,y-.024,.211)
  b.canopyLights??=[]
  b.canopyLights.push([at.x,at.z,at.y,y-.024-s.y,Math.atan2(b.m.elements[8],b.m.elements[0]),.239,2])
  return true
}

// A capped fitting seen in profile. The photo resolves the light body
// and dark hood, but does not establish what it does. No light source.
export function cappedFitting(b,p,x,y,cuts){
  if(cuts.some(q=>q.l<x+.15&&q.r>x-.15&&q.a<y+.19&&q.c>y-.14))return
  recess(b,p.receiver,x,y,.154,.206,.11,.53)
  const tone=0xd9dbd4
  block(b,x,y+.055,.049,.092,.109,.118,nickel)
  block(b,x,y+.121,.081,.216,.025,.201,ink)
  block(b,x,y+.141,.081,.191,.019,.174,0x71716c)
  b.pipe([x,y+.109,.117],[x,y-.049,.117],.063,tone,'paint',.06,8)
  b.pipe([x,y-.049,.117],[x,y-.094,.117],.06,ink,'paint',.036,8)
}

function plate(b,p,x,y,width,number,post){
  const type=(p.salt>>1)%6
  const dark=type===0||type===3||type===5
  const trim=type===4?nickel:p.old&&type===2?brass:dark?p.old?0x304640:ink:ivory
  const letters=dark?ivory:ink
  const w=Math.min(width,.126+.079*number.length)
  const h=clamp(w*.544,.123,p.old?.161:.152)
  const z=post?post.face+.026:.097
  if(post){
    // A short fixing block and a closed back where the enamel plate
    // overhangs the timber. No contact shadow on the wall behind it.
    block(b,x,y,z-.03,.074,h*.72,.031,ink)
    block(b,x,y,z-.009,w,h,.018,trim)
  }else{
    recess(b,p.receiver,x,y,w+.013,h+.011,.079,.496)
    bead(b,x-w*.5,x+w*.5,y-h*.5,y+h*.5,-.012,z,trim)
  }
  if(type===0||type===2){
    const d=w*.5-.008
    bead(b,x-d,x+d,y-h*.5+.008,y+h*.5-.008,z,z+.005,dark?ink:ivory)
  }
  for(const s of [-1,1]){
    const u=x+s*(w*.5-.016)
    b.face('paint',dark?nickel:ink,[u-.004,y-.004,z+.009],[u+.004,y-.004,z+.009],
      [u+.004,y+.004,z+.009],[u-.004,y+.004,z+.009])
  }
  // A domestic address is printed or painted. Storefront signs alone
  // receive electric illumination from the retail lettering material.
  b.label(number,x,y,z+.009,w-.041,h*.98,letters,0,'vinyl')
}

function button(b,p,x,y){
  const modern=p.modern||p.salt%4===1
  const back=modern?ink:p.old?brass:p.trim
  bead(b,x-.026,x+.026,y-.063,y+.062,.014,.119,back)
  if(modern){
    bead(b,x-.018,x+.018,y+.002,y+.052,.119,.123,0x111617)
    bead(b,x-.015,x+.015,y-.037,y-.007,.119,.127,0xb1b6b0)
  }else{
    b.pipe([x,y,.117],[x,y,.133],.015,ivory,'paint',.012,6)
  }
}

// Wall brackets occupy the same strip as lamps and house numbers. Record
// only the wall return of an actual support, leaving outer posts alone.
export function wallBracket(s,x,half,low,high=Infinity){
  s.brackets??=[]
  s.brackets.push({l:x-half,r:x+half,low,high})
}

// Register the actual front face of a solid, square post at eye level.
// Turned shafts, open screens and knee braces are not fixing surfaces.
export function porchPost(s,x,face,width){
  s.posts??=[]
  s.posts.push({x,face,width})
}

// Stay on the intended pier where possible. A horizontal shift clears a
// post and a lower fixing point can tuck the fitting beneath a knee brace.
// The other pier is a fallback when the first is entirely occupied.
function fitFixture(brackets,x,reach,want,other,shape){
  let best
  for(const q of [want,other]){
    const f=shape(q)
    if(!f)continue
    const {d,h,minY,halfHeight,w}=f
    const k=w*.5,side=q.side
    const start=reach+k,stop=Math.min(1.219,reach+q.width-k)
    if(stop<start)continue
    const aim=x+side*clamp(reach+d,start,stop)
    if(!brackets)return {x:aim,y:h,width:w,slot:q}
    const tryAt=u=>{
      const radius=(u-x)*side
      if(radius<start-1e-7||radius>stop+1e-7)return
      let y=h
      for(const b of brackets){
        if(b.r<=u-k-.028||b.l>=u+k+.028||b.high<=y-halfHeight-.047)continue
        y=Math.min(y,b.low-halfHeight-.05)
      }
      if(y<minY)return
      const score=Math.abs(u-aim)+(h-y)*.77+(q===want?0:.164)
      if(!best||score<best.score)best={x:u,y,width:w,slot:q,score}
    }
    tryAt(aim)
    if(best?.score===0)break
    for(const b of brackets){
      tryAt(b.l-k-.033)
      tryAt(b.r+k+.033)
    }
  }
  return best
}

function numberPlate(b,p,s,front,posts,board,number){
  // Allow a small range of approach angles on either side of the
  // normal. A deep porch hides more of the lettering than a shallow one.
  const post=posts?.find(a=>Math.abs(a.x-board.x)<a.width*.5+board.width*.33+(a.face-.106)*.178)
  if(post){
    // Leave the walking line and the neighbouring unit clear, even for
    // a narrow terrace, an off-centre entrance or a double-width bay.
    const half=Math.min(Math.abs(post.x-s.x)-.549,front.front.w*.5-Math.abs(post.x)-.034)
    const width=Math.min(board.width,half*2,post.width*3,.354)
    if(width>.169&&width/number.length>.054){
      plate(b,p,post.x,clamp(board.y,s.y+1.25,s.y+1.564),width,number,post)
      return
    }
  }
  plate(b,p,board.x,board.y,board.width,number)
}

// Keep a safe margin at corners and window architraves. A narrow terrace
// often only has a bell, leaving the address on the front letter box.
export function entryFurniture(b,p,front,s,hole,cuts=[],cover=s){
  if(b.level)return
  const {brackets,posts}=cover
  const {x,y,room}=s
  const reach=hole?.high?.84:hole?p.old?.661:.626:p.old?.831:.692
  const spaces=[1,-1].map(side=>{
    let stop=front.front.w*.5-x*side-.128
    for(const q of cuts){
      if(q===hole||q.a>=y+2.32||q.c<y+1.259)continue
      const near=side>0?q.l-x:x-q.r
      if(near>0)stop=Math.min(stop,near-(q.projected?.487:p.old?.197:.116))
    }
    return {side,width:stop-reach}
  })
  const favoured=(p.salt&16)?1:-1
  const [larger,smaller]=spaces.sort((a,c)=>
    Math.min(.584,c.width)-Math.min(.584,a.width)||favoured*c.side)
  const only=smaller.width<.258
  const wall=!s.canopy||s.covered||p.salt%5!==0
  const light=only||p.salt%3?larger:smaller
  // The falling side of a gable can be lower than the lintel by the
  // time it reaches the sconce. Keep the fixture and its bracket below
  // the fascia, and omit it on low returns and narrow recesses.
  const style=sconceStyle(p)
  const observed=s.observed?.spots&&twinSpot(b,p,s,cuts)
  const lamp=!observed&&wall&&light.width>.223&&room>2.187&&fitFixture(brackets,x,reach,light,light===larger?smaller:larger,q=>{
    if(q.width<=.223)return
    const h=y+Math.min(room-.437,1.784+.086*((p.salt>>4)%5))
    return {h,w:lightWidth[style],d:Math.min(q.width*.5,.146+.027*(p.salt%4)),minY:y+1.538,halfHeight:lightHeight[style]}
  })
  if(lamp)sconce(b,p,lamp.x,lamp.y,y,style)
  const number=front.number
  if(number&&number.length<=6&&larger.width>.18){
    const slot=only||p.salt%4||smaller.width<.212?larger:smaller
    const fit=limit=>fitFixture(brackets,x,reach,slot,slot===larger?smaller:larger,q=>{
      const n=number.length
      const w=Math.min(q.width-.014,limit,.126+.079*n)
      if(w<=.169||w/n<=.054)return
      const same=lamp&&lamp.slot===q
      const h=y+Math.min(room-.531,lamp&&q===light?1.373+.021*(p.salt%6):1.503+.048*(p.salt%5))
      return {h:same?Math.min(h,lamp.y-.289):h,w,d:Math.min(q.width*.5,Math.max(.16,.074+.0395*n)),minY:y+1.176,halfHeight:.081}
    })
    const board=fit(.493)||fit(Math.max(.174,.048+.057*number.length))
    if(board)numberPlate(b,p,s,front,posts,board,String(number))
  }
  if(hole)button(b,p,hole.r+.032,y+1.237+.027*((p.salt>>1)%4))
}
