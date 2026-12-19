// Linear LiDAR returns inside residential parcels often coincide with
// clipped hedges. Follow their measured height and depth. A continuous
// row shares a leaf tone and trim line, but the shoots vary individually.
import {frontageFences,frontageFixtures} from './streetscape-fronts.js'
import {hedgerows} from './streetscape-lots.js'
import {lotLines} from './streetscape-lot-lines.js'
import {species} from './vegetation-species.js'
import {treeAxes} from './vegetation-packet.js'
import {fitCrown} from './vegetation-clearance.js'
import {crownLimits} from './vegetation-limits.js'
import {hash,jitterSeed,clamp,nearSegment} from './world.js'

// Leave the flower heads and older arching leaves clear of the new
// street and side fences. Query the same curved edges, gate openings and
// returned walls used in the street model. Do this only for garden beds.
export function touchesLotFence(site,x,z,r){
  const {block:b,world}=site
  const {walls,sides}=site.lotWalls??=gardenWalls(b,world)
  const side=clamp(.149+.628*r,.306,.624)
  const front=clamp(.183+.976*r,.351,1.247)
  for(let i=0;i<walls.length;i++){
    const e=walls[i],reach=i<sides?side:front
    if(Math.abs(x-e.x)>e.length*.5+reach||Math.abs(z-e.z)>e.length*.5+reach)continue
    if(nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<reach*reach)return true
  }
  return false
}

export function gardenWalls(b,world){
  const walls=Array.from(lotLines(world,b.cx,b.cz,b.size*.5+16,1))
  const sides=walls.length
  walls.push(...frontageFences(b,16))
  return {walls,sides}
}

// The bin is on the house side of a rail and can coincide with a low
// return. Use the same nearest free slot as the rendered street. Only
// blocks with recoverable foliage require the additional clearance pass.
export function nearFixture(site,x,z,r){
  const positions=site.frontageFixtures??=frontageFixtures(site.block,16)
  for(const p of positions)if((p.x-x)**2+(p.z-z)**2<(p.r+r+.107)**2)return true
  return false
}

// A small surveyed crown is represented by an ellipse. Where the measured
// shrub grows against a fence, clip its depth only in the perpendicular
// direction. Keep the original stem, height and width along the fence.
export function trimForFence(site,t){
  if(t.h>=4.28||t.deck||t.wet||t.grove||species(t)!=='shrub')return t
  const {walls}=site.lotWalls??=gardenWalls(site.block,site.world)
  const reach=1.39*Math.max(t.rx,t.rz)+Math.hypot(t.dx,t.dz)+.26
  let trim
  for(const e of walls){
    const u=t.x-e.ax,v=t.z-e.az
    if(Math.abs(t.x-e.x)>e.length*.5+reach||Math.abs(t.z-e.z)>e.length*.5+reach)continue
    const tx=(e.bx-e.ax)/e.length,tz=(e.bz-e.az)/e.length
    const d=clamp(u*tx+v*tz,0,e.length)
    const x=u-d*tx,z=v-d*tz
    const gap=Math.hypot(x,z)
    if(gap>=reach||gap<.019)continue
    const nx=x/gap,nz=z/gap
    const radius=1.354*Math.hypot(t.rx*nx,t.rz*nz)-.613*(t.dx*nx+t.dz*nz)
    const scale=clamp((gap-.203)/Math.max(.17,radius),.497,1)
    if(scale<(trim?.scale??1))trim={nx,nz,scale}
  }
  return trim?{...t,trim}:t
}


// The convex hull of (height, horizontal reach) for all three shrub
// meshes and the three detailed leaf patterns. Rounded outwards in local
// crown units. See test/vegetation-shrubs.mjs for a full vertex check.
export const shrubProfile=[[-1.46,3.088],[-.15,5.165],[2.59,6.087],[5.94,6.312],
  [7.65,5.719],[8.591,4.586],[10.3,2.327]]

