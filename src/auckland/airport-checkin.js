import {white,zinc,silver,steel} from './airport-frame.js'

const dark=0x161a1f,timber=0x895637,eggshell=0xd2d4d5,trim=0x48505a
const panel='airportInside',lamp='archLantern',blue=0x2894d8,cyan=0x46cbdf
const amber=0xf4cc62
const fit=b=>(...args)=>b.box(...args,panel)

// Decorative pixels on a public information board. The display has no
// timetable or live aeronautical data.
export function display(b,t,h,d,width,height,caption='Departures'){
  b.box(t,h,d,width,height,.113,dark,panel)
  b.label(t,h+height*.384,d-.068,width*.901,height*.164,caption,white,dark)
  const rows=b.full?10:6
  for(let i=0;i<rows;i++){
    const y=h+height*(.269-i*.686/rows)
    const l=.194+.132*(.5+.5*Math.sin(i*5.621))
    const line=(start,w,c)=>{
      const a=t+width*(.45-start)
      b.surface(lamp,a-width*w,a,y,y+height*.197/rows,d-.061,c)
    }
    line(0,.135,white)
    line(.191,l,amber)
    line(.658,.173,i===5?0x72ca75:i===2?0xdda328:white)
  }
}

export function hanging(b,t,depth,low,high,text,width=4.72){
  for(const s of [-1,1])b.post(t+s*width*.371,depth,low+.3,high,.04,zinc,'metal')
  b.board(t,low+.319,depth,width,.637,text,white,dark)
  b.label(t,low+.319,depth+.055,width*.888,.456,'Exit',white,dark,1)
}

// Self-service pedestals with a tilted display, printed label chute
// and a blue illuminated lip. Installed in small islands.
function kiosks(f,b,t,d,count){
  const {y}=b,interval=1.122,w=interval*(count-1)+.731
  const box=fit(b)
  b.obstacle(t,d,w,.833)
  box(t,y+.086,d,w,.172,.777,trim)
  for(let k=0;k<count;k++){
    const x=t+(k-(count-1)*.5)*interval
    box(x,y+.513,d,.584,.729,.53,eggshell)
    box(x,y+1.018,d-.078,.62,.313,.53,white)
    b.box(x,y+1.139,d-.348,.583,.044,.036,cyan,lamp)
    box(x,y+.991,d-.343,.316,.069,.041,dark)
    b.place(x,y+1.239,d+.057,0,()=>{
      f.b.at(0,0,0,0,()=>{
        f.b.box(0,0,0,.458,.401,.091,dark,panel)
        f.b.box(0,0,-.051,.395,.34,.015,0x1c426b,lamp)
        if(!b.full)return
        f.b.box(0,-.069,-.067,.272,.072,.012,cyan,lamp)
        f.b.box(.049,.038,-.065,.179,.021,.012,white,lamp)
        f.b.box(-.01,.091,-.065,.296,.018,.012,white,lamp)
      },.401)
    })
  }
}

function counter(b,t,d,height,accent){
  const {y}=b,box=fit(b)
  b.obstacle(t,d,.973,1.115)
  box(t,y+.512,d,.927,.979,.837,timber)
  box(t,y+.097,d-.017,.954,.194,.89,trim)
  box(t,y+.99,d-.027,.988,.092,.993,eggshell)
  box(t,y+1.094,d-.38,.977,.214,.272,dark)
  b.box(t,y+1.008,d-.517,.96,.036,.044,accent,lamp)
  box(t,y+1.184,d-.119,.12,.351,.127,trim)
  box(t,y+1.393,d-.135,.471,.306,.086,dark)
  if(b.full){
    for(let j=0;j<5;j++)box(t+(j-2)*.161,y+.577,d-.422,.018,.745,.021,0x503226)
    box(t+.29,y+1.254,d-.404,.241,.117,.16,trim)
    box(t-.383,y+1.309,d-.461,.139,.239,.03,eggshell)
  }
  b.post(t,d+.637,y+2.58,height,.073,steel)
  box(t,y+2.582,d+.642,1.342,.717,.133,dark)
  b.box(t,y+2.582,d+.569,1.273,.646,.028,0x183150,lamp)
  if(b.full){
    b.box(t,y+2.377,d+.543,1.23,.068,.023,accent,lamp)
    b.label(t,y+2.643,d+.521,1.019,.282,'Check-in',white,0x183150)
  }
}

// Two desks per island with a low case scale between them.
function island(b,t,d,top,accent){
  const {y}=b
  const box=fit(b)
  for(const s of [-1,1])counter(b,t+s*1.019,d,top,accent)
  box(t,y+.169,d+.35,1.17,.311,2.436,steel)
  box(t,y+.322,d+.35,1.032,.062,2.403,dark)
  for(const s of [-1,1])box(t+s*.542,y+.325,d+.35,.066,.228,2.369,silver)
  b.obstacle(t,d+.349,1.15,2.4)
}

function queue(b,t,z,width){
  const {y}=b
  const count=Math.ceil(width/2.256)
  // Keep both ends of the line away from the public walking path.
  b.obstacle(t,z,width+.19,.224)
  for(let k=0;k<=count;k++){
    const x=t+(k/count-.5)*width
    if(b.full){
      b.pipe(x,z,y+.017,y+.079,.166,trim,'metal',.121,8)
      b.pipe(x,z,y+.06,y+.944,.033,zinc,'metal',.034,6)
    }else b.post(x,z,y,y+.932,.061,silver)
    b.post(x,z,y+.884,y+1.034,.079,dark)
  }
  b.box(t,y+.946,z,width,.056,.03,0x172444,panel)
}

export function checkin(f,b,international,top,zone){
  const {y,w,i,door}=b,c=w*.5
  const d=international?21.92:14.29
  const ceiling=top-.151
  const accent=zone==='C'&&!international?0xd86425:zone==='T'?blue:cyan
  const scale=international?.202:.214
  const end=international?17.26:9.028
  for(const side of [-1,1]){
    const t=c+side*w*scale
    island(b,t,d,ceiling,accent)
    queue(b,t+side*.282,end,4.6)
    if(international&&b.full)queue(b,t-side*.229,end-2.187,3.97)
  }
  b.box(c,y+2.04,b.depth-.84,15.6,.306,.039,silver,panel)
  b.box(c,ceiling-.024,d+.625,w-.243,.214,.738,trim,panel)
  b.box(c,ceiling-.115,d+.22,w-.36,.093,.121,white,lamp)
  if(international){
    kiosks(f,b,w*.27,11.095,i%2?3:4)
    if(i%2===0)kiosks(f,b,w*.843,13.183,3)
  }else if(i%3!==0)kiosks(f,b,w*.247,2.533,3)
  if(door||i%2===0){
    hanging(b,c,international?11.94:8.046,y+2.976,top,'Check-in  '+zone,4.234)
    if(b.full&&i%2===1){
      const t=w*.872,d=international?10.031:8.087
      b.post(t,d,y+3.56,top,.064,zinc,'metal')
      display(b,t,y+2.769,d,1.639,1.72)
    }
  }
}
