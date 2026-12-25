// A broad private pad and a narrower public crossing may have different
// centre lines. Positions use the garage wall's normalised starting point,
// metres along the wall, metres outward and the slab's half-width.
// See scripts/auckland/laser-approaches.md for measured and inferred parts.
import {structureStamp,laneStamp} from './architecture-plan-stamp.js'
import {registeredElevation} from './architecture-band-plan.js'
import {hasEntry} from './architecture-entrances.js'
import {entryPositions} from './architecture-threshold.js'
import {sealDistance} from './road-footprint.js'
import {trunkInPath} from './vegetation-measured.js'
import {measuredSides} from './architecture-street-cladding.js'
import {aprons} from './architecture-apron-sites.js'

const plans=new Map([
  ...aprons,
  [-709709705086,{
    stamp:1169377407,road:475162961,lane:2823829573,
    front:2,door:2.13,garage:[2,-2.49,4.82],
    pad:[5.92,4.90,5.72],crossing:[1.36,3.96,9.4,1.89],link:[8.05,3.53]
  }],
  [-1106772411,{
    stamp:1039920808,road:460290607,lane:2092126189,
    front:4,door:2.85,garage:[4,-.715,4.47],
    pad:[2.85,9.09,2.32],crossing:[2.96,8.87,12.34,2.31],post:[5.55,6.81],
    platform:[590,717,91]
  }],
  [-886342454,{
    stamp:641706327,road:460290607,lane:2092126189,
    front:2,door:1.45,garage:[4,.054,4.82],
    pad:[3.02,7.77,2.70],crossing:[2.88,7.52,13.97,1.64],link:[.75,5.21],post:[-.56,7.72],
    platform:[310,473,95]
  }],
  [-886342453,{
    stamp:4224198091,road:460290607,lane:2092126189,
    front:4,door:-2.631,garage:[4,1.129,5.01],
    pad:[5.26,6.83,2.71],crossing:[4.05,6.58,13.46,1.54],link:[2.94,1.82],post:[2.10,8.01],
    platform:[4,249,126]
  }],
  [-1106772409,{
    stamp:1715976007,road:460290607,lane:2092126189,
    front:4,door:2.877,garage:[4,-.753,4.77],
    pad:[2.92,7.29,2.48],crossing:[2.79,6.99,12.04,2.39],post:[7.7,7.39],
    platform:[584,730,93]
  }],
  [-1424563938,{
    stamp:349147739,road:799082845,lane:1550516250,
    front:19,door:-2.15,garage:[17,.06,4.82],
    pad:[3.06,4.43,2.88],crossing:[3.08,4.05,10.62,1.56],link:[5.75,2.33],post:[6.54,5.51]
  }],
  [-886342452,{
    stamp:159503219,road:460290607,lane:2092126189,
    front:2,door:-2.02,garage:[4,.157,4.92],
    pad:[3.7,6.93,2.92],crossing:[4.17,6.61,13.39,1.48],link:[1.1,2.22],post:[2.32,8.51],
    extension:[-.25,1.76,6.86,1.13],platform:[6,253,141]
  }],
  [-1106729308,{
    stamp:3583339694,road:460290613,lane:289306121,
    front:5,door:-2.1,garage:[3,.52,4.52],
    pad:[3.86,10.03,2.43],crossing:[3.87,9.54,16.18,2.36],link:[6.04,4.6],post:[7.13,9.74]
  }],
  [-1106771052,{
    stamp:444559058,road:584509159,lane:2130348686,
    front:13,door:1.23,garage:[1,-.43,4.03],
    pad:[2.33,5.92,2.5],crossing:[1.64,5.47,12.28,2.09]
  }]
])

function point(e,s,d){
  return [e.x+s*e.nz+d*e.nx,e.z-s*e.nx+d*e.nz]
}
function opening(e,t,w){
  return {t,w,x:e.cx+t*e.nz,z:e.cz-t*e.nx,nx:e.nx,nz:e.nz}
}
function slab(world,id,e,s,d,end,half,joined,mouth){
  const [ax,az]=point(e,s,d)
  const [heel,r]=mouth??[s,half]
  const [bx,bz]=point(e,heel,end)
  const length=mouth?Math.hypot(bx-ax,bz-az):end-d
  if(!length||r<half)return
  const nx=mouth?(bx-ax)/length:e.nx,nz=mouth?(bz-az)/length:e.nz
  if(!joined){
    for(const t of [-r,0,r]){
      const gap=sealDistance(world,bx+nz*t,bz-nx*t,3)
      if(gap>-.06||gap< -1.55)return
    }
  }
  if(trunkInPath(ax,az,bx,bz,r,world))return
  for(let k=0;k<=length;k++){
    if(world.blocked(ax+nx*k,az+nz*k,r,m=>m.id!==id))return
  }
  const path={ax,az,bx,bz,half,drive:true,driveTone:1,fullPaving:true,joined,observed:true,slot:joined}
  if(mouth){
    // Measure the flare perpendicular to the crossing. A diagonal
    // mouth can have a different station from the footpath throat.
    path.kerbHalf=r
    path.kerbRun=length+sealDistance(world,bx,bz,3)
    if(path.kerbRun<=0)return
  }
  return path
}

