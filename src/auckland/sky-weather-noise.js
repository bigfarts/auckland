import * as T from '../../vendor/three/three.module.js'

// One small, seamless volume supplies smooth, cellular and stratified fields.
// Generate the periodic gradients once. Baking the expensive Worley search
// here keeps the optical depth march independent of the number of cells.
let cached
export function weatherNoise(){
  if(cached)return cached
  let seed=0x3c591af2
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return (seed>>>8)/16777216
  }
  const n=64,area=n*n,count=area*n,wrap=n-1
  const density=new Float32Array(count)
  const convection=new Float32Array(count)
  const cellular=new Float32Array(count)
  const detail=new Float32Array(count)
  function gradients(frequency,amplitude,weight){
    const fields=frequency**3,mask=frequency-1,step=n/frequency
    const a=new Float32Array(fields),b=new Float32Array(fields),c=new Float32Array(fields)
    for(let i=0;i<fields;i++){
      const theta=random()*Math.PI*2,z=random()*2-1,r=Math.sqrt(1-z*z)
      a[i]=r*Math.cos(theta);b[i]=r*Math.sin(theta);c[i]=z
    }
    const f=x=>x*x*x*(x*(x*6-15)+10)
    for(let k=0;k<n;k++){
      const z=(k+.5)/step,z0=z|0,w=z-z0,h=f(w)
      for(let j=0;j<n;j++){
        const y=(j+.5)/step,y0=y|0,v=y-y0,g=f(v)
        const k00=frequency*(y0+frequency*z0),k01=frequency*(((y0+1)&mask)+frequency*z0)
        const k10=frequency*(y0+frequency*((z0+1)&mask)),k11=frequency*(((y0+1)&mask)+frequency*((z0+1)&mask))
        for(let i=0,p=k*area+j*n;i<n;i++,p++){
          const x=(i+.5)/step,l=x|0,u=x-l,r=(l+1)&mask,t=f(u)
          let q=k00+l,s=k00+r
          const A=(u*a[q]+v*b[q]+w*c[q])*(1-t)+((u-1)*a[s]+v*b[s]+w*c[s])*t
          q=k01+l;s=k01+r
          const B=(u*a[q]+(v-1)*b[q]+w*c[q])*(1-t)+((u-1)*a[s]+(v-1)*b[s]+w*c[s])*t
          q=k10+l;s=k10+r
          const C=(u*a[q]+v*b[q]+(w-1)*c[q])*(1-t)+((u-1)*a[s]+v*b[s]+(w-1)*c[s])*t
          q=k11+l;s=k11+r
          const D=(u*a[q]+(v-1)*b[q]+(w-1)*c[q])*(1-t)+((u-1)*a[s]+(v-1)*b[s]+(w-1)*c[s])*t
          const y1=(A+g*(B-A))*(1-h)+(C+g*(D-C))*h
          density[p]+=y1*amplitude
          convection[p]+=y1*weight
        }
      }
    }
  }
  const distances=new Float32Array(count)
  function droplets(frequency,amplitude,weight){
    distances.fill(1)
    const step=n/frequency
    // Splat each feature into a wrapped, distance-capped neighbourhood.
    // Points beyond one period cannot be the nearest in this field.
    for(let k=0;k<frequency;k++)for(let j=0;j<frequency;j++)for(let i=0;i<frequency;i++){
      const x=step*(i+random()),y=step*(j+random()),z=step*(k+random())
      const iz=Math.round(z),iy=Math.round(y),ix=Math.round(x)
      for(let zz=iz-step;zz<iz+step;zz++){
        const w=(zz+.5-z)/step
        for(let yy=iy-step;yy<iy+step;yy++){
          const v=(yy+.5-y)/step,plane=v*v+w*w
          if(plane>=1)continue
          const row=(zz&wrap)*area+(yy&wrap)*n
          for(let xx=ix-step;xx<ix+step;xx++){
            const u=(xx+.5-x)/step,p=row+(xx&wrap),distance=plane+u*u
            if(distance<distances[p])distances[p]=distance
          }
        }
      }
    }
    for(let p=0;p<count;p++){
      const t=.53-Math.sqrt(distances[p])
      cellular[p]+=amplitude*t
      detail[p]+=weight*t
    }
  }
  gradients(4,.61,.91)
  gradients(8,.27,.09)
  gradients(16,.12,0)
  droplets(4,.68,0)
  droplets(8,.32,.64)
  droplets(16,0,.36)
  const rgba=new Uint8ClampedArray(count*4)
  for(let p=0,i=0;p<count;p++){
    rgba[i++]=127.5+364*density[p]
    rgba[i++]=127.5+345*cellular[p]
    rgba[i++]=127.5+315*convection[p]
    rgba[i++]=127.5+365*detail[p]
  }
  const tex=new T.Data3DTexture(new Uint8Array(rgba.buffer),n,n,n)
  tex.name='Maritime vapour'
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return cached=tex
}
