// All geometry here lives in a small library of reusable tree or shoot
// coordinate frames. Keep the shared buffers compact even on a 4K display.
import * as T from '../../vendor/three/three.module.js'
import {clamp,mix} from './world.js'

export const tau=Math.PI*2
export const vec=(x,y,z)=>new T.Vector3(x,y,z)
export const up=vec(0,1,0),east=vec(1,0,0)
export const polar=(a,r,y=0)=>vec(Math.cos(a)*r,y,Math.sin(a)*r)
export const between=(a,b,k)=>a.clone().lerp(b,k)
export const move=(a,b,r=1)=>a.clone().addScaledVector(b,r)
export const cross=(a,b)=>vec().crossVectors(a,b).normalize()
export const tint=(n,v=1)=>new T.Color(n).multiplyScalar(v)
export const axisFor=(axis,roll=0)=>cross(axis,Math.abs(axis.y)>.97?east:up).applyAxisAngle(axis,roll)

// All surfaces share the same winding and final GPU attribute formats.
class FoliageSurface{
  constructor(){this.i=[]}
  quad(j,k){
    this.i.push(j,j+1,k+1,j,k+1,k)
  }
  geometry(){
    if(!this.i.length)return null
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('normal',new T.Int8BufferAttribute(this.n,3,true))
    g.setAttribute('color',new T.Uint8BufferAttribute(this.c,3,true))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.i)
    g.computeBoundingSphere()
    return g
  }
}

export class Surface extends FoliageSurface{
  constructor(){super();this.p=[];this.c=[];this.n=[];this.uv=[]}
  get count(){return this.p.length/3}
  vertex(p,n,c,u,v,light=1){
    this.p.push(p.x,p.y,p.z)
    this.n.push(Math.round(n.x*127),Math.round(n.y*127),Math.round(n.z*127))
    const f=255*light
    this.c.push(Math.min(255,Math.round(c.r*f)),Math.min(255,Math.round(c.g*f)),Math.min(255,Math.round(c.b*f)))
    this.uv.push(u,v)
    return this.p.length/3-1
  }
}

function reserve(Type,size,previous){
  const a=new Type(size)
  if(previous)a.set(previous)
  return a
}

// A detailed crown can contain >100,000 vertices. Build these directly
// into typed staging buffers on first sight. Keep full precision until
// the final clearance lift and atlas adjustment. Only the exact used
// range survives geometry(), including after a larger-than-usual shoot.
export class DenseLeaves extends FoliageSurface{
  constructor(size,rootSize=0){
    super()
    this.rootSize=rootSize
    this.count=0
    this.grow(Math.max(1,size))
  }
  grow(size){
    this.size=size
    this.pos=reserve(Float64Array,size*3,this.pos)
    this.tex=reserve(Float64Array,size*2,this.tex)
    this.normals=reserve(Int8Array,size*3,this.normals)
    this.colors=reserve(Uint8Array,size*3,this.colors)
    if(this.rootSize)this.roots=reserve(Float32Array,size*this.rootSize,this.roots)
  }
  // The branch and lamina builders use the current length as a cursor.
  get p(){
    if(this.points?.length!==this.count*3)this.points=this.pos.subarray(0,this.count*3)
    return this.points
  }
  get uv(){
    if(this.coords?.length!==this.count*2)this.coords=this.tex.subarray(0,this.count*2)
    return this.coords
  }
  get n(){return this.normals.subarray(0,this.count*3)}
  get c(){return this.colors.subarray(0,this.count*3)}
  vertex(p,n,c,u,v,light=1){
    const i=this.count
    if(i===this.size)this.grow(i*2)
    const k=i*3,f=255*light
    this.pos[k]=p.x;this.pos[k+1]=p.y;this.pos[k+2]=p.z
    this.normals[k]=Math.round(n.x*127)
    this.normals[k+1]=Math.round(n.y*127)
    this.normals[k+2]=Math.round(n.z*127)
    this.colors[k]=Math.min(255,Math.round(c.r*f))
    this.colors[k+1]=Math.min(255,Math.round(c.g*f))
    this.colors[k+2]=Math.min(255,Math.round(c.b*f))
    this.tex[i*2]=u;this.tex[i*2+1]=v
    this.count++
    return i
  }
  // Folded sprays follow their attachment. The fourth component selects
  // the range of their 3D leaves. Interior needles use their own position.
  anchor(start,a){
    const r=this.roots,d=this.rootSize
    if(d===3&&a.detail===false){
      r.set(this.pos.subarray(start,this.count*3),start)
      return
    }
    const {x,y,z}=a.o,k=a.detail===false?0:1
    for(let j=start/3*d;j<this.count*d;j+=d){
      r[j]=x;r[j+1]=y;r[j+2]=z
      if(d===4)r[j+3]=k
    }
  }
  shootRoots(){
    const d=this.rootSize
    return new T.Float32BufferAttribute(this.roots.subarray(0,this.count*d),d)
  }
}

