import * as T from '../vendor/three/three.module.js'
import {TAU,Build,V,mix,clamp,shade} from './mesh.js'
import {reflections} from './materials.js'

// A pair of headlamps made in the native space of the cab. The lens
// curves around the wing. The inner bowl has concentric rows of facets,
// while the separate outer indicator has a vertical fluted reflector.
export function opticsMaterial(key){
  const cover=key==='lens'
  const m=new T.MeshStandardMaterial({
    vertexColors:true,roughness:cover?.15:.24,metalness:cover?.068:.43,
    side:T.DoubleSide,transparent:cover,opacity:cover?.25:1,depthWrite:true
  })
  if(cover)m.defines={USE_UV:''}
  m.forceSinglePass=true
  reflections(m,key)
  return m
}
const start=[.493,.552,.626,.706,.771,.828,.877,.906,.915]
const end=[.541,.594,.65,.718,.78,.827,.866,.891,.904]
const low=[2.468,2.456,2.453,2.444,2.437,2.411,2.349,2.24,2.106]
const high=[2.426,2.418,2.407,2.397,2.37,2.31,2.242,2.172,2.121]
function arc(a,t){
  const i=clamp(Math.floor(t),0,a.length-2),s=t-i
  const d=a[Math.max(i-1,0)],e=a[i],f=a[i+1],g=a[Math.min(i+2,a.length-1)]
  return e+.5*s*(f-d+s*(2*d-5*e+4*f-g+s*(3*(e-f)+g-d)))
}
function headlight(b,sign){
  function point(u,v,d=0){
    const i=u*8
    const x=mix(arc(start,i),arc(end,i),v)
    const y=.731+.225*v+.025*Math.sin(1.33*u)*v+.006*u
    const z=mix(arc(low,i),arc(high,i),v)+.012+.018*Math.sin(v*3.14)
    const angle=1.29*Math.pow(Math.max(u,0),2.35)
    return V(sign*(x+d*Math.sin(angle)),y,z+d*Math.cos(angle))
  }
  function tile(id,color,...p){
    if(sign<0)p.reverse()
    b.face(id,color,...p)
  }
  const black=0x242520,silver=0xa7aaa6
  // Narrow, nearly black rubber surround and the rolled aluminium lip.
  for(const edge of [0,1]){
    for(const h of [0,1]){
      const n=h?32:13
      const p=(i,t,d)=>h?point(i/n,edge+(1-2*edge)*t,d):point(edge+(1-2*edge)*t,i/n,d)
      for(let i=0;i<n;i++){
        for(const [a,c,x,y,col] of [[-.013,-.013,-.059,-.006,black],[-.013,.007,-.006,.009,black],
          [.007,.014,.009,.012,0x87847b],[.014,.031,.012,.008,silver],[.031,.045,.008,-.006,0x545750]]){
          tile('optic',col,p(i,a,x),p(i+1,a,x),p(i+1,c,y),p(i,c,y))
        }
      }
    }
  }
  for(let i=0;i<48;i++)for(let j=0;j<12;j++){
    const one=(u,v,d)=>point((i+u)/48,(j+v)/12,d)
    const outer=i>25
    const dark=j===0||j===11
    const d=outer&&i%2?.0002:-.0028
    const c=outer?(i%2?0x9b9c8c:0xb7b59e):0x797e77
    tile('optic',dark?0x4d4e48:c,one(0,0,-.002),one(1,0,d),one(1,1,d),one(0,1,-.002))
  }
  // Vacuum-metallised parabolic reflector. Vary the radial slope
  // across each sector to make highlights move as the eye passes by.
  const dish=(i,t,z)=>point(.278+.214*t*Math.cos(i),.488+.401*t*Math.sin(i),z)
  const count=48
  for(let i=0;i<count;i++){
    const a=TAU*i/count,k=TAU*(i+1)/count
    for(const [r,s,d,h,c] of [[0,.113,.009,.011,0xeae8de],[.113,.174,.011,.005,0x46453d],
      [.174,.231,.004,.0009,0x656665],[.231,.466,.0009,.002,0xb3b5b1],[.466,.687,.002,.0035,0xb6bbb3],
      [.687,.882,.0035,.007,0xc8c9bd],[.882,.949,.007,.013,0xcfcdc3],[.949,1,.013,.002,0x75786c],
      [1,1.032,.002,.001,0x363938]]){
      const offset=.00088*(i%3-1)*s
      const tone=.95+.083*Math.cos(i*7.42)+.11*Math.sin(a)
      tile('optic',shade(c,tone),dish(a,r,d),dish(a,s,h+offset),dish(k,s,h-offset),dish(k,r,d))
    }
  }
  for(let j=0;j<12;j++){
    const p=(t,u,d)=>point(u,(j+t)/12,d)
    tile('optic',0x35362f,p(0,.522,.006),p(0,.542,.008),p(1,.542,.008),p(1,.522,.006))
    tile('optic',0xb1b0a9,p(0,.542,.008),p(0,.549,.002),p(1,.549,.002),p(1,.542,.008))
  }
  for(let i=0;i<15;i++){
    const x=.584+i*.021
    const p=(t,v,d)=>point(x+t*.021,v,d)
    for(const [v,w] of [[.111,.43],[.43,.681],[.681,.914]]){
      const c=(v===.43&&Math.abs(i-6)<3)?0xb88552:0xadaba0
      tile('optic',c,p(0,v,.001),p(.48,v,.005),p(.48,w,.005),p(0,w,.001))
      tile('optic',shade(c,.62),p(.48,v,.005),p(1,v,.001),p(1,w,.001),p(.48,w,.005))
    }
  }
  // The slightly yellowed moulded cover has a continuous normal field.
  const glass=(u,v)=>point(u,v,.011+.009*Math.sin(u*Math.PI)*Math.sin(v*Math.PI))
  const layer=b.batch('lens'),N=40,M=10
  for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
    const u=i/N,v=j/M,p=glass(u,v)
    const normal=glass(u+.002,v).sub(glass(u-.002,v))
      .cross(glass(u,v+.002).sub(glass(u,v-.002))).normalize().multiplyScalar(sign)
    const t=layer.p.length/3
    b.vert(layer,p,normal,new T.Color(0xa4a492),u,v)
    if(i&&j){
      const a=t-M-2,c=t-1,e=a+1
      if(sign>0)layer.i.push(a,c,t,a,t,e)
      else layer.i.push(a,t,c,a,e,t)
    }
  }
}
export function coachLamps(){
  const group=new T.Group()
  const b=new Build(group,{optic:opticsMaterial('optic'),lens:opticsMaterial('lens')})
  for(const side of [-1,1])headlight(b,side)
  b.flush('Cab')
  return group.children.slice()
}

