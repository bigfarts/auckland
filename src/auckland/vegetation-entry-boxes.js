// The soil planes of freestanding and attached boxes are independent
// of the sloping street. Use the same root inset as the instance pack.
import {hash} from './world.js'
import {campbellPoint,nearCampbell} from './architecture-campbell-plan.js'
import {groundHugging} from './vegetation-flora.js'

function pot(b,[x,z],soil,form,h,r,hue){
  if(!b.covers(x,z))return
  const inset=groundHugging.has(form)?.132-Math.min(.077,.041*h):.055
  const key=hash(x,z,6184)
  b.crowns.push({form,x:x-b.ox,z:z-b.oz,y:soil-inset,key,h,rx:r,rz:r*.951,
    dx:0,dz:0,light:7.61+key%5*.375,hue,deck:true,vessel:true})
}

// Timber box beside the south transept. Low plants leave the wall sign
// and the approach under the tower clear.
export function albanBox(b,local){
  if(Math.abs(b.cx+224)>b.size*.5+3||Math.abs(b.cz-3046)>b.size*.5+3)return
  for(const [v,u,form,h,r] of [
    [6.68,-.04,'hebe',.354,.211],[7.126,.042,'sedge',.487,.193],
    [7.52,-.016,'hebe',.514,.265],[7.98,.034,'astelia',.418,.207],
    [8.334,-.05,'sedge',.335,.187]
  ])pot(b,local([30.391+u,v]),52.679,form,h,r)
}

// Recessed planting at the Lorne Street lobby. Palm and understorey
// species inferred from the visible feather-shaped tips.
export function campbellBoxes(b){
  if(!nearCampbell(b.cx,b.cz,b.size*.5))return
  for(const [u,v,y,h,r] of [[51.177,2.509,27.396,1.921,.697],[62.334,5.419,27.786,2.13,.868]]){
    pot(b,campbellPoint(u,v),y,'nikauYoung',h,r,[.937,.982,.837])
    for(let i=0;i<10;i++){
      const t=i*Math.PI*.2,s=Math.sin(t),c=Math.cos(t)
      const X=u+.616*r*c,Z=v+.872*s
      const shrub=i%3===1
      pot(b,campbellPoint(X,Z),y,shrub?'hebe':i%3?'sedge':'astelia',
        .426+.058*Math.sin(i*3.72),shrub?.273:.232,
        shrub?[.867,.911,.739]:[1.04,1.091,.872])
    }
  }
}
