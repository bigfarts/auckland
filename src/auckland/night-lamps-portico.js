import {baths,bathLights} from './architecture-public-baths-plan.js'
import {bathPoint} from './terrain-taurarua.js'

// Use the same lens centre and floor height as the measured geometry.
// Ceiling fixtures already have an emitting face. Only add the pool
// underneath, keeping its direct light below the floor overhead.
export function porticoLight(b,x,y,z,base,yaw,power){
  ;(b.canopyLights??=[]).push([x,z,y,y-base,yaw,power,0])
}

export function bathLighting(b){
  if(b.level>1)return
  // Two open-sided corridors. Use a low warm standby output beyond
  // visiting hours. The pool itself has no assumed underwater lights.
  for(const [u,v,h,floor] of bathLights){
    const [x,y,z]=bathPoint(u,v,h-.018)
    porticoLight(b,x,y,z,floor,baths.yaw-.008,floor>3?.691:.557)
  }
}
