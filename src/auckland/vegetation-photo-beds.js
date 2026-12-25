// Register low front gardens to the same footprint as the wall survey.
// The rows follow the fitted wall coordinates in metres. Their heights
// are local to each root, so stepping a bed down a bank keeps it grounded.
import {frontagePlan} from './streetscape-access.js'
import {bandSurvey} from './architecture-band-plan.js'

// KartaView contributor 40982 and Grab, sequence 3644289, frames 108–122, 130
// and 131 (23 May 2021). Heights and widths cross-checked against the
// LINZ Auckland 2024 point cloud BA32_4335 and BA32_4336.
// These forms stand in for
// mounded foliage and arching straps. The species are not identified.
// Each station records form, along, inward, height and spread radius.
// The optional sixth field is spread across a narrow strip, where
// the same clump can be much longer along a fence than across it.
// The seventh adjusts the foliage hue on one crown.
const beds=new Map([
  // Selwyn Road. KartaView 3644289, frames 89–91, and BA32_4335.
  [4072972,{yard:true,stations:[
    ['shrub',.785,-2.09,2.315,.711,.542,[.814,.488,.71]],
    ['shrub',5.467,-2.747,2.387,1.358,.786,[1.231,1.163,.728]]
  ]}],
  // 2024 BB32_0630. Multiple split returns at the front corner, with
  // clear lawn beyond. No evidence for a row across the open façade.
  [4100745,{yard:true,stations:[['shrub',-6.061,-18.691,1.32,.439]]}],
  // KartaView, 40982 and Grab, 3595337 frames 24–28. BA31 2735 first
  // returns resolve the low border, taller clumps and small verge tree.
  [-157243307433,{yard:true,stations:[
    ['verge',-1.98,-12.34,2.506,1.07,.899],
    ['shrub',-5.151,-8.519,1.255,.365],
    ['shrub',-4.64,-8.415,1.386,.458],
    ['shrub',-4.085,-8.461,1.681,.436],
    ['shrub',-3.34,-8.464,1.482,.459],
    ['shrub',-2.572,-8.492,1.298,.44],
    ['shrub',-1.92,-8.487,1.571,.461],
    ['shrub',-1.155,-8.503,1.827,.466],
    ['shrub',-.498,-8.521,1.746,.439],
    ['shrub',1.087,-7.843,.482,.214],
    ['shrub',1.092,-7.327,.471,.239],
    ['shrub',1.061,-6.769,.516,.233],
    ['shrub',7.262,-7.824,1.364,.481],
    ['shrub',7.554,-8.705,1.607,.437]
  ]}],
  // The same survey follows the planting along each end of the two
  // neighbouring courts. Keep both open strips in front of the recesses.
  [-958298217,{yard:true,stations:[
    ['shrub',8.839,-8.55,1.721,.416],
    ['shrub',9.481,-8.608,1.577,.506],
    ['shrub',10.293,-8.593,1.685,.499],
    ['shrub',11.081,-8.633,1.751,.464],
    ['shrub',11.639,-8.554,1.646,.354],
    ['shrub',31.03,-9.043,1.525,.441],
    ['shrub',31.856,-9.022,1.586,.497],
    ['shrub',32.598,-9.019,1.566,.478],
    ['shrub',33.394,-9.111,1.641,.434]
  ]}],
  [-958298218,{yard:true,stations:[
    ['verge',37.925,-13.15,3.511,1.092,.843],
    ['verge',58.178,-13.344,2.692,.989,.767],
    ['shrub',35.862,-9.093,1.61,.472],
    ['shrub',36.646,-9.206,1.668,.453],
    ['shrub',37.426,-9.18,1.584,.456],
    ['shrub',38.003,-9.231,1.511,.382],
    ['shrub',57.211,-9.542,1.398,.433],
    ['shrub',57.917,-9.588,1.427,.497],
    ['shrub',58.68,-9.54,1.411,.445]
  ]}],
  // White palings. Low clumps stand on the street side, leaving a gap
  // at the pedestrian gate. The last two larger masses are behind it.
  // The narrow gap between the timber wall and the concrete limits
  // leaf tips across the bed. Keep the surveyed centres and lengths.
  [4075709,{yard:true,stations:[
    ['shrub',.044,-6.322,.832,.381,.123],
    ['shrub',.943,-6.350,.958,.443,.129],
    ['shrub',2.783,-6.407,.745,.320,.140],
    ['shrub',5.324,-6.486,1.069,.455,.155],
    ['shrub',6.110,-6.510,1.148,.528,.160],
    ['shrub',6.919,-6.535,.757,.337,.165],
    ['shrub',9.238,-6.607,.688,.316,.178],
    ['shrub',10.495,-6.646,.662,.321,.186],
    ['shrub',11.910,-6.690,.753,.371,.194],
    ['shrub',12.786,-6.717,.885,.431,.200],
    ['shrub',13.548,-6.741,.924,.413,.204],
    ['shrub',10.081,-4.286,1.858,.892],
    ['shrub',12.499,-4.178,3.494,1.252]
  ]}],
  // Higher crowns just behind the cream wall.
  [4075712,{yard:true,stations:[
    ['shrub',.172,-3.848,2.233,.763],
    ['shrub',1.172,-3.794,2.367,.812],
    ['shrub',2.178,-3.917,2.184,.682],
    ['shrub',7.285,-3.79,2.422,.841],
    ['shrub',8.293,-3.656,2.545,.896],
    ['shrub',9.314,-3.776,2.791,.837],
    ['shrub',10.441,-4.019,1.923,.684],
    ['shrub',11.62,-3.945,1.805,.712]
  ]}],
  // Arching leaves inside the stepped screen.
  [4075750,{yard:true,stations:[
    ['lily',.68,-4.869,1.173,.589],
    ['lily',1.424,-4.596,1.361,.748],
    ['lily',6.594,-4.602,1.84,.744],
    ['lily',7.423,-4.749,1.931,.583],
    ['lily',9.786,-4.463,1.076,.594],
    ['lily',10.743,-4.56,1.278,.71]
  ]}],
  // Flat Bush School Road. KartaView contributor 40982 and Grab, sequence
  // 3587601, frames 23–24 (6 October 2020). LINZ BB32_0632 and aerial
  // BB32_1000_0632 support two distinct pale yellow-green groups. Keep
  // the original verge tree and the neighbouring drive clear.
  [4100409,{yard:true,hue:[1.47,1.17,.88],stations:[
    // Compact ornamental crown in the strip under the upper eave.
    // The nursery form is an estimate. The top and the warmer hue
    // come from the cloud and the native orthophoto respectively.
    ['camellia',10.536,-.161,3.76,.959,.482,[1.34,.82,1.12]],
    ['shrub',-.22,-4.075,1.79,.568],
    ['shrub',-.04,-3.298,2.012,.533],
    ['shrub',.038,-2.481,2.186,.511],
    ['shrub',.012,-1.664,2.094,.487],
    ['shrub',12.10,-4.248,2.122,.705,.468],
    ['shrub',12.927,-4.227,2.196,.622,.48],
    ['shrub',12.833,-1.133,2.093,.423]
  ]}],
  // BB32_0631. Keep the two young trees in their own beds behind
  // the measured hedge and beside the garage. The rounded silhouette
  // is an estimate. The slight tint difference follows the orthophoto.
  [4100188,{yard:true,stations:[
    ['camellia',3.867,.033,4.10,1.066,.907,[1.02,1.04,1.02]],
    ['camellia',14.117,1.255,3.18,.96,.798,[.94,.96,1.01]]
  ]}],
  // Kuku Avenue. Paired 2024 classed returns and vertical imagery.
  // Coordinates refer to the signed private apron. The two pale clumps
  // have low relief. Greater isolated returns in the middle are excluded.
  [-702157867390,{yard:true,hue:[1.28,.975,.636],stations:[
    ['sedge',6.44,-2.94,.14,.36],
    ['sedge',6.52,-3.62,.15,.37],
    ['sedge',7.28,-3.31,.24,.41],
    ['sedge',7.78,-2.84,.27,.36],
    ['sedge',6.61,-5.51,.17,.32],
    ['sedge',6.39,-6.27,.215,.41],
    ['sedge',7.22,-5.94,.17,.38]
  ]}],
  [-702157851838,{yard:true,hue:[.89,.933,.87],stations:[
    ['shrub',8.58,-8.19,.61,.373],
    ['shrub',9.22,-8.30,.63,.371],
    ['shrub',9.86,-8.28,.7,.361],
    ['shrub',10.5,-8.15,.73,.36],
    ['shrub',11.14,-8.13,.77,.402],
    ['shrub',11.78,-8.11,.94,.426]
  ]}],
  [-702157850655,{yard:true,hue:[.98,.964,.927],stations:[
    ['shrub',4.53,-2.28,.66,.369],
    ['shrub',4.48,-2.97,.47,.432],
    ['shrub',4.57,-3.66,.41,.373],
    ['shrub',4.48,-4.40,1.08,.521],
    ['shrub',4.61,-5.14,.96,.43],
    ['shrub',4.34,-5.81,.54,.294],
    ['shrub',4.29,-6.29,.59,.213],
    ['shrub',-1.53,-2.31,.36,.339],
    ['shrub',-1.39,-3.35,.46,.386],
    ['shrub',-1.46,-4.03,.48,.419],
    ['shrub',-1.52,-6.42,.48,.348]
  ]}],
  // BB32_0632. The two raised clumps each sit between neighbouring
  // hardstands. Both require the complete garage and path registration.
  // Scale the rounded template to mesh tops near Y 51.11 and 50.14 m.
  [-710209554078,{yard:true,stations:[
    ['camellia',12.11,-4.11,3.88,1.29,1.14,[.935,1.015,.96]]
  ]}],
  [-710209572082,{yard:true,stations:[
    ['camellia',9.30,-4.18,2.89,.71,.71,[1.04,.99,.92]]
  ]}],
  // BB32_0632 and the 7.5 cm vertical image. Four raised palm
  // crowns overlap the boundary while their trunks stand inside the lot.
  // The form is estimated from the radial spread of the fronds.
  [4100585,{yard:true,stations:[
    ['nikauYoung',2.874,-9.284,3.83,1.22,1.21,[1.05,1.04,.936]],
    ['nikauYoung',5.286,-9.377,3.72,1.363,1.32,[.969,.978,.91]],
    ['nikauYoung',8.061,-9.392,3.676,1.19,1.16,[1.037,1.028,.884]],
    ['nikauYoung',10.819,-9.522,3.493,1.28,1.205,[1.131,1.083,.926]],
    ['camellia',11.77,11.48,2.638,.69,.69,[1.07,1.076,.918]],
    ['shrub',13.361,17.259,2.215,.703,.657,[.982,1.017,.936]],
    ['shrub',13.28,18.342,2.041,.668,.531,[.971,.967,.924]]
  ]}],
  // Newer shrubs climb the lower part of the street rails unevenly.
  // Retain the long open spans visible beside the vehicle approach.
  [3946889,{yard:true,stations:[
    ['shrub',3.997,-4.827,1.39,.424,.311],
    ['shrub',4.677,-4.838,1.774,.597,.342],
    ['shrub',5.536,-4.887,1.471,.504,.32],
    ['shrub',6.223,-4.799,1.622,.536,.346],
    ['shrub',7.21,-4.755,1.827,.483,.351],
    ['shrub',7.873,-4.817,1.384,.446,.307],
    ['shrub',12.367,-4.583,1.135,.444,.329]
  ]}],
  // BA32_4301 and KartaView 3315569 frames 210–211. An irregular
  // bed of palms and rounded shrubs behind the low stone wall.
  [3946887,{yard:true,stations:[
    ['nikauYoung',-1.208,-12.531,3.482,1.159,1.112,[1.035,1.031,.952]],
    ['nikauYoung',5.441,-12.224,3.803,1.263,1.112,[.98,1.046,.981]],
    ['camellia',2.373,-12.019,3.356,1.814,1.574,[.935,.988,.965]],
    ['camellia',5.61,-9.719,2.956,1.622,1.48,[.976,1.018,.973]],
    ['shrub',-1.764,-12.949,.931,.376,.283,[.953,.884,.796]],
    ['shrub',-1.751,-12.397,.832,.358,.265,[.988,.876,.812]]
  ]}],
  // Raised balls, shrubs and strap leaves above the clipped strips.
  // KartaView 40982 and Grab, 3590517 frames 442–450. The height
  // controls are the 2024 BA31 3533 returns, including later growth.
  [3744360,{yard:true,stations:[
    ['shrub',2.766,-5.131,1.802,.412,.46],
    ['shrub',5.118,-7.641,.721,.426]
  ]}],
  [3744361,{yard:true,stations:[
    ['topiary',1.912,-5.238,2.531,1.057,.736,[1.104,1.043,.878]],
    ['shrub',3.314,-6.136,1.718,.567],
    ['topiary',2.788,-7.986,2.713,.895,.872,[1.118,1.062,.865]],
    ['topiary',1.689,-9.391,2.513,.929,.813,[1.1,1.041,.861]],
    ['topiary',4.848,-8.019,2.423,.742,.788,[1.124,1.076,.876]],
    ['lily',3.793,-8.574,.887,.44],
    ['lily',3.369,-9.196,.692,.322]
  ]}],
  [3744362,{yard:true,stations:[
    ['shrub',2.954,-6.073,.997,.508,.572,[1.234,.803,.764]]
  ]}],
  [3744363,{yard:true,stations:[
    ['topiary',1.443,-6.728,2.181,.931,.955,[1.082,1.025,.886]]
  ]}],
  [4075727,{stamp:1518231096,stations:[
    ['shrub',3.84,-2.24,.774,.428],
    ['shrub',3.76,-2.94,.833,.493],
    ['shrub',3.68,-3.64,1.025,.522],
    ['shrub',3.55,-4.26,.922,.489],
    ['shrub',-.87,-1.29,1.58,.427],
    ['shrub',-.82,-1.96,1.65,.443],
    ['shrub',-.76,-2.61,1.53,.447],
    ['shrub',-.71,-3.22,1.28,.404],
    ['lily',-.31,-1.96,.86,.412],
    ['lily',-.22,-2.66,.91,.441],
    ['lily',-.28,-3.34,.78,.413]
  ]}]
])

