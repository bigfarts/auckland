import {interchange} from './station-transfer.js'

// Khyber Pass Road and Park Road each have an entrance on both sides
// of the road. The bridge landings share the fitted road sidewalk levels.
function grafton(connect){
  const {end,walk,steps,floor}=interchange(connect,'Grafton')
  const stair={glass:false}
  const t=69.026
  steps(end(-87.988,-1.138),[-91.691,-1.127,t],1.749,stair)
  floor(-93.68,-91.614,-2.076,2.086,t,{r:true})
  steps([-91.665,1.026,t],[-87.084,.769,72.036],1.774,stair)
  walk([-87.107,.77,72.036],[-81.26,.23,72.036],1.812,{glass:false,exit:1})

  const h=71.593
  steps(end(-31.202,-.02),[-34.492,.06,67.806],2.635,stair)
  walk([-34.492,.06,67.806],[-36.02,.09,67.806],2.635,stair)
  steps([-36.02,.09,67.806],[-39.709,.09,69.608],2.635,stair)
  walk([-39.709,.09,69.608],[-40.766,.111,69.608],2.635,stair)
  steps([-40.766,.111,69.608],[-45.052,.183,h],2.635,stair)
  walk([-45.052,.183,h],[-50.438,.257,h],2.701,{glass:false,exit:1})

  // Upper concourse and the Park Road lift.
  const H=71.677
  steps(end(23.961,-.121),[27.208,-.06,68.019],2.663,stair)
  walk([27.208,-.06,68.019],[28.773,-.017,68.019],2.663,stair)
  steps([28.773,-.017,68.019],[31.697,.039,69.787],2.663,stair)
  walk([31.697,.039,69.787],[33.371,.066,69.787],2.663,stair)
  steps([33.371,.066,69.787],[36.462,.131,H],2.663,stair)
  walk([36.462,.131,H],[38.619,.101,H],2.746,stair)
  floor(38.565,41.936,-7.236,9.409,H,{
    l:[[-1.421,1.613]],r:[[-7.234,-3.751],[6.304,9.407]]
  })
  walk([41.879,-5.47,H],[57.438,-5.317,71.975],3.21,{panel:true,noPiers:true,exit:1})
  walk([41.879,7.864,H],[43.491,7.903,H],2.918,stair)
  steps([43.491,7.903,H],[44.659,7.861,71.033],2.918,stair)
  walk([44.659,7.861,71.033],[48.629,7.947,71.033],2.918,
    {glass:false,exit:1})
  walk([45.325,.029,H],[49.692,.041,H],2.668,stair)
  walk([49.692,.041,H],[52.773,1.727,71.511],2.658,{glass:false,exit:1})

  const k=68.286
  steps(end(85.237,-1.216),[89.047,-1.188,k],1.865,stair)
  floor(88.998,91.149,-2.263,2.273,k,{l:true})
  steps([89.052,1.242,k],[84.183,1.215,71.102],1.915,stair)
  walk([84.183,1.215,71.102],[78.963,1.253,71.102],2.037,
    {glass:false,exit:1})
}

export const albertHall=51.737
function mountAlbert(connect){
  const {end,walk,steps,floor}=interchange(connect,'Mt Albert')
  const h=albertHall
  // The upper deck is suspended from the Carrington Road side over
  // the island. The lower landing also connects to Ballast Lane.
  steps(end(-52.317,.491),[-65.82,.216,h],2.637)
  floor(-72.961,-65.761,-2.639,1.693,h,{
    l:[[-1.075,1.691]],a:[[-70.303,-66.266]],r:[[-1.186,1.603]],b:true
  })
  floor(-72.961,-69.342,1.681,3.422,h,{a:true,l:true,r:true})
  walk([-72.886,1.278,h],[-129.093,3.849,50.992],4.084,
    {glass:true,exit:1})
  walk([-68.261,-2.579,h],[-69.837,-16.723,51.619],3.683,
    {glass:true,panel:true,noPiers:true})
  steps([-69.837,-16.723,51.619],[-70.731,-20.878,50.242],3.581,
    {glass:true,exit:1})

  // Wilcott Street subway and the long ramps on each side of the line.
  const y=42.268
  const tube={indoor:true,shell:true,subway:true,glass:false,rails:0,join:1,trim:1.325}
  const hub={indoor:true,subway:true,enclosed:true}
  floor(74.102,76.895,-1.363,1.454,y,{l:true,a:true,b:true},hub)
  steps([74.174,.046,y],end(67.132,.073),2.337,
    {...tube,join:0,recess:true,surface:true,cut:.318,rails:3})
  walk([75.493,.043,y],[74.995,-9.508,42.649],2.591,{...tube,join:3})
  walk([75.493,.043,y],[76.238,13.749,42.694],2.591,{...tube,join:3})
  floor(73.598,76.417,-10.913,-8.117,42.649,{r:true,b:true},hub)
  floor(74.846,77.654,12.346,15.153,42.694,{r:true,a:true},hub)
  walk([74.995,-9.508,42.649],[138.286,-4.221,45.208],2.483,
    {...tube,surface:true,cut:.121,exit:1})
  walk([76.238,13.749,42.694],[102.147,13.807,45.801],2.392,
    {...tube,surface:true,cut:.056,exit:1})
}

export function westernAccess(connect){
  grafton(connect)
  mountAlbert(connect)
}
