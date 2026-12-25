// Harbour Hockey centre between the blue and green pitches.
// See scripts/auckland/hockey-centre.md. +U south, +V west.
import {laneStamp} from './architecture-plan-stamp.js'
import {vicinityStamp} from './architecture-passage-stamp.js'

export const hockeyCentreID=-999818140
export const hockeyAxis=[-3712.1598,-12337.1679,Math.atan2(.9887594,.14951538)]
const [X,Z,angle]=hockeyAxis,c=Math.cos(angle),s=Math.sin(angle)
export const hockeyPoint=(u,v)=>[X+c*u-s*v,Z+s*u+c*v]
export const centreWall=[-19.8,47.87,-51.43,-35.84]
export const hockeyEdge=[
  [-29.19,-31.33],[-18.35,-31.33],[-18.35,-32.32],[-16.27,-32.32],[-16.27,-31.33],
  [16.16,-31.33],[16.16,-32.32],[18.38,-32.32],[18.38,-31.33],[50.63,-31.33],
  [51.19,-33.47],[51.47,-34.50],[56.54,-53.55],[37.32,-53.55],[32.97,-54.58],
  [6.26,-54.58],[1.91,-53.55],[-25.28,-53.55],[-28.63,-34.50],[-28.81,-33.47]
]
const ring=hockeyEdge.flatMap(([u,v])=>{
  const [x,z]=hockeyPoint(u,v)
  return [Math.round((x+4800)*10),Math.round((z+13200)*10)]
})
const title='Harbour Hockey'
const plan=[hockeyCentreID,ring,318,89,124,16054522,6,2,0,title,[],[]]
const signed=JSON.stringify(plan)
export const isHockeyCentre=r=>r?.[0]===hockeyCentreID&&JSON.stringify(r)===signed

const former=[hockeyCentreID,[11150,8292,11270,9072,11493,9094,11372,8301],330,97,97,16054522,
  6,1,0,title,[],[],null,[-28,11257,8517,34,14,10,11310,8707,34,24,10,11320,8781,34,14,9,11329,8981,24,14,12]]
const profile=[89,333,8,7,10,127,-49]
const home=[3788158,[11392,8899,11483,8889,11496,9004,11406,9015],323,89,110,14213348,
  1,3,1,null,null,null,null,null,profile]

// The original dwelling also anchors a separate open-space registration.
// Retain it through that earlier check, then replace the matched pair.
export function registerHockeyCentre(objects,detailed){
  if(!objects.r)return
  const q=objects.b.findIndex(r=>r[0]===hockeyCentreID),k=objects.b.findIndex(r=>r[0]===home[0])
  if(q<0||k<0||JSON.stringify(objects.b[k])!==JSON.stringify(home)||
    JSON.stringify(objects.b[q])!==JSON.stringify(detailed?former:former.slice(0,12))||
    vicinityStamp(objects,[home,former],6)!==3229935480)return
  // Infer the bends around the measured end stairs within the paved
  // margins. Preserve all existing junctions, path widths and gates.
  const path=objects.r.find(r=>r[0]===1228324234)
  const turn=objects.r.find(r=>r[0]===1228324236)
  if(!path||!turn||laneStamp(path)!==2161555901||laneStamp(turn)!==1636309313)return
  path[7].splice(20,0,22787,16757,22785,16676,22788,16625,22786,16595,22776,16514)
  turn[7].splice(12,0,22723,18179,22863,18216,22974,18264,23028,18255)
  // The practice pitch lights also constrain this path. Keep both
  // junctions and steer around the surveyed bases. Only the south
  // corner (21254,18380) is replaced. All other nodes survive.
  // See scripts/auckland/turf-lights.md for the cross-sections.
  turn[7].splice(8,2,21175,17713,21184,17758,21187,17773,21184,17794,
    21170,17838,21172,17866,21182,17930,21203,18028,21252,18263,
    21271,18360,21282,18376,21286,18397,21413,18381,22510,18210,22614,18194)
  turn[7].splice(4,0,21021,16828,21035,16937,21046,16977)
  turn[7].splice(2,0,22260,16101,22226,16107,22157,16123)
  objects.b[q]=JSON.parse(signed)
  objects.b.splice(k,1)
  return true
}

// Earlier return-roof recovery can already own this AKV2 span.
// Supersede only that precise recovered envelope.
const packed=[3788158,[11406,9015,11496,9004,11483,8889,11392,8899],323,89,96,12962763,
  1,3,1,[8425108,812,12],null,null,null,null,profile]
export const hockeySpans=[119791,155559,[8428,73,1393570482,null,packed],[117425,42,578048331,plan]]

// The survey follows the projecting eaves. Restore ground-level
// passage under the deck. Visible piers and stairs carry local hits.
export function centreApproach(x,z,r){
  const u=(x-X)*c+(z-Z)*s,v=(z-Z)*c-(x-X)*s
  const [a,b,d,e]=centreWall
  return u<a-r||u>b+r||v<d-r||v>e+r
}
