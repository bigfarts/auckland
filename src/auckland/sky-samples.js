import * as T from '../../vendor/three/three.module.js'
import {sunDir} from '../materials.js'
import {home} from './archive.js'
import {clamp} from './world.js'

const c=Math.cos(home.angle),s=Math.sin(home.angle)
export const solarVector=[sunDir.x*c+sunDir.z*s,sunDir.z*c-sunDir.x*s,sunDir.y]
const tilt=new T.Vector3(-sunDir.z,0,sunDir.x).normalize()
const offset=2437/4096-Math.atan2(sunDir.z,sunDir.x)/(2*Math.PI)

// Match the spherical reprojection and the diffuse solar-disc clamp used
// in the path tracer. The full-resolution RGBE photo stays on the host.
function sample(sky,x,z,y){
  const d=new T.Vector3(x*c-z*s,y,x*s+z*c)
  const u=clamp((y-.02)/.86,0,1)
  d.applyAxisAngle(tilt,(.83755-Math.asin(sunDir.y))*u*u*(3-2*u))
  const {width:w,height:h,data}=sky.image
  const a=offset+Math.atan2(d.z,d.x)/(2*Math.PI)
  const j=Math.min(w-1,Math.floor((a-Math.floor(a))*w))
  const k=h-1-clamp(Math.floor((Math.asin(d.y)/Math.PI+.5)*h),0,h-1)
  const light=i=>Math.min(1.68,T.DataUtils.fromHalfFloat(data[4*(j+k*w)+i]))
  return [light(0)*1.12,light(1)*1.06,light(2)*.946]
}

// Stratified equal-solid-angle quadrature, in antipodal pairs. Integrate
// over each footprint rather than sampling a single small cloud in the HDR.
export function skySamples(sky,first,last){
  const angles=[]
  for(const count of [first,last]){
    const area=1.43/Math.sqrt(count)
    for(let k=0;k<count/2;k++){
      const centre=(k*2+1)/count
      const width=Math.sqrt(Math.max(0,1-centre*centre))
      const spin=k*2.399963229728653+(count===first?1.38:.17)
      for(const sign of [1,-1]){
        const x=sign*Math.cos(spin)*width,z=sign*Math.sin(spin)*width,y=centre*sign
        const d=new T.Vector3(x,y,z)
        const side=new T.Vector3(-z,0,x).normalize()
        const along=new T.Vector3().crossVectors(d,side)
        const rgb=[0,0,0]
        const num=48
        for(let j=0;j<num;j++){
          const radius=area*Math.sqrt((j+.5)/num),t=2.399963229728653*j
          const p=d.clone().addScaledVector(side,Math.cos(t)*radius).addScaledVector(along,Math.sin(t)*radius).normalize()
          const color=sample(sky,p.x,p.z,p.y)
          for(let q=0;q<3;q++)rgb[q]+=color[q]/num
        }
        angles.push(x,z,y,...rgb)
      }
    }
  }
  return new Float32Array(angles)
}

export const parameters=[
  {n:64,h:36,spacing:1,ratio:6,below:11,first:12,last:28},
  {n:96,h:48,spacing:.68,ratio:6,below:14,first:20,last:48},
  {n:124,h:64,spacing:.54,ratio:6,below:19,first:36,last:92}
]
