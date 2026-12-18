import * as T from '../vendor/three/three.module.js'
import {V,TAU,shade,Build} from './mesh.js'
import {windowEdges} from './glass.js'

// A radiused cross-section swept through the pads of the seat. Restrict
// the extra seams to the parts visible through the side glass.
function cushion(b,x,y,z,width,height,depth,curve,col){
  const g=b.batch('cloth'),sides=12
  const round=t=>Math.sign(t)*Math.pow(Math.abs(t),.414)
  const bands=[[-1,.34],[-.943,.79],[-.735,.982],[.64,1],[.904,.892],[1,.37]]
  for(let j=0;j<bands.length;j++){
    const [t,r]=bands[j]
    const a=bands[Math.max(0,j-1)],c=bands[Math.min(bands.length-1,j+1)]
    const slope=-(c[1]-a[1])/(c[0]-a[0])*depth/height
    for(let k=0;k<=sides;k++){
      const angle=k*TAU/sides,s=Math.sin(angle),q=Math.cos(angle)
      const p=V(x+.5*width*r*round(s),y+.5*height*t,z+.5*depth*r*round(q)+t*curve)
      const n=V(s**3*depth/width,slope,q**3).normalize()
      const h=g.p.length/3,l=h-sides-1
      b.vert(g,p,n,shade(col,.74+.26*t),k/sides,t*.5+.5)
      if(j&&k)g.i.push(l-1,l,h,l-1,h,h-1)
    }
  }
  for(const [sign,j] of [[-1,0],[1,bands.length-1]]){
    const [t,r]=bands[j]
    const edge=k=>V(x+.5*width*r*round(Math.sin(k*TAU/sides)),y+.5*height*t,
      z+.5*depth*r*round(Math.cos(k*TAU/sides))+curve*t)
    for(let k=0;k<sides;k++)b.face('cloth',col,V(x,y+.5*height*t,z+curve*t),edge(k),edge(k+sign))
  }
}

export function seat(b,x,level,z,h){
  const top=level+(h-level)*.614
  const grey=0x35393b
  cushion(b,x,level+.176,z-.017,.46,.461,.148,-.066,grey)
  for(const side of [-1,1]){
    cushion(b,x+side*.192,level+.17,z+.042,.102,.404,.135,-.058,0x262829)
    b.pipe([x+side*.068,level+.339,z-.063],[x+side*.068,top,z-.089],.0086,0xadaca6,'cloth')
  }
  cushion(b,x,top,z-.083,.26,.19,.122,.012,0x31373a)
}

export function rearMirror(b,info,glass){
  const p=glass.attributes.position
  let roof=0
  for(let k=0;k<p.count;k++)if(p.getZ(k)>.09&&Math.abs(p.getX(k))<.45)
    roof=Math.max(roof,p.getY(k))
  const y=roof-.064
  const shell=new T.Mesh(glass,b.mat.cloth)
  const hit=new T.Raycaster(V(0,y,4),V(0,0,-1)).intersectObject(shell,false)[0]
  if(!hit||hit.point.z<=0)return
  const z=hit.point.z
  const dark=0x171a1c
  b.pipe([0,y,z-.021],[0,y-.056,z-.139],.014,dark,'cloth',.011,7)
  b.pipe([0,y,z-.008],[0,y-.009,z-.034],.025,dark,'cloth',.018,9)
  b.at(0,y-.065,z-.156,.137,()=>{
    cushion(b,0,0,0,.254,.071,.042,0,dark)
    b.box(0,0,-.022,.22,.051,.001,0x606968,'cloth')
    b.box(.055,-.037,-.009,.025,.011,.017,0x383839,'cloth')
  })
}

export function bulkhead(b){
  // Wire screen between the front seats and the light cargo area.
  const frame=0x343b3d
  for(const x of [-.732,0,.732])b.pipe([x,1.014,.263],[x,1.963,.253],.018,frame,'cloth')
  for(let i=0;i<=16;i++){
    const y=1.117+i*.05
    b.pipe([-.774,y,.251],[.774,y,.251],.0031,frame,'cloth',.0031,4,false)
  }
  for(let i=-15;i<=15;i++){
    const x=.0495*i
    b.pipe([x,1.113,.253],[x,1.924,.253],.0029,frame,'cloth',.0029,4,false)
  }
  b.box(0,1.937,.25,1.552,.043,.042,frame,'cloth')
  b.box(.369,1.16,-1.21,.584,.812,2.283,0x676b69,'cloth')
  for(let y=1.129;y<1.51;y+=.168)b.box(-.276,y,-1.07,.59,.127,.519,0x363932,'cloth')
  // Dash pad, a blue document wallet and a loose curled sheet.
  b.box(0,1.347,1.839,1.436,.084,.582,0x262828,'cloth')
  b.at(-.328,1.428,1.934,.058,()=>{
    b.box(0,0,0,.349,.028,.259,0x223859,'cloth')
    b.box(-.015,.016,.008,.303,.004,.217,0xe8ebe2,'cloth')
    b.at(.022,.021,-.003,.071,()=>{
      const edge=(x,z)=>[x,.009*x+.019*Math.exp(48*(x-.146))*(.9+2.1*z)+.004*Math.sin(18*z),z]
      for(let k=0;k<8;k++){
        const x=-.146+k*.0365
        for(let i=0;i<5;i++){
          const z=-.103+i*.0412
          b.face('cloth',new T.Color(0xfffdf3).multiplyScalar(1.81),edge(x,z),edge(x,z+.0412),edge(x+.0365,z+.0412),edge(x+.0365,z))
        }
      }
      b.box(-.066,.009,-.067,.073,.001,.014,0x76a6ad,'cloth')
      for(let i=0;i<9;i++)b.box(-.023,.008,-.037+i*.011,.176-.031*(i%3),.001,.0013,0xa8a8a2,'cloth')
    })
  },.27)
  b.at(.346,1.446,1.995,-.128,()=>{
    b.box(0,0,0,.238,.018,.142,0x7e3776,'cloth')
    b.box(0,.012,.011,.201,.002,.116,new T.Color(0xe6ebe8).multiplyScalar(1.61),'cloth')
    b.box(-.034,.014,.021,.068,.001,.093,0x885593,'cloth')
    for(let j=0;j<6;j++)
      b.box(.043,.014,-.014+j*.012,.064-.01*(j%3),.001,.0021,0x55534e,'cloth')
  },.284)
}

