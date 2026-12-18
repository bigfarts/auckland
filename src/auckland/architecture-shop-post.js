// Former New Lynn Post Office, 43 Totara Avenue. The four survey edges
// still define the walls. The small flat-roofed east annexe, brick flue,
// uneven window sills and projecting red iron gable are distinct in the
// street photographs and in the LINZ surface profile.
import {cutWall} from './architecture-panelling.js'
import {veneerUV} from './architecture-veneer.js'
import {archOpening,brickHead,curvedRail} from './architecture-shop-arches.js'
import {bistroPair,hangingBasket,shopPot} from './architecture-shop-seats.js'
import {totaraEntrance} from './architecture-shop-plan.js'
import {elevation} from './architecture-elevation.js'
import {flatEntryGlass} from './architecture-portal.js'
import {pull} from './architecture-shop-tools.js'

const oxide=0x9d2d23,red=0xb83729,crimson=0x85261e,wine=0x64322a
const white=0xf0ece4,zinc=0xa89886,ash=0x322f2e,charcoal=0x28282a
const ridge=1.446,left=-2.701,right=5.593,peak=5.394,edge=3.218
const front=.442,back=-5.942,split=-2.277,wing=3.687
const height=x=>peak-Math.abs(x-ridge)*(peak-edge)/(ridge-left)

function wallCap(b,p,l,r,base,a,c){
  const phase=veneerUV(p,0,0,0,0)[1]
  b.face('homeBrick',p.body,[l,base,0],[r,base,0],[r,c,0],[l,a,0],
    [l,base+phase,r,base+phase,r,c+phase,l,a+phase],[.98,.98,.68,.68])
}

function gable(b,p,e,mirror,cuts){
  const w=e.w*.5,corner=split*mirror
  const x=ridge*mirror
  const l=Math.min(corner,w*mirror),r=Math.max(corner,w*mirror)
  const a=Math.min(corner,-w*mirror),c=Math.max(corner,-w*mirror)
  const spring=3.081
  cutWall(b,e,p,l,r,-.376,spring,true,false,cuts)
  wallCap(b,p,l,x,spring,height(l*mirror)-.014,peak-.014)
  wallCap(b,p,x,r,spring,peak-.014,height(r*mirror)-.014)
  cutWall(b,e,p,a,c,-.376,wing,true,false,cuts)
  const x0=.5*(a+c)
  b.box(x0,wing+.022,-.073,c-a+.023,.084,.243,0x917561,'plaster')
  if(b.level>1)return
  for(const t of [a+.288,c-.277]){
    b.box(t,wing+.129,-.081,.573,.189,.169,p.body,'homeBrick')
    b.box(t,wing+.223,-.067,.619,.089,.258,0x8a6e57,'plaster')
  }
  for(const q of cuts)brickHead(b,p,q)
}

function sash(b,q,barred,blind=false){
  const {l,r,a,spring,rise,depth}=q
  const x=(l+r)*.5,y=(a+spring)*.5,w=r-l
  const c=spring+rise+.014,z=-depth
  elevation(b,l,a,r,c,z-.013,18,5,0x3d3431,1,1)
  curvedRail(b,q,-.005,.071,z+.083,.062,oxide)
  for(const u of [l+.036,r-.036])b.box(u,y,z+.041,.074,spring-a+.037,.086,oxide)
  b.box(x,y,z+.054,w,.057,.081,oxide)
  b.box(x,a+.056,z+.041,w,.126,.111,red)
  b.box(x,a-.023,-.061,w+.031,.103,.323,oxide,'paint',.68)
  b.box(x,a-.121,.044,w+.201,.098,.114,crimson,'paint',.719)
  if(b.level)return
  const centre=barred?x-.021:x
  b.box(centre,y,z+.064,.033,spring-a+.027,.052,oxide)
  b.box(x,(y+spring)*.5,z+.072,w,.031,.041,red)
  if(blind){
    for(let i=0;i<8;i++)
      b.box(x,a+.192+i*.058,z+.013,w-.114,.022,.014,0xc5bbb0)
  }
  if(barred){
    for(let i=1;i<=7;i++){
      const u=l+i*w/8
      b.pipe([u,a-.013,-.039],[u,spring+.038,-.039],.012,crimson,'paint',.012,6,false)
    }
    b.box(x,y-.016,-.027,w,.033,.031,crimson)
  }
}