// The tourer's lamp wraps across the tailgate seam and around each rear
// quarter. The reversing/indicator band shares the smoked red surround.
function rearLamp(b,sign){
  const lowerX=[.431,.497,.553,.619,.676,.733,.787,.809,.817]
  const upperX=[.424,.486,.55,.615,.664,.724,.76,.782,.802]
  const lowerZ=[2.4,2.391,2.382,2.378,2.362,2.334,2.274,2.202,2.12]
  const upperZ=[2.392,2.384,2.374,2.362,2.344,2.31,2.261,2.202,2.126]
  const p=(u,v,d)=>{
    const q=Math.max(0,1.-Math.min(v,1-v)*4.3)
    const i=8*u+q*q*(.52-u*.842)
    const x=mix(arc(lowerX,i),arc(upperX,i),v)
    const y=.642+.036*Math.max(1-u*2.8,0)**2+.252*v+.019*Math.sin(2.65*u)*v+.006*(1.-u)
    const z=mix(arc(lowerZ,i),arc(upperZ,i),v)+.016*Math.sin(3.14*v)
    const theta=1.485*clamp(u*u+.09,0,1)
    return V(sign*(x+d*Math.sin(theta)),y,-z-d*Math.cos(theta))
  }
  const quad=(id,c,a,d,e,f)=>sign<0?b.face(id,c,a,d,e,f):b.face(id,c,f,e,d,a)
  const red=0xbd0614
  for(let side=0;side<2;side++)for(let s=0;s<2;s++){
    const n=side?32:14
    const pt=(i,o,d)=>side?p(i/n,s+(1-2*s)*o,d):p(s+(1-2*s)*o,i/n,d)
    for(let i=0;i<n;i++)for(const [lo,hi,a,c,tint] of [
      [0,0,-.048,.008,0x272424],[0,.017,.008,.013,0x292625],
      [.017,.037,.013,.016,0x65101b],[.037,.059,.016,.008,0x931120]]){
      quad('optic',tint,pt(i,lo,a),pt(i+1,lo,a),pt(i+1,hi,c),pt(i,hi,c))
    }
  }
  const bands=[
    [0,.097,0x53040c],[.097,.189,0xbd1b20],[.189,.263,0x8c0810],[.263,.304,0x470815],
    [.304,.43,0xd60211],[.43,.52,0xeb0c0c],[.52,.577,0x8d0003],[.577,.636,0x470611],
    [.636,.738,0x9b958a],[.738,.786,0x620011],[.786,.855,red],[.855,.913,0xe32b28],
    [.913,1,0x800408]]
  for(let j=0;j<40;j++){
    const u=j/40,w=(j+1)/40
    const rim=v=>Math.pow(Math.abs(2*v-1),3)
    for(const [a,c,col] of bands){
      const indicator=a===.636
      const color=indicator?(u<.14||u>.82?red:u>.64?0xc67821:col):col
      const mid=(a+c)*.5
      const x=(k,v,d)=>p(k,v,d+.006*Math.sin(k*16+2*v)*(1-rim(v))*.16)
      const light=.728+.129*Math.cos(217*u)+.062*Math.sin(5*j)
      quad('optic',shade(color,light*.78),x(u,a,.002),x(w,a,.002),x(w,mid,.007),x(u,mid,.007))
      quad('optic',shade(color,light*1.27),x(u,mid,.007),x(w,mid,.007),x(w,c,.002),x(u,c,.002))
    }
    for(const [a,c] of [[.042,.161],[.161,.298],[.298,.55],[.55,.636],[.636,.738],[.738,.887],[.887,.965]]){
      const layer=(u,v)=>p(u,v,.012+.005*Math.sin(3.14*v))
      const tint=a===.636&&u>.142&&u<.802?0xb1acaa:0x98020f
      const corner=[[u,a],[w,a],[w,c],[u,c]]
      if(sign>0)corner.reverse()
      const points=corner.map(uv=>layer(...uv))
      const normals=corner.map(([s,t])=>layer(s+.002,t).sub(layer(s-.002,t))
        .cross(layer(s,t+.002).sub(layer(s,t-.002))).normalize().multiplyScalar(-sign))
      b.face('lens',tint,...points,corner.flat(),null,normals)
    }
  }
  // The lid opens through the short inner section of the light.
  for(let k=0;k<15;k++){
    const pt=(i,o)=>p(.367+o,i/15,.019)
    quad('optic',0x311018,pt(k,0),pt(k,.012),pt(k+1,.012),pt(k+1,0))
  }
}
export function touringLamps(){
  const group=new T.Group()
  const b=new Build(group,{optic:opticsMaterial('optic'),lens:opticsMaterial('lens')})
  for(const side of [-1,1])rearLamp(b,side)
  b.flush('Touring')
  return group.children.slice()
}
