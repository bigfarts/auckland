import * as T from '../../vendor/three/three.module.js'
import {gunzipSync} from '../../vendor/three/fflate.module.js'

// Relative upward light, one texel per square kilometre in the same world
// frame as the clouds. Larger mip levels approximate wider footprints of
// the upwelling hemisphere as the scattering point climbs.
const width=256
export function urbanEmission(bytes){
  const data=gunzipSync(new Uint8Array(bytes))
  if(data.length!==width*width)throw Error('Invalid urban light grid')
  const texture=new T.DataTexture(data,width,width,T.RedFormat)
  texture.name='Auckland night emission'
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}
function sample(a,x,z){
  x+=width/2-.5
  z+=width/2-.5
  if(x<0||x>=width-1||z<0||z>=width-1)return 0
  const i=Math.floor(x)+width*Math.floor(z),u=x%1,v=z%1
  return ((1-v)*((1-u)*a[i]+u*a[i+1])+v*((1-u)*a[i+width]+u*a[i+width+1]))/255
}
const rings=[[1.3,.241],[3.5,.274],[7,.212],[13.5,.153],[26,.071]]
const samples=rings.flatMap(([radius,weight],k)=>Array.from({length:8+4*k},(_,i)=>{
  const n=8+4*k,angle=(i+k*.416)*2*Math.PI/n
  return [radius*Math.cos(angle),radius*Math.sin(angle),weight/n]
}))
// Observer adaptation depends on nearby light even behind the camera.
// Larger cities beyond the observer contribute a weaker, broader glow.
export function nearbyLight(texture,p){
  if(!texture)return 0
  const grid=texture.image.data
  let glow=.049*sample(grid,p.x,p.z)
  for(const [dx,dz,weight] of samples)glow+=weight*sample(grid,p.x+dx,p.z+dz)
  return Math.min(1,1.156*glow**.726)
}
export const uplight=`
  uniform sampler2D urbanLight;
  float localLight(vec2 xz,float footprint){
    vec2 uv=.5+xz*(1./256.);
    float level=log2(max(1.,footprint));
    return textureLod(urbanLight,uv,level).r;
  }
`
export const skyglow=uplight+`
  float nightGlow(vec3 d){
    // Integrate upward light scattered towards the observer by low
    // aerosols. A view across the Gulf and a view towards the city
    // therefore have different brightness even at the same location.
    float power=0.,prev=.0;
    for(int i=1;i<=13;i++){
      float end=.403*float(i*i);
      float t=(prev+end)*.5;
      float h=max(.016,observer.y+d.y*t+t*t/12742.);
      vec2 q=observer.xz+t*d.xz;
      float spread=1.74+2.18*h+.108*t;
      float emission=.634*localLight(q,spread)+.366*localLight(q,4.14*spread);
      power+=emission*exp(-t*.028-h*.375)*(end-prev);
      prev=end;
    }
    return power*.063;
  }
`
