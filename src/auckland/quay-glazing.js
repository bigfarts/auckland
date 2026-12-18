// Tinted saloon glass. Keep a clear view of the opposite shore from
// the aisle and sample the same rolling street reflection as the city.
import * as T from '../../vendor/three/three.module.js'
import {lampExposure} from './architecture-light.js'
import {ferryLettering} from './quay-ferry-signs.js'
import {glint} from './architecture-panes.js'
import {probeOrigin} from '../reflections.js'
import {reflectedStreet} from '../materials.js'

export function ferryType(){
  const map=new T.CanvasTexture(ferryLettering())
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.373})
  mat.userData.casts=false
  return mat
}

export function ferryGlass(view){
  const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,opacity:.45,depthWrite:false,shininess:73,specular:0x52575c})
  mat.customProgramCacheKey=()=> 'Tinted saloon glass'
  mat.userData.casts=false
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,view.weather,{reflectedStreet,probeOrigin})
    s.fragmentShader='uniform samplerCube reflectedStreet;\n'+lampExposure+glint+
      s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye=normalize(vViewPosition);
        vec3 R=transpose(mat3(viewMatrix))*reflect(-eye,normal);
        vec3 environment=min(vec3(4.1),paneReflection(R,.0086,vViewPosition));
        float facing=abs(dot(eye,normal));
        float fresnel=pow(clamp(1.-facing,0.,1.),3.91);
        float inside=1.-smoothstep(3.8,7.1,length(vViewPosition));
        diffuseColor.a=mix(.657,.283,inside)+.311*fresnel;
        outgoingLight=outgoingLight*.391+environment*vec3(.706,.961,1.0)*(.143+.66*fresnel);
        #include <opaque_fragment>
      `)
  }
  return mat
}
