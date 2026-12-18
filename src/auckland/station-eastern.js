import {interchange,curvedRamp} from './station-transfer.js'
import {flights} from './station-crossings.js'

const open={a:true,b:true,l:true,r:true}
const flat={rails:0}
export const otaTop=17.596
export const panTop=26.662
export const otaSpur=[
  [79.934,-18.853,otaTop],[105.264,-18.735,17.23],[111.023,-18.701,17.221],
  [113.297,-17.45,17.214],[151.56,19.644,16.847],[154.765,21.293,16.471],
  [185.481,21.367,14.263],[185.726,33.265,13.41],[204.585,33.721,11.908],
  [204.412,45.071,10.784]
]
function otahuhu(connect){
  const site=interchange(connect,'Otahuhu')
  const {end,walk,escalators,steps,floor}=site
  const h=otaTop
  // The single elevated truss carries passengers above the bus lanes
  // and the rail corridor. Keep the transfer bays underneath open.
  floor(71.062,80.016,-71.421,3.398,h,{
    a:[[72.107,78.482]],r:[[-20.416,-17.236]],
    l:[[-25.692,-21.996],[-3.874,1.58]]
  })
  walk(end(43.471,-1.511),[57.121,-1.512,11.298],4.617,flat)
  escalators(end(57.042,-2.161),[71.118,-2.143,h],3.085)
  steps(end(57.032,.64),[71.118,.627,h],2.298)
  // Bus bay stair and access from platform 3.
  flights(site,[58.446,-23.584,11.466],[71.146,-23.805,h],3.121,2,{exit:0})
  walk(end(1.007,-.801,1),[47.971,-23.526,11.372],3.117,{rails:0,exit:1})
  walk([47.971,-23.526,11.372],[58.452,-23.58,11.466],3.274,{rails:0,exit:0})
  walk([47.971,-23.526,11.372],[48.097,-28.468,11.268],3.011,{rails:0,exit:1})
  // The two flights line up with the entrance on Walmsley Road.
  steps([73.827,-81.687,13.683],[73.821,-71.322,h],3.113,{exit:0})
  escalators([77.016,-81.646,13.683],[77.005,-71.324,h],3.034,{exit:0})
  walk([75.888,-81.782,13.683],[75.497,-84.396,13.769],6.359,{rails:0,exit:1})
  // Southern pedestrian and cycle ramp sweeps across the freight yard
  // then turns twice alongside the embankment.
  curvedRamp(walk,otaSpur,2.995,(i,n)=>({glass:false,exit:i===n-1?1:undefined}))

  // Smaller northern transfer bridge, stepped back to clear the island.
  const y=17.062
  steps(end(-24.967,.901),[-33.46,.901,14.271],2.267)
  floor(-36.186,-33.385,-3.587,2.015,14.271,{r:true})
  steps([-33.466,-2.409,14.271],[-28.402,-2.458,y],2.187)
  floor(-28.469,-25.936,-3.803,-1.194,y,{l:true,a:true})
  walk([-27.163,-3.72,y],[-27.162,-16.442,y],2.428,{panel:true,noPiers:true})
  floor(-28.443,-25.898,-19.09,-16.363,y,{a:true,b:true,r:true})
  flights(site,[-25.974,-17.832,y],end(-61.05,-1.321,1),2.243,2)
}

function panmure(connect){
  const site=interchange(connect,'Panmure')
  const {end,walk,steps,floor,escalators}=site
  // Northern side of Mountain Road, over the railway cutting.
  {
    const h=27.396
    flights(site,end(-58.568,1.52),[-77.38,1.847,h],2.389,3)
    flights(site,end(-48.177,-1.041,1),[-77.381,-13.559,h],2.257,3)
    floor(-83.784,-77.326,-15.119,3.384,h,{a:true,b:true,r:[[-14.783,-12.319],[.532,3.139]]})
    walk([-79.811,3.296,h],[-77.298,9.583,27.521],3.621,{rails:0,exit:1})
    walk([-79.227,-15.039,h],[-73.898,-28.034,26.681],2.773,{rails:0})
    steps([-73.898,-28.034,26.681],[-70.994,-34.816,25.901],2.727,{rails:0,exit:1})
  }
  // Raised plaza above both platforms and a foot connection to the
  // busway. The two side stairs are just outside the concrete shell.
  {
    const h=26.911
    flights(site,end(-23.446,1.717),[-8.793,1.796,h],2.312,2)
    flights(site,end(-21.361,-1.374,1),[-8.907,-14.699,h],2.284,3)
    floor(-8.983,10.186,-16.288,4.856,h,{
      b:[[5.173,10.6]],l:[[-15.957,-13.353],[.419,3.187]]
    })
    walk([7.522,4.756,h],[11.916,11.288,27.012],3.679,{exit:1,rails:0})
  }
  // Principal gullwing-roofed concourse. The north-west edge follows
  // the oblique rail crossing. Leave a gap for both flights on P1.
  const h=panTop
  escalators(end(33.746,-.779),[45.548,-.718,h],3.038)
  steps(end(33.749,2.017),[45.522,2.047,h],2.314)
  escalators(end(24.223,-1.119,1),[31.49,-14.376,h],2.82)
  // Separate the lift void from the walking lanes both sides. The
  // bypass at its eastern face connects to the hall beyond.
  floor(31.406,35.123,-16.689,-11.481,h,{
    l:[[-16.13,-12.85]],r:true,b:[[34.261,35.132]]
  })
  floor(35.116,38.533,-13.364,-11.461,h,open)
  floor(38.497,45.578,-16.689,-11.481,h,{l:true,r:true,b:true})
  floor(34.198,45.61,-11.499,-6.479,h,{a:true,r:true,b:[[36.965,45.63]]})
  floor(36.818,45.61,-6.505,-2.38,h,{a:true,r:true})
  floor(45.465,64.492,-16.719,7.512,h,{l:[[-16.72,3.414]],r:true,b:[[46.03,55.724],[58.048,64.58]]})
  floor(35.639,45.51,3.367,7.534,h,{r:true,b:true})
  walk([49.476,7.441,h],[49.556,10.147,26.691],8.298,{rails:0,exit:1})
  walk([40.921,7.379,h],[40.982,9.638,26.786],8.787,{rails:0,exit:1})

  // Public apron up to the kerb along the western side of the busway.
  // Run a shallow crossfall towards the drain. Wedge the north end
  // along the bus bridge instead of widening over the bus lane.
  walk([64.43,-4.604,h],[71.38,-4.604,26.526],24.213,{rails:0,miter:[0,.503]})
  walk([66.991,-16.271,26.527],[79.189,7.969,26.528],2.794,{rails:0})
}
export function easternAccess(connect){
  otahuhu(connect)
  panmure(connect)
}
