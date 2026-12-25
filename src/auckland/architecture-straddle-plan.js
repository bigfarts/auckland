// Straddle Station, LINZ 3920703 and OSM 531457293. Four tagged
// levels interpreted as external service landings. The east face is
// clear beneath one tall roof. Keep the three surveyed walls solid.
const id=3920703
const old=[id,[892,11794,1010,11842,977,11924,859,11876],24,154,154,15394786,1,4,0,'Straddle Station',[],[]]
const plan=[id,[891,11798,1007,11838,978,11923,862,11883],24,151,156,15394786,6,4,0,'Straddle Station',[],[]]
const before=JSON.stringify(old),after=JSON.stringify(plan)
export const stationSpans=[986,1350,[22,22,2718495459,plan]]
export function straddleStation(r){
  return r[0]===id&&JSON.stringify(r)===after
}
export function applyStation(rows){
  const i=rows.findIndex(r=>r[0]===id)
  if(i>=0&&JSON.stringify(rows[i])===before)rows[i]=JSON.parse(after)
}

const axis=[2311.114,-1255.021,Math.PI/9-Math.atan(.017)]
const c=Math.cos(axis[2]),s=Math.sin(axis[2])
const point=(u,v)=>[axis[0]+u*c-v*s,axis[1]+v*c+u*s]
const local=(x,z)=>[(x-axis[0])*c+(z-axis[1])*s,(z-axis[1])*c-(x-axis[0])*s]
const left=179.625,right=191.901,top=-25.07,end=-16.16,tip=196.684
const height=(x,z)=>17.70044+.00027*(x-185.8)-.05239*(z+20.6)
const shield=x=>height(right,end)-1.598*(x-right)
const deck=[2.467,5.563,8.118,10.718,13.327]
const panel=(l,a,r,b)=>[...point(l,a),...point(r,a),...point(r,b),...point(l,b)]
const lean=(x,z)=>5.17483-.00398*(x-185.8)+.01827*(z+20.6)
const cover=panel(187.06,end,196.394,-13.174)

export const station={axis,point,local,left,right,top,end,tip,height,shield,deck,lean,cover}
export function straddlePass(x,z,r=0){
  const [u,v]=local(x,z)
  return u>left+.312+r&&v>top+.324+r&&v<end-.324-r
}
