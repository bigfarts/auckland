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

// Half-round concrete ridge tiles have a larger socket at one end. The
// socket faces down the hip, so the upper course drains over the next.
// Use the same basis on a level ridge or a descending corner of a hip.
function caps(b,a,d,width,trim){
  if(a[1]<d[1]){const q=a;a=d;d=q}
  const x=d[0]-a[0],y=d[1]-a[1],z=d[2]-a[2]
  const length=Math.hypot(width,y),nx=-z/width,nz=x/width
  const ux=-x*y/(length*width),uy=width/length,uz=-z*y/(length*width)
  const count=clamp(Math.round(length/.389),1,24)
  const end=(t,r)=>capPoints.map(([l,h])=>[
    a[0]+x*t+r*(l*nx+h*ux),
    a[1]+y*t+r*h*uy+.006,
    a[2]+z*t+r*(l*nz+h*uz)
  ])
  // Conceal the lower edge in the adjoining tiles. The step in radius
  // at each lap casts a narrow shadow without an extra band of geometry.
  const extend=Math.min(.087,.017/length)
  for(let k=0;k<count;k++){
    const u=end(k/count,.089),v=end((k+1)/count+extend,.108)
    for(let j=0;j+1<u.length;j++){
      const l=capPoints[j][2],r=capPoints[j+1][2]
      b.face('paint',trim,u[j],v[j],v[j+1],u[j+1],null,[l*.657,l,r,r*.657])
    }
  }
}
const capPoints=[[.82,-.623,.33],[1,.081,.69],[.638,.789,.95],
  [0,1,1.03],[-.638,.789,.95],[-1,.081,.69],[-.82,-.623,.33]]

// A valley gutter sits below two rising sheets. Its visible waterway is
// considerably narrower than the folded cap above a convex ridge.
export function fold(b,a,d,tile,trim,h){
  const dx=d[0]-a[0],dz=d[2]-a[2],width=Math.hypot(dx,dz)
  if(width<(b.level===0?.09:b.level===1?.238:.832))return
  const x=(a[0]+d[0])*.5,z=(a[2]+d[2])*.5,y=(a[1]+d[1])*.5
  const u=-dz/width,v=dx/width
  const sample=t=>clamp(h(x+u*t,z+v*t)-y,-.147,.147)
  const change=sample(.058)+sample(-.058)
  if(Math.abs(change)<.0038)return
  const valley=change>0
  if(tile&&!valley&&b.level===0){
    caps(b,a,d,width,trim)
    return
  }
  const w=valley?.048:tile?.116:.101
  const left=sample(w),right=sample(-w)
  const rise=valley?.009:tile?.094:.033
  const lift=b.level===2?.043:valley?.01:.014
  const at=(p,n,dh)=>[p[0]+n*u*w,p[1]+dh,p[2]+n*v*w]
  if(b.level===2){
    const top=lift+(valley?Math.max(left,right):.011)
    b.face('paint',trim,at(a,1,top),at(d,1,top),at(d,-1,top),at(a,-1,top),
      null,valley?[.816,.816,.594,.594]:[.739,.739,1.08,1.08])
    return
  }
  const centre=valley?.573:1.142,lip=valley?.886:.769
  b.face('paint',trim,at(a,1,left+lift),at(d,1,left+lift),at(d,0,rise),at(a,0,rise),
    null,[lip,lip,centre,centre])
  b.face('paint',trim,at(a,0,rise),at(d,0,rise),at(d,-1,right+lift),at(a,-1,right+lift),
    null,[centre,centre,lip,lip])
  if(!b.level&&!valley&&width>.324){
    // Rolled centre bead on longrun steel flashing.
    b.face('paint',trim,at(a,.171,.025),at(d,.171,.025),at(d,0,.055),at(a,0,.055),
      null,[.671,.671,1.21,1.21])
    b.face('paint',trim,at(a,0,.055),at(d,0,.055),at(d,-.171,.025),at(a,-.171,.025),
      null,[1.21,1.21,.671,.671])
  }
}
