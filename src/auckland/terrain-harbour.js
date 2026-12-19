import {bridgePoint,level} from './crossing.js'

// Outer northbound, reversible centre, outer southbound. Only this
// end moves. Lane offsets are measured east from the deck centre.
const ribbons=[[183732426,1,-12.32],[623894429,-1,0],[119983816,-1,12.32]]
const fade=t=>1-t*t*(3-2*t)
export function fitHarbourApproach(fw){
  const s=1597,[x,z]=bridgePoint(s),[u,v]=bridgePoint(s,1)
  const bank=level(s,1)-level(s)
  for(const [id,step,offset] of ribbons){
    const r=fw.routes.get(id)
    if(!r||r.count<2)continue
    const start=r.first+(step===1?0:r.count-1)
    const first=fw.station(start),next=fw.station(start+step)
    const direction=Math.sign(first.nx*(u-x)+first.nz*(v-z))
    const [a,b]=bridgePoint(s,offset),[c,d]=bridgePoint(s-1,offset)
    // Match height and slope at the abutment. Fade the correction
    // through the original 45 m profile without moving the far end.
    const height=level(s,offset)
    const rise=height-.052-first.y
    const slope=(height-level(s-1,offset))/Math.hypot(a-c,b-d)
    const pitch=Math.abs(next.len-first.len),fraction=pitch/45
    const target=height-.052+slope*Math.hypot(next.x-a,next.z-b)
    const tangent=(target-next.y-rise*fade(fraction))/(fraction*(1-fraction)**2)
    for(let i=0;i<r.count;i++){
      const key=start+step*i,p=fw.station(key)
      const run=Math.abs(p.len-first.len)
      if(run>=80)break
      const t=Math.min(1,run/45)
      const delta=rise*fade(t)+tangent*t*(1-t)**2
      p.y+=delta
      p.lift+=delta
      // The surveyed crossfall unwinds over a longer run than the
      // centreline adjustment. Keep the first segment in the deck plane.
      const h=Math.max(0,run-pitch)
      const roll=bank-.00045*h-.0000027*h*h
      p.bank+=(direction*roll-p.bank)*fade(Math.max(0,(run-56)/24))
      if(i===0){
        p.x=a;p.z=b
        p.nx=(u-x)*direction
        p.nz=(v-z)*direction
      }
      fw.shoulders.set(key,p)
    }
  }
}
