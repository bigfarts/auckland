import {shade} from '../mesh.js'
import {clamp,nearSegment} from './world.js'

// A cap made out of the same iron as the slope should have the same
// reflectance even on its horizontal folded lip. The paint batch has no
// aerial or metal shader so compensate for its brighter Lambert response.
export function flashing(colour,tiles,scale=1){
  const c=shade(colour,1)
  const level=.224*c.r+.678*c.g+.098*c.b
  const tone=(tiles?.654:.763)-.352*clamp((level-.06)/.515,0,1)
  return c.multiplyScalar(tone*scale)
}

// A small drip edge projects beyond the fascia. Cut its end square
// to the barge, even where the ridge meets it slightly off axis.
function stop(d,{nx,nz},s,h,proud=.009){
  return [d[0]+nx*proud-nz*s,d[1]+h,d[2]+nz*proud+nx*s]
}

// Half-round concrete ridge tiles have a larger socket at one end. The
// socket faces down the hip, so the upper course drains over the next.
// Use the same basis on a level ridge or a descending corner of a hip.
function caps(b,a,d,width,trim,terminal){
  if(!terminal&&a[1]<d[1]){const q=a;a=d;d=q}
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
    const last=terminal&&k+1===count
    // On a short extension beyond the wall, the last segment runs
    // straight into the exposed stop. Weld its joints to the preceding
    // ring so the face of the return stays in the measured fascia plane.
    const neck=k&&!terminal
    const u=end(k/count,k&&terminal?.108:.089),rim=last&&terminal.rim
    let v=rim?capPoints.map(([l,h])=>stop(d,rim,l*.108,.006+h*.108,-.002)):
      end((k+1)/count+(terminal?0:extend),.108)
    // The neck sits under the previous socket. Merge the two short
    // facets on either side of that buried end. Keep all six facets at
    // the bell, including the portions that turn down into the tiles.
    if(neck){
      const m=capPoints[1][2]
      for(const i of [0,4]){
        const l=capPoints[i][2],r=capPoints[i+2][2]
        b.face('paint',trim,u[i],v[i],v[i+1],u[i+2],null,[l*.657,l,m,r*.657])
        b.face('paint',trim,u[i+2],v[i+1],v[i+2],null,null,[r*.657,m,r])
      }
    }
    for(let j=neck?2:0;j<(neck?4:6);j++){
      const l=capPoints[j][2],r=capPoints[j+1][2]
      b.face('paint',trim,u[j],v[j],v[j+1],u[j+1],null,[l*.657,l,r,r*.657])
    }
    // The two side returns drop below the bedding. Cover just the
    // exposed arch between the shoulders, including the first open
    // end of short hips seen nearly along their length. An overlap
    // alone leaves sky visible between the unequal radii.
    if(!k&&!terminal){
      b.face('paint',trim,u[3],u[4],u[5],u[1],null,[.59,.52,.32,.32])
      b.face('paint',trim,u[3],u[1],u[2],null,null,[.59,.32,.52])
    }
    if(!terminal){
      b.face('paint',trim,v[3],v[2],v[1],v[5],null,[.72,.68,.39,.39])
      b.face('paint',trim,v[3],v[5],v[4],null,null,[.72,.39,.68])
    }
    if(rim){
      // Return the moulded edge to a smaller closed end face.
      const lip=capPoints.map(([l,h])=>stop(d,rim,l*.099,.006+h*.099))
      for(let j=0;j+1<v.length;j++)
        b.face('paint',trim,v[j],lip[j],lip[j+1],v[j+1],null,[.82,.74,.74,.82])
      v=lip
    }
    // A cut end at a gutter or verge exposes the inside of the last socket.
    if(last)for(let j=1;j+1<v.length;j++)
      b.face('paint',trim,v[0],v[j+1],v[j],null,null,[.39,.72,.72])
  }
}
const capPoints=[[.82,-.623,.33],[1,-.093,.64],[.729,.684,.926],
  [0,1,1.03],[-.729,.684,.926],[-1,-.093,.64],[-.82,-.623,.33]]

