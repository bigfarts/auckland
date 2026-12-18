import {stations,section,nearbyPlatforms,localPoint} from './station-index.js'
import {druryBarrier} from './station-drury-plan.js'
import {westBarrier,mainBarrier} from './station-paerata-plan.js'

// Closed timber station rooms occupy only part of each surveyed roof.
// Retain the verandas as walkable platform, including around both ends
// of the Remuera and Penrose island buildings.
const sites=new Map()
function add(name,i,l,r,a,b,shape){
  const s=stations.get(name)[i]
  const u=(l+r)*.5,v=(a+b)*.5
  const h=Math.max(section(s,l).ay,section(s,r).ay)+.046
  const m={s,l,r,a,b,u,v,y:h,w:r-l,d:b-a,...shape}
  if(!sites.has(s))sites.set(s,[])
  sites.get(s).push(m)
}
const cream=0xf1dbab,burgundy=0x702328,carmine=0x994637
add('Remuera',0,-17.647,10.932,-2.984,2.156,{
  wall:cream,trim:burgundy,roof:0x994336,h:3.889,rise:1.282,bays:10,terracotta:true,
  awning:[2.538,2.659],bullnose:true,flues:[-.3,.255]})
add('Remuera',0,16.219,21.897,-2.209,2.361,{
  wall:cream,trim:burgundy,roof:0x963934,h:5.966,rise:1.284,bays:4,terracotta:true,signal:true})
add('Penrose',0,-25.259,1.031,-2.099,3.028,{
  wall:0xe4d8ba,trim:0x513633,roof:carmine,h:3.317,rise:.978,bays:9,
  awning:[3.043,3.121],continuous:true,flues:[-.264]})
add('Parnell',0,-27.083,16.435,-7.584,-1.669,{
  wall:0xeacf9d,trim:0x462c20,roof:0x893b35,h:3.887,rise:1.571,bays:14,terracotta:true,
  awning:[2.824,2.619],truss:true})
add('Glen Eden',1,-70.806,-55.485,-.333,4.064,{
  wall:0xd49f7c,trim:0x542920,roof:0x426653,h:3.374,rise:1.176,bays:5,
  awning:[2.879,2.236],bullnose:true})
add('Swanson',0,-63.834,-42.889,-9.126,-3.141,{
  wall:0xe5dfc4,trim:0x2c443c,roof:0x9a493b,h:3.17,rise:1.124,bays:7,
  awning:[2.276,2.419],truss:true,continuous:true})

add('Papakura',0,16.126,40.273,28.878,34.591,{
  wall:0xbcc5be,trim:0xebe9da,roof:0x34514b,h:3.627,rise:1.176,bays:10,
  y:20.534,awning:[2.869,2.942],passage:4.813,truss:true})
add('Henderson',1,44.584,70.116,-16.885,-12.343,{
  wall:0xf1dfb7,trim:0x702a1e,roof:0x924136,h:3.021,rise:1.048,bays:8,
  y:15.938,awning:[.651,3.016],continuous:true,truss:true})

// Other enclosed service volumes with no pass-through. Each record
// stores local horizontal bounds followed by floor and ceiling.
const closedRooms=new Map()
function block(name,order,...boxes){
  closedRooms.set(stations.get(name)[order],boxes)
}
block('Drury',0,
  [-10.927,-8.119,3.891,6.483,10.96,21.462],
  [-24.822,-22.174,-14.756,-12.316,10.97,21.462],
  [-36.66,-20.013,3.958,6.723,9.735,11.711],
  [-39.576,-20.015,-18.74,-15.954,9.904,11.725])
block('Paerata',0,
  [-57.876,-55.461,-10.481,-8.346,44.019,54.72],
  [-65.132,-62.689,-27.395,-24.861,43.938,54.72],
  [-57.911,-36.772,-8.14,-5.53,43.313,44.989],
  [-57.901,-37.898,-27.688,-24.838,43.129,45.12])
block('Ellerslie',0,
  [-118.8,-87.91,13.581,20.747,33.12,38.96],
  [-96.069,-93.109,.036,2.792,32.621,41.04],
  [-84.238,-81.486,15.069,18.222,34.531,41.11])
block('Grafton',0,
  [42.186,44.901,-1.314,1.458,65.889,74.597],
  [-46.846,-46.282,-.146,.518,66.03,71.966],
  [-85.268,-84.708,.314,.975,66.26,71.693],
  [38.349,38.904,-.217,.446,65.728,71.279],
  [81.814,82.389,.857,1.536,65.65,70.751])
