import {Body,Finish as f,Animation as move,paint,sides,dark,iron,stainless,seal,
  steel,grill,ink,windscreen,decal,passenger} from './train-body.js'
import {yellow,lining,ivory,brushed,pilot} from './train-palette.js'
import {kiwirail,huia,engineNo} from './train-labels.js'
import {regionalDimensions} from './train-schedule.js'
import {dieselCab,drivingCab} from './train-huia-cab.js'
import {regionalInterior} from './train-huia-saloon.js'

const undercoat=paint(0xc9cbca,f.steel,.334,.319)
const livery=paint(0xd3d3d1,f.huia,.371,.276)
const partition=paint(0x666970,f.cab,.441)
const black=paint(0x313039,0,.349)
const marigold=paint(0xf8a60d,0,.334)
const grey=paint(0x787773,0,.494,.321)
const crimson=paint(0xaf2932,0,.358)
const indigo=paint(0x283445,0,.358)
const rail=paint(0xf6eee9,0,.38,.085)
const window=paint(0x28414a,0,.136,.289)
const inside=paint(0x454248,f.floor,.825)
const cabin=paint(0xe3dfd6,f.lining,.489)

function dfb(b){
  b.box(0,1.423,0,2.637,.343,15.66,grey)
  b.box(0,1.562,-.016,2.651,.097,15.665,marigold)
  b.box(0,.842,0,2.034,.987,5.179,pilot)
  b.box(0,2.636,-1.997,1.946,2.143,10.628,indigo)
  b.box(0,3.762,-1.974,2.087,.189,10.972,grey)
  b.box(0,2.117,4.678,2.66,1.134,2.781,yellow)
  b.box(0,3.612,4.678,2.677,.486,2.781,yellow)
  b.box(0,3.891,4.678,2.684,.118,2.802,grey)
  dieselCab(b)
  for(const s of sides){
    const x=s*1.342
    b.side(x,3.03,3.417,.268,.706,yellow)
    b.side(x,3.03,4.864,.208,.706,yellow)
    b.side(x,3.03,5.989,.203,.706,yellow)
    for(const [z,w] of [[5.43,.926],[4.158,1.219]]){
      if(b.near)b.window(s,1.344,1.248,3.027,z,w,.688,.078,windscreen)
      else b.side(x,3.027,z,w,.688,window)
    }
    b.side(x+s*.01,2.207,4.938,1.368,.418,decal,engineNo)
    b.end(6.202,s*.431,3.681,.397,.17,decal,engineNo)
    b.face([[s*.981,1.639,-5.884],[s*.981,1.639,1.365],
      [s*.981,3.552,-1.248],[s*.981,3.552,-6.784]],crimson)
    b.side(s*.993,2.682,-2.213,5.837,1.132,decal,kiwirail)
    b.side(s*.988,2.733,2.298,1.841,1.489,grill)
    if(!b.near)continue
    const r=s*1.294
    for(const [p,q] of [[-7.393,3.213],[6.026,7.692]]){
      b.rod([r,2.447,p],[r,2.447,q],.019,rail)
      b.rod([r,1.859,p],[r,1.859,q],.016,rail)
      for(let z=p;z<q;z+=1.019)b.rod([r,1.546,z],[r,2.447,z],.019,rail)
    }
    if(!b.close)continue
    for(let z=-6.903;z<2.316;z+=.674)b.box(s*.989,2.597,z,.016,1.893,.013,grey)
    for(let i=0;i<3;i++){
      b.box(s*1.164,.65+.341*i,3.936,.429,.041,.876,grey)
      b.box(s*1.371,.652+.341*i,3.936,.036,.052,.894,yellow)
    }
    for(const z of [3.348,4.438])b.rod([s*1.271,.609,z],[s*1.271,2.81,z],.023,rail)
  }
  if(b.near){
    for(const z of [-5.336,-3.931,-2.526]){
      b.rod([0,3.822,z],[0,3.964,z],.561,grey,12,.534)
      b.rod([0,3.968,z],[0,3.977,z],.452,grill,12)
    }
    b.rod([0,3.81,.845],[0,4.037,.845],.209,iron,10)
    b.rod([0,4.038,.845],[0,4.044,.845],.154,ink,8)
  }
}

function door(b,s,z,r){
  for(const t of sides){
    const u=z+t*.79
    b.box((r-.013)*s,1.933,u,.068,2.386,.121,marigold)
    b.motion=t>0?move.plus:move.minus
    const p=z+t*.36
    b.side(r*s,1.227,p,.69,.843,undercoat)
    b.side(r*s,2.937,p,.69,.361,undercoat)
    for(const w of sides)b.side(r*s,2.2,p+w*.293,.111,1.132,undercoat)
    if(b.near)b.window(s,r,r-.048,2.2,p,.482,1.133,.083)
    else b.side(r*s,2.2,p,.477,1.125,window)
    if(b.close){
      b.box((r+.011)*s,1.933,z+t*.011,.051,2.322,.028,seal)
      b.rod([(r+.041)*s,1.573,p-t*.228],[(r+.041)*s,2.693,p-t*.228],.017,stainless)
    }
    b.motion=move.fixed
  }
  b.box((r-.061)*s,.757,z,.317,.077,1.532,marigold)
  b.box((r-.105)*s,.929,z,.273,.251,1.46,grey)
  if(b.near)b.box((r-.221)*s,1.064,z,.201,.012,1.464,brushed)
}

