// The mapped pedestrian centreline may run along the kerb itself,
// especially after measuring the seal from aerial photos. Keep that
// centreline intact. Continue the concrete to a full-width walking strip
// on the verge, shared by doorways, expansion joints and street posts.
const cache=new WeakMap(),empty=[]
const edge=.174
export function streetFootway(r){
  return r.k===12&&r.flags&32&&!(r.flags&14)&&(r.flags>>10&3)!==2&&r.half<=1.635
}
export const walkingOffset=r=>r.half+edge

export function walkingPoint(w,x,z,tx,tz,half){
  const centre=half+edge
  const hit=w.roadAt(x,z,centre+.152,r=>r.k>=3&&r.k<=8&&!(r.flags&94)&&
    r.flags&128&&Math.abs(r.tx*tx+r.tz*tz)>.906)
  if(!hit)return
  const {road:r,side}=hit
  const along=(x-hit.x)*r.tx+(z-hit.z)*r.tz
  const delta=r.half+centre-Math.abs(side)
  if(delta<.028||Math.abs(along)>1.57||Math.abs(side)<r.half-1.07||w.motorways?.ids.has(r.id))return
  const shift=delta*Math.sign(side)
  return {x:x+r.tz*shift,z:z-r.tx*shift}
}

// Sample every few metres even on long straight ways. A kerb may bend
// away from one end or change width within a single path segment.
export function restoredWalks(w,r){
  if(!streetFootway(r))return empty
  const known=cache.get(r)
  if(known)return known
  const n=Math.max(1,Math.ceil(r.len/4.72))
  const result=[]
  let prev=null,moved=false
  for(let i=0;i<=n;i++){
    const t=r.len*i/n,x=r.ax+r.tx*t,z=r.az+r.tz*t
    const p=walkingPoint(w,x,z,r.tx,r.tz,r.half)
    const q=p||{x,z}
    if(i&&(p||moved)){
      const dx=q.x-prev.x,dz=q.z-prev.z
      const len=Math.hypot(dx,dz)
      if(len>.035)result.push({ax:prev.x,az:prev.z,bx:q.x,bz:q.z,
        half:r.half,tx:dx/len,tz:dz/len,len})
    }
    prev=q;moved=!!p
  }
  cache.set(r,result.length?result:empty)
  return result
}
