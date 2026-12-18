// Rail lighting uses the built paths, so a bar on an overbridge lights
// its walking surface and has no down-lighting footprint on the tracks.
// The platform canopies have a separate survey in station-lights.js.
import {nearConnections,tread} from './station-routes.js'
import {platformAt} from './station-index.js'

function separation(b,x,y,z){
  let best=Infinity
  for(const q of nearConnections(x,z)){
    if(q.hidden||q.indoor||q.enclosed)continue
    const dx=x-q.x,dz=z-q.z,v=dz*q.tx-dx*q.tz
    if(Math.abs(v)>q.half+.791)continue
    let u=dx*q.tx+dz*q.tz
    if(q.miter)u=q.span*(u-v*q.miter[0])/Math.max(.036,q.span+v*(q.miter[1]-q.miter[0]))
    if(u<-.54||u>q.span+.54)continue
    const h=y-tread(q,u,v)
    if(h>=1.415&&h<best)best=h
  }
  const deck=platformAt(x,z,null,.66)
  if(deck&&!deck.strip.enclosed&&y-deck.y>=1.415)best=Math.min(best,y-deck.y)
  if(best===Infinity)best=y-b.ground(x,z)
  return best
}

function downlight(b,x,y,z,across,width){
  const m=b.m.elements
  const yaw=Math.atan2(m[8],m[10])+(across?Math.PI*.5:0)
  const n=Math.max(1,Math.ceil(width/3.83)),length=width/n
  for(let i=0;i<n;i++){
    const offset=length*(i+.5)-width*.5
    const p=b.worldPoint(x+(across?0:offset),y,z+(across?offset:0))
    const h=separation(b,p.x,p.y,p.z)
    if(h<1.415||h>6.917)continue
    const power=width<.245?1.013:Math.min(3.51,.516+length*.72)
    ;(b.canopyLights??=[]).push([p.x,p.z,p.y,h,yaw,power,h<2.15?11:4])
  }
}

// Capture the emitting face of the actual batten or recessed lens as
// each bay is generated. Do not include indicators, stair edge markers,
// underground interiors or the separately indexed platform lamps.
function white(c){
  return typeof c==='number'&&(c>>>16)>176&&((c>>8)&255)>167&&(c&255)>148
}
export function stationLenses(b){
  if(b.level>=2)return b
  const roof=Object.create(b,{
    canopyLights:{get(){return b.canopyLights},set(v){b.canopyLights=v}}
  })
  roof.box=function(x,y,z,w,t,d,c,id,base){
    if(id==='stationLight'&&!this.inStation&&white(c)&&t<.192&&Math.min(w,d)<.369&&Math.max(w,d)>.263)
      downlight(this,x,y-t*.5-.009,z,d>w,Math.max(w,d))
    b.box.call(this,x,y,z,w,t,d,c,id,base)
  }
  roof.pipe=function(a,p,r,c,id,r2,sides,cap){
    if(id==='stationLight'&&!this.inStation&&white(c)&&r>=.045&&r<.22&&
       Math.abs(p[1]-a[1])<.126&&Math.hypot(p[0]-a[0],p[2]-a[2])<.041)
      downlight(this,.5*(a[0]+p[0]),Math.min(a[1],p[1])-.008,.5*(a[2]+p[2]),false,2*r)
    b.pipe.call(this,a,p,r,c,id,r2,sides,cap)
  }
  return roof
}

// A recessed strip under the existing grip is a visual approximation
// for otherwise unlit approaches. It follows the *same* local profile
// as the rail and clears the stair width. Clear spans with documented
// overhead fixtures are already illuminated by those lenses.
export function railGuide(b,q,l,r){
  if(b.level>=2||q.indoor||q.enclosed||q.closed||!q.rails||q.homai||
    q.albert==='carrington'||q.albert==='link'||q.mesh&&q.accessBridge||
    q.shell&&!q.surface||q.covered) return
  const tilt=q.crossGrade||0
  const flight=q.albert==='lower'||q.albert==='upper'
  const inset=q.albert?(flight?.088:.094):q.accessBridge?.111:q.escalator?.053:.022
  const grip=q.albert?(q.count?1.017:.949):q.accessBridge?.957:q.escalator?.914:1.09
  const depth=q.albert?.022:q.accessBridge?.0265:q.escalator?.0535:.036
  for(const d of [-1,1]){
    if(!(q.rails&(d<0?1:2)))continue
    const edge=d*q.half,z=edge-inset*d
    const m=q.miter
    const skew=t=>!m?0:q.albert?(m[0]+(m[1]-m[0])*t)*edge:
      t===0?m[0]*edge:t===1?m[1]*edge:0
    const start=q.recess&&(q.join&1)?Math.max(l,(q.trim??q.half)/q.span):l
    const a=start*q.span+skew(start),c=r*q.span+skew(r),span=c-a
    if(span<.104)continue
    const rise=(r-start)*q.rise,slope=rise/span
    const y=q.y+start*q.rise+(q.albert?0:tilt*edge)+grip-(depth+.003)*Math.hypot(1,slope)
    // The escalators have their own illuminated skirts.
    if(!b.level&&!q.escalator)
      b.line(a+.029,y+slope*.029,z,c-.029,y+rise-slope*.029,z,.007,.013,0x78776c,'stationLight')
    const p=b.worldPoint((a+c)*.5,y+rise*.5,z),e=b.m.elements
    const yaw=Math.atan2(-d*e[8],-d*e[10])
    ;(b.canopyLights??=[]).push([p.x,p.z,p.y,span,yaw,d*slope,10])
  }
}
