// Cook Street is up to six metres above the lower driveway. The
// coarse crown centres overhang the wall, but the stems stand on the
// public verge. Register the stems and retain each measured treetop.
// BA32_1000_3602 class 2–5 returns. Last two values are crown radii.
import {cook,elliott} from './terrain-parking.js'
import {deckBoxes} from './terrain-depot-plan.js'
import {hash,jitterSeed} from './world.js'

const road=[
  [1172848943,-40.793,-4.436,30.674,4.788,4.12],
  [363141696,-36.423,-4.205,33.008,6.038,4.63],
  [1496963141,-19.673,-5.273,30.453,6.271,4.612],
  [2057953292,-8.013,-4.259,25.965,2.341,1.882],
  [921680726,26.394,-4.174,34.291,6.077,4.762],
  [2785167345,39.362,-4.255,36.42,6.714,4.47],
  [476293652,55.437,-4.798,33.54,4.283,3.479],
  [471297916,67.462,-5.104,45.102,7.684,6.183]
].map(([key,u,v,top,rx,rz],i)=>{
  const [x,z]=cook.point(u,v)
  const form=i===3?'verge':i===4||i===7?'broad':'plane'
  const rand=jitterSeed(key)
  return {x,z,top,rx,rz,form,key,reference:true,raised:true,beside:true,
    street:'Cook',pit:0,light:rand(7.89,10.29),yaw:cook.yaw+(i%2?Math.PI:0),
    dx:rand(-1.102,.993),dz:rand(-.816,1.272)}
})

// The last Cook Street return lies on the new building roof (class 6).
// The shorter Elliott Street returns correspond to the planted bank,
// and an inferred woodland clump duplicated the documented street trees.
const assigned=new Set([...road.map(a=>a.key),3636993158,
  912967529,1399719436,416247152,616867621])
export const terraceReturn=t=>t.x>620&&t.x<1300&&t.z> -867&&t.z< -596&&assigned.has(t.key)

// At the Lorne Street landing the BA32_1000_3703 crown spans the
// stair, through sidewalk and upper verge. The entrance photograph
// places the trunk on the kerb side. Keep the surveyed crown in place.
export function terraceRoot(t,free){
  if(t.key!==2146379794||t.x!==1390.5||t.z!==-400.5)return
  const x=1393.37,z=-401.39
  if(free(x,z))return {x,z,beside:true}
}

export function* cookCanopy(site,r){
  const b=site.block
  if(Math.abs(b.cx-684)>r+56||Math.abs(b.cz+638)>r+24)return
  for(const row of road){
    const {x,z,top}=row
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const y=b.ground(x,z)
    const plant={...row,y,h:top-y}
    site.reserve(plant)
    yield plant
  }
}

// Ground-level hedges, flax and sedges at the two sides of the ramp.
// The species mix is inferred. The high edge at Elliott is planted all
// the way up to parked cars, so set the root and the row width from
// that side of the retaining face rather than from its rounded DEM.
function band(site,frame,u0,v0,u1,v1,width,height,seed,bank=false,lift=0){
  const b=site.block
  const [x0,z0]=frame.point(u0,v0),[x1,z1]=frame.point(u1,v1)
  const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz)
  const count=Math.ceil(len/Math.min(1.68,.944+.43*width))
  const yaw=Math.atan2(-dz,dx)
  const rand=jitterSeed(seed)
  for(let i=0;i<count;i++){
    const x=x0+(i+.5)*dx/count,z=z0+(i+.5)*dz/count
    const key=hash(x,z,seed)
    const h=height*rand(.814,1.208)
    const rx=len/count*rand(.662,.851),rz=width*rand(.462,.58)
    const hue=[rand(.73,.991),rand(.934,1.036),rand(.687,.926)]
    if(!b.covers(x,z))continue
    const jitter=jitterSeed(key)
    const form=i%4===0&&width>1.41?'astelia':i%5===2?'kawakawa':i&1?'scrub':'shrub'
    const y=site.elevation(x,z)+lift
    b.crowns.push({form,key,x:x-b.ox,z:z-b.oz,y,h,rx,rz,hue,
      yaw:yaw+(key&1?Math.PI:0),dx:0,dz:0,light:jitter(6.99,9.436)})
    if(b.level)continue
    // Close the dark recess below the foliage with smaller groundcover.
    const depth=Math.min(width*.257,.46)
    for(const side of [-1,1]){
      const px=x-dz*depth*side/len,pz=z+dx*depth*side/len
      const gy=site.elevation(px,pz)+lift
      if(Math.abs(gy-y)>.37)continue
      b.crowns.push({form:bank&&side===1?'creeper':'sedge',key:key+side,
        x:px-b.ox,z:pz-b.oz,y:gy,h:jitter(.287,.581),rx:rx*.821,rz:rz*.642,hue,
        yaw,dx:0,dz:0,light:jitter(6.772,8.43)})
    }
  }
}

export function terraceBeds(site){
  const b=site.block,r=b.size*.5
  if(b.level===2)return
  if(Math.abs(b.cx-1258)<r+51&&Math.abs(b.cz+820)<r+54){
    band(site,elliott,125.41,51.72,149.37,52.285,3.381,1.158,3091,true)
    band(site,elliott,149.49,52.264,157.58,53.787,1.47,.979,3092,true)
    band(site,elliott,158.943,54.187,177.86,54.468,.989,1.068,3093,true)
    band(site,elliott,180.24,51.43,181.293,27.83,1.426,.926,3094,true)
    band(site,elliott,144.27,9.463,153.027,9.618,2.046,2.153,3095)
    band(site,elliott,164.639,9.742,173.36,9.785,1.674,.747,3096)
  }
  if(Math.abs(b.cx-690)<r+42&&Math.abs(b.cz+646)<r+28){
    band(site,cook,-22.213,1.332,-18.797,5.28,1.629,.91,3088)
    band(site,cook,17.269,16.42,19.523,24.64,1.118,.588,3089)
  }
  // Shrubs on the upper deck at the roof of the glass canopy, and
  // either side of the public exit from the circular stairs.
  if(Math.abs(b.cx-710)<r+29&&Math.abs(b.cz+725)<r+71){
    for(const [u,v,w,d] of deckBoxes){
      if(v>150)band(site,cook,u-w*.37,v+.165,u+w*.37,v-.165,d*.94,1.52,Math.floor(2947+v),false,.345)
      else band(site,cook,u-.016,v-.436,u+.016,v+.457,1.114,v<40?1.418:1.035,3118+Math.floor(v),false,.345)
    }
  }
  if(Math.abs(b.cx-730)<r+11&&Math.abs(b.cz+784)<r+11){
    // The low hedge follows the curved screen, leaving the west door
    // and the path from the lower car park clear.
    for(const [start,end] of [[.273,2.741],[3.845,5.819]]){
      const p=t=>[8.184+2.568*Math.cos(t),156.816+2.568*Math.sin(t)]
      const n=Math.ceil((end-start)*3.31)
      for(let i=0;i<n;i++){
        const a=start+i*(end-start)/n,c=start+(i+1)*(end-start)/n
        band(site,cook,...p(a),...p(c),.795,1.328,Math.floor(1000*a))
      }
    }
  }
}
