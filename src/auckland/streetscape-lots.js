import {accessPaths,vergeLanes,usableRoad} from './streetscape-access.js'
import {localEdge,freeIntervals,lotLines} from './streetscape-lot-lines.js'

// Trim live entrance paths after the building pass. The packet already
// leaves room around measured access, grade-separated roads, walls,
// walls of buildings and the existing planted hedge survey.
export function hedgerows(b,pad=0){
  const result=[]
  let cuts
  const r=b.size*.5+pad
  for(const p of lotLines(b.region,b.cx,b.cz,r,2)){
    if(b.ground(p.x,p.z)<.18)continue
    const {x,z,tx,tz,depth,height}=p
    const edge=localEdge(b,x,z,tx,tz)
    const gaps=freeIntervals(edge,-p.length*.5,p.length*.5)
    for(const a of b.region.segments(x,z,p.length*.5+6))
      if(a.flags&768&&usableRoad(a))for(const s of vergeLanes(a))gaps.avoid(s,s.half+depth*.5)
    cuts??=accessPaths(b,pad+16)
    for(const a of cuts){
      gaps.avoid(a,a.half+depth*.47+.212)
      // A revised opening can shorten an existing hedge. Do not
      // extend a coarse parcel estimate into newly exposed lawn.
      if(a.priorPad)gaps.avoid(a.priorPad,a.priorPad.half+depth*.47+.212)
    }
    for(const [l,h] of gaps.result()){
      if(h-l<1.515)continue
      const half=Math.min(.286,depth*.327)
      result.push({ax:x+tx*(l+half),az:z+tz*(l+half),bx:x+tx*(h-half),bz:z+tz*(h-half),
        height,depth})
    }
  }
  return result
}
