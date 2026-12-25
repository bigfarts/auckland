// NZTM / NZVD2016. The construction photo measures three 40 ft
// modules along the side wall. The 2024 laser locates both outer walls,
// end faces, the slight longitudinal fall and the fabric beyond them.
const id=-1050249811
const source=[id,[116,112,62,261,425,391,479,242],33,182,182,16447222,11,6,0]
const roof=[id,[94,96,38,258,389,380,445,217],33,144,191,16447222,11,1,0]
const before=JSON.stringify(source),after=JSON.stringify(roof)
const axis=[2424.1241,-1176.2243,.33346849]
const c=Math.cos(axis[2]),s=Math.sin(axis[2])
const half=18.57,span=8.595,radius=10.2202
const wall=18.288,out=8.548,inside=out-2.438,post=1.219
const floor=3.155,level=2.895,deck=floor+4*level,head=floor+5*level
const door=.93,lintel=5.441
const top=(x,z)=>12.1776-.000197*x+Math.sqrt(Math.max(0,radius*radius-z*z))
const point=(x,z)=>[axis[0]+x*c-z*s,axis[1]+z*c+x*s]
const local=(x,z)=>{
  const u=x-axis[0],v=z-axis[1]
  return [u*c+v*s,v*c-u*s]
}
const stairs=[-16.98,-2.49,-5.413]
export const maintenance={id,axis,point,local,half,span,radius,top,wall,out,inside,post,
  floor,level,deck,head,door,lintel,stairs}

export function maintenancePlan(r){
  return r[0]===id&&JSON.stringify(r)===after
}
export function applyMaintenance(rows){
  const i=rows.findIndex(r=>r[0]===id)
  if(i>=0&&JSON.stringify(rows[i])===before)rows[i]=JSON.parse(after)
}

// Neither historic skyline layer includes this open shelter. Match the
// entire old 2_-1 position stream before appending, without retiring any
// neighbouring triangle or changing its original owner.
export function extraMaintenance(i,j,p,n,len,hash){
  if(i===2&&j===-1&&n===127601&&len===168699&&hash(p,n,0,n)===1713302455)return JSON.parse(after)
}

// Enclose the two long stacks and the H cross-piece. A doorway crosses
// the bottom unit. Leave both servicing lanes open to the fabric soffit.
export function maintenanceColumn(x,z){
  const [u,v]=local(x,z),a=Math.abs(u),d=Math.abs(v)
  const roof=top(u,v)
  if(a<=wall&&d>=inside&&d<=out)return [0,roof]
  if(a<=post&&d<inside)return [d<door?lintel:0,deck,roof]
  return [roof-.08,roof]
}