function entrance(b,q){
  const {l,r,a,spring,rise}=q
  const w=r-l,x=(l+r)*.5,z=-.718
  const h=spring+rise+.026
  flatEntryGlass(b,l,r,0,1,a,h,z,2,8,0x252425)
  curvedRail(b,q,-.007,.097,-.147,.121,crimson)
  for(const edge of [l,r]){
    b.box(edge,(a+h)*.5,-.469,.041,h-a,.515,0x463634,'plaster',.527)
    b.box(edge,(a+spring)*.5,-.161,.045,spring-a,.086,wine)
  }
  b.box(x,h-.01,-.485,w,.038,.508,charcoal)
  b.box(x,a-.042,-.417,w,.097,.611,0x61584b,'plaster')
  b.face('plaster',0x847b6d,[l,a-.077,.581],[r,a-.077,.581],
    [r,a+.009,-.143],[l,a+.009,-.143],null,[.967,.967,.487,.487])
  b.box(x,a+.009,-.212,w,.016,.056,zinc,'metal')
  b.box(x,spring-.026,-.213,w,.073,.09,wine)
  if(b.level)return
  b.box(x,a+.025,-.452,w-.129,.035,.379,charcoal,'plaster')
  b.box(l+.143,(a+spring)*.5,z+.047,.088,spring-a,.102,ash)
  b.box(r-.114,(a+spring)*.5,z+.047,.088,spring-a,.102,ash)
  pull(b,r-.23,a+.979,z+.034)
  b.box(l+.083,1.215,-.145,.025,1.087,.071,0x838076,'metal')
  // Blackboard beside the doorway and the small metal address plaque.
  b.box(r+.313,1.691,.027,.448,.624,.082,0x41372f)
  b.box(r+.313,1.691,.074,.412,.589,.017,0x272b28)
  b.label('CAFE',r+.311,1.79,.088,.346,.099,white,charcoal,'vinyl')
  for(let i=0;i<4;i++)b.box(r+.311,1.685-i*.047,.086,.217+.077*(i%2),.009,.006,0x958c7b)
  b.box(l-.417,1.789,.017,.157,.25,.056,0x766651,'metal')
  b.label('43',l-.417,1.805,.052,.121,.093,white,charcoal,'vinyl')
}

function sign(b,name,x,y,z,w,h){
  b.box(x,y,z,w,h,.068,0x6c6258,'metal')
  b.box(x,y,z+.032,w-.041,h-.039,.022,white)
  b.label(name,x,y,z+.047,w*.948,h*.899,ash,null,'shopfront')
}

function frontWall(b,p,e,name,door){
  const a=door.grade-p.low+.151
  const entranceArch=archOpening(door.t,door.width,a,2.418,.216,.249,true)
  const windows=[
    archOpening(-3.266,1.01,1.392,2.954,.054,.202),
    archOpening(.067,.966,1.386,2.924,.066,.197,true),
    archOpening(4.219,.69,1.929,2.88,.048,.184,true)
  ]
  gable(b,p,e,1,b.level>1?[]:[...windows,entranceArch])
  if(b.level>1)return
  for(let i=0;i<3;i++)sash(b,windows[i],i===0,i===1)
  entrance(b,entranceArch)
  sign(b,name,ridge,3.921,.051,2.405,.401)
  b.box(-4.377,2.189,.024,.565,.37,.042,white)
  b.label('43',-4.377,2.251,.051,.253,.193,ash,white,'vinyl')
  b.label('Totara Ave',-4.377,2.117,.051,.492,.078,ash,white,'vinyl')
  hangingBasket(b,1.366,2.919,.151,13)
  hangingBasket(b,3.506,2.941,.149,37)
  if(!b.level){
    // Alarm cover and weather hood under the barge tie.
    b.box(ridge,4.34,.064,.184,.216,.137,0x81837c)
    b.box(ridge,4.358,.142,.15,.128,.043,0xbcbfbb)
    b.box(ridge,4.463,.089,.211,.026,.229,0xbdb8b0,'metal')
    b.box(ridge,4.788,.018,.019,.735,.035,0x766b55)
  }
  bistroPair(b,-1.519,1.043,.033)
  bistroPair(b,.681,.979,-.105,.595)
  bistroPair(b,4.38,1.153,.288,.589)
  shopPot(b,1.342,.291,.201,5812)
  shopPot(b,3.528,.414,.216,714)
}

function vent(b,x,y){
  b.box(x,y,.009,.273,.069,.032,0x675743)
  for(let i=0;i<7;i++)b.box(x-.102+i*.034,y,.029,.011,.052,.009,0x91745c)
}

