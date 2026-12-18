import {interchange,curvedRamp} from './station-transfer.js'

// Southern Line island stations. Use deck elevations, not the bare-earth
// terrain samples beneath the bridges. All heights are NZVD2016 metres.
function remuera(connect){
  const {end,walk,floor}=interchange(connect,'Remuera')
  walk(end(31.653,-.228),[79.816,-.773,86.30],2.036,{panel:true,tactile:true})
  floor(79.758,81.647,-1.884,.384,86.30,{l:true,a:true,b:true})
  walk([80.706,.314,86.30],[80.861,14.696,86.20],1.713,
    {panel:true,exit:1,noPiers:true})
}

function greenlane(connect){
  const {end,walk}=interchange(connect,'Greenlane')
  walk(end(-71.985,.237),[-75.49,.272,58.174],2.513,{glass:false,tactile:true})
  walk([-75.49,.272,58.174],[-117.26,.15,63.09],2.218,{panel:true,exit:1})
}

export const ellerslieHall=38.026
function ellerslie(connect){
  const {end,walk,steps,floor}=interchange(connect,'Ellerslie')
  const h=ellerslieHall
  // The Kalmia Street bridge runs right across the motorway. The tower
  // on the island sits just north of the stairs, off the main walkway.
  floor(-93.093,-87.743,-.761,3.321,h,{l:true,r:true,a:true,b:true})
  steps(end(-73.658,.79),[-87.806,.924,h],3.171,{glass:false,tactile:true})
  walk([-89.412,-.687,h],[-89.365,-42.22,37.042],3.242,
    {panel:true,noPiers:true})
  // Covered spiral on the Robert Street side. The exit runs beneath
  // the last bridge bay and the upper ramp.
  curvedRamp(walk,[
    [-89.365,-42.22,37.042],[-89.85,-47.29],[-90.52,-48.2],[-91.42,-48.92],
    [-92.49,-49.34],[-93.82,-49.37],[-95.07,-49.05],[-96.1,-48.32],
    [-96.93,-47.3],[-97.35,-46.07],[-97.32,-44.77],[-96.95,-43.5],
    [-96.16,-42.5],[-95.1,-41.77],[-93.85,-41.39],[-92.58,-41.49],
    [-91.39,-41.94],[-90.39,-42.73],[-89.7,-43.8],[-89.39,-45.02],
    [-89.32,-48.27],[-89.21,-50.48,33.324]
  ],2.546,(i,n)=>({glass:false,covered:i<n-4,pier:i>=5&&i%4===1,exit:i===n-1?1:null}))
  walk([-88.89,3.223,h],[-86.159,11.92,h],3.238,{panel:true,noPiers:true})
  floor(-87.947,-81.139,11.814,15.046,h,{
    a:[[-87.776,-84.463]],b:[[-87.623,-84.625],[-84.257,-81.391]]
  })
  steps([-86.11,14.965,h],[-86.14,20.033,34.617],2.727,{glass:false,exit:1})

  // Southern subway to the village and Great South Road. Descend
  // from the platform through a slot without cutting the rail bed.
  const y=26.481
  const tube={shell:true,subway:true,rails:0,glass:false,indoor:true}
  floor(121.402,124.391,-3.33,-.235,y,{l:true,a:true,b:true},
    {indoor:true,subway:true,enclosed:true})
  walk([122.901,-1.771,y],end(74.312,-.529),2.514,
    {...tube,join:1,trim:1.5,recess:true,surface:true,cut:.371,rails:3})
  walk([122.901,-1.771,y],[122.239,-44.543,26.708],2.839,
    {...tube,join:1,exit:1})
  walk([122.901,-1.771,y],[123.202,15.338,26.822],2.839,
    {...tube,join:1,exit:1})
}

function penrose(connect){
  const {end,walk,steps,floor}=interchange(connect,'Penrose')
  // Two narrow dog-leg ramps rise between the tracks and alongside
  // the industrial sidings respectively. The long eastern ramp also
  // provides access to the separate Onehunga branch platform.
  const h=29.583,up=26.828
  const panel={panel:true}
  walk(end(-37.65,-.21),[-74.518,1.824,up],2.053,{glass:false,tactile:true})
  floor(-76.927,-74.383,.642,5.535,up,{r:true})
  walk([-74.508,4.306,up],[-35.728,2.473,h],2.079,panel)
  floor(-35.82,-33.343,1.031,3.84,h,{l:true,a:true,b:true})
  walk([-34.629,1.081,h],[-34.593,-15.704,h],2.279,panel)
  floor(-35.813,-33.287,-18.077,-15.622,h,{r:true,b:true})
  walk([-33.372,-16.846,h],[8.486,-16.453,26.834],2.097,panel)
  floor(8.42,10.904,-20.02,-15.301,26.834,{l:true})
  walk([8.516,-18.833,26.834],[-32.052,-19.306,23.716],2.07,
    {panel:true,exit:1})
  walk([-34.671,3.75,h],[-35.091,21.586,h],2.279,panel)
  floor(-38.237,-33.848,21.506,24.15,h,{l:true,a:true,b:[[-35.864,-33.848]],r:true})
  steps([-38.151,23.059,h],[-57.179,30.093,21.611],2.067,
    {glass:false,exit:1})
  walk([-34.795,22.941,h],[55.523,68.865,22.589],2.473,
    {glass:false,wood:true,exit:1})
  const branch=interchange(connect,'Penrose',1)
  branch.floor(-55.425,-52.281,2.343,5.169,22.479,{l:true,r:true,b:true})
  branch.walk([-53.83,3.756,22.479],[-19.037,.868,23.498],2.011,{rails:0})
  branch.walk([-19.037,.868,23.498],branch.end(-19.326,-2.081),2.486,{rails:0})
  branch.walk([-53.83,3.756,22.479],[-49.938,12.652,21.586],2.222,{rails:0,exit:1})
}

export function southernAccess(connect){
  remuera(connect)
  greenlane(connect)
  ellerslie(connect)
  penrose(connect)
}
