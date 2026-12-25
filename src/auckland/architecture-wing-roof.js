// Keep the materials and mesh builder out of the two-dimensional atlas.
import {nearSegment} from './world-math.js'
import {shade} from '../mesh.js'
import {patioScreen} from './architecture-patio-screen.js'
import {patioDeck} from './architecture-patio.js'
import {veneerUV} from './architecture-veneer.js'
import {appearanceFor} from './architecture-appearance.js'
import {at,eps,facets,gablePanel,knots,landingCover,level,plane,wallSegments} from './architecture-wing-math.js'
export {sectionPeak} from './architecture-wing-math.js'

function panelGap(ring,u,w){
  let inside=false,near=Infinity
  for(let k=0,j=ring.length-1;k<ring.length;j=k++){
    const [x,z]=ring[j],[a,d]=ring[k]
    if((z>w)!==(d>w)&&u<x+(a-x)*(w-z)/(d-z))inside=!inside
    near=Math.min(near,nearSegment(u,w,x,z,a,d))
  }
  return inside?0:Math.sqrt(near)
}

// Extend a measured brick finish over the raised sides of a low roof.
// Use the same course heights and datum as the adjacent elevation.
function parapet(b,A,B,datum,lo,hi,depth,col,finish){
  const [x,,z]=A,[u,,w]=B
  const length=Math.hypot(u-x,w-z),r=length*.5,d=depth*.5
  const p={...finish,modern:true}
  b.at((x+u)*.5,datum,(z+w)*.5,Math.atan2(z-w,u-x),()=>{
    const corners=[[-r,d],[r,d],[r,-d],[-r,-d]]
    let offset=0
    for(let i=0;i<4;i++){
      const [a,c]=corners[i],[e,f]=corners[(i+1)%4],end=offset+(i%2?depth:length)
      b.face('homeBrick',col,[a,lo,c],[e,lo,f],[e,hi,f],[a,hi,c],veneerUV(p,offset,end,lo,hi))
      offset=end
    }
    if(lo>0)b.face('paint',shade(col,.76),[-r,lo,-d],[r,lo,-d],[r,lo,d],[-r,lo,d])
  })
}

// The coordinates and absolute levels share the roof survey. Only the
// brick shaft and coping are large enough for the packed distant mesh.
function wingStack(b,control,point,roof,datum){
  const [u,w,width,depth,top,cowl,col,antenna]=control
  const corners=pad=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,d])=>[
    u+a*(width*.5+pad),w+d*(depth*.5+pad)])
  const level=p=>{
    const [x,,z]=point(p,0)
    return roof(x,z)-datum
  }
  const sides=corners(0),apron=corners(.105)
  const foot=Math.min(...sides.map(level))-.09
  const cap=top-.082
  const ring=(rim,a,h,brick)=>{
    const A=rim.map(p=>point(p,a)),B=rim.map(p=>point(p,h))
    for(let i=0,l=0;i<4;i++){
      const j=(i+1)%4,r=l+(i%2?depth:width)
      if(brick&&b.level<2)b.face('homeBrick',col,A[i],A[j],B[j],B[i],veneerUV({salt:7},l,r,a,h))
      else b.face('paint',brick?col:shade(col,.84),A[i],A[j],B[j],B[i])
      l=r
    }
    if(!brick)b.face('paint',col,...B)
  }
  ring(sides,foot,cap,true)
  ring(corners(.027),cap,top,false)
  if(b.level>1||!b.pipe)return
  const boot=sides.map(p=>point(p,level(p)+.104))
  const flashing=apron.map(p=>point(p,level(p)+.017))
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.face('metal',0x747974,flashing[i],flashing[j],boot[j],boot[i])
  }
  const axis=[u,w],tube=(a,h,r,t,col)=>b.pipe(point(axis,a),point(axis,h),r,col,'metal',t,10)
  tube(top,cowl-.046,.089,.081,0x484a49)
  tube(top+.04,top+.063,.157,.142,0x585b58)
  tube(cowl-.07,cowl,.166,.095,0x727574)
  if(!antenna||b.level)return
  const [x,z,y,tip]=antenna
  const rod=(a,d,r)=>b.pipe(point(a,a[2]),point(d,d[2]),r,0x898a85,'metal',r,5)
  rod([x,z,level([x,z])-.046],[x,z,tip],.016)
  rod([x-.52,z,y],[x+.45,z,y],.014)
  for(const t of [-.42,0,.31])rod([x+t,z-.28,y],[x+t,z+.28,y],.009)
}

