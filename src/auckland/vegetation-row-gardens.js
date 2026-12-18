// Low gardens are inferred where a ground-floor opening leaves room.
// The address and building survey provide the bays and footprint, but
// do not specify the occupants' plants. Repeat a planting scheme along
// each development and vary growth from one doorstep to the next.
import {hash,jitterSeed,clamp} from './world.js'
import {attachedPlan,attachedSides} from './architecture-attached.js'
import {terracePattern} from './architecture-terrace-pattern.js'
import {groundPot} from './vegetation-pots.js'

const mixes=[
  ['sedge','astelia','fescue'],['hebe','iris','fescue'],
  ['lily','hebe','sedge'],['astelia','sedge','iris'],
  ['hebe','sedge','lily'],['iris','lily','fescue']
]
const heights={hebe:.771,sedge:.547,astelia:.603,lily:.519,iris:.592,
  fescue:.298,horoeka:1.718,dragon:.764}
// Width relative to the finished height, and the extra reach of the
// outer leaves over all three models, including lightest detail.
const width={hebe:.513,sedge:.653,astelia:.766,lily:.62,iris:.574,
  fescue:.717,horoeka:.223,dragon:.294}

// Subtract the whole clear width at the floor. Rear sliding panels,
// front doors and garage stoops share the builder's measured cut plan.
function gaps(m,q){
  const result=[],end=q.w*.5-.092
  let x=-end
  for(const o of terracePattern(m,q).openings.filter(o=>o.storey===0).sort((a,b)=>a.l-b.l)){
    if(!o.slide&&o.kind==='light')continue
    const pad=o.slide?.131:o.kind==='door'?.292:.303
    if(o.l-pad-x>.428)result.push([x,o.l-pad])
    x=o.r+pad
  }
  if(end-x>.428)result.push([x,end])
  return result
}

function pocket(site,place,m,q,scheme){
  const {block:b,world}=site
  const {e,front,garage,side,w}=q
  // A shared vehicle court generally occupies both sides of the
  // internal lane. Never put a tub in the gap next to a garage.
  if(garage||w<3.05||q.h-q.y<2.31)return
  if(Math.abs(e.cx-b.cx)>b.size*.5+w*.5+2.4||Math.abs(e.cz-b.cz)>b.size*.5+w*.5+2.4)return
  const rnd=jitterSeed(q.seed+77441)
  const {cx,cz,nx,nz}=e
  const cover=world.canopy(cx+nx*1.027,cz+nz*1.027)
  if(side&&cover<.4||rnd()>(cover>.3?.923:front?.766:.582))return
  const hue=[rnd(.892,1.148),rnd(.922,1.064),rnd(.857,1.102)]
  for(const [lo,hi] of gaps(m,q)){
    const span=hi-lo
    const n=clamp(Math.floor(span/.813+.437),1,front?4:3)
    const step=span/n
    const seed=hash(e.cx+lo,e.cz,m.id)
    const next=jitterSeed(seed)
    const pot=n===1&&!side&&step>.53&&next()<(front?.213:.138)
    for(let i=0;i<n;i++){
      const u=lo+step*(i+next(.429,.571))
      const room=Math.min(hi-u,u-lo,step*.624)
      const kind=pot?seed%5===2?'dragon':'hebe':
        cover>.811&&span>1.3&&i===0&&seed%4===0?'horoeka':
        step<.614?scheme[2]:i%3===0?scheme[1]:scheme[0]
      const h=Math.min(heights[kind]*next(.861,1.137),room/(width[kind]*1.187))
      const r=h*width[kind],radius=1.174*r
      const rim=pot?clamp(.84*r,.159,.225):0
      const depth=.171+radius+next(.081,.341)
      const x=cx+u*nz+depth*nx,z=cz-u*nx+depth*nz
      if(!b.covers(x,z)||h<.217||pot&&h<.358||h<.519*heights[kind])continue
      // A French-window balcony can carry two slim posts down to
      // the edge of the patio. Keep the leaves clear of both feet.
      if(q.french&&Math.hypot(Math.abs(u)-(Math.min(w-.5,3.61)*.5-.052),
        depth-1.082)<radius+.066)continue
      const zone=world.zone(x,z)
      if(zone!==16&&(zone!==0||!front&&cover<.4))continue
      if(!site.vacant(x,z,Math.max(.119,radius*.456)))continue
      const y=site.elevation(x,z)
      if(Math.abs(y+.204-q.y)>.622||site.bedRadius(x,z,r,1.264)<r*.97)continue
      const reach=Math.max(rim+.048,radius)
      site.probe(x,z,y,reach)
      if(site.rim.some(d=>Math.abs(d)>(pot?.052:.412*reach)))continue
      const light=cover>3.28?6.72:9.03
      if(!place(site,kind,x,z,h,r,{exclusive:true,bed:!pot,spread:reach,
        margin:reach+.048,wall:reach+.128,light,hue}))continue
      if(pot)groundPot(b,b.crowns.at(-1),x,z,rim,seed,true)
    }
  }
}

export function terraceBeds(site,place){
  const {world}=site
  // The PlantingSite list includes footprints intersecting the block.
  // A long townhouse row can have its centre far beyond the tile edge.
  for(const m of site.houses){
    const walls=attachedPlan(world,m)
    if(!walls)continue
    const mix=mixes[hash(m.x,m.z,791271)%mixes.length]
    for(const q of walls)pocket(site,place,m,q,mix)
    for(const q of attachedSides(world,m))pocket(site,place,m,q,mix)
  }
}
