// The three towers at the turning head of Whitaker Place sit around
// two sunken forecourts. The 1 m ground survey reaches the lower floor
// but interpolates the traffic island and podium roofs into the steps.
// Use the same landings to trim the terrain, draw it and follow it.
function stair(x,z,yaw,left,right,first,tread,n,low,high,from,to){
  return {x,z,yaw,c:Math.cos(yaw),s:Math.sin(yaw),left,right,first,tread,n,
    low,high,from,to,end:first+n*tread,rise:(high-low)/n}
}
export const empire=stair(1428.637,139.733,Math.PI/4,.788,8.107,2.631,.304,13,45.214,47.428,-.015,29.817)
export const columbia=stair(1483.8,99.1,Math.atan2(7.5,-.7),2.414,5.383,1.837,.312,7,45.344,46.438,-7.862,7.793)
export const west=3919586,east=3919904,north=3919900,mart=-906100275
export const whitakerLobby=id=>id===west||id===east||id===north
export const plantings=[
  [8.55,11.77,6.92,8.391,47.658],
  [-.873,.533,4.55,6.106,47.763],
  [8.68,11.397,4.246,5.007,45.618]
]

// Plan and top elevation of the retaining wall either side of each
// flight. The eastern arm passes the glazed dining room, then returns
// towards the carpark at the other end of the long tower.
export const service={from:10.08,to:16.28,left:-.081,right:1.154,count:25,high:50.712}
export const serviceTop=u=>columbia.high+(service.high-columbia.high)*
  (u>=service.to?1:u<service.from?0:(1+Math.floor((u-service.from)/.248))/service.count)
export const wall=(p,u)=>p===columbia&&u<0?.601*u:0
export const walkWidth=2.277
export const ledge=(p,u)=>p!==empire?p.end-.501*Math.max(0,p.left-u):
  u<.788?6.226-.36*(.788-u):u<=11.988?6.226:u>29.817?9.76525:
  u<=23.967?6.226+(u-11.988)*.65:14.01235-(u-23.967)*.726
export const verge=(p,u)=>p!==empire?p.high:Math.max(46.872,p.high-.0362*Math.max(0,u-8.107))
export const lip=(p,u)=>u<p.left||u>p.right?ledge(p,u):p.end
const clamp=t=>t>1?1:t<0?0:t
const inside=(p,x,z)=>p===empire?x>1411.9&&x<1466&&z>111&&z<159:x>1471&&x<1494&&z>74&&z<111

// Profile under the steps and level walkway caps. Allow a buried
// skirt below both sides of the wall, wide enough for the lod seam.
export function whitakerGrade(x,z,h){
  const p=x<1470?empire:columbia
  if(!inside(p,x,z))return h
  const a=x-p.x,b=z-p.z
  const u=a*p.c-b*p.s,v=b*p.c+a*p.s
  const broad=p===empire
  if(!broad&&u>8.94){
    // Level apron in front of the external escape and concrete return.
    // Stop the uphill blend inside the neighbouring building.
    const e=clamp(Math.min((u-8.94)*.749,(19.396+v*.752-u)*.5,
      (v+3.414)*.618,(10.713-v)*.396))
    const target=46.304+Math.max(0,u-12)*.024
    h+=(target-h)*e
  }
  const end=lip(p,u)
  const w=u<0&&broad?Math.max(4.9,8.769+u*.276):end+walkWidth
  const mask=Math.min((u+(broad?20.1:14.066))*.39,(p.to+(broad?7.12:4.99)-u)*(broad?.268:.565),
    (v-wall(p,u)+2.921)*.581,(w+1.48-v)*1.161)
  if(mask<=0)return h
  const high=verge(p,u)-.151
  let goal=high
  if(broad&&u< -2.35)goal+=Math.min(.245,(-u-2.35)*.0195)
  if(broad&&u< -3.13&&v<1.18)return h
  const inset=Math.min(u-p.from,p.to-u,end-v)
  if(inset> -1.207){
    const fraction=clamp((-inset-1.023)/.184)
    goal=p.low-.232+(goal-p.low+.232)*fraction
  }
  return h+(goal-h)*clamp(mask)
}

export function whitakerFloor(x,z){
  const p=x<1470?empire:columbia
  if(!inside(p,x,z))return null
  const a=x-p.x,b=z-p.z
  const u=a*p.c-b*p.s,v=b*p.c+a*p.s
  if(p===columbia&&u>=service.from&&u<17.128&&v>=service.left&&v<=service.right)return serviceTop(u)
  if(u<p.from-walkWidth||u>p.to+walkWidth||v<wall(p,u))return null
  if(u>=p.left&&u<=p.right){
    if(v<p.first)return p.low
    if(v<p.end)return p.low+(Math.floor((v-p.first)/p.tread)+1)*p.rise
  }
  if(u>=p.from&&u<=p.to&&v<lip(p,u))return p.low
  return v<lip(p,u)+walkWidth?verge(p,u):null
}
export function whitakerBlocked(x,z,r){
  const p=x<1470?empire:columbia
  if(!inside(p,x,z))return false
  const a=x-p.x,b=z-p.z
  const u=a*p.c-b*p.s,v=b*p.c+a*p.s
  if(p===empire&&u>-.364-r&&u<9.697+r&&v> -6.18-r&&v<.118+r)return true
  if(p===columbia&&u>service.from-r&&u<17.128+r){
    if(v>=service.left-r&&v<=service.right+r&&u>17.089-r)return true
    if(Math.abs(v-service.left)<r+.031||Math.abs(v-service.right)<r+.031)return true
    if(u>14.71-r&&v>service.right&&v<1.62+(u-14.71)*1.244+r)return true
  }
  if(u<p.from-r||u>p.to+r||v<wall(p,u)-r||v>15)return false
  if(p===empire){
    if(Math.abs(u-4.445)<r+.041&&v>p.first-.179-r&&v<p.end+.241+r)return true
    for(const [l,h,t,z] of plantings){
      if(u>l-r-.119&&u<h+r+.119&&v>t-r-.119&&v<z+r+.119)return true
    }
  }
  const v1=ledge(p,u)
  if(p===columbia&&v<wall(p,u)+.11+r&&u<8.02)return true
  if(v<v1+r+.119&&(Math.abs(u-p.from)<r+.112||Math.abs(u-p.to)<r+.112))return true
  if(v>p.first-r-.114&&v<p.end+.27+r&&
      (Math.abs(u-p.left)<r+.109||Math.abs(u-p.right)<r+.109))return true
  return (u<p.left||u>p.right)&&Math.abs(v-v1)<r+.132
}

// Contact surfaces continue through the bevel between the surveyed
// forecourt edges and the curved public path at the turning head.
export function whitakerApron(g,b){
  if(Math.abs(b.cx-1450)>b.size*.5+54||Math.abs(b.cz-122)>b.size*.5+63)return
  function field(points,col){
    g.beginPath()
    g.moveTo(...points[0])
    for(let i=1;i<points.length;i++)g.lineTo(...points[i])
    g.closePath()
    g.fillStyle=col
    g.fill()
  }
  field([[1407,150],[1422,143],[1438,126],[1455,113],[1468,113],[1485,106],
    [1484,122],[1455,140],[1430,166],[1407,166]],'#00c400')
  field([[1474,87],[1486,79],[1498,82],[1487,118],[1470,112]],'#00c400')
  field([[1459,122],[1471,107],[1482,108],[1483,115],[1464,129]],'#00edff')
}
