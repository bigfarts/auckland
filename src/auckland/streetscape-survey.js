import {hockeyPanels} from './streetscape-hockey-paths.js'
import {coveredMonument} from './monument-sites.js'
import {savageLine} from './savage-plan.js'
import {northbridgeFrontage} from './architecture-northbridge-grounds.js'
// The AT inventory stores a record per board. OSM has separate rows for
// fixtures. Group once per survey sheet, keeping the measured coordinates
// for ownership even when a verge adjustment puts a post in the next block.
import {fenceRecord} from './streetscape-fence-record.js'
import {hockeyRuns} from './streetscape-hockey-stops.js'
import {loadingFence} from './architecture-loader-plan.js'
import {streetNodes} from './intersection.js'
import {usableRoad} from './streetscape-access.js'
import {reservedSpace} from './streetscape-bays.js'
import {stopDistance} from './traffic-controls.js'
import {fanOut} from './streetscape-splitters.js'
import {bridgeCoordinate,flare} from './crossing.js'
export {stopDistance}

const index=new WeakMap()
// BusService points remain stable across survey-sheet evictions. A
// point is shared by marking, furniture, and sign-clearance passes.
const stopPoints=new WeakMap()
export function stopPoint(p){
  if(!stopPoints.has(p))stopPoints.set(p,{x:p.x,z:p.z,k:3,h:0,code:p.code,name:p.name,school:!!p.school,note:p.code+'|'+p.name})
  return stopPoints.get(p)
}
const stride=60
// The 117 AT/OSM observations on the Harbour Bridge are already
// represented on the deck by harbour-fittings.lampSites. Match those
// surveyed parapet bands, leaving lower streets by both abutments alone.
export function harbourLamp(x,z){
  if(x< -666||x>137||z< -3781||z> -2315)return false
  const [s,r]=bridgeCoordinate(x,z)
  return s>=0&&s<1597.32&&Math.abs(Math.abs(r)-16.917-flare(s,Math.sign(r)))<2.11
}
function cellMap(sheet){
  if(index.has(sheet))return index.get(sheet)
  const cells=new Map(),posts=new Map()
  const {x:ox,z:oz}=sheet
  function cell(x,z){
    const key=Math.floor(x/stride)*32768+Math.floor(z/stride)
    if(!cells.has(key))cells.set(key,{posts:[],points:[],lines:[]})
    return cells.get(key)
  }
  for(const [u,v,code,note] of sheet.s){
    const x=ox+u/10,z=oz+v/10
    const key=u*32768+v
    if(!posts.has(key)){
      const item={x,z,boards:[]}
      cell(x,z).posts.push(item)
      posts.set(key,item)
    }
    posts.get(key).boards.push({code,note})
  }
  for(const [k,u,v,h,note,fixture] of sheet.p){
    if(k===11)continue
    const x=ox+u/10,z=oz+v/10
    if(k===4&&harbourLamp(x,z))continue
    const point={x,z,k,h:h/10,note}
    if(fixture)point.fixture=fixture
    cell(x,z).points.push(point)
  }
  const frontage=sheet.i===0&&sheet.j===-6?northbridgeFrontage(sheet):null
  const runs=hockeyRuns(sheet)
  for(const [k,h,spec,source,sags] of frontage?.lines||sheet.l){
    const pitch=runs?.get(source),path=pitch?.path||source
    if(k!==4&&k!==5&&k!==6&&k!==7&&k!==8&&k!==10&&k!==14&&k!==15)continue
    if(savageLine(sheet,path))continue
    let record=frontage?.tint.get(source)??fenceRecord(k,source,ox,oz)
    if(!record&&k===4&&!h&&!spec&&sheet.i===1&&sheet.j===-2)record=loadingFence(sheet,path)
    const panel=runs&&!pitch&&!record&&k===4&&!h&&!spec&&hockeyPanels(sheet,path)
    for(let i=2;i<path.length;i+=2){
      const ax=ox+path[i-2]/10,az=oz+path[i-1]/10
      const bx=ox+path[i]/10,bz=oz+path[i+1]/10
      const dx=bx-ax,dz=bz-az
      const length=Math.hypot(dx,dz)
      if(length<.05)continue
      const segment={k,h:h/10,spec,record,ax,az,bx,bz,length,tx:dx/length,tz:dz/length}
      if(pitch){
        segment.spec='wire_mesh'
        segment.stop=pitch.ends.get(i)
        segment.h=segment.stop?.height??1.08
      }else if(panel&&i>panel[1]*2&&i<=panel[2]*2){
        segment.spec='wire_mesh'
        segment.h=panel[3]
      }
      if(sags)segment.sags=sags
      const minX=Math.max(ox,Math.min(ax,bx)),maxX=Math.min(ox+1200-.001,Math.max(ax,bx))
      const minZ=Math.max(oz,Math.min(az,bz)),maxZ=Math.min(oz+1200-.001,Math.max(az,bz))
      for(let a=Math.floor(minX/stride);a<=Math.floor(maxX/stride);a++)
        for(let c=Math.floor(minZ/stride);c<=Math.floor(maxZ/stride);c++)
          cell(a*stride,c*stride).lines.push(segment)
    }
  }
  index.set(sheet,cells)
  return cells
}