// A lane in the map, an explicit entrance or a failed grade check must
// retain its existing geometry. Install the complete pair or neither.
export function slabEntry(world,m,lines,f){
  const p=plans.get(m.id)
  if(!p||hasEntry(m)||p.stamp!==structureStamp(m.r)||m.r[6]!==1||!f.door||f.court||f.wing||f.units||
    f.near?.road.id!==p.road||laneStamp(f.near.road.r)!==p.lane)return
  const [index,t,w]=p.garage,e=lines[index],front=lines[p.front]
  if(p.prior){
    // Keep subsequent observed openings and mapped drives. Only
    // replace the signed provisional layout, even on a parallel return.
    const [old,door,garage,width]=p.prior
    if(lines[old]!==f.front||Math.round(f.door.t*100)!==door||f.door.observed||
      measuredSides(m)||registeredElevation(m.r)||!front||!e||
      !!f.garage!==(garage!=null))return
    const dot=e.nx*front.nx+e.nz*front.nz
    if(p.crossStreet?Math.abs(dot)>.08||front!==f.front||p.side:dot<.99)return
    if(f.garage&&(!f.garage.inferred||Math.round(f.garage.t*100)!==garage||
      Math.round(f.garage.w*100)!==width))return
  }else if(front!==f.front){
    // Projecting rooms can hide the door from a longest-wall guess.
    // Only registered, forward-facing entrances can move off the
    // provisional garage side. Keep any previously measured opening.
    const faces=registeredElevation(m.r)?.faces
    if(!front||e!==f.front||!f.garage?.inferred||!faces?.[p.front]?.door||!faces[index]?.garage||
      e.nx*front.nx+e.nz*front.nz<.99)return
  }
  if(!e||Math.abs(t)+w*.5+.21>e.w*.5)return
  const {period,neighbours}=f
  const preferred=opening(front,p.door,f.door.w)
  const bay=opening(e,t,w)
  const fit=entryPositions(world,m,lines,front,preferred,e===front?bay:null,period,neighbours)
  if(fit.front!==front||!fit.door||Math.abs(fit.door.t-p.door)>.005)return
  const wing=e===front?fit:entryPositions(world,m,lines,e,null,bay,period,neighbours)
  if(wing.front!==e||!wing.garage||wing.garage.w!==w||Math.abs(wing.garage.t-t)>.005)return
  const [s,end,half]=p.pad
  const pad=slab(world,m.id,e,s,0,end,half,true)
  const crossing=slab(world,m.id,e,...p.crossing,false,p.mouth)
  if(!pad||!crossing||world.roadAt(pad.ax,pad.az,end,r=>r.k===21,true))return
  // A second crossing can meet the same street along a broad apron.
  // Both halves must independently reach the seal and clear the walk.
  const second=p.second&&slab(world,m.id,e,...p.second[0],false,p.second[1])
  if(p.second&&!second)return
  if(p.splay){
    // The diagonal join can put opposite corners of the throat at
    // different setbacks. All traced vertices must remain inside the
    // surveyed clearance. The last two are the garage-side corners.
    if(!p.mouth||p.taper||p.splay.length<4||
      p.splay.some(([u,v])=>Math.abs(u-s)>half||v<-.12||v>end))return
    pad.slab=p.splay.map(([u,v])=>point(e,u,v))
  }
  if(p.taper){
    // Clip the private pad to the lawn boundary on a diagonal drive.
    // Its narrow end must overlap both corners of the vehicle throat.
    const [l,r]=p.taper,[u,d,,h]=p.crossing
    if(l<s-half||r>s+half||l>u-h||r<u+h||d>=end)return
    pad.slab=[point(e,l,end),point(e,r,end),point(e,s+half,-.12),point(e,s-half,-.12)]
  }
  // A wider L-shaped apron can extend under the entry path. Only the
  // surveyed crossing connects to the kerb, so this leaves the grass
  // strip either side of the public leg unbroken.
  const extension=p.extension&&slab(world,m.id,e,...p.extension,true)
  if(p.extension&&!extension)return
  if(p.platform)fit.door.observed={platform:p.platform}
  if(p.shelter)fit.door.observed={canopy:p.shelter}
  if(p.terrace)fit.door.observed={terrace:p.terrace,sheltered:true}
  const link=p.link&&point(e,...p.link)
  if(link&&trunkInPath(fit.door.x,fit.door.z,...link,.57,world))return
  let branch
  if(p.branch){
    // A drive may join the private path before it reaches the street.
    // Keep one continuous door path and add only the transverse link.
    if(!link||p.turn)return
    const {x,z}=fit.door
    const dx=link[0]-x,dz=link[1]-z
    const [bx,bz]=point(e,...p.branch)
    const t=((bx-x)*dx+(bz-z)*dz)/(dx*dx+dz*dz)
    if(!(t>0&&t<1))return
    const ax=x+t*dx,az=z+t*dz
    if(trunkInPath(ax,az,bx,bz,.57,world))return
    branch={ax,az,bx,bz}
  }
  const turn=p.turn&&point(e,...p.turn)
  if(turn&&(!link||trunkInPath(...link,...turn,.57,world)))return
  // A named corner lot may open onto the other street. Keep the civic
  // address, but align the kerb, footway and boundary to the confirmed
  // crossing. Both signed roads must still exist and face the approach.
  const prior=p.side?f.near:null
  if(prior||p.crossStreet){
    const [id,stamp]=p.side??p.crossStreet
    const near=world.roadAt(e.cx,e.cz,23,r=>r.id===id&&laneStamp(r.r)===stamp,true)
    if(!near||(near.x-e.cx)*e.nx+(near.z-e.cz)*e.nz<near.road.half+1.5||
      Math.abs(near.road.tx*e.nx+near.road.tz*e.nz)>.295)return
    if(prior){
      const {road,x,z,side}=near
      const d=Math.sign(side)*road.half
      f.kerb={x:x+d*road.tz,z:z-d*road.tx}
      f.near=near
    }else{
      // With a perpendicular garage retain the entrance, name and
      // kerb of the original frontage. Only the car uses this road.
      if(id===p.road||!world.roadAt(crossing.bx,crossing.bz,1,r=>r.r===near.road.r))return
    }
  }
  if(wing!==fit){
    if(p.prior)wing.driveway=p.crossStreet?.[0]??f.near.road.id
    f.wing=wing
  }
  const post=p.post&&point(e,...p.post)
  Object.assign(f,fit,{slab:{pad,crossing,second,link,post,extension,prior,turn,branch,open:p.open,edge:p.edge}})
}

