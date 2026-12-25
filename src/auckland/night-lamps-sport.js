// Worker canopy packet. One pool per direction regardless of tier
// count. Only the small optical rectangles need separate lens entries.
// Approximate output and use, see scripts/auckland/turf-lights.md.
export function sportBank(b,grade,yaw,heads,focus=0){
  if(!heads.length||b.level===3)return
  let x=0,z=0,y=0
  for(const p of heads){x+=p.x;z+=p.z;y+=p.y}
  const n=heads.length
  x/=n;z/=n;y/=n
  const h=y-grade
  if(!(h>4&&h<31))return
  const power=n===1?.53:n<3?.74:n>8?.88:1
  b.canopyLights??=[]
  b.canopyLights.push([x,z,y,h,yaw+focus,power,focus?14:12])
  // At a broadcast tower the twenty panels are spread over four
  // tiers. Limit their combined glare while preserving the gaps.
  const glow=n>8?.364:n>3?.67:.75
  for(const p of heads)b.canopyLights.push([p.x,p.z,p.y,p.y-grade,yaw,glow,13])
}
