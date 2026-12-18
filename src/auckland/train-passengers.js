import * as T from '../../vendor/three/three.module.js'
import {seatBays,vestibule,highFloor,regionalBay} from './train-layout.js'

// Interior occupants are illustrative. Their seat assignments are stable
// for a whole trip, including when a carriage changes level of detail or
// leaves and re-enters the streamed region.
const wardrobe=[
  0x544543,0x354957,0x222832,0x295659,0x556343,0x1c355d,0x647993,
  0x6d4738,0xb9a78f,0x36373b,0x221d26,0x84817d,0x28392f,0x49456b,
  0x934334,0xaf9d68,0xa36b67,0x413b33,0x464e59,0xdbcfc5,0x671f2d
].map(c=>new T.Color(c))
const sides=[-1,1]
function seats(trailer){
  const rows=[]
  for(const [p,q,count] of seatBays(trailer)){
    for(let i=0;i<count;i++){
      const z=p+.111+(i+.5)*(q-p-.222)/count
      for(const s of sides){
        const yaw=i<count*.5?0:Math.PI
        rows.push({x:s*.977,z,y:highFloor+.46,yaw})
        rows.push({x:s*.533,z,y:highFloor+.46,yaw,aisle:true})
      }
    }
  }
  if(trailer){
    for(const s of sides)for(const i of [1,2,4,5,8,9,11,12]){
      const z=-3.39+(i+.5)*.484
      rows.push({x:s*.978,y:vestibule+.468,z,yaw:-s*Math.PI*.5,bench:true})
    }
  }
  return rows
}
function regional(type){
  const rows=[]
  for(const [z,sign] of regionalBay(type).rows){
    for(const s of sides){
      rows.push({x:s*.984,y:1.549,z,yaw:sign>0?0:Math.PI})
      rows.push({x:s*.533,y:1.549,z,yaw:sign>0?0:Math.PI,aisle:true})
    }
  }
  return rows
}
const layout={cab:seats(false),trailer:seats(true),driving:regional('driving'),coach:regional('coach'),cafe:regional('cafe')}
function random(seed){
  return ()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
}
function list(state,car,seed){
  const rnd=random(seed+123423)
  const hour=state.trip.times[0]/3600
  const peak=hour>6.05&&hour<8.58||hour>15.37&&hour<18.05
  const late=hour>=20.56||hour<5.96
  const n=(late?2:peak?8:4)+Math.floor(rnd()*(peak?7:4))
  const ranked=layout[car.type].map(seat=>({seat,weight:rnd()*(seat.aisle?.454:seat.bench?.82:1)}))
  ranked.sort((a,b)=>b.weight-a.weight)
  return ranked.slice(0,n).map(({seat})=>{
    const reading=rnd()>.462
    const angle=seat.yaw+(rnd()-.5)*.153
    const matrix=new T.Matrix4().makeRotationY(angle)
    const height=.91+rnd()*.135
    matrix.scale(new T.Vector3(.865+rnd()*.136,height,.892+rnd()*.104))
    matrix.setPosition(seat.x,seat.y+.006,seat.z)
    const shirt=wardrobe[Math.floor(rnd()*wardrobe.length)]
    return {matrix,shirt,model:reading?'reader':'rider',tone:Math.floor(rnd()*3267),hair:rnd(),
      turn:(rnd()-.5)*(reading?.267:1.248),tilt:reading?.372+.284*rnd():-.046+.302*rnd()}
  })
}
const pose=new T.Matrix4()
export class Passengers{
  constructor(quality){
    this.plans=new Map()
    this.radius=[44,68,92][quality]
    this.detail=[12,18.5,26][quality]
  }
  put(fleet,state,car,body,unit,tunnel,x,y,z,distance){
    if(!layout[car.type]||distance>this.radius+12.2)return 0
    const id=state.id*4096+car.index*512+unit
    if(!this.plans.has(id)){
      if(this.plans.size>=256)this.plans.delete(this.plans.keys().next().value)
      this.plans.set(id,list(state,car,id))
    }
    const passengers=this.plans.get(id)
    let count=0
    for(const {matrix,model,shirt,tone,hair,turn,tilt} of passengers){
      const m=pose.multiplyMatrices(body,matrix).elements
      const d=(x-m[12])**2+(y-m[13])**2+(z-m[14])**2
      if(d>=this.radius*this.radius)continue
      const bin=fleet.bucket(model,d<this.detail*this.detail?0:1)
      bin.put(pose,shirt.r,shirt.g,shirt.b,tone,hair,tunnel,turn,tilt)
      count++
    }
    return count
  }
}
