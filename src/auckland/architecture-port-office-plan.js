// NZTM, NZVD2016. The office at the head of the workshop lane is
// a single enclosed building. Keep the stair outside its ground ring.
// This is the 2024 structure; the name is a source label only.
const id=3920709
const from=[id,[321,11197,793,11364,716,11584,244,11417],29,94,94,15328739,6,1,0,'Multi Cargo Office',[],[]]
const plan=[id,[281,11186,790,11362,715,11578,250,11417,274,11347,236,11334,256,11274,251,11273],
  29,73,104,15328739,6,1,0,'Multi Cargo Office',[],[]]
const before=JSON.stringify(from),after=JSON.stringify(plan)
export const cargoSpans=[986,1350,[120,22,816788701,plan]]
export function cargoOffice(r){
  return r[0]===id&&JSON.stringify(r)===after
}
export function applyCargoOffice(rows){
  const i=rows.findIndex(r=>r[0]===id)
  if(i>=0&&JSON.stringify(rows[i])===before)rows[i]=JSON.parse(after)
}

const axis=[2311.114,-1255.021,Math.PI/9-Math.atan(.017)]
const c=Math.cos(axis[2]),s=Math.sin(axis[2])
const west=106.57,east=155.84,top=-63.07,end=-40.17,step=141.04
function pitch(crest,fall,mid,drift,rise){
  const centre=x=>mid+drift*(x-128)
  return {across:true,breaks:[centre],
    height:(x,z)=>crest+rise*(x-128)-fall*Math.abs(z-centre(x))}
}
const hall={left:west,top,right:step,end,tone:0xdcdad4,skin:0xacaeac,
  ...pitch(13.25849,.26556,-51.63906,.00421,-.0000338)}
const centre={left:step,top:-57.28,right:east,end:-45.95,tone:0xd4c8bb,skin:0x9d9993,
  ...pitch(12.66653,.28521,-51.63082,.00244,-.000613)}
const shoulders=pitch(10.82961,.26823,-51.77397,.009383,-.00187)
const front={left:step,top,right:east,end:centre.top,tone:0xa59e90,skin:0xafa99d,...shoulders}
const back={...front,top:centre.end,end}
const small=(left,top,right,end,tone,height,breaks=[])=>({left,top,right,end,tone,height,breaks,skin:0x939996})
// The narrow high plane and the lower return share a lateral step.
// The cover extends west of the wall by about half a metre, to where
// the last roof points overlap the first returns on the asphalt.
const crown=104.33
const steep=small(102,-61.59,104.52,-53.92,0x9c9688,
  (x,z)=>8.8065+1.2207*(Math.min(crown,x)-104)+.0049*(z+58),[()=>crown])
const hip=small(102,top,104.52,steep.top,0xb4afa1,
  (x,z)=>7.977-.0024*(x-104)+.3547*(z+58))
const low=small(104.52,top,west,steep.end,0x998f80,
  (x,z)=>6.9402-.3627*(x-104)-.0027*(z+58))
const leanTo=small(102.56,steep.end,west,-47.64,0x94918a,
  (x,z)=>4.5935-.0008*(x-104)+.1037*(z+58))
const sections=[hall,front,centre,back,steep,hip,low,leanTo]
const enclosed=(x,z)=>sections.find(q=>x>=q.left&&x<=q.right&&z>=q.top&&z<=q.end)
export function cargoHeight(x,z){
  const dx=x-axis[0],dz=z-axis[1],u=c*dx+s*dz,v=c*dz-s*dx
  const section=enclosed(u,v)??sections.find(q=>u>=q.left-.08&&u<=q.right+.08&&v>=q.top-.08&&v<=q.end+.08)
  return section?.height(u,v)??10.2
}
export const cargo={axis,sections,enclosed,hall,front,centre,back,steep,hip,low,leanTo,
  stair:[[-58.31,2.822],[-54.18,5.766],[-53.58,5.766],[-49.96,8.463]]}
