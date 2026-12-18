// Production glasshouses and small glazed garden sheds. The mapped shell
// remains closed. Every roof plane, perimeter frame and panel edge follows
// the same measured building footprint and roof datum.
import {clamp} from './world.js'
import {shade} from '../mesh.js'
import {serviceRole} from './architecture-service-plan.js'
import {groundAt} from './streetscape-height.js'
import {frontage} from './architecture-front.js'

// Dominant ridge counts in 2024 surface profiles, cross-checked against
// the aerial strips. Negative counts run transverse to the longer axis.
// Keep a single span wherever separate roof bands cannot be resolved.
const bands=new Map([
  [2738391,-9],[2665985,4],[2675674,3],[3673664,2],[2563496,4],[2563497,3],
  [-1365863267,2],[3713842,-17],[2749353,-15],[3716392,2],[4038206,-10],[4244377,-17],
  [5215498,3],[-775440013,8],[-1111238963,2],[1172027,-12],[1172029,2],[5215439,-7],
  [1176332,-10],[-1081720154,2],[5364904,2],[5368922,3],[4191592,4],[4221873,-6],
  [-770070057,2],[4170723,2],[4170736,2],[4200139,3],[4190753,-12],[4190754,-12],
  [4231471,2],[4231472,2],[4197750,2],[4181869,2],[4181870,3],[4230056,2],
  [4231668,2],[5065499,2],
])
const hoops=new Set([2675674,3673664,2563496,2563497,3713842,5215498,5215439,5364904,5368922,4191592,4221873,4200139,4190753,4190754,4181870])
const rail=0x9ba7a5,channel=0x72817d,frameMetal=0xc5ceca

function frame(outline,lines,cross=false){
  const e=lines.reduce((a,e)=>a.w>e.w?a:e)
  let u=0,v=0
  for(const f of lines){
    const c=e.nx*f.nx+e.nz*f.nz
    if(Math.abs(c)>.974){
      u+=Math.sign(c)*f.w*f.nz
      v-=Math.sign(c)*f.w*f.nx
    }
  }
  const h=Math.hypot(u,v)
  let c=u/h,s=v/h
  if(cross)[c,s]=[-s,c]
  if(c<0){c=-c;s=-s}
  let a=Infinity,d=-Infinity,g=Infinity,k=-Infinity
  for(const [x,z] of outline){
    const t=x*c+z*s,b=z*c-x*s
    a=Math.min(a,t)
    d=Math.max(d,t)
    g=Math.min(g,b)
    k=Math.max(k,b)
  }
  const origin=[c*a-s*g,c*g+s*a]
  return {c,s,origin,length:d-a,width:k-g}
}

// Local ridge frame. Keeping v identical for envelope clipping, the sill
// hardware and roof construction prevents open seams at narrow returns.
function profile(m,outline,lines,level){
  const r=m.r,band=bands.get(m.id)||1
  const q=frame(outline,lines,band<0)
  const [x,z]=q.origin
  q.u=(i,j)=>(i-x)*q.c+(j-z)*q.s
  q.v=(i,j)=>(j-z)*q.c-(i-x)*q.s
  q.count=Math.abs(band)
  q.pitch=q.width/q.count
  q.flat=!r[8]||r[4]-r[3]<2
  q.round=hoops.has(m.id)&&!q.flat
  q.chords=q.flat?1:q.round?(level>=2?4:8):2
  q.sections=q.chords*q.count
  q.unit=q.width/q.sections
  q.peak=(r[2]+r[4])*.1
  q.rise=q.flat?0:Math.min(.1*(r[4]-r[3]),q.pitch*.413)
  const y=t=>q.peak-q.rise*(q.round?1-Math.sqrt(Math.max(0,4*t*(1-t))):Math.abs(1-2*t))
  q.y=Array.from({length:q.sections+1},(_,i)=>y((i%q.chords)/q.chords))
  q.top=v=>{
    const k=clamp(v/q.unit,0,q.sections)
    const a=Math.min(q.sections-1,Math.floor(k))
    return q.y[a]+(k-a)*(q.y[a+1]-q.y[a])
  }
  q.rib=Math.min(1.65,Math.max(.978,q.length/Math.round(q.length/1.338)))
  const red=r[5]>>16&255,green=r[5]>>8&255,blue=r[5]&255
  const shadeNet=r[5]&&green>red+5&&blue>=red-4
  const cover=shadeNet?0x769f98:r[5]&&green<165?0x9eaba4:0xc3cdc6
  q.colour=shade(cover,r[5]?clamp(.31+(green+red+blue)*.001077,.594,1.147):.786)
  return q
}

