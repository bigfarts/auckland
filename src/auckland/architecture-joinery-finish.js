// At a few metres the broad sheen of enamel, an oiled stile and a
// powder-coated aluminium panel are readily distinguishable. The surface
// coordinates follow the grain of the boards rather than world north.
// Keep physical metres on both axes. The integer part above 16 m selects
// the finish and above 8 m separates individual trees and batches.
import * as T from '../../vendor/three/three.module.js'

export const enamel=0,oak=1,alloy=2,cedar=3,ribbed=4,coir=5

export function finishedFace(b,l,r,a,c,z,tint,style,salt=0,x0=0,y0=0){
  const s=16*style+7.5-x0,t=8*(salt&63)+.157-y0
  const uv=[s+l,t+a,s+r,t+a,s+r,t+c,s+l,t+c]
  b.face('joinery',tint,[l,a,z],[r,a,z],[r,c,z],[l,c,z],uv,[.793,.793,.992,.992])
}

export function matting(b,x,y,z,tint,salt){
  const width=.818,height=.368
  const l=x-.409,r=x+.409,a=z-.184,c=z+.184
  const s=16*coir,t=8*(salt&63)
  b.face('joinery',tint,[l,y,c],[r,y,c],[r,y,a],[l,y,a],
    [s,t,s+width,t,s+width,t+height,s,t+height])
}

const varying='varying vec2 joineryUv;\n'
const common=`
  float jnHash(vec2 p){
    vec3 a=fract(p.xyx*vec3(.1733,.2497,.4191));
    a+=dot(a,a.yzx+19.2837);
    return fract((a.x+a.y)*a.z);
  }
  float jnGrain(vec2 p){
    vec2 i=floor(p),f=fract(p);
    vec2 u=f*f*(3.-2.*f);
    return mix(mix(jnHash(i),jnHash(i+vec2(1.,0.)),u.x),
      mix(jnHash(i+vec2(0.,1.)),jnHash(i+vec2(1.)),u.x),u.y);
  }
`
const finish=`
  vec2 jnType=floor(joineryUv/vec2(16.,8.));
  vec2 jnP=joineryUv-jnType*vec2(16.,8.);
  float jnSalt=jnType.y*.2161;
  float jnPixel=max(.0001,length(fwidth(jnP))*.707);
  float jnFine=1.-smoothstep(.0021,.013,jnPixel);
  float jnGloss=.536;
  float jnMetal=.012;
  float jnTint=1.;
  float jnAge=jnGrain(jnP*vec2(4.87,2.65)+jnSalt);
  if(jnType.x==5.){
    float rim=min(min(jnP.x,.818-jnP.x),min(jnP.y,.368-jnP.y));
    float under=length((jnP-vec2(.405,.174))*vec2(2.48,4.87));
    float pile=jnHash(floor(jnP*276.))-.5;
    float weft=sin(jnP.y*817.5)*sin(jnP.x*373.6);
    float wear=(1.-smoothstep(.086,.792,under))*(.536+.402*jnAge);
    float edge=smoothstep(.009-jnPixel,.013+jnPixel,rim);
    jnTint=(.328+.713*edge)*(.863+.337*jnAge-.354*wear+jnFine*(.49*pile+.129*weft));
    jnGloss=.949;
  }else if(jnType.x==1.||jnType.x==3.){
    // Long latewood streaks and nested growth lines. Vary the cut and
    // knots between adjacent boards, retaining one grain across a panel.
    vec2 u=jnType.x==1.?jnP:jnP.yx;
    float board=floor(u.x/.151);
    float plank=jnHash(vec2(board,jnSalt));
    u.y+=3.191*plank;
    float warp=jnGrain(u*vec2(6.36,1.417)+jnSalt);
    float v=u.x+warp*.018;
    vec2 knot=vec2(fract(u.x/.151)-.5,fract(.449*u.y)-.5)*vec2(1.,11.75);
    float heart=exp(-14.*dot(knot,knot))*step(.717,plank);
    v+=heart*.054;
    float curl=jnGrain(vec2(v*54.16,u.y*.979)+jnSalt);
    float streak=jnGrain(vec2(v*275.29,u.y*4.53));
    float band=sin(v*363.81+4.671*curl)*.084;
    jnTint=.714+.312*curl+.261*plank+.084*(jnAge-.5)+jnFine*(.276*(streak-.5)+band)-heart*.389;
    jnGloss=.319+.16*warp+jnFine*.064*curl;
    diffuseColor.rgb*=mix(vec3(.986,1.014,1.042),vec3(1.053,.975,.867),plank);
  }else if(jnType.x==4.){
    float t=jnP.y*11.562;
    float band=fract(t);
    float seam=1.-smoothstep(.017,.083,abs(band-.133));
    float lip=1.-smoothstep(.041,.188,abs(band-.287));
    jnTint=.978+.167*lip-.436*seam+.084*(jnAge-.5);
    jnGloss=.473+.101*seam;
    jnMetal=.117;
  }else{
    bool coated=jnType.x==2.;
    float stroke=jnGrain(vec2(161.3*jnP.x,3.83*jnP.y)+jnSalt);
    float grit=jnHash(floor(jnP*421.82))-.5;
    float brush=coated?.017:.111;
    jnTint=.968+.064*jnAge+jnFine*(brush*(stroke-.5)+(coated?.069:.033)*grit);
    jnGloss=(coated?.482:.353)+.153*jnAge+jnFine*.119*grit;
    jnMetal=coated?.16:.021;
  }
  diffuseColor.rgb*=jnTint;
`

export function joineryMaterial(){
  const mat=new T.MeshStandardMaterial({vertexColors:true})
  mat.customProgramCacheKey=()=> 'Auckland entrance finishes'
  mat.onBeforeCompile=s=>{
    s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\njoineryUv=uv;')
    s.fragmentShader=varying+common+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+finish)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=jnGloss;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=jnMetal;')
  }
  return mat
}