block('Mt Albert',0,
  [-69.241,-66.428,1.281,3.417,46.429,54.728],
  [-76.753,-76.144,1.035,1.887,46.32,51.345])
block('Kingsland',0,
  [40.066,40.498,-1.549,-1.116,47.68,51.425],
  [31.257,31.684,-1.472,-1.032,47.685,51.976],
  [22.406,22.812,-1.672,-1.262,47.39,52.493],
  [13.858,14.286,14.438,14.867,46.054,52.373])
block('Te Mahia',0,
  [-90.002,-87.231,-4.06,-1.507,16.793,27.008],
  [-90.552,-87.731,15.982,18.487,14.294,27.008],
  [-89.456,-86.694,-21.006,-18.43,16.006,27.008])
block('Takaanini',0,
  [86.097,88.828,-1.618,.947,16.29,26.287],
  [84.495,87.283,-16.185,-13.576,15.425,26.287])
block('Glen Innes',0,
  [37.182,39.404,-2.249,-.031,23.143,31.91],
  [32.848,35.245,-16.247,-13.981,20.61,31.91])
block('Middlemore',0,
  [11.963,14.658,-3.212,-.657,10.398,21.327],
  [15.173,18.013,14.232,16.897,10.729,21.318],
  [5.978,8.821,23.164,25.877,9.909,21.336])
block('Pukekohe',0,
  [31.768,34.372,-21.515,-18.872,61.824,71.624],
  [49.447,52.167,-1.665,.978,61.52,71.626],
  [36.011,38.992,18.572,21.319,60.99,71.627])
block('Sylvia Park',0,
  [47.324,49.877,-1.736,.638,10.415,20.843],
  [44.669,47.255,9.12,11.469,9.179,20.841])
block('Panmure',0,
  [47.234,49.852,-1.529,.678,20.088,30.394],
  [35.461,38.241,-16.052,-13.756,20.116,30.393],
  [54.08,58.835,-12.371,-8.693,26.51,29.66],
  [32.954,34.007,-11.368,-5.849,26.11,29.93])
block('Otahuhu',0,
  [76.831,79.447,-1.543,.744,10.931,21.334],
  [77.058,79.661,-17.447,-15.117,11.268,21.354],
  [76.574,79.261,-26.857,-24.555,11.232,21.359],
  [67.402,70.919,-77.838,-53.196,12.06,22.477],
  [80.113,88.321,-75.388,-56.795,12.06,21.93])
block('Henderson',0,
  [-120.506,-118.118,-3.585,-1.277,16.132,26.025],
  [-122.202,-119.343,-24.559,-21.826,14.232,26.041],
  [-102.445,-99.576,30.085,32.773,14.658,26.042])
block('Papakura',0,
  [-17.312,-14.538,-1.303,1.462,19.682,30.673],
  [-20.391,-17.953,26.394,29.368,19.94,30.673])
block('The Strand',0,
  [-74.621,-57.716,18.377,23.097,6.204,9.416],
  [134.483,149.349,15.449,20.941,4.31,10.72],
  [135.713,140.788,23.704,28.104,4.312,9.548],
  [135.436,136.14,23.67,40.56,4.413,9.637],
  [136.261,145.312,35.412,40.614,4.512,9.711],
  [144.901,145.194,20.959,35.369,4.708,9.544],
  [137.687,138.55,28.957,31.946,4.959,6.305],
  [138.208,140.57,28.191,28.862,4.951,6.71])
const none=[]
export const heritageHouses=s=>sites.get(s)||none
export function stationBuildingAt(x,z,prior){
  for(const s of nearbyPlatforms(x,z)){
    const houses=sites.get(s),rooms=closedRooms.get(s)
    if(!houses&&!rooms)continue
    const [u,v]=localPoint(s,x,z)
    if(s.name==='Drury'&&!s.order&&druryBarrier(u,v,prior))return true
    if(s.name==='Paerata'&&!s.order&&(westBarrier(u,v,prior)||mainBarrier(u,v,prior)))return true
    for(const [l,r,a,c,y,h] of rooms||none){
      if(prior!=null&&(prior+1.743<y||prior>h-.08))continue
      if(u>l-.192&&u<r+.192&&v>a-.192&&v<c+.192)return true
    }
    for(const m of houses||none){
      if(m.passage&&Math.abs(u-m.u)<m.passage*.5-.263)continue
      if(prior!=null&&Math.abs(prior-m.y)>m.h+.239)continue
      if(u>m.l-.235&&u<m.r+.235&&v>m.a-.235&&v<m.b+.235)return true
    }
  }
  return false
}
