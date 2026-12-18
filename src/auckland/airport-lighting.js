import {airportPoint} from './airport-plan.js'
import {apronPosts,edgeLights} from './night-lamps-airport.js'
import {steel,zinc,ink,silver} from './airport-frame.js'

// Representative apron floodlights and kerb lighting for the rendered
// scene. These are decorative lights, with no aviation or signal model.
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
}

export function apronLighting(frame,owns){
  for(const post of apronPosts)if(owns(...airportPoint(post[0],post[1])))floodlight(frame(),...post)
}

let lamps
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

