// Decimetric lot boundaries. Primary parcels identify the alignment,
// not the location or owner of a real fence. The pack contains only
// candidate spans and short setback guides. Decode bins on first use.
import {groundAt} from './streetscape-height.js'
import {serviceRailAt} from './terrain-service-ridges.js'
import {aoteaParcel} from './terrain-parking.js'
import {schoolOpening} from './architecture-riverhead-ground.js'
import {marketOpening} from './market-paving.js'
import {druryParcel} from './station-drury-site.js'
import coats from './streetscape-lot-caps.js'
import profiles from './streetscape-profile-data.js'
import crossings from './streetscape-apron-data.js'
import pads from './streetscape-pad-data.js'
import laser from './streetscape-laser-data.js'
import {laserRuns} from './streetscape-laser-runs.js'
import {clearDivisions} from './streetscape-open.js'
import {gardenEdges} from './streetscape-edges.js'
import sideBands from './streetscape-side-bands.js'

// Each record selects one observed run on a street-facing parcel line.
// Fit several runs to one line without closing the gaps in between.
// Station endpoints are decimetres, height is in steps of four cm.
function measuredSides(s){
  const packed=sideBands[s.i+'_'+s.j]
  if(!packed)return
  const raw=atob(packed),out=new Map(),data=s.parcels
  if(raw.length%6!==4)return
  const expected=raw.charCodeAt(0)|raw.charCodeAt(1)<<8|raw.charCodeAt(2)<<16|raw.charCodeAt(3)<<24
  let stamp=2166136261
  for(let i=4;i<raw.length;i+=6){
    const k=(raw.charCodeAt(i)|raw.charCodeAt(i+1)<<8)*10
    if(k+10>data.length||data[k+8]!==1||data[k+9]!==0)return
    for(let j=k;j<k+10;j++)stamp=Math.imul(stamp^data[j],16777619)
    const value=raw.charCodeAt(i+2)|raw.charCodeAt(i+3)<<8|raw.charCodeAt(i+4)<<16|raw.charCodeAt(i+5)<<24
    const a=(value&1023)*.1,b=(value>>10&1023)*.1,h=(value>>20&63)*.04
    if(b<=a||h<.5||h>2.3)return
    if(!out.has(k))out.set(k,[])
    out.get(k).push({a,b,h,pale:!!(value&1<<26)})
  }
  if(stamp===expected)return out
}

// Positive deltas select particular ten-byte survey chords. Check their
// endpoints and flags as a group, before attaching any of the observations.
// The optional high bytes are two stations, in eighths of a metre.
function frontageProfiles(s,source){
  const packed=source[s.i+'_'+s.j]
  if(!packed)return
  const raw=atob(packed),out=new Map(),data=s.parcels
  const expected=raw.charCodeAt(0)|raw.charCodeAt(1)<<8|raw.charCodeAt(2)<<16|raw.charCodeAt(3)<<24
  let cursor=4,k=-10,stamp=2166136261
  while(cursor<raw.length){
    let delta=0,n=0,value
    do{
      value=raw.charCodeAt(cursor++)
      if(!Number.isFinite(value)||n>21)return
      delta|=(value&127)<<n
      n+=7
    }while(value&128)
    k+=(delta>>>1)*10
    if(delta<2||k+10>data.length||data[k+8]!==1||data[k+9]!==0)return
    for(let i=k;i<k+10;i++)stamp=Math.imul(stamp^data[i],16777619)
    let hint=raw.charCodeAt(cursor++)
    if(delta&1)hint|=raw.charCodeAt(cursor++)<<8|raw.charCodeAt(cursor++)<<16
    out.set(k,hint)
  }
  if(cursor===raw.length&&stamp===expected)return out
}

