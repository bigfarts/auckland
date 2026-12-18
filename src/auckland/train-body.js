import * as T from '../../vendor/three/three.module.js'

// Metres above the running rails, +Z towards the cab and +X to the
// driver's left. Each shell uses a single opaque batch and a second
// pass for its real openings, with moving hardware in the same batches.
export const Finish=Object.freeze({
  paint:0, steel:1, pane:2, lining:3, cloth:4, rail:5, light:6, decal:7,
  number:8, headboard:9, passenger:10, head:11, marker:12, tail:13,
  chassis:14, screen:15, divider:16, vent:17, floor:18, tread:19,
  cab:20, sideboard:21, lamp:22, rubber:23, display:24, driver:25,
  panel:26, fabric:27, hiVis:28, skin:29, huia:30, button:31, clothTop:32, hairstyle:33, phone:34, ceiling:35,
  moquette:36, diamond:37
})
export const Animation=Object.freeze({fixed:0,plus:1,minus:2,step:3,pantograph:4,wheel:5,wiper:6,blade:7,driver:8,dieselWiper:9,upper:10,shoe:11,damper:12,seated:13,portrait:14})
export const paint=(rgb,finish=0,rough=.48,metal=.034)=>({
  rgb,finish,rough:Math.round(255*rough),metal:Math.round(255*metal)
})
const {pane,screen,divider}=Finish
export const steel=paint(0xb3b8b9,Finish.steel,.32,.58)
export const lightAlloy=paint(0xcdd1cf,Finish.steel,.29,.456)
export const stainless=paint(0x929a9b,Finish.steel,.21,.812)
export const iron=paint(0x484441,Finish.chassis,.56,.33)
export const dark=paint(0x212429,Finish.chassis,.61,.185)
export const seal=paint(0x14161a,Finish.rubber,.766)
export const ink=paint(0x080d13,0,.37)
export const glass=paint(0x354549,pane,.14,.14)
export const windscreen=paint(0x374245,screen,.115,.085)
export const clear=paint(0x4f5858,divider,.173,.075)
export const bright=paint(0xf5f2e8,Finish.light)
export const decal=paint(0xffffff,Finish.decal,.413,.016)
export const number=paint(0xffffff,Finish.number,.378,.043)
export const headboard=paint(0xffa736,Finish.headboard)
export const passenger=paint(0xff9f35,Finish.passenger)
export const sideboard=paint(0xffa437,Finish.sideboard)
export const grill=paint(0x5d5c58,Finish.vent,.46,.486)

const scale=(v,k)=>[v[0]*k,v[1]*k,v[2]*k]
export const lerp=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t)
const delta=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]]
const unit=v=>scale(v,1/(Math.hypot(...v)||1))
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const sides=[-1,1]
export const reverseUV=([a,b,c,d])=>[b,a,d,c]
const zero=[0,0]
const plane=[[0,0],[1,0],[1,1],[0,1]]
const illuminated=new Set([Finish.floor,Finish.lining,Finish.ceiling,Finish.tread,Finish.cloth,Finish.rail])

class Batch{
  constructor(){
    this.p=[]
    this.n=[]
    this.uv=[]
    this.albedo=[]
    this.surface=[]
    this.index=[]
  }
  vertex(point,normal,uv,material,animation){
    const {rgb,rough,metal,finish}=material
    this.p.push(point[0],point[1],point[2])
    this.n.push(Math.round(normal[0]*127),Math.round(normal[1]*127),Math.round(normal[2]*127))
    this.uv.push(uv[0],uv[1])
    this.albedo.push((rgb>>16)&255,(rgb>>8)&255,rgb&255)
    this.surface.push(finish,rough,metal,animation)
  }
  add(points,material,animation,coords,normals){
    const count=points.length,start=this.p.length/3
    const n=normals?null:unit(cross(delta(points[0],points[1]),delta(points[0],points[2])))
    for(let i=0;i<count;i++){
      const point=points[i]
      const normal=normals?normals[i]:n
      const uv=coords?coords[i]:count===4?plane[i]:zero
      this.vertex(point,normal,uv,material,animation)
      if(i>1)this.index.push(start,start+i-1,start+i)
    }
  }
  // Subdivide broad interior panels for the baked local illumination.
  // Keep the same winding and hard seams as the original quad.
  panel(points,material,animation){
    const [a,b,c,d]=points
    const x=delta(a,b),y=delta(a,d)
    const w=Math.hypot(...x),h=Math.hypot(...y)
    if(w*h<.116||w<.046||h<.046||Math.max(w,h)<.51)return false
    const pitch=material.finish===Finish.floor?.213:.327
    const m=Math.ceil(w/pitch),n=Math.ceil(h/pitch)
    const normal=unit(cross(x,y))
    if(Math.hypot(...normal)<.1)return false
    for(let j=0;j<=n;j++){
      const p=lerp(a,d,j/n),q=lerp(b,c,j/n)
      const start=this.p.length/3
      for(let i=0;i<=m;i++){
        this.vertex(lerp(p,q,i/m),normal,zero,material,animation)
        const u=start+i,v=u-m-1
        if(i&&j)this.index.push(v-1,v,u,v-1,u,u-1)
      }
    }
    return true
  }
  geometry(){
    if(!this.p.length)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true))
    g.setAttribute('color',new T.Uint8BufferAttribute(this.albedo,3,true))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('surface',new T.Uint8BufferAttribute(this.surface,4))
    g.setIndex(this.index)
    g.computeBoundingSphere()
    return g
  }
}

