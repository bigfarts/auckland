// The circular basin sits in the Tropical House, level with the raised
// plant beds. The red undersides curl up around each large floating pad.
import {shade} from '../mesh.js'
import {jitterSeed} from './world.js'
import {turn} from './vegetation-turned.js'

const tau=Math.PI*2
const nursery=[
  [-1.373,-.514,.657],[-.236,-1.327,.628],[.176,-.096,.592],
  [1.187,-.962,.438],[1.371,.243,.653],[.493,1.398,.522],
  [-.888,.943,.684],[-1.832,.579,.233],[-1.223,-1.539,.214]
]

function victoria(b,x,z,r,index){
  const n=b.level?20:r<.3?32:60
  const colour=shade(index%3===0?0x667c35:index%3===1?0x546d2f:0x3f591f,.89+.023*index)
  const at=(i,s,t)=>{
    const a=tau*i/n
    const d=(1+.018*Math.cos(a*5+index)+.012*Math.sin(7*a))*r*s
    return [x+d*Math.cos(a),.339+t*r*(.927+.13*Math.cos(9*a+index)+.117*Math.sin(3*a)),z-d*Math.sin(a)]
  }
  const wind=1.0-.044*(index%3)
  for(let i=0;i<n;i++){
    const j=i+1
    const a=at(i,.597,.006),c=at(j,.597,.006)
    const u=at(i,.941,.021),v=at(j,.941,.021)
    const band=.937+.051*Math.sin(i*.91)+.022*Math.cos(i*.69)
    const tint=shade(colour,band)
    const left=(i%4)*.417,right=(i%4+1)*.417
    b.face('winterPetal',tint,[x,.336,z],a,c,null,[.421,.19,left,.477,right,.519],[.691,.959,.947])
    b.face('winterPetal',tint,a,u,v,c,[left,.477,left,1,right,1,right,.519],[.959,.984,1,.947])
    const p=at(i,wind,.117),q=at(j,wind,.117)
    b.face('winterPetal',0x943829,u,p,q,v,[0,0,1,0,1,1,0,1])
    const m=at(i,wind-.023,.12),k=at(j,wind-.023,.12)
    b.face('winterPetal',0xc79b53,m,p,q,k,[-1,0,-1,1,1,1,1,0])
    if(!b.level&&i%4===0&&r>.32){
      const l=at(i,.114,.002),d=at(i,.896,.025)
      b.pipe(l,d,.0033,0x6f8842,'paint',.0014,3,false)
    }
  }
}
function bloom(b,x,z,h,w,a){
  const n=b.level?6:13
  for(let j=0;j<n;j++){
    const t=a+j*2.39996
    const s=.72+.25*Math.cos(4*t)
    const p=(d,v,y)=>[x+w*(Math.cos(t)*d+Math.sin(t)*v),h+w*y,z+w*(Math.sin(t)*d-Math.cos(t)*v)]
    const col=j%2===0?0xa69bff:0xdaafe9
    b.face('winterPetal',col,p(.043,0,0),p(.57,.224,.227),p(1,0,s),p(.57,-.224,.227),
      [0,0,1,.58,0,1,-1,.58])
  }
  b.pipe([x,h+.016,z],[x,h+.053,z],.034,0xf6c459,'paint',.016,7)
  b.pipe([x,.32,z],[x,h+.02,z],.007,0x5a5031,'paint',.01,5,false)
}
export function glasshousePool(b){
  const r=2.346
  turn(b,'plaster',0xc2b197,[[-.067,r+.143,.517],[.329,r+.143],[.391,r+.127],
    [.417,r+.089],[.417,r+.016],[.391,r],[.278,r,.691]],96)
  for(const a of [0,Math.PI*.25,Math.PI*.5,Math.PI*.75])
    b.hit(0,0,r*2+.198,1.828,a)
  const n=b.level?36:88
  const p=i=>[Math.cos(tau*i/n)*(r+.021),.324,Math.sin(tau*i/n)*(r+.021)]
  for(let i=0;i<n;i++){
    const a=p(i+1),d=p(i)
    b.face('winterWater',0x192820,[0,.324,0],a,d,null,[0,0,a[0],a[2],d[0],d[2]])
  }
  if(b.level===2)return
  const rand=jitterSeed(120955)
  for(let k=0;k<nursery.length;k++)victoria(b,...nursery[k],k)
  const pads=nursery.slice()
  for(let j=0;j<266;j++){
    const a=rand(0,tau),d=Math.sqrt(rand())*r
    const x=d*Math.cos(a),z=d*Math.sin(a),size=rand(.055,.192)
    if(d+size>=r||pads.some(([u,v,w])=>Math.hypot(x-u,z-v)<size+w+.018))continue
    pads.push([x,z,size])
    b.disc(x,.333,z,size,shade(0x628637,rand(.621,1.219)),'paint',14)
    if(j%4===3)bloom(b,x,z,rand(.432,.571),rand(.075,.157),a)
  }
  if(!b.level){
    for(const side of [-1,1]){
      b.pipe([.616*side,6.367,0],[.616*side,2.138,0],.007,0x473e33,'metal',.007,4,false)
      b.line(.616*side,2.128,0,1.043*side,2.073,0,.029,.036,0x9a9e97)
    }
    b.box(0,2.09,0,2.177,.083,.337,0xd8d9cd,'paint')
    for(const k of [-1,0,1])b.box(0,2.046,k*.09,2.079,.026,.037,0xe1e6d2)
  }
}
