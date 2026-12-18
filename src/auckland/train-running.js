import {Body,Finish as f,Animation as move,paint,sides,steel,seal,dark,ink,
  iron,stainless,lightAlloy,grill} from './train-body.js'
import {wheels,pilot,moulding} from './train-palette.js'
import {amEnd,trailerEnd} from './train-layout.js'

const bronze=paint(0x867461,f.chassis,.517,.311)
const reservoir=paint(0x656260,f.chassis,.481,.342)
const tread=paint(0x8e908d,0,.28,.82)
const flange=paint(0x594c43,f.chassis,.464,.435)
const rust=paint(0x694d3d,f.chassis,.682,.163)
const red=paint(0xae4429,f.chassis,.491,.271)
const cables=paint(0x242224,f.chassis,.664)
const porcelain=paint(0x605d55,0,.33,.179)
const duct=paint(0x989d9c,f.steel,.491,.351)
const collector=paint(0x464440,0,.39,.41)
const belt=paint(0x3d4242,0,.539,.117)

// Wheelsets stay on the rails independently of the carriage shell.
// Spinning work is restricted to visible bolts and the steel wheel web.
function wheelset(b,z){
  const n=b.close?18:9
  b.rod([-.917,.43,z],[.917,.43,z],.102,iron,b.close?8:5)
  for(const s of sides){
    const axle=x=>[s*x,.43,z]
    b.rod(axle(.517),axle(.647),.43,wheels,n)
    if(!b.close)continue
    b.rod(axle(.532),axle(.641),.431,tread,n,.431,false)
    b.rod(axle(.504),axle(.539),.459,flange,n,.419)
    b.rod(axle(.648),axle(.667),.371,iron,n,.305)
    b.motion=z?move.wheel:move.fixed
    b.rod(axle(.668),axle(.676),.246,flange,12,.231)
    for(let k=0;k<6;k++){
      const y=.43+.202*Math.cos(k*Math.PI/3)
      const v=z+.202*Math.sin(k*Math.PI/3)
      b.rod([s*.671,y,v],[s*.687,y,v],.021,bronze,5)
    }
    b.motion=move.fixed
  }
}
export function bogie(level,diesel=false){
  const b=new Body(level)
  if(level===2){
    b.box(0,.398,0,1.723,.604,3.041,dark)
    return b.finish()
  }
  b.box(0,.644,0,1.79,.293,1.893,pilot)
  if(diesel)wheelset(b,0)
  for(const s of sides){
    wheelset(b,s*1.112)
    b.box(s*.772,.532,0,.216,.162,2.761,iron)
    b.box(s*.822,.63,0,.187,.061,2.916,flange)
    b.rod([s*.747,.482,0],[s*.747,.795,0],.304,seal,b.close?10:6,.278)
    if(b.close){
      for(const y of [.516,.593,.668,.736])
        b.rod([s*.747,y,0],[s*.747,y+.038,0],.313,pilot,10,.308)
      b.box(s*.918,.307,0,.136,.067,.946,rust)
      b.rod([s*.952,.345,-.42],[s*.952,.612,.495],.052,pilot,6)
    }
    for(const t of sides){
      const z=t*1.112
      b.box(s*.842,.414,z,.246,.269,.334,pilot)
      b.rod([s*.921,.423,z],[s*1.002,.423,z],.121,reservoir,b.close?10:6,.107)
      if(!b.close)continue
      b.rod([s*1.002,.423,z],[s*1.018,.423,z],.079,bronze,8)
      b.rod([s*.836,.262,z*.639],[s*.836,.614,z*.639],.084,iron)
      b.rod([s*.873,.314,z*.697],[s*.871,.578,z*.423],.041,rust)
      b.box(s*.694,.336,z+t*.389,.114,.302,.122,flange)
      b.wire([[s*.913,.348,z*.614],[s*.992,.255,z*.777],
        [s*1.021,.247,z*.917],[s*1.012,.323,z*.996]],.017,cables)
    }
  }
  return b.finish()
}
export function underframe(b,trailer){
  const end=trailer?trailerEnd:amEnd
  const length=trailer?2*end:end+10.17
  b.box(0,.663,.5*length-end,2.465,.215,length,dark)
  b.box(0,.411,0,1.614,.471,10.545,pilot)
  if(!b.near)return
  for(const s of sides){
    b.box(s*.858,.41,-3.576,.387,.464,2.746,iron)
    b.box(s*.963,.377,1.578,.248,.411,2.09,reservoir)
    b.rod([s*.845,.354,2.932],[s*.845,.354,4.861],.213,iron,8)
    if(!b.close)continue
    b.box(s*1.088,.377,-3.656,.083,.363,2.231,flange)
    b.box(s*1.128,.377,-3.606,.031,.299,1.668,grill)
    for(const z of [.724,1.398,2.136]){
      b.box(s*1.112,.374,z,.058,.324,.647,wheels)
      b.box(s*1.145,.374,z,.013,.286,.582,bronze)
      b.side(s*1.155,.441,z,.127,.039,lightAlloy)
    }
    b.box(s*.92,.356,-.681,.315,.306,1.424,trailer?iron:reservoir)
    for(const z of [-1.206,-.535,.306]){
      b.rod([s*.884,.199,z],[s*.884,.59,z],.08,iron,8)
      b.rod([s*.884,.196,z],[s*.884,.239,z],.094,flange,8)
    }
    b.wire([[s*1.098,.502,-5.996],[s*1.118,.399,-5.132],[s*1.138,.446,-4.654]],.031,cables)
    for(const z of [3.141,4.65])b.box(s*1.06,.356,z,.037,.336,.063,reservoir)
  }
}
function roofPlant(b,mid){
  b.box(0,3.976,mid,1.224,.081,2.17,duct)
  b.box(0,4.027,mid+.082,1.091,.037,1.066,belt)
  if(!b.close)return
  for(const s of sides){
    b.box(.612*s,4.017,mid,.034,.069,2.205,stainless)
    for(let i=0;i<9;i++){
      b.box(.252*s,4.055,mid-.342+i*.103,.428,.022,.035,duct)
    }
  }
}
export function roof(b,a,z){
  const length=z-a,mid=(a+z)*.5
  const roof=b.near?[[1.38,3.221],[1.344,3.352],[1.274,3.51],[1.153,3.672],
    [.96,3.811],[.681,3.91],[.365,3.956],[0,3.972]]:
    [[1.38,3.221],[1.266,3.56],[.912,3.819],[0,3.972]]
  for(const s of sides){
    for(let j=1;j<roof.length;j++){
      const [x0,y0]=roof[j-1],[x1,y1]=roof[j]
      const face=[[s*x0,y0,a],[s*x0,y0,z],[s*x1,y1,z],[s*x1,y1,a]]
      const normal=([x,y])=>{
        const nx=s*x*.47,ny=(y-3.15)
        const scale=1/Math.hypot(nx,ny)
        return [nx*scale,ny*scale,0]
      }
      const n=normal(roof[j-1]),m=normal(roof[j])
      if(s>0)b.face(face,lightAlloy,null,[n,n,m,m])
      else b.face(face.reverse(),lightAlloy,null,[m,m,n,n])
    }
    if(!b.near)continue
    b.box(s*.671,3.917,mid,.031,.041,length-.274,rib)
    for(let t=a+2.281;t<z-.334;t+=4.617){
      b.face([[s*1.343,3.378,t-.225],[s*1.343,3.378,t+.225],
        [s*1.237,3.59,t+.225],[s*1.237,3.59,t-.225]],grill)
      if(!b.close)continue
      b.wire(roof.map(([x,y])=>[s*(x+.009),y+.009,t+.418]),.011,rib,4)
    }
  }
  if(!b.near)return
  for(const t of [-4.042,4.042])roofPlant(b,t)
  if(b.close)for(const x of [-.378,-.177,.177,.378])for(const [p,q] of [[a+.417,-5.213],[-2.96,2.96],[5.213,z-.624]]){
    b.box(x,3.974,(p+q)*.5,.023,.029,q-p,lightAlloy)
  }
}
const rib=paint(0x7b8180,f.steel,.482,.38)
export function pantograph(level){
  const b=new Body(level)
  const a=-8.429
  if(b.near){
    b.box(0,3.968,a,1.405,.064,2.548,belt)
    for(const x of [-.508,.508])for(const z of [-.868,.868]){
      b.rod([x,3.984,a+z],[x,4.157,a+z],.062,porcelain)
      if(b.close)for(const h of [4.021,4.064,4.107])b.rod([x,h,a+z],[x,h+.021,a+z],.093,porcelain,8,.083)
    }
    b.box(0,4.169,a,1.134,.059,1.87,collector)
  }
  b.motion=move.pantograph
  const base=[0,4.181,a-.485],elbow=[0,4.717,a+.735],head=[0,5.099,a-.577]
  b.rod(base,elbow,.058,collector,6,.051)
  if(b.near){
    b.rod([-.265,4.718,a+.735],[.265,4.718,a+.735],.043,collector)
    b.motion=move.shoe
    b.rod([-.286,5.091,a-.577],[.286,5.091,a-.577],.039,collector)
    b.motion=move.damper
    b.rod([-.28,4.102,a-.83],[.28,4.717,a+.737],.018,red)
  }
  for(const s of sides){
    b.motion=move.upper
    b.rod([s*.255,elbow[1],elbow[2]],[s*.237,head[1],head[2]],.024,collector)
    b.motion=move.shoe
    const z=a-.578+s*.131
    b.box(0,5.165,z,1.399,.047,.045,collector)
    if(b.near){
      for(const t of sides)b.wire([[t*.22,5.092,a-.577],[t*.302,5.139,z],[t*.712,5.152,z],
        [t*.867,5.111,z],[t*.989,4.992,z]],.016,collector)
    }
  }
  return b.finish()
}
