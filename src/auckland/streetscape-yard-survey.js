// Yard controls in the same U,W metres as the registered wall survey.
// W points inward on the first elevation. On older parcels a matching
// ring and datum are required before using the independent control frame.
// See scripts/auckland/yard-survey.md for elevation and return evidence.
import {bandSurvey} from './architecture-band-plan.js'
import {structureStamp} from './architecture-plan-stamp.js'
import {sealDistance} from './road-footprint.js'

const concrete=1,aggregate=2,tar=3
// About thirteen horizontal courses over the screen, with flush
// uprights. The angled white fence has level, pointed pickets.
const louvres={pitch:.092,open:.257,flush:true}
const pales={pitch:.117,level:true,head:0}
// The crossing starts at the inner end of the apron. Its second point
// supplies a heading toward the street, not an inferred kerb location.
// Additional strips and fence runs share that frame and may turn corners.
const surveys=new Map([
  [-156254832326,{
    stamp:1904963482,road:30860571,gate:[-1.63,-2.87],
    crossing:[-1.63,-.47,-1.87,-6.6,1.76,concrete],
    // Side shutter W .48–5.43. The public cut serves one broad court
    // and the straight passage behind it. Do not cut once per branch.
    drives:[[-5.64,-2.49,-5.64,19.61,1.824,concrete],
      [-2.04,-2.42,-2.04,5.51,1.954,concrete]],
    walk:[[-4.89,7.29,.68]],
    side:[[5.27,-.072,5.27,-1.72,.618,aggregate],[5.41,-1.67,-.58,-1.67,.536,aggregate]],
    clear:[-5.35,6.08],
    walls:[[-7.68,-2.74,-3.65,-2.78,'slat',1.27,0xac9064,louvres],
      [.49,-2.91,7.42,-2.97,'slat',1.26,0xa58961,louvres],
      [-7.75,4.89,-7.72,7.91,'timber',1.477,0x847262],
      [-3.04,5.58,-.68,5.58,'skirt',16.98,0xa4865d],
      [-3.04,6.29,-3.04,5.58,'skirt',16.98,0xa4865d]],
    box:[.225,-2.79,0x302e29,.457]
  }],
  [-156254765136,{
    stamp:2307541600,road:814224708,gate:[-1.6,-1.47],
    crossing:[8.35,10.27,8.44,-6.7,1.58,concrete],
    // Recessed side stair and black rail on the narrow private path.
    walk:[[-2.69,3.34,.548],[-2.64,.04,.54],[-1.65,-1.04,.529],[-1.54,-4.72,.534]],
    walls:[[-.91,-.79,6.17,-.8,'basalt',.396,0x595857],
      [6.17,-.8,6.21,2.44,'basalt',.308,0x595857],
      [-4.83,-.89,-2.61,-.89,'steel',1.029,0x302f2e]]
  }],
  [3728257,{
    stamp:3069086527,road:814224708,gate:[8.42,-13.21],
    crossing:[5.46,-8.7,9.91,-15.44,1.676,aggregate],
    drives:[[4.59,-1.11,4.59,-7.62,3.849,aggregate],
      [4.48,-5.65,6.46,-9.81,2.086,aggregate]],
    walk:[[2.05,-1.82,.616]],
    walls:[[-2.11,-5.03,6.57,-14.44,'picket',.779,0xe2e1d5,pales],
      [10.3,-11.78,12.49,-11.02,'picket',.872,0xe2e1d5,pales]],
    box:[6.69,-14.12,0x345846]
  }],
  [3728274,{
    stamp:177170010,road:35156381,gate:[15.61,4.46],
    crossing:[9.83,4.27,20.63,4.43,1.827,concrete],
    drives:[[9.11,.83,9.11,7.23,2.391,concrete],
      [8.55,6.62,8.55,10.73,1.092,concrete]],
    walk:[[8.34,1.26,.532]],
    walls:[[2.06,-2.02,11.53,-.511,'slat',.912,0x817362]]
  }],
  [3728301,{
    stamp:3374611201,road:814224708,gate:[6.55,-19.97],
    base:[-9105.95,-561.45,.9938876,-.1103965],
    crossing:[6.52,-10.22,6.51,-24.31,1.238,tar],
    grass:[3.36,12.12,.756],
    drives:[[4.92,-9.41,4.92,-.34,2.828,tar],
      [5.81,-8.95,6.55,-12.41,1.25,tar]]
  }],
  [3728302,{
    stamp:1303436213,road:814224708,gate:[-5.84,-23.31],
    base:[-9119.55,-563.3,.9938876,-.1103965],
    crossing:[-5.89,-3.44,-5.8,-26.21,1.207,aggregate],
    grass:[.514,10.71,.817]
  }],
  [3728310,{
    stamp:1314846987,road:35156381,gate:[-12.23,3.65],
    base:[-9067.65,-512.45,.9938876,-.1103965],
    crossing:[-5.49,3.16,-17.69,3.86,1.427,tar],
    walk:[[-2.73,3.31,.54],[-5.84,3.24,.565]],
    walls:[[-12.24,5.4,-12.18,10.81,'mesh',1.009],
      [-12.18,10.81,-11.3,11.88,'mesh',1.009],
      [-11.3,11.88,-7.48,14.4,'mesh',1.009],
      [-7.48,14.4,-3.33,15.76,'mesh',1.009]]
  }]
])

