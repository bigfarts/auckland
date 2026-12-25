// Yard controls in the same U,W metres as the registered wall survey.
// W points inward on the first elevation. On older parcels a matching
// ring and datum are required before using the independent control frame.
// See scripts/auckland/yard-survey.md for elevation and return evidence.
import {bandSurvey} from './architecture-band-plan.js'
import {laneStamp,structureStamp} from './architecture-plan-stamp.js'
import {sealDistance} from './road-footprint.js'

const concrete=1,aggregate=2,tar=3
const rockPier={plain:true,thickness:.457,fill:0x50493f,mortar:0xc2b8a3,joint:.094}
// About thirteen horizontal courses over the screen, with flush
// uprights. The angled white fence has level, pointed pickets.
const louvres={pitch:.092,open:.257,flush:true}
const pales={pitch:.117,level:true,head:0}
// Left and right timber panels in a dark metal perimeter. Head above
// the registered wall datum, clearance above the sloping walk.
const framed={top:1.31,jamb:.084,clearance:.089,edge:0x292e2e,
  col:0x80756e,wall:0x989a99,post:0xbab9b2}
// The crossing starts at the inner end of the apron. Its second point
// supplies a heading toward the street, not an inferred kerb location.
// Additional strips and fence runs share that frame and may turn corners.
// Paired walks stop at a separate mapped pedestrian route. The mask
// continues to the kerb so neither a second path nor a kerb cut is needed.
// threshold, gate and end are in the signed roof frame.
function onFoot(stamp,threshold,gate,end,links){
  return {sheet:[-7,-7],stamp,kind:2,threshold,road:links[0][0],links,
    gate,clearance:[...gate,...end,.49],walk:[[...gate,.474],[...end,.474]],garden:[]}
}
const northWalk=[[549102203,1549229547],[1409918864,3465038210]]
const surveys=new Map([
  [-700682828141,onFoot(471462606,[-15.43,5.66],[-15.95,8.91],[-16.13,13.43],northWalk)],
  [-700682834149,onFoot(3321151602,[-10.76,4.56],[-10.68,8.91],[-10.68,13.61],northWalk)],
  [-700682838951,onFoot(2588538314,[-8.98,4.55],[-9.09,8.91],[-9.1,13.65],northWalk)],
  [-700682843754,onFoot(555503335,[-.50,4.56],[-.4,8.91],[-.4,13.87],northWalk)],
  [-700682848557,onFoot(2562463983,[1.29,4.57],[1.34,8.91],[1.34,13.92],northWalk)],
  [-700682854559,onFoot(3039921444,[9.78,4.59],[9.9,8.91],[9.9,14.14],northWalk)],
  [-700682859362,onFoot(92251475,[11.61,4.58],[11.53,8.91],[11.53,14.19],northWalk)],
  [-700682868962,onFoot(3210497995,[16.91,5.7],[16.91,8.91],[16.86,15.38],northWalk)],
  // On the two flank walls the paving and side path are visible.
  // The exact doorway and connection behind the screens are estimates.
  [-700682822151,onFoot(541219539,[-22.04,-3.25],[-24.06,-3.25],[-26.18,-3.27],
    [[463782528,2530073098],[1409918863,601902548]])],
  [-700682864170,onFoot(2468595349,[22.61,-3.83],[24.47,-3.86],[26.92,-3.97],
    [[842679920,155826250],[1230448661,352873662]])],
  // The rear court has its own crossing beside the drive of the
  // street-facing house. Retain the measured bend and the open turn.
  [-698191194445,{
    sheet:[-12,-1],stamp:4261241756,road:636497176,links:[[636497176,353561604],[1222358145,86077114]],
    base:[-13838,-346,.7094477439,-.7047580427],
    threshold:[20.23,-10.72],wing:[15.485,-9.395],gate:[-13.58,-9.93],
    crossing:[-13.52,-9.92,-20.3,-9.92,1.503,concrete,1.92],
    drives:[[-13.59,-9.91,4.3,-9.91,1.501,concrete],[4.11,-9.91,11.61,-10.45,1.54,concrete],
      [17.371,-10.54,14.226,-15.68,5.08,concrete]],
    side:[[19.81,-11.43,19.02,-12.72,1.496,concrete]],
    walk:[[19.11,-12.55,.518]],turf:true,garden:[]
  }],
  // A short pad and a narrow walk. The strip beside the house
  // and the grass at the detached rear garage remain unpaved.
  [-708715254521,{
    sheet:[9,15],stamp:793203663,road:39128328,links:[[39128328,2099830414],[1573507884,374063598]],
    base:[11441.4,18911.4,.7592566024,.6507913735],
    threshold:[-7.694,-13.907],gate:[2.277,-23.61],clear:[2.277,-23.61],
    crossing:[2.264,-23.02,2.309,-28,1.226,aggregate,1.435],
    side:[[1.469,-20.502,1.488,-23.221,.443,aggregate]],
    walk:[[-7.438,-25.088,.548]],turf:true,garden:[]
  }],
  // Direct returns reach the patio floor under the transparent banks.
  // The vehicle and pedestrian approaches share a single open apron.
  [4100745,{
    sheet:[11,11],stamp:3915019879,road:282597417,links:[[282597417,3533251036]],
    threshold:[-.911,-17.216],wing:[3.199,-15.749],gate:[2.68,-20.64],
    // A small rectangular object is visible by the apron. Its use
    // as a letterbox, finish and slot position remain inferred.
    box:[-.367,-20.857,0x777368,null,0,{tx:.97070771,tz:.24026347,flat:true,slot:39.543}],
    crossing:[2.71,-20.61,2.71,-26.33,2.849,concrete,3.691],
    drives:[[3.22,-15.739,3.22,-20.612,3.092,aggregate]],
    side:[[-.517,-17.211,-.517,-19.94,.653,aggregate],
      [6.654,2.23,6.654,-20.611,.514,aggregate]],
    walk:[[-.74,-18.94,.465],[.33,-19.51,.465]],turf:true,
    patio:[[-6.17,1.639,6.159,1.639,3.457,aggregate],
      [-1.495,-2.705,1.488,-2.705,.907,aggregate]]
  }],
  // The pedestrian and vehicle routes share one uninterrupted court.
  // An L of flush dark palings stops beside the open approach. The
  // public walk and the projection of the entrance must still agree.
  [-157243307433,{
    sheet:[-7,-7],stamp:1127854140,road:173394495,gate:[2.58,-9.57],
    threshold:[2.58,-4.76],clear:[4,-7.73],
    links:[[173394495,2617419283],[1409918850,1352393131],[1230448710,2770897871]],
    crossing:[4.03,-9.61,4.03,-14.38,2.963,concrete],
    drives:[[3.84,-4.84,3.84,-9.58,2.32,aggregate],
      [6.571,-4.844,6.571,-6.617,.415,aggregate]],
    // The low roof covers a return, with a separate passage outside its
    // wall. Keep both clear, without projecting either into the street.
    side:[[5.971,2.81,5.971,-4.81,.976,aggregate],
      [7.557,3.82,7.557,-6.755,.498,aggregate]],
    walk:[[2.58,-10.42,.526]],turf:true,
    walls:[[-7.872,5.81,-5.799,-9.21,'timber',1.099,0x302c27,{flush:true}],
      [-5.799,-9.21,.072,-9.331,'timber',1.077,0x302c27,{flush:true}]],
    box:[1.018,-9.234,0x322d2b,.963,0,{tx:.90798865,tz:.418994763,flat:true}]
  }],
  // These two wide, recessed courts share the public walk. Thin plans
  // beside each end gable carry planting and a street screen. The strips
  // describe measured pavement runs, independent of the door count.
  [-958298217,{
    kind:2,sheet:[-7,-7],stamp:1171830598,road:173394495,gate:[20.42,-9.92],
    base:[-7546.5,-7246.5,.90798865,.418994763],
    links:[[173394495,2617419283],[1409918850,1352393131]],
    threshold:[20.48,-4.51],bay:[27.24,-4.56],
    crossing:[28.101,-10.09,28.101,-14.32,2.247,concrete],
    crossings:[[23.589,-10.01,23.589,-14.3,2.286,concrete],
      [19.031,-9.91,19.031,-14.3,2.29,concrete],
      [14.654,-9.832,14.654,-14.3,2.12,concrete],
      // The last opening ends at the outer edge of the public walk.
      [31.632,-11.549,31.632,-14.3,1.303,concrete,true],
      [34.222,-11.592,34.222,-14.3,1.306,concrete,true]],
    drives:[[14.431,-4.59,14.431,-9.87,2.318,aggregate],
      [19.031,-4.61,19.031,-9.95,2.292,aggregate],
      [23.589,-4.655,23.589,-10.031,2.284,aggregate],
      [27.378,-4.686,27.378,-10.091,1.534,aggregate],
      [29.491,-8.021,29.491,-10.091,.606,aggregate]],
    walk:[[20.42,-10.76,.541]],turf:true,
    walls:[[8.326,-9.474,12.242,-9.545,'timber',1.105,0x372c26,{flush:true}],
      [16.696,-8.847,16.784,-4.821,'slat',.912,0x41362e,louvres],
      [21.27,-8.751,21.326,-4.856,'slat',.895,0x41362e,louvres],
      [25.746,-9.129,25.774,-4.847,'slat',.942,0x41362e,louvres],
      [30.421,-9.876,34.23,-9.944,'slat',1.055,0x3b332d,louvres]]
  }],
  [-958298218,{
    kind:2,sheet:[-7,-7],stamp:456586259,road:173394495,gate:[44.06,-10.404],
    base:[-7546.5,-7246.5,.90798865,.418994763],
    links:[[173394495,2617419283],[1409918850,1352393131]],
    threshold:[44.12,-4.87],
    crossing:[45.501,-10.46,45.501,-14.3,2.21,concrete],
    crossings:[[41.309,-10.37,41.309,-14.3,2.017,concrete],
      [49.987,-10.548,49.987,-14.3,2.287,concrete],
      [54.314,-10.633,54.314,-14.3,2.047,concrete]],
    drives:[[40.941,-4.944,40.941,-10.378,2.37,aggregate],
      [45.501,-4.978,45.501,-10.469,2.211,aggregate],
      [49.987,-5.015,49.987,-10.562,2.294,aggregate],
      [53.763,-5.078,53.763,-10.635,1.503,aggregate],
      [55.743,-8.363,55.743,-10.635,.494,aggregate]],
    walk:[[44.06,-11.25,.541]],turf:true,
    walls:[[35.618,-10.002,38.805,-10.061,'timber',1.093,0x372e27,{flush:true}],
      [56.789,-10.41,60.697,-10.487,'timber',1.087,0x372f28,{flush:true}]]
  }],
  // A clipped, continuous street hedge runs past the low wing up to
  // the opening at the entry gable. The right end is under a tree.
  [4100454,{
    sheet:[12,11],stamp:123356493,road:132604887,gate:[12.28,-1.61],
    clearance:[12.28,-1.61,12.28,-12,.55],walk:[[12.28,-1.61,.55]],turf:true,
    garden:[[1.14,-1.54,6.57,-1.54,2.51,1.68],[6.57,-1.54,10.86,-1.69,2.41,1.75]]
  }],
  // Clipped hedge spans and heights in the registered entry frame.
  // The unpaved continuation reserves the same route to the kerb.
  [4100081,{
    sheet:[11,11],stamp:704824398,road:318180314,gate:[2.91,-2.5],entry:3.56,
    base:[14383.4,13236.7,.97732314,.21175335],
    clearance:[2.91,-1.84,2.91,-11,.466],walk:[[2.91,-1.84,.466],[2.91,-4.835,.466]],
    garden:[[-1.195,-2.24,.563,-2.20,2.109,1.205],[.587,-2.22,2.186,-2.445,2.137,1.27],
      [3.635,-2.468,5.44,-2.351,1.978,1.339]]
  }],
  [4100085,{
    sheet:[11,11],stamp:3151276574,road:318180314,gate:[.94,-1.79],entry:.91,
    base:[14376.5,13235.8,.97701576,.21316708],
    clearance:[.91,0,.91,-11,.445],walk:[[.94,-4.085,.445]],
    garden:[[-1.262,-1.987,.163,-1.83,2.173,1.245],[1.668,-1.651,3.114,-1.81,1.926,1.317],
      [3.114,-1.81,5.696,-1.845,2.042,1.326]]
  }],
  [4102685,{
    sheet:[11,11],stamp:1105306794,road:318180314,gate:[3.66,-1.28],entry:3.66,
    base:[14369,13234.5,.96546764,.26052301],
    clearance:[3.66,0,3.66,-11,.513],walk:[[3.66,-3.493,.496]],
    garden:[[-.56,-1.28,2.95,-1.34,1.738,1.16],[4.392,-1.31,6.35,-1.28,1.733,1.09]]
  }],
  [4102686,{
    sheet:[11,11],stamp:1187075595,road:318180314,gate:[1.28,-1.28],entry:1.28,
    base:[14362.3,13232.8,.96909717,.24667928],
    clearance:[1.28,0,1.28,-11,.513],walk:[[1.28,-3.695,.496]],
    garden:[[-.734,-1.22,.549,-1.32,1.28,1.04],[2.2,-1.34,6.19,-1.24,1.238,.996]]
  }],
  [4102694,{
    sheet:[11,11],stamp:2901729700,road:318180314,gate:[3.81,-1.37],entry:3.81,
    base:[14355.4,13231,.96761727,.25242190],
    clearance:[3.81,0,3.81,-11,.513],walk:[[3.81,-3.793,.496]],
    garden:[[-.539,-1.674,1.428,-1.552,1.041,1.178],[1.414,-1.55,3.084,-1.372,.899,1.125],
      [4.569,-1.571,6.38,-1.356,1.019,1.007]]
  }],
  [4102687,{
    sheet:[11,11],stamp:3557906938,road:318180314,gate:[1.91,-1.53],entry:1.6,
    base:[14348.3,13229.1,.96761727,.25242190],
    // The gap lies to one side of the sheltered entry. The path jogs
    // from the narrow forward bay to meet the sidewalk at the gate axis.
    clearance:[1.91,-1.14,1.91,-11,.482],walk:[[1.91,-1.14,.482],[1.91,-4.05,.482]],
    garden:[[-.256,-1.48,1.06,-1.45,1.889,1.147],[2.698,-1.486,6.686,-1.41,1.817,1.16]]
  }],
  [4102688,{
    sheet:[11,11],stamp:3231653363,road:318180314,gate:[3.44,-1.61],entry:3.44,
    base:[14342.1,13227.5,.96827732,.24987802],
    // The current scan has ground returns across the former hedge.
    // The short surviving portion is against the next garden.
    clearance:[3.44,0,3.44,-11,.513],walk:[[3.44,-4.153,.496]],
    garden:[[5.53,-1.652,6.135,-1.61,1.874,1.173]]
  }],
  [4100188,{
    sheet:[12,11],stamp:1266123517,road:132604887,gate:[10.49,-3.12],
    crossing:[10.49,-3.02,10.54,-7.52,3.075,concrete],
    drives:[[6.722,3.63,6.722,-.948,1.004,aggregate],[10.29,3.63,10.29,-3.131,2.67,aggregate]],
    // Both openings use the same broad court. Turn away from the entrance
    // pier before reaching the clipped hedge along the public footpath.
    walk:[[6.54,1.29,.519],[8.32,-.279,.531],[8.43,-4.074,.527]],turf:true,
    walls:[[.097,-1.47,.087,.56,'brick',1.556,0xaa9a83,
      {screen:{height:1.15,pitch:.117,pier:.326,colour:0x332e2b,stops:[],bars:true}}],
      [.083,.669,.055,6.32,'timber',1.747,0x50443d]],
    garden:[[.092,-2.402,7.399,-2.389,1.214,.795],[.528,-.37,5.39,-.425,1.786,1.244]]
  }],
  [4100409,{
    sheet:[12,11],stamp:3904324821,road:225879049,gate:[3.42,-5.27],
    crossing:[3.43,-5.04,3.52,-8.97,2.82,concrete],
    // The door and garage both open onto one paved court. The
    // pedestrian route turns before the planted bed by the footpath.
    drives:[[3.36,1.89,3.36,-5.17,2.539,concrete],
      [5.83,-2.102,11.16,-2.102,1.347,concrete]],
    walk:[[7.15,-2.34,.535],[4.99,-2.98,.547],[4.93,-6.25,.556]],turf:true
  }],
  [4100440,{
    sheet:[12,11],stamp:3597315642,road:132604887,gate:[10.41,-5.21],
    crossing:[10.41,-5.21,10.39,-9.36,3.102,concrete],
    drives:[[10.52,2.01,10.52,.49,2.97,aggregate],[10.64,.55,10.64,-5.21,3.583,aggregate]],
    // Pavers beside the full-width court, one unobstructed walking line.
    walk:[[6.19,-.14,.85],[6.19,-5.51,.936,[7,.69,.49,.11]]]
  }],
  // The drive turns across the court into a side-facing shutter. The
  // lower wall and raised trellis separate the lawn from the approach.
  [3946889,{
    sheet:[0,3],kind:2,stamp:2874831831,road:7634080,gate:[1.472,-5.532],
    threshold:[5.128,4.442],clear:[1.423,-3.225],
    crossing:[1.472,-5.541,1.517,-10.145,1.523,tar,2.441],
    drives:[[1.031,-2.679,1.031,-5.591,2.027,concrete],
      [1.107,4.492,1.107,-2.72,1.89,concrete],
      [4.502,4.486,4.502,-2.353,1.687,concrete]],
    side:[[.664,14.036,.664,4.418,1.76,concrete]],
    walk:[[5.131,2.28,.578],[1.201,2.28,.616],[1.47,-5.579,.63]],turf:true,
    walls:[[3.114,-5.51,13.295,-5.343,'trellis',1.72,0xb79d73,
      {top:55.827,spacing:2.039,rails:[.084,.749,1.397],depth:.078}],
      [3.195,-5.32,3.194,-2.937,'wall',.421,0x948b81,{plain:true}],
      [13.302,-5.289,13.198,-.99,'timber',1.362,0x947a59,{flush:true}],
      [13.198,-.99,13.132,19.735,'timber',1.886,0x947a59,{flush:true}]],
    box:[2.829,-5.389,0xdad6ce,.763,0,{tx:.95890876,tz:.28371463,flat:true,slot:54.87}]
  }],
  // Asphalt over the verge narrows at a pair of street trees. The
  // wider concrete floor continues under an open-ended carport.
  [3946887,{
    sheet:[0,3],kind:2,stamp:2997692574,road:7634080,gate:[-5.311,-14.116],
    threshold:[.533,-4.434],
    crossing:[-5.299,-14.123,-5.385,-20.062,2.103,tar,2.125],
    drives:[[-4.87,-4.568,-4.87,-11.556,2.697,concrete],
      [-4.945,-11.519,-4.945,-14.165,2.683,tar]],
    side:[[-2.218,-6.817,.825,-6.817,.731,concrete],
      [.249,-4.537,.249,-6.071,1.285,concrete]],
    walk:[[.181,-6.679,.501],[-4.21,-6.723,.523],[-5.022,-14.235,.591]],turf:true,
    walls:[[-8.85,-14.15,-7.683,-14.128,'picket',1.081,0xe8e6df,{level:true,pitch:.113}],
      [-7.683,-14.128,-7.687,-11.475,'picket',1.246,0xe8e6df,{level:true,pitch:.113}],
      [-2.236,-13.721,-.036,-13.689,'basalt',1.167,0x494849,{plain:true}],
      [.816,-13.678,6.315,-13.605,'basalt',1.03,0x494849,{plain:true}]],
    box:[-.343,-13.781,0xe9e6db,.935,1.138,{tx:.95733752,tz:.28897209,flat:true}]
  }],
  // A side door opens onto a veranda behind the crossing. The open
  // stair returns to the street across the asphalt below it.
  [3946886,{
    sheet:[0,3],kind:2,stamp:2173812001,road:7634080,gate:[1.294,-15.712],
    threshold:[6.005,-5.358],
    crossing:[1.29,-15.721,1.406,-20.906,2.102,tar,2.301],
    drives:[[1.97,-7.35,1.97,-13.28,2.822,tar],
      [1.315,-13.24,1.315,-15.764,2.151,tar]],
    side:[[.146,-7.41,.146,-1.72,1.005,tar]],
    walk:[[2.193,-5.181,.528],[2.205,-7.652,.534],[1.58,-15.759,.62]],turf:true,
    walls:[[-.938,-15.72,-.955,-1.76,'picket',1.089,0xe8e6df,{level:true,pitch:.113}],
      [3.477,-15.686,12.632,-15.72,'picket',1.024,0xe8e6df,{level:true,pitch:.113}]],
    garden:[[3.81,-6.748,10.867,-6.739,.846,.886]],
    box:[3.868,-15.872,0x3a3532,1.138]
  }],
  // The double-width entrance on the side street leads to a broad
  // slab under both pitches. A low retaining edge ends by the crossing.
  [4100583,{
    sheet:[12,11],stamp:3045528759,road:225879049,gate:[7.81,-6.161],
    crossing:[7.81,-6.161,7.862,-11.76,2.314,concrete,3.565],
    drives:[[5.194,.12,5.194,-6.172,5.185,concrete],
      [7.655,1.241,7.655,.111,2.877,concrete]],
    walk:[[4.53,-2.46,.499],[6.401,-6.181,.499],[6.438,-9.514,.499]],turf:true,
    walls:[[-1.281,-6.169,5.316,-6.379,'sleeper',.282,0x695b4c,{flush:true}]],
    garden:[[10.34,-5.978,12.034,-5.789,2.219,.92]]
  }],
  // Front gate on the perpendicular street. The long side along
  // the avenue is fenced, with no access through its low windows.
  [4100585,{
    sheet:[12,11],stamp:1208922421,road:225879049,gate:[6.186,19.669],
    crossing:[6.216,19.717,8.755,24.981,2.912,concrete],
    drives:[[2.78,13.265,2.78,16.905,3.146,aggregate],
      [8.88,13.96,8.88,16.905,2.956,aggregate],
      [5.946,16.91,5.96,18.12,5.19,aggregate],
      [6.446,18.126,6.45,19.726,4.177,aggregate]],
    walk:[[7.17,15.98,.526],[6.731,19.49,.526],[7.89,22.074,.527]],turf:true,
    // 41 coplanar returns on the low enclosure beside the palms.
    shed:[[11.431,13.542,-8.777,-6.376],[2.66927,-.05634,.0192],0xdad8c9,0xb9b7ad],
    // A strip of pale concrete alternates with darker aggregate in
    // five courses. These garden paths do not make another crossing.
    patio:[[.207,-5.64,12.93,-5.64,2.462,concrete,[5,2.542,.704,-.201]],
      [.287,-2.932,4.259,-2.932,.335,concrete],
      [4.027,-1.774,8.002,-1.774,1.485,aggregate],
      [7.92,-1.397,12.971,-1.397,1.789,aggregate]],
    walls:[[-.583,13.39,-.765,-9.89,'timber',1.547,0x998d75,{flush:true}],
      [-.551,16.76,-.583,13.39,'timber',1.263,0x998d75,{flush:true}],
      [2.773,19.667,-.551,16.76,'timber',1.184,0x998d75,{flush:true}],
      [9.636,19.674,13.513,19.605,'timber',1.228,0x998d75],
      [-.765,-9.89,14.249,-10.293,'timber',1.648,0x9f947e,{flush:true}]],
    garden:[[9.86,20.16,13.765,20.024,1.393,.778]]
  }],
  // The four doors open onto the same covered walk. Paired street
  // views and the 2024 crest returns locate the open stone passages.
  // The footpath is a separate mapped way. No dropped kerb here.
  // The tar court spans both thresholds. The turn at the foot
  // of the stairs follows its splayed outer end onto the crossing.
  [3744280,{
    sheet:[-8,-2],stamp:2905456598,road:44084488,gate:[-1.866,-1.09],
    threshold:[1.43,3.62],links:[[44084488,2611915190]],
    crossing:[-1.872,-1.217,-1.807,-8.41,2.941,tar,3.026],
    drives:[[-2.218,5.212,-2.218,-1.362,2.594,tar]],
    side:[[.063,-.416,2.671,-.416,.62,tar]],
    walkTone:tar,walk:[[1.43,-.364,.648],[.039,-1.43,.657]],
    screens:[[.337,.275,.745,.275,.251,1],[2.112,.362,2.555,.362,.33,1],
      [2.52,.246,3.122,.246,-.102],[3.084,.271,3.605,.271,.326,1],
      [3.56,.159,4.708,.159,-.133],[4.681,.251,5.175,.251,.331,1]],
    gateSpec:{wall:0xdac89a,post:0xdac89a,depth:.41},
    garden:[[3.534,.533,4.676,.523,1.483,.516]]
  }],
  // Screened terraces. The stairs lead to the side of each aggregate
  // drive. Crossing the hedge directly would miss the actual passage.
  [3744360,{
    sheet:[-8,-2],stamp:2256764087,road:44084488,gate:[7.87,-5.24],
    threshold:[4.08,-1.28],links:[[44084488,2611915190]],
    crossing:[7.89,-4.42,8.34,-13.80,1.841,aggregate],
    drives:[[7.525,.249,7.525,-4.58,2.392,aggregate]],
    walkTone:aggregate,walk:[[4.19,-4.39,.611],[6.59,-4.55,.66]],
    walls:[[.19,-4.1,.21,-5.42,'wall',.788,0xd9caa8,{plain:true}],
      [.22,-5.4,2.802,-6.568,'wall',.425,0xd9caa8,{plain:true}],
      [2.802,-6.568,3.636,-6.53,'wall',.901,0xd9caa8,{plain:true}],
      [3.636,-6.53,5.132,-6.496,'wall',.428,0xd9caa8,{plain:true}]],
    garden:[[.51,-4.385,2.75,-4.524,1.38,.881],[1.33,-5.11,2.86,-5.97,1.18,.656],
      [3.05,-6.08,5.377,-6.007,.891,.634],[5.63,-7.39,5.795,-8.916,.797,.97]]
  }],
  [3744361,{
    sheet:[-8,-2],stamp:991474699,road:44084488,gate:[7.69,-5.34],
    threshold:[4.08,-1.28],links:[[44084488,2611915190]],
    crossing:[7.8,-5.12,7.85,-13.53,1.941,aggregate],
    drives:[[7.522,.218,7.522,-5.23,2.379,aggregate]],
    walkTone:aggregate,walk:[[4.13,-4.62,.61],[6.137,-4.65,.632]],
    walls:[[.125,-3.96,.13,-5.12,'wall',.918,0xd8caa6,{plain:true}],
      [2.759,-3.92,3.253,-3.92,'wall',1.542,0xd8caa6,{plain:true}]],
    garden:[[.39,-4.695,2.44,-4.901,.989,.758],[1.42,-5.863,3.167,-6.17,.863,.874],
      [1.67,-8.91,3.48,-9.264,.826,.975]]
  }],
  [3744362,{
    sheet:[-8,-2],stamp:1636818461,road:44084488,gate:[7.57,-5.74],
    threshold:[4.08,-1.28],links:[[44084488,2611915190]],
    crossing:[7.66,-4.83,7.48,-12.16,2.086,aggregate,2.279],
    drives:[[7.522,.215,7.522,-4.99,2.384,aggregate]],
    side:[[4.53,-4.898,5.713,-8.868,.757,aggregate]],
    walkTone:aggregate,walk:[[4.095,-4.95,.613],[6.27,-5.14,.703]],
    walls:[[.084,-4.063,.092,-5.097,'wall',.847,0xdfcfa7,{plain:true}],
      [2.784,-3.93,3.254,-3.93,'wall',1.509,0xdfcfa7,{plain:true}]],
    garden:[[.327,-4.24,2.86,-4.29,1.824,.718],[.15,-5.165,2.81,-5.205,.881,.817],
      [.276,-5.713,.59,-8.28,.859,.724],[.714,-8.983,4.461,-8.99,.859,.872]]
  }],
  [3744363,{
    sheet:[-8,-2],stamp:3668231989,road:44084488,gate:[7.68,-5.67],
    threshold:[4.08,-1.28],links:[[44084488,2611915190]],
    crossing:[7.68,-5.024,7.651,-12.156,1.934,aggregate],
    drives:[[7.522,.214,7.522,-5.178,2.372,aggregate]],
    walkTone:aggregate,walk:[[4.181,-5.09,.61],[6.148,-5.246,.731]],
    walls:[[.167,-3.931,.152,-4.698,'wall',.998,0xe4d4ac,{plain:true}],
      [2.704,-3.93,3.23,-3.93,'wall',1.541,0xe4d4ac,{plain:true}]],
    garden:[[.346,-4.365,2.834,-4.376,1.59,.782],
      [.243,-5.218,.22,-8.003,1.068,.722],[.283,-8.674,5.133,-8.669,1.19,1.003],
      [5.011,-6.477,5.013,-8.129,1.082,.824]]
  }],
  [3744017,{
    sheet:[-8,-2],stamp:3115657200,road:44673207,gate:[5.016,-2.024],
    clearance:[5.016,-2.024,5.016,-11,.47],walkTone:tar,walkway:1221420185,
    approaches:[[[5.05,.78],5.016,-2.024,-4.29],
      [[7.972,1.888],7.842,-1.993,-4.27],
      [[16.964,1.898],16.977,-1.965,-4.248],
      [[19.936,.786],19.862,-1.918,-4.242]],
    walls:[[3.775,-2.052,4.366,-2.04,'basalt',.806,0x726a5c,rockPier],
      [5.674,-2.016,7.131,-1.985,'basalt',.802,0x726a5c,rockPier],
      [8.555,-1.978,9.012,-1.979,'basalt',.78,0x746957,rockPier],
      [12.182,-1.982,12.652,-1.98,'basalt',.788,0x716859,rockPier],
      [15.888,-1.973,16.332,-1.969,'basalt',.821,0x716859,rockPier],
      [17.626,-1.954,19.176,-1.93,'basalt',.835,0x726a5c,rockPier],
      [20.524,-1.91,21.021,-1.892,'basalt',.817,0x726a5c,rockPier]],
    garden:[[-.619,-2.277,3.712,-2.209,.94,.785],
      [9.611,-.906,11.724,-.977,1.014,.693],
      [17.832,-1.074,19.055,-.989,1.557,.942],
      [20.928,-1.326,23.235,-1.078,1.108,1.018]]
  }],
  // On the paired rows the pale end returns project beyond the
  // long grey walls. The hedge ends at each break in the paving.
  [4100603,{
    sheet:[12,11],stamp:3341494141,road:132604887,gateSpec:framed,gate:[6.66,-2.97],
    clearance:[5.953,-2.945,5.953,-11,.47],
    // Door, passage centre, gate W, sidewalk W, clear span, hinge.
    approaches:[[5.91,5.953,-2.945,-5.64,1.29,1],
      [7.36,7.296,-2.945,-5.66,1.29,-1],
      [19.08,19.159,-2.472,-5.78,1.29,1],
      [20.5,20.502,-2.472,-5.79,1.29,-1]],
    screens:[
      [.28,-2.629,5.274,-2.646,1.53],
      [8.005,-2.646,13.301,-2.679,1.54],
      [13.301,-2.679,18.448,-2.041,1.56],
      [21.206,-2.047,26.216,-1.944,1.45],
      [.28,-3.079,.28,.04,1.64,1],
      [5.282,-3.12,5.282,-1.785,1.48,1],
      [6.624,-3.139,6.624,.04,1.66,1],
      [7.966,-3.135,7.966,-1.849,1.48,1],
      [13.301,-3.036,13.301,.04,1.61,1],
      [18.488,-2.745,18.488,-1.465,1.48,1],
      [19.83,-2.707,19.83,.04,1.68,1],
      [21.173,-2.694,21.173,-1.47,1.48,1],
      [26.216,-2.453,26.216,.04,1.61,1]],
    garden:[[1.054,-3.401,5.237,-3.356,1.529,1.29],
      [8.042,-3.374,13.36,-3.383,1.518,1.278],
      [13.36,-3.383,18.422,-3.031,1.483,1.263],
      [21.269,-2.942,26.417,-2.812,1.432,1.262]]
  }],
  [4100607,{
    sheet:[12,11],stamp:4079205011,road:132604887,gateSpec:framed,gate:[13.186,-2.706],
    clearance:[.916,-2.706,.916,-11,.47],
    // The final gate opens to one side of its canopy. Turn on the
    // paved court before crossing the line of the outer support.
    approaches:[[.88,.916,-2.706,-5.271,1.29,-1],
      [12.57,12.54,-2.706,-5.33,1.29,1],
      [14,13.886,-2.706,-5.36,1.29,-1],
      [25.41,23.481,-2.435,-5.434,1.29,-1,[[25.38,-.73],[23.481,-.78]]]],
    screens:[
      [1.587,-2.085,6.628,-2.082,1.47],
      [6.628,-2.082,11.869,-2.083,1.46],
      [14.557,-2.091,19.832,-2.072,1.48],
      [19.832,-2.072,22.810,-2.061,1.47],
      [24.152,-2.212,26.243,-2.221,1.071],
      [.245,-2.926,.245,.02,1.66,1],
      [1.587,-2.884,1.587,-1.56,1.49,1],
      [6.628,-2.737,6.628,.02,1.64,1],
      [11.869,-2.782,11.869,-1.49,1.49,1],
      [13.213,-2.821,13.213,.02,1.67,1],
      [14.557,-2.815,14.557,-1.54,1.5,1],
      [19.832,-2.693,19.832,.02,1.632,1],
      [22.81,-2.803,22.81,-1.341,1.48,1],
      [24.152,-2.824,24.152,-1.347,1.481,1],
      [26.243,-2.869,26.243,.02,1.675,1]],
    garden:[[1.67,-2.978,6.588,-2.96,1.493,1.37],
      [6.588,-2.96,11.829,-2.968,1.47,1.382],
      [14.641,-2.989,19.828,-2.973,1.459,1.45],
      [19.828,-2.973,22.738,-2.954,1.483,1.369]]
  }],
  [4101327,{
    sheet:[12,11],stamp:877119565,road:318180314,gate:[4.18,-4.67],
    crossing:[4.18,-4.62,4.49,-9.65,2.418,concrete],
    // The photographed gate is shut over continuous paving. Retract it
    // behind the right-hand screen and share the opening with the walk.
    drives:[[3.98,.564,3.98,-4.68,2.97,concrete],
      [8.33,.563,8.33,-4.29,1.41,concrete],[11.69,.168,11.69,-4.22,1.966,concrete]],
    walk:[[8.06,-.44,.444],[8.06,-1.14,.444],[5.87,-3.57,.54],[5.68,-6.74,.55]],turf:true,
    walls:[[.043,-4.762,1.552,-4.716,'brick',1.297,0xb5a990,
      {screen:{height:.75,pitch:.114,pier:.329,colour:0xe7e6df,stops:[]}}],
      [6.85,-4.49,14.258,-4.154,'brick',1.252,0xb5a990,
      {screen:{height:.744,pitch:.114,pier:.329,colour:0xe7e6df,stops:[1.708,3.458,5.48],slide:[5.05,1.154,3]}}]]
  }],
  [-156254832326,{
    stamp:1904963482,road:30860571,gate:[-1.63,-2.87],
    crossing:[-1.63,-.47,-1.87,-6.6,1.76,concrete],
    // Side shutter W .48–5.43. The public cut serves one broad court
    // and the straight passage behind it. Do not cut once per branch.
    drives:[[-5.64,-2.49,-5.64,19.61,1.824,concrete],
      [-2.04,-2.42,-2.04,5.51,1.954,concrete]],
    walk:[[-4.89,7.29,.68]],
    side:[[5.27,-.072,5.27,-1.72,.618,aggregate],[5.41,-1.67,-.58,-1.67,.536,aggregate]],
    clear:[-5.35,6.08],
    walls:[[-7.68,-2.74,-3.65,-2.78,'slat',1.27,0xac9064,louvres],
      [.49,-2.91,7.42,-2.97,'slat',1.26,0xa58961,louvres],
      [-7.75,4.89,-7.72,7.91,'timber',1.477,0x847262],
      [-3.04,5.58,-.68,5.58,'skirt',16.98,0xa4865d],
      [-3.04,6.29,-3.04,5.58,'skirt',16.98,0xa4865d]],
    box:[.225,-2.79,0x302e29,.457]
  }],
  [-156254765136,{
    stamp:2307541600,road:814224708,gate:[-1.6,-1.47],
    crossing:[8.35,10.27,8.44,-6.7,1.58,concrete],
    // Recessed side stair and black rail on the narrow private path.
    walk:[[-2.69,3.34,.548],[-2.64,.04,.54],[-1.65,-1.04,.529],[-1.54,-4.72,.534]],
    walls:[[-.91,-.79,6.17,-.8,'basalt',.396,0x595857],
      [6.17,-.8,6.21,2.44,'basalt',.308,0x595857],
      [-4.83,-.89,-2.61,-.89,'steel',1.029,0x302f2e]]
  }],
  [3728257,{
    stamp:3069086527,road:814224708,gate:[8.42,-13.21],
    crossing:[5.46,-8.7,9.91,-15.44,1.676,aggregate],
    // The pad narrows along the angled pickets. Join both edges of
    // the diagonal lane at W -10.17 to avoid triangles of unpaved turf.
    drives:[[4.59,-1.11,4.59,-6.75,3.849,aggregate],
      [6.435,-6.64,6.435,-10.11,2.005,aggregate,{sign:-1,l:.012,r:3.526,a:3.69,c:0}]],
    walk:[[2.05,-1.82,.616]],
    walls:[[-2.11,-5.03,6.57,-14.44,'picket',.779,0xe2e1d5,pales],
      [10.3,-11.78,12.49,-11.02,'picket',.872,0xe2e1d5,pales]],
    box:[6.69,-14.12,0x345846]
  }],
  [3728274,{
    stamp:177170010,road:35156381,gate:[15.61,4.46],
    crossing:[9.83,4.27,20.63,4.43,1.827,concrete],
    drives:[[9.11,.83,9.11,7.23,2.391,concrete],
      [8.55,6.62,8.55,10.73,1.092,concrete]],
    walk:[[8.34,1.26,.532]],
    walls:[[2.06,-2.02,11.53,-.511,'slat',.912,0x817362]]
  }],
  [3728301,{
    stamp:3374611201,road:814224708,gate:[6.55,-19.97],
    base:[-9105.95,-561.45,.9938876,-.1103965],
    crossing:[6.52,-10.22,6.51,-24.31,1.238,tar],
    grass:[3.36,12.12,.756],
    drives:[[4.92,-9.41,4.92,-.34,2.828,tar],
      [5.81,-8.95,6.55,-12.41,1.25,tar]]
  }],
  [3728302,{
    stamp:1303436213,road:814224708,gate:[-5.84,-23.31],
    base:[-9119.55,-563.3,.9938876,-.1103965],
    crossing:[-5.89,-3.44,-5.8,-26.21,1.207,aggregate],
    grass:[.514,10.71,.817]
  }],
  [3704262,{
    stamp:3560670183,road:30860571,gate:[.61,-2.978],entry:[5.62,1.39],bay:[3.22,1.34],
    base:[-8970.1,-559.5,.996414887,-.084601264],
    // The shared lane on the left is clear. Store the photographed
    // sliding leaf behind the panel to preserve the newer opening.
    crossing:[.55,-2.56,.73,-8.77,3.238,concrete],
    drives:[[1.42,1.28,1.42,-2.815,5.08,concrete],
      [-2.525,-2.64,-3.04,20.92,1.172,concrete]],
    walls:[[-3.92,-3.064,-2.824,-3.035,'timber',1.543,0x39332d],
      [4.17,-2.932,12.37,-2.687,'timber',1.634,0x403c38],
      [4.27,-2.735,10.746,-2.542,'steel',1.454,0x2c2d2c]],
    box:[-3.106,-3.044,0x948064,null,1.543]
  }],
  [3728264,{
    stamp:387920158,road:814224708,gate:[4.58,-7.918],entry:4.60,
    base:[-9163.6,-510,-.997630328,.068802092],
    // The lawn meets a continuous fence. Keep a pedestrian passage
    // to the deck, without inventing a road cut or paving the grass.
    clearance:[4.58,-3.39,4.58,-15,.547],swing:[0,1],
    walls:[[-1.036,-8.132,3.887,-7.944,'timber',1.449,0x8e7964],
      [5.273,-7.892,9.623,-7.73,'timber',1.492,0x8e7964],
      [9.623,-7.73,9.55,-4.71,'timber',1.511,0x8e7964],
      [9.55,-4.71,10.427,-.107,'timber',1.602,0x8e7964]]
  }],
  // Selwyn Road. Coordinates use the same outside wall as the measured
  // weatherboards. See yard-survey.md for the screen, gate and path checks.
  [4072972,{
    sheet:[13,3],stamp:2661033340,road:28462659,links:[[28462659,260978]],
    threshold:[8.24,-1.089],gate:[8.19,-4.363],
    base:[16666.8,4480.8,.9994964753,.0317300468],
    // The vehicle crossing opens onto a side pad. The door has its
    // own straight walk to the footpath, inside the white gate.
    crossing:[-6.103,-1.05,-6.17,-8.71,1.837,concrete],
    drives:[[-2.46,-.98,-2.46,-3.53,1.87,concrete]],
    walk:[[8.16,-7.52,.564]],swing:[0,1],
    walls:[[-.402,-3.093,7.392,-4.254,'picket',.906,0xe7e5db,pales],
      [8.987,-4.492,14.432,-5.301,'picket',.924,0xe7e5db,pales],
      [-.073,-.014,-.402,-3.093,'picket',.875,0xe7e5db,pales]]
  }],
  [4075709,{
    sheet:[14,3],stamp:1275035434,road:28462419,gate:[8.18,-6.13],
    base:[16848.5,4490.4,-.78823398,.61537565],
    crossing:[15.913,5.49,15.36,-12.04,1.202,concrete],
    walk:[[9.83,-.86,.554],[8.12,-2.27,.552],[8.188,-7.49,.554]],
    swing:[0,1,{curve:-.134,rails:5,sill:.363,col:0xeeeae3}],
    walls:[[-2.51,-5.89,7.52,-6.115,'timber',1.614,0xeae8df],
      [8.84,-6.144,14.285,-6.263,'timber',1.629,0xeae8df]]
  }],
  [4075712,{
    sheet:[14,3],stamp:3115999278,road:28462419,gate:[4.978,-5.123],
    base:[16811.4,4515.5,-.83617677,.54846003],
    // The front wall spans the whole corner. Vehicle access is from
    // the adjoining road. Keep the pedestrian gate off the kerb cuts.
    clearance:[4.978,-3.132,4.995,-12.1,.548],
    walk:[[3.56,-1.19,.556],[4.978,-2.642,.556],[4.978,-6.78,.556]],
    swing:[0,1,{curve:.091,rails:6,sill:.465,col:0xefe9d5}],
    walls:[[-2.317,-5.1,4.243,-5.12,'wall',1.947,0xe7dec8],
      [5.715,-5.125,14.113,-5.15,'wall',1.979,0xe7dec8]]
  }],
  [4075739,{
    sheet:[14,3],stamp:527730611,road:28462419,gate:[15.996,-2.786],
    crossing:[15.79,-2.53,16.47,-9.82,1.598,concrete],
    // Keep the open concrete turn in front of the recessed wing.
    // The narrower strip beneath the gable meets the lawn on the left.
    drives:[[14.41,4.19,14.41,-2.53,3.04,concrete],
      [9.474,1.2,9.474,-2.53,1.896,concrete],
      [4.868,1.2,4.868,-.477,2.71,aggregate]],
    walk:[[13.08,-.49,.55],[15.68,-2.15,.55],[15.96,-4.39,.56]],turf:true,
    walls:[[.23,-3.111,7.08,-2.98,'timber',1.666,0x675646],
      [7.08,-2.98,13.713,-2.841,'timber',1.454,0x675646],
      [18.28,-2.744,19.165,-2.562,'timber',1.423,0x675646]]
  }],
  [4075750,{
    sheet:[14,3],stamp:917269335,road:28462419,gate:[11.956,-5.58],
    base:[16883.5,4465.5,-.82676794,.56254313],
    crossing:[14.074,6.61,13.875,-12.3,1.664,concrete],
    // Continuous street screen, level change at U 6. Leave the lawn
    // unpaved. Access via the side return is inferred.
    walk:[[7.975,-1.274,.535],[10.61,-2.283,.543],[13.96,-2.274,.561]],
    turf:true,swing:[2,3,{col:0x999796}],
    walls:[[-4.627,-5.982,6.026,-5.724,'wall',1.46,0xa09d99,{plain:true}],
      [6.026,-5.724,11.965,-5.58,'wall',1.555,0xa09d99,{plain:true}],
      [11.965,-5.58,11.96,-3.021,'wall',1.457,0xa09d99,{plain:true}],
      [11.95,-1.536,11.94,-.087,'wall',1.457,0xa09d99,{plain:true}]]
  }],
  // Twin Parks and Melgran. The coloured apron narrows or splays
  // at a single kerb crossing. Walks reserve the route to the current
  // door without painting lines through a wider slab or grass margin.
  [-180292182511,{
    sheet:[16,18],stamp:1583898033,road:460139116,links:[[460139116,372481602]],
    base:[19247.9,22028.46,-0.89502774,0.44601047],threshold:[0,0],gate:[-6.13,-7.41],
    crossing:[-6.13,-7.41,-6.03,-12.54,1.51,concrete,2.43],
    drives:[[-6.23,-0.18,-6.16,-7.57,1.512,aggregate],
      [-7.79,-2.07,-2.36,-2.07,1.895,aggregate]],
    side:[[-2.61,-2.821,1.831,-2.821,1.108,aggregate]],
    walk:[[0.12,-2.944,0.566],[-6.13,-3.02,0.565],[-6.15,-9.6,0.58]],turf:true
  }],
  [-180292253879,{
    sheet:[16,18],stamp:3674994624,road:460139116,links:[[460139116,372481602]],
    base:[19299.5,21991.0,-0.64505208,0.76413861],threshold:[0,0],gate:[-2.18,-8.38],
    crossing:[-2.18,-8.38,-3.15,-13.3,2.08,concrete,2.58],
    drives:[[-7.07,-4.551,2.96,-4.551,2.322,concrete],
      [-2.11,-5.65,-2.16,-8.48,2.408,concrete]],
    side:[[-0.024,-1.217,-0.04,-2.511,0.569,concrete]],
    walk:[[-0.02,-3.17,0.57],[-2.104,-5.66,0.56],[-2.413,-10.97,0.526]],turf:true
  }],
  [-180292368588,{
    sheet:[16,18],stamp:1256596324,road:460139116,links:[[460139116,372481602]],
    base:[19375.284,21902.032,-0.65588162,0.75486376],threshold:[0,0],gate:[3.794,-7.244],
    crossing:[3.794,-7.244,3.61,-12.55,1.479,concrete,2.966],
    drives:[[3.864,-1.26,3.788,-7.42,1.47,aggregate],
      [-8.04,-3.547,5.69,-3.547,1.306,aggregate]],
    side:[[1.32,-2.024,5.73,-2.024,0.773,aggregate],
      [0,-1.176,0.026,-2.572,0.546,aggregate]],
    walk:[[0.034,-3.55,0.54],[3.81,-3.55,0.58],[3.696,-9.88,0.559]],turf:true
  }],
  [-180292383975,{
    sheet:[16,18],stamp:1953026049,road:460139116,links:[[460139116,372481602]],
    base:[19387.009,21888.17,-0.58123819,0.81373347],threshold:[0,0],bay:[5.171,-0.023],gate:[3.514,-7.038],
    crossing:[3.514,-7.038,2.969,-12.6,1.543,concrete,2.827],
    drives:[[5.12,-0.711,3.523,-7.22,1.575,aggregate],
      [-4.438,-2.532,6.57,-2.532,1.503,aggregate]],
    side:[[4.35,-0.62,4.36,-3.108,2.306,aggregate]],
    walk:[[-0.036,-2.621,0.534],[4.566,-2.83,0.553],[3.116,-9.292,0.545]],turf:true
  }],
  [-180292350325,{
    sheet:[16,18],stamp:1699487682,road:629450350,links:[[629450350,3759658797]],
    base:[19379.5,21847.0,0.03996804,-0.99920096],threshold:[0,0],gate:[6.921,-5.023],
    crossing:[6.921,-5.023,7.025,-10.47,1.78,concrete,2.78],
    drives:[[6.318,6.04,6.561,-3.991,2.625,concrete],
      [6.831,-3.37,6.89,-5.21,2.095,concrete]],
    side:[[7.482,12.42,7.659,5.31,0.923,concrete],
      [0.013,-2.545,4.825,-2.555,1.341,concrete],
      [-3.964,-1.405,0.086,-1.353,0.52,concrete]],
    walk:[[0.02,-2.269,0.517],[6.437,-2.616,0.54],[6.89,-6.96,0.546]],turf:true
  }],
  [-180292245329,{
    sheet:[16,18],stamp:2871285029,road:629450345,links:[[629450345,1964605564]],
    base:[19294.02,21856.82,1.0,0.0],threshold:[0,0],gate:[-1.001,-6.068],
    crossing:[-1.001,-6.068,-1.115,-10.342,1.427,concrete,1.762],
    drives:[[-1.335,-2.398,-1.217,-6.014,2.418,concrete]],
    side:[[-0.115,-1.101,-0.211,-2.462,0.577,concrete]],
    walk:[[-0.099,-3.374,0.52],[-1.102,-4.154,0.549],[-1.102,-7.542,0.539]],turf:true
  }],
  [-180292270528,{
    sheet:[16,18],stamp:1735473303,road:629450345,links:[[629450345,1964605564]],
    base:[19316.056,21858.6,1.0,0.0],threshold:[0,0],gate:[-6.855,-3.741],
    crossing:[-6.855,-3.741,-6.798,-6.832,1.31,concrete,2.579],
    drives:[[-6.726,-0.185,-6.786,-2.172,2.22,aggregate],
      [-6.8,-2.14,-6.842,-3.873,1.159,aggregate]],
    walk:[[0.222,-4.754,0.546]],turf:true
  }],
  [-180292353110,{
    sheet:[16,18],stamp:1551692986,road:629450350,links:[[629450350,3759658797]],
    base:[19380.5,21831.5,0.0,-1.0],threshold:[0,0],gate:[6.65,-4.617],
    crossing:[6.65,-4.617,6.864,-9.513,1.699,concrete,2.946],
    drives:[[6.646,5.395,6.771,-3.684,2.787,concrete],
      [6.51,-3.128,6.661,-4.809,1.96,concrete]],
    side:[[7.848,15.747,8.014,5.18,1.167,concrete],
      [-2.758,-2.506,4.28,-2.512,1.514,concrete]],
    walk:[[0.009,-2.51,0.58],[6.419,-2.63,0.516],[6.72,-6.116,0.567]],turf:true
  }],
  [3728310,{
    stamp:1314846987,road:35156381,gate:[-12.23,3.65],
    base:[-9067.65,-512.45,.9938876,-.1103965],
    crossing:[-5.49,3.16,-17.69,3.86,1.427,tar],
    walk:[[-2.73,3.31,.54],[-5.84,3.24,.565]],
    walls:[[-12.24,5.4,-12.18,10.81,'mesh',1.009],
      [-12.18,10.81,-11.3,11.88,'mesh',1.009],
      [-11.3,11.88,-7.48,14.4,'mesh',1.009],
      [-7.48,14.4,-3.33,15.76,'mesh',1.009]]
  }]
])

