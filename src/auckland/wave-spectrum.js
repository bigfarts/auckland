// A periodic, directional gravity-wave spectrum. The wave phases advance
// according to deep-water dispersion. Quantising to whole cycles makes the
// field loop and keeps film frames and their reflections phase locked.
export const n=128,frames=64,period=9.5,span=36
const N=n*n,tau=Math.PI*2
function transform(){
  const reorder=new Uint16Array(n),s=new Float64Array(n),c=new Float64Array(n)
  for(let i=0;i<n;i++){
    for(let t=n>>1,b=1;t;t>>=1,b<<=1)if(i&b)reorder[i]|=t
    s[i]=Math.sin(tau*i/n)
    c[i]=Math.cos(tau*i/n)
  }
  return (real,imaginary,start,stride)=>{
    for(let j=0;j<n;j++){
      if(reorder[j]<=j)continue
      const a=start+j*stride,b=start+reorder[j]*stride
      const r=real[b],i=imaginary[b]
      real[b]=real[a];imaginary[b]=imaginary[a];real[a]=r;imaginary[a]=i
    }
    for(let h=1;h<n;h*=2){
      const step=n/(2*h),d=stride*h
      for(let k=0;k<n;k+=2*h)for(let r=0;r<h;r++){
        const a=start+(k+r)*stride,b=a+d,l=r*step
        const u=real[b]*c[l]-imaginary[b]*s[l],v=real[b]*s[l]+imaginary[b]*c[l]
        real[b]=real[a]-u;imaginary[b]=imaginary[a]-v
        real[a]+=u;imaginary[a]+=v
      }
    }
  }
}
export function computeWaves(){
  const amplitude=new Float32Array(N),phase=new Float32Array(N),rate=new Float32Array(N)
  const h=new Float32Array(N),q=new Float32Array(N)
  let seed=503821001
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)+.5)/4294967296
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i<n/2?i:i-n)*tau/span,z=(j<n/2?j:j-n)*tau/span
    const k=Math.hypot(x,z)
    if(k<.12||k>9.8)continue
    const m=i+n*j
    const wind=(x*.93+z*.3675)/k
    const energy=Math.exp(-((1.12/k)**2)-.011*k*k)/(k**4)
    const direction=(wind>0?1:.041)*(.083+.917*wind**4)
    amplitude[m]=Math.sqrt(-2*Math.log(rand())*energy*direction)
    phase[m]=tau*rand()
    rate[m]=Math.round(Math.sqrt(9.81*k)*period/tau)*tau/frames
  }
  const line=transform(),data=new Uint8Array(frames*N*4)
  const encode=(x,limit)=>Math.max(0,Math.min(255,Math.round(128+127*x/limit)))
  let scale=0
  for(let frame=0;frame<frames;frame++){
    for(let i=0;i<N;i++){
      const a=phase[i]-rate[i]*frame
      h[i]=amplitude[i]*Math.cos(a)
      q[i]=amplitude[i]*Math.sin(a)
    }
    for(let i=0;i<n;i++)line(h,q,i*n,1)
    for(let i=0;i<n;i++)line(h,q,i,n)
    if(!frame){
      let rms=0
      for(let i=0;i<N;i++)rms+=h[i]**2
      scale=.052/Math.sqrt(rms/N)
    }
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const p=j*n+i,node=4*(frame*N+p),mid=h[p]
      const left=h[j*n+((i-1)&(n-1))],right=h[j*n+((i+1)&(n-1))]
      const north=h[((j-1)&(n-1))*n+i],south=h[((j+1)&(n-1))*n+i]
      data[node]=encode((left-right)*scale*n/(2*span),.384)
      data[node+1]=encode((north-south)*scale*n/(2*span),.384)
      data[node+2]=encode(mid*scale,.236)
      data[node+3]=encode((4*mid-left-right-south-north)*scale,.098)
    }
  }
  return data
}
