import {veneerUV} from './architecture-veneer.js'
import {shade} from '../mesh.js'
import {noise,clamp} from './world.js'

// Split only on visible front walls. A single horizontal weatherboard that
// crosses three windows keeps one grain offset and colour across all four
// pieces. Trims hide the sawn ends of the board and the masonry returns.
function sections(l,r,a,c,cuts,visit){
  const marks=[]
  for(const q of cuts){
    if(q.a>=c||q.c<=a||q.l>=r||q.r<=l)continue
    if(q.a>a)marks.push(q.a)
    if(q.c<c)marks.push(q.c)
  }
  const strip=(low,top)=>{
    if(top-low<.0001)return
    let left=l
    for(const q of cuts){
      if(q.r<=left||q.l>=r||q.c<=low||q.a>=top)continue
      if(q.l>left+.0001)visit(left,q.l,low,top)
      left=Math.max(left,q.r)
    }
    if(r-left>.0001)visit(left,r,low,top)
  }
  if(marks.length){
    marks.sort((a,b)=>a-b)
    for(const y of marks){strip(a,y);a=y}
  }
  strip(a,c)
}

export function weatherSkin(b,p,l,r,bottom,high,colour,cuts,relief){
  const height=high-bottom
  const courses=Math.max(1,Math.round(height/(p.old?.151:p.salt%4===0?.183:.159)))
  const pitch=height/courses
  const thickness=p.old?.03:.022
  for(let j=0;j<courses;j++){
    const a=bottom+j*pitch,c=bottom+(j+1)*pitch
    const colourRoll=noise(j,17,p.salt)
    const t=shade(colour,.947+colourRoll*.088)
    const shadow=shade(colour,.41+.15*colourRoll)
    const seed=(j*.381966+p.salt*.141)%1
    sections(l,r,a,c,cuts,(x,u,y,v)=>{
      const h=(y-a)/pitch,g=(v-a)/pitch
      const z=.004+(1-h)*thickness,q=.004+(1-g)*thickness
      const A=(j+h)/21,C=(j+g)/21
      const s=seed+(x-l)/2.4,d=seed+(u-l)/2.4
      const fade=relief(y),rise=relief(v)
      b.face('siding',t,[x,y,z],[u,y,z],[u,v,q],[x,v,q],
        [A,s,A,d,C,d,C,s],[fade,fade,rise*.87,rise*.87])
      if(!h)b.face('paint',shadow,[x,y,.002],[u,y,.002],[u,y,z],[x,y,z])
    })
  }
}

export function cutWall(b,e,p,l,r,bottom,high,street,accent,cuts){
  const h=high-bottom
  const id=accent?'batten':p.material,col=accent?p.accent:p.body
  cuts.sort((a,b)=>a.l-b.l)
  const relief=y=>{
    const base=clamp((y-bottom)/1.043,0,1)
    const top=clamp((high-y)/.586,0,1)
    return (.78+.218*base)*(.733+.267*top)
  }
  if(id==='siding'&&street&&r-l>.963&&h>.21){
    weatherSkin(b,p,l,r,bottom,high,col,cuts,relief)
    return
  }
  // Stretcher courses and vertical sheets are tied to their datum. A
  // window aperture cannot reset the texture phase on the far jamb.
  const tile=id==='archBrick'||id==='batten'?1:2.1
  const origin=e.x*e.nz-e.z*e.nx
  const offset=origin-12*Math.floor(origin/12)
  const row=[bottom,high]
  if(h>1.54)row.splice(1,0,bottom+.473,high-.492)
  for(let j=1;j<row.length;j++){
    sections(l,r,row[j-1],row[j],cuts,(x,u,a,c)=>{
      const s=(x-l+offset)/tile,d=(u-l+offset)/tile
      const A=(a-bottom)/tile,C=(c-bottom)/tile
      const uv=id==='siding'?[A/3.4,s/2.4,A/3.4,d/2.4,C/3.4,d/2.4,C/3.4,s/2.4]:[s,A,d,A,d,C,s,C]
      const low=relief(a),top=relief(c)
      const brick=id==='archBrick'
      b.face(brick?'homeBrick':id,col,[x,a,0],[u,a,0],[u,c,0],[x,c,0],
        brick?veneerUV(p,x,u,a,c):uv,[low,low,top,top])
    })
  }
}

// A second cladding material follows the structural bay, crossing a
// spandrel or wrapping around a doorway. Reuse the same cut list so
// its shadow line cannot cover a recessed window.
export function facingPanel(b,cuts,l,r,a,c,id,col,depth=.024,across=false,p=null){
  if(r-l<.07||c-a<.07)return
  const uv=(x,y)=>across?[y,x]:[x,y]
  sections(l,r,a,c,cuts,(x,u,y,v)=>{
    b.face(id,col,[x,y,depth],[u,y,depth],[u,v,depth],[x,v,depth],
      id==='homeBrick'?veneerUV(p,x,u,y,v):[...uv(x,y),...uv(u,y),...uv(u,v),...uv(x,v)],null)
  })
}

// A cut through a painted timber or brick wall has four differently lit
// returns. The back and front of the reveal are measured independently.
export function lining(b,l,r,a,c,back,front,col,id='paint',top=col,p=null,openBase=false){
  const shadow=[.351,.824,.743,.263]
  const brick=id==='homeBrick',d=front-back
  b.face(id,col,[l,a,front],[l,a,back],[l,c,back],[l,c,front],
    brick?veneerUV(p,l,l+d,a,c):null,[.824,.351,.263,.743])
  b.face(id,col,[r,a,back],[r,a,front],[r,c,front],[r,c,back],
    brick?veneerUV(p,r-d,r,a,c):null,shadow)
  b.face('paint',top,[l,c,back],[r,c,back],[r,c,front],[l,c,front],null,[.321,.321,.634,.634])
  if(!openBase)b.face(id,col,[l,a,front],[r,a,front],[r,a,back],[l,a,back],
    brick?veneerUV(p,l,r,a,a+d):null,[.824,.824,.579,.579])
}

// A shallow extrusion with only the visible lip, soffit and end caps.
// Faces against a wall or another trim never consume triangles.
export function bead(b,l,r,a,c,z,d,col,bottom=.69){
  if(r<=l||c<=a)return
  const p=[l,a,d],q=[r,a,d],s=[r,c,d],t=[l,c,d]
  b.face('paint',col,p,q,s,t,null,[bottom,bottom,.973,.973])
  if(d<=z+.002)return
  b.face('paint',col,t,s,[r,c,z],[l,c,z],null,[1,1,.824,.824])
  b.face('paint',col,[l,a,z],[r,a,z],q,p,null,[.461,.461,.599,.599])
  b.face('paint',col,[l,a,z],p,t,[l,c,z],null,[.437,.771,.882,.547])
  b.face('paint',col,q,[r,a,z],[r,c,z],s,null,[.771,.437,.547,.882])
}
