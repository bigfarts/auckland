// Both the 2024 laser scan and a later orthophoto resolve the frame
// at these ends. The other ends include portable goals away from the
// backline. See scripts/auckland/hockey-goals.md.
// Pitch way, end, crossbar centre NZVD2016, estimated rear depth.
import {fieldTurfs} from './streetscape-field-turfs.js'
import {groundAt} from './streetscape-height.js'

export const hockeyFrames=[
  [82249070,-1,12.71,1.14],
  [82249070,1,12.69,1.15],
  [295585327,1,12.67,1.15],
  [999818136,1,34.83,1.12],
  [999818138,-1,36.27,1.36],
  [999818138,1,36.19,1.33],
  [999818139,-1,34.05,1.32],
  [999818139,1,34.04,1.2],
  [119560391,-1,34.35,1.22],
  [119560391,1,34.34,1.22],
]

const half=1.87,frame=0xe5e6e2,tube=0xadb4b4,rubber=0x25292a,cord=0x454b50
const route=r=>!(r.flags&6)&&(r.k<=14||r.k===16||r.k===17||r.k===21)
const stations=hockeyFrames.map(([way,sign,bar,depth])=>{
  const [,x,z,c,s,l]=fieldTurfs.find(([id])=>way===id)
  const u=sign*(l+.08)
  return [x+c*u,z+s*u,c*sign,s*sign,bar,depth]
})

export function hockeyGoals(b){placeHockeyGoals(b,stations)}

export function placeHockeyGoals(b,rows){
  for(const [x,z,c,s,bar,depth] of rows){
    if(!b.covers(x,z))continue
    let floor=Infinity
    for(const d of [0,depth])for(const v of [-half,0,half]){
      const X=x+c*d-s*v,Z=z+s*d+c*v
      const grade=groundAt(b,X,Z)
      if(!(Math.abs(bar-grade-2.16)<.22)||b.region.blocked(X,Z,.18)||b.region.roadAt(X,Z,.18,route)){
        floor=-Infinity
        break
      }
      floor=Math.min(floor,grade)
    }
    if(!Number.isFinite(floor))continue
    const id=b.level===2?'far':'paint'
    b.at(x,.132,z,Math.atan2(-s,c),()=>{
      const base=floor-.12,top=floor+.46,dx=depth-.23,back=bar-.16,w=half*2
      b.box(0,bar,0,.079,.079,w+.079,frame,id)
      b.box(depth,(top+base)*.5,0,.06,top-base,w+.06,rubber,id)
      b.hit(depth,0,.08,w+.06)
      for(const v of [-half,half]){
        b.box(0,(bar+base)*.5,v,.079,bar-base,.079,frame,id)
        b.box(depth*.5,(top+base)*.5,v,depth-.036,top-base,.058,rubber,id)
        b.hit(depth*.5,v,depth+.08,.105)
        if(b.level<2){
          b.line(0,bar,v,dx,back,v,.036,.036,tube,id)
          b.line(dx,back,v,depth,top,v,.032,.032,tube,id)
          b.face('twine',cord,[0,top,v],[depth,top,v],[dx,back,v],[0,bar,v],
            [0,0,depth,0,dx,back-top,0,bar-top])
        }
      }
      if(b.level<2){
        b.line(dx,back,-half,dx,back,half,.032,.032,tube,id)
        b.face('twine',cord,[depth,top,-half],[depth,top,half],[dx,back,half],[dx,back,-half],
          [0,0,w,0,w,back-top,0,back-top])
        b.face('twine',cord,[dx,back,-half],[dx,back,half],[0,bar,half],[0,bar,-half],
          [0,0,w,0,w,dx,0,dx])
      }
    })
  }
}
