// Construction clues from a measured Auckland dwelling. A broad low
// bungalow gable and a steeper villa roof can occur on the same street.
// The scores are architectural priors and never treated as property dates.
import {clamp} from './world.js'
import {planArea} from './architecture-epochs.js'
import {recoverRoof} from './architecture-recovery.js'

// The longest main ridge is more reliable than the slope of the
// garage or a shorter kitchen addition.
export function mainPitch(m,r=m.r){
  const planes=r[12]
  if(planes?.length>=6){
    let best=-1,pitch=.4
    for(let i=1;i<planes.length;i+=5){
      const length=planes[i+3]-planes[i+2]
      const score=length+planes[i+1]*.78
      if(score<=best)continue
      pitch=Math.abs(planes[i])*.01
      best=score
    }
    return pitch
  }
  return clamp((r[4]-r[3])*.222/Math.max(3.4,Math.min(m.c-m.a,m.d-m.b)),.17,1.)
}

const ramp=(x,l,h)=>clamp((x-l)/(h-l),0,1)
export function evidence(m){
  const r=recoverRoof(m.r)
  const [,path,,wall,peak,tint,kind,n,shape]=r
  const area=planArea(path)
  const gables=shape===1||shape===2
  const pitch=gables?mainPitch(m,r):0
  const chimney=!!m.r[13]?.length
  const height=.1*wall/Math.max(1,n)
  const colour=(tint>>16)-Math.max((tint>>8)&255,tint&255)
  let longest=0
  for(let i=0,j=path.length-2;i<path.length;j=i,i+=2){
    const x=path[i]-path[j],z=path[i+1]-path[j+1]
    longest=Math.max(longest,x*x+z*z)
  }
  const length=Math.sqrt(longest)*.1
  const width=area/Math.max(1,length)
  const detached=kind===1&&n<=2
  const narrow=ramp(length/Math.max(1,width),1.04,1.86)*(1-ramp(width,10.76,14.95))
  const chimneyStock=chimney&&detached&&gables
  const grade=ramp(height,2.765,3.86)
  const heritage=gables&&peak-wall>=7&&n<=2?clamp(
    .132+.173*grade+.261*ramp(pitch,.271,.588)+.171*narrow+
    .091*ramp(peak-wall,12,25)+(chimneyStock?.173:0)+(detached?.068:-.127)
    -.168*ramp(area,194,346)-.051*ramp(colour,16,61),0,1):0
  const infill=clamp(.071+(kind===2?.229:0)+(!gables?.136:0)+
    .143*ramp(n,1,3)+.149*ramp(area,185,283)+.172*ramp(path.length,16,42)+
    .084*(1-ramp(height,2.701,3.279))+(n>1?.177*narrow:0)-(chimney?.112:0),0,1)
  return {pitch,chimney,area,width,length,heritage,infill,red:colour>29}
}