function annexe(b,e,p){
  const w=e.w*.5
  cutWall(b,e,p,-w,w,-.382,wing,false,false,[])
  b.box(0,wing+.021,-.074,e.w,.087,.234,0x947761,'plaster')
  const x=w-1.509
  b.hit(x,.148,.761,.384)
  // Integral brick chimney with a broad skirt and two corbel courses.
  for(const [y,h,width,d] of [
    [.753,2.103,.843,.442],[3.454,3.385,.569,.392],
    [5.124,.121,.645,.449],[5.255,.112,.733,.497],[5.381,.189,.632,.454]
  ])b.box(x,y,d*.5,width,h,d,p.body,'homeBrick',.758)
  if(b.level>1)return
  for(const sign of [-1,1])
    b.beam(x+.371*sign,1.743,x+.266*sign,2.227,.209,.111,.437,p.body,'homeBrick')
  b.box(x,5.478,.214,.417,.063,.267,0x685648,'plaster')
  vent(b,-.931,.281)
}

function roof(b){
  const w=right-left
  b.box((split-5.236)*.5,3.39,-2.772,split+5.22,.149,5.579,0x765447)
  for(const [l,r] of [[left,ridge],[ridge,right]]){
    const a=height(l),d=height(r)
    const u=(front-back)/.615,v=Math.hypot(r-l,d-a)/.615
    b.face('archIron',red,[l,a,front],[r,d,front],[r,d,back],[l,a,back],
      [0,0,0,v,u,v,u,0])
    b.face('paint',0xd1b494,[l,a-.061,back],[r,d-.061,back],[r,d-.061,front],[l,a-.061,front])
    for(const z of [front,back]){
      b.beam(l,a-.047,r,d-.047,z,.178,.071,oxide)
      if(!b.level)b.beam(l,a+.019,r,d+.019,z,.064,.109,red)
    }
  }
  b.pipe([ridge,peak,back],[ridge,peak,front],.077,red,'paint',.077,b.level?5:9)
  b.box(right,edge-.063,(front+back)*.5,.091,.183,front-back,crimson)
  b.box(left,edge-.063,(front+back)*.5,.091,.183,front-back,crimson)
  if(b.level>1)return
  // Barge finial, tie and two-point brace project beyond the gable plaque.
  b.box(ridge,peak-.213,front+.029,.086,1.435,.091,oxide)
  b.box(ridge,peak-.832,front-.047,w*.388,.073,.083,oxide)
  b.pipe([ridge,peak+.484,front+.029],[ridge,peak+.887,front+.029],.059,oxide,'paint',.009,4)
  b.box(ridge,peak-.921,front+.026,.11,.105,.132,crimson)
  // Spouting returns to the rear corner. It is independent of the chimney.
  b.pipe([right+.117,edge-.074,back],[right+.117,edge-.074,front],.079,0xb1afa2,'metal',.079,8)
  b.box(right+.139,edge-.002,(front+back)*.5,.137,.034,front-back+.022,0xc7c5b7,'metal')
  const x=right+.117
  b.pipe([x,edge-.09,-5.362],[x,edge-.211,-5.362],.051,white,'paint',.051,8)
  b.pipe([x,edge-.211,-5.362],[5.301,edge-.437,-5.362],.051,white,'paint',.051,8)
  b.pipe([5.301,edge-.435,-5.362],[5.301,-.121,-5.362],.051,white,'paint',.051,8)
}

export function postOffice(b,m,lines,low,data){
  const f=totaraEntrance(b,m,lines,low,data)
  const p={body:0xca8956,salt:11,seed:3686992,material:'archBrick',low}
  const wall=(i,fn)=>{
    const e=lines[i]
    b.at(e.cx,low,e.cz,e.yaw,()=>fn(e))
  }
  wall(0,e=>{
    const q=archOpening(-2.553,1.061,1.229,2.928,.055,.19)
    gable(b,p,e,-1,b.level>1?[]:[q])
    if(b.level<2){
      sash(b,q,false,true)
      vent(b,-1.831,.293)
      b.pipe([-.508,3.523,.094],[-.508,.183,.094],.043,white,'paint',.043,6)
      b.pipe([-3.413,.307,.064],[.951,.307,.064],.018,white,'paint',.018,5)
    }
  })
  wall(1,e=>annexe(b,e,p))
  wall(2,e=>{
    frontWall(b,p,e,data[1],f.units[0].door)
    roof(b)
  })
  wall(3,e=>{
    const w=e.w*.5
    cutWall(b,e,p,-w,w,-.296,3.397,false,false,[])
    if(b.level<2){
      sign(b,data[1],-w+.76,2.124,.031,1.119,1.526)
      vent(b,.782,.253)
    }
  })
  return {wall:f.wall,faces:[f]}
}