// Keep the yard and planting controls in the garage frame even
// when the pedestrian walk and letterbox face another street.
function apronEdge(f,profile){
  const e=f.wing?.front??f.front
  const {kind,col,height,runs,swing}=profile
  const walls=runs.map(([a,c,x,z,bays])=>{
    const [ax,az]=point(e,a,c),[bx,bz]=point(e,x,z)
    return {ax,az,bx,bz,kind,col,height,boards:{bays}}
  })
  let box
  if(profile.box){
    const [t,d,slot]=profile.box
    box=[...point(e,t,d),col,null,0,{tx:f.front.nz,tz:-f.front.nx,flat:true,slot}]
  }
  return {walls,swing,box,base:[e.x,e.z,e.nz,-e.nx]}
}

// Only the public leg can cut a kerb. Keep the broader pad in all the
// same paths used by terrain, planting, collisions and parked vehicles.
export function slabLinks(q){
  const {pad,crossing,second,link,extension}=q.f.slab
  const station=(x,z)=>(x-q.x)*q.tx+(z-q.z)*q.tz
  const p=q.foot
  q.drive={...crossing,t:station(crossing.ax,crossing.az)}
  if(second)q.paths.push({...second,t:station(second.ax,second.az)})
  q.paths.push({...pad,t:station(pad.bx,pad.bz)})
  if(extension)q.paths.push({...extension,t:station(extension.bx,extension.bz)})
  if(q.f.slab.edge)q.yard=apronEdge(q.f,q.f.slab.edge)
  else if(q.f.slab.open){
    // A surveyed open garden has no fence, but its plants are still
    // measured along the garage face rather than the public street.
    const e=q.f.wing?.front??q.f.front
    q.yard={walls:[],base:[e.x,e.z,e.nz,-e.nx]}
  }
  // Leave the planted strip clear of measured platforms even in a
  // worker which has not yet built the house mesh.
  const terrace=q.f.door.observed?.terrace
  if(terrace){
    const [l,r,depth]=terrace,e=q.f.front,u=(l+r)*.005
    const [ax,az]=point(e,u,0),[bx,bz]=point(e,u,depth*.01)
    q.paths.push({ax,az,bx,bz,half:(r-l)*.005,joined:true,drive:false,maskOnly:true,observed:true})
  }
  if(!p)return
  if(link){
    const [bx,bz]=link
    // The entrance walk joins the drive just past the last step.
    p.ax=q.entry?.x??p.ax
    p.az=q.entry?.z??p.az
    Object.assign(p,{bx,bz,t:station(bx,bz),joined:true,slot:true})
  }
  p.driveTone=1
  p.observed=true
  if(q.f.slab.branch){
    const a=q.f.slab.branch
    q.paths.push({...p,...a,t:station(a.bx,a.bz)})
  }
  if(q.f.slab.turn){
    const [bx,bz]=q.f.slab.turn
    // A short return follows the front of the house after the
    // stair, keeping the grass triangle beside a wide apron.
    q.paths.push({...p,ax:p.bx,az:p.bz,bx,bz,t:station(bx,bz)})
  }
}
