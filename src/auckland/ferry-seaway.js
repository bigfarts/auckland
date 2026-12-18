// Representative SeaLink drive-on catamaran for Hamer Street and
// Half Moon Bay. Actual vessel assignments aren't in the AT feed.
// Seaway II dimensions, port-side saloon and offset wheelhouse:
// https://www.sealink.co.nz/our-fleet
// https://www.shipspotting.com/photos/2856801
// https://www.mornpen.vic.gov.au/files/assets/public/v/1/new-website-documents/about-us/news-amp-media/news/images/discussion-paper-cowes-to-stony-point-car-ferry-nov-30-2017.pdf#page=31
import {vehicleSites} from './ferry-vehicle-sites.js'

export const seaway={
  id:'seaway',vehicle:true,l:37.85,w:7.25,y:1.657,gate:35.564,side:1,
  lane:4.18,ramp:9.498,rampHalf:5.055,projection:9.2,open:.769,heel:9.46,
  big:true,h:2.889,aft:5.344,fore:23.18,aisle:1.173,lamp:2.712
}
export const saloon=2.958,observation=5.632
export const saloonX=-2.691,portWall=-7.074,saloonWall=1.692
export const stairs=[
  {x:5.773,a:11.57,b:6.395,base:0,top:saloon,steps:17,w:.731},
  {x:-5.861,a:1.856,b:6.638,base:saloon,top:observation,steps:16,w:.721}
]
export const overlook={u:.156,d:5.414,deck:2}
export const roomLights=[6.692,9.787,12.882,15.977,19.072,22.167]
export const roofLights=[7.889,12.036,16.183,20.33]
export function seawayLighting(f){
  const lights=[]
  function row(u,d,level,h,w,kind='saloon',normal=Math.PI*.5){
    lights.push({u,d,y:f.y+level+h,h,normal,kind,w})
  }
  for(const d of roomLights){
    row(saloonX,d,0,saloon-.199,4.327)
    row(saloonX,d,saloon,observation-saloon-.153,4.327)
  }
  for(const d of roofLights)row(saloonX,d,observation,2.328,4.327)
  for(const side of [-1,1])row(side*5.329,36.338,0,1.783,1.17,'boarding',Math.PI)
  return lights
}
export const seawayNavigation=[
  [-5.944,25.194,6.008,'red'],[.464,25.194,6.008,'green'],
  [-.858,24.183,10.946,'mast'],[-2.311,.694,6.618,'stern']
]

// The bow faces the slip at all three ends. Back clear of the piles
// before swinging around. The coordinates here describe hull centres.
const courses={
  9793:{pivot:131.42,path:[[24854,-4809.2],[24885,-4807],[24917,-4790],[24933,-4755],
    [24929,-4717],[24893,-4653],[24861,-4597],[24834,-4523]]},
  9699:{pivot:153.8,path:[[13042.5,2761],[13051.6,2725],[13076.7,2678],[13134,2602],[13173,2548]]},
  9719:{pivot:144.6,path:[[523.96,-2100],[529,-2133],[548,-2168],[583,-2202],[630,-2256],[674,-2297]]}
}
export function vehicleGate(stop,slot){
  const site=vehicleSites[stop.code]
  return site&&{...site,...courses[stop.code],stop,slot}
}
export function nose(g,f){
  const along=g.gap+f.l*.5,c=Math.cos(g.r),s=Math.sin(g.r)
  return [g.x-f.lane*c-along*s,g.z-f.lane*s+along*c]
}
