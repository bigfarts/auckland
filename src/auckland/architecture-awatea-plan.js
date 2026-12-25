// Ko Awatea 2 at Middlemore. U points east along the entrance wall,
// V into the building. See scripts/auckland/ko-awatea.md.
export const axis=[8073.6,11912.95,Math.atan2(.6,9.8)]
const [x,z,a]=axis,c=Math.cos(a),s=Math.sin(a)
export const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v]

export const west=-1.75,east=24.16,front=-1.06,back=12.09
export const left=10.44,right=17.6,porch=-7.46,recess=.88
export const split=12.1,edge=19.97,rear=27.34
// Exposed ground in the service court cuts diagonally into the rear link.
export const court=[[edge,rear],[edge,23.07],[17.07,14.86],[17.07,back]]
export const outline=[
  [west,recess],[west,rear],...court,[east,back],
  [east,front],[right,front],[right,porch],[left,porch],[left,recess]
]
function ring(path){
  return path.flatMap(([u,v])=>{
    const [x,z]=point(u,v)
    return [Math.round((x-7200)*10),Math.round((z-10800)*10)]
  })
}

// Different single-slope roofs for each wing. The high roof continues
// across the recessed door as a cantilever. Its upper return faces south.
export const main=(u,v)=>20.284+.0881*v+.0003*u
export const hall=(u,v)=>17.523-.0973*v-.0014*u
export const passage=(u,v)=>15.392-.0913*u+.0029*v
export const lobby=(u,v)=>11.589-.0954*v-.0016*u
export const high=[[west,front],[west,back],[11.88,back],[11.88,14.73],
  [15.04,14.73],[15.04,back],[east,back],[east,front]]
const low=[[west,front],[west,rear],[split,rear],[split,back],[east,back],[east,front]]
const link=[[west,front],[west,rear],...court,[east,back],[east,front]]
export const awateaID=-832770578
const record=JSON.stringify([awateaID,ring(outline),87,36,142,0xeeeef1,7,3,0,
  'Ko Awatea 2',[[63,ring(link)],[85,ring(low)],[142,ring(high)]],[]])
export function awateaPlan(r){
  return r?.[0]===awateaID&&JSON.stringify(r)===record
}

export const awatea={
  records:[record],stamp:3970840404,vertices:97875,indices:129399,checksum:243924222,
  routes:[[604385468,1724759738],[1223128091,3378743849],
    [1223128093,943055882],[1378568989,4044083717]]
}

// Join both the marked crossing and the east-west path. The trace
// narrows around two planted beds in the 2024 aerial.
const path=[[-1.92,1.02],[10.59,1.02],[10.59,-9.24],[23.96,-9.24],
  [23.96,-11.54],[1.55,-11.54],[1.55,-7.94],[5.91,-7.94],[6.78,-1.57],[-1.92,-1.57]]
const points=path.map(q=>point(...q))
const pad={entrance:awateaID,points,cx:points[0][0],cz:points[0][1],
  nx:s,nz:-c,left:0,back:0,width:12.51,depth:12.56}
const landing={pads:[pad],stalls:[]}
export function awateaApproach(r){
  if(awateaPlan(r))return landing
}
const distant=[awateaID,-1,ring([...path,path[0]]),[]]
export function awateaAprons(s,sites){
  return s.i===6&&s.j===9&&s.b?.some(awateaPlan)?sites.concat([distant]):sites
}
