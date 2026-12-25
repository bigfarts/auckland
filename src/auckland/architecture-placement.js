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
  plans.set(r,{x,z,bounds,r:r.slice(),path:next,dx,dz,walls})
}

// A measured split or recess can move the centre without being a
// translation. Recover the palette and its seed, never the original
// perimeter for collision, translated observations or wall stations.
export function rememberFinish(i,j,r,prior){
  const bounds=pathBounds(prior[1],.1,i*1200,j*1200)
  plans.set(r,{bounds,r:prior.slice(),path:r[1],finishOnly:true})
}

export function placement(r){
  const q=appearanceOrigin(r)
  if(!q?.finishOnly)return q
}

export function appearanceOrigin(r){
  const q=plans.get(r)
  if(q&&r[1]===q.path)return q
}

// Evidence about a whole roof can survive a surveyed translation. The
// active record must still be the same registered house on this sheet.
// Retain the original directed ring for the observation's own stamp.
export function translatedSource(r,s){
  const q=placement(r)
  if(!q||s.x!==q.x||s.z!==q.z)return
  const old=q.r,p=old[1],path=r[1]
  if(p.length!==path.length||r[10]?.length||r[11]?.length||r[13]?.length||r[14]?.length)return
  for(const k of [0,2,3,4,6,7,8])if(r[k]!==old[k])return
  const dx=Math.round(q.dx*10),dz=Math.round(q.dz*10)
  for(let k=0;k<p.length;k+=2)if(path[k]!==p[k]+dx||path[k+1]!==p[k+1]+dz)return
  return old
}

export function previousCentre(m){
  return appearanceOrigin(m.r)?.bounds??m
}

// Use the original U and V at exactly the same precision as an unmodified
// wall. A sub-millimetre rounding difference can change a hash at zero.
export function placementEdge(q,e){
  if(!q)return e
  const cx=e.cx-q.dx,cz=e.cz-q.dz
  return q.walls.find(a=>Math.abs(a.cx-cx)+Math.abs(a.cz-cz)<1e-6)??{cx,cz}
}
