import * as T from '../../vendor/three/three.module.js'
import {occupied,lampExposure,skyLobe} from './architecture-light.js'
import {probeOrigin,localReflection} from '../reflections.js'
import {reflectedStreet} from '../materials.js'
import {solarLobes} from './architecture-solar.js'
import {apertureVertex,roomInterior} from './architecture-rooms.js'
import {roomPlates} from './architecture-room-plates.js'
import {domesticReflection} from './architecture-pane-optics.js'

// A nearly smooth dielectric still reflects a small solid angle. Select a
// physical lobe width in the street probe's own mip pyramid. Bounding the
// footprint also avoids blocky texels at grazing angles or at the jamb.
export const glint=skyLobe+solarLobes+localReflection+`
  vec3 paneReflection(vec3 ray,float roughness,vec3 toEye){
    float size=float(textureSize(reflectedStreet,0).x);
    vec3 v=normalize(ray);
    vec3 x=dFdx(v),y=dFdy(v);
    float radius=max(roughness,.56*sqrt(max(dot(x,x),dot(y,y))));
    float mip=clamp(log2(max(1.,radius*size)),.317,3.772);
    vec3 local=textureLod(reflectedStreet,streetRay(v,toEye,mip),mip).rgb;
    if(weatherMode>.5&&v.y>-.04){
      // Keep the silhouette and reflected furniture in the rolling probe.
      // Replace the open part of the sky with the current cloud radiance.
      float energy=dot(local,vec3(.212,.693,.095));
      float clear=smoothstep(.038,.816,energy)*smoothstep(-.04,.212,v.y);
      vec3 sky=min(exteriorSky(v,mip+1.216),vec3(5.6));
      local=mix(local,sky,clear*.846);
    }
    return local;
  }
`

export function paneMaterials(mat,shopStock){
  // Analytic, single-channel darkening. It neither samples scene colour
  // nor consumes a shadow map or another texture unit.
  mat.archRecess=new T.ShaderMaterial({
    vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,
    polygonOffsetFactor:-.224,polygonOffsetUnits:-.586,
    vertexShader:`
      varying vec3 zone;
      varying vec2 positionUV;
      void main(){
        positionUV=uv;
        zone=color;
        vec4 p=modelViewMatrix*vec4(position,1.);
        zone.z*=1.-smoothstep(43.,87.,-p.z);
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader:`
      varying vec3 zone;
      varying vec2 positionUV;
      void main(){
        vec2 gap=max(abs(positionUV)-zone.xy,vec2(0.));
        float x=max(1.-length(gap),0.);
        gl_FragColor=vec4(.004,.0035,.003,zone.z*x*x);
      }
    `
  })
  const glass=mat.housePane=new T.MeshLambertMaterial({vertexColors:true})
  glass.customProgramCacheKey=()=> 'Auckland domestic casements'
  glass.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{reflectedStreet,probeOrigin,shopStock})
    const room='varying vec2 casement;\nflat varying vec4 roomData;\n'
    s.vertexShader=room+s.vertexShader.replace('#include <begin_vertex>',apertureVertex)
    s.fragmentShader=room+'uniform samplerCube reflectedStreet;\n'+occupied+glint+domesticReflection+roomPlates+s.fragmentShader
      .replace('#include <opaque_fragment>',roomInterior)
  }
  const rail=mat.balustrade=new T.MeshPhongMaterial({vertexColors:true,specular:0xabbab9,
    shininess:74,side:T.DoubleSide,transparent:true,opacity:.373,depthWrite:false})
  rail.customProgramCacheKey=()=> 'Auckland safety glazing'
  rail.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{reflectedStreet,probeOrigin})
    const flag='flat varying float flatPlate;\n'
    s.vertexShader=flag+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nflatPlate=uv.x==-9.&&uv.y==4096.?1.:0.;')
    s.fragmentShader=flag+'uniform samplerCube reflectedStreet;\n'+lampExposure+glint+domesticReflection+
      s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      float guardFacing=clamp(abs(dot(eye,normal)),.044,1.);
      vec3 R=transpose(mat3(viewMatrix))*reflect(-eye,normal);
      // Campus glass extensions read both values at opaque_fragment.
      float angle=pow(1.-guardFacing,3.46);
      vec3 capture;
      if(flatPlate>.5){
        vec3 outward=transpose(mat3(viewMatrix))*normal;
        vec3 plate=min(vec3(3.82),windowView(R,outward,vViewPosition,.0036));
        capture=plate;
        float coating=paneReflectance(guardFacing,1.962);
        diffuseColor.a=.134+.866*coating;
        outgoingLight=outgoingLight*.334+plate*vec3(.91,.971,.977)*(coating/diffuseColor.a);
      }else{
        capture=min(vec3(3.4),paneReflection(R,.0057,vViewPosition));
        diffuseColor.a=.296+.51*angle;
        outgoingLight=outgoingLight*.448+capture*(.287+.374*angle);
      }
      #include <opaque_fragment>
    `)
  }
}
