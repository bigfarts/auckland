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

export class Surface{
  constructor(){this.p=[];this.c=[];this.n=[];this.uv=[];this.i=[]}
  vertex(p,n,c,u,v,light=1){
    this.p.push(p.x,p.y,p.z)
    this.n.push(Math.round(n.x*127),Math.round(n.y*127),Math.round(n.z*127))
    const f=255*light
    this.c.push(Math.min(255,Math.round(c.r*f)),Math.min(255,Math.round(c.g*f)),Math.min(255,Math.round(c.b*f)))
    this.uv.push(u,v)
    return this.p.length/3-1
  }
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

// A continuous ring frame follows the bend of each tapered branch. The
// bark runs along the sapwood, including the swelling at fork junctions.
// Sides=3 also works for thin untextured shoots in close leaf clusters.
export function limb(surface,path,radii,sides,colour,{phase=0,root=false,steps=1,rings=0,shade=.97,closed=false}={}){
  const n=path.length-1,curve=steps>1?new T.CatmullRomCurve3(path):null
  const points=curve?curve.getPoints(n*steps):path
  // A continuous circumference avoids a vertical seam on the leader.
  const span=tau*radii[0]/(rings?.96:1.68)
  const repeats=rings||root&&radii[0]>.192?Math.max(1,Math.round(span)):Math.max(.092,span)
  let right=vec(0,0,1),len=0,previous=0
  for(let i=0;i<points.length;i++){
    const p=points[i],l=Math.max(i-1,0),h=Math.min(i+1,points.length-1)
    const tangent=points[h].clone().sub(points[l]).normalize()
    if(i)len+=p.distanceTo(points[i-1])
    if(Math.abs(right.dot(tangent))>.985)right=Math.abs(tangent.y)<.91?up:east
    const back=cross(tangent,right)
    right=cross(back,tangent)
    const k=Math.min(n-1,Math.floor(i/steps)),t=i/steps-k
    const r=mix(radii[k],radii[k+1],t)
    const taper=clamp((radii[k]-radii[k+1])/Math.max(.001,path[k].distanceTo(path[k+1])),-.63,.61)
    const base=root?Math.exp(-Math.max(0,p.y)*1.44):0
    const wobble=rings?.176+.319*base:(sides>5?.9:.46)+1.4*base
    const frost=rings?.031*Math.cos(len*rings):0
    const first=surface.p.length/3
    for(let j=0;j<=sides;j++){
      const a=tau*j/sides,c=Math.cos(a),s=Math.sin(a)
      const w=a*4+phase+len*.32,q=7*a-phase+len*.52
      const flute=(.051*Math.sin(w)+.034*Math.sin(q)+.023*Math.cos(2*a+phase))*wobble
      const slope=(.204*Math.cos(w)+.238*Math.cos(q)-.046*Math.sin(2*a+phase))*wobble*.7
      const normal=right.clone().multiplyScalar(c).addScaledVector(back,s)
      const pt=move(p,normal,r*(1+flute+frost))
      normal.addScaledVector(right,s*slope).addScaledVector(back,-c*slope)
        .addScaledVector(tangent,taper+(rings?.21*Math.sin(len*rings):0)).normalize()
      const ao=(1-base*.55)*clamp(.947+flute*1.5+frost*5,.47,1.13)*shade
      surface.vertex(pt,normal,colour,phase+j*repeats/sides,len*.526+phase*.35,ao)
      if(i&&j)surface.quad(previous+j-1,first+j-1)
    }
    // Overlapping fork bases turn away from their parent. Close the
    // exposed crescent with a short dome in the same bark frame.
    if(closed&&(!i||i===points.length-1)){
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
export function spray(surface,o,u,v,width,length,col,box,fold,twisted=false){
  const [left,low,right,high]=boxes[box],normal=cross(u,v)
  const cols=fold?2:1,rows=fold>1?2:1
  for(let j=0;j<=rows;j++){
    const t=j/rows
    const mid=move(o,v,length*t).addScaledVector(normal,width*fold*.078*t*t)
    // A small lateral keeps its rolling outer edge and a different
    // normal on either side, even when its centre crease is subpixel.
    const twist=(fold||twisted)?.38*t*Math.sin(o.x*2.43+o.y):0
    const edge=move(u,normal,twist).normalize()
    const n=move(normal,u,-twist).addScaledVector(v,-.17*fold*t)
    for(let i=0;i<=cols;i++){
      const x=i/cols-.5
      const pt=move(mid,edge,width*x).addScaledVector(normal,-width*Math.abs(x)*.23*fold)
      const k=surface.vertex(pt,move(n,edge,x*.96).normalize(),col,
        mix(left,right,i/cols),mix(low,high,t),.69+.31*t)
      if(i&&j)surface.quad(k-cols-2,k-1)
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
