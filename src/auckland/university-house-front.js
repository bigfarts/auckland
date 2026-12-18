import {wood,trim,bead,shadow,frameWhite,half} from './university-house-plan.js'
import {arc,balustrade,urn,windows} from './university-house-joinery.js'

const side=.314,center=-.332
const pier=3.034,eave=47.846
const warm=0xd5af68,light=0xf3e7cb

// Alternating lengths on the corners of the mock-stone ground floor
// carry up the two edges of the central pavilion and the outer returns.
function quoins(f,x,d,s){
  if(f.far)return
  const step=.3981
  for(let i=0;i<24;i++){
    if(i>9&&i<13)continue
    const a=38.241+step*i+.009
    const w=i%2?.202:.436
    const l=s<0?x-w:x-.002,r=s<0?x+.002:x+w
    f.mould(l,r,a,a+step-.016,d-.071,d+.037,trim,bead)
    if(f.full)f.mould(l,r,a-.006,a+.013,d-.079,d-.021,warm)
  }
}

function order(f,l,r,d,mid){
  const width=r-l
  f.mould(l,r,37.842,38.335,d-.122,d+.046,wood)
  f.mould(l,r,38.321,38.427,d-.149,d+.043,trim,bead)
  f.mould(l,r,42.281,42.404,d-.142,d+.013,bead)
  f.mould(l-.071,r+.071,42.398,42.589,d-.268,d+.027,wood,bead)
  f.mould(l,r,43.398,43.504,d-.171,d+.021,trim,bead)
  f.mould(l-.153,r+.153,eave-.041,eave+.111,d-.365,d+.087,trim)
  f.mould(l-.237,r+.237,eave+.111,eave+.237,d-.468,d+.237,bead,trim)
  if(!f.far){
    f.mould(l,r,42.599,42.692,d-.14,d+.013,trim)
    f.mould(l,r,47.653,47.756,d-.141,d+.015,bead)
    f.mould(l-.238,r+.238,eave+.189,eave+.234,d-.465,d+.092,trim,bead)
  }
  if(f.coarse)return
  const count=Math.round(width/.523)
  for(let j=0;j<count;j++){
    const u=l+(j+.531)*width/count
    f.mould(u-.066,u+.066,47.722,47.846,d-.329,d+.03,bead,trim)
    if(f.full)f.mould(u-.046,u+.046,47.674,47.744,d-.204,d+.022,warm)
  }
  if(!mid){
    const u=(l+r)*.5
    for(let i=-2;i<=2;i++){
      const t=u+i*.048
      f.mould(t-.012,t+.012,42.81,43.11,d-.028,d+.003,i%2?wood:light)
    }
  }
}

function parapet(f,s){
  const x0=3.158*s,edge=15.938*s
  const lo=Math.min(x0,edge),hi=Math.max(x0,edge),y=48.066,d=.527
  const w=.51
  f.mould(lo,hi,y,48.221,d-.209,d+.313,trim,bead)
  for(let j=0;j<4;j++){
    const x=(3.613+3.801*j)*s
    const length=j===0||j===3?1.115:w
    f.box(x,48.158,d,length,.871,.49,trim,bead)
    f.box(x,49.029,d,length+.078,.088,.552,bead,frameWhite)
    if(j>0&&j<3)urn(f,x,49.117,d)
    if(j===3)continue
    const a=x+length*.5*s,c=x+(3.801-(j===2?1.115:w)*.5)*s
    balustrade(f,Math.min(a,c),Math.max(a,c),48.223,.725,d)
  }
}

function pediment(f){
  // A circular segment, with an inset face and modillions below the
  // projecting curved moulding, above the three round-headed lights.
  const halfChord=3.567,rise=2.324
  const radius=(halfChord*halfChord+rise*rise)/(2*rise)
  const a=Math.asin(halfChord/radius),y=48.027+rise-radius
  const count=f.coarse?12:32
  const at=(n,d,r=radius)=>[r*Math.cos(half+(n*2/count-1)*a),y+r*Math.sin(half+(n*2/count-1)*a),d]
  for(let j=0;j<count;j++){
    f.face(wood,[0,48.027,center],at(j+1,center),at(j,center),null)
    if(!f.far)f.face(wood,[0,48.027,.837],at(j,.837),at(j+1,.837),null)
    f.face(wood,at(j,center),at(j+1,center),at(j+1,.837),at(j,.837))
  }
  arc(f,0,y,radius-.197,radius+.048,center-.318,center+.139,trim,a)
  if(!f.coarse){
    arc(f,0,y,radius-.075,radius+.026,center-.366,center-.275,bead,a)
    const n=11
    for(let i=0;i<n;i++){
      const t=(i+.5)*count/n
      f.line(at(t,center+.016,radius-.264),at(t,center-.288,radius-.264),.137,bead,.149)
    }
  }
}

export function frontage(f){
  for(const s of [-1,1]){
    const a=s>0?pier:-15.837,c=s>0?15.837:-pier
    const lights=[]
    for(let i=0;i<3;i++){
      const x=s*(5.846+3.612*i)
      lights.push({x,w:1.336,low:39.179,high:41.317,kind:'ground'})
      lights.push({x,w:1.339,low:43.553,high:46.118,kind:i===1?'round':'tri'})
    }
    windows(f,a,c,36.935,eave+.051,side,lights)
    quoins(f,15.837*s,side,-s)
    order(f,a,c,side,false)
    parapet(f,s)
    const x=s*pier
    const from=s<0?center:side,to=s<0?side:center
    f.face(wood,[x,36.935,from],[x,36.935,to],[x,eave+.082,to],[x,eave+.082,from])
    quoins(f,x,center,-s)
  }
  // The centre has a tripartite round-arched window above a tiny
  // balustrade. Steps and glazed entrance doors occupy the level below.
  const main=[{x:0,w:1.277,low:43.583,high:47.152,arch:true}]
  for(const s of [-1,1])main.push({x:1.426*s,w:.618,low:43.583,high:46.569,arch:true,cols:1,rows:4})
  windows(f,-pier,pier,42.187,eave+.044,center,main)
  f.surface(wood,-pier,pier,36.935,42.187,center+.256,0)
  order(f,-pier,pier,center,true)
  for(const s of [-1,1]){
    const x=2.013*s
    f.box(x,42.662,center-.108,.367,.791,.176,trim,bead)
    const p=.883*s
    f.box(p,42.662,center-.111,.262,.791,.172,trim)
    balustrade(f,Math.min(p,x)+.141,Math.max(p,x)-.141,42.668,.746,center-.144)
  }
  balustrade(f,-.756,.756,42.668,.746,center-.144)
  pediment(f)
}