// Do not use a nearby continuation or an arbitrary road centreline.
// Walk along the photographed apron to the first signed seal transition,
// allowing for a cropped cul-de-sac and the revised kerb on later sheets.
export function meetStreet(world,drive){
  const {ax,az,bx,bz}=drive,dx=bx-ax,dz=bz-az
  const span=Math.hypot(dx,dz),ux=dx/span,uz=dz/span
  let along=0
  for(let i=0;i<24&&along<span+9;i++){
    const x=ax+ux*along,z=az+uz*along
    const gap=sealDistance(world,x,z,6)
    if(gap<.036){
      if(along<1.31)return false
      drive.bx=x+ux*.54
      drive.bz=z+uz*.54
      return sealDistance(world,drive.bx,drive.bz,1)<-.125
    }
    along+=Math.max(.059,gap)
  }
  return false
}

export function surveyedYard(world,m,f){
  const q=surveys.get(m.id)
  if(!q||!f?.door||!f.front||m.r[6]!==(q.kind??1))return
  const [i,j]=q.sheet??[-8,-1]
  if(m.s.i!==i||m.s.j!==j||structureStamp(m.r)!==q.stamp)return
  const base=q.base??bandSurvey(m.r)?.sections?.base
  if(!base)return
  const [x,z,c,s]=base
  const xy=(u,w)=>[x+u*c+w*s,z+u*s-w*c]
  const onWall=(p,at)=>{
    const [u,w]=Array.isArray(at)?at:[at,0]
    return p&&Math.hypot(p.x-x-c*u-s*w,p.z-z-s*u+c*w)<.091
  }
  // A court can be visible without a clear view of the actual door.
  // Require the existing entrance to line up. Never assign a new one.
  if(q.threshold&&(!onWall(f.door,q.threshold)||(q.bay?!onWall(f.garage,q.bay):f.garage)))return
  if(q.wing&&!onWall(f.wing?.garage,q.wing))return
  if(q.links&&q.links.some(([id,stamp])=>{
    const r=m.s.r?.find(r=>r[0]===id)
    return !r||laneStamp(r)!==stamp
  }))return
  if(q.entry!=null){
    if(!f.door.observed||!onWall(f.door,q.entry)||q.bay!=null&&!onWall(f.garage,q.bay))return
  }
  if(q.garden&&f.garage)return
  if(q.approaches&&(f.units?.length!==q.approaches.length||q.approaches.some(([at],k)=>{
    const unit=f.units[k]
    return !unit.opening?.door||!onWall(unit.door,at)
  })))return
  if(q.clear&&world.blocked(...xy(...q.clear),.52))return
  const segment=(a,h,d,k)=>{
    const [ax,az]=xy(a,h),[bx,bz]=xy(d,k)
    return {ax,az,bx,bz}
  }
  const run=([a,h,d,k,half,driveTone])=>({...segment(a,h,d,k),half,driveTone,
    observed:true,drive:true,joined:true,slot:true,fullPaving:true})
  const outer=run(q.crossing??q.clearance)
  if(!meetStreet(world,outer))return
  if(q.crossing?.[6]){
    outer.kerbHalf=q.crossing[6]
    // meetStreet extends the path 54 cm into the road.
    outer.kerbRun=Math.hypot(outer.bx-outer.ax,outer.bz-outer.az)-.54
  }
  const road=world.roadAt(outer.bx,outer.bz,15,r=>r.id===q.road,true)?.road
  if(!road||!(road.flags&128)||road.flags&80)return
  outer.yard=m.id
  if(q.clearance){
    outer.drive=false
    outer.maskOnly=true
  }else outer.joined=false
  if(q.grass)outer.grassCentre=q.grass
  const paths=[outer]
  // Full-width crossings are represented by adjoining runs so that
  // the kerb can follow the local road grade across a long opening.
  for(const row of q.crossings??[]){
    const drive=run(row)
    if(!meetStreet(world,drive))return
    const edge=world.roadAt(drive.bx,drive.bz,15,r=>r.id===q.road,true)?.road
    if(!edge||edge.r!==road.r)return
    paths.push({...drive,joined:false,deck:row[6]})
  }
  for(const row of q.drives||[])paths.push({...run(row),deck:true,landing:row[6]})
  for(const row of q.side||[])paths.push({...run(row),drive:false})
  // A rectangular pad terminates inside the fence. Rounded access
  // buffers at its ends must not punch another opening in the parcel.
  for(const row of q.patio||[])paths.push({...run(row),drive:false,enclosed:true,slabs:row[6]})
  let foot=q.clearance&&outer
  function link(door,walk){
    let {x:ax,z:az}=door
    for(const [u,w,half,slabs] of walk){
      const [bx,bz]=xy(u,w)
      const path={ax,az,bx,bz,half,driveTone:q.walkTone??concrete,observed:true,joined:true}
      if(q.turf)path.maskOnly=true
      if(slabs)path.slabs=slabs
      paths.push(path)
      foot??=path
      ax=bx;az=bz
    }
  }
  if(q.walk)link(f.door,q.walk)
  const gates=[]
  if(q.approaches)for(const [i,[,u,w,to,span,hinge,turns=[]]] of q.approaches.entries()){
    const half=.47
    let end=[u,to]
    if(q.walkway&&m.s.bermWay===q.road){
      const walk=world.roadAt(...xy(...end),.85,r=>r.id===q.walkway&&r.k===12,true)
      if(!walk)return
      end=[(walk.x-x)*c+(walk.z-z)*s,(walk.x-x)*s-(walk.z-z)*c]
    }
    link(f.units[i].door,[...turns,[u,w],end].map(([v,d])=>[v,d,half]))
    if(i){
      const opening=run([u,w,u,w-9,half])
      if(!meetStreet(world,opening))return
      paths.push({...opening,drive:false,maskOnly:true})
    }
    if(hinge==null)continue
    gates.push({...segment(u-span*.5,w,u+span*.5,w),crest:m.r[2]*.1+q.gateSpec.top,kind:'wall',
      col:q.gateSpec.wall,panel:{...q.gateSpec,hinge}})
  }
  const [X,Z]=xy(...q.gate)
  const len=Math.hypot(outer.ax-outer.bx,outer.az-outer.bz)
  const nx=(outer.ax-outer.bx)/len,nz=(outer.az-outer.bz)/len
  const rim=(X-outer.bx)*nx+(Z-outer.bz)*nz
  const depth=rim+(f.door.x-X)*nx+(f.door.z-Z)*nz
  for(const p of paths)p.t=(p.bz-Z)*nx-(p.bx-X)*nz
  const walls=(q.walls||[]).map(([a,h,d,k,kind,height,col,boards])=>({...segment(a,h,d,k),kind,height,col,boards}))
  for(const [a,h,d,k,crest,post] of q.screens??[]){
    walls.push({...segment(a,h,d,k),kind:'wall',crest:m.r[2]*.1+crest,
      col:post?q.gateSpec.post:q.gateSpec.wall,boards:{plain:true,thickness:post?q.gateSpec.depth:null}})
  }
  // A later mapped building supersedes the detached garden enclosure.
  let shed=q.shed
  if(shed){
    const [[a,d,h,k]]=shed
    if(world.blocked(...xy((a+d)*.5,(h+k)*.5),Math.hypot(d-a,k-h)*.5))shed=null
  }
  const box=q.box&&[...xy(q.box[0],q.box[1]),...q.box.slice(2)]
  return {m,f,drive:outer.drive?outer:null,foot,paths,road,x:X-nx*rim,z:Z-nz*rim,tx:-nz,tz:nx,nx,nz,
    path:0,rim,depth,yard:{walls,box,shed,gates,swing:q.swing,base,garden:q.garden}}
}

