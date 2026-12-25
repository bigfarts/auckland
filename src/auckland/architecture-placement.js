// The location of a surveyed roof is independent of the random draws for
// its paint and inferred joinery. Keep only registered translations, for
// the lifetime of their unpacked rows. The scene always uses the new ring.
import {pathBounds} from './world-math.js'
import {corners} from './architecture-rings.js'

const plans=new WeakMap()
export function rememberPlacement(i,j,r,next){
  const x=i*1200,z=j*1200
  const old=r[1],bounds=pathBounds(old,.1,x,z)
  const dx=(next[0]-old[0])*.1,dz=(next[1]-old[1])*.1
  const p=corners(old,{x,z})
  const walls=p.map(([u,v],index)=>{
    const [a,b]=p[(index+1)%p.length]
    return {cx:(u+a)*.5,cz:(v+b)*.5}
  })
  plans.set(r,{bounds,r:r.slice(),path:next,dx,dz,walls})
}

export function placement(r){
  const q=plans.get(r)
  if(q&&r[1]===q.path)return q
}

export function previousCentre(m){
  return placement(m.r)?.bounds??m
}

// Use the original U and V at exactly the same precision as an unmodified
// wall. A sub-millimetre rounding difference can change a hash at zero.
export function placementEdge(q,e){
  if(!q)return e
  const cx=e.cx-q.dx,cz=e.cz-q.dz
  return q.walls.find(a=>Math.abs(a.cx-cx)+Math.abs(a.cz-cz)<1e-6)??{cx,cz}
}
