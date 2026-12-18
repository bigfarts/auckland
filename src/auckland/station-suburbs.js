import {flights,steelDeck,accessLevels} from './station-crossings.js'
import {interchange} from './station-transfer.js'

// Recessed ramps start inside the island. Keep a single set of straight
// edges for the paving cut, the deck mesh and pedestrian collision.
const slots={
  'Mt Albert':{l:67.132,r:75.491,a:.073,b:.043,w:2.337,y:42.268},
  Ellerslie:{l:74.312,r:97.997,a:-.529,b:-1.134,w:2.514,y:26.481},
  Morningside:{l:-64.136,r:-43.276,a:.972,b:1.104,w:2.077,y:31.919},
  'Glen Innes':{l:-74.011,r:-40.807,a:-1.368,b:-.363,w:2.687,y:18.926}
}
export const platformSlot=s=>s.order===0?slots[s.name]:null
export const slotCentre=(slot,u)=>slot.a+(slot.b-slot.a)*(u-slot.l)/(slot.r-slot.l)

function subway(connect,name){
  const site=interchange(connect,name)
  const {s,end,walk}=site,slot=platformSlot(s)
  const {l,r,a,b,y,w}=slot
  const tube=(p,q,d=w,options={})=>walk(p,q,d,
    {shell:true,subway:true,rails:0,glass:false,indoor:true,...options})
  tube([l,a,y],end(r,b),w,{surface:true,cut:0,rails:3,recess:true})
  const hub=(u,v,w,doors,h=y)=>site.floor(u-w*.5,u+w*.5,v-w*.5,v+w*.5,h,doors,
    {indoor:true,subway:true,enclosed:true})
  return {...site,tube,slot,hub}
}
function morningside(connect){
  const {end,walk,tube,slot,hub}=subway(connect,'Morningside')
  const {l,a,y}=slot
  // The subway comes in from the north, then turns along the platform.
  hub(-71.829,1.381,2.329,{r:true,a:true})
  hub(-72.296,-7.21,2.329,{l:true,b:true},32.114)
  tube([l+.028,a,y],[-71.829,1.381,y],2.161,{join:2})
  tube([-71.829,1.381,y],[-72.296,-7.21,32.114],2.161,{join:3})
  tube([-72.278,-7.128,32.114],[-75.32,-9.456,32.717],2.258,{join:1,surface:true,cut:.013})
  walk([-75.218,-9.403,32.717],[-85.648,-14.611,34.22],2.368,{rails:3,exit:1})
  walk(end(75.21,1.526),[82.804,1.831,35.333],2.672,
    {glass:false,exit:1,tactile:true})
}
function glenInnes(connect){
  const site=subway(connect,'Glen Innes')
  const {end,walk,tube,slot,floor,hub}=site
  const {l,a,y}=slot
  hub(-89.514,-2.227,3.063,{r:true,a:true,b:true})
  tube([l+.02,a,y],[-89.514,-2.227,y],2.69,{join:2})
  tube([-89.514,-2.227,y],[-80.721,-52.329,21.722],2.816,
    {join:1,surface:true,cut:.353,exit:1})
  tube([-89.514,-2.227,y],[-97.014,40.419,20.156],2.816,
    {join:1,surface:true,cut:.376,exit:1})

  // 2026 replacement for the two former pedestrian crossings.
  const h=accessLevels['Glen Innes']
  flights(site,end(13.942,-.73),[35.263,-1.061,h],2.734)
  floor(35.181,37.101,-2.983,.567,h,{l:true,a:true,r:true})
  steelDeck(site,[36.726,-2.897,h],[36.446,-13.955,h],2.993)
  floor(35.333,38.452,-17.283,-13.888,h,{b:true,l:true,r:[[-16.327,-13.897]]})
  flights(site,[38.354,-15.057,h],[46.913,-15.117,24.644],2.161,2)
  floor(46.854,49.387,-18.816,-13.872,24.644,{l:true})
  flights(site,[46.942,-17.553,24.644],[38.642,-17.389,20.792],2.152,2)
  floor(35.977,38.728,-18.624,-16.322,20.792,{r:true,a:true})
  walk([37.349,-18.561,20.792],[38.559,-22.438,20.119],2.618,{exit:1,rails:0})
}
function meadowbank(connect){
  const {end,walk,floor}=interchange(connect,'Meadowbank')
  const h=14.274,t=11.479
  walk(end(24.143,-.073),[8.481,.524,t],1.628,{wood:true})
  floor(6.419,8.544,-.469,3.563,t,{r:true},{wood:true})
  walk([8.469,2.483,t],[26.731,2.139,h],1.751,{wood:true})
  floor(26.689,28.942,1.122,3.328,h,{l:true,b:true},{wood:true})
  walk([27.862,3.287,h],[28.019,10.126,h],1.91,{wood:true})
  walk([28.019,10.126,h],[28.224,20.232,13.128],1.91,{wood:true,exit:1})
}
function orakei(connect){
  const {end,walk,steps,floor}=interchange(connect,'Orakei')
  const h=10.973
  walk(end(74.525,-2.913),[110.132,-4.229,h],2.043,{wood:true,tactile:true})
  floor(110.062,112.088,-5.491,-3.149,h,{l:true,a:true,b:true},{wood:true})
  walk([111.055,-3.21,h],[111.243,1.022,h],2.012,{wood:true})
  walk([111.243,1.022,h],[111.692,13.563,9.291],2.012,{wood:true,exit:1})
  walk([111.024,-5.431,h],[110.481,-12.109,h],2.018,{wood:true})
  walk([110.481,-12.109,h],[110.484,-16.561,10.171],2.018,{wood:true})
  floor(109.389,111.998,-18.984,-16.533,10.171,{b:true,r:true},{wood:true})
  steps([111.948,-17.752,10.171],[115.607,-17.879,7.604],1.816,{wood:true})
  floor(115.557,117.382,-21.177,-16.884,7.604,{l:true},{wood:true})
  steps([115.604,-20.181,7.604],[111.375,-19.951,5.133],1.871,{wood:true,exit:1})
}
function homai(connect){
  const {end,walk}=interchange(connect,'Homai')
  walk(end(49.503,-.497),[112.214,-2.872,35.103],2.412,{panel:true,homai:true,tactile:true})
  walk([112.214,-2.872,35.103],[131.315,-3.343,36.282],2.412,{panel:true,homai:true,exit:1})
}
function papatoetoe(connect){
  const {end,walk,floor}=interchange(connect,'Papatoetoe')
  const h=25.078
  walk(end(32.812,.425),[89.387,1.738,h],2.392,{panel:true,tactile:true})
  walk([89.387,1.738,h],[107.937,2.131,h],2.392,{panel:true})
  floor(107.867,110.429,.898,3.516,h,{l:true,a:true,b:true})
  walk([109.084,1.01,h],[108.864,-6.778,h],2.321,{panel:true})
  floor(107.728,111.271,-9.132,-6.733,h,{b:true,r:true})
  walk([111.167,-7.855,h],[159.486,-5.712,21.226],2.321,{panel:true})
  walk([159.486,-5.712,21.226],[170.141,-7.247,20.895],2.321,{panel:true,exit:1})
  walk([109.124,3.039,h],[97.314,15.187,24.924],2.366,{panel:true})
  walk([97.314,15.187,24.924],[83.511,28.491,21.172],2.366,{panel:true,exit:1})
}

export function suburbanAccess(connect){
  morningside(connect)
  glenInnes(connect)
  meadowbank(connect)
  orakei(connect)
  homai(connect)
  papatoetoe(connect)
}
