// Fit the apparent offset of a single house in its own image when
// alternating samples show agreement along more than one direction.
// Input is the flight in ground coordinates. Geometry never changes.
import {pitch} from './flight-raster.js'
const unit=pitch

// Probe a nominal edge along its outward normal, counting contrast up to
// a fixed limit so a bright car cannot outweigh an entire shaded side.
function profile(area,pixels,a,b,width,range){
  const tx=(b[0]-a[0])/width,tz=(b[1]-a[1])/width
  const {w,h}=area,n=Math.min(23,Math.floor(width*.53))
  const size=2*range+1
  const values=new Float32Array(2*size)
  const ux=-tz,uz=tx
  const dx=Math.round(ux*2),dz=Math.round(uz*2)
  const step=4*(dx+w*dz)
  // Distinct near and far baselines favour a crisp eave over a gradual
  // change of exposure. Pixel coordinates are measured from corners.
  const ns=Math.round(ux*.92),nt=Math.round(uz*.92)
  const near=4*(ns+w*nt)
  const mx=range*Math.abs(ux)+3,mz=range*Math.abs(uz)+3
  const count=[0,0]
  for(let i=0;i<n;i++){
    const u=(i+.5)/n
    const x=(a[0]+(b[0]-a[0])*u)*4,z=(a[1]+(b[1]-a[1])*u)*4
    if(x<mx||x>=w-mx||z<mz||z>=h-mz)continue
    const k=i&1
    count[k]++
    for(let j=-range;j<=range;j++){
      const id=4*(Math.floor(x+ux*j)+w*Math.floor(z+uz*j))
      const p=id+step,q=id-step
      if(pixels[p+3]<240||pixels[q+3]<240)continue
      const red=Math.abs(pixels[p]-pixels[q])
      const green=Math.abs(pixels[p+1]-pixels[q+1])
      const blue=Math.abs(pixels[p+2]-pixels[q+2])
      const d=id+near,e=id-near
      const local=Math.abs(pixels[d]-pixels[e])+2*Math.abs(pixels[d+1]-pixels[e+1])+Math.abs(pixels[d+2]-pixels[e+2])
      const score=.58*Math.min(1,(red+2*green+blue)/245)+.42*Math.min(1,local/181)
      values[range+j+k*size]+=score
    }
  }
  const runs=Math.min(count[0],count[1])
  if(runs<2)return
  for(let k=0;k<2;k++)for(let i=k*size;i<(k+1)*size;i++)values[i]/=count[k]
  return {ux,uz,values,w:Math.sqrt(runs)}
}

function evaluate(sides,range,u,v,part){
  let sum=0
  for(const s of sides){
    const p=range+s.ux*u+s.uz*v,l=Math.floor(p),r=p-l
    const i=l+part*(2*range+1)
    sum+=s.w*(s.values[i]*(1-r)+s.values[i+1]*r)
  }
  return sum
}

export function registration(area,pixels,plan){
  // Eaves more than 12 m high are poorly represented in the control
  // sample. Avoid collecting alignments on very small or partial plans.
  const {eave,slope}=plan
  if(eave>12||eave<1.9)return
  const ring=plan.rings[0]
  if(ring.length<4||ring.length>44)return
  const radius=2*Math.min(17,Math.round(eave*.377/(2*unit)+1))
  const range=radius+5
  const sides=[]
  let sum=0,xx=0,xy=0
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length]
    const length=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(length<7.6)continue
    const side=profile(area,pixels,a,b,length,range)
    if(!side)continue
    xx+=side.w*side.ux**2
    xy+=side.w*side.ux*side.uz
    sum+=side.w
    sides.push(side)
  }
  if(sides.length<4||sum<6||xx*(sum-xx)-xy*xy<.132*sum*sum)return
  const a=slope?slope[0]*eave/unit:0,b=slope?slope[1]*eave/unit:0
  if(Math.hypot(a,b)>radius)return
  const prior=slope?.[2]||0
  const penalty=(.066+.19*prior)/(radius*radius)
  const score=(x,z,part)=>evaluate(sides,range,x,z,part)/sum
  const bias=(x,z)=>penalty*((x-a)**2+(z-b)**2)
  let best=score(a,b,0),u=a,v=b,peak=0
  for(let j=-radius;j<=radius;j+=2){
    for(let i=-radius;i<=radius;i+=2){
      if(i*i+j*j>radius**2)continue
      const s=score(i,j,0)-bias(i,j)
      if(s>best){best=s;u=i;v=j}
    }
  }
  const cu=Math.round(u),cv=Math.round(v)
  for(let j=cv-1;j<=cv+1;j++)for(let i=cu-1;i<=cu+1;i++){
    if(i*i+j*j>radius**2)continue
    const s=score(i,j,0)-bias(i,j)
    if(s>best){best=s;u=i;v=j}
  }
  // Opposing probes check whether the peak is centred. A bright line
  // can give a broad ridge in offset space, even at high contrast.
  let dx=0,dz=0
  for(const t of [-1,1]){
    dx+=t*score(u+3.2*t,v,0)
    dz+=t*score(u,v+3.2*t,0)
  }
  const top=score(u,v,0),was=score(a,b,0),check=score(u,v,1),old=score(a,b,1)
  const distance=Math.hypot(u-a,v-b)*unit
  let ww=0,zz=0,wz=0
  for(const s of sides){
    const i=range+Math.round(s.ux*u+s.uz*v)
    const w=s.w*Math.min(1,2.15*Math.min(s.values[i],s.values[i+2*range+1]))
    ww+=w*s.ux*s.ux
    wz+=w*s.ux*s.uz
    zz+=w*s.uz*s.uz
    peak+=w
  }
  const spread=(ww*zz-wz*wz)/(sum*sum)
  const accepted=distance>.148&&best>was+.076&&check>old+.06+.45*bias(u,v)&&
    Math.min(check,top)>.347&&spread>.07&&Math.abs(dx)+Math.abs(dz)<.45&&peak>sum*.58
  return {accepted,x:u*unit,z:v*unit,old,check,top,was,spread,distance}
}
