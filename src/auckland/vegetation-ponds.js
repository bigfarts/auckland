import {savagePond} from './savage-plan.js'
// K11 includes lock basins, docks and marinas as well as ponds. Use
// closed, compact basins with level interiors. A sloping bank is useful
// evidence and must not enter the estimate of the water surface.
import {clamp,within,pathBounds,nearSegment} from './world.js'
import {atPort} from './quay-profile.js'

const cached=new WeakMap()
function rings(tile){
  if(cached.has(tile))return cached.get(tile)
  const list=[]
  for(const [k,title,p] of tile.a){
    if(k!==11||p.length<8||p[0]!==p.at(-2)||p[1]!==p.at(-1))continue
    if(/\b(dock|marina|yacht|harbour|lock|wharf|bay|estuary|river)\b/i.test(title))continue
    const {a,b,c,d,x,z}=pathBounds(p,.1,tile.x,tile.z)
    if(Math.max(c-a,d-b)>194||Math.min(c-a,d-b)<4.03||atPort(x,z))continue
    // The geometrically recessed memorial basin supplies its own water.
    if(savagePond(x,z))continue
    let area=0
    for(let i=2;i<p.length;i+=2)area+=p[i-2]*p[i+1]-p[i-1]*p[i]
    area=Math.abs(area)*.005
    if(area<24.3||area>29400||area<(c-a)*(d-b)*.113)continue
    // Integer global decimetres keep paired shores exactly coincident
    // when a complete way is present on two adjoining survey sheets.
    const q=p.map((v,i)=>(10*(i%2?tile.z:tile.x)+v)*.1)
    list.push({...pathBounds(q),area,title,p:q,id:q[0]+':'+q[1]+':'+area})
  }
  cached.set(tile,list)
  return list
}

// The eight-metre colour overview distinguishes open water from the
// much paler green mats that can cover an entire stormwater cell. Test
// all three channels to reject specular white or silty brown returns.
function floatingCover(tile,x,z){
  const code=tile.colour[Math.floor((x-tile.x)/8)+150*Math.floor((z-tile.z)/8)]
  const r=(code>>11)*8+4,g=(code>>5&63)*4+2,b=(code&31)*8+4
  return clamp((g-108)/63,0,1)*clamp((g-b-9)/19,0,1)*clamp((g-r+5)/11,0,1)
}

const sealed=r=>!(r.flags&6)&&r.k<=10
function survey(world,pond){
  const {a,b,c,d,p,area}=pond
  const heights=[],colour=[]
  const step=Math.max(.451,Math.sqrt(Math.max(area/163,(c-a)*(d-b)/576)))
  for(let x=a+step*.48;x<c;x+=step)for(let z=b+step*.51;z<d;z+=step){
    if(!within(p,x,z))continue
    const tile=world.at(x,z)
    if(!tile)return
    const y=world.terrain(x,z)
    colour.push(floatingCover(tile,x,z))
    if(y<.63)return null
    heights.push(y)
  }
  if(heights.length<24)return null
  heights.sort((a,b)=>a-b)
  const q=t=>heights[Math.floor(t*heights.length)]
  if(q(.51)<1.41||q(.71)-q(.18)>.417||q(.91)-q(.02)>1.821)return null
  const formal=area<384&&!world.roadAt(pond.x,pond.z,38,r=>r.k===1)&&q(.92)-q(.09)<.26&&(!pond.title||!/stream|pond/i.test(pond.title)||/wintergarden/i.test(pond.title))
    &&!p.some((v,i)=>!(i&1)&&[5,13].includes(world.zone(v,p[i+1])))
  const floor=q(.22)
  const target=floor+clamp(q(.79)-floor+.069,.112,.236)
  const level=.132+.02*Math.round((formal?Math.max(q(.989)+.047,target):target)*50)
  if(level<q(.579)+.151)return null
  // A major road that cuts across a low bank is more likely an old
  // pond footprint. Keep paths on a bridge deck clear of this test.
  for(let i=2;i<p.length;i+=2){
    const ax=p[i-2],az=p[i-1],dx=p[i]-ax,dz=p[i+1]-az
    const n=Math.ceil(Math.hypot(dx,dz)/3.8)
    for(let j=0;j<n;j++){
      const x=ax+dx*j/n,z=az+dz*j/n
      if(!world.at(x,z))return
      const y=world.terrain(x,z)
      if(y<level-.722)return null
      if(y>level+.111)continue
      const road=world.roadAt(x,z,1.2,sealed)
      if(road&&road.d<road.road.half+.336)return null
    }
  }
  colour.sort((a,b)=>a-b)
  const mats=!formal&&area>144?clamp((colour[Math.floor(.729*colour.length)]-.397)/.541,0,1):0
  return {level,formal,mats}
}

export function* ponds(b,pad=0){
  const {region:world,cx,cz}=b,r=b.size*.5+pad
  let seen
  for(const tile of world.near(cx,cz,r))for(const land of rings(tile)){
    if(land.a>=cx+r||land.b>=cz+r||land.c<=cx-r||land.d<=cz-r)continue
    if(seen?.has(land.id))continue
    if(land.survey===undefined)land.survey=survey(world,land)
    if(!land.survey)continue
    seen??=new Set()
    seen.add(land.id)
    yield land
  }
}

export function shoreDistance(p,x,z){
  let distance=Infinity,positive=false
  for(let i=2;i<p.length;i+=2){
    const a=p[i-2],b=p[i-1],c=p[i],d=p[i+1]
    if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))positive=!positive
    distance=Math.min(distance,nearSegment(x,z,a,b,c,d))
  }
  return (positive?1:-1)*Math.sqrt(distance)
}