// A valley gutter sits below two rising sheets. Its visible waterway is
// considerably narrower than the folded cap above a convex ridge.
export function fold(b,a,d,tile,trim,h,join=null){
  const dx=d[0]-a[0],dz=d[2]-a[2],width=Math.hypot(dx,dz)
  if(width<(b.level===0?.09:b.level===1?.238:.832))return
  const x=(a[0]+d[0])*.5,z=(a[2]+d[2])*.5,y=(a[1]+d[1])*.5
  const u=-dz/width,v=dx/width
  const sample=join?t=>Math.abs(t)*(t>0?join.left:join.right):
    t=>clamp(h(x+u*t,z+v*t)-y,-.147,.147)
  const change=sample(.058)+sample(-.058)
  if(Math.abs(change)<.0038)return
  const valley=change>0
  const w=valley?.048:tile?.116:.101
  const left=sample(w),right=sample(-w)
  if(!join&&!valley&&h.eaveCover){
    // A continuation over the eave must meet a real, already-drawn
    // ridge. A descending hip has one low end, a gable can have two.
    const record=(ends,p,s)=>ends.push({p,tx:v*s,tz:-u*s,tile,trim,
      a:s>0?left:right,d:s>0?right:left,rolled:width>.324})
    if(Math.abs(a[1]-d[1])>.048*width){
      const s=a[1]>d[1]?1:-1
      record(h.eaveCover.hips??=[],s>0?d:a,s)
    }else if(h.eaveCover.wings||h.style===2){
      const crests=h.eaveCover.crests??=[]
      record(crests,a,-1)
      record(crests,d,1)
    }
  }
  if(tile&&!valley&&b.level===0){
    caps(b,a,d,width,trim,join)
    return
  }
  const rise=valley?.009:tile?.094:.033
  // Seat the two long edges just into their supporting pitches.
  // A raised lip leaves a band of sky under a silhouetted metal fold.
  const lift=b.level===2?.043:valley?.01:-.004
  const at=(p,n,dh)=>{
    // Match both original lip vertices even when the mitre changes
    // direction slightly on its way out from the wall.
    if(join&&p===a){
      if(Math.abs(n)===1)dh=(n>0?join.a:join.d)+lift
      return [p[0]-n*join.tz*w,p[1]+dh,p[2]+n*join.tx*w]
    }
    if(join?.rim)return stop(d,join.rim,n*w,dh)
    return [p[0]+n*u*w,p[1]+dh,p[2]+n*v*w]
  }
  if(b.level===2){
    const top=lift+(valley?Math.max(left,right):.011)
    b.face('paint',trim,at(a,1,top),at(d,1,top),at(d,-1,top),at(a,-1,top),
      null,valley?[.816,.816,.594,.594]:[.739,.739,1.08,1.08])
    return
  }
  const centre=valley?.573:1.142,lip=valley?.886:.769
  const rolled=!b.level&&!valley&&(join?join.rolled:width>.324)
  // A single continuous profile. Meet the bead at both shoulders
  // instead of intersecting a second, sometimes floating strip.
  const n=rolled?.171:0,k=rolled?.025:rise
  const al=at(a,n,k),dl=at(d,n,k),ar=at(a,-n,k),dr=at(d,-n,k)
  const l=at(d,1,left+lift),r=at(d,-1,right+lift)
  b.face('paint',trim,at(a,1,left+lift),l,dl,al,null,[lip,lip,centre,centre])
  b.face('paint',trim,ar,dr,r,at(a,-1,right+lift),null,[centre,centre,lip,lip])
  if(rolled){
    const top=at(a,0,.055),tip=at(d,0,.055)
    b.face('paint',trim,al,dl,tip,top,null,[.671,.671,1.21,1.21])
    b.face('paint',trim,top,tip,dr,ar,null,[1.21,1.21,.671,.671])
    if(join){
      b.face('paint',trim,r,dr,dl,l,null,[.53,.71,.71,.53])
      b.face('paint',trim,dr,tip,dl,null,null,[.71,.81,.71])
    }
  }else if(join)b.face('paint',trim,r,dr,l,null,null,[.53,.79,.53])
}

