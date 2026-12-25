// LINZ 3920707 and OSM 23907260. The old six-corner ring combined
// a low service roof and the high gable. Its long sides follow the
// eaves, beyond the open paths between the roof and the wall line.
const id=3920707
const original=[id,[851,11399,1043,11474,1016,11542,975,11526,931,11639,781,11580],
  27,65,87,13484206,6,1,2,'Centra Forklifts',[],[]]
const plan=[id,[851,11412,996,11462,938,11630,793,11580],27,62,89,13484206,6,1,0,'Centra Forklifts',[],[]]
const before=JSON.stringify(original),after=JSON.stringify(plan)
export const forkSpans=[986,1350,[44,76,1940454480,plan]]
export function forkHost(r){
  return r[0]===id&&JSON.stringify(r)===after
}
export function applyForklifts(rows){
  const i=rows.findIndex(r=>r[0]===id)
  if(i>=0&&JSON.stringify(rows[i])===before)rows[i]=JSON.parse(after)
}

const axis=[2311.114,-1255.021,Math.PI/9-Math.atan(.017)]
const c=Math.cos(axis[2]),s=Math.sin(axis[2])
const point=(u,v)=>[axis[0]+u*c-v*s,axis[1]+v*c+u*s]
const local=(x,z)=>[(x-axis[0])*c+(z-axis[1])*s,(z-axis[1])*c-(x-axis[0])*s]
const rect=(l,a,r,d)=>[...point(l,a),...point(r,a),...point(r,d),...point(l,d)]
const ridge=x=>-51.45037+.004531*(x-171)
const height=(x,z)=>11.61818-.001922*(x-171)-.26841*Math.abs(z-ridge(x))
const l=163.216,r=178.581,a=-60.32,d=-42.54
const plane=(edge,base,colour,h)=>({edge,base,colour,h})
// Measured roof edges and returns at the bases are distinct. These
// are service volumes in the yard. Do not assign extra addresses or
// let their plate heights promote them to the main ridge.
const low=[
  plane([179.14,-60.61,183.51,-54.31],[179.46,-60.43,183.16,-54.4],0xb09f88,
    (x,z)=>5.391-.00105*(x-181)-.00438*(z+51)),
  plane([180.17,-53.68,183.51,-47.38],[180.37,-53.42,182.97,-47.54],0xd5d5d0,
    (x,z)=>5.113+.04715*(x-181)+.00704*(z+51)),
  plane([180.08,-47.17,183.46,-40.81],[180.32,-47,183.17,-40.99],0xd3d2ce,
    (x,z)=>5.10221+.0394*(x-181)-.01026*(z+51))
]
const covers=[
  plane([l,-61.72,r,a],null,0x9d9a94,(x,z)=>6.27845-.00131*(x-171)+.10795*(z+60.94)),
  plane([l,d,r,-41.29],null,0x969391,(x,z)=>6.28464-.00028*(x-171)-.15208*(z+41.94)),
  plane([161.846,-54.63,l,-43.89],null,0x989e9e,(x,z)=>5.21357+.00518*(x-181)+.00172*(z+51))
]
const edge=[163.03,-61.646,178.99,-41.32]
export const forklifts={axis,point,local,rect,ridge,height,l,r,a,d,low,covers,edge}
