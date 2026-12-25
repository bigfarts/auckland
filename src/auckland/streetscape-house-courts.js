// A surface in the private front garden does not imply a driveway,
// parking space, kerb crossing or any change to an existing entrance.
import driveSites from './streetscape-drive-court-data.js'
import {rebuiltSurfaces} from './streetscape-rebuilt-courts.js'
import aprons from './streetscape-shared-apron-data.js'
import links from './streetscape-step-link-data.js'
import interior from './streetscape-inner-court-data.js'
import pages from './streetscape-house-court-data.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'

export function houseSurfaceStamp(wall,road){
  let h=structureStamp(wall)
  for(const k of [wall[6],road?laneStamp(road):0])h=Math.imul(h^k,16777619)
  return h>>>0
}

// A shared apron depends on both participating houses. A single house
// can also have two converging approaches to one continuous surface.
export function sharedApronStamp(wall,road,other){
  let h=houseSurfaceStamp(wall,road)
  for(const v of [other[0],other[6],structureStamp(other)])h=Math.imul(h^v,16777619)
  return h>>>0
}

function decode(s,payload,allowPatio,shared=false){
  if(!payload)return empty
  const data=Uint8Array.from(atob(payload),c=>c.charCodeAt(0))
  const size=shared?32:28
  if(data.length%size)return empty
  const view=new DataView(data.buffer),out=[]
  for(let i=0;i+size<=data.length;i+=size){
    // Bind the wall and any mapped way. A clipped way may occur
    // more than once on its sheet. The full polyline distinguishes it.
    const signed=view.getInt32(i,true),id=Math.abs(signed),way=view.getUint32(i+4,true)
    const stamp=view.getUint32(i+8,true),walls=s.b.filter(r=>r[0]===id)
    if(walls.length!==1)continue
    let peer
    if(shared){
      const target=view.getUint32(i+28,true)
      const matches=target===id?walls:s.b.filter(r=>r[0]===target)
      if(matches.length!==1)continue
      peer=matches[0]
    }
    if(way){
      const streets=s.r.filter(r=>r[0]===way&&stamp===(shared?
        sharedApronStamp(walls[0],r,peer):houseSurfaceStamp(walls[0],r)))
      if(streets.length!==1)continue
    }else if(!allowPatio||houseSurfaceStamp(walls[0])!==stamp)continue
    const p=[]
    for(let j=0;j<8;j++)p.push(view.getInt16(i+12+j*2,true)*.1)
    const a=Math.min(p[0],p[2],p[4],p[6]),b=Math.min(p[1],p[3],p[5],p[7])
    const c=Math.max(p[0],p[2],p[4],p[6]),d=Math.max(p[1],p[3],p[5],p[7])
    const surface={a,b,c,d,p,id,way,chip:signed<0}
    if(shared)surface.peer=peer[0]
    out.push(surface)
  }
  return out
}

// The second survey covers steps with no modelled drive or walk. Its
// bounded patios can have no destination way. Decode once per sheet
// and use one list for both the terrain and plant clearances.
const cache=new WeakMap(),empty=[]
function courts(s){
  let all=cache.get(s)
  if(!all){
    const key=s.i+'_'+s.j
    const front=decode(s,pages[key],false),inner=decode(s,interior[key],true)
    const paths=decode(s,links[key],false)
    let list=!front.length?inner:inner.length?front.concat(inner):front
    if(paths.length)list=list.length?list.concat(paths):paths
    const common=decode(s,aprons[key],false,true)
    if(common.length)list=list.length?list.concat(common):common
    const rebuilt=rebuiltSurfaces(s,key)||empty
    if(rebuilt.length)list=list.length?list.concat(rebuilt):rebuilt
    const drives=rebuiltSurfaces(s,key,driveSites)||empty
    if(drives.length)list=list.length?list.concat(drives):drives
    all={front,inner,paths,common,rebuilt,drives,list}
    cache.set(s,all)
  }
  return all
}
export const houseCourts=s=>courts(s).front
export const innerCourts=s=>courts(s).inner
export const stepLinks=s=>courts(s).paths
export const rebuiltCourts=s=>courts(s).rebuilt
export const driveCourts=s=>courts(s).drives
export const sharedAprons=s=>courts(s).common

// A few inferred border plants would stand in the new concrete. Query
// this block only, leaving canopy returns and root locations untouched.
export function courtMargins(block,pad){
  const {cx,cz,size}=block,radius=size*.5+pad
  const cuts=[]
  for(const s of block.region.near(cx,cz,radius)){
    const x=cx-s.x,z=cz-s.z
    for(const {p,a,b,c,d} of courts(s).list){
      if(a>x+radius||c<x-radius||b>z+radius||d<z-radius)continue
      cuts.push(p.map((v,i)=>v+(i%2?s.z:s.x)))
    }
  }
  return cuts
}

// Interpolate between matching edges, keeping inferred control joints
// inside the exact rounded survey corners at every atlas resolution.
function seams(g,p,x,z,chip,joints){
  g.save()
  g.lineCap='butt'
  g.beginPath()
  if(joints){
    const {first,pitch,length}=joints
    for(let t=first;t<length;t+=pitch){
      const v=t/length,u=1-v
      g.moveTo(x+p[0]*u+p[2]*v,z+p[1]*u+p[3]*v)
      g.lineTo(x+p[6]*u+p[4]*v,z+p[7]*u+p[5]*v)
    }
  }else for(const [a,b,c,d] of [[0,2,6,4],[0,6,2,4]]){
    const span=Math.hypot(p[b]-p[a],p[b+1]-p[a+1])
    const count=Math.round(span/3.01)
    for(let i=1;i<count;i++){
      const t=i/count,u=1-t
      g.moveTo(x+p[a]*u+p[b]*t,z+p[a+1]*u+p[b+1]*t)
      g.lineTo(x+p[c]*u+p[d]*t,z+p[c+1]*u+p[d+1]*t)
    }
  }
  g.strokeStyle=chip?'#0bdb12':'#0bdb08'
  g.lineWidth=.047
  g.stroke()
  g.strokeStyle=chip?'#29db12':'#29db08'
  g.lineWidth=.016
  g.stroke()
  g.restore()
}

export function paintHouseCourts(g,tile,concrete,block,pad){
  const x=block?tile.x:0,z=block?tile.z:0
  const u=block?block.cx-x:0,v=block?block.cz-z:0
  const r=block?block.size*.5+pad:Infinity
  for(const {a,b,c,d,p,chip,joints} of courts(tile).list){
    if(a>u+r||c<u-r||b>v+r||d<v-r)continue
    g.beginPath()
    g.moveTo(x+p[0],z+p[1])
    for(let i=2;i<p.length;i+=2)g.lineTo(x+p[i],z+p[i+1])
    g.closePath()
    // Keep continuous colour where the mapped drive loses its joints.
    const flat=joints&&block&&block.level&&block.size>=120
    g.fillStyle=!block?(joints?.far??concrete):flat?joints.mask:chip?'#00db12':'#00db08'
    g.fill()
    if(block&&block.level<2&&!flat)seams(g,p,x,z,chip,joints)
  }
}