function panels(b,s,r,p,q,count){
  const x=r*s
  const mid=(p+q)*.5,span=q-p
  b.side(x,1.198,mid,span,.952,livery)
  b.side(x,3.013,mid,span,.498,livery)
  const inner=(r-.08)*s
  if(b.near){
    b.side(inner,1.376,mid,span,.598,cabin)
    b.side(inner,2.984,mid,span,.447,cabin)
    if(b.close)b.box(inner,1.662,mid,.055,.039,span,ivory)
  }
  let start=p
  const spacing=span/count,w=Math.min(1.621,spacing-.298)
  for(let i=0;i<count;i++){
    const z=p+spacing*(i+.5)
    const a=z-.5*w,u=z+.5*w
    b.side(x,2.219,(a+start)*.5,a-start,1.09,livery)
    if(b.near)b.side(inner,2.219,(a+start)*.5,a-start,1.09,cabin)
    if(b.near)b.window(s,r,r-.079,2.219,z,w,1.09,.141)
    else b.side(x,2.219,z,w,1.09,window)
    start=u
  }
  b.side(x,2.219,(q+start)*.5,q-start,1.09,livery)
  if(b.near)b.side(inner,2.219,(q+start)*.5,q-start,1.09,cabin)
}
function bellows(b,z,r,coach){
  const s=Math.sign(z),inner=z-s*.042
  for(const q of sides){
    b.end(z,q*(r+.486)*.5,2.015,r-.486,2.349,black)
    if(b.near)b.end(inner,q*(r+.482)*.5,2.112,r-.482,2.092,lining)
    b.box(q*.591,2.132,z+s*.163,.209,2.193,.423,dark)
    if(b.close)for(let k=0;k<5;k++){
      b.box(q*.603,2.134,z+s*(.038+.057*k),.256,2.265,.031,seal)
    }
  }
  b.end(z,0,3.306,2*r,.339,black)
  b.end(z,0,3.515,1.574,.122,black)
  b.box(0,1.032,z+s*.163,1.132,.071,.43,dark)
  b.box(0,3.128,z+s*.163,1.34,.127,.429,dark)
  if(coach&&s>0){
    // The adjacent locomotive has no passenger gangway. Close that
    // one passage while leaving its visually identical twin open.
    b.motion=move.guard
    b.end(inner,0,2.179,1.013,2.235,partition)
    if(b.close){
      b.end(inner-.019,0,2.287,.727,1.779,lining)
      b.end(inner-.029,0,2.342,.582,.651,window)
    }
    b.motion=move.fixed
  }
}
function coach(b,type){
  const leading=type==='driving',cafe=type==='cafe'
  const r=leading?1.281:1.363
  const end=regionalDimensions[type]*.5-.291
  const d=leading?3.46:5.97
  b.box(0,.861,leading?-.099:0,2.526,.406,end*2-(leading?.198:0),grey)
  b.box(0,.411,0,1.868,.478,end*1.193,pilot)
  b.deck(0,1.068,0,2*r,end*2,inside)
  bellows(b,-end,r,false)
  if(leading)drivingCab(b,end,r)
  else bellows(b,end,r,!cafe)
  for(const s of sides){
    panels(b,s,r,-end,-d-.819,2)
    panels(b,s,r,-d+.819,d-.819,leading?2:4)
    panels(b,s,r,d+.819,end,leading?1:2)
    b.side((r+.014)*s,1.348,-s*(d-(leading?2.14:2.673)),leading?1.911:2.719,.479,decal,huia)
    for(const q of [-d,d])door(b,s,q,r)
    const roof=[[r,3.243],[r-.087,3.379],[r-.263,3.514],[r-.71,3.594],[0,3.626]]
    const ring=z=>roof.map(([x,y])=>[x*s,y,z])
    b.skin(ring(-end),ring(end),steel,false)
    if(leading)b.face([...ring(end),[0,3.243,end]],yellow)
  }
  regionalInterior(b,type,end,d)
  if(b.close){
    const span=leading?end-1.912:end-.078
    for(const s of sides){
      b.box(0,3.081,s*span,.912,.252,.171,dark)
      b.end(s*(span-.097),0,3.074,.774,.101,passenger)
    }
    for(const z of [-2.46,2.46])b.box(0,3.654,z,.992,.087,.784,grill)
  }
}

export function teHuia(level,type){
  const b=new Body(level)
  if(type==='diesel')dfb(b)
  else coach(b,type)
  return b.finish()
}
