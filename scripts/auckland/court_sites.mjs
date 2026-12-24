// Resolve actual public entrances on small retail blocks, including
// inset walks. Keep this independent of any compiled court polygons.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {surveyedCourt} from '../../src/auckland/architecture-shop-rows.js'
import {streetEntrances} from '../../src/auckland/architecture-lobby-entry.js'
import {insideArcade} from '../../src/auckland/architecture-walk.js'
import {forecourts} from '../../src/auckland/streetscape-access.js'
import {roadLayers} from '../../src/auckland/paving.js'
import {lotLines} from '../../src/auckland/streetscape-lot-lines.js'
import {within,nearSegment} from '../../src/auckland/world.js'
import {measuredStems,usableStem} from '../../src/auckland/vegetation-measured.js'
import {onPad} from './shop_sites.mjs'

const coordinate=(e,u,v)=>[e.cx+e.nz*u+e.nx*v,e.cz-e.nx*u+e.nz*v]
function bound(points,x,z,f){
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  for(let i=0;i<points.length;i+=2){
    left=Math.min(left,x+points[i]*f);right=Math.max(right,x+points[i]*f)
    top=Math.min(top,z+points[i+1]*f);bottom=Math.max(bottom,z+points[i+1]*f)
  }
  return {left,right,top,bottom}
}
const near=(p,x,z)=>x>=p.left&&x<=p.right&&z>=p.top&&z<=p.bottom
const edge=(p,x,z)=>near(p,x,z)&&within(p.p,x-p.x,z-p.z,.1)&&!p.holes?.some(h=>within(h,x-p.x,z-p.z,.1))
const onExisting=(p,x,z)=>p.path?near(p,x,z)&&within(p.path,x,z):onPad(p,x,z)
const groundWay=e=>!(e.flags&6)&&e.k>=3&&(e.k<=14||e.k===17||e.k===21)
const blocks=(world,x,z,id)=>world.blocked(x,z,.14,q=>q.id!==id&&!insideArcade(q,x,z,.14,world))
const doorCheck=[.24,.82,1.48]
export function* customerSites(keys,select=null){
  const {world,area}=district()
  const done=new Set()
  for(const [i,j] of keys){
    area(i*1200+600,j*1200+600,775)
    const tiles=new Map()
    function tile(x,z){
      const a=Math.floor(x/60),c=Math.floor(z/60),k=a*65536+c
      if(tiles.has(k))return tiles.get(k)
      const b=new District(world,a*60,c*60,60,0,1)
      const areas=roadLayers(b,3).areas.filter(p=>p.k!==8)
      const pads=[...forecourts(world,b.cx,b.cz,35)].filter(p=>!p.court&&!p.passage)
      for(const p of areas)Object.assign(p,bound(p.p,p.x,p.z,.1))
      const layer={areas,pads:pads.map(p=>{
        if(!p.points)return p
        const path=p.points.flat()
        return {path,...bound(path,0,0,1)}
      })}
      tiles.set(k,layer)
      return layer
    }
    const covered=(x,z)=>{
      const {pads,areas}=tile(x,z)
      return pads.some(p=>onExisting(p,x,z))||areas.some(p=>edge(p,x,z))||!!world.roadAt(x,z,.015,groundWay)
    }
    for(const m of world.houses(i*1200+600,j*1200+600,600,!!select)){
      const id=m.id
      if(select&&!select.has(id)||m.r[6]!==4&&m.r[6]!==5||done.has(id))continue
      done.add(id)
      const faces=new Map()
      for(const d of streetEntrances(world,m)){
        if(!faces.has(d.e))faces.set(d.e,[])
        faces.get(d.e).push(d)
      }
      for(const [e,doors] of faces){
        const missing=doors.filter(d=>doorCheck.some(v=>{
          const [x,z]=coordinate(e,d.t,v)
          return !covered(x,z)&&!blocks(world,x,z,id)
        }))
        yield {id,world,m,e,doors,missing,tile,covered}
      }
    }
  }
}

// Sample the true coordinate system of a wall, not a distant road
// bearing. Registration uses the centreline of the final display door.
const barrier=1,walk=2,sealed=4,road=8,existing=16,planting=32
function grid({world,m,id,e,doors,missing,tile}){
  const step=.3
  const l=Math.max(-e.w*.5,Math.min(...missing.map(d=>d.unit.t-.5*d.unit.w)))
  const r=Math.min(e.w*.5,Math.max(...missing.map(d=>d.unit.t+.5*d.unit.w)))
  const left=Math.floor((l-1.3)/step)*step
  const cols=Math.ceil((r+1.3-left)/step)+1,rows=52
  const mask=new Uint8Array(cols*rows)
  const {cx,cz,nx,nz}=e
  const reach=e.w*.5+20
  const trees=[]
  for(const p of measuredStems(cx,cz,reach)){
    if(usableStem(p,world))trees.push([p.x,p.z,.46+Math.min(.814,.171+.067*Math.max(p.rx,p.rz))])
  }
  for(const p of world.trees(cx,cz,reach)){
    if(p.h>2.23)trees.push([p.x,p.z,Math.min(1.58,.76+.092*Math.max(p.rx,p.rz))])
  }
  const cuts=[]
  for(const kind of [1,2])for(const p of lotLines(world,cx,cz,reach+27,kind)){
    if(nearSegment(cx,cz,p.ax,p.az,p.bx,p.bz)>reach*reach)continue
    cuts.push([p.ax,p.az,p.bx,p.bz,p.k,p.depth*.5])
  }
  for(let i=0;i<cols;i++){
    const u=left+step*i
    let y0,previous
    for(let j=0;j<rows;j++){
      const v=j*step
      const x=cx+nz*u+nx*v,z=cz-nx*u+nz*v
      const offset=j*cols+i
      const y=world.terrain(x,z)
      if(j===0)y0=previous=y
      if(trees.some(([a,c,d])=>(x-a)**2+(z-c)**2<d*d)){
        mask[offset]=barrier|planting
        break
      }
      if(j>0&&(Math.abs(y-previous)>.128||Math.abs(y-y0)>.494+.144*v||blocks(world,x,z,id))){
        mask[offset]=barrier
        break
      }
      previous=y
      const {areas,pads}=tile(x,z)
      if(areas.some(p=>edge(p,x,z)))mask[offset]|=sealed
      if(pads.some(p=>onExisting(p,x,z)))mask[offset]|=existing
      const way=world.roadAt(x,z,.045,groundWay)
      if(!way)continue
      const k=way.road.k
      if(k>=10&&k!==21)mask[offset]|=walk
      else if(k>=9)mask[offset]|=sealed
      else if(way.d<=way.road.half+.034)mask[offset]|=road
    }
  }
  return {id,origin:[cx,cz,nx,nz],w:e.w,l,r,rows,cols,step,left,
    doors:missing.map(d=>[d.t,d.w,d.unit.t,d.unit.w]),cuts,
    mask:Buffer.from(mask).toString('base64')}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const keys=JSON.parse(readFileSync(0,'utf8'))
  let n=0,missing=0,count=0
  for(const f of customerSites(keys)){
    // A surveyed shop row already has a dedicated sheltered walk and
    // parking interface. Do not pour an additional automatic court.
    if(surveyedCourt(f.m.r))continue
    n+=f.doors.length
    if(!f.missing.length)continue
    missing+=f.missing.length
    count++
    console.log(JSON.stringify(grid(f)))
  }
  console.error({n,missing,count})
}