export function closest(items,x,z,range,match){
  let best=range*range,hit
  for(const p of items){
    const d=(x-p.x)**2+(z-p.z)**2
    if(d<best&&(!match||match(p))){best=d;hit=p}
  }
  return hit
}

// Distribution line vertices coincide with mapped supports, while
// underground cables in the same line layer have no pole at either end.
export function support(region,x,z){
  for(const s of region.near(x,z,.022)){
    const cell=cellMap(s).get(Math.floor(x/stride)*32768+Math.floor(z/stride))
    if(!cell)continue
    for(const p of cell.points)if((p.k===15||p.k===16)&&
      Math.abs(x-p.x)<.027&&Math.abs(z-p.z)<.027)return {p,lines:cell.lines}
  }
}

// Kerbside restrictions are evaluated at the candidate parking position.
// Signs on the opposite side of the centreline should not empty both bays.
export function isRestricted(region,x,z,road){
  if(road.flags&4096||reservedSpace(x,z))return true
  const {ax,az,tx,tz}=road
  const side=Math.sign((x-ax)*tz-(z-az)*tx)
  const same=p=>((p.x-ax)*tz-(p.z-az)*tx)*side>0&&
    Math.abs((p.x-x)*tz-(p.z-z)*tx)<5.8
  const distance=p=>Math.abs((p.x-x)*tx+(p.z-z)*tz)
  if(region.transport){
    // At the flag the bus's front door is at the head of the box.
    // Keep the 15 m box and space to pull in and leave the stop clear.
    const travel=road.flags&1?(road.flags&8192?-1:1):side
    for(const p of region.transport.stops(x,z,30)){
      const along=((p.x-x)*tx+(p.z-z)*tz)*travel
      if(along<29.5&&along>-9.5&&same(p))return true
    }
  }
  for(const s of region.near(x,z,19)){
    const cells=cellMap(s)
    for(let i=Math.floor((x-19)/stride);i<=Math.floor((x+19)/stride);i++)
      for(let j=Math.floor((z-19)/stride);j<=Math.floor((z+19)/stride);j++){
        const list=cells.get(i*32768+j)
        if(!list)continue
        for(const p of list.points){
          if(!region.transport&&p.k===3&&same(p)&&distance(p)<17)return true
          if(p.k===2||p.k===1||p.k===21){
            const d=p.note==='zebra'?15:5
            if((p.x-x)**2+(p.z-z)**2<d*d)return true
          }
        }
        for(const p of list.posts){
          if(!same(p))continue
          const d=distance(p)
          for(const {code} of p.boards){
            if(code==='PW 65'&&d<15)return true
            if((code==='RG 35'||/^RP\s*[1235](?:\.|$)/.test(code))&&d<8)return true
          }
        }
      }
  }
  return false
}

export function survey(b,pad=27){
  const {cx,cz,region}=b,r=b.size*.5+pad
  const posts=[],points=[],lines=new Set()
  const inBox=p=>Math.abs(cx-p.x)<=r&&Math.abs(cz-p.z)<=r
  if(region.transport)for(const p of region.transport.stops(cx,cz,r*Math.SQRT2))
    if(inBox(p))points.push(stopPoint(p))
  if(region.transport?.parkingMeters)for(const p of region.transport.parkingMeters.at(cx,cz,r*Math.SQRT2))
    if(inBox(p))points.push(p)
  for(const s of region.near(cx,cz,r)){
    const cells=cellMap(s)
    for(let i=Math.floor((cx-r)/stride);i<=Math.floor((cx+r)/stride);i++)
      for(let j=Math.floor((cz-r)/stride);j<=Math.floor((cz+r)/stride);j++){
        const list=cells.get(i*32768+j)
        if(!list)continue
        for(const p of list.posts)if(inBox(p))posts.push(p)
        for(const p of list.points)if((p.k!==3||!region.transport)&&inBox(p))points.push(p)
        for(const e of list.lines)lines.add(e)
      }
  }
  // Linear features overlap where survey sheets meet. Quantised endpoint
  // coordinates are identical for the overlapping spans.
  let segments=[...lines]
  if(Math.floor((cx-r)/1200)!==Math.floor((cx+r)/1200)||Math.floor((cz-r)/1200)!==Math.floor((cz+r)/1200)){
    const ids=new Set()
    segments=segments.filter(({k,ax,az,bx,bz})=>{
      // Quantise back to survey units so that floating point sums
      // on opposite sides of the origin have identical keys.
      const key=k+':'+Math.round(ax*10)+':'+Math.round(az*10)+':'+Math.round(bx*10)+':'+Math.round(bz*10)
      if(ids.has(key))return false
      ids.add(key)
      return true
    })
  }
  return {posts,points,lines:segments}
}

