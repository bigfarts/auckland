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
    a=d;c=f
  }
  for(const [p,g] of [[x,-z],[l,-r]]){
    const k=p===x?1:-1
    const w=p+.072*k
    b.box(w,(seat+low)*.5,(g+deep)*.5,.144,seat-low,g-deep,colour,'plaster')
    b.box(w,(lip+seat)*.5,(g+deep)*.5,.144,lip-seat,g-deep,colour,'plaster')
    if(!b.level)b.box(w,lip+.007,(g+deep)*.5,.164,.023,g-deep+.01,cap,'metal')
  }
}

export function balconyRuns(b,section,datum,p){
  const {base:[x,z,u,v]}=section
  const grade=(a,c)=>b.ground(x+a*u+c*v,z+a*v-c*u)-datum
  b.at(x,datum,z,Math.atan2(-v,u),()=>{
    for(const q of section.balconies){
      edge(b,q)
      if(!q.terrace)continue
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