// Top-down sweep through the exact outline, including offset wings.
// A slice is split at each roof crease as well as every plan corner.
function slopes(b,q,outline){
  const p=outline.map(([x,z])=>[q.u(x,z),q.v(x,z)])
  const sections=Array.from({length:q.sections+1},(_,i)=>i*q.unit)
  const cuts=[...sections,...p.map(v=>v[1])].sort((a,b)=>a-b)
  const spans=[]
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [l,k]=p[j],[r,h]=p[i]
    if(Math.abs(h-k)<.00001)continue
    spans.push({a:Math.min(k,h),b:Math.max(k,h),u:v=>l+(r-l)*(v-k)/(h-k)})
  }
  function intervals(v){
    return spans.filter(t=>t.a<v&&t.b>v).sort((a,b)=>a.u(v)-b.u(v))
  }
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],d=cuts[i]
    if(d-a<.00001)continue
    const at=intervals((a+d)*.5)
    for(let k=1;k<at.length;k+=2){
      const l=at[k-1],r=at[k]
      const A=[l.u(a),q.top(a),a],B=[l.u(d),q.top(d),d]
      const C=[r.u(d),q.top(d),d],D=[r.u(a),q.top(a),a]
      const uv=([u,,v])=>[u/q.rib,v]
      if(Math.abs(A[0]-D[0])<.0001)
        b.face('growPane',q.colour,A,B,C,null,[...uv(A),...uv(B),...uv(C)])
      else if(Math.abs(B[0]-C[0])<.0001)
        b.face('growPane',q.colour,A,B,D,null,[...uv(A),...uv(B),...uv(D)])
      else b.face('growPane',q.colour,A,B,C,D,[...uv(A),...uv(B),...uv(C),...uv(D)])
    }
  }
  if(q.flat||b.level>=2)return
  for(let i=1;i<2*q.count;i++){
    const v=q.pitch*i*.5,top=q.top(v),at=intervals(v)
    const ridge=i%2===1
    for(let k=1;k<at.length;k+=2){
      const l=at[k-1].u(v),r=at[k].u(v),span=r-l
      if(span<.086)continue
      const gutter=!ridge
      b.box((l+r)*.5,top-(gutter?.023:0),v,span,gutter?.136:.071,gutter?.193:.091,gutter?channel:frameMetal,'metal')
      if(!ridge||q.round||span<6.4||b.level)continue
      // A run of open ridge vents. The lower leaf casts its own thin
      // shadow across the cold frame. End sections remain closed.
      const size=1.85,out=Math.min(1.11,q.pitch*.251)
      const n=Math.min(Math.ceil(19/q.count),Math.floor(span/7.51))
      for(let j=0;j<n;j++){
        const x=l+span*(j+.5)/n
        if(x-size*.6<l||x+size*.6>r)continue
        const f=intervals(v+out)
        if(!f.some((a,h)=>h%2===1&&f[h-1].u(v+out)<x-size*.5&&a.u(v+out)>x+size*.5))continue
        const u=x-size*.5,y=q.top(v+out)+Math.min(.381,q.rise*.55)
        b.face('growPane',shade(q.colour,.841),[u,top+.029,v],[u,y,v+out],[u+size,y,v+out],[u+size,top+.029,v],
          [0,v,0,v+out,1,v+out,1,v])
        b.box(x,y,v+out,size+.027,.049,.062,frameMetal,'metal')
        for(const end of [u,u+size])b.line(end,top+.029,v,end,y,v+out,.039,.039,rail,'metal')
      }
    }
  }
}

function portal(b,g,w,h){
  const t=g.t,y=g.y
  if(w<.626||h<1.587)return
  b.at(t,y,0,0,()=>{
    // Sliding nursery door on an external upper runner.
    const u=.5*w,d=.057
    b.box(0,h*.5,d*.3,w+.081,h,.036,0x334641,'metal')
    b.face('growPane',0x899893,[-u,0,d],[u,0,d],[u,h,d],[-u,h,d],
      [0,-24,w,-24,w,-24-h,0,-24-h])
    for(const a of [-1,1])b.box(u*a,h*.5,d,w<1?.057:.094,h+.027,.071,frameMetal,'metal')
    if(w>1.68)b.box(0,h*.5,d,.081,h,.071,frameMetal,'metal')
    b.box(0,h+.016,d,w+.346,.115,.133,channel,'metal')
    b.box(0,.117,d,w,.235,.074,rail,'metal')
    b.box(0,h*.466,d,w,.052,.071,rail,'metal')
    if(b.level)return
    for(const a of w>1.68?[-1,1]:[1]){
      const at=(w>1.68?.112:u-.132)*a
      b.box(at,1.015,.144,.029,.291,.039,0x425050,'metal')
      for(const high of [.884,1.146])b.box(at,high,.105,.031,.033,.089,0x40494a,'metal')
    }
  })
}

