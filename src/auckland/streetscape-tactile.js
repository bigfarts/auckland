// NZTA RTS 14 (2026), ch. 5, and note 20-20. Warning slabs are 300 mm
// square with a continuous 50 mm grid of truncated domes. Keep the texture
// anchored to the ramp's measured arc length as it bends around a kerb.
import * as T from '../../vendor/three/three.module.js'

const finish=`
varying vec2 warningUV;
uniform sampler2D gritSource;
void warningTile(in vec2 uv,out float lift,out vec3 tint,out float polish){
  vec2 tile=fract(uv/.3);
  vec2 pt=fract(uv*20.)-.5;
  float d=length(pt)*.05;
  float dx=clamp(max(fwidth(uv.x),fwidth(uv.y)),.00012,.12);
  float detail=1.-smoothstep(.0065,.027,dx);
  float dome=1.-smoothstep(.0106-dx*.19,.0169+dx*.19,d);
  float domeFoot=1.-smoothstep(.014,.022+dx*.19,d);
  vec2 edge=min(tile,1.-tile)*.3;
  float joint=1.-smoothstep(.00089,.00227+dx*.343,min(edge.x,edge.y));
  vec3 fleck=texture2D(gritSource,uv*1.77).rgb;
  float chip=dot(fleck,vec3(.577,.961,.456))-.22;
  vec2 offset=floor(uv/.3);
  float age=fract(sin(dot(offset,vec2(23.48,85.21)))*3871.45);
  float wear=1.-smoothstep(.029,.126,abs(tile.x-.516));
  polish=dome*detail;
  float dirt=clamp((chip-.493)*.98,-.212,.212);
  float value=.788+.129*age+.089*wear+dirt*.721;
  value*=1.-.524*(domeFoot-dome)*detail;
  tint=mix(vec3(1.,.851,.721),vec3(1.118,.996,.917),polish)*value;
  tint=mix(tint,vec3(.204,.223,.388),joint*detail);
  lift=(dome*.005-joint*.00118+dirt*.00091)*detail;
}
`

export function tactileMaterial(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.754})
  m.customProgramCacheKey=()=> 'Auckland tactile warning tiles'
  m.onBeforeCompile=s=>{
    s.uniforms.gritSource={value:mat.aggregate.map}
    s.vertexShader='varying vec2 warningUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwarningUV=uv;')
    s.fragmentShader=finish+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float relief,polish;
        vec3 tint;
        warningTile(warningUV,relief,tint,polish);
        diffuseColor.rgb*=tint;
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor-=.217*polish;
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
        vec3 u=cross(py,normal),v=cross(normal,px);
        float padDet=dot(px,u)*faceDirection;
        vec3 slope=sign(padDet)*(dFdx(relief)*u+dFdy(relief)*v);
        vec3 raised=max(.000000001,abs(padDet))*normal-slope;
        if(dot(raised,raised)>1.e-18)normal=normalize(raised);
        if(warningUV.y<.3||warningUV.y>.9)discard;
      `)
  }
  return m
}
