// Quadratic control points follow a curving drip, in the same local
// frame as the roof. The painted parapet is hollow behind its upstand.
import {shade} from '../mesh.js'

function edge(b,q){
  const {front:[x,z,u,v,l,r],back,low,seat,lip,colour}=q
  const n=b.level===2?4:b.level?7:13,deep=-back+.023
  const outer=(a,c,y)=>[a,y,c]
  const inner=(a,c,y)=>[a,y,c-.14]
  const wall=(a,y)=>[a,y,deep]
  const cap=shade(colour,.85),tile=shade(colour,.64)
  let a=x,c=-z
  // The soffit continues right to the masonry. Close the outer and
  // inner edge separately and leave the exposed floor below the lip.
  for(let i=1;i<=n;i++){
    const t=i/n,s=1-t
    const d=s*s*x+2*s*t*u+t*t*l,f=-(s*s*z+2*s*t*v+t*t*r)
    const E=(y)=>outer(a,c,y),F=(y)=>outer(d,f,y)
    const G=(y)=>inner(a,c,y),H=(y)=>inner(d,f,y)
    b.face('plaster',colour,E(low),F(low),F(lip),E(lip),
      [a,low,d,low,d,lip,a,lip],[.746,.746,1,1])
    b.face('plaster',colour,E(low),wall(a,low),wall(d,low),F(low),null,[.81,.52,.52,.81])
    b.face('plaster',colour,H(seat),G(seat),G(lip),H(lip),null,[.69,.69,.98,.98])
    b.face('paint',tile,G(seat),H(seat),wall(d,seat),wall(a,seat))
    b.face('paint',cap,E(lip),F(lip),H(lip),G(lip))
    if(!b.level)b.line(...E(lip),...F(lip),.027,.176,cap,'metal')
    if(i===1)end(a,c,d,f)
    if(i===n)end(d,f,a,c)
    a=d;c=f
  }
  // The soffit and tiled floor already span the entire width. Close
  // only the exposed sides and upstands, sharing the last arc segment.
  function end(p,g,d,f){
    const k=Math.sign(d-p),j=p+k*Math.min(.144,Math.abs(d-p))
    const h=g+(f-g)*(j-p)/(d-p)-.14
    function side(tint,A,B,C,D){
      if(k>0)b.face('plaster',tint,A,B,C,D)
      else b.face('plaster',tint,D,C,B,A)
    }
    side(colour,[p,low,g],[p,lip,g],[p,lip,deep],[p,low,deep])
    side(colour,[j,seat,deep],[j,lip,deep],[j,lip,h],[j,seat,h])
    side(cap,[p,lip,g-.14],[j,lip,h],[j,lip,deep],[p,lip,deep])
    if(!b.level)b.box((p+j)*.5,lip+.007,(g+deep)*.5,Math.abs(p-j)+.02,.023,g-deep+.01,cap,'metal')
  }
}

// Closed masonry beside the steps continues under the landing.
// Its sloping head is measured separately from the walkable treads.
function stairSkirt(b,{skirt,back,colour},grade){
  const [l,r,toe,landing,y,h]=skirt
  const base=Math.min(grade(l,toe),grade(r,toe),grade(l,back),grade(r,back))-.19
  const side=[.53,.53,.96,.96]
  const face=(a,c,d,e)=>b.face('plaster',colour,a,c,d,e,null,side)
  face([l,base,-toe],[r,base,-toe],[r,y,-toe],[l,y,-toe])
  face([r,base,-back],[l,base,-back],[l,h,-back],[r,h,-back])
  for(const [p,q,u,v] of [[toe,landing,y,h],[landing,back,h,h]]){
    face([l,base,-q],[l,base,-p],[l,u,-p],[l,v,-q])
    face([r,base,-p],[r,base,-q],[r,v,-q],[r,u,-p])
    b.face('plaster',colour,[l,u,-p],[r,u,-p],[r,v,-q],[l,v,-q])
  }
  if(b.level<2)b.hit((l+r)*.5,-(toe+back)*.5,r-l,back-toe)
}

export function balconyRuns(b,section,datum,p){
  const {base:[x,z,u,v]}=section
  const grade=(a,c)=>b.ground(x+a*u+c*v,z+a*v-c*u)-datum
  b.at(x,datum,z,Math.atan2(-v,u),()=>{
    for(const q of section.balconies){
      edge(b,q)
      if(!q.terrace)continue
      if(q.skirt)stairSkirt(b,q,grade)
      const {back,low,columns,colour}=q
      const [left,right,front,h,rail]=q.terrace
      const base=Math.min(...[left,right].map(t=>grade(t,front)))-.28
      b.box((left+right)*.5,(base+h)*.5,-(front+back)*.5,right-left,h-base,back-front,colour,'plaster',.81)
      b.box((left+right)*.5,h-.025,-(front+back)*.5,right-left+.034,.058,back-front+.042,shade(colour,.69))
      for(const [s,t,w] of columns){
        const y=grade(s,t)-.14
        b.box(s,(low+y)*.5,-t,w,low-y+.009,w,colour,'plaster',.755)
        if(b.level<2)b.hit(s,-t,w,w)
      }
      if(b.level===2)continue
      const surface=-front-.072,width=right-left
      b.hit((left+right)*.5,surface,width,.086)
      for(const dy of [.102,rail-.124,rail])b.box((left+right)*.5,h+dy,surface,width,.039,.059,p.frame)
      const groups=Math.max(1,Math.round(width/1.435)),divisions=Math.ceil(width/groups/(b.level?.21:.114))
      for(let i=0;i<=groups*divisions;i++){
        const thick=i%divisions===0
        const a=left+width*i/(groups*divisions),r=thick?.051:.021
        const rise=rail-(thick?0:.205)
        b.box(a,h+rail*.5,surface,r,rise,r,p.frame)
      }
    }
  })
}
