import {frame} from './architecture-frame.js'
import {tankSurvey} from './architecture-tank-plan.js'
import {tankWorks} from './architecture-tank-works.js'
import {octagon,wiri} from './architecture-tank-steel.js'

const turn=Math.PI*2
const point=(a,h,r)=>[Math.cos(a)*r,h,-Math.sin(a)*r]
const normal=a=>({x:Math.cos(a),y:0,z:-Math.sin(a)})
const shade=(c,k)=>[16,8,0].reduce((q,s)=>q|(Math.round(((c>>s)&255)*k)<<s),0)

// Closed resting tanks have no underside clearance. Carry the smooth
// barrel down through the terrain, keeping a hard break at each roof.
export function tankStructure(b,m){
  const fit=tankSurvey(m.r)
  return fit?tankBody(b,fit,m):false
}

// A paired service plan can survey each lid separately. Keep its
// shared plan out of the single-vessel plant and fitting registers.
export function tankBody(b,fit,m,stays=0){
  const {x,z,r,base,lip,peak,power,family,tint}=fit
  const f=frame(b,[x,z,0],0)
  const concrete=family===1||family===3,small=r<3.6
  // Align the near vertices with the vertical stiffeners. A chord
  // through the middle of a bay would otherwise leave the rib floating.
  const lined=stays>0&&!f.far
  const n=lined&&!f.coarse?(stays<24?stays*2:stays):f.far?(small?12:r<12?18:32):f.coarse?(small?20:36):small?24:r<12?40:64
  const wall=fit.wall??(concrete?(family===3?0xd4d1c4:0xb8b9ad):shade(tint,small?.93:.966))
  const eight=m?.id===3857361
  const mode=concrete?22:family===2?18:25
  const crest=shade(wall,.80),joint=shade(wall,.87)
  const foot=base-Math.max(.94,r*.21)
  const grain=concrete?2:1
  const repeats=Math.round(turn*r/grain)
  const cover=!f.coarse&&fit.cover
  const folds=power===2?(f.far||f.coarse?3:6):1
  const cap=d=>peak-(peak-lip)*(power===2?d*d:d)
  const capNormal=(a,d)=>{
    const slope=power*(peak-lip)/r*(power===2?d:1)
    const len=Math.hypot(1,slope)
    return {x:Math.cos(a)*slope/len,y:1/len,z:-Math.sin(a)*slope/len}
  }
  for(let j=0;j<n;j++){
    const a=turn*j/n,g=turn*(j+1)/n
    const left=(y,d)=>[x+Math.cos(a)*d,y,z-Math.sin(a)*d]
    const right=(y,d)=>[x+Math.cos(g)*d,y,z-Math.sin(g)*d]
    const A=normal(a),B=normal(g)
    function strip(y,t,c,u=r,v=u,lo=1,hi=1,barrel=false){
      if(f.far)f.face(c,point(a,y,u),point(g,y,u),point(g,t,v),point(a,t,v),mode)
      else{
        const count=barrel?stays:repeats
        const a=j*count/n,bx=(j+1)*count/n,v0=(y-base)/grain,v1=(t-base)/grain
        b.face(barrel?'binSheet':concrete?'plaster':family===2?'paint':'metal',c,left(y,u),right(y,u),right(t,v),left(t,v),
          [a,v0,bx,v0,bx,v1,a,v1],[lo,lo,hi,hi],u===v?[A,B,B,A]:null)
      }
    }
    strip(foot,lip,wall,r,r,.72,.99,lined)
    if(!f.far&&!small){
      strip(foot,base+.31,shade(wall,.81),r+.031,r+.028,.66,.92)
      strip(base+.31,base+.365,crest,r+.036,r+.031)
    }
    if(eight)continue
    if(!cover)for(let h=folds;h>0;h--){
      const d=h/folds,e=(h-1)/folds
      if(f.far)f.face(tint,point(a,cap(d),r*d),point(g,cap(d),r*d),
        point(g,cap(e),r*e),e?point(a,cap(e),r*e):null,concrete&&!power?22:25)
      else{
        // Project a single field across the cap. Analytic normals keep
        // a curved reservoir roof smooth through its concentric breaks.
        const vertices=[left(cap(d),r*d),right(cap(d),r*d),right(cap(e),r*e),left(cap(e),r*e)]
        const uv=vertices.flatMap(p=>[(p[0]-x)/grain,(p[2]-z)/grain])
        b.face(concrete&&!power?'plaster':'metal',tint,vertices[0],vertices[1],vertices[2],e?vertices[3]:null,
          uv,null,[capNormal(a,d),capNormal(g,d),capNormal(g,e),capNormal(a,e)])
      }
      // Narrow radial seams follow the measured conical or domed cap.
      if(power&&!small&&m&&!f.far&&!f.coarse&&family!==2&&m.id!==3911893&&m.id!==3726169&&j%2===0){
        f.line(point(a,cap(d)+.024,r*d),point(a,cap(e)+.024,r*e),.039,shade(tint,.862))
      }
    }
    if(f.far)continue
    const rim=small?.034:concrete?.104:.073
    strip(lip-rim*1.4,lip+.018,crest,r+rim*.64,r+rim*.96)
    strip(lip+.018,lip+.017,wall,r+rim*.96,cover?r-.071:r)
    if(f.coarse||lined)continue
    if(cover){
      const y=lip-(lip-base)*.52
      strip(y-.018,y+.023,joint,r+.014,r+.002)
      continue
    }
    const steps=family===3?1:small?3:Math.max(1,Math.round((lip-base)/(concrete?3.12:2.29)))
    for(let k=1;k<steps;k++){
      const y=base+(lip-base)*k/steps
      strip(y-.018,y+.015,joint,r+(small?.013:.019))
      if(small)strip(y+.015,y+.034,wall,r+.013,r)
    }
    if(family===3){
      strip(lip-.48,lip-.21,wall,r+.076)
      strip(lip-.54,lip-.48,crest,r,r+.076)
      strip(lip-.21,lip-.145,wall,r+.076,r+.028)
    }
  }
  if(cover)mouldedCap(b,fit,cap)
  if(!m)return true
  if(eight)octagon(f,fit,n)
  if(family===2)wiri(b,fit,m.id,f)
  tankWorks(b,m,fit)
  const pair=fit.row[17]
  if(pair&&!f.far){
    for(let j=0;j<pair.length;j+=3){
      const u=pair[j]*.01,v=pair[j+1]*.01,t=pair[j+2]*.01
      const y=cap(Math.hypot(u,v)/r)
      const p=h=>[x+u,h,z+v]
      b.pipe(p(y-.095),p(t-.09),.36,0xa2a39b,'metal',.36,10)
      b.pipe(p(t-.096),p(t),.477,0xc7c9bf,'metal',.447,10)
    }
  }
  return true
}

