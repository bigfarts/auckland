import {frame} from './architecture-frame.js'
import {isHockeyShed,shedAxis} from './architecture-hockey-shed-plan.js'

const roof=0xe1e3df,strip=0xb3b9ba,rake=0xced2ce,side=0xd5d8d4
const span=5.568,half=3.949,peak=36.63
const eave=peak-.2643*half,base=32.751

export function hockeyShed(b,r){
  if(!isHockeyShed(r))return false
  const f=frame(b,shedAxis,0)
  const post=span-.134,wall=half-.144,head=eave+.042
  f.box(0,31.662,0,2*post,base-31.662,2*wall,0x949895,0xb3b5b0)
  // Both pitches have a narrow translucent strip on the north end.
  // Break the roof faces at the joints, leaving no coplanar decal.
  for(const sign of [-1,1]){
    const v=wall*sign,z=half*sign
    const l=-post*sign,d=-l
    f.face(side,[l,base,v],[d,base,v],[d,head,v],[l,head,v],27)
    const a=post*sign
    f.face(side,[a,base,v],[a,base,-v],[a,head,-v],[a,head,v],27)
    f.face(side,[a,head,v],[a,head,-v],[a,peak,0])
    for(const [x,X,tone] of [[-span,-4.44,roof],[-4.44,-3.797,strip],[-3.797,span,roof]]){
      const [u,t]=sign>0?[x,X]:[X,x]
      f.face(tone,[u,eave,z],[t,eave,z],[t,peak,0],[u,peak,0],tone===strip?18:27)
    }
    if(!f.coarse){
      f.line([-span,eave-.015,z],[span,eave-.015,z],.111,rake,.087)
      for(const x of [-span,span])f.line([x,eave-.026,z],[x,peak-.026,0],.106,rake,.084)
      for(const x of [-post,post])f.box(x,base,v,.092,eave-base,.094,rake)
    }
  }
  if(!f.coarse)f.line([-span,peak,0],[span,peak,0],.061,0xcfd2ce,.166)
  return true
}