// Round off the end with a bark-covered shoulder. Thin shoots use a
// single centre. Torn stubs retain their separate exposed end grain.
function seal(surface,p,tangent,first,sides,r,colour,phase,repeats,v,top){
  const axis=tangent.clone().multiplyScalar(top?1:-1)
  let rim=first
  if(top&&sides>=7&&r>.036){
    rim=surface.count
    const centre=move(p,axis,r*.398)
    for(let j=0;j<=sides;j++){
      const d=vec().fromArray(surface.p,3*(first+j)).sub(p)
      const q=move(centre,d,.711)
      const normal=d.normalize().multiplyScalar(.624).addScaledVector(axis,.7815).normalize()
      surface.vertex(q,normal,colour,phase+j*repeats/sides,v+r*.209,.919)
      if(j)surface.quad(first+j-1,rim+j-1)
    }
  }
  const tip=surface.vertex(move(p,axis,r*(top?.571:.357)),axis,colour,phase+.5*repeats,v,top?.854:.681)
  for(let j=rim;j<rim+sides;j++)surface.i.push(tip,top?j:j+1,top?j+1:j)
}

function girthSlopes(path,widths){
  // A monotone cubic interpolant eases changes in taper at bark rings.
  const s=[]
  let d
  for(let k=1;k<path.length;k++){
    const q=(widths[k]-widths[k-1])/Math.max(.001,path[k].distanceTo(path[k-1]))
    s.push(k===1?q:d*q<=0?0:2*d*q/(d+q))
    d=q
  }
  s.push(d)
  return s
}

// Sample the surface actually built for the upright leader, including
// its changing girth and bark grooves. Ease the first visible segment of
// each whorl into that surface instead of leaving a hard circular seam.
function collarAt(g,stem,idx,point,normal,radius){
  const {points,first,sides}=stem
  if(point.y<0||point.y>=points.at(-1).y)return
  let lo=0,hi=points.length-1
  while(hi-lo>1){
    const mid=(lo+hi)>>1
    if(points[mid].y>point.y)hi=mid
    else lo=mid
  }
  const a=points[lo],b=points[hi],t=(point.y-a.y)/Math.max(.001,b.y-a.y)
  const x=mix(a.x,b.x,t),z=mix(a.z,b.z,t),dx=point.x-x,dz=point.z-z
  const q=Math.hypot(dx,dz)
  if(q>.6||q<.001)return
  const u=sides*(Math.atan2(dx,dz)/tau+1),j=Math.floor(u),k=u-j
  const row=(sides+1)*3
  const col=(first+j%sides)*3+row*lo
  const sample=(array,i)=>mix(mix(array[col+i],array[col+i+3],k),
    mix(array[col+row+i],array[col+row+i+3],k),t)
  const distance=q-Math.hypot(sample(g.p,0)-x,sample(g.p,2)-z)
  const span=radius*1.271+.025
  if(distance>=span||distance< -span)return
  const f=clamp(.834-Math.abs(distance)/span*.834,0,1)
  const w=f*f*(3-2*f),p=3*idx
  const blend=vec(sample(g.n,0),sample(g.n,1),sample(g.n,2)).normalize()
  const dot=blend.dot(normal)
  if(dot<-.94)return
  const roll=radius*.121*w*(1-.337*normal.y)
  const n=blend.lerp(normal,1-Math.min(w,.677/(1.001-dot))).normalize()
  g.p[p]+=normal.x*roll;g.p[p+1]+=normal.y*roll;g.p[p+2]+=normal.z*roll
  g.n[p]=Math.round(n.x*127);g.n[p+1]=Math.round(n.y*127);g.n[p+2]=Math.round(n.z*127)
  for(let i=0;i<3;i++)g.c[p+i]=Math.round(mix(g.c[p+i],sample(g.c,i),w))
}


