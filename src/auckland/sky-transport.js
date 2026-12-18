// Upper hemisphere of overcast_soil_puresky_4k.hdr (see credits).
// Integrated in linear RGB by solid angle, normalised to unit luminance.
const stratus=[1.011,.997,.995]
const ramp=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

// The photographed daylight sky supplies the hemispherical energy.
// In the live simulation distribute it across the sampled sky directions
// with a bright horizon, a solar aureole and the overcast zenith gradient.
// Normalise the two quadratures separately so overcast brightness is
// controlled by the same diffuseFlux as the rest of the scene.
export function orientSky(target,original,first,last,source){
  target.set(original)
  const [sx,sz,sy,,,,,,,cloud,night]=source
  if(cloud<0)return
  const over=Math.min(1,Math.max(0,(cloud-.42)*1.8))
  // A thick cloud deck obscures the blue sky. Fit the change to the
  // road and white paint in the Symonds Street and Great North Road
  // references. Preserve the weather model's tint through twilight.
  const cover=.284*ramp((cloud-.65)/.31)*(1-night)*ramp((sy-.045)/.116)
  const luminance=c=>.2126*c[0]*source[6]+.7152*c[1]*source[7]+.0722*c[2]*source[8]
  for(const [start,end] of [[0,first],[first,first+last]]){
    const total=[0,0,0],input=[0,0,0]
    for(let i=start*6;i<end*6;i+=6){
      const x=original[i],z=original[i+1],y=original[i+2]
      if(y<=0)continue
      const u=Math.min(1,x*sx+z*sz+y*sy)
      const scatter=.74+.47*Math.exp(-3.7*y)
      const aureole=Math.exp((u-1)*7.4)*(1-night)*(.77+.37*sy)
      const blanket=(1+2*y)*.5
      for(let j=0;j<3;j++){
        const n=i+3+j
        const value=(scatter+aureole*(1.32-.317*j))*(1-over)+blanket*over
        total[j]+=original[n]
        target[n]=value
        input[j]+=value
      }
    }
    if(cover>0){
      const gain=luminance(total)/Math.max(1e-9,luminance(stratus))
      for(let j=0;j<3;j++)total[j]+=cover*(gain*stratus[j]-total[j])
    }
    for(let i=start*6;i<end*6;i+=6){
      if(original[i+2]<=0)continue
      for(let j=0;j<3;j++)target[i+3+j]*=total[j]/input[j]
    }
  }
}
