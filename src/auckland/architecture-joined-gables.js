// A group of adjacent industrial roof rectangles can carry different
// cross sections. Intersect their straight ridge and valley lines with
// each common edge, so a step has one wall and no hidden copy below it.
const point=(q,x,z)=>[x,q.height(x,z),z]
const linear=(a,b,t)=>a+(b-a)*t
const fix=(a,b,c)=>Math.max(a,Math.min(b,c))
function roof(f,q){
  const {left,top,right,end,across,tone}=q
  const [l,r,a,b]=across?[top,end,right,left]:[left,right,top,end]
  const P=(u,v)=>across?point(q,v,u):point(q,u,v)
  let x=l,z=l
  for(const line of [...q.breaks,()=>r]){
    const u=fix(l,r,line(a)),v=fix(l,r,line(b))
    if(Math.abs(x-u)+Math.abs(z-v)>.0001)f.face(tone,P(x,a),P(z,b),P(v,b),P(u,a),27)
    x=u;z=v
  }
  if(q.soffit!=null){
    const y=q.soffit
    f.face(0x767a79,[left,y,top],[right,y,top],[right,y,end],[left,y,end],25)
  }
}

function rim(f,plan,q,x,z,u,v){
  const fixed=x===u,a=fixed?z:x,b=fixed?v:u
  const X=t=>fixed?x:t,Z=t=>fixed?t:z
  const dx=fixed?-Math.sign(b-a)*.001:0,dz=fixed?0:Math.sign(b-a)*.001
  const seams=new Set([a,b])
  const add=t=>{if((t-a)*(t-b)<0)seams.add(t)}
  function split(p){
    const d=line=>t=>p.across?Z(t)-line(X(t)):X(t)-line(Z(t))
    for(const line of p.breaks){
      const f=d(line),l=f(a),r=f(b)
      if(l*r<0)add(linear(a,b,l/(l-r)))
    }
  }
  split(q)
  for(const p of plan.sections){
    if(!(fixed?x+dx>=p.left&&x+dx<=p.right:z+dz>=p.top&&z+dz<=p.end))continue
    const l=fixed?p.top:p.left,r=fixed?p.end:p.right
    if(l>=Math.max(a,b)||r<=Math.min(a,b))continue
    add(l);add(r);split(p)
  }
  const cuts=[...seams].sort((l,r)=>(l-r)*Math.sign(b-a))
  const H=t=>q.height(X(t),Z(t))
  for(let i=1;i<cuts.length;i++){
    let l=cuts[i-1],r=cuts[i]
    if(Math.abs(l-r)<1e-5)continue
    const m=(l+r)*.5
    const p=plan.enclosed(X(m)+dx,Z(m)+dz)
    const h=t=>p&&!p.soffit?p.height(X(t),Z(t)):2.24
    const L=H(l)-h(l),R=H(r)-h(r)
    if(L<=.0001&&R<=.0001)continue
    const P=(t,y)=>[X(t),y,Z(t)]
    if(L<=.0001)l=linear(l,r,fix(0,1,L/(L-R)))
    if(R<=.0001)r=linear(l,r,fix(0,1,L/(L-R)))
    const colour=q.wall??0xbdbcb6
    if(f.panel)f.panel(q,X(l),Z(l),X(r),Z(r),h(l),h(r),H(l),H(r))
    else if(L<=.0001)f.face(colour,P(l,H(l)),P(r,h(r)),P(r,H(r)),null,25)
    else if(R<=.0001)f.face(colour,P(l,h(l)),P(r,H(r)),P(l,H(l)),null,25)
    else f.face(colour,P(l,h(l)),P(r,h(r)),P(r,H(r)),P(l,H(l)),25)
  }
}

export function joinedGables(f,plan){
  for(const q of plan.sections){
    roof(f,q)
    if(q.soffit)continue
    const {left:l,right:r,top:a,end:b}=q
    rim(f,plan,q,l,a,l,b)
    rim(f,plan,q,l,b,r,b)
    rim(f,plan,q,r,b,r,a)
    rim(f,plan,q,r,a,l,a)
  }
}