// A continuous ring frame follows the bend of each tapered branch. The
// bark runs along the sapwood, including the swelling at fork junctions.
// Sides=3 also works for thin untextured shoots in close leaf clusters.
export function limb(surface,path,radii,sides,colour,{phase=0,root=false,steps=1,rings=0,shade=.97,closed=false,wood=false,stem=null}={}){
  const n=path.length-1,curve=steps>1?new T.CatmullRomCurve3(path):null
  const points=curve?curve.getPoints(n*steps):path
  // Only the walking meshes use the richer sweep. Keep the original
  // path and exact branch sockets for the adjacent leaf and bud meshes.
  const shaped=wood||(root&&sides>=10&&(steps>1||sides>=13))
  const bevel=closed&&sides>=9&&steps>=3
  const slopeAt=shaped?girthSlopes(path,radii):null
  const collar=shaped&&!root&&steps>=2
  const socket=collar?Math.max(radii[0],points[0].distanceTo(points[1])*.674):1
  // A continuous circumference avoids a vertical seam on the leader.
  const span=tau*radii[0]/(rings?.96:1.68)
  const repeats=rings||root&&radii[0]>.192?Math.max(1,Math.round(span)):Math.max(.092,span)
  let right=vec(0,0,1),len=0,previous=0,along
  for(let i=0;i<points.length;i++){
    const p=points[i],l=Math.max(i-1,0),h=Math.min(i+1,points.length-1)
    const tangent=points[h].clone().sub(points[l]).normalize()
    if(i)len+=p.distanceTo(points[i-1])
    // Parallel transport gives the shortest rotation between successive
    // tangents. It keeps the bark in register at a sharp change in slope.
    if(shaped&&i){
      const turn=1+tangent.dot(along)
      if(turn>.001){
        const step=-right.dot(tangent)/turn
        right.addScaledVector(tangent,step).addScaledVector(along,step)
      }
    }
    along=tangent
    if(Math.abs(right.dot(tangent))>.985)right=Math.abs(tangent.y)<.91?up:east
    const back=cross(tangent,right)
    right=cross(back,tangent)
    const k=Math.min(n-1,Math.floor(i/steps)),t=i/steps-k
    const delta=Math.max(.001,path[k].distanceTo(path[k+1]))
    let r=mix(radii[k],radii[k+1],t)
    let taper=(radii[k]-radii[k+1])/delta
    const end=i===points.length-1
    const cap=(shaped||bevel)&&end&&(!root||path[0].y<0)
    const age=collar?len/socket:0
    const roll=collar&&age<4?Math.exp(-.816*(age-1.349)**2):0
    if(shaped){
      const a=slopeAt[k]+taper,b=-slopeAt[k+1]-taper,m=mix(a,b,t)
      r+=delta*t*(1-t)*m
      taper-=(1-2*t)*m+t*(1-t)*(b-a)
      if(roll>0){
        taper+=.249*roll*(age-1.349)*radii[0]/socket
        r*=1+.153*roll
      }
      if(cap)taper+=.393
    }
    taper=clamp(taper,-.63,.61)
    // A conifer's final extension reaches a single bud. Close a very
    // thin tip directly, avoiding a second ring hidden under needles.
    if(cap&&!closed&&!root&&radii[n]<.009){
      const tip=surface.vertex(p,tangent,colour,phase+.5*repeats,len*.526+phase*.35,.821)
      for(let j=previous;j<previous+sides;j++)surface.i.push(j,j+1,tip)
      break
    }
    const base=root?Math.exp(-Math.max(0,p.y)*1.44):0
    const wobble=rings?.176+.319*base:(sides>5?.9:.46)+1.4*base
    const frost=rings?.031*Math.cos(len*rings):0
    const first=surface.p.length/3
    for(let j=0;j<=sides;j++){
      const a=tau*j/sides,c=Math.cos(a),s=Math.sin(a)
      let flute,slope
      if(shaped&&!rings){
        // Fibres rise from the compression side of a fork. Only use
        // lobes a ring can resolve to keep fine branches from twisting.
        const u=2*a+phase-len*.473,w=3*a-phase+len*.74,q=6*a+phase+len*.39
        const b=sides>=7?.041:0,d=sides>=13?.023:0
        const low=roll*.054
        flute=(.046*Math.cos(u)+b*Math.sin(w)+d*Math.cos(q))*wobble-low*(right.y*c+back.y*s)
        slope=(-.092*Math.sin(u)+3*b*Math.cos(w)-6*d*Math.sin(q))*wobble+low*(right.y*s-back.y*c)
      }else{
        const w=a*4+phase+len*.32,q=7*a-phase+len*.52
        flute=(.051*Math.sin(w)+.034*Math.sin(q)+.023*Math.cos(2*a+phase))*wobble
        slope=(.204*Math.cos(w)+.238*Math.cos(q)-.046*Math.sin(2*a+phase))*wobble*.7
      }
      const normal=right.clone().multiplyScalar(c).addScaledVector(back,s)
      const pt=move(p,normal,r*(1+flute+frost))
      normal.addScaledVector(right,s*slope).addScaledVector(back,-c*slope)
        .addScaledVector(tangent,taper+(rings?.21*Math.sin(len*rings):0)).normalize()
      const ao=(1-base*.55)*clamp(.947+flute*1.5+frost*5,.47,1.13)*shade*(collar&&!i?.69:1)
      const idx=surface.vertex(pt,normal,colour,phase+j*repeats/sides,len*.526+phase*.35,ao)
      if(stem&&len<3.17&&Math.abs(p.x)<1.14&&Math.abs(p.z)<1.14)collarAt(surface,stem,idx,pt,normal,r)
      if(i&&j)surface.quad(previous+j-1,first+j-1)
    }
    // Overlapping fork bases turn away from their parent. Close the
    // exposed crescent with a short dome in the same bark frame.
    if(cap||shaped&&!root&&!i){
      seal(surface,p,tangent,first,sides,r,colour,phase,repeats,len*.526+phase*.35,end)
    }else if(closed&&(!i||end)){
      const normal=tangent.clone().multiplyScalar(i?1:-1)
      const tip=surface.vertex(move(p,normal,r*.354),normal,colour,phase+.5*repeats,len*.526+phase*.35,.646)
      for(let j=first;j<first+sides;j++)surface.i.push(tip,i?j:j+1,i?j+1:j)
    }
    previous=first
  }
  // A lateral can attach between control points. Its actual bearing
  // follows the rendered, rounded arc including the extra rings.
  return points
}

