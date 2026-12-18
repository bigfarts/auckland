// Former T&G building. Local +u follows Elliott Street to the north,
// +v points across it towards Smith & Caughey's. The two entrances to
// the public hall are shallow walkable vestibules. Beyond their glazing
// only the part visible from the street is modelled.
export const elliott={
  id:3972682,x:1234.9,z:-675.25,c:.3678151713406823,s:-.9298989190936962,
  left:-16.7032,corner:-6.579,right:11.847,annexe:19.3032,
  depth:48.103,ledge:25.242,roof:41.413,crown:51.227,cap:63.486
}
const {x,z,s,c,left,corner,right,annexe,depth,roof,crown,cap}=elliott
export const bays=(right-corner)/4
export const entries=[
  {centre:corner+1.5*bays,half:1.124,back:-1.977,level:17.648,slope:.069,fall:.089,head:20.984},
  {centre:corner+3.5*bays,half:1.238,back:-1.724,level:17.111,slope:.036,fall:.113,head:20.162}
]
export const lip=.274
export function elliottGrade(p,u,v){
  return p.level-(u-p.centre)*p.slope-v*p.fall
}
export function elliottAccess(X,Z,r){
  const dx=X-x,dz=Z-z,u=dx*c+dz*s,v=dz*c-dx*s
  return entries.some(p=>Math.abs(u-p.centre)<p.half-.076-r&&v>p.back+.089+r)
}
export function elliottFloor(X,Z){
  const dx=X-x,dz=Z-z,u=dx*c+dz*s,v=dz*c-dx*s
  if(v>lip)return
  for(const p of entries)if(v>=p.back&&Math.abs(u-p.centre)<p.half)
    return elliottGrade(p,u,v)
}
export function elliottBlocked(X,Z,r){
  const dx=X-x,dz=Z-z,u=dx*c+dz*s,v=dz*c-dx*s
  if(v<-.081||v>r+.308)return false
  for(const p of entries)if(Math.abs(Math.abs(u-p.centre)-p.half-.192)<.21+r)return true
  return false
}

export const lowerRing=[[left,0],[annexe,0],[19.011,-30.103],[6.512,-29.891],
  [6.311,-45.081],[13.776,-45.238],[13.799,-51.162],[7.374,-51.094],[7.493,-48.345],[left,-depth]]
export const upperRing=[[left,0],[right,0],[11.224,-13.924],[6.299,-14.068],
  [6.301,-44.739],[5.914,-47.954],[left,-depth]]
export const towerRing=[[left,0],[corner,0],[corner,-9.727],[left,-9.727]]
export const rearRing=[[.684,-41.656],[5.874,-41.304],[6.561,-45.186],
  [13.258,-46.583],[13.492,-50.814],[6.735,-48.069],[.626,-47.96]]
const notches=entries.flatMap(({centre:x,half:w,back:v})=>[[x-w,0],[x-w,v],[x+w,v],[x+w,0]])
export const elliottVolume=[elliott.id,[x,z,Math.atan2(s,c)],[
  [[lowerRing[0],...notches,...lowerRing.slice(1)],15.66,29.751],
  ...entries.map(({centre:x,half:w,back:v,head:h})=>[x-w,v,x+w,0,h,29.751]),
  [upperRing,29.751,roof],[towerRing,roof,crown],
  [rearRing,29.751,45.819],[-13.118,-7.153,-7.513,-1.85,crown,cap],
  // Preserve the slope above the Wellesley Street pavement.
  ...Array.from({length:6},(_,i)=>{
    const v=-depth*i/6,h=22.395-.083*v
    return [left-3.028,v-depth/6,left,v,h,h+.271]
  })
]]
