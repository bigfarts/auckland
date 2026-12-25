import {sealDistance} from './road-footprint.js'

const road=r=>r.k<=9&&!(r.flags&6)

// Require an actual overlap with the road polygon. The approximate
// half-width alone can include a driveway or the inside of a bend.
function room(world,e,u,front,pad){
  const x=e.cx+e.nz*u,z=e.cz-e.nx*u
  const X=x+e.nx*front,Z=z+e.nz*front
  if(sealDistance(world,X,Z,.15)>=0||!world.roadAt(X,Z,2.7,road))return front
  let lo=0,hi=front
  for(let j=0;j<8;j++){
    const t=(lo+hi)*.5,a=x+e.nx*t,c=z+e.nz*t
    if(sealDistance(world,a,c,.2)>pad&&!world.roadAt(a,c,pad,road))lo=t
    else hi=t
  }
  return lo
}

// Keep even a shallow sill behind the kerb. A street reaching the
// wall itself leaves no room for a projected slab or walking surface.
export function sillReach(world,e,u,width){
  const half=(width+.23)*.5,d=.36
  if(!world.roadAt(e.cx+e.nz*u+e.nx*d,e.cz-e.nx*u+e.nz*d,half+.3,road))return d
  const n=Math.ceil(half/.034)
  let reach=d
  for(let i=-n;i<=n;i++)reach=Math.min(reach,room(world,e,u+half*i/n,d,.041))
  return reach<.128?0:reach
}

export function campusVerge(world,e,door,left,right,depth){
  const half=(right-left)*.5,u=(left+right)*.5,lip=depth+.088
  const x=e.cx+e.nz*u+e.nx*lip,z=e.cz-e.nx*u+e.nz*lip
  if(!world.roadAt(x,z,half+.64,road))return
  const n=Math.ceil((right-left+.044)/.19),dx=(right-left+.044)/n
  let west=0,east=n,limit=lip
  for(let i=0;i<=n;i++){
    const u=left-.022+dx*i
    const lo=room(world,e,u,lip,.117)
    // A road returning round a corner can reduce the available
    // width at one end without taking away shelter from the door.
    if(lo<.678){
      if(u<door.x)west=i+1
      else east=Math.min(east,i-1)
    }else limit=Math.min(limit,lo)
  }
  if(!west&&east===n&&limit===lip)return
  left+=west*dx
  right-=(n-east)*dx
  if(right-left<2.326||door.x-door.width*.5<left+.075||door.x+door.width*.5>right-.075)return null
  return {left,right,depth:limit-.088}
}
