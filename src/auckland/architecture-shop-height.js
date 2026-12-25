// Shared by the shopfront mesh and the light volume worker.
import {clamp} from './world.js'

export function floorCount(p,wall,n){
  const pitch=p.storey||(p.kind===6?5.8:p.residential?3.181:3.563)
  return !p.storey&&n>0&&wall/n>2.52&&wall/n<4.7?n:Math.max(1,Math.round(wall/pitch))
}

export function canopyLevels(measured,wall,peak){
  const top=Math.max(wall,Math.min(measured.top,peak+1.217))
  const h=clamp(measured.canopy,1.9,top-.163)
  const thickness=clamp(h*.125,.34,.614)
  return {top,h,thickness,head:h-thickness}
}
