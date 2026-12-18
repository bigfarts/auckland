// A train or overhead beam can leave a tree-like LiDAR return, just
// like an overpass on a road. Clip only to a surface railway at the
// root's height. Tunnel roofs and green verges keep their trees.
import {hash,jitterSeed} from './world.js'
import {stationEdge,stations,localPoint} from './station-index.js'
import {inStationWalk} from './vegetation-platforms.js'
import {inTrench,nearLynn} from './streetscape-lynn.js'
import {trackNear,trackPoint,BRIDGE,WIRE} from './streetscape-track-grade.js'

// The two Manukau tracks share an open concrete trough between the
// platform and Lambie Drive. At the outside of the curve a crown can be
// over 3 m from either rail but still below the retaining wall. Keep
// planting on the raised verge and on top of the actual tunnel.
function manukauCut(x,z,y){
  if(y>21.1||x<10797||x>10888||z<15513||z>15562)return false
  const [u,v]=localPoint(stations.get('Manukau')[0],x,z)
  return u> -177.7&&u< -88.5&&v> -1&&v<14
}

export function occupiesRail(world,x,z,y,h,radius){
  if(manukauCut(x,z,y))return true
  if(inStationWalk(x,z,y,h,radius))return true
  if(inTrench(x,z)||stationEdge(x,z,.19+radius))return true
  const hit=trackNear(world,x,z,Math.min(7,2.18+radius))
  if(!hit)return false
  const rise=trackPoint(hit.e,hit.t).y-y
  if(Math.abs(rise)<=2)return true
  return !!(hit.e.mask&BRIDGE)&&rise>0&&rise<h*1.145+1.482
}

// Bias the lower branches away from an adjacent wire. The terrain
// under a rail bridge may be well below the foliage to be clipped.
export function trackEdge(world,t){
  const hit=trackNear(world,t.x,t.z,7)
  if(!hit||hit.d<.01)return
  const p=trackPoint(hit.e,hit.t),rise=p.y-t.y
  if(rise< -2||rise>2&&(!(hit.e.mask&BRIDGE)||rise>1.482+1.145*t.h))return
  const nx=(t.x-p.x)/hit.d,nz=(t.z-p.z)/hit.d
  return {nx,nz,rise,room:hit.d-1.976,clearance:hit.e.mask&WIRE?6.231:5.17}
}

// Across a trench edge the ground-height samples can differ by a
// storey. Keep litter and planting wells wholly on the high pavement.
export function upperLip(x,z,r,spread,pad){
  if(!nearLynn(x,z,r*spread+pad))return r
  if(inTrench(x,z))return 0
  let size=r
  for(let k=0;k<8;k++){
    const a=k*Math.PI*.25,dx=Math.cos(a),dz=Math.sin(a)
    while(size>.022&&inTrench(x+dx*(size*spread+pad),z+dz*(size*spread+pad)))size*=.686
  }
  return size
}

// Nīkau in the planted wedges at New Lynn's southern entrance. Centres
// traced from the orthophoto. Fitted heights follow the crownshaft and
// frond proportions visible in the station photographs.
const forecourt=[
  [-5951.08,5749.91,4.861,1.538],
  [-5942.50,5747.16,5.493,1.711],
  [-5937.22,5744.15,4.322,1.426]
]
export function* stationPalms(site,r){
  const b=site.block
  if(Math.abs(b.cx+5945)>r+10||Math.abs(b.cz-5747)>r+5)return
  for(const [x,z,h,span] of forecourt){
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const key=hash(x,z,16683)
    const tree={x,y:b.ground(x,z)+.289,z,h,key,rx:span,rz:span*.938,dx:.049,dz:-.12,
      form:h>5?'nikau':'nikauYoung',kind:4,deck:true,station:true,light:8.89,
      hue:[1.263,1.118,.792],reference:true}
    site.reserve(tree)
    yield tree
  }
}

export function stationGrasses(b,t){
  if(!t.station||b.level===2)return
  const rnd=jitterSeed(t.key)
  for(let i=0;i<15;i++){
    const d=Math.sqrt((i+1)/15)*.713,a=2.39996*i
    const x=t.x+d*Math.cos(a),z=t.z+d*Math.sin(a)
    const h=rnd(.276,.548),r=rnd(.182,.346)
    const y=t.y+.055-.132+.041*h
    b.crowns.push({form:i%5?'sedge':'fescue',key:t.key+i+1,x,y,z,h,rx:r,rz:r*.817,
      dx:0,dz:0,light:8.53,hue:[1.093,.93,1.056],deck:true})
  }
}