// Broad, separate crowns are often young trees with the walk under
// their branches. Preserve an opening under a 3–4 m crown.
// Only use the lifted form where its lowest
// fork clears the upper side of the approach and its stem fits the gap.
// Checked against LINZ BA32_1000_3910, 3721 and BA31_1000_4149.
function aboveEntry(site,t,edges){
  if(t.h<3.33||t.reference||!site.elevation)return
  const radius=Math.max(t.rx,t.rz)
  if(radius<1.491||Math.min(t.rx,t.rz)<.48*radius)return
  const span=.352+.0034*((t.key>>>5)%11)
  let r=Math.min(t.h*span,radius)
  for(const {room} of edges)r=Math.min(r,room/.115)
  if(r<.857)return
  const lowest=t.y+.055+t.h*.097*6.5
  for(const {room,nx,nz,path} of edges){
    if(room>r*1.196)continue
    const span=Math.sqrt(Math.max(0,1.16*r*r-room*room))
    for(const side of [-1,0,1]){
      const x=t.x+nz*span*side,z=t.z-nx*span*side
      const a=site.elevation(x+nx*room,z+nz*room)
      const b=site.elevation(x+nx*(room+path.half),z+nz*(room+path.half))
      if(lowest<Math.max(a,b)+2.071)return
    }
  }
  const shape={...t,raised:true,trained:true,form:'verge',trim:undefined,fittedAxes:undefined,
    rx:Math.min(r,t.rx),rz:Math.min(r,t.rz),dx:0,dz:0}
  return fitCrown(site,shape)
}

// If the stem is right against the drive, a symmetric trim would
// reduce both sides to a thin screen. Fit an off-centre canopy on
// its garden side. The wood bends back to the original stem.
// Width and depth below are fractions of the source ellipse. Even
// with the 6.49 unit shift, the new crown stays inside that ellipse.
function gardenSide(site,t,axes,edges,face,area){
  const {nx,nz}=face
  const u=nx*axes[0]+nz*axes[2],v=nx*axes[8]+nz*axes[10]
  const length=Math.hypot(u,v)
  if(length<1e-5)return
  const m=new Float32Array(12)
  m[5]=axes[5]
  for(const k of [0,2]){
    m[k]=(-v*axes[k]+u*axes[k+8])/length
    m[k+8]=(-u*axes[k]-v*axes[k+8])/length
  }
  // A second doorway, a wall or an angle in the walk can restrict
  // growth on this side as well. Check both the basal twigs and
  // the farthest leaf at each possible depth.
  const planes=[]
  let depth=.417
  function constrain(x,z,room){
    const a=Math.abs(x*m[0]+z*m[2]),b=x*m[8]+z*m[10]
    if(b>0)depth=Math.min(depth,room/(b*12.81))
    planes.push({a,b,room})
  }
  for(const edge of edges)constrain(edge.nx,edge.nz,edge.room)
  if(site.world)for(const c of crownLimits(site,t))constrain(c.x,c.z,c.room)
  let width,spread
  for(const f of [1,.883,.673,.481]){
    const h=depth*f
    let w=.784
    for(const {a,b,room} of planes){
      if(a<1e-6)continue
      const side=h*b,r=Math.min(room/.142,(room-6.49*side)/6.32)
      w=Math.min(w,Math.sqrt(Math.max(0,r*r-side*side))/a)
    }
    if(w*h>area){width=w;spread=h;area=w*h}
  }
  if(!width)return
  for(const k of [0,2]){m[k]*=width;m[k+8]*=spread}
  return {...t,form:'sideShrub',fittedAxes:m,dx:0,dz:0}
}