// Sweep the reveals inward from the actual edges of each glass aperture.
// These sit behind the glass and the exterior rubber trim, so they share
// the existing shell's occlusion. One mesh per body style is reused.
export function trimInserts(glass,mat){
  const group=new T.Group(),b=new Build(group,{cloth:mat})
  const p=glass.attributes.position,n=glass.attributes.normal
  let roof=-1,cowl=2,width=0,ridge=0,front=-3,high=0
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    high=Math.max(high,y);width=Math.max(width,Math.abs(x))
    if(n.getZ(i)<.224||z<=0)continue
    cowl=Math.min(cowl,y)
    front=Math.max(front,z)
    if(y>roof){roof=y;ridge=z}
  }
  const mid=.5*(high+cowl)
  const inset=(p,f)=>V(p.x*(1-.108*f),p.y*(1-.113*f)+mid*.113*f,p.z*(1-.057*f))
  windowEdges(glass,(A,B,N,axis,inner)=>{
    const sky=Math.max(A.y,B.y)>mid
    const rubber=p=>inset(p,.19).addScaledVector(inner,.0071)
    const lining=p=>inset(p,.85).addScaledVector(inner,sky?.012:.005)
    const shade=sky?0x4b4a45:0x242728
    b.face('cloth',0x131519,A,rubber(A),rubber(B),B)
    b.face('cloth',shade,rubber(A),lining(A),lining(B),rubber(B))
    b.face('cloth',0x343637,lining(A),lining(B),inset(B,1),inset(A,1))
    if(sky&&Math.abs(axis.y)>.475&&A.z>.012){
      b.pipe(lining(A),lining(B),.016,0x424542,'cloth',.016,7,false)
    }
  })
  // Bolster and demister run the width of the cabin under the windscreen.
  const workVan=front>2,wide=width*.8
  const dark=0x202322
  const level=cowl-(workVan?.051:.047)
  const at=front-(workVan?.433:.367)
  b.box(0,level-.038,at,wide*2,.093,.412,dark,'cloth')
  for(const x of [-.452,-.231,.231,.452]){
    b.box(x,level+.01,at+.106,.182,.005,.017,0x0e1112,'cloth')
  }
  // The right-hand driver's instrument hood. Curve the top edge and
  // bury the open rear face in the dash.
  if(!workVan){
    const point=(theta,z)=>[-.378+.204*Math.cos(theta),level+.077*Math.sin(theta),at+z]
    for(let k=0;k<10;k++){
      const l=k*TAU/20,r=l+TAU/20
      b.face('cloth',0x262829,point(l,-.2),point(r,-.2),point(r,.04),point(l,.04))
      b.face('cloth',dark,point(l,.04),point(r,.04),[-.378,level,.092+at])
    }
  }
  for(const side of [-1,1]){
    // Two folded visors, pivots, grab handle and the B-pillar belt.
    const x=side*.336,y=roof-.061,z=ridge-.125
    b.box(x,y,z,.349,.034,.146,0x555552,'cloth')
    for(const s of [-1,1])b.box(x+s*.133,y+.017,z+.053,.037,.042,.028,0x363735,'cloth')
    const post=side*(width-.178),anchor=V(post,high-.047,ridge-.286)
    b.pipe(anchor.clone().add(V(0,0,-.071)),anchor.clone().add(V(0,0,.071)),.0097,0x484946,'cloth',.0097,7)
    for(const sign of [-1,1]){
      const P=anchor.clone().add(V(0,0,.071*sign))
      b.pipe(P,P.clone().add(V(side*.016,.069,.018*sign)),.0097,0x424342,'cloth',.013,7)
    }
    const X=side*(width-.175),belt=workVan?.373:ridge-.388
    b.box(X,high-.128,belt,.048,.06,.041,0x272b2b,'cloth')
    b.face('cloth',0x151818,[X,high-.128,belt-.019],[X,high-.128,belt+.019],
      [post,cowl-.159,belt-.052],[post,cowl-.159,belt-.089])
  }
  b.flush('Interior trim',32)
  const mesh=group.children[0]
  mesh.castShadow=false
  return mesh
}

export function lineCabins(scene){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const seen=new Map()
  for(const car of scene.children){
    if(!car.userData.vehicle)continue
    const glass=car.getObjectByName('Automotive glass').geometry
    if(!seen.has(glass))seen.set(glass,trimInserts(glass,mat))
    car.add(seen.get(glass).clone())
  }
}