// The photo atlas contains different species of leafy branch. Divide
// curved sprays longitudinally so the two halves can catch light from
// different directions, even when the projection is nearly edge-on.
const boxes=[
  [0,0,1,1],
  [.002,.532,.494,.998],[.504,.532,.998,.998],
  [.002,.003,.494,.524],[.504,.003,.998,.524]
]
// Copy the completed vertex immediately. These working vectors never
// escape or alias a branch point, even on the largest needle sprays.
const basis=vec(),midpoint=vec(),acrossSpray=vec(),localNormal=vec(),vertexPoint=vec(),vertexFacing=vec()
export function spray(surface,o,u,v,width,length,col,box,fold,twisted=false){
  const [left,low,right,high]=boxes[box],normal=basis.crossVectors(u,v).normalize()
  const cols=fold?2:1,rows=fold>1?2:1
  for(let j=0;j<=rows;j++){
    const t=j/rows
    const mid=midpoint.copy(o).addScaledVector(v,length*t).addScaledVector(normal,width*fold*.078*t*t)
    // A small lateral keeps its rolling outer edge and a different
    // normal on either side, even when its centre crease is subpixel.
    const twist=(fold||twisted)?.38*t*Math.sin(o.x*2.43+o.y):0
    const edge=acrossSpray.copy(u).addScaledVector(normal,twist).normalize()
    const n=localNormal.copy(normal).addScaledVector(u,-twist).addScaledVector(v,-.17*fold*t)
    for(let i=0;i<=cols;i++){
      const x=i/cols-.5
      const pt=vertexPoint.copy(mid).addScaledVector(edge,width*x).addScaledVector(normal,-width*Math.abs(x)*.23*fold)
      const face=vertexFacing.copy(n).addScaledVector(edge,x*.96).normalize()
      const k=surface.vertex(pt,face,col,
        mix(left,right,i/cols),mix(low,high,t),.69+.31*t)
      if(i&&j)surface.quad(k-cols-2,k-1)
    }
  }
}