// Traces are in the same order as the crossing stations. Check both
// the guide packet above and the precise opening positions before use.
function measuredRuns(s,aprons){
  if(!aprons)return
  const key=s.i+'_'+s.j
  if(!pads[key])return
  const packed=atob(crossings[key]),raw=atob(pads[key])
  if(raw.length!==4+aprons.size*2)return
  const expected=raw.charCodeAt(0)|raw.charCodeAt(1)<<8|raw.charCodeAt(2)<<16|raw.charCodeAt(3)<<24
  let stamp=2166136261
  for(let i=0;i<packed.length;i++)stamp=Math.imul(stamp^packed.charCodeAt(i),16777619)
  if(stamp!==expected)return
  const runs=new Map()
  let at=4
  for(const i of aprons.keys()){
    runs.set(i,raw.charCodeAt(at)|raw.charCodeAt(at+1)<<8)
    at+=2
  }
  return runs
}

// Strong pale ridges verified on both sides of the parcel guide.
// Keep their 4 cm height code separate from the main screen flag so
// they can refine a garden wall without creating new access barriers.
function paleCaps(s,records){
  const packed=coats[s.i+'_'+s.j]
  if(!packed)return
  const raw=atob(packed),result=new Map()
  for(let j=0;j+3<raw.length;j+=4){
    const k=(raw.charCodeAt(j)+256*raw.charCodeAt(j+1))*10
    if(s.parcels[k+8]!==1)continue
    const check=records.getInt16(k,true)+13*records.getInt16(k+2,true)+
      3*records.getInt16(k+4,true)+29*records.getInt16(k+6,true)
    if((check&255)===raw.charCodeAt(j+2))result.set(k,raw.charCodeAt(j+3))
  }
  return result
}

const index=new WeakMap()
function bins(s){
  if(index.has(s))return index.get(s)
  const bytes=s.parcels
  const records=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const caps=paleCaps(s,records),hints=frontageProfiles(s,profiles),aprons=frontageProfiles(s,crossings)
  const crests=frontageProfiles(s,laser),runs=measuredRuns(s,aprons)
  const sides=measuredSides(s),edges=gardenEdges(s)?.guides
  const cells=new Map(),runs3d=laserRuns(s)
  const clear=clearDivisions(s),curves=clearDivisions(s,true)
  for(let i=0;i+9<bytes.length;i+=10){
    const ax=s.x+records.getInt16(i,true)*.05,az=s.z+records.getInt16(i+2,true)*.05
    const bx=s.x+records.getInt16(i+4,true)*.05,bz=s.z+records.getInt16(i+6,true)*.05
    const x=(ax+bx)*.5,z=(az+bz)*.5
    const k=bytes[i+8],code=bytes[i+9]
    if(k===2&&!code&&s.i===-12&&s.j===-10&&schoolOpening(s,records,i))continue
    if(k===2&&!code&&s.i===0&&s.j===-2&&marketOpening(s,records,i))continue
    if(k===2&&s.i===0&&s.j===-1&&aoteaParcel(x,z))continue
    if(s.i===14&&s.j===23&&druryParcel(x,z,k,ax,az))continue
    // Waikohanga House has a solid white parapet and handrail either
    // side of its footbridge. These two parcel returns coincide with
    // that wall and would make a second barrier across its open gate.
    if(s.i===1&&s.j===-1&&(
      k===2&&Math.abs(x-1557.075)<.03&&Math.abs(z+140.45)<.03||
      k>=16&&Math.abs(x-1567.85)<.03&&Math.abs(z+151.8)<.03))continue
    const height=k===1?(code>>2)*.04:code*.0125,join=k===1?code&3:0
    const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
    const id=Math.floor(x/60)*65536+Math.floor(z/60)
    if(!cells.has(id))cells.set(id,[[],[],[]])
    const p={x,z,ax,az,bx,bz,k,height,join,length,tx:dx/length,tz:dz/length,
      depth:k>=16?(k-16)*.1:0}
    if(k===1&&caps?.has(i))p.coping=caps.get(i)
    else if(k===1&&hints?.has(i))p.frontHint=hints.get(i)
    else if(k===1&&crests?.has(i))p.crest=crests.get(i)
    else if(k===1&&edges?.has(i))p.profile=edges.get(i)
    if(k===1&&sides?.has(i))p.sideBands=sides.get(i)
    if(k===1&&aprons?.has(i)){
      p.apron=aprons.get(i)
      p.trace=runs?.get(i)
    }
    if(k===2&&clear?.has(i))p.clear=clear.get(i)
    if(k===1&&join&&curves?.has(i))p.curve=curves.get(i)
    const correction=runs3d?.get(i)
    if(correction){
      // Keep frontage guides for routing. A measured hedge occupies
      // the planting layer, separate from the guide on the same line.
      if(k===1)cells.get(id)[0].push(p)
      for(const line of correction){
        const cell=Math.floor(line.x/60)*65536+Math.floor(line.z/60)
        if(!cells.has(cell))cells.set(cell,[[],[],[]])
        cells.get(cell)[line.k>=16?2:1].push(line)
      }
    }else cells.get(id)[k===1?0:k>=16?2:1].push(p)
  }
  index.set(s,cells)
  return cells
}

