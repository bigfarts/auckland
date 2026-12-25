// Contact terms smaller than the rolling light volume. Each receiver gets
// one tightly cropped quad. UV is signed distance from the centre in units
// of penumbra width, and the packed half-extent is constant across the face.
const term=(w,h,strength)=>({isColor:true,r:w,g:h,b:strength})
export function recess(b,bounds,x,y,w,h,radius,opacity){
  if(b.level||!bounds||radius<.005)return
  const {left,right,base,head,z}=bounds
  const a=w*.5,c=h*.5
  const l=Math.max(left,x-a-radius),t=Math.min(right,x+a+radius)
  const m=Math.max(base,y-c-radius),k=Math.min(head,y+c+radius)
  if(t<=l||k<=m)return
  const u=(l-x)/radius,v=(t-x)/radius,s=(m-y)/radius,q=(k-y)/radius
  b.face('archRecess',term(a/radius,c/radius,opacity),
    [l,m,z],[t,m,z],[t,k,z],[l,k,z],[u,s,v,s,v,q,u,q])
}

// Follow the actual grade so contacts at the skirt and each corner
// remain attached to the receiving surface on sloped sites.
export function footing(b,grade,l,r,z=0,reach=.374,strength=.397){
  if(b.level||r-l<.109)return
  const count=Math.max(1,Math.ceil((r-l)/1.605)),colour=term(1,0,strength)
  // Match the raised verge and footpath sheet in ground.landMesh.
  const at=(x,z)=>[x,grade(x,z)+.147,z]
  // A quad spanning several survey triangles can rise off the lawn
  // or disappear into it. Test the diagonal actually used by face()
  // and fit short returns only where the receiving plane changes.
  function strip(a,f,k,c){
    const x=(a[0]+c[0])*.5
    if(c[0]-a[0]>.433&&Math.abs(grade(x,z+reach*.5)+.147-(a[1]+k[1])*.5)>.012){
      const m=at(x,z),n=at(x,z+reach)
      strip(a,f,n,m)
      strip(m,n,k,c)
    }else b.face('archRecess',colour,a,f,k,c,[0,0,0,1,1,1,1,0])
  }
  let a=at(l,z),f=at(l,z+reach)
  for(let i=1;i<=count;i++){
    const x=l+(r-l)*i/count
    const c=at(x,z),k=at(x,z+reach)
    strip(a,f,k,c)
    a=c;f=k
  }
}
export function shadeEave(b,p,edge,foot,bottom,high,siding,grade,continuous=false){
  if(b.level||edge.w<.39)return
  const w=edge.w,left=-w*.5,right=w*.5
  const bounds=p.receiver={left,right,base:foot,head:high,z:siding?.036:.005}
  // No horizontal soffit shadow through continuous masonry.
  if(!continuous)recess(b,bounds,0,high-.042,w,.083,p.shed?.319:.716,p.modern?.384:.529)
  recess(b,bounds,0,bottom+.038,w,.098,.231,.242)
  if(!p.brick){
    recess(b,bounds,left+.047,(bottom+high)*.5,.082,high-bottom,.114,.358)
    recess(b,bounds,right-.052,(bottom+high)*.5,.067,high-bottom,.139,.249)
  }
  footing(b,grade,left,right)
}