// On the coarser tree meshes the whole photograph is only a few
// dozen pixels across. Include the base of the woody axis on the
// supporting twig. The lowest rows of both images are clear margins.
// Reflect only the photograph, leaving the physical folds, survey
// extents, normals and seasonal group order alone.
export function branchSpray(g,o,u,v,width,length,col,box,fold){
  const first=g.uv.length
  spray(g,o,u,v,width,length,col,box,fold)
  const [left,low,right,high]=boxes[box]
  const reverse=u.x+v.z<0
  const uv=g.uv
  for(let k=first;k<uv.length;k+=2){
    const crease=fold&&uv[k]>left&&uv[k]<right
    if(!box&&crease&&uv[k+1]===high)uv[k]=.543
    else if(reverse)uv[k]=right+left-uv[k]
    if(uv[k+1]===low){
      // Map the joint to the thicker base of the first fork. The
      // narrow stalk alone vanishes as soon as it spans <1 texel.
      // Keep the outer corners low to retain open sky between leaves.
      const cut=(crease||(!box&&!fold)) ? .065 : .031
      uv[k+1]=low+(high-low)*cut
    }
  }
}

// The photographed plane leaves share the same four stalk centres
// at every distance. Stop at the margin above the tip, clear of the
// short, exposed petiole belonging to the next row of the atlas.
const laminaUV=[
  [.248,.525,.2465,.997],[.75,.525,.749,.997],
  [.2504,.023,.247,.501],[.7472,.023,.744,.501]
]

// The central 9–56% of each image is clear of large side lobes.
// Let the widest part of the mesh reach the photographed margin
// to pick up fine edge detail. Keep the stalk and tip well inside.
export function leafTissue(box,x,t){
  const [root,low,tip,high]=laminaUV[box]
  const v=.094+.464*t
  const span=(.15+.064*Math.min(1,2.83*t))*Math.min(1,Math.abs(x)*2.61)
  return [mix(root,tip,v)+Math.sign(x)*span,mix(low,high,v)]
}
export function lamina(g,o,u,v,width,length,col,box,compact,near){
  const [root,low,tip,high]=laminaUV[box],n=cross(u,v)
  const phase=6.81*o.x+8.113*o.y-5.247*o.z+3.871*v.x
  const arch=.102+.132*Math.sin(1.73*phase)
  const twist=.381*Math.cos(phase-.378)
  const cup=.267+.163*Math.sin(phase+1.318)
  const flip=.086*Math.cos(.514*phase)
  // Three folds fan out from the base of the blade. The midrib arcs
  // against the droop, with a different curl in each free lobe.
  function relief(x,t){
    const side=Math.abs(x)
    const sweep=.081*Math.sin(phase+3.86*t)
    const pleat=.042*Math.cos(8.15*(t-1.416*side)+phase)
    return arch*t*(.41+.59*t)+twist*x*(t-.197)-cup*side
      +flip*(x*x*2-t*t*(1-t))+side*(sweep+pleat)
  }
  const rows=near?4:compact?1:2,cols=near?4:2
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    // Trim the clear corners of the four photographs. Carry the
    // attachment, side lobes and leader through every resolution.
    const x=.96*(i/cols-.5)
    const t=!j?.193*Math.abs(x):j===rows?1-.68*Math.abs(x):.817*j/rows
    const pt=move(o,u,width*x).addScaledVector(v,length*t)
      .addScaledVector(n,width*relief(x,t))
    const dx=(relief(x+.018,t)-relief(x-.018,t))/.036
    const dt=(relief(x,t+.018)-relief(x,t-.018))/.036
    const normal=move(n,u,-dx).addScaledVector(v,-dt*width/length).normalize()
    const k=g.vertex(pt,normal,col,mix(root,tip,t)+x*.488,mix(low,high,t),.723+.277*t)
    if(!i||!j)continue
    const a=k-cols-2
    if(x>0)g.quad(a,k-1)
    else g.i.push(a,a+1,k-1,a+1,k,k-1)
  }
}