export function registeredBed(site,m,place){
  const row=beds.get(m.id)
  if(!row)return false
  const plan=bandSurvey(m.r)
  // Only plant the outside of a surveyed screen if the same yard,
  // including its path and road registration, was installed.
  const yard=row.yard&&frontagePlan(site.block,m)?.yard
  const base=row.yard?yard?.base:
    plan?.stamp===row.stamp&&plan.sections.base
  if(!base)return false
  const [ox,oz,tx,tz]=base
  for(const [form,u,w,height,span,r=span,hue=row.hue] of row.stations){
    const x=ox+tx*u+tz*w,z=oz+tz*u-tx*w
    // The leaves of a raised crown can project over a low fence.
    // Test the shaft at rail height and the full crown at the wall.
    const spread=r*(form==='shrub'?1.27:1.11)
    const margin=form==='nikauYoung'&&height>3.42?.284*r:spread
    if(!site.vacant(x,z,margin))continue
    const yaw=span===r?undefined:Math.atan2(-tz,tx)
    if(span>r){
      const d=(span-r)*1.27
      if(!site.clear(x+d*tx,z+d*tz,margin)||!site.clear(x-d*tx,z-d*tz,margin))continue
    }
    place(site,form,x,z,height,r,{span,yaw,bed:true,hue,margin,wall:spread+.073,spread:margin,light:7.62})
  }
  // A separate measured hedge may cross the same front lawn.
  return !yard?.garden
}
