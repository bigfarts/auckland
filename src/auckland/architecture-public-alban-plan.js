// Saint Alban the Martyr, 443 Dominion Road. Local +u runs west up
// the court, +v north, as in streetscape-alban.js. The 23-point survey
// outline joins the church, early timber nave and rear hall into one
// footprint. Split at the returns in BA31_1000_4150 to recover the
// south entrance and the semicircular east end.
export const alban={id:3967772,x:-196.85,z:3061.55,c:-.962519,s:-.271214,
  centre:37.478,half:1.19,porch:5.018,
  stairs:[[3.412,52.058],[3.771,52.212],[4.137,52.347]]}
export const apse={u:27.586,v:13.882,r:4.015,eave:58.657,peak:62.293}
export const apsePoint=(y,t,r=apse.r)=>[apse.u-r*Math.cos(t),y,apse.v+r*Math.sin(t)]
export const albanPlan={
  chancel:[apse.u,9.867,30.694,17.897,50.32,58.657],
  nave:[30.694,9.536,44.128,18.274,49.18,58.895],
  tower:[30.742,5.044,35.826,10.056,51.16,63.994],
  porch:[35.826,alban.porch,39.155,9.625,51.27,54.922],
  south:[39.155,6.928,43.993,9.617,50.19,54.711],
  north:[27.347,17.779,30.684,20.739,49.88,55.46],
  transept:[30.684,17.779,35.753,21.415,49.12,58.094],
  aisle:[35.753,18.261,43.964,20.953,48.83,54.73],
  timber:[43.964,9.849,58.84,17.905,45.512,56.356],
  lobby:[57.318,17.771,59.747,20.891,45.512,52.931],
  rear:[44.073,17.904,47.321,20.956,48.16,54.159],
  hall:[49.991,20.956,59.596,41.469,44.83,52.45],
  link:[47.284,17.93,58.815,20.956,45.12,52.306],
  vestry:[48.109,7.235,55.557,9.855,45.34,53.584]
}
const {x,z,c,s,stairs,centre,half,porch}=alban
const blocks=Object.values(albanPlan)
const arc=Array.from({length:17},(_,i)=>{
  const [u,,v]=apsePoint(0,Math.PI*(i/16-.5))
  return [u,v]
})
export const albanVolume=[alban.id,[x,z,Math.atan2(s,c)],[
  ...blocks,[arc,albanPlan.chancel[4],apse.eave],
  [25.367,11.656,30.695,16.108,apse.eave,61.051],
  [30.694,11.59,44.128,16.417,58.895,61.449],
  [43.964,11.94,58.84,15.901,56.356,59.644],
  [52.24,20.956,57.46,41.469,52.45,53.859]
]]

export function albanBlocked(X,Z,r){
  const dx=X-x,dz=Z-z,u=dx*c+dz*s,v=dz*c-dx*s
  if(Math.hypot(u-apse.u,v-apse.v)<=apse.r+r+.025)return true
  for(const [a,b,d,e] of blocks)if(u>a-r-.02&&u<d+r+.02&&v>b-r-.02&&v<e+r+.02)return true
  return u>30.04-r&&u<30.748+r&&v>6.31-r&&v<8.63+r
}
export function albanFloor(X,Z){
  const dx=X-x,dz=Z-z,u=dx*c+dz*s,v=dz*c-dx*s
  if(v>porch||Math.abs(u-centre)>half)return
  for(let i=stairs.length-1;i>=0;i--)if(v>=stairs[i][0])return stairs[i][1]
}
