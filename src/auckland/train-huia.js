import {Body,Finish as f,Animation as move,paint,sides,dark,iron,stainless,seal,
  steel,grill,ink,clear,roundRect,reverseUV,decal,passenger} from './train-body.js'
import {yellow,lining,ivory,brushed,pilot} from './train-palette.js'
import {kiwirail,huia,dlpSigns} from './train-labels.js'
import {regionalDimensions} from './train-schedule.js'
import {dieselCab,drivingCab} from './train-huia-cab.js'
import {regionalInterior} from './train-huia-saloon.js'

const undercoat=paint(0xc9cbca,f.steel,.334,.319)
const livery=paint(0xd3d3d1,f.huia,.371,.276)
const hatch=paint(0x969899,f.lining,.361,.461)
const rear=paint(0x43434a,f.chassis,.417,.123)
const tread=paint(0xa4a19c,f.diamond,.474,.483)
const black=paint(0x313039,0,.349)
const marigold=paint(0xf8a60d,0,.334)
const grey=paint(0x787773,0,.494,.321)
const crimson=paint(0xc83426,0,.358)
const slate=paint(0x565a61,0,.473,.231)
const cabRoof=paint(0x444648,f.chassis,.531,.271)
const reservoir=paint(0x656260,f.chassis,.481,.342)
const endLight=paint(0x9c3023,f.tail,.187)
const lever=paint(0x962622,f.rail,.371)
const window=paint(0x28414a,0,.136,.289)
const inside=paint(0x454248,f.floor,.825)
const cabin=paint(0xe3dfd6,f.lining,.489)

