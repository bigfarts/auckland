// The four skew spans over the Hamilton / Port approaches alternate
// between low, wall-supported slabs and high, fluted piers. Chainages
// below are along the upper roads. KartaView sequence 1313029, frames
// 177–182. See streetscape-junction-cut for the matching embankments.
const crossing=[
  [372291684,[12,20],false],
  [101960118,[1,10],true],
  [30988977,[54,64],false]
]
export function hasPortal(id,i){
  return id===101960116||id===101960118||
    id===372291684&&i>=10&&i<=22||id===30988977&&i>=52&&i<=66
}

function pier(b,p,offset,floor,top,r){
  const x=p.x+p.nx*offset,z=p.z+p.nz*offset
  if(top<floor+.381)return
  const sides=b.level?10:18
  b.pipe([x,floor,z],[x,top+.026,z],r,0xb2aea1,'pierFace',r*1.025,sides)
  if(b.level===0){
    // Shallow longitudinal fluting and the dark ring of the bearing
    // cap both remain visible looking out of the lower opening.
    for(let i=0;i<sides;i++){
      const a=i*Math.PI*2/sides,u=Math.cos(a)*r,v=Math.sin(a)*r
      b.line(x+u,floor,z+v,x+u*1.026,top,z+v*1.026,.03,.03,0x858376,'pierFace')
    }
    b.pipe([x,top-.217,z],[x,top-.183,z],r*1.054,0x767468,'pierFace',r*1.05,sides,false)
  }
}
function bearing(b,route,p,paired){
  if(!b.covers(p.x,p.z))return
  const half=(p.left+p.right)*.5,slab=.752+.165*route.lanes
  const h=paired?.77:1.072,y=p.y-slab-h-.156
  const broad=half>5
  const offsets=paired?[-1.489,1.489]:broad?[-3.45,3.45]:[0]
  for(const d of offsets){
    const floor=b.ground(p.x+p.nx*d,p.z+p.nz*d)-.754
    pier(b,p,d,floor,y,paired?.534:.792)
  }
  b.at(p.x,y,p.z,Math.atan2(-p.nz,p.nx),()=>{
    b.box(0,h*.5,0,half*2-.231,h,1.533,0xb9b6ac,'pierFace',.687)
    b.box(0,.091,0,half*2-.246,.164,1.62,0x999589,'pierFace')
    for(const sign of [-1,1]){
      b.box(sign*(half-.783),h+.058,0,.917,.249,1.27,0x787667,'pierFace')
      if(!b.level)b.box(sign*(half-.783),h+.078,0,.988,.059,1.291,0x393934)
    }
  })
}

export function portalFrames(b){
  const fw=b.region.motorways
  if(!fw||b.cx<559||b.cx>724||b.cz<301||b.cz>451)return
  for(const [id,stations,paired] of crossing){
    const route=fw.routes.get(id)
    if(!route)continue
    for(const k of stations)if(k<route.count)bearing(b,route,fw.station(route.first+k),paired)
  }
}