// Existing parcel centres are in 25 mm units. Recheck both endpoints,
// unmeasured status and the matched yard before replacing any part of a
// divider. Keep the rear span where the observed frontage ends.
const replaced=new Map([
  [37379794115,[3946889,28,9,-.74,.74]],
  [29402227589,[3946887,9,-33,-.86,.86]],
  [25837068562,[3946886,146,-494,-12.89,1.17]],
  [28311708547,[3946886,29,9,-.769,.769]],
  [4974008871307,[4100188,6,-25,-.66,.66]],
  [4826822350004,[4100081,136,34,-3.51,3.51]],
  [4824540648561,[4100085,136,33,-3.5,3.5]],
  [4822258947119,[4102685,136,33,-3.5,3.5]],
  [4819977245676,[4102686,136,34,-3.51,3.51]],
  [4817695544233,[4102694,136,33,-3.5,3.5]],
  [4815413842791,[4102687,136,33,-3.5,3.5]],
  [4813132141348,[4102688,136,34,-3.51,3.51]],
  [-3010646268052,[3704262,47,424,-11,11]],
  [-3093089505111,[3728257,177,-193,-7,7]],
  [-3091965431562,[3728257,151,-214,-4.65,7]],
  [-3063326725374,[-156254765136,23,206,-6,6]],
  [-3057328871062,[3728301,58,530,-3.72,14]],
  [-3051649783788,[-156254832326,99,-12,-3,3]],
  [-3055969914044,[3728274,504,-148,-.603,14]]
])

// A height sampled for one long side can be shared by many clipped
// spans. Keep the live parcel, bearing and stored height as guards.
// Match only observed open intervals on the registered shared lane.
const sideOpenings=new Map([
  [-2162583008636,[3704152,156,-324,117,-9,9]],
  [-2161836422428,[3704152,155,-322,98,-9,9]],
  [-2159227565984,[3704152,156,-322,98,-9,4.03]]
])

export function yardPartition(paths,key,p,gaps){
  const cut=sideOpenings.get(key)
  if(cut&&p.k===3&&Math.round(p.height*80)===cut[3]&&
    Math.round((p.bx-p.ax)*20)===cut[1]&&Math.round((p.bz-p.az)*20)===cut[2]&&
    paths.some(path=>path.backLane===cut[0]))gaps.cut(cut[4],cut[5])
  const a=replaced.get(key)
  if(a&&p.k===2&&!p.height&&Math.round((p.bx-p.ax)*20)===a[1]&&Math.round((p.bz-p.az)*20)===a[2]&&
    paths.some(row=>row.yard===a[0]))gaps.cut(a[3],a[4])
}
