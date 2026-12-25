// Public road paint, distinct from actual underground services. Each
// tuple records a way, the observed stripe, direction and stud placement.
// See scripts/auckland/street-pointers.md for imagery and licences.
const across={inset:.1,tip:.62,stud:-.22}
const beside={inset:.17,tip:.71,stud:.113}
const pointers=[
  [132604887,14900.61,13378.44,-0.237,0.971,across],
  [132604887,14882.55,13374.06,0.237,-0.971,across],
  [132604887,14706.3,13331.15,0.245,-0.969,across],
  [132604887,14676.38,13323.88,0.235,-0.972,across],
  [132604887,14638.74,13314.61,-0.235,0.972,across],
  [318180314,14354.38,13244.7,0.23,-0.973,across],
  [28462659,16679.14,4496.45,0.166,-0.986,beside],
  [28462419,16836.48,4479.92,0.584,0.811,beside],
  [28462419,16895.0,4437.68,0.586,0.81,beside]
]

export function observedPointers(b,items){
  for(const [id,x,z,dx,dz,shape] of pointers){
    if(Math.max(Math.abs(x-b.cx),Math.abs(z-b.cz))>b.size*.5+4)continue
    if(items.some(p=>Math.hypot(x-p.x,z-p.z)<3.5))continue
    const hit=b.region.roadAt(x,z,1.23,r=>r.id===id&&r.lanes===2&&!(r.flags&71),true)
    if(!hit||b.region.motorways?.ids.has(id))continue
    const {tx,tz}=hit.road
    const side=tz*dx-tx*dz
    if(Math.abs(side)<.96)continue
    const sign=Math.sign(side)
    items.push({x,z,tx:tx*sign,tz:tz*sign,median:0,...shape})
  }
}
