import {interchange} from './station-transfer.js'

// The two islands are at different levels and meet at an angle.
// Ruru Street is roughly level with the Western Line platform. Its
// connecting bridge has to rise a further storey above that platform.
export const ruruHall=69.498,westernHall=75.944

function upper(connect){
  const {end,walk,steps,floor}=interchange(connect,'Maungawhau',1)
  const y=westernHall
  steps(end(-70.478,-1.472),[-57.201,-2.043,y],3.961,{covered:true})
  steps(end(-24.698,-2.914),[-38.104,-2.41,y],3.926,{covered:true})
  floor(-57.277,-38.019,-6.71,1.783,y,
    {l:[[-4.107,.079]],r:[[-4.46,-.31]],a:[[-54.731,-40.728]]},
    {closed:true})
  // East stairs and short dog-leg to the existing Mount Eden Road
  // pavement. Follow the original sidewalk beyond the last landing.
  const h=74.93
  steps(end(101.389,4.909),[112.383,5.728,h],1.897,{panel:true,noPiers:true})
  floor(112.315,114.526,4.468,7.126,h,{l:true,b:true,r:true})
  walk([113.291,5.886,h],[121.844,15.872,h],2.314,{panel:true,noPiers:true})
  floor(120.757,123.113,14.696,17.164,h,{a:true,l:true,r:true})
  walk([121.848,15.866,h],[136.714,16.752,73.537],2.371,{panel:true})
  walk([136.678,16.747,73.537],[138.612,16.887,73.791],2.061,{rails:0,exit:1})
}

function fenton(connect){
  const {walk,steps,floor}=interchange(connect,'Maungawhau')
  const y=75.834
  // Arched active-mode link from Fenton Street to Ngahura Street.
  steps([-134.104,13.851,69.19],[-120.017,16.083,y],2.817,{panel:true,exit:0})
  walk([-120.072,16.058,y],[-111.604,17.769,y],2.817,{panel:true})
  walk([-111.604,17.769,y],[-106.637,17.472,y],2.817,{panel:true})
  walk([-106.637,17.472,y],[-103.439,15.863,y],2.817,{panel:true})
  walk([-103.439,15.863,y],[-99.182,10.593,y],2.817,{panel:true})
  floor(-100.825,-97.215,8.776,12.298,y,{l:true,a:true,b:true,r:true})
  walk([-99.182,10.593,y],[-95.362,-3.107,y],2.817,{panel:true,noPiers:true})
  walk([-95.362,-3.107,y],[-94.699,-10.921,y],2.817,{panel:true,noPiers:true})
  walk([-94.699,-10.921,y],[-94.708,-16.245,y],2.817,{panel:true})
  steps([-94.708,-16.245,y],[-94.609,-26.893,70.44],2.504,{panel:true,exit:1})
  steps([-97.276,11.487,y],[-84.923,17.701,69.55],2.429,{panel:true,exit:1,noPiers:true})
}

export function maungawhauAccess(connect){
  const {end,steps,escalators,walk,floor}=interchange(connect,'Maungawhau')
  const h=ruruHall
  escalators(end(-32.148,.929),[-16.422,.604,h],3.944,{covered:true})
  steps(end(12.924,.326),[.838,.413,h],3.572,{covered:true})
  floor(-16.697,.864,-2.769,4.516,h,
    {l:[[-1.478,2.679]],r:[[-1.471,2.287]],b:[[-11.372,-1.421]]},{closed:true})
  walk([-6.436,4.35,h],[-6.436,11.553,h],9.795,{closed:true,rails:0})
  floor(-10.974,11.287,11.326,34.257,h,
    {a:[[-10.992,-1.465]],r:[[15.036,24.88]],b:[[-9.64,-2.32]]},{closed:true})
  walk([9.618,21.471,h],[15.619,21.571,69.419],6.063,{rails:0,exit:1})
  escalators([-7.095,24.948,h],[-7.095,34.459,westernHall],3.092)
  steps([-4.262,24.948,h],[-4.262,34.459,westernHall],2.292)
  walk([-6.441,34.327,westernHall],[-6.438,60.161,westernHall],9.786,
    {rails:0,closed:true})
  // Escape stairs at the tunnel portal. Their upper landing sits on
  // a short transverse deck, bringing the exit out beside Te Hā.
  const v=.481,top=69.984
  steps(end(48.531,v),[64.717,.592,top],2.142,{glass:false})
  floor(64.669,67.144,-.791,2.056,top,{l:true,b:true})
  walk([65.677,1.984,top],[66.123,12.953,69.976],2.197,{glass:false,exit:1})
  upper(connect)
  fenton(connect)
}
