// The two OSM bridge buildings over Federal Street both carry
// building:min_level=4. Preserve their independent measured roof levels
// and keep the shared street unobstructed below the hanging decks.
export const federalFrame=[1106,-801,Math.atan2(.34156,.93985)]
export const hotelBridges=[
  {id:-867897493,left:-5.637,right:6.911,v:-.161,depth:4.137,soffit:38.203,top:42.233},
  {id:-321549478,left:-5.382,right:7.613,v:-22.575,depth:5.89,soffit:42.878,top:47.112}
]
export const federalVolumes=hotelBridges.map(({id,left,right,v,depth,soffit,top})=>
  [id,federalFrame,[[left,v-depth*.5,right,v+depth*.5,soffit,top]]])
export function hotelAirbridge(id){
  if(id===-867897493)return hotelBridges[0]
  if(id===-321549478)return hotelBridges[1]
}
