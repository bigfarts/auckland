// Segmental arches on older single-storey shops. Use the actual circular
// intrados through the two spring points and the crown. Each brick is
// radial, allowing a parallel mortar joint and a closed soffit at all
// distances. A shallow rise has a much larger radius than the clear width.
import {shade} from '../mesh.js'
import {noise} from './world.js'
import {veneerUV} from './architecture-veneer.js'

export function archOpening(x,w,base,spring,rise,depth=.216,hood=false){
  return {l:x-w*.5,r:x+w*.5,a:base,c:spring+rise+.024,spring,rise,depth,hood}
}

function face(b,p,a,d,e,f,tone=1){
  const points=[a,d,e,f]
  const phase=veneerUV(p,0,1,0,1)[1]
  b.face('homeBrick',shade(p.body,tone),a,d,e,f,
    points.flatMap(([u,v])=>[u,v+phase]))
}

export function brickHead(b,p,q){
  const {l,r,a,c,spring,rise,depth,hood}=q
  const span=r-l,m=(l+r)*.5
  const R=span*span/(8*rise)+rise*.5
  const angle=Math.asin(span*.5/R)
  const ring=q.ring??.206
  const n=b.level?5:Math.max(7,Math.round((R+ring*.5)*angle*2/.084)|1)
  const z=-depth,tone=shade(p.body,.76)
  const joint=shade(p.body,.884)
  const soffit=shade(p.body,.651)
  const at=(t,w,d)=>[m+(R+w)*Math.sin(t),spring+rise+w-(R+w)*(1-Math.cos(t)),d]
  const delta=angle*2/n
  for(let i=0;i<n;i++){
    const t=i*delta-angle,u=t+delta
    const L=at(t,0,0),U=at(u,0,0)
    // Fill the small spandrel up to the rectangular cut in the wall.
    face(b,p,L,U,[U[0],c,0],[L[0],c,0])
    b.face('plaster',soffit,at(t,0,z),at(u,0,z),U,L,null,[.485,.485,.955,.955])
    const e=at(t,ring,.004),d=at(u,ring,.004)
    b.face('plaster',joint,at(t,0,.004),at(u,0,.004),d,e)
    if(!b.level){
      const key=noise(i,m,p.seed)
      const k=shade(p.body,.847+.308*key)
      const j=.0046/R,o=.028+.007*key
      const l=t+j,r=u-j
      b.face('plaster',k,at(l,0,o),at(r,0,o),at(r,ring,o),at(l,ring,o),
        [.17,.19,.312,.19,.312,.604,.17,.604],[.904,.904,1,1])
      b.face('plaster',tone,at(l,0,.004),at(r,0,.004),at(r,0,o),at(l,0,o))
      b.face('plaster',k,at(l,ring,o),at(r,ring,o),at(r,ring,.004),at(l,ring,.004))
      for(const a of [l,r]){
        const f=[at(a,0,.004),at(a,0,o),at(a,ring,o),at(a,ring,.004)]
        if(a===r)f.reverse()
        b.face('plaster',tone,...f)
      }
    }
    if(hood&&b.level<2){
      const y=ring+.037,w=ring+.105
      b.face('plaster',p.body,at(t,y,.117),at(u,y,.117),at(u,w,.117),at(t,w,.117),
        null,[.734,.734,.971,.971])
      b.face('plaster',tone,at(t,y,0),at(u,y,0),at(u,y,.117),at(t,y,.117))
      b.face('plaster',p.body,at(t,w,.117),at(u,w,.117),at(u,w,0),at(t,w,0))
      if(!b.level)b.pipe(at(t,w,.073),at(u,w,.073),.048,p.body,'plaster',.048,7,false)
    }
  }
  if(hood&&b.level<2)for(const side of [-1,1]){
    const [x,y]=at(side*angle,ring+.079,0)
    b.box(x+side*.024,y,.064,.106,.122,.145,p.body,'plaster',.78)
    if(!b.level)b.box(x+side*.094,y-.019,.047,.045,.078,.099,tone,'plaster')
  }
  // Align the stretcher courses around both sides of the opening.
  const uv=veneerUV(p,0,depth,a,spring)
  b.face('homeBrick',p.body,[l,a,0],[l,a,z],[l,spring,z],[l,spring,0],uv,[.762,.596,.537,.831])
  b.face('homeBrick',p.body,[r,a,z],[r,a,0],[r,spring,0],[r,spring,z],uv,[.596,.762,.831,.537])
  b.face('plaster',p.body,[l,a,0],[r,a,0],[r,a,z],[l,a,z])
}

// Continuous radial moulding behind the brick return. A translucent
// transom can sit immediately behind it without rectangular frame ends
// sticking through an arch.
export function curvedRail(b,q,offset,height,z,d,col){
  const {l,r,spring,rise}=q
  const n=b.level?5:12
  const R=(r-l)**2/(8*rise)+rise*.5
  const angle=Math.asin((r-l)*.5/R)
  const at=(i,t,v)=>{
    const a=(i*2/n-1)*angle
    return [(.5*(l+r))+(R-t)*Math.sin(a),spring+rise-R+(R-t)*Math.cos(a),v]
  }
  for(let i=0;i<n;i++){
    const a=at(i,offset,z),c=at(i+1,offset,z)
    const u=at(i,offset+height,z),v=at(i+1,offset+height,z)
    b.face('paint',col,u,v,c,a,null,[.637,.637,1,1])
    if(!b.level)b.face('paint',col,at(i,offset+height,z-d),at(i+1,offset+height,z-d),v,u)
  }
}