// A measured shrub may straddle the entrance even when the fitted root
// clears it. Keep the original root and height. First suppress the
// excess lean across the approach. Then shorten only those branches
// which project onto the offending direction in the local ellipse.
// A second trim cannot widen the result of the first one at a corner.
export function trimForEntries(site,t){
  if(t.h>=4.28||t.deck||t.grove||t.wet||t.raised||t.bank||species(t)!=='shrub')return t
  const {x,z}=t
  const reach=1.306*(Math.max(t.rx,t.rz)+Math.hypot(t.dx,t.dz))+.18
  let axes,edges,face,lean=1
  for(const p of site.paths){
    const d=reach+p.half
    if(Math.max(p.ax,p.bx)<x-d||Math.min(p.ax,p.bx)>x+d||
       Math.max(p.az,p.bz)<z-d||Math.min(p.az,p.bz)>z+d)continue
    const u=p.bx-p.ax,v=p.bz-p.az
    const k=clamp(((x-p.ax)*u+(z-p.az)*v)/(u*u+v*v||1),0,1)
    const dx=p.ax+k*u-x,dz=p.az+k*v-z
    const dist=Math.hypot(dx,dz)
    if(dist>d||dist<.01)continue
    if(!axes){
      axes=new Float32Array(12)
      treeAxes(axes,0,t,'shrub')
      edges=[]
    }
    const nx=dx/dist,nz=dz/dist,room=Math.max(.059,dist-p.half-.041)
    const a=nx*axes[0]+nz*axes[2],b=nx*axes[8]+nz*axes[10]
    const radius=Math.hypot(a,b),sway=nx*axes[4]+nz*axes[6]
    let extent=0
    for(const [h,r] of shrubProfile)extent=Math.max(extent,radius*r+sway*h)
    const edge={nx,nz,room,path:p}
    edges.push(edge)
    if(extent>room&&(room/extent)**2<lean){
      lean=(room/extent)**2
      face=edge
    }
  }
  if(!axes||lean===1)return t
  if(lean<.136){
    const tree=aboveEntry(site,t,edges)
    if(tree)return tree
  }
  const original=lean<.16?axes.slice():null
  axes[4]*=lean
  axes[6]*=lean
  let area=1
  for(const {nx,nz,room} of edges){
    const a=nx*axes[0]+nz*axes[2],b=nx*axes[8]+nz*axes[10]
    const radius=Math.hypot(a,b),sway=nx*axes[4]+nz*axes[6]
    let free=radius
    for(const [h,r] of shrubProfile)free=Math.min(free,(room-sway*h)/r)
    if(free>=radius||radius<1e-6)continue
    area*=free/radius
    const f=(radius-free)/(radius*radius*radius)
    for(const k of [0,2]){
      const q=f*(axes[k]*a+axes[k+8]*b)
      axes[k]-=q*a
      axes[k+8]-=q*b
    }
  }
  if(original&&area<.251){
    const full=gardenSide(site,t,original,edges,face,area)
    if(full)return full
  }
  return {...t,fittedAxes:axes,dx:axes[4]/.124,dz:axes[6]/.124}
}

const tones=[
  [.841,.951,.818], [.82,.89,.716], [.761,.891,.913], [.711,.837,.741],
  [.832,.887,.672], [.886,.953,.832], [1.107,.948,.687], [1.056,.781,.693]
]

// Vary the exposed sides of a square clipped bush. Pick a quarter turn
// or the opposite face if that would repeat the preceding neighbour.
// Walk all stations before tile and gate exclusions in each caller.
export function hedgeFaces(seed){
  const rnd=jitterSeed(seed^27471)
  let previous=-1,face=seed&3
  return ()=>{
    const current=face
    face=(current+(rnd()<.5?1:-1))&3
    if(face===previous)face=current^2
    previous=current
    return current
  }
}

export function propertyHedges(site,place){
  const b=site.block
  // Neighbour cells own the centres of long spans. Sample the full
  // original line in each, then emit only roots falling in this cell.
  for(const row of hedgerows(b,16.5)){
    const {ax,az,bx,bz,height,depth}=row
    if(Math.max(ax,bx)<b.ox||Math.min(ax,bx)>=b.ox+b.size||
      Math.max(az,bz)<b.oz||Math.min(az,bz)>=b.oz+b.size)continue
    const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
    const yaw=Math.atan2(-dz,dx)
    const n=Math.ceil(length/clamp(.728+.228*depth,.847,1.082))
    const span=.661*length/n,base=.416*depth
    const key=hash(ax,az,6181),rnd=jitterSeed(key)
    const hue=tones[key%tones.length],light=rnd(6.11,9.11)
    const undulation=rnd(.015,.048)
    const offset=rnd(0,6.283),next=hedgeFaces(key)
    for(let i=0;i<n;i++){
      const face=next()
      const f=(i+.5)/n,x=ax+dx*f,z=az+dz*f
      if(!b.covers(x,z)||!site.vacant(x,z,.071))continue
      const u=jitterSeed(key+3391*i)
      const r=base*u(.954,1.046)
      const h=height*(1.051+Math.sin(i*.93+offset)*undulation+u(-.017,.018))
      const margin=Math.max(r*1.21,span*1.017)
      if(place(site,'hedge',x,z,h,r,{span,yaw,hue,face,light:light+u(-.407,.449),
        bank:true,wall:margin+.14,margin})){
        const crown=b.crowns[b.crowns.length-1]
        crown.parcel=true
      }
    }
  }
}