export function* lotLines(world,x,z,r,type){
  const left=x-r,right=x+r,north=z-r,south=z+r
  for(const s of world.near(x,z,r)){
    if(!s.parcels)continue
    const cells=bins(s)
    for(let i=Math.floor(left/60);i<=Math.floor(right/60);i++){
      for(let j=Math.floor(north/60);j<=Math.floor(south/60);j++){
        const list=cells.get(i*65536+j)?.[type]
        if(!list)continue
        for(const e of list)if(e.x>=left&&e.x<right&&e.z>=north&&e.z<south)yield e
      }
    }
  }
}

// Project the house axis to the street-facing boundary, keeping the
// walkway and porch clear. Strongly oblique and corner sites fall back
// to the survey frontage unless their actual frontage is unambiguous.
// Continue only at explicitly linked endpoints. A curved street edge
// may consist of many short chords. Adjacent properties on the same
// curve must stop at the boundary, even when the next chord is tangent.
function guide(world,x,z,tx,tz,nx,nz,e,a,c){
  const A=[a,(e.ax-x)*nx+(e.az-z)*nz]
  const B=[c,(e.bx-x)*nx+(e.bz-z)*nz]
  const outline=a<c?[A,B]:[B,A]
  if(!e.join)return outline
  if(e.curve)outline.curves=[e]
  const seen=new Set([e])
  for(const dir of [-1,1]){
    let p=e,j=dir<0?a<c?1:2:a<c?2:1
    for(let i=0;i<9&&p.join&j;i++){
      const X=j===1?p.ax:p.bx,Z=j===1?p.az:p.bz
      const last=dir<0?outline[0]:outline.at(-1)
      if(Math.abs(last[0])>17)break
      let next
      for(const q of lotLines(world,X,Z,26,0)){
        if(!q.join||seen.has(q))continue
        const start=q.join&1&&Math.abs(q.ax-X)<.005&&Math.abs(q.az-Z)<.005
        const end=q.join&2&&Math.abs(q.bx-X)<.005&&Math.abs(q.bz-Z)<.005
        if(!start&&!end)continue
        const u=(start?q.bx:q.ax)-x,v=(start?q.bz:q.az)-z
        const t=u*tx+v*tz,d=u*nx+v*nz
        if((t-last[0])*dir<.579*q.length||d<.36||d>11.926)continue
        next=[t,d]
        p=q
        j=start?2:1
        break
      }
      if(!next)break
      seen.add(p)
      if(p.curve)(outline.curves??=[]).push(p)
      if(dir<0)outline.unshift(next)
      else outline.push(next)
    }
  }
  return outline
}

