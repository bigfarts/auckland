// Shared geometry for road-tagged and separately surveyed footpaths.
import {streetFootway,walkingOffset} from './streetscape-walkway.js'
import {walkSection,surveyedPortion,walkProfile} from './streetscape-sections.js'
import {returnPaths} from './streetscape-turns.js'
import {surveyedOffsets} from './streetscape-widths.js'
import commercial from './streetscape-berm-offsets.js'
import kerbWalks from './streetscape-kerb-walks.js'
import bermPaths from './streetscape-berm-paths.js'
import {shoulderWalks} from './streetscape-shoulder-sections.js'

const widths=new Map(bermPaths.map(([side,,width])=>[side,width*.01]))
for(const [side,,width] of surveyedOffsets)if(width)widths.set(side,width*.01)
// A caller can skip the usual inferred sidewalk beyond 3.92 m from
// the kerb. Measured berms may extend past that distance. Include the
// outer half-width and paths with individually surveyed bends.
const extended=new Set([...bermPaths,...surveyedOffsets]
  .filter(([,cm,width,points])=>points||cm+(width||169)*.5>392)
  .map(([side])=>Math.abs(side)))
export const extendedVerge=road=>extended.has(road.id)||!!(walkProfile(road,1)?.profile||walkProfile(road,-1)?.profile)
const centres=new Map([...bermPaths,...commercial,...kerbWalks,...surveyedOffsets])
export const sidePath=r=>(r.k===12||r.k===11||r.k===13)&&!(r.flags&6)
export const vehicleAccess=r=>(r.k===21||r.k===9&&(!r.name||r.flags&8))&&!(r.flags&6)
export const usableRoad=r=>r.k>=3&&r.k<=8&&!(r.flags&6)

// The planted berm can be on either side of a public sidewalk. Apply
// the surveyed kerb offset to the same OSM side in every renderer.
export function footwayOffset(road,sign){
  const k=road.k??road[1],id=road.id??road[0]
  if(k>=5)return walkProfile(road,sign)?.gap??(centres.get(id*sign)??223)*.01
  const bank=shoulderWalks[id*sign]
  if(!bank||(road.flags??road[4])!==bank.flags)return 1.27
  const width=road[2]??Math.round(road.w!=null?road.w*100:road.half*200)
  return bank.width===width?bank.gap*.01:1.27
}

// Concrete edges measured on either side of the centre. Unresolved
// widths retain the existing scale of the near and distant masks.
export function footwayWidth(road,sign,fallback=1.69){
  const fit=walkProfile(road,sign)
  if(fit?.profile)return fit.half*2
  return widths.get((road.id??road[0])*sign)||fallback
}

// Do not infer a circular footpath on the central island. Clockwise
// circulating traffic has its outer footway on the left. Explicit paths
// through larger islands are still drawn from the pedestrian layer.
export const footwaySides=flags=>flags>>8&(flags&64?(flags&8192?2:1):3)

// Some roads have both a separately surveyed path and a tagged footway
// on the road itself. Follow the same offset chords used in paving.stroke
// so neither the return at a bend nor an overlapping path gets fenced.
const verges=new WeakMap()
export function vergeLanes(road){
  const saved=verges.get(road)
  if(saved)return saved
  const side=footwaySides(road.flags)
  const lines=[]
  if(side&&usableRoad(road)){
    const p=road.r[7],i=road.vertex
    const turn=returnPaths(road.k,road.flags,road.half,p)
    if(turn){
      const x=road.bx-p[i]*.05,z=road.bz-p[i+1]*.05
      for(const a of turn.sections.get(i)||[])lines.push({
        ax:x+a.ax,az:z+a.az,bx:x+a.bx,bz:z+a.bz,half:a.half
      })
      verges.set(road,lines)
      return lines
    }
    const delta=j=>{
      const a=Math.max(0,j-2),c=Math.min(p.length-2,j+2)
      const dx=p[c]-p[a],dz=p[c+1]-p[a+1]
      const d=1/Math.max(.001,Math.hypot(dx,dz))
      return [dz*d,-dx*d]
    }
    const [ax,az]=delta(i-2),[bx,bz]=delta(i)
    for(const sign of [1,-1])if(side&(sign>0?1:2)){
      const gap=footwayOffset(road,sign)
      const section=walkSection(road,sign,gap)
      if(section){lines.push(...section.lines);continue}
      const offset=sign*(road.half+gap)
      lines.push({ax:road.ax+offset*ax,az:road.az+offset*az,
        bx:road.bx+offset*bx,bz:road.bz+offset*bz,half:footwayWidth(road,sign)*.5})
    }
  }
  verges.set(road,lines)
  return lines
}

// A registered sidewalk can sit several metres farther out than the
// default offset on a divided street. Intersect a normal through this
// entrance with the actual signed walk, keeping the stairs and their
// rails on the property side. Reject a transverse corner or cul-de-sac.
function pathDepth(x,z,road,sign,gap){
  if(!walkProfile(road,sign)?.profile?.has(road.vertex))return gap
  const {tx,tz}=road
  for(const {ax,az,bx,bz,half} of walkSection(road,sign,gap).lines){
    const u=bx-ax,v=bz-az,along=u*tx+v*tz
    if(Math.abs(along)<Math.hypot(u,v)*.84)continue
    const t=((x-ax)*tx+(z-az)*tz)/along
    if(t<0||t>1)continue
    const d=sign*((ax+t*u-x)*tz-(az+t*v-z)*tx)
    if(d>.38&&d<8.57)return d+Math.max(0,half-.845)
  }
  return gap
}

export function vergeDepth(region,x,z,road,sign){
  // x,z lie on the road edge. Use the actual, parallel footway where
  // available, otherwise derive the footpath centre from the side flags.
  const nx=sign*road.tz,nz=-sign*road.tx
  const gap=footwayOffset(road,sign)
  const t=(x-road.ax)*road.tx+(z-road.az)*road.tz
  const tagged=footwaySides(road.flags)&(sign<0?2:1)&&!surveyedPortion(road,sign,t,gap)?
    pathDepth(x,z,road,sign,gap):0
  // Broad plane-tree berms often separate the kerb from the walking
  // surface by over six metres. A distant return of a private path
  // or the approach to a corner is not a public street frontage.
  const p=region.roadAt(x+nx*2,z+nz*2,tagged?3:6.71,
    r=>sidePath(r)&&Math.abs(r.tx*road.tx+r.tz*road.tz)>.79,true)
  if(p){
    const d=(p.x-x)*nx+(p.z-z)*nz
    if(streetFootway(p.road)&&d> -1.07&&d<walkingOffset(p.road)&&
      Math.abs(p.road.tx*road.tx+p.road.tz*road.tz)>.906&&
      Math.abs((p.x-x)*road.tx+(p.z-z)*road.tz)<1.57)
      return Math.max(tagged,walkingOffset(p.road)+Math.max(0,p.road.half-.845))
    const wide=!tagged&&p.road.k!==13&&!(p.road.flags&8)&&d<8.57&&
      Math.abs((p.x-x)*road.tx+(p.z-z)*road.tz)<1.485
    if(d>.38&&(d<4.9||wide))return Math.max(tagged,d+Math.max(0,p.road.half-.845))
  }
  return tagged
}
