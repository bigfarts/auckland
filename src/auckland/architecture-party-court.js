// Surveyed forecourts without individual OSM parking-space polygons.
// Use the archived lot boundaries to guard the finer subdivisions.
// Here the second coordinate is positive out into the yard.
import {hash} from './world-math.js'
import {point,partyPlan} from './architecture-party-plan.js'

const south=[8680,1489,8682,1418,8688,1344,9004,1334,8970,1492,8680,1489]
const north=[8688,1344,8616,1199,8728,1197,8864,1194,8966,1192,9034,1190,9004,1334,8688,1344]
const checked=new WeakMap()
export function courtSite(s){
  if(!s||s.i!==0||s.j!==-1)return false
  if(!checked.has(s)){
    const matches=(i,p)=>{
      const q=s.a?.[i]
      return q?.[0]===7&&q[2].length===p.length&&p.every((x,k)=>q[2][k]===x)
    }
    checked.set(s,matches(989,south)&&matches(990,north)&&s.b?.some(q=>partyPlan(q)))
  }
  return checked.get(s)
}
export function courtNear(b,pad=0){
  const r=b.size*.5+pad
  if(Math.abs(b.cx-883)>r+24||Math.abs(b.cz+1073)>r+14)return
  const s=b.region.tiles?.get('0_-1')
  if(courtSite(s))return s
}

// Endpoints from hot ground returns crossing the paint. Quantise only
// the shared alignment. End the paint before the mapped access aisle.
const stripes=[]
export const courtBays=[]
function row(cuts,start,depth,slope,cars){
  for(const [i,u] of cuts.entries()){
    const a=point(u,-start),b=point(u+slope*depth,-start-depth)
    stripes.push([a,b])
    const code=cars[i]
    if(!code)continue
    const v=cuts[i+1]
    const c=point(v+slope*depth,-start-depth),d=point(v,-start)
    const shape=[a,b,c,d,a].flatMap(([x,z])=>[x*10,(z+1200)*10])
    courtBays.push([shape,code])
  }
}
// A few illustrative parked cars in occupied bays in the aerial. Codes
// select compact/wagon silhouettes and paint families, never plate text.
// The signed high byte is a 14 mm adjustment along a stripe for tyre support.
row([4.62,7.35,10.1,12.94,15.84],.52,4.91,-.217,{})
row([22.66,25.24,27.81,30.33],.58,4.87,-.214,{0:17,1:59})
row([32.89,35.52,38.17],.61,4.83,-.214,{1:19-18*256})
row([5.16,7.98,10.76,13.51,16.34,19.13,21.89,24.74,27.51,30.29,33.11],9.82,4.29,.542,{2:22-16*256,5:75-38*256})
row([10.11,12.81,15.49,17.91,20.43,22.98],15.37,4.55,-.337,{0:27+18*256})
row([26.45,29.05,31.54,34.27,36.96],15.28,4.61,-.34,{})

export function courtPaint(g,s,far=false){
  if(!courtSite(s))return
  const z0=far?1200:0
  function fill(colour,path){
    g.beginPath()
    for(const [i,[u,v]]of path.entries()){
      const [x,z]=point(u,-v)
      if(i)g.lineTo(x,z+z0)
      else g.moveTo(x,z+z0)
    }
    g.fillStyle=colour
    g.closePath()
    g.fill()
  }
  const concrete=far?'#00ba00':'#00edbf'
  fill(far?'#d70000':'#00edff',[[1.46,-.21],[47.11,-.21],[46.78,14.59],
    [8.48,14.81],[4.31,9.55],[3.39,5.68]])
  // The cafe slab runs close to grade at the uphill end. Mask the
  // covered ground here too so rooted grass cannot pierce the floor.
  fill(concrete,[[1.51,0],[9.69,0],[10.04,-7.95],[2.5,-7.95]])
  fill(concrete,[[17.29,-4],[21.79,-4],[21.79,.15],[17.29,.15]])
  fill(concrete,[[.54,5.96],[3.63,5.91],[5.51,10.56],[2.84,11.55]])
  g.save()
  g.lineCap='butt'
  g.beginPath()
  for(const [[x,z],[u,v]] of stripes){
    g.moveTo(x,z+z0)
    g.lineTo(u,v+z0)
  }
  g.lineWidth=far?.132:.098
  g.strokeStyle=far?'#ffed00':'#25fdff'
  g.stroke()
  g.restore()
}

// The two crowns rise along the east retaining edge. The survey gives
// the canopy and clear aisle, not the exact stems or species.
export function* courtTrees(site,r){
  const {block:b,world}=site
  if(Math.abs(b.cx-901)>r+3||Math.abs(b.cz+1074)>r+4||!courtSite(world.tiles?.get('0_-1')))return
  for(const [u,v,top,rx,rz,dx,dz,form]of [
    [40.57,9.67,28.31,3.36,3.11,-.41,-.07,'broad'],
    [42.39,3.91,27.21,1.63,2.13,-.13,.05,'verge']
  ]){
    const [x,z]=point(u,-v)
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r)continue
    const y=b.ground(x,z)
    const tree={x,z,y,h:(top-y)*.945,rx,rz,dx,dz,form,key:hash(x,z,3919001),kind:1,
      light:8.26,reference:true,beside:true,raised:true,street:'Graham Street',yaw:-.078}
    site.reserve(tree)
    yield tree
  }
}
