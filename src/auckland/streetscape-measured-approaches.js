// LINZ Auckland 2024 7.5 cm orthophoto BA31 1000 2946. The wide
// entrance winds around a tree and terminates in a paved courtyard.
// Points run from the street inward, with half-width on each leg.
// The last segment meets an inferred stair to the modelled threshold.
import {sealDistance} from './road-footprint.js'
import {trunkInPath} from './vegetation-measured.js'

const approaches=new Map([
  [3886931,{
    road:11023324,foot:[-2261.066,-5967.128],
    points:[[-2271.85,-5985.32],[-2269.94,-5978.73,1.53],[-2270.12,-5973.61,1.396],
      [-2269.99,-5967.483,1.497],[-2267,-5967.65,1.19]]
  }]
])

export function measuredApproach(world,edge){
  const plan=approaches.get(edge.m.id)
  if(!plan||edge.road.id!==plan.road||edge.shared||edge.lot||edge.drive)return
  const p=edge.foot
  if(!p||p.joined||Math.hypot(p.ax-plan.foot[0],p.az-plan.foot[1])>.34)return
  const {points}=plan
  const [x,z]=points[0],seal=sealDistance(world,x,z,2)
  if(seal<-1.1||seal>-.13)return
  const [u,v,r]=points.at(-1)
  if(trunkInPath(p.ax,p.az,u,v,p.half,world))return
  const paths=[]
  for(let i=1;i<points.length;i++){
    const [bx,bz]=points[i-1],[ax,az,half]=points[i]
    if(trunkInPath(ax,az,bx,bz,half,world))return
    const t=(bx-edge.x)*edge.tx+(bz-edge.z)*edge.tz
    paths.push({ax,az,bx,bz,t,half,drive:true,joined:i!==1,observed:true})
  }
  // Only the outer apron can cut the kerb and require an opening.
  edge.drive=paths[0]
  edge.paths.push(...paths.slice(1))
  p.bx=u
  p.bz=v
  p.joined=true
  p.courtLink=r+.75
}