export function wingRoof(b,group,lines,colour,material='archIron',landing=null){
  const {sections,edge}=group
  const {base:[ox,oz,c,s],roofs,joints,portico}=sections
  const datum=group.r[2]*.1
  const local=(x,z)=>[c*(x-ox)+s*(z-oz),s*(x-ox)-c*(z-oz)]
  const point=([u,w],h)=>[ox+c*u+s*w,datum+h,oz+s*u-c*w]
  const height=(u,w,zones)=>{
    let distance=Infinity,top=-Infinity
    for(const k of zones){
      const [box,planes,ring]=roofs[k]
      const gap=ring?panelGap(ring,u,w):Math.max(0,box[0]-u,u-box[1],box[2]-w,w-box[3])
      if(gap>distance+eps)continue
      if(gap<distance-eps)top=-Infinity
      distance=gap
      top=Math.max(top,level(planes,u,w))
    }
    return top
  }
  const all=roofs.map((_,i)=>i)
  const roof=(x,z)=>datum+height(...local(x,z),all)
  if(!b)return roof
  if(sections.grade&&group.r[13]?.length){
    // A measured stack can sit beside a party wall. Stop its sheet
    // flashing at the step instead of bridging to the adjacent roof.
    roof.trimApron=(x,z,a,b)=>{
      const [u,w]=local(x,z),[l,r]=local(a,b)
      let limit=1
      for(const [i,j,X,Z,U,V] of joints){
        if(i>j||nearSegment(u,w,X,Z,U,V)>.8)continue
        const d=(u-X)*(V-Z)-(w-Z)*(U-X),e=(l-X)*(V-Z)-(r-Z)*(U-X)
        if(d*e<=0&&Math.abs(d-e)>eps)limit=Math.min(limit,Math.max(0,d/(d-e)-.012))
      }
      return [x+(a-x)*limit,z+(b-z)*limit]
    }
  }
  const near=b.level<2,rim=sections.rim??sections.trim??shade(colour,.85),soffit=sections.soffit??0xc9c6ba
  const thickness=.128
  const inferred=group.stepped&&material==='panTiles'&&!sections.material
  const frames=roofs.map(([,planes],index)=>{
    const h=(x,z)=>datum+level(planes,...local(x,z))
    return Object.assign(h,{style:2,colour,skin:'roof',wall:datum+.18,peak:datum+group.r[4]*.1,index,
      bends:e=>knots(planes,local(e.x,e.z),local(e.u,e.v))})
  })

  const returns=sections.underlap?[...joints,...sections.underlap].map(([upper,lower,x,z,u,w],i)=>({
    upper,lower,joint:i<joints.length,A:[x,z],B:[u,w],inside:([a,d])=>(d-z)*(u-x)-(a-x)*(w-z)
  })):null
  const rimEdge=(A,B,span,drip)=>{
    const lower=([x,y,z])=>[x,y-thickness,z]
    b.face('paint',rim,lower(A),lower(B),B,A,null,[.76,.76,1,1])
    b.line(...A,...B,.045,.029,shade(rim,.86),'paint')
    if(drip&&Math.abs(A[1]-B[1])<.022*span){
      const gutter=([x,y,z])=>[x,y-.097,z]
      b.line(...gutter(A),...gutter(B),.105,.086,rim,'paint')
    }
  }
  const coverEntry=landingCover(sections.base,landing,thickness)
  facets(roofs,(P,f,index,split)=>{
    if(coverEntry&&!roof.sheltered&&coverEntry(P,f))roof.sheltered=true
    const [box,planes,ring,exterior]=roofs[index]
    const [l,r,a,d]=box??[]
    if(ring)split=true
    const row=P.map(q=>point(q,plane(f,...q)))
    const [,x,z]=f,fall=Math.hypot(x,z)
    const dx=fall?x/fall:1,dz=fall?z/fall:0
    // Use the same low-slope default as tierRoof and setbackRoof. A
    // steep main roof does not make its near-flat addition tiled.
    // An observed tiled main roof can adjoin a metal porch or low bay.
    const cover=sections.cover?.[index]??
      (inferred&&fall<.17&&!appearanceFor(group.id,fall)?.cover?'archIron':material)
    const tile=cover==='panTiles'?1:.615
    const coords=([u,w])=>[(w*dx-u*dz)/tile,(u*dx+w*dz)*Math.hypot(1,fall)/tile]
    const uv=P.map(coords)
    const o=split?P.reduce(([x,z],[u,w])=>[x+u/P.length,z+w/P.length],[0,0]):P[0]
    const origin=point(o,plane(f,...o))
    for(let k=split?1:2;k<row.length+(split?1:0);k++){
      const j=k%row.length,T=[origin,row[k-1],row[j]]
      const [p,q,t]=T
      if(Math.abs((p[0]-q[0])*(t[2]-q[2])-(p[2]-q[2])*(t[0]-q[0]))<eps)continue
      b.face(cover,sections.roofTints?.[index]??colour,...T,null,[...coords(o),...uv[k-1],...uv[j]])
      if(near)b.face('paint',soffit,...T.reverse().map(([x,y,z])=>[x,y-thickness,z]))
    }
    if(!near)return
    for(let i=0;i<P.length;i++){
      const j=(i+1)%P.length,p=P[i],q=P[j],A=row[i],B=row[j]
      const u=q[0]-p[0],w=q[1]-p[1],span=Math.hypot(u,w)
      if(span<.008)continue
      const ext=exterior?exterior.some(([a,b])=>
        nearSegment((p[0]+q[0])*.5,(p[1]+q[1])*.5,...a,...b)<eps*eps):
        Math.abs(u)<eps&&(Math.abs(p[0]-l)<eps||Math.abs(p[0]-r)<eps)||
        Math.abs(w)<eps&&(Math.abs(p[1]-a)<eps||Math.abs(p[1]-d)<eps)
      // A drip can continue under the upper eave up to a recessed
      // wall. At the open end, wrap its fascia only as far as the
      // actual joint. A neighbouring low sheet still blocks the rim.
      const turn=!ring&&returns?.find(e=>e.joint&&e.lower===index&&
        Math.abs(e.inside(p))<eps&&Math.abs(e.inside(q))<eps)
      if(ext||turn){
        const trim=(a,d)=>{
          const length=(d-a)*span
          if(length<.008)return
          const [x,z]=at(p,q,(a+d)*.5)
          const U=x+.005*w/span,W=z-.005*u/span
          if(!ring&&roofs.some(([[l,r,a,d],g],k)=>index!==k&&l<U&&U<r&&a<W&&W<d&&
              level(g,U,W)>plane(f,U,W)-thickness&&
              !returns?.some(e=>e.upper===k&&e.lower===index&&(e===turn||e.inside([U,W])<0))))return
          const end=t=>t===0?A:t===1?B:point(at(p,q,t),A[1]-datum+t*(B[1]-A[1]))
          rimEdge(end(a),end(d),length,!turn)
        }
        if(turn){
          const t=([x,z])=>((x-p[0])*u+(z-p[1])*w)/(span*span)
          const l=t(turn.A),r=t(turn.B)
          trim(0,Math.min(1,l,r))
          trim(Math.max(0,l,r),1)
        }else trim(0,1)
      }else if((u>eps||Math.abs(u)<eps&&w>0)&&planes.some(g=>g!==f&&
        Math.abs(plane(g,...p)-plane(f,...p))<eps&&Math.abs(plane(g,...q)-plane(f,...q))<eps)){
        b.line(...A,...B,.145,.054,shade(colour,1.065),'paint')
      }
    }
  },returns)
  if(sections.brickFlue)wingStack(b,sections.brickFlue,point,roof,datum)

  if(sections.lightRoof)patioScreen(b,sections.lightRoof,point,datum)
  const sides=group.volumes?[]:lines.slice()
  for(const [i,e] of lines.entries()){
    if(group.volumes){
      const run=sections.splits?.[i]
      if(run){
        // The same wall continues below different roofs. Split the upper
        // wall at the two ends of each link, never the ground entrance.
        const a=[e.x,e.z],d=[e.u,e.v]
        e.pieces=run.map(([l,r,k])=>{
          const [x,z]=at(a,d,l),[u,v]=at(a,d,r)
          return {...e,x,z,u,v,cx:(x+u)*.5,cz:(z+v)*.5,w:e.w*(r-l),tier:frames[k]}
        })
      }else e.pieces=wallSegments(e,edge[i],roofs,local,frames,datum,returns)
      sides.push(...e.pieces)
      continue
    }
    // A single measured wall may sit below a continuous valley. Keep
    // its photo frame and cut its rake where the dominant wing changes.
    e.tier=Array.isArray(edge[i])?wallSegments(e,edge[i],roofs,local,frames,datum,returns)[0].tier:
      frames[edge[i]]
    e.bandFace=sections.rear.includes(i)?2:1
  }
  let porch,carport
  if(sections.carport){
    carport=gablePanel(sections.carport)
    carport.tier=frames[sections.carport.wing]
    sides.push(carport)
  }
  if(portico){
    const {side,soffit:h,posts}=portico,n=lines.length
    const left=lines[side],front=lines[(side+3)%n]
    const a=lines[(side+1)%n],d=lines[(side+2)%n]
    const top=Object.assign(()=>datum+h,{wall:datum+h,style:0,bends:()=>[0,1]})
    a.tier=d.tier=top
    const A=[left.u,datum+h,left.v],B=[a.u,datum+h,a.v],C=[front.x,datum+h,front.z]
    const D=[A[0]+C[0]-B[0],datum+h,A[2]+C[2]-B[2]]
    const wing=(e,p,q)=>{
      const [x,,z]=p,[u,,v]=q,w=Math.hypot(u-x,v-z)
      return {...e,x,z,u,v,w,cx:(x+u)*.5,cz:(z+v)*.5,
        nx:(z-v)/w,nz:(u-x)/w,yaw:Math.atan2(z-v,u-x),bandFace:1,suspended:h}
    }
    const extended=[wing(left,A,D),wing(front,D,C)]
    // Extend the upper surface through the corner. Openings may cross
    // the jamb of the recessed ground floor.
    left.suspendEnd=[extended[0].w,h]
    front.suspendStart=[extended[1].w,h]
    // Evaluate the actual roof over the lintel. Extrapolating the
    // pitch of the nearest jamb can drive the wall below the beam
    // or move the gable peak when the porch spans a valley.
    for(const [i,e] of [left,front].entries()){
      const zones=edge[i?(side+3)%n:side]
      if(!Array.isArray(zones))continue
      const extra=extended[i].w
      const span={...e,w:e.w+extra,x:e.x-(i?extra:0)*e.nz,z:e.z+(i?extra:0)*e.nx,
        u:e.u+(i?0:extra)*e.nz,v:e.v-(i?0:extra)*e.nx}
      const run=wallSegments(span,zones,roofs,local,frames,datum,returns)
      if(run.length===1)e.tier=extended[i].tier=run[0].tier
    }
    sides.push(...extended)
    porch={soffit:[A,B,C,D],extended,posts:posts.map(([x,z,w])=>[...point([x,z],h),w])}
  }
  const join=(b,paint,clad)=>{
    if(sections.patio&&b.at)patioDeck(b,sections,datum)
    // A parapet can stand above the sloping metal sheet. Keep suspended
    // lintels open beneath. Only a screen reaching grade blocks a walker.
    if(sections.parapets)for(const [x,z,u,w,a,h,d] of sections.parapets){
      const A=point([x,z],(a+h)*.5),B=point([u,w],(a+h)*.5)
      const col=group.coating??paint
      const finish=sections.capture?.finish
      if(near&&finish?.brick)parapet(b,A,B,datum,a,h,d,col,finish)
      else b.line(...A,...B,h-a,d,col,near?'archBrick':'paint')
      if(near)b.line(...point([x,z],h),...point([u,w],h),.037,d+.043,rim,'metal')
      if(a<=0&&b.hit)b.hit((A[0]+B[0])*.5,(A[2]+B[2])*.5,Math.hypot(x-u,z-w),d,
        Math.atan2(A[2]-B[2],B[0]-A[0]))
    }
    for(const [index,[upper,lower,x,z,u,w,wall]] of joints.entries()){
      const A=[x,z],B=[u,w]
      const h=roofs[upper][1],l=roofs[lower][1]
      if(wall!=null&&b.at){
        // Continue the actual cladding above a small projecting wing. A
        // clerestory can run uninterrupted over the change in floor plan.
        lines[wall].suspendEnd=[Math.hypot(x-u,z-w),level(l,...A)-.07,level(l,...B)-.07]
        continue
      }
      const steps=knots([...h,...l],A,B)
      for(let k=1;k<steps.length;k++){
        const a=at(A,B,steps[k-1]),d=at(A,B,steps[k])
        const y=level(h,...a),v=level(h,...d)
        const ba=level(l,...a),bd=level(l,...d)
        if(y+v<=ba+bd+eps)continue
        const width=Math.hypot(a[0]-d[0],a[1]-d[1])
        const U=point(a,ba-.08),V=point(d,bd-.08),L=point(a,y),R=point(d,v)
        if(clad)clad(U,V,L,R,width,rim,index,steps[k-1]*Math.hypot(x-u,z-w))
        else b.face('plaster',paint,U,V,R,L,[0,ba,width,bd,width,v,0,y],[.59,.59,.95,.95])
      }
    }
    if(!porch||!near)return
    b.face('paint',soffit,...porch.soffit)
    if(portico.framing){
      // Let the beam overlap the top course at the open corner. The
      // offset lap boards otherwise leave slivers of sky above a door
      // and at the exposed ends of the two weatherboard walls.
      const [drop,beam,width]=portico.framing,[A,B,C,D]=porch.soffit
      const trim=sections.trim,front=lines[(portico.side+3)%lines.length]
      const y=A[1]
      const beamAt=(p,q,d,t)=>{
        const edge=([x,,z])=>[x,y-d+t*.5,z]
        b.line(...edge(p),...edge(q),t,width,trim)
      }
      beamAt(A,D,drop*.49,beam*.74)
      beamAt(D,C,drop,beam)
      beamAt(A,B,.039,.074)
      beamAt(B,C,.039,.074)
      for(const [x,h,z] of [A,B,C,[front.u,roof(front.u,front.v)-.095,front.v]]){
        const low=b.ground(x,z)-.254
        b.at(x,(low+h)*.5,z,Math.atan2(-s,c),()=>{
          b.box(0,0,0,width*.75,h-low+.015,width*.75,trim,'paint',.597)
        })
      }
    }
    for(const [x,y,z,width] of porch.posts){
      const ground=b.ground(x,z)-.17
      b.box(x,(y+ground)*.5,z,width,y-ground+.025,width,sections.post??sections.trim,'paint',.62)
    }
  }
  return Object.assign(roof,{sides,join,porch,carport})
}
