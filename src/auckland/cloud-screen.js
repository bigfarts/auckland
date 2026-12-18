import * as T from '../../vendor/three/three.module.js'
import {home} from './archive.js'
import {sunDir} from '../materials.js'

// Project the clouds in the actual HDR hemisphere onto an estimated
// cumulus base over the Waitematā. This is a fixed lighting scenario,
// independent of the camera. At large ranges mirror the cloud field.
// Sky blue and neutral bright vapour are separated in linear light.
// Fixed sky registration at toVilla(0,-2760) and sunDir.xz/sunDir.y.
// As with home.angle, the source text must agree on each JS engine.
const x=1213.6610538584227,z=-2411.7212497736
const altitude=1740,extent=12544,n=448
export function cloudField(sky){
  const {width:w,height:h,data}=sky.image
  const tile=new Uint8Array(n*n)
  const axis=new T.Vector3(-sunDir.z,0,sunDir.x).normalize()
  const delta=.83755-Math.asin(sunDir.y)
  const azimuth=2437/4096-Math.atan2(sunDir.z,sunDir.x)/(2*Math.PI)
  const d=new T.Vector3()
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const u=((i+.5)/n-.5)*extent,v=((j+.5)/n-.5)*extent
    d.set(u+sunDir.x*altitude/sunDir.y,altitude,v+sunDir.z*altitude/sunDir.y).normalize()
    const disc=d.dot(sunDir)
    d.applyAxisAngle(axis,delta*T.MathUtils.smoothstep(d.y,.02,.88))
    const a=azimuth+Math.atan2(d.z,d.x)/(2*Math.PI)
    const row=Math.max(0,h-1-Math.floor((Math.asin(d.y)/Math.PI+.5)*h))
    const offset=4*(row*w+Math.floor(w*(a-Math.floor(a))))
    const red=T.DataUtils.fromHalfFloat(data[offset]),blue=T.DataUtils.fromHalfFloat(data[offset+2])
    const vapour=T.MathUtils.smoothstep(red/Math.max(.04,blue),.493,.921)
    const transmission=1-T.MathUtils.smoothstep(disc,.968,.997)
    tile[k]=Math.round(255*vapour*transmission)
  }
  const tex=new T.DataTexture(tile,n,n,T.RedFormat)
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

export const cloudGLSL=`
  uniform mat4 eyeToWorld;
  uniform sampler2D vapour;
  uniform float shadowGain;
  vec3 cloudTransmission(vec3 point,float range,float diffuse){
    // Intersect the ray from each receiver towards the sun with the
    // cloud layer. Account for the receiver's elevation and average
    // a wider cone where depth precision falls off in the far field.
    vec3 p=(eyeToWorld*vec4(point.xy,-point.z,1.)).xyz;
    vec2 anchor=p.xz-vec2(${x},${z})-(p.y+${home.alt})*vec2(0.20971261280029826,-0.3978574796328988);
    float lod=mix(.28,3.13,smoothstep(1800.,14310.,range));
    float cloud=textureLod(vapour,.5+anchor/${extent}.,lod).r;
    float skyFraction=1.-smoothstep(.019,.318,diffuse);
    float shade=shadowGain*cloud*(1.-.66*skyFraction)*smoothstep(145.,577.,range);
    return 1.-vec3(.727,.671,.592)*shade;
  }
`