// Do not use a nearby continuation or an arbitrary road centreline.
// Walk along the photographed apron to the first signed seal transition,
// allowing for a cropped cul-de-sac and the revised kerb on later sheets.
function meetStreet(world,drive){
  const {ax,az,bx,bz}=drive,dx=bx-ax,dz=bz-az
  const span=Math.hypot(dx,dz),ux=dx/span,uz=dz/span
  let along=0
  for(let i=0;i<24&&along<span+9;i++){
    const x=ax+ux*along,z=az+uz*along
    const gap=sealDistance(world,x,z,6)
    if(gap<.036){
      if(along<1.31)return false
      drive.bx=x+ux*.54
      drive.bz=z+uz*.54
      return sealDistance(world,drive.bx,drive.bz,1)<-.125
    }
    along+=Math.max(.059,gap)
  }
  return false
}

export function surveyedYard(world,m,f){
  const q=surveys.get(m.id)
  if(!q||!f?.door||!f.front||m.r[6]!==1||m.s.i!==-8||m.s.j!==-1||structureStamp(m.r)!==q.stamp)return
  const base=q.base??bandSurvey(m.r)?.sections?.base
  if(!base)return
  const [x,z,c,s]=base
  const xy=(u,w)=>[x+u*c+w*s,z+u*s-w*c]
  if(q.clear&&world.blocked(...xy(...q.clear),.52))return
  const segment=(a,h,d,k)=>{
    const [ax,az]=xy(a,h),[bx,bz]=xy(d,k)
    return {ax,az,bx,bz}
  }
  const run=([a,h,d,k,half,driveTone])=>({...segment(a,h,d,k),half,driveTone,
    observed:true,drive:true,joined:true,slot:true,fullPaving:true})
  const drive=run(q.crossing)
  if(!meetStreet(world,drive))return
  const road=world.roadAt(drive.bx,drive.bz,15,r=>r.id===q.road,true)?.road
  if(!road||!(road.flags&128)||road.flags&80)return
  drive.joined=false
  drive.yard=m.id
  if(q.grass)drive.grassCentre=q.grass
  const paths=[drive]
  for(const row of q.drives||[])paths.push({...run(row),deck:true})
  for(const row of q.side||[])paths.push({...run(row),drive:false})
  let foot
  if(q.walk){
    let {x:ax,z:az}=f.door
    for(const [u,w,half] of q.walk){
      const [bx,bz]=xy(u,w)
      const path={ax,az,bx,bz,half,driveTone:concrete,observed:true,joined:true}
      paths.push(path)
      foot??=path
      ax=bx;az=bz
    }
  }
  const [X,Z]=xy(...q.gate)
  const len=Math.hypot(drive.ax-drive.bx,drive.az-drive.bz)
  const nx=(drive.ax-drive.bx)/len,nz=(drive.az-drive.bz)/len
  const rim=(X-drive.bx)*nx+(Z-drive.bz)*nz
  const depth=rim+(f.door.x-X)*nx+(f.door.z-Z)*nz
  for(const p of paths)p.t=(p.bz-Z)*nx-(p.bx-X)*nz
  const walls=(q.walls||[]).map(([a,h,d,k,kind,height,col,boards])=>({...segment(a,h,d,k),kind,height,col,boards}))
  const box=q.box&&[...xy(q.box[0],q.box[1]),q.box[2],q.box[3]]
  return {m,f,drive,foot,paths,road,x:X-nx*rim,z:Z-nz*rim,tx:-nz,tz:nx,nx,nz,
    path:0,rim,depth,yard:{walls,box}}
}

// Existing parcel centres are in 25 mm units. Recheck both endpoints,
// unmeasured status and the matched yard before replacing any part of a
// divider. Keep the rear span where the observed frontage ends.
const replaced=new Map([
  [-3093089505111,[3728257,177,-193,-7,7]],
  [-3091965431562,[3728257,151,-214,-4.65,7]],
  [-3063326725374,[-156254765136,23,206,-6,6]],
  [-3057328871062,[3728301,58,530,-3.72,14]],
  [-3051649783788,[-156254832326,99,-12,-3,3]],
  [-3055969914044,[3728274,504,-148,-.603,14]]
])

export function yardPartition(paths,key,p,gaps){
  const a=replaced.get(key)
  if(a&&p.k===2&&!p.height&&Math.round((p.bx-p.ax)*20)===a[1]&&Math.round((p.bz-p.az)*20)===a[2]&&
    paths.some(row=>row.yard===a[0]))gaps.cut(a[3],a[4])
}