// Twelve radial creases are visible between the small pale bosses.
// Emboss the existing lid instead of laying radial boxes across it.
// The rim, crest and profile remain tied to the surveyed dome.
function mouldedCap(b,fit,cap){
  const {x,z,r,tint,lip,peak,cover:[access,phase,...pips]}=fit
  const phaseAngles=[0,.044,turn/24,turn/12-.044]
  const spoke=j=>{
    const i=j%4,a=phase+Math.floor(j/4)*turn/12+phaseAngles[i]
    const c=Math.cos(a),s=Math.sin(a)
    const tangent=i===1?-.21:i===3?.21:0
    const at=d=>{
      const h=d===1?0:.023*Math.min(1,d*2.4)
      const p=[x+c*d*r,cap(d)-(i?0:h),z+s*d*r]
      const radial=2*(peak-lip)*d/r
      const roll=d?tangent:0,m=Math.hypot(1,radial,roll)
      const n={x:(c*radial-s*roll)/m,y:1/m,z:(s*radial+c*roll)/m}
      return {p,n,uv:[c*d*r,s*d*r],ao:i||!d?1:.77}
    }
    return [0,.25,.5,.75,1].map(at)
  }
  let a=spoke(0)
  for(let j=1;j<=48;j++){
    const next=spoke(j)
    for(let k=1;k<=4;k++){
      const q=[a[k],a[k-1],...(k===1?[]:[next[k-1]]),next[k]]
      b.face('metal',tint,q[0].p,q[1].p,q[2].p,q[3]?.p,q.flatMap(v=>v.uv),q.map(v=>v.ao),q.map(v=>v.n))
    }
    a=next
  }
  // Approximate the small fittings by low tapered bosses. Each is
  // sunk into the sloped lid. Keep its top below the observed crest.
  const boss=(angle,d,w,h,col,n)=>{
    const foot=cap(d/r)
    const at=y=>[x+d*Math.cos(angle),y,z+d*Math.sin(angle)]
    b.pipe(at(foot-w*.61),at(foot+h),w,col,'paint',w*.87,n)
  }
  boss(access,1.36,.255,.137,shade(tint,.774),10)
  for(const a of pips)boss(a,1.252,.093,.088,0xe6efef,6)
}
