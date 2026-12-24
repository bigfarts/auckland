// KartaView 3673537/29–30 by contributor 17953, and 3315569/51–67,
// /98–100 by contributor 40982, and Grab. Adapted observations, CC
// BY-SA 4.0. Geometry, use of current names and dates in shop-plates.md.
// Window groups are [centre, width, sill, head, lights, meeting ratio?]. The front
// runs from the start of the street edge. Side stations run into the lot.
const observations=new Map([
  [3977988,{
    body:0xdac5a5,trim:0xc3ad94,frame:0x3c3734,cap:.27,
    front:[[2.19,2.54,3.91,5.19,3],[6.83,2.67,3.91,5.19,3]],
    side:[[2.4,1.89,3.87,5.29,3],[5.79,1.1,3.87,5.29,2]],
    sign:{x:-602,z:512,tag:3741382505,ink:0xf3f2da,face:0x285c84,frame:0x392e25,
      strip:0xa92e27,start:.402,end:.964,high:.48}
  }],
  [3967222,{
    body:0x76736c,trim:0x675f54,frame:0xdedbd1,cap:.55,masonry:'archBlock',coping:0x742f29,
    front:[[2.39,2.63,4.27,5.94,3],[7.48,2.92,4.27,5.94,3],
      [12.75,2.81,4.27,5.94,3],[18.19,2.93,4.27,5.94,3]],
    side:[[4.31,2.23,4.22,5.96,3],[9.64,2.27,4.22,5.96,3]],
    service:[7.75,1.38,2.56],turn:[5.67,3.53],
    sign:{x:-312,z:3530,tag:641889529,ink:0xfff7e8,face:0xb32922,frame:0x9c231d,
      plinth:0xad221b,start:.129,end:.871,high:.528}
  }],
  [4032728,{
    body:0xc1bfb8,trim:0xaaa9a5,frame:0x272721,cap:.38,masonry:'archBrick',
    front:[[1.33,1.06,3.69,6.16,1,.49],[3.55,1.06,3.69,6.16,1,.49]],
    sign:{x:-371,z:3731,tag:668915866,ink:0xf6f4ed,face:0x18285a,frame:0x2f2b24,
      start:.115,end:.708,high:.554,lines:2}
  }]
])
export function shopElevation(id){
  return observations.get(id)
}

// A physical cornice can outlive an operator. Old trading colours and
// lettering require the current, independently registered tenant point.
export function currentFascia(observation,label){
  if(!label||label.k!==2||label.detail!=='convenience')return
  const q=observation.sign
  if(label.x!==q.x||label.z!==q.z)return
  let h=2166136261
  for(let i=0;i<label.name.length;i++)h=Math.imul(h^label.name.charCodeAt(i),16777619)
  if((h>>>0)===q.tag)return q
}
