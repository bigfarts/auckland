// Narrow cafe tables, bent tubular seating and outdoor planting. Place
// only on a measured terrace with room behind both chairs and a clear
// path at the entrance. Heights sample the same street grade as the sill.
import {terracePot} from './vegetation-pots.js'

const graphite=0x34312d,metal=0x63615d
function ground(b,x,z){
  const p=b.worldPoint(x,0,z)
  return b.ground(p.x,p.z)-p.y+.142
}

function chair(b,x,z,yaw){
  b.hit(x,z,.465,.458,yaw)
  if(b.level>1)return
  const y=ground(b,x,z)
  b.at(x,y,z,yaw,()=>{
    if(b.level){
      b.box(0,.447,0,.439,.066,.437,graphite)
      b.box(0,.726,-.192,.448,.161,.033,graphite)
      for(const side of [-1,1])b.box(side*.186,.218,0,.038,.451,.391,graphite)
      return
    }
    b.pipe([0,.409,0],[0,.461,0],.222,graphite,'paint',.217,12)
    for(const side of [-1,1]){
      const u=side*.196
      b.pipe([u,-.02,.198],[u,.602,.132],.015,graphite,'paint',.014,6)
      b.pipe([u,-.02,-.202],[u,.574,-.132],.015,graphite,'paint',.014,6)
      b.pipe([u,.267,-.159],[u,.267,.169],.009,graphite,'paint',.009,5,false)
      b.pipe([u,.592,.14],[u,.627,-.143],.019,graphite,'paint',.018,6)
      b.pipe([u,.614,-.134],[u,.792,-.17],.014,graphite,'paint',.014,6,false)
    }
    const n=8,angle=1.153
    const arc=(i,y)=>{
      const a=angle*(i*2/n-1)
      return [.216*Math.sin(a),y,-.081-.214*Math.cos(a)]
    }
    for(let i=0;i<n;i++){
      const a=arc(i,.731),k=arc(i+1,.731),c=arc(i+1,.818),d=arc(i,.818)
      b.face('paint',graphite,a,k,c,d)
      b.face('paint',graphite,k,a,d,c)
      b.pipe(d,c,.015,graphite,'paint',.015,6,false)
      b.pipe(a,k,.01,graphite,'paint',.01,5,false)
    }
  })
}

export function bistroPair(b,x,z,yaw=0,spacing=.642){
  const y=ground(b,x,z)
  b.hit(x,z,.659,.656)
  if(b.level>1)return
  const n=b.level?9:19
  b.pipe([x,y+.738,z],[x,y+.78,z],.354,0x9e988b,'metal',.351,n)
  b.pipe([x,y+.731,z],[x,y+.75,z],.341,0x766f64,'metal',.337,n)
  b.pipe([x,y-.012,z],[x,y+.746,z],.042,metal,'metal',.037,8)
  for(const yaw of [.393,1.964]){
    b.at(x,y,z,yaw,()=>{
      b.box(0,.027,0,.572,.039,.053,metal,'metal')
      for(const side of [-1,1])b.box(.263*side,-.013,0,.047,.041,.047,graphite)
    })
  }
  for(const side of [-1,1]){
    chair(b,x+spacing*side*Math.cos(yaw),z-spacing*side*Math.sin(yaw),yaw-side*1.431)
  }
}

export function shopPot(b,x,z,r,seed){
  b.hit(x,z,2*r,2*r)
  terracePot(b,x,ground(b,x,z),z,r,seed)
}

export function hangingBasket(b,x,y,r,seed){
  if(b.level>1)return
  const k=.329
  b.line(x,y+.037,-.013,x,y+.079,k+.033,.021,.018,graphite)
  b.line(x,y-.187,.014,x,y+.065,k-.053,.011,.013,metal)
  b.box(x,y-.064,.018,.039,.28,.046,graphite)
  const floor=y-.48
  terracePot(b,x,floor,k,r,seed)
  if(!b.level){
    for(const sign of [-1,1])
      b.pipe([x+r*.852*sign,floor+.147,k],[x,y+.069,k],.004,metal,'metal',.004,5,false)
  }
}