export function lotFront(world,x,z,tx,tz,nx,nz,path,depth,nominal){
  let candidate,score=Infinity
  for(const e of lotLines(world,x,z,36,0)){
    if(Math.abs(e.tx*tx+e.tz*tz)<.941)continue
    const a=(e.ax-x)*tx+(e.az-z)*tz,b=(e.bx-x)*tx+(e.bz-z)*tz
    if(Math.min(a,b)>0||Math.max(a,b)<0)continue
    const t=-a/(b-a)
    const d=(e.ax+e.tx*t*e.length-x)*nx+(e.az+e.tz*t*e.length-z)*nz
    if(d<1.27||d<path+.817||d>depth-.638||Math.abs(d-nominal)>3.46)continue
    if(d>8.54){
      // A wide grass berm can put a front title nine or ten metres
      // back from the seal. Only extend the search behind a surveyed
      // public walk on this side, with both lines parallel to the road.
      if(d>11||d-path<1.16||d-path>3.2||Math.abs(e.tx*tx+e.tz*tz)<.985||
        !world.roadAt(x+nx*path,z+nz*path,1.266,r=>r.k===12&&
          !(r.flags&6)&&Math.abs(r.tx*tx+r.tz*tz)>.955,true))continue
    }
    const cost=Math.abs(d-nominal)
    if(cost>=score)continue
    const outline=guide(world,x,z,tx,tz,nx,nz,e,a,b)
    const left=outline[0][0],right=outline.at(-1)[0]
    if(left>-.48||right<.48||right-left<4.32)continue
    candidate={left,right,d,outline,guide:e}
    score=cost
  }
  return candidate
}

export function localEdge(b,x,z,tx,tz){
  const rail=b&&serviceRailAt(x,z,tx,tz,b.region)
  const ground=rail&&(b.level===0||rail.median&&b.level===1)
    ?(t,d=0)=>groundAt(b,x+tx*t-tz*d,z+tz*t+tx*d)+.132
    :(t,d=0)=>b.ground(x+tx*t-tz*d,z+tz*t+tx*d)+.132
  const distance=(a,c)=>(a-x)*tx+(c-z)*tz
  const normal=(a,c)=>-(a-x)*tz+(c-z)*tx
  const edge={x,z,tx,tz,yaw:Math.atan2(-tz,tx),ground,distance,normal}
  if(rail?.median)edge.median=rail
  return edge
}

export function freeIntervals(e,lo,hi){
  let free=[[lo,hi]]
  function cut(a,c){
    if(a>=hi||c<=lo)return
    const next=[]
    for(const [u,v] of free){
      if(a>=v||c<=u)next.push([u,v])
      else{
        if(a-u>.265)next.push([u,a])
        if(v-c>.265)next.push([c,v])
      }
    }
    free=next
  }
  function avoid(line,half){
    // At a measured median the two nominal carriageway buffers can
    // overlap across the grass. Continue to cut for every crossing.
    if(e.median&&(line.id===e.median.road||line.id===e.median.lane))return
    const {ax,az,bx,bz}=line
    const d=e.normal(ax,az),f=e.normal(bx,bz)
    if(d>half&&f>half||d< -half&&f< -half)return
    const a=e.distance(ax,az),c=e.distance(bx,bz)
    if(Math.min(a,c)>hi+half||Math.max(a,c)<lo-half)return
    // Intersect the two offset edges and their circular end caps. A
    // projected centre clipped to the end of a long, nearly parallel
    // footpath can otherwise erase fences an entire block away.
    let left=Infinity,right=-Infinity
    function cap(u,v){
      if(Math.abs(v)>half)return
      const r=Math.sqrt(half*half-v*v)
      left=Math.min(left,u-r)
      right=Math.max(right,u+r)
    }
    cap(a,d)
    cap(c,f)
    const dx=c-a,dz=f-d
    if(Math.abs(dz)>.000001){
      const r=half/Math.hypot(dx,dz)
      for(const side of [-1,1]){
        const t=-(d+side*dx*r)/dz
        if(t<0||t>1)continue
        const u=a+dx*t-side*dz*r
        left=Math.min(left,u)
        right=Math.max(right,u)
      }
    }
    if(right>left)cut(left,right)
  }
  return {cut,avoid,result:()=>free}
}
