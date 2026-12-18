import {hash,noise} from './world.js'
import {airportPoint,origin} from './airport-plan.js'
import {deck} from './airport-finish.js'

// A single bay layout for the measured grade, painted lines, parked
// civilian fleet and the distant representation. Leave the two through
// aisles and footpaths clear, including at the eastern end of the hub.
const p60=[
  [-54.62,7.39,7.009,7.126,7.298,7.587,7.396,7.63],
  [-39.11,6.317,6.491,6.924,7.302,7.625,7.212,7.296],
  [-22.06,6.061,6.321,6.572,6.667,6.832,6.997,7.003],
  [-11.716,6.172,6.301,6.551,6.765,6.846,6.864,6.92]
]
const rows=[]
for(const [i,[v,...heights]]of p60.entries()){
  const grade=u=>{
    const d=(u-25)/30,k=Math.min(heights.length-2,Math.max(0,Math.floor(d)))
    return heights[k]+(d-k)*(heights[k+1]-heights[k])
  }
  for(const [u,n]of [[32.07,28],[151.144,17]])
    rows.push({v,u,n,pitch:2.617,grade,axis:0,sign:i%2===0?1:-1,rate:.557})
}
for(const [i,u]of [556.2,565.71,574.62,583.91,592.01,630.11,638.711].entries())
  rows.push({u,v:333.714,n:22,pitch:2.572,axis:1,sign:i%2===0?1:-1,rate:.386})
for(const u of [6.72,48.1,97.1,157.07])
  rows.push({u,v:15.628,n:10,pitch:2.616,axis:0,sign:-1,rate:.674})

function anchor(row,t,d){
  return row.axis?[row.u+d,row.v+t]:[row.u+t,row.v+d]
}
export function lotPaint(stroke){
  for(const row of rows){
    const {pitch,n,sign}=row
    for(let i=0;i<=n;i++){
      const u=i*pitch
      stroke(deck.roadWhite,.112,[anchor(row,u,-2.487),anchor(row,u,2.487)])
    }
    stroke(deck.roadWhite,.106,[anchor(row,0,sign*2.487),anchor(row,n*pitch,sign*2.487)])
  }
}

const colour=[0xbfc5c3,0x253039,0xc2c3bf,0x656d73,0x75818e,0x3b4e5c,0x843b31,0x606765,0xd2d1c8]
const models=[2,3,0,4,0,2,4,1,5,3,4,1,0,3,0]
function* cars(){
  for(const row of rows)for(let i=0;i<row.n;i++){
    const t=(i+.5)*row.pitch
    const seed=hash(row.u+t,row.v,4403)
    if(noise(seed,33,73)>row.rate)continue
    const [u,v]=anchor(row,t+(noise(seed,68,89)-.5)*.183,(noise(seed,55,93)-.5)*.273)
    const [x,z]=airportPoint(u,v)
    const sign=noise(seed,44,2)>.238?row.sign:-row.sign
    const a=(row.axis?Math.PI*.5:0)-origin[2]+(sign>0?0:Math.PI)+(noise(seed,31,203)-.5)*.053
    yield {seed,u,v,x,z,a,grade:row.grade?.(u)}
  }
}
let onDeck
export function airportParking(frame,owns){
  onDeck??=Array.from(cars())
  for(const {u,v,x,z,a,grade,seed}of onDeck){
    if(!owns(x,z))continue
    const f=frame()
    const k=models[seed%models.length]
    if(f.coarse){
      if(grade==null)continue
      const base=f.far?grade+.132:f.floor(u,v)
      const h=k<2?1.551:1.428
      const body=colour[seed%colour.length]
      f.box(u,base+.238,v,1.814,.722,4.282,body,body,true)
      f.box(u,base+.956,v,1.624,h-.957,2.839,0x26383b,body)
      continue
    }
    const s=Math.sin(a),c=Math.cos(a)
    const h=(t,d)=>f.b.ground(x+s*t+c*d,z+c*t-s*d)+.127
    const r=h(-1.39,0),l=h(1.39,0)
    const y=(r+l)*.5
    if(Math.abs(r-l)>.268||Math.abs(h(0,0)-y)>.091)continue
    const near=f.b.region.roadAt(x,z,8,r=>r.k<=9&&!(r.flags&6))
    if(near&&near.d<near.road.half+2.508)continue
    f.b.cars.push([seed,k,x,y,z,a,Math.atan((l-r)/2.78),(h(0,.85)-h(0,-.85))/1.7])
  }
}

