// O’Connell Street. u increases north from Freyberg Place to Shortland
// Street, v east from the carriageway. LINZ 2024 BA32_1000_3604 and
// Auckland 2024–25 7.5 cm orthophotography, checked against street views
// from Boffa Miskell and public architectural records. Heights are NZVD.
export const oc={
  x:1548.4,z:-968.42,c:.21840131145635394,s:-.975859040617109,
  insurance:3973312,traders:3973294,norfolk:3973310,hotel:3972992,
  chancery:3973334,royal:-165254630257,general:3972890
}
const {x:X,z:Z,c:C,s:S}=oc
export const ocFrame=[X,Z,Math.atan2(S,C)]
export const discCentre=[55.01,15.487,-1.6]
export const ocPoint=(u,v)=>[X+C*u-S*v,Z+S*u+C*v]
export const ocLocal=(x,z)=>[C*(x-X)+S*(z-Z),-S*(x-X)+C*(z-Z)]
const westWall=u=> -5.291-.276*(u-44.704)/53.429
const west=u=>[u,westWall(u)]
const east=u=>[u,5.008-.353*(u-5.097)/32.712]
const tip=[.855,11.696],curve=[[5.097,5.008],[3.286,5.618],[1.802,6.77],[.839,8.42],[.549,10.329]]
const high=[42.065,-35.853],split=[42.469,-34.508]
const hotelCorner=[98.133,-5.567],shortland=[101.088,-17.09],link=[103.783,-18.356]
const under=[45.971,-19.408],house=[55.119,-19.045],division=[68.557,-17.877]
const angle=[57.986,-25.55],back=[69.515,-27.967],lower=[69.913,-36.714]
const chambers=[42.734,4.68],rear=[42.737,6.524]
// The cadastral outline contains the cornice above the shared surface.
// Wall returns at 10–16 m, between the string courses, are ~1.2 m back.
const south=[52.344,5.255],north=[63.601,5.154]
const generalEnd=[96.984,4.948]
const upper=[29.304,28.205],start=east(29.304)

const rows=new Map()
export const ocVolumes=[]
function building(id,name,wall,peak,rim,ring){
  let sections=rows.get(id)
  if(!sections)rows.set(id,sections=[])
  const row={id,name,wall,peak,rim,ring}
  sections.push(row)
  ocVolumes.push([id,ocFrame,[[ring,4.64,rim]]])
  return row
}
export const ocSections=id=>rows.get(id)

// West. The two art deco facades are contiguous but their hipped roofs
// have different eave heights. At Vulcan Lane the measured polygon spans
// O’Connell House, Administrator House, the hotel and High St frontage.
building(oc.insurance,'insurance',25.527,26.964,26.813,[
  [10.233,-5.467],[17.392,-5.532],[18.854,-21.435],[10.805,-21.683]])
building(oc.traders,'traders',22.398,24.365,23.658,[
  [17.392,-5.532],[30.06,-5.703],[31.219,-21.128],[18.854,-21.435]])
building(oc.norfolk,'norfolk',27.801,30.151,28.865,[
  [30.06,-5.703],[40.082,-5.794],split,high,[40.849,-36.708],[32.388,-36.966]])
building(oc.hotel,'oconnell',25.467,26.91,26.548,[
  west(44.704),west(54.86),house,under])
export const admin=building(oc.hotel,'administrator',17.849,17.949,18.462,[
  west(54.86),west(66.13),division,house])
building(oc.hotel,'hotel',18.76,20.516,19.995,[
  west(66.13),hotelCorner,shortland,division])
building(oc.hotel,'corner',18.484,20.062,19.574,[
  division,shortland,link,[108.294,-35.437],[107.987,-36.212],[83.113,-36.516],[80.227,-23.931],back])
building(oc.hotel,'court',26.637,27.899,27.565,[
  house,division,back,lower,[57.55,-36.919],angle])
building(oc.hotel,'high',18.132,20.263,19.754,[
  back,[80.227,-23.931],[83.113,-36.516],lower])
building(oc.hotel,'upperLane',29.868,32.743,30.359,[
  under,house,angle,[57.55,-36.919],[48.603,-37.119],[47.466,-36.446]])

// East. The corner turret is distinct in both the roof imagery and the
// laser. Its conic fit uses 2024 returns on the sheet-metal cladding.
export const lantern={x:5.828,z:10.474,r:5.092,peak:40.578}
building(oc.chancery,'chancery',31.649,31.688,32.824,[
  start,...curve,tip,[6.238,28.424],upper])
building(oc.chancery,'east',31.331,31.388,32.19,[
  [37.809,4.655],start,upper,[40.697,28.09],[40.585,25.758],[44.176,25.774],
  [44.244,27.911],[48.344,27.916],[48.351,25.659],[52.549,25.642],[52.484,18.484],
  [54.013,18.449],[53.964,14.566],[52.435,14.601],[52.371,10.584],[42.74,10.691],rear,[37.812,6.499]])
building(oc.chancery,'vulcan',27.851,27.928,28.713,[
  south,chambers,rear,[42.74,10.691],[52.371,10.584]])
// The synthetic inner island did not fill the block between the two
// surveys. LAZ returns on a level roof at 24.51 run to both party walls.
const royalRear=[63.679,14.439]
export const royal=building(oc.royal,'royal',24.489,24.546,25.418,[
  north,south,[52.435,14.601],royalRear])
export const general=building(oc.general,'general',41.72,42.141,42.371,[
  generalEnd,north,[63.788,27.328],[92.933,27.057]])

function facade(row,count){
  const [[a,b],[c,d]]=row.ring
  const span=Math.hypot(c-a,d-b)
  const tx=(c-a)/span,tz=(d-b)/span,x=(a+c)*.5,z=(b+d)*.5
  return {x,z,span,count,tx,tz,pitch:(span-.934)/count,
    at:(u,v)=>[x+tx*u-tz*v,z+tz*u+tx*v]}
}
export const adminFace=facade(admin,5)
export const generalFace=facade(general,9)
export const adminUplights=[-4.942,-2.715,2.715,4.942]
export const generalUplights=Array.from({length:10},(_,i)=>(i-4.5)*generalFace.pitch)

export function ocStoreBlocked(x,z,r){
  const [u,v]=ocLocal(x,z)
  if(u<south[0]-r||u>generalEnd[0]+r)return false
  if(u>north[0]){
    // Pilasters project out of the window plane along the arcade.
    const face=north[1]+(u-north[0])*(generalEnd[1]-north[1])/(generalEnd[0]-north[0])
    return v>face-r-.137&&v<face+.781
  }
  const face=south[1]+(u-south[0])*(north[1]-south[1])/(north[0]-south[0])
  return v>face-r&&v<14.481+r
}