// Move a surveyed post clear of the modelled carriageway where its inferred
// width is slightly wider than the actual sealed surface. A second road can
// encroach on the same post at a corner.
export function verge(b,p,clear=.46,maxShift=5.2){
  const world=b.region
  let {x,z}=p
  const place=world.roadAt(x,z,13,usableRoad)
  if(!place)return
  let a=place
  for(let j=0;j<4&&a&&a.d<a.road.half+clear;j++){
    const {road,d,side}=a
    const move=road.half+clear-d
    const sign=Math.sign(side)||1
    x+=move*(d>.05?(x-a.x)/d:sign*road.tz)
    z+=move*(d>.05?(z-a.z)/d:-sign*road.tx)
    a=world.roadAt(x,z,clear-.01,usableRoad)
  }
  if(Math.hypot(x-p.x,z-p.z)>maxShift||a&&a.d<a.road.half+clear-.025)return
  const {road,side}=place
  const sign=Math.sign(side)||1
  const travel=road.flags&1?(road.flags&8192?-1:1):sign
  const nx=road.tz*sign,nz=-road.tx*sign
  return {x,z,nx,nz,tx:road.tx*travel,tz:road.tz*travel,road,sign}
}

export function unsuitable(b,x,z,margin=.19,include=null){
  // The museum court has its own benches, lamp standards and steps.
  if(x>2435&&x<2524&&z>365&&z<435)return true
  if(coveredMonument(x,z,margin))return true
  const w=b.region
  if(w.blocked(x,z,margin,include))return true
  const h=b.ground(x,z)
  // Ground furniture is not mounted to bridge decks or moorings.
  if(h<-.18)return true
  return w.motorways?.obscures(x,z,h,0,margin+.36)
}

export const stopCode=c=>c==='RG 5'||c==='RG 6'||c==='RG 6R'
export const bladeCode=c=>c.startsWith('G-SN')
export const isIsland=c=>c==='RG 17'||c==='RG 17.1'||c==='RG 34'||c==='RG 34.1'||c==='PW 5'

// A control post usually sits upstream of the intersection on the near
// (left) kerb. In a T junction the centreline closest to that point is
// often the *through* road. Match to left-hand approaches first instead.
export function controlAt(p,nodes){
  const stop=p.boards.some(a=>a.code==='RG 5')
  const ring=p.boards.some(a=>a.code==='RG 6R')
  // Several observations of the same pole can straddle the matching
  // radius of two approaches. Prefer a surveyed hold/yield on that arm
  // before deciding by distance. Do not paint both arms for one pole.
  if(p.sources?.length>1){
    let preferred,cost=Infinity
    for(const source of p.sources){
      if(!source.boards.some(a=>stopCode(a.code)))continue
      const hit=controlAt(source,nodes)
      if(!hit)continue
      const e=hit.e
      const rank=stop?e.hold:ring?e.circle:e.yield
      const score=hit.score+(rank?0:e.yieldTo?150:300)
      if(score<cost){preferred=hit;cost=score}
    }
    return preferred
  }
  let best=146,found
  for(const j of nodes){
    if(!j.branch||j.gate||Math.abs(p.x-j.x)>29||Math.abs(p.z-j.z)>29)continue
    if(!stop&&!ring&&fanOut(j)&&!j.in.some(e=>e.yield))continue
    const dx=p.x-j.x,dz=p.z-j.z
    const controlled=stop&&j.in.some(e=>e.hold&&!e.internal)
    for(const e of j.in){
      if(e.flags&70||e.over||e.internal)continue
      if(ring!==!!e.circle)continue
      if(controlled&&!e.hold||!stop&&e.hold)continue
      const back=-dx*e.tx-dz*e.tz
      const side=dx*e.tz-dz*e.tx
      const distance=e.circle?e.limit-2.973:stopDistance(e,j)
      // A board recorded on the opposite kerb can be a repeater
      // for this same approach. Compare both edges before choosing
      // a different road simply because its centreline passes closer.
      if(back<.16||back>distance+14.51||Math.abs(side)>e.width*.5+8.72)continue
      // The end of a channelised slip lane can fall several metres
      // behind its first warning panel. A closer through road without
      // a surveyed control is a weaker match than a mapped limit line.
      const priority=stop&&e.hold||!stop&&e.yield?0:e.yieldTo?3.8:e.axis?8:!stop&&e.k<=4?59:22
      const score=((back-distance-1.772)*.831)**2+(Math.abs(side)-e.width*.5-.702)**2+
        priority+(side<0?16:0)+(back<distance-2.52?6.2:0)
      if(score<best){
        found={j,e,back,side,distance,score}
        best=score
      }
    }
  }
  return found
}

// Shared by paving and the upright signs. Keep isolated signal and stop
// nodes, which are often a few metres away from the actual branch.
export function junctions(b,pad=41){
  const nodes=[]
  for(const j of streetNodes(b,pad))nodes.push(j)
  return nodes
}
