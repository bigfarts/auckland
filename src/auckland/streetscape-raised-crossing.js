// A one-way Swedish platform climbs quickly to the footpath level
// before the zebra and descends more gradually on the downstream side.
// Unlike speed humps the full-width deck meets two tactile landings.
import {sealDistance} from './road-footprint.js'

export function platformLift(q,t,v){
  if(t<=-q.deck-q.entry||t>=q.extent||Math.abs(v)>q.half+1.06)return 0
  return q.height*Math.min(1,(t+q.deck+q.entry)/q.entry,(q.extent-t)/q.exit)
}

export function raisedCrossing(b,q,height){
  const {x,z,tx,tz,half,entry,deck,width,bars}=q
  const point=(t,v,lift=0)=>{
    const a=x+t*tx+v*tz,c=z+t*tz-v*tx
    return [a,height(a,c)+platformLift(q,t,v)+.004+lift,c]
  }
  // A single tangent through a slip lane cuts its curved kerbs. Follow
  // each lip independently and clip even the two outer bars to the slab.
  function edge(t,sign){
    let lo=0,hi=half+1.03
    for(let j=0;j<10;j++){
      const d=(lo+hi)*.5
      if(sealDistance(b.region,x+t*tx+sign*d*tz,z+t*tz-sign*d*tx,.07)<0)lo=d
      else hi=d
    }
    return sign*(hi+.012)
  }
  const radius=width*.5,end=-deck-entry
  const span=(a,d,n)=>Array.from({length:n},(_,i)=>a+(d-a)*i/n)
  const chain=[...span(end,-deck,3),-deck,...span(-radius,radius,9),radius,
    ...span(deck,q.extent,6),q.extent]
  const pitch=(half*2-.352)/bars,intervals=[-half]
  for(let i=0;i<bars;i++){
    const l=-half+.176+pitch*(i+.185)
    intervals.push(l,l+pitch*.63)
  }
  intervals.push(half)
  function row(t){
    const l=edge(t,-1),r=edge(t,1)
    return intervals.map(v=>point(t,Math.max(l,Math.min(r,v===-half?l:v===half?r:v))))
  }
  const paint=0xf1f0df
  const joined=(a,c)=>(a[0]-c[0])**2+(a[2]-c[2])**2<1e-10
  let a=row(chain[0])
  for(let i=1;i<chain.length;i++){
    const c=row(chain[i]),zebra=chain[i-1]>=-radius&&chain[i]<=radius
    for(let k=1;k<c.length;k++){
      const p=[a[k-1],c[k-1],c[k],a[k]]
      if(joined(p[0],p[3]))p.pop()
      if(joined(p[1],p[2]))p.splice(2,1)
      if(p.length<3)continue
      if(zebra&&!(k%2))b.face('stripe',paint,...p)
      else b.face('kerb',zebra?0x969790:0xbfbfb6,p[0],p[1],p[2],p[3],p.flatMap(([x,,z])=>[x/2.8,-z/2.8]))
    }
    a=c
  }
  // Triangles on the leading face only. Fit to the same two varying
  // widths as the concrete rather than drawing across a kerb corner.
  const t=end+.056,tip=-deck-.085
  const l=edge(t,-1),r=edge(t,1)
  const d=(r-l)/4
  for(let i=0;i<4;i++){
    const v=l+(i+.5)*d
    b.face('stripe',paint,point(t,v-.396*d,.005),point(tip,v,.005),point(t,v+.396*d,.005))
  }
}