// The outer lobes of a close spray roll to either side of its shoot.
// Keep the central rib and basal joint fixed. A side shoot joins that
// rib before the outer leaves have reached their full twist.
export function foldedSpray(g,o,u,v,width,length,col,box,fold,rib=.538){
  const [left,low,right,high]=boxes[box],n=basis.crossVectors(u,v).normalize()
  const cols=fold?2:1,rows=fold>1?2:1
  const phase=4.27*o.x+1.811*o.y-2.541*o.z+3.161*u.z
  const skew=.44*Math.sin(phase),wave=.283*Math.sin(phase*1.94+.616)
  const rake=.081*Math.sin(phase*.651+v.x*3.91)
  // Leaves on opposite sides of a deciduous shoot occupy different
  // layers. Bend the two lobes about the load-bearing vein. The main
  // blade remains rooted at o even when viewed parallel to either lobe.
  const spread=box||!fold?.173*fold:.346+.087*(fold-1)+.271*skew
  // One-piece plane laterals have an off-centre stalk on the lower
  // edge. The other folds have an actual centre vertex for the joint.
  const reverse=(box||fold)&&wave<0
  for(let j=0;j<=rows;j++){
    const t=j/rows,turn=skew*t+wave*4*t*(1-t)
    const mid=midpoint.copy(o).addScaledVector(v,length*t).addScaledVector(n,width*fold*.078*t*t)
    // The plane tree photograph begins in the centre of its stalk,
    // 2.4% above the clear margin and slightly left of the axis.
    const root=box?t*.989+.011:t*.976+.024
    for(let i=0;i<=cols;i++){
      const x=i/cols-.5,side=Math.sign(x)
      const curl=Math.sin(phase*1.971+side*.976+t*4.71)
      const free=fold||j
      const angle=free?turn-side*(spread+.247*curl):0
      const sn=Math.sin(angle),cs=Math.cos(angle)
      // When there is no centre vertex, put the contact exactly on
      // the lower edge using the stalk's offset from the UV centre.
      const shift=free?x*(1.029+.093*curl+.041*Math.sin(phase+side)):(box?x:x+.018)
      const pt=vertexPoint.copy(mid).addScaledVector(u,width*shift*cs).addScaledVector(n,width*shift*sn)
        .addScaledVector(v,length*x*t*(rake+.151*curl))
      const normal=vertexFacing.copy(n).multiplyScalar(cs).addScaledVector(u,-.832*sn)
        .addScaledVector(v,-.156*fold*t-x*skew).normalize()
      const tex=box||x!==0?(reverse?1-i/cols:i/cols):(!j?.482:t<1?.461:rib)
      const k=g.vertex(pt,normal,col,mix(left,right,tex),mix(low,high,root),.69+.31*t)
      if(!i||!j)continue
      const a=k-cols-2
      if(i===j)g.quad(a,k-1)
      else g.i.push(a,a+1,k-1,a+1,k,k-1)
    }
  }
}

// A tapered rib with two curved faces. The edges can twist and roll
// independently of the longitudinal droop. Tiny pinnae only need one face.
export function blade(surface,base,dir,across,w,fall,col,segments=3,fold=.24,twist=0,outline=null){
  const len=dir.length()
  if(len<.001)return
  const axis=dir.clone().divideScalar(len)
  const up=move(across,axis,-across.dot(axis)).normalize()
  const bend=cross(up,axis)
  const sides=fold?2:1
  let previous=0
  for(let j=0;j<=segments;j++){
    const k=j/segments,first=surface.p.length/3
    const mid=move(base,dir,k).addScaledVector(fall,k*k)
    const tangent=move(dir,fall,2*k).normalize()
    const lateral=move(up,bend,twist*k)
    const edge=move(lateral,tangent,-lateral.dot(tangent)).normalize()
    const n=cross(edge,tangent)
    const span=w*(outline?outline(k):segments<=2?.77:Math.pow(Math.sin(Math.PI*k),.68))
    // Even the finest strap carries a rounded edge between sample points.
    const crown=fold||(outline?.11:0)
    const point=j===0||j===segments
    if(point)surface.vertex(mid,n,col,.5,k,j?1:.61)
    else for(let i=0;i<=sides;i++){
      const t=i/sides-.5
      const pt=move(mid,edge,span*t).addScaledVector(n,-span*Math.abs(t)*fold)
      surface.vertex(pt,move(n,edge,2.58*crown*t).normalize(),col,i/sides,k,.74+.26*k)
    }
    if(j)for(let i=0;i<sides;i++){
      if(j===1)surface.i.push(previous,first+i+1,first+i)
      else if(point)surface.i.push(previous+i,previous+i+1,first)
      else surface.quad(previous+i,first+i)
    }
    previous=first
  }
}
