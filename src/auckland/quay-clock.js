// Common axes for the Ferry Building and its tower. NZTM tile 1_-2.
// The upper 52 surface returns above 32 m put the belfry 2.39 m
// towards Quay Street from the roof centre, with a 7.3 m main shaft.
export const ferryHouse={x:1539.6,z:-1485.65,angle:Math.atan2(21.6,61.5),width:65.187,depth:15.371,y:3.2}
export const ferryTower={x:1538.94,z:-1483.35,angle:ferryHouse.angle,y:ferryHouse.y,
  dial:26.68,dialR:1.19,ledge:27.861,shaft:3.624}
export function toHarbour(site,u,v){
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  return [site.x+c*u-s*v,site.z+s*u+c*v]
}
export function facadeOf(site,i){
  return {x:site.x,z:site.z,angle:site.angle+i*Math.PI*.5}
}

// Narrow uplights under the bell chamber. The clock faces themselves
// are backlit. Fittings are separate from the luminous dial surfaces.
export const clockLights=[]
for(let i=0;i<4;i++)for(const u of [-2.542,2.542]){
  const side=facadeOf(ferryTower,i)
  const [x,z]=toHarbour(side,u,4.085)
  clockLights.push([x,z,ferryTower.y+ferryTower.ledge+.135,-side.angle])
}
