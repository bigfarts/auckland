import {airportPoint} from './airport-plan.js'
import {strip,west,east} from './airport-runway.js'
import {steel,zinc,ink,silver} from './airport-frame.js'

// Representative apron floodlights and kerb lighting for the rendered
// scene. These are decorative lights, with no aviation or signal model.
const posts=[
  [-567,-88,7.3],[-533,-87,7.14],[-422,-53,6.85],[-365,-18,6.5],
  [-325,235,5.07],[-361,318,5.32],[-307,403,5.25],[-136,265,5.04],
  [331,524,5.12],[399,507,4.86],[469,505,4.92],[539,516,4.97],[593,517,5.21],
  [665,511,5.52],[709,395,6.11],[713,504,5.81],
  [76,-32,6.55,8.713],[146,-31,6.78,8.71],[212,-44,7.65,8.71],
  [101,87,5.68,8.033],[36,90,5.59,8.033],[-44,33,6.42,8.033]
]

function floodlight(f,u,v,grade,h=18.268){
  const base=f.far?grade+.132:f.floor(u,v,.132)
  const y=base+h
  const tall=h>14
  const w=tall?1.578:1.217
  const r=tall?.168:.099
  if(f.coarse)f.post(u,v,base-.469,y,r*1.81,steel)
  else{
    const at=(x,y,z)=>f.top(u+x,y,v+z)
    f.b.pipe(at(0,base-.193,0),at(0,y,0),r,zinc,'metal',r*.612,9)
    f.b.pipe(at(0,base-.137,0),at(0,base+.491,0),r*1.796,steel,'metal',r*1.5,9)
    f.b.hit(...airportPoint(u,v),r*2.8,r*2.8)
  }
  for(const row of tall?[0,1]:[0]){
    const a=y-row*.514
    f.line([u-w,a,v],[u+w,a,v],.094,steel,.139)
    const n=tall?4:2
    for(let j=0;j<n;j++){
      const x=u-w+(j+.5)*2*w/n
      const d=tall?.302:.514
      const b=.217
      if(!f.coarse)f.box(x,a-.094,v+.246,d*2,.194,.487,ink)
      f.face(0xdadad7,[x-b,a-.156,v+.186],[x+b,a-.156,v+.186],
        [x+b,a-.098,v+.532],[x-b,a-.098,v+.532],21)
    }
  }
  if(!f.coarse){
    const [x,z]=airportPoint(u,v+.352)
    f.b.canopyLights??=[]
    f.b.canopyLights.push([x,z,y-.281,h-.281,.3111,tall?1.427:.932])
  }
}

export function apronLighting(frame,owns){
  for(const post of posts)if(owns(...airportPoint(post[0],post[1])))floodlight(frame(),...post)
}

let lamps
function edgeLights(){
  const list=[]
  const add=(u,v,colour)=>{
    const [x,z]=airportPoint(u,v)
    list.push({u,v,x,z,colour})
  }
  for(const sign of [-1,1]){
    for(let u=west+36;u<east;u+=51.31)add(...strip(u,sign*23.86),0xfff9db)
    for(let u=-1499;u<1768;u+=51.53)add(u,714.2-.0024*u+sign*14.431,0x3677f3)
    for(let u=-885;u<1580;u+=47.922)add(u,613.4-.0021*u+sign*14.131,0x4281f6)
  }
  for(let i=0;i<16;i++)add(...strip(east-1.374,2.761*(i-7.5)),0xfdefcb)
  return list
}
export function fieldLights(b,frame){
  if(b.cz<16390-b.size||b.cx<965-b.size)return
  lamps??=edgeLights()
  for(const {u,v,x,z,colour}of lamps){
    if(!b.covers(x,z))continue
    const f=frame(),y=f.floor(u,v,.133)
    if(!f.coarse){
      b.pipe([x,y-.079,z],[x,y+.048,z],.146,steel,'metal',.104,8)
      b.pipe([x,y+.046,z],[x,y+.131,z],.071,silver,'metal',.067,8)
    }
    const w=f.coarse?.156:.089
    b.pipe([x,y+.127,z],[x,y+.22,z],w,colour,'archBeacon',w*.77,6)
  }
}