// DLP 9786. KiwiRail CS4.17, issue 7, figure 2. The 1.68 m hood
// sits between two outside walkways and the full-width double cabs.
function dlp(b){
  b.box(0,1.279,0,2.762,.457,17.116,iron)
  b.box(0,1.468,0,2.81,.164,17.168,yellow)
  b.box(0,.644,-.29,1.946,.743,3.764,pilot)
  b.box(0,.327,-.273,1.771,.128,3.649,iron)
  b.box(0,2.427,0,1.68,1.815,13.912,grey)
  const profile=z=>[[-.84,3.274,z],[-1.108,3.373,z],[-1.129,3.451,z],
    [-.76,3.679,z],[-.686,3.696,z],[.686,3.696,z],[.76,3.679,z],
    [1.129,3.451,z],[1.108,3.373,z],[.84,3.274,z]]
  b.skin(profile(-6.94),profile(6.94),cabRoof,false)
  dieselCab(b)
  for(const s of sides){
    // Full-height engine covers. Cooling grilles and removable access
    // panels interrupt the painted side. Lettering reads from outside.
    b.box(s*.856,2.449,-.876,.052,1.82,9.031,crimson)
    b.side(s*.886,2.45,-.876+s*2.73,3.574,1.815,slate)
    const end=-.876-s*4.51
    b.face([[s*.89,1.55,end],[s*.89,3.349,end],
      [s*.89,1.55,end+s*1.439]],marigold)
    b.side(s*.896,2.513,-.876,8.831,1.682,decal,kiwirail)
    b.box(s*.893,2.48,4.817,.086,1.937,2.15,iron)
    b.side(s*.944,2.472,4.813,2.073,1.89,grill)
    b.side(s*.856,2.426,-5.941,1.072,1.332,grill)
    if(!b.near)continue
    b.box(s*1.13,1.554,0,.526,.024,13.643,iron)
    b.box(s*1.378,1.542,-.076,.049,.043,13.73,steel)
    b.box(s*1.397,1.335,-.076,.015,.167,13.771,yellow)
    for(const [a,c] of [[-6.67,-6.322],[-5.711,5.694],[6.311,6.697]]){
      const n=Math.ceil((c-a)/1.408),x=s*1.363
      const path=[[x,1.427,a],[x,2.502,a],[x,2.586,a+.075],[x,2.586,c-.075],
        [x,2.502,c],[x,1.427,c]]
      b.wire(path,.022,steel,6)
      b.rod([x,2.024,a],[x,2.024,c],.014,steel,6)
      for(let i=1;i<n;i++){
        const z=a+(c-a)*i/n
        b.rod([x,1.453,z],[x,2.572,z],.021,stainless)
        b.box(x,1.498,z,.067,.162,.074,iron)
      }
    }
    for(const t of sides){
      const z=t*6.006
      b.box(.901*s,2.524,z,.104,1.942,.673,marigold)
      b.side(s*.964,2.024,z,.432,.403,grill)
      b.side(s*.972,3.109,z,.263,.163,decal,dlpSigns.warning)
      // Recessed climbing steps and the silver hand holds either side
      // of each entrance to the walkway.
      for(let i=0;i<4;i++){
        b.box(s*1.209,.474+i*.283,z,.338,.044,.474,grey)
        b.box(s*1.382,.479+i*.283,z,.028,.029,.476,yellow)
      }
      for(const m of sides){
        const u=z+m*.264
        b.box(s*1.117,.913,u,.139,1.06,.058,iron)
        b.wire([[s*1.154,1.193,u],[s*1.367,1.226,u],[s*1.37,2.544,u],
          [s*1.332,2.632,u],[s*1.188,2.65,u]],.019,steel)
      }
    }
    b.box(s*.994,.724,-.319,.071,.583,3.661,iron)
    b.rod([s*.731,.664,1.929],[s*1.053,.664,1.929],.278,reservoir,10)
    for(let i=0;i<4;i++){
      const z=-.254-.424*i
      b.box(s*1.039,.703,z,.082,.459,.356,reservoir)
      b.box(s*1.088,.787,z,.041,.119,.179,iron)
    }
    if(!b.close)continue
    for(let i=0;i<=15;i++){
      const z=-5.369+i*.596
      b.box(s*.903,2.457,z,.012,1.774,.014,iron)
      for(const h of [1.847,2.302,2.891])b.box(s*.914,h,z,.017,.107,.036,steel)
      if(i%2)continue
      for(const h of [1.809,3.119]){
        const u=z+.296
        b.side(s*.907,h,u,.409,.262,grill)
        for(let j=-2;j<=2;j++)b.box(s*.918,h+j*.047,u,.031,.013,.397,cabRoof)
      }
    }
    for(let i=0;i<14;i++)b.box(s*.96,1.647+i*.13,4.817,.056,.023,2.063,reservoir)
    for(let i=0;i<=6;i++)b.box(s*.988,2.48,3.82+i*.331,.023,1.827,.023,iron)
    for(const z of [-4.998,-3.911,-1.492,1.469,4.97]){
      b.rod([s*1.369,1.421,z],[s*1.398,1.421,z],.036,steel,7)
      b.side(s*1.401,1.429,z+.406,.476,.067,ivory)
    }
    for(const z of [-5.011,1.381,5.302]){
      b.side(s*1.402,1.301,z,.303,.137,decal,dlpSigns.warning)
    }
  }
  if(!b.near)return
  for(const z of [3.99,5.236]){
    b.rod([0,3.672,z],[0,3.746,z],.608,cabRoof,14)
    b.rod([0,3.744,z],[0,3.753,z],.531,grill,14)
    if(b.close)for(let i=-3;i<=3;i++){
      const x=i*.121,r=Math.sqrt(.527**2-x*x)
      b.rod([x,3.758,z-r],[x,3.758,z+r],.011,iron,5)
    }
  }
  for(const z of [-5.523,-3.614,-2.071,.741,3.174]){
    b.box(0,3.714,z,1.564,.033,.043,iron)
  }
  b.box(0,3.725,-1.32,.536,.049,.732,iron)
  b.deck(0,3.751,-1.32,.442,.643,ink)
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
function bellows(b,z,r){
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
}
// The SRC's former gangway is now a raised emergency exit. The outer
// end carries anti-climb bars and red tail lamps when trailing.
function cafeEnd(b,z,r){
  const door=z-.079,w=.467
  for(const s of sides){
    b.end(z,s*(w+r)*.5,1.99,r-w,2.548,rear)
    b.box(s*1.194,2.037,z+.044,.238,.219,.091,rear)
    b.rod([s*1.194,2.037,z+.089],[s*1.194,2.037,z+.111],.087,iron,9)
    b.rod([s*1.194,2.037,z+.112],[s*1.194,2.037,z+.117],.061,endLight,10)
    if(b.near){
      b.end(door-.044,s*(w+r)*.5,2.119,r-w,2.081,cabin)
      b.box(s*.492,2.185,z-.063,.053,1.962,.179,stainless)
      b.rod([s*.589,1.388,z+.037],[s*.589,2.908,z+.037],.023,steel)
    }
  }
  b.end(z,0,1.019,.978,.603,rear)
  b.end(z,0,3.115,.977,.298,rear)
  b.end(door,0,1.762,2*w,.925,hatch)
  b.end(door,0,2.851,2*w,.302,hatch)
  for(const s of sides)b.end(door,s*.321,2.463,.292,.483,hatch)
  if(b.near){
    const corners=roundRect(0,2.462,.35,.477,.082,3)
    const boundary=corners.map(([x,y])=>[Math.sign(x)*.175,2.462+Math.sign(y-2.462)*.2385,door])
    const rim=corners.map(([x,y])=>[x,y,door-.015])
    const pane=corners.map(([x,y])=>[x*.926,2.462+(y-2.462)*.946,door+.011])
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length
      const edge=boundary[i][0]!==boundary[j][0]||boundary[i][1]!==boundary[j][1]
      b.face(edge?[rim[i],rim[j],boundary[j],boundary[i]]:[rim[i],rim[j],boundary[j]],hatch)
    }
    b.skin(rim,pane,seal)
    b.face(pane,clear)
  }else b.end(door,0,2.462,.35,.477,window)
  b.box(0,.817,z+.058,1.912,.177,.186,dark)
  b.box(0,.713,z+.16,.253,.205,.33,iron)
  b.end(z+.009,-.84,2.86,.463,.101,decal,dlpSigns.src)
  if(!b.near)return
  for(let i=0;i<5;i++)b.box(0,.961+i*.062,z+.082,1.369,.034,.155,iron)
  b.box(0,1.162,z-.227,.964,.185,.525,tread)
  b.box(0,1.302,z-.144,.923,.18,.291,tread)
  b.end(door-.019,0,2.809,.568,.077,decal,reverseUV(dlpSigns.escape))
  b.end(door-.049,-.789,2.211,.327,.392,decal,reverseUV(dlpSigns.noSmoke))
  b.end(door-.049,-.789,2.833,.353,.495,decal,reverseUV(dlpSigns.fire))
  b.end(door+.014,0,1.926,.146,.178,decal,dlpSigns.noSmoke)
  if(!b.close)return
  for(const s of sides){
    b.box(s*.512,2.16,door-.092,.107,2.224,.097,brushed)
    b.rod([s*.371,1.533,door-.048],[s*.371,2.601,door-.048],.015,lever)
    for(const y of [1.588,2.058,2.532]){
      b.box(s*.365,y,door-.029,.092,.064,.058,brushed)
      b.rod([s*.366,y-.029,door-.047],[s*.366,y+.028,door-.047],.019,iron)
    }
    for(const y of [2.984,1.298])b.box(s*1.036,y,z+.007,.132,.098,.014,ivory)
  }
  b.end(door-.013,0,2.057,.446,.278,decal,reverseUV(dlpSigns.exitSheet))
}
function coach(b,type){
  const srv=type==='driving',cafe=type==='cafe'
  const r=srv?1.281:1.363
  const end=regionalDimensions[type]*.5-.291
  const d=srv?3.46:5.97
  b.box(0,.861,srv?-.099:0,2.526,.406,end*2-(srv?.198:0),grey)
  b.box(0,.411,0,1.868,.478,end*1.193,pilot)
  b.deck(0,1.068,0,2*r,end*2,inside)
  bellows(b,-end,r)
  if(srv)drivingCab(b,end,r)
  else if(cafe)cafeEnd(b,end,r)
  else bellows(b,end,r)
  for(const s of sides){
    panels(b,s,r,-end,-d-.819,2)
    panels(b,s,r,-d+.819,d-.819,srv?2:4)
    panels(b,s,r,d+.819,end,srv?1:2)
    b.side((r+.014)*s,1.348,-s*(d-(srv?2.14:2.673)),srv?1.911:2.719,.479,decal,huia)
    for(const q of [-d,d])door(b,s,q,r)
    if(srv)b.side(s*(r+.022),2.961,d+1.14,.517,.231,decal,dlpSigns.cycles)
    const roof=[[r,3.243],[r-.087,3.379],[r-.263,3.514],[r-.71,3.594],[0,3.626]]
    const ring=z=>roof.map(([x,y])=>[x*s,y,z])
    b.skin(ring(-end),ring(end),steel,false)
    if(srv||cafe)b.face([...ring(end),[0,3.243,end]],srv?yellow:black)
  }
  regionalInterior(b,type,end,d)
  if(b.close){
    const span=srv?end-1.912:end-.078
    for(const s of sides){
      if(cafe&&s>0)continue
      b.box(0,3.081,s*span,.912,.252,.171,dark)
      b.end(s*(span-.097),0,3.074,.774,.101,passenger)
    }
    for(const z of [-2.46,2.46])b.box(0,3.654,z,.992,.087,.784,grill)
  }
}

export function teHuia(level,type){
  const b=new Body(level)
  if(type==='diesel')dlp(b)
  else coach(b,type)
  return b.finish()
}
