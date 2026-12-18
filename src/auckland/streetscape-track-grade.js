import {tracks} from './streetscape-tracks-data.js'
import {stationGrade} from './station-terrain.js'
import {formationCut,separatedRail} from './terrain-formation.js'
import {junctionGrade,nearJunctionCut} from './terrain-trench.js'
import {tamakiGrade} from './terrain-tamaki.js'
import {sealDistance} from './road-footprint.js'
import {nearLynn,inTrench,lynnLocal} from './streetscape-lynn.js'

// The survey cache indexes only sheets that actually contain a track.
// Each encoded run repeats the full end segments across a sheet seam so
// a worker can build either side without waiting for its neighbour.
export const BRIDGE=1,TUNNEL=2,TRAM=4,SERVICE=8,WIRE=16,CROSSOVER=32,COVER=64,DUAL=128
const key=(x,z)=>Math.floor(x/20)*32768+Math.floor(z/20)
const unit=t=>t<0?0:t>1?1:t
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
export function trackIndex(s){
  if(!s)return null
  if(s.trackIndex!==undefined)return s.trackIndex
  return s.trackIndex=decodeTrack(s,0,true)
}

// The skyline worker needs the measured centre lines only. Its first
// pass searches neighbouring sheets for bridge spans without indexing
// every level track in an unused 20 m grid.
export function trackSections(s,required=0){
  return decodeTrack(s,required,false)?.sections
}
function decodeTrack(s,required,indexed){
  const value=tracks[s.i+'_'+s.j]
  if(!value)return null
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(value):Uint8Array.from(atob(value),c=>c.charCodeAt(0))
  const data=new DataView(bytes.buffer)
  const grid=indexed?new Map():null,sections=[]
  let off=0
  while(off<bytes.length){
    const id=data.getUint32(off,true),mask=data.getUint8(off+4)
    const count=data.getUint16(off+5,true)
    let u=data.getUint32(off+7,true)*.001
    off+=11
    if(required&&!(mask&required)){off+=8*count;continue}
    let a
    for(let i=0;i<count;i++,off+=8){
      const x=s.x+data.getInt16(off,true)*.05,z=s.z+data.getInt16(off+2,true)*.05
      const y=data.getInt16(off+4,true)*.01,r=data.getInt16(off+6,true)*.0001
      const b={x,z,y,nx:Math.cos(r),nz:Math.sin(r),u}
      if(a){
        const dx=x-a.x,dz=z-a.z,len=Math.hypot(dx,dz)
        if(len<.021)continue
        b.u=u+=len
        const e={id,mask,a,b,dx,dz,len,scale:1/(len*len)}
        sections.push(e)
        if(grid)for(let i=Math.floor((Math.min(x,a.x)-7)/20);i<=Math.floor((Math.max(x,a.x)+7)/20);i++){
          for(let j=Math.floor((Math.min(z,a.z)-7)/20);j<=Math.floor((Math.max(z,a.z)+7)/20);j++){
            const k=i*32768+j
            if(!grid.has(k))grid.set(k,[])
            grid.get(k).push(e)
          }
        }
      }
      a=b
    }
  }
  return {grid,sections}
}

export function trackPoint({a,b},t){
  const nx=mix(a.nx,b.nx,t),nz=mix(a.nz,b.nz,t)
  const f=1/Math.max(.2,Math.hypot(nx,nz))
  return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),u:mix(a.u,b.u,t),nx:nx*f,nz:nz*f}
}

// A nearby overhead deck or underground railway is not a surface
// obstruction. Expose a distance test for catenary and planting sites.
export function trackNear(world,x,z,r=2,y=null,ignore=null){
  const index=trackIndex(world.at(x,z))
  const list=index?.grid.get(key(x,z))
  if(!list)return null
  let best=r*r,chosen=null,t=0
  for(const e of list){
    if(e===ignore||e.mask&TUNNEL)continue
    const u=x-e.a.x,v=z-e.a.z
    const f=unit((u*e.dx+v*e.dz)*e.scale)
    const d=(u-e.dx*f)**2+(v-e.dz*f)**2
    if(d>=best||y!=null&&Math.abs(y-mix(e.a.y,e.b.y,f))>2)continue
    best=d;chosen=e;t=f
  }
  return chosen?{e:chosen,t,d:Math.sqrt(best)}:null
}

// A track section can touch hundreds of grade vertices in one
// worker. Filter the existing 40 m road bucket once per 10 m cell,
// preserving all ways which can lower the 2.77 m distance cap. The
// weak key releases the index with its source survey sheet.
const walkEdges=new WeakMap()
function crossingPaths(world,x,z){
  const s=world.at(x,z)
  if(!s)return []
  let cells=walkEdges.get(s)
  if(!cells)walkEdges.set(s,cells=new Map())
  const i=Math.floor((x-s.x)/10),j=Math.floor((z-s.z)/10),k=i*120+j
  let paths=cells.get(k)
  if(paths)return paths
  paths=[]
  const l=s.x+i*10,t=s.z+j*10
  for(const e of world.segments(x,z)){
    if(e.flags&6||e.k<10||e.k>14&&e.k!==17&&e.k!==21)continue
    const r=e.half+2.771
    if(Math.min(e.ax,e.bx)>l+10+r||Math.max(e.ax,e.bx)<l-r||
      Math.min(e.az,e.bz)>t+10+r||Math.max(e.az,e.bz)<t-r)continue
    paths.push(e)
  }
  cells.set(k,paths)
  return paths
}

