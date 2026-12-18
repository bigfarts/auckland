import {shade} from '../mesh.js'
import {clamp} from './world.js'

// A cap made out of the same iron as the slope should have the same
// reflectance even on its horizontal folded lip. The paint batch has no
// aerial or metal shader so compensate for its brighter Lambert response.
export function flashing(colour,tiles,scale=1){
  const c=shade(colour,1)
  const level=.224*c.r+.678*c.g+.098*c.b
  const tone=(tiles?.654:.763)-.352*clamp((level-.06)/.515,0,1)
  return c.multiplyScalar(tone*scale)
}

// The valley gutter is recessed between the two pitches. Ridge and hip
// flashings stand above both edges. Sample on the bisector so both regular
// roofs and intersecting measured wings use exactly the same construction.
export function fold(b,a,d,tile,trim,h){
  const dx=d[0]-a[0],dz=d[2]-a[2],width=Math.hypot(dx,dz)
  if(width<(b.level===0?.09:b.level===1?.238:.832))return
  const w=(tile?.136:.124)/width,nx=-dz*w,nz=dx*w
  const x=(a[0]+d[0])*.5,z=(a[2]+d[2])*.5,y=(a[1]+d[1])*.5
  const left=clamp(h(x+nx,z+nz)-y,-.147,.147)
  const right=clamp(h(x-nx,z-nz)-y,-.147,.147)
  const valley=left+right>.004
  if(tile&&!valley&&b.level===0){
    b.pipe(a,d,.095,trim,'paint',.095,8,false)
    return
  }
  const rise=valley?.014:tile?.094:.048
  const lift=b.level===2?.054:.021
  const at=(p,n,dh)=>[p[0]+n*nx,p[1]+dh,p[2]+n*nz]
  if(b.level===2){
    const y=lift+(valley?Math.max(left,right):.018)
    b.face('paint',trim,at(a,1,y),at(d,1,y),at(d,-1,y),at(a,-1,y),
      null,valley?[.653,.653,.456,.456]:[.619,.619,1.23,1.23])
    return
  }
  const centre=valley?.432:1.165,lip=valley?.797:.672
  b.face('paint',trim,at(a,1,left+lift),at(d,1,left+lift),at(d,0,rise),at(a,0,rise),
    null,[lip,lip,centre,centre])
  b.face('paint',trim,at(a,0,rise),at(d,0,rise),at(d,-1,right+lift),at(a,-1,right+lift),
    null,[centre,centre,lip,lip])
}