function perimeter(b,q,e,low,gate){
  const ox=e.x,oz=e.z,dx=e.nz,dz=-e.nx
  const a=q.v(ox,oz),d=q.v(e.u,e.v)
  const ramp=t=>a+(d-a)*t/e.w
  const height=t=>q.top(ramp(t))-low
  const grade=t=>groundAt(b,ox+t*dx+e.nx*.141,oz+t*dz+e.nz*.141)-low
  const cuts=[0,e.w]
  const n=Math.max(1,Math.round(e.w/(b.level>=2?8.48:3.414)))
  for(let i=1;i<n;i++)cuts.push(e.w*i/n)
  if(Math.abs(d-a)>.001)for(let i=1;i<q.sections;i++){
    const t=e.w*(i*q.unit-a)/(d-a)
    if(t>.001&&t<e.w-.001)cuts.push(t)
  }
  cuts.sort((x,y)=>x-y)
  const w=gate?Math.min(4.146,gate.w-.086):0
  const h=gate&&Math.min(2.75,height(e.w*.5+gate.t-w*.5)-gate.y-.149,
    height(e.w*.5+gate.t+w*.5)-gate.y-.149,q.peak-q.rise-low-gate.y-.103)
  const r=shade(q.colour,.868)
  b.at(ox,low,oz,e.yaw,()=>{
    const uv=(x,y)=>[x,-9-y]
    for(let i=1;i<cuts.length;i++){
      const left=cuts[i-1],right=cuts[i]
      if(right-left<.00001)continue
      const y=height(left),v=height(right)
      const g=grade(left),k=grade(right)
      const f=Math.min(g+.339,y-.114),l=Math.min(k+.339,v-.114)
      b.face('aggregate',0xb2b3a8,[left,f-.993,0],[right,l-.993,0],[right,l,0],[left,f,0])
      b.face('growPane',r,[left,f,0],[right,l,0],[right,v,0],[left,y,0],
        [...uv(left,f),...uv(right,l),...uv(right,v),...uv(left,y)])
      if(b.level<2){
        if(Math.abs(d-a)<.56)b.line(left,y,0,right,v,0,.089,.118,frameMetal,'metal')
        else b.face('metal',frameMetal,[left,y-.077,.02],[right,v-.077,.02],[right,v,.02],[left,y,.02])
        if(!b.level)b.face('metal',channel,[left,f-.028,.014],[right,l-.028,.014],[right,l+.014,.014],[left,f+.014,.014])
      }
    }
    if(b.level<2){
      for(let j=0;j<n;j++){
        const t=e.w*j/n
        if(gate&&Math.abs(t-.5*e.w-gate.t)<.5*w+.118)continue
        b.line(t,grade(t)+.231,0,t,height(t),0,.082,.084,frameMetal,'metal')
      }
      if(!b.level&&e.w>4.1&&Math.abs(d-a)<.52){
        const runs=Math.ceil(e.w/23.)
        for(let j=0;j<runs;j++){
          const t=.173+e.w*j/runs
          if(gate&&Math.abs(t-.5*e.w-gate.t)<.5*w+.221)continue
          const y=height(t)
          b.line(t,grade(t)+.097,.138,t,y-.161,.138,.074,.074,rail,'metal')
          b.line(t,y-.161,.138,t,y,0,.074,.074,rail,'metal')
          b.box(t,grade(t)+.274,.138,.087,.053,.093,channel,'metal')
        }
      }
    }
    if(gate&&b.level<2)b.at(e.w*.5,0,0,0,()=>portal(b,gate,w,h))
  })
}

export function greenhouse(b,m,outline,lines,low){
  if(serviceRole(m.id)!=='greenhouse')return false
  return fittedGreenhouse(b,m,outline,lines,low,profile(m,outline,lines,b.level))
}

export function fittedGreenhouse(b,m,outline,lines,low,q){
  const [x,z]=q.origin
  b.at(x,0,z,Math.atan2(-q.s,q.c),()=>slopes(b,q,outline))
  const f=frontage(b,m,lines)
  for(const e of lines)perimeter(b,q,e,low,e===f.front?f.garage||f.service:null)
  return true
}