export function roundRect(cx,cy,w,h,r,steps=3){
  const contour=[]
  const u=w*.5-r,v=h*.5-r
  for(let j=0;j<4;j++){
    const x=cx+(j===0||j===3?u:-u)
    const y=cy+(j<2?v:-v)
    for(let i=0;i<=steps;i++){
      const a=(j+i/steps)*Math.PI*.5
      contour.push([x+r*Math.cos(a),y+r*Math.sin(a)])
    }
  }
  return contour
}

export class Body{
  constructor(level){
    this.level=level
    this.close=level===0
    this.near=level<2
    this.solid=new Batch()
    this.windows=new Batch()
    this.motion=Animation.fixed
  }
  finish(){
    return {opaque:this.solid.geometry(),glass:this.windows.geometry()}
  }
  face(points,material,uv,normals){
    const k=material.finish
    if(this.close&&points.length===4&&!uv&&!normals&&illuminated.has(k)&&
      this.solid.panel(points,material,this.motion))return
    const batch=k===pane||k===screen||k===divider?this.windows:this.solid
    batch.add(points,material,this.motion,uv,normals)
  }
  side(x,y,z,w,h,m,uv){
    const u=Math.sign(x)*w*.5,v=h*.5
    this.face([[x,y-v,z+u],[x,y-v,z-u],[x,y+v,z-u],[x,y+v,z+u]],m,uv)
  }
  end(z,x,y,w,h,m,uv){
    const u=Math.sign(z||1)*w*.5,v=h*.5
    this.face([[x-u,y-v,z],[x+u,y-v,z],[x+u,y+v,z],[x-u,y+v,z]],m,uv)
  }
  deck(x,y,z,w,d,m,uv){
    const a=w*.5,c=d*.5
    this.face([[x-a,y,z+c],[x+a,y,z+c],[x+a,y,z-c],[x-a,y,z-c]],m,uv)
  }
  box(x,y,z,w,h,d,m){
    const a=x-w*.5,b=x+w*.5,c=y-h*.5,e=y+h*.5,f=z-d*.5,g=z+d*.5
    const p=[a,c,f],q=[b,c,f],r=[b,c,g],s=[a,c,g]
    const t=[a,e,f],u=[b,e,f],v=[b,e,g],w0=[a,e,g]
    this.face([p,q,r,s],m)
    this.face([w0,v,u,t],m)
    this.face([p,t,u,q],m)
    this.face([r,v,w0,s],m)
    this.face([p,s,w0,t],m)
    this.face([r,q,u,v],m)
  }
  // Join matching rings, with an optional open seam for a curved strip.
  skin(a,b,m,closed=true){
    const n=a.length
    for(let i=0;i<(closed?n:n-1);i++){
      const j=(i+1)%n
      this.face([a[i],a[j],b[j],b[i]],m)
    }
  }
  // Vertex normals meet across the ring seams. A shared vertex per
  // intersection keeps the close carriages within 16-bit index buffers.
  loft(rings,normals,material,closed=true){
    const b=this.solid,n=rings[0].length
    for(let k=0;k<rings.length;k++){
      const start=b.p.length/3
      for(let i=0;i<n;i++){
        b.vertex(rings[k][i],normals[k][i],zero,material,this.motion)
        if(!k||!closed&&i+1===n)continue
        const a=start+i,c=start+(i+1)%n
        b.index.push(a-n,c-n,c,a-n,c,a)
      }
    }
  }
  rod(from,to,r,m,n=6,tip=r,caps=true){
    const d=unit(delta(from,to)),e=unit(cross(d,Math.abs(d[1])<.89?[0,1,0]:[1,0,0])),f=cross(d,e)
    const near=[],far=[],normals=[]
    const slope=(r-tip)/(Math.hypot(...delta(from,to))||1)
    for(let i=0;i<n;i++){
      const a=i*(Math.PI*2/n)
      const x=Math.cos(a),y=Math.sin(a)
      const v=e.map((b,k)=>x*b+y*f[k])
      near.push(from.map((b,k)=>b+r*v[k]))
      far.push(to.map((b,k)=>b+tip*v[k]))
      normals.push(unit(v.map((b,k)=>b+slope*d[k])))
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      this.face([near[i],near[j],far[j],far[i]],m,null,[normals[i],normals[j],normals[j],normals[i]])
    }
    if(caps){
      this.face(near.reverse(),m)
      this.face(far,m)
    }
  }
  wire(path,r,m,n=5){
    // Round the bends in a grab rail or air hose, then transport the
    // section around the curve so the elbows have no visible cracks.
    const points=[path[0]]
    for(let i=1;i<path.length-1;i++){
      const p=path[i],a=path[i-1],b=path[i+1]
      const u=Math.hypot(...delta(a,p)),v=Math.hypot(...delta(b,p))
      const d=Math.min(u*.38,v*.38,2.86*r)
      if(!this.close||r<.011||d<.009){points.push(p);continue}
      const left=lerp(p,a,d/u),right=lerp(p,b,d/v)
      points.push(left,lerp(lerp(left,p,.5),lerp(p,right,.5),.5),right)
    }
    points.push(path.at(-1))
    this.tube(points,points.map(()=>r),m,n)
  }
  tube(path,radii,m,n=7){
    const rings=[],normals=[]
    let start
    for(let i=0;i<path.length;i++){
      const lo=Math.max(0,i-1),hi=Math.min(path.length-1,i+1)
      const d=delta(path[lo],path[hi]),tangent=unit(d),p=path[i]
      if(!start||Math.abs(start[0]*tangent[0]+start[1]*tangent[1]+start[2]*tangent[2])>.966)
        start=Math.abs(tangent[1])<.89?[0,1,0]:[1,0,0]
      const y=unit(cross(tangent,start)),x=start=cross(y,tangent)
      const slope=(radii[lo]-radii[hi])/(Math.hypot(...d)||1)
      const ring=[],row=[]
      for(let j=0;j<n;j++){
        const a=2*Math.PI*j/n,c=Math.cos(a),s=Math.sin(a)
        const normal=x.map((e,k)=>c*e+s*y[k])
        ring.push(p.map((v,k)=>v+normal[k]*radii[i]))
        row.push(unit(normal.map((v,k)=>v+tangent[k]*slope)))
      }
      rings.push(ring);normals.push(row)
    }
    this.loft(rings,normals,m)
  }
  // Four flat bands between a rectangular aperture and rounded glazing.
  // Recessed inner reveal and rubber moulding give a real depth at eye level.
  window(side,outer,inner,y,z,w,h,r,paneMaterial=glass,jamb=seal){
    const x=outer*side,t=inner*side
    if(!this.near){
      this.side(x,y,z,w,h,jamb)
      this.side(x+.009*side,y,z,w-.075,h-.068,paneMaterial)
      return
    }
    const points=roundRect(z,y,w-.062,h-.062,r,this.close?4:2)
    const paneX=x-.017*side
    const trim=points.map(([a,b])=>[x,b,a])
    const border=points.map(([a,b])=>[x,y+Math.sign(b-y)*h*.5,z+Math.sign(a-z)*w*.5])
    const insert=points.map(([a,b])=>[paneX,b,a])
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length
      if(border[i][1]===border[j][1]&&border[i][2]===border[j][2])
        this.face([trim[i],trim[j],border[i]],jamb)
      else this.face([trim[i],trim[j],border[j],border[i]],jamb)
    }
    this.skin(trim,insert,jamb)
    this.face(side>0?insert.slice().reverse():insert,paneMaterial)
    if(this.close&&inner<outer-.02){
      const inside=points.map(([a,b])=>[t,b,a])
      this.skin(insert,inside,jamb)
      for(let i=0;i<points.length;i++){
        const j=(i+1)%points.length
        const a=[t,border[i][1],border[i][2]],b=[t,border[j][1],border[j][2]]
        if(a[1]===b[1]&&a[2]===b[2])this.face([inside[i],inside[j],a],jamb)
        else this.face([inside[i],inside[j],b,a],jamb)
      }
    }
  }
}
