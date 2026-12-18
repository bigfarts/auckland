// Aerial crowns meet station stairs at several heights. Use the
// passenger routes themselves, including ramps which replace the OSM
// bridge and steps, to check clearance. Keep trees growing under a
// raised span when their foliage is below its lowest beam.
import {connections,tread} from './station-routes.js'
import {druryLotAt} from './station-drury-bays.js'

const cells=new Map()
const cell=(i,j)=>i*65536+j
for(const q of connections){
  if(q.indoor||q.hidden||q.void||q.subway)continue
  const x=q.x+q.span*q.tx,z=q.z+q.span*q.tz
  const r=q.half+14
  for(let i=Math.floor((Math.min(x,q.x)-r)/60);i<=Math.floor((Math.max(x,q.x)+r)/60);i++){
    for(let j=Math.floor((Math.min(z,q.z)-r)/60);j<=Math.floor((Math.max(z,q.z)+r)/60);j++){
      const k=cell(i,j)
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(q)
    }
  }
}
const nearby=(x,z)=>cells.get(cell(Math.floor(x/60),Math.floor(z/60)))
const clamp=(x,a,b)=>x<a?a:x>b?b:x

// LINZ 2024 aerial and surface model. These peaks are isolated
// fixtures above stairs or the station deck, with no visible canopy.
// Middlemore is a construction vehicle. The hash alone is not unique
// across the Auckland region, so restrict each correction spatially.
const hardware=new Map([
  [2617879677,[-489.5,1732.5]],     // Kingsland, shadow of a pole on the bridge
  [856196561,[6320.5,1208.5]],      // Meadowbank
  [686780845,[5384.5,764.5]],       // Ōrākei
  [3968642260,[3162.5,2857.5]],     // Remuera
  [2404972714,[7673.5,11845.5]],    // Middlemore
  [3980446308,[8821.5,4722.5]],     // Panmure
  [1825906784,[17084.5,23377.5]]    // Papakura
])
// The 2024 eastern shelterbelt and field tree at Drury predate
// construction of the park-and-ride. Match original metre cells and
// height signatures inside the parking outline, not newer plantings.
const former=new Map([
  [2669080859,[17574.5,27834.5,5.2]],[3116203457,[17653.5,27844.5,6.4]],
  [3701082865,[17651.5,27850.5,6.8]],[3004118501,[17658.5,27850.5,6.4]],
  [4107624913,[17651.5,27855.5,4.8]],[2502169926,[17650.5,27860.5,6]],
  [3847755181,[17647.5,27865.5,6.4]],[3590569577,[17644.5,27874.5,11]],
  [1401586519,[17646.5,27894.5,5.6]]
])
export function stationReturn(t,b){
  if(t.x>17560&&t.x<17670&&t.z>27830&&t.z<27900&&!t.tagged&&!t.reference){
    const a=former.get(t.key)
    if(a&&a[0]===t.x&&a[1]===t.z&&Math.abs(a[2]-t.h)<.05&&b&&druryLotAt(b,16))return true
  }
  const p=hardware.get(t.key)
  return p&&!t.tagged&&!t.reference&&Math.abs(t.x-p[0])<1.47&&Math.abs(t.z-p[1])<1.47
}

// At Penrose two crowns hang over the ramp. Place their stems on the
// narrow strip between the pavement and the raised footway. Papatoetoe
// has a low fork just south of the last stair, inside the larger crown.
export function stationRoot(site,t){
  let x,z=t.z
  if(t.x>5719&&t.x<5725&&z>6068&&z<6096){
    x=t.key===269962377?5718.533:t.key===1662986622?5719.078:null
  }else if(t.key===2362652989&&t.x===8623.5&&z===13670.5){
    x=8622.83
    z=13674.11
  }
  if(!x||!site.vacant(x,z,.52)||!site.clear(x,z,.42,.85))return
  return {x,z,beside:false}
}

export function inStationWalk(x,z,y,h,radius){
  const list=nearby(x,z)
  if(!list)return false
  for(const q of list){
    const dx=x-q.x,dz=z-q.z
    const u=dx*q.tx+dz*q.tz,v=dz*q.tx-dx*q.tz
    const du=Math.max(-u,u-q.span,0),dv=Math.max(Math.abs(v)-q.half,0)
    if(du*du+dv*dv>(radius+.11)**2)continue
    const top=tread(q,u,v)
    if(top-.48<y+1.17*h&&top+2.15>y)return true
  }
  return false
}

export function stationLimits(tree,reach,add){
  const {x,z}=tree,list=nearby(x,z)
  if(!list)return
  for(const q of list){
    const dx=x-q.x,dz=z-q.z
    const u=dx*q.tx+dz*q.tz,v=dz*q.tx-dx*q.tz
    const a=clamp(u,0,q.span)-u,b=clamp(v,-q.half,q.half)-v
    const d2=a*a+b*b
    if(d2<.0001||d2>(reach+.18)**2)continue
    const d=Math.sqrt(d2),width=Math.sqrt(Math.max(0,reach*reach-b*b))
    const y=tread(q,u-width,v),h=tread(q,u+width,v)
    add((a*q.tx-b*q.tz)/d,(a*q.tz+b*q.tx)/d,d-.167,
      Math.min(y,h)-.488,Math.max(y,h)+2.278,true,true)
  }
}
