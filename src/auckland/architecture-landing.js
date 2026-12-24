// Work in the same right/out frame as landingHeight and the stair builder.
// Two sill slices can miss a setback, a narrow shed or the return of an
// L-shaped house. Clip each measured wall against the proposed flight and
// the wider, shorter slab. A well remains open up to its inner boundary.
export function landingLimits(world,m,p){
  const {e,x,l,r,depth,turn}=p
  const pad=p.canopy?.205:.051
  const span=p.count*p.run
  const sideEnd=turn?p.originX+turn*span:x
  const left=Math.min(l-pad,sideEnd-.048),right=Math.max(r+pad,sideEnd+.048)
  const end=depth+Math.max(pad,turn?0:span+.06)
  const half=.5*(right-left),mid=.5*(right+left)
  const {nz,nx}=e
  const cx=e.cx+nz*mid+nx*end*.5,cz=e.cz-nx*mid+nz*end*.5
  const dx=Math.abs(nz)*half+Math.abs(nx)*end*.5
  const dz=Math.abs(nx)*half+Math.abs(nz)*end*.5

  // Preserve a full landing around the jambs. A wall across the
  // walking line constrains the run, not just the outermost post.
  const halfFlight=Math.max(.736,p.width*.5+.018)
  const a=x-halfFlight,b=x+halfFlight
  let room=Infinity,low=l,high=r,across=false
  function wall(u,v,t,d){
    if(Math.max(u,t)<left||Math.min(u,t)>right||Math.min(v,d)>end||Math.max(v,d)<.037)return
    if(v>d){const i=u,j=v;u=t;v=d;t=i;d=j}
    // Clip in depth, keeping both ends of the piece across the slab.
    // The small exclusion along the back suppresses the host wall.
    const first=v<.037?u+(t-u)*(.037-v)/(d-v):u
    const last=d>end?u+(t-u)*(end-v)/(d-v):t
    const start=Math.max(v,.037),stop=Math.min(d,end)
    if(Math.max(first,last)<left||Math.min(first,last)>right)return
    if(Math.max(first,last)>a&&Math.min(first,last)<b){
      const k=first<a?(a-first)/(last-first):first>b?(b-first)/(last-first):0
      const near=start+k*(stop-start)
      if(near<depth+.047||!turn&&span&&near<depth+span+.06)room=Math.min(room,near-.065)
      if(p.canopy&&near<depth+pad)room=Math.min(room,near-pad)
    }
    if(start>=depth+pad)return
    const back=stop>depth+pad?first+(last-first)*(depth+pad-start)/(stop-start):last
    const lo=Math.min(first,back),hi=Math.max(first,back)
    if(lo<a)low=Math.max(low,Math.min(a,hi+pad))
    if(hi>b)high=Math.min(high,Math.max(b,lo-pad))
    if(turn&&hi>Math.min(sideEnd,p.originX)-.045&&lo<Math.max(sideEnd,p.originX)+.045)across=true
  }
  function ring(q,ox,oz){
    let u=0,v=0
    for(let i=-2;i<q.length;i+=2){
      const k=i<0?q.length-2:i
      const X=ox+.1*q[k],Z=oz+.1*q[k+1]
      const t=X*nz-Z*nx,d=X*nx+Z*nz
      if(i>=0)wall(u,v,t,d)
      u=t;v=d
    }
  }
  for(const h of world.houses(cx,cz,Math.max(dx,dz),true)){
    const {s,r:q}=h
    if(h.a>cx+dx||h.c<cx-dx||h.b>cz+dz||h.d<cz-dz||q[6]===11||q[6]===13)continue
    if(h.id!==m.id&&(q[2]+q[3])*.1<p.base+p.y-.2)continue
    const ox=s.x-e.cx,oz=s.z-e.cz
    ring(q[1],ox,oz)
    if(q[11])for(const hole of q[11])ring(hole,ox,oz)
  }
  if(low!==l||high!==r||across||room!==Infinity)
    return {l:low,r:high,room:Math.max(.167,room),across}
}
