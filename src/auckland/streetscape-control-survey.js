// Balmoral / Dominion, BA32_1000_4250. The four turn lanes each have
// a one-way, kerb-height zebra. AT's post inventory predates the raised
// islands. The 2024 surface returns and 7.5 cm orthophoto locate the
// crossings, masts and repeats. Fit the bases out to the modelled kerb.
// Local u follows Dominion south, v along Balmoral to the west.
const X=-284.208,Z=3371.49,C=-.26865758868318446,S=.9632357447909297
export const balmoralFrame={x:X,z:Z,c:C,s:S}
function point(u,v){
  return {x:X+C*u-S*v,z:Z+S*u+C*v}
}
function axis(u,v,c,s){
  const d=Math.hypot(c,s)
  return {...point(u,v),tx:(C*c-S*s)/d,tz:(S*c+C*s)/d}
}
const close=(p,q,r)=>Math.abs(p.x-q.x)<r&&Math.abs(p.z-q.z)<r

// The main carriageways have two connected signal nodes. The two
// unsignalled merges almost 50 m away have four graph arms as well.
const merges=[
  {...point(-54.081,-.756),road:128137826},
  {...point(47.474,-.117),road:128138181}
]
export function unsignalledMerge(j,roads){
  if(Math.abs(j.x-X)>24||Math.abs(j.z-Z)>56)return false
  return merges.some(p=>close(j,p,.65)&&roads.some(e=>e.id===p.road))
}

const walk=(u,v,c,s,half)=>({...axis(u,v,c,s),half,width:2.156})
const mast=(u,v,arm=0,side=1)=>({...point(u,v),arm,side})
const north=point(-6.483,-.017),south=point(6.113,.104)
// Inbound road -> tall cantilever, far-side repeater, median repeater.
// Both opposing traffic heads on the arm use the single controller.
const approaches=new Map([
  [128137828,{node:north,
    turns:[1,0,0],
    masts:[mast(-12.452,13.478,6.59),mast(-11.16,-13.615),mast(-.155,14.146,0,-1)],
    walks:[walk(-6.585,10.878,0,-1,5.29),walk(6.025,10.878,0,-1,3.692)]}],
  [613531949,{node:north,
    centrePocket:true,stop:8.594,turnAt:13.58,bus:[.398,8.841],opposite:[.327,8.502],
    masts:[mast(-15.014,-10.215,5.56),mast(13.348,-9.555)],
    walks:[walk(-12.781,-.136,1,0,9.522)]}],
  [613531938,{node:south,
    turns:[1,0,0],
    masts:[mast(12.886,-11.134,8.21),mast(10.213,13.123),mast(.078,-14.555,0,-1)],
    walks:[walk(-6.50,-11.526,0,1,3.694),walk(6.041,-11.526,0,1,5.294)]}],
  [613531939,{node:south,
    centrePocket:true,stop:7.762,turnAt:10.124,bus:[.386,6.786],opposite:[15.694,24.834],
    masts:[mast(13.098,8.849,4.899),mast(-14.635,9.851)],
    walks:[walk(11.526,.068,-1,0,7.994)]}]
])
export function measuredApproach(j,e){
  const p=approaches.get(e.id)
  if(p&&close(p.node,j,.65))return p
}

// Through traffic runs between the outside bus lane and the right
// turn bay, which is centred on the two-way road's survey polyline.
export function pocketOffset(id){
  if(id===613531949||id===117594119||id===613531939)return 2.982
}

function platform(id,u,v,c,s,offset,bars,beacons){
  const deck=1.867,entry=1.011,exit=2.408
  return {...axis(u+s*offset,v-c*offset,c,s),id,bars,beacons,swedish:true,
    deck,entry,exit,extent:deck+exit,height:.132,half:2.06,width:3.432,
    breaks:[-deck-entry,-deck,deck,deck+exit]}
}
const platforms=[
  platform(128137826,-17.836,18.325,-.6541,-.7564,.335,5,[[-2.318,2.536],[-2.318,3.116]]),
  platform(128138178,-16.007,-15.043,.5493,-.8356,.183,4,[[2.201,2.768],[2.201,2.884]]),
  platform(128138177,14.522,15.447,-.491,.871,.037,4,[[-2.201,2.652],[2.318,3]]),
  platform(128138181,14.747,-14.571,.475,.88,.122,5,[[3.137,2.536],[2.201,3.116]])
]
const byRoad=new Map(platforms.map(q=>[q.id,q]))
export const platformOnRoad=id=>byRoad.get(id)
export function surveyTables(x,z,r){
  if(Math.abs(x-X)>r+28||Math.abs(z-Z)>r+28)return []
  return platforms.filter(p=>Math.abs(p.x-x)<r&&Math.abs(p.z-z)<r)
}