// Each apron is a pair of triangles. Its starting mitre shares the
// triangle with the other *inner* corner. Its ending mitre shares it
// with the other *outer* corner. Measure slope across that triangle
// directly since the outer fall can be limited for door clearance.
function contact(b,cover,hip,a,other,first,n){
  const dx=a.u-a.x,dz=a.v-a.z,span=Math.hypot(dx,dz)
  if(span<(b.level?.238:.18)||span>.92||a.outer>=a.y-.008)return
  const tx=dx/span,tz=dz/span
  if(hip.tx*tx+hip.tz*tz<.885)return
  const x=(first?other.x:other.u)-a.x,z=(first?other.z:other.v)-a.z
  const width=z*tx-x*tz
  if(Math.abs(width)<.158)return
  const rise=(first?other.y:other.outer)-a.y-(x*tx+z*tz)*(a.outer-a.y)/span
  const slope=rise/Math.abs(width)
  if(slope>-.005||slope<-.91)return
  const before=hip.contact
  if(!before){
    hip.contact={a,first,n,width,slope}
    return
  }
  if(before.first===first||before.width*width>=0||before.slope+slope>-.066||
     Math.hypot(before.a.u-a.u,before.a.v-a.v,before.a.outer-a.outer)>.001)return
  const m=before.n
  if(Math.abs(n.x*m.x+n.z*m.z)>.12*Math.hypot(n.x,n.z)*Math.hypot(m.x,m.z))return
  hip.done=true
  // The owner's other wing can enter a narrow return. Test the
  // whole strip at 140 mm either side. The radius accounts for the
  // half step between checks. Ignore only the walls at the joint.
  const ring=cover.outline,r=.14**2+(span*.125)**2
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [x,z]=ring[i],[u,v]=ring[j]
    if(nearSegment(a.x,a.z,x,z,u,v)<=1e-6)continue
    for(let t=0;t<=1;t+=.25){
      if(nearSegment(a.x+t*dx,a.z+t*dz,x,z,u,v)<r)return
    }
  }
  if(b.region?.blocked?.((a.x+a.u)*.5,(a.z+a.v)*.5,.75+span*.5,q=>q.id!==cover.owner))return
  hip.left=width>0?slope:before.slope
  hip.right=width>0?before.slope:slope
  fold(b,hip.p,[a.u,a.outer,a.v],hip.tile,hip.trim,null,hip)
}

export function hipEnds(b,cover,a,d,n){
  if(!cover.hips||cover.owner==null||!cover.outline||n.y>.999)return
  for(const hip of cover.hips){
    if(hip.done)continue
    const [x,y,z]=hip.p
    if(Math.abs(a.x-x)+Math.abs(a.y-y)+Math.abs(a.z-z)<.001)
      contact(b,cover,hip,a,d,true,n)
    if(Math.abs(d.x-x)+Math.abs(d.y-y)+Math.abs(d.z-z)<.001)
      contact(b,cover,hip,d,a,false,n)
  }
}

// A pronounced peak on the fascia can also be a mitre, a clipped
// return or a change of pitch. Continue only an actual ridge from
// its cut end. Use the two outer slopes of the apron at the stop.
export function vergeCap(b,a,prev,next,h){
  const ends=h.eaveCover.crests
  if(!ends||Math.abs(h(a.u,a.v)-a.outer)>.012||Math.abs(a.outer-a.y)>.024)return
  const dx=a.u-a.x,dz=a.v-a.z,span=Math.hypot(dx,dz)
  if(span<(b.level?.238:.16)||span>.85)return
  const tx=dx/span,tz=dz/span
  const slope=(q,side)=>{
    const x=q.u-a.u,z=q.v-a.v,w=(z*tx-x*tz)*side
    // Require both aprons to support the full 116 mm half width.
    if(w<.12)return 0
    return (q.outer-a.outer-(x*tx+z*tz)*(a.outer-a.y)/span)/w
  }
  const left=slope(prev,1),right=slope(next,-1)
  if(Math.max(left,right)>-.106||Math.min(left,right)<-.91)return
  for(const ref of ends){
    const [x,y,z]=ref.p
    if(Math.abs(x-a.x)+Math.abs(y-a.y)+Math.abs(z-a.z)>.001||tx*ref.tx+tz*ref.tz<.988)continue
    const width=Math.hypot(next.u-prev.u,next.v-prev.v)
    const rim={nx:(prev.v-next.v)/width,nz:(next.u-prev.u)/width}
    fold(b,ref.p,[a.u,a.outer,a.v],ref.tile,h.flashing,null,{...ref,left,right,rim})
    return
  }
}
