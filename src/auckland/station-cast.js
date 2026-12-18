// Outdoor platform access. The worker supplies two coordinates in metres,
// measured from the end of a pour and from each kerb. Negative V marks a
// step, and signed U then runs back from or down the lip of the tread.
// The actual aggregate stays in world space across seams and worker cells.
import * as T from '../../vendor/three/three.module.js'

const surface=`
varying vec2 castUV;
varying vec2 castSite;
`
const pigment=`
  bool footStep=castUV.y<0.;
  bool footRiser=footStep&&castUV.x<0.;
  float lip=castUV.x,edge=abs(castUV.y);
  vec2 extent=max(fwidth(castUV),vec2(.00021));
  float wash=texture2D(footGrain,castSite*.194).g;
  vec3 coarse=texture2D(map,castSite*.354).rgb;
  float grit=texture2D(map,castSite*1.369).b;
  float castShade=texture2D(map,castSite*vec2(.107,.078)+.318).g;
  float wetEdge=texture2D(map,castSite*vec2(.579,.218)+.621).r;
  float cement=dot(coarse,vec3(.298,.591,.111));
  float chips=smoothstep(.102,.628,grit)-smoothstep(.638,.865,grit);
  float chalk=clamp(.423+.916*cement+.497*castShade+.21*chips+.517*wash,.416,1.49);
  float footDust=1.-smoothstep(.032,.241+.222*wetEdge,edge);
  float footDark=1.-smoothstep(.034,.094,edge);
  float trough=footDust*(.201+.383*wetEdge)+.227*footDark;
  float aaU=clamp(extent.x*.534,.00018,.026);
  // Relief across a 3.45 m nominal joint and its pair of worn arrises.
  float joinDistance=abs(fract(lip/3.45+.5)-.5)*3.45;
  float joint=1.-smoothstep(.0036-aaU,.0059+aaU,joinDistance);
  float rubbed=1.-smoothstep(.0024-aaU,.0151+aaU,joinDistance);
  float bed=1.-smoothstep(.003,.041+.018*castShade,joinDistance);
  joint*=1.-smoothstep(.008,.065,extent.x);
  float brush=(.5-abs(fract(lip*96.+grit*.096)-.5))*(1.-smoothstep(.003,.015,extent.x));
  diffuseColor.rgb*=chalk*mix(vec3(.917,.912,.863),vec3(.996,1.01,1.039),castShade);
  diffuseColor.rgb*=1.-trough+.103*brush;
  float castPolish=0.;
  float castRelief=.0024*cement+.00062*brush+.00052*grit+.0017*wash;
  if(!footStep){
    diffuseColor.rgb*=1.-.746*joint+.128*rubbed-.144*bed;
    castRelief-=.0042*joint+.0014*rubbed;
  }else if(footRiser){
    float under=1.-smoothstep(.001,.057,-lip);
    diffuseColor.rgb*=.978-.327*under;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.145,.151,.15)*chalk,1.-smoothstep(.007-aaU,.008+aaU,-lip));
  }else{
    // Recessed abrasive insert in an aluminium channel. Tiny transverse
    // ribs resolve only close up. The leading edge is flush with the slab.
    float channel=1.-smoothstep(.070-aaU,.071+aaU,lip);
    float strip=1.-smoothstep(.025-aaU,.026+aaU,abs(lip-.035));
    float rib=abs(fract((lip-.009)*96.)-.5);
    float note=(1.-smoothstep(.078,.206,rib))*(1.-smoothstep(.001,.011,extent.x));
    float dark=1.-smoothstep(.001-aaU,.002+aaU,abs(lip-.071));
    float wear=clamp(.721+.423*grit+.398*cement,.63,1.188);
    vec3 edging=vec3(.334,.352,.358)*wear;
    vec3 warning=vec3(.599,.331,.037)*wear*(1.-.47*note);
    diffuseColor.rgb=mix(diffuseColor.rgb,edging,channel);
    diffuseColor.rgb=mix(diffuseColor.rgb,warning,strip);
    diffuseColor.rgb*=1.-.537*dark;
    castPolish=channel*(.97-.851*strip);
    castRelief+=.0015*channel-.00068*note*strip-.0015*dark;
  }
`

// Perturbation in the actual tangent plane, including angled pours and
// stair nosings. Derivatives are filtered by the observed screen footprint.
const relief=`
  vec3 castX=dFdx(-vViewPosition),castY=dFdy(-vViewPosition);
  vec3 castU=cross(castY,normal),castV=cross(normal,castX);
  float castArea=dot(castX,castU);
  vec3 slope=sign(castArea)*(dFdx(castRelief)*castU+dFdy(castRelief)*castV);
  vec3 rampN=normal*max(abs(castArea),1.e-11)-slope;
  if(dot(rampN,rampN)>1.e-20)normal=normalize(rampN);
`

export function castSurface(mat){
  const m=new T.MeshStandardMaterial({map:mat.aggregate.map,roughness:.829,vertexColors:true})
  m.customProgramCacheKey=()=> 'Precast station approaches'
  m.onBeforeCompile=s=>{
    s.uniforms.footGrain={value:mat.fractures||mat.aggregate.map}
    s.vertexShader=surface+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      castUV=uv;
      castSite=(modelMatrix*vec4(position,1.)).xz;
      if(uv.y<0.&&uv.x<0.)castSite+=normal.xz*position.y;
    `)
    s.fragmentShader=surface+'uniform sampler2D footGrain;\n'+s.fragmentShader
      .replace('#include <map_fragment>','')
      .replace('#include <color_fragment>','#include <color_fragment>\n'+pigment)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor-=.426*castPolish;')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+relief)
      .replace('#include <opaque_fragment>','#include <opaque_fragment>\nif(!footRiser)gl_FragColor.a=.375;')
  }
  return m
}
