// O’Connell Street in-ground washers. Boffa Miskell's project photos
// show the narrow beams beneath the General Buildings pilasters. The
// OneRoof Administrator House photographs show four brass-coloured
// accents, including the two on the plinth below the Ionic columns.
import {adminFace,generalFace,oc,ocPoint}
  from './architecture-public-oconnell-plan.js'

// Lens centres above the sloping pavement, NZVD. Rechecked against
// the streamed survey and the actual recessed fittings in night-lamps.
export const ocLevels=[
  [8.949,8.826,8.501,8.442],
  [8.520,8.465,8.346,8.335,8.299,8.282,8.334,8.386,8.450,8.524]
]
// Short round wall arms, as seen from Vulcan Lane looking south.
// 2024 BA32_1000_3604 laser returns on the bracket ends and west wall
// are sparse. The first fitting is estimated from the photographs.
// Values are u, lens v, lens y, wall v, height above the paving.
export const ocArms=[
  [oc.insurance,10.43,-4.284,19.917,-5.469,7.920],
  [oc.traders,29.637,-4.335,18.539,-5.697,7.913],
  [oc.hotel,55.247,-4.335,16.863,-5.345,7.931],
  [oc.hotel,77.958,-4.584,16.277,-5.463,8.183]
]
export const bracketLights=ocArms.map(([,u,v,y,,h])=>[
  ...ocPoint(u,v),y,h,-Math.atan2(oc.s,oc.c)
])
// Keep the washers off the round gratings around the seven fixed
// nīkau. The grade falls nearly 4.5 m between the two intersections.
export const ocPits=[
  [oc.insurance,2.117,-1.838,12.529],[oc.insurance,6.841,-1.865,12.247],
  [oc.insurance,10.93,-1.890,11.935],[oc.traders,29.176,-1.808,10.655],
  [oc.hotel,87.49,-2.009,7.988],[oc.hotel,91.198,-2.058,7.973],
  [oc.hotel,95.728,-1.920,8.077]
]

export function ocStreet(b,id){
  const grey=0x9da2a1,cap=0x646866,rim=0xc6c5bd,n=b.level?8:16
  for(const [owner,u,v,y,wall] of ocArms){
    if(owner!==id)continue
    const reach=v-wall
    b.at(u,y,v,0,()=>{
      b.box(0,.119,-reach,.184,.331,.206,cap,'metal')
      b.pipe([0,.117,.011],[0,.117,-reach],.033,grey,'metal',.054,7)
      b.pipe([0,.043,0],[0,.131,0],.239,grey,'metal',.184,n)
      b.pipe([0,.017,0],[0,.048,0],.238,rim,'metal',.239,n)
      b.pipe([0,.002,0],[0,.018,0],.209,cap,'metal',.216,n)
      b.pipe([0,-.001,0],[0,.001,0],.181,0xfff5d9,'archLantern',.182,n)
      if(!b.level){
        for(const s of [-1,1])for(const t of [-1,1])
          b.pipe([s*.061,.117+t*.128,.079-reach],[s*.061,.117+t*.128,.117-reach],
            .018,rim,'metal',.014,6)
        for(let i=-2;i<=2;i++){
          const x=.064*i
          b.box(x,-.004,0,.016,.009,2*Math.sqrt(.0319-x*x),cap,'metal')
        }
      }
    })
  }
  if(b.level>1)return
  for(const [owner,x,z,y] of ocPits){
    if(owner!==id)continue
    b.pipe([x,y-.063,z],[x,y-.003,z],.143,grey,'metal',.139,n)
    b.pipe([x,y-.002,z],[x,y+.002,z],.102,0x8d7852,'archBeacon',.102,n)
  }
}
const base=7.735
export function ocWash(site){
  for(const [i,wall] of [adminFace,generalFace].entries()){
    const yaw=-Math.atan2(oc.s,oc.c)-Math.atan2(wall.tz,wall.tx)
    site(...ocPoint(...wall.at(0,1.95)),base,yaw,21+i,wall.span+.21,11.434,5.212)
  }
  const heading=Math.atan2(.646,-.731)-Math.atan2(oc.s,oc.c)
  for(const [,u,v,y] of ocPits)site(...ocPoint(u,v),y-.172,heading,23,4.714,6.224,5.454)
}