// A bare-earth grid on a sloping embankment rolls up over the outside
// rail. Register the formation to the continuous vertical profile near
// the running rails. Larger differences are crossings at another level,
// not a reason to excavate through a road.
export function crossingDistance(world,x,z){
  if(separatedRail(x,z))return 5
  let best=sealDistance(world,x,z,2.77)
  if(best<=-.2)return best
  for(const e of crossingPaths(world,x,z)){
    const u=x-e.ax,v=z-e.az
    const t=Math.max(0,Math.min(e.len,e.tx*u+e.tz*v))
    const d=Math.hypot(u-e.tx*t,v-e.tz*t)-e.half
    if(d<best)best=d
  }
  return best
}

// Actual OSM road and foot crossings interrupt the ballast profile,
// never the rails. A 306 mm change over a smooth 38.4 m development
// limits the additional grade to 1.2%. Equal values at the edges of
// adjacent blocks also let moving bogies sample this same surface.
const approaches=new WeakMap()
function crossingPoints(world,s){
  let map=approaches.get(s)
  if(map)return map
  map=new Map()
  for(const [k,ax,az] of s.p){
    if(k!==19)continue
    const x=s.x+ax*.1,z=s.z+az*.1
    const rail=trackNear(world,x,z,1.24)
    if(!rail||rail.e.mask&(BRIDGE|TRAM))continue
    const lane=world.roadAt(x,z,1.78,r=>r.k>=2&&r.k<=17&&!(r.flags&6),true)
    const p=trackPoint(rail.e,rail.t)
    const r=lane?.road
    const cos=r?Math.abs(r.tx*p.nx+r.tz*p.nz):1
    const span=r?Math.min(28.46,(r.half+(r.k>=10?.85:1.78))/Math.max(cos,.327)):3.16
    const point={x,z,span,y:p.y}
    const reach=span+38.53
    for(let i=Math.floor((x-reach)/20);i<=Math.floor((x+reach)/20);i++){
      for(let j=Math.floor((z-reach)/20);j<=Math.floor((z+reach)/20);j++){
        const k=i*32768+j
        if(!map.has(k))map.set(k,[])
        map.get(k).push(point)
      }
    }
  }
  approaches.set(s,map)
  return map
}
export function railLift(world,x,z,y){
  const id=key(x,z)
  let d=38.4
  for(const s of world.near(x,z,67.06)){
    const list=crossingPoints(world,s).get(id)
    if(!list)continue
    for(const p of list){
      if(Math.abs(y-p.y)>3.425)continue
      d=Math.min(d,Math.hypot(x-p.x,z-p.z)-p.span)
    }
  }
  return d>=38.4?.328:.022+.306*ease(d/38.4)
}

export function trackGrade(world,sheet,x,z,h){
  const index=trackIndex(sheet)
  if(index)h=stationGrade(x,z,h)
  if(sheet?.i===2&&sheet.j===-1)h=tamakiGrade(x,z,h)
  const list=index?.grid.get(key(x,z))
  if(!list||nearLynn(x,z)&&inTrench(x,z)&&lynnLocal(x,z)[0]<390)return h
  if(nearJunctionCut(x,z)){
    const floor=junctionGrade(list,x,z)
    if(floor!==undefined)return floor
  }
  let best=4.58**2,y=h,cut=0
  for(const e of list){
    if(e.mask&(BRIDGE|TUNNEL|TRAM|COVER))continue
    const u=x-e.a.x,v=z-e.a.z
    const f=unit((u*e.dx+v*e.dz)*e.scale)
    const d=(u-e.dx*f)**2+(v-e.dz*f)**2
    if(d>=best)continue
    const q=mix(e.a.y,e.b.y,f)
    const open=h>=q-.19?formationCut(e.id,z):0
    if(d>=(2.73+open*1.85)**2||!open&&Math.abs(q-h)>.77)continue
    best=d;y=q;cut=open
  }
  if(best>=4.58**2)return h
  const contact=Math.max(cut,ease((.77-Math.abs(h-y))/.355))
  const d=crossingDistance(world,x,z)
  const lift=railLift(world,x,z,y)
  let low=y-.158*ease((d-.14)/2.22)
  if(lift<.32799){
    // The footpath's visible plane is already 132 mm above the raw
    // ground. Lower its base to keep the railhead in both surfaces.
    const side=sealDistance(world,x,z,3.854)
    const pavement=y-.132*ease((side+.517)/2.052)
    const ballast=y+lift-.409
    const transition=Math.min(ease((d-.324)/1.816),ease((side-1.73)/1.802))
    low=mix(low,mix(pavement,ballast,transition),ease((.328-lift)/.141))
  }
  return mix(h,low,ease((2.73+1.85*cut-Math.sqrt(best))/(1.27+.97*cut))*contact)
}

export function trackMask(g,b){
  const index=trackIndex(b.region.at(b.cx,b.cz))
  if(!index)return
  const r=b.size*.5+4
  g.save()
  g.strokeStyle='#005600'
  g.lineWidth=3.41
  g.beginPath()
  for(const {a,b:end,mask} of index.sections){
    if(mask&(BRIDGE|TUNNEL|TRAM|COVER))continue
    if(a.x<b.cx-r&&end.x<b.cx-r||a.x>b.cx+r&&end.x>b.cx+r||
       a.z<b.cz-r&&end.z<b.cz-r||a.z>b.cz+r&&end.z>b.cz+r)continue
    const x=(a.x+end.x)*.5,z=(a.z+end.z)*.5
    if(Math.abs(b.ground(x,z)-(a.y+end.y)*.5)>1.53)continue
    g.moveTo(a.x,a.z)
    g.lineTo(end.x,end.z)
  }
  g.stroke()
  g.restore()
}
