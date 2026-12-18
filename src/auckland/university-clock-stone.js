import * as T from '../../vendor/three/three.module.js'

// Fine, closely bedded ashlar at the entrance. The transepts and much
// of the lower wings use a markedly rougher rock-face finish. Both use
// metre-aligned keyed joints, with chipped stone responding to daylight.
const granite=`
  varying vec3 vCourse;
  uniform sampler2D stoneGrain;
  float rockRandom(vec2 position){
    vec3 p=fract(position.xyx*vec3(.1191,.113,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float stoneNoise(vec2 pt){
    vec2 f=fract(pt),v=f*f*(3.-2.*f);
    vec2 i=floor(pt);
    return mix(mix(rockRandom(i),rockRandom(i+vec2(1.,0.)),v.x),
               mix(rockRandom(i+vec2(0.,1.)),rockRandom(i+1.),v.x),v.y);
  }
`
const surface=`
  #include <color_fragment>
  vec2 stone=vCourse.xy;
  float roughWall=vCourse.z;
  float rowHeight=mix(.407,.274,roughWall);
  float vertical=(stone.y-47.44)/rowHeight;
  float row=floor(vertical);
  float key=rockRandom(vec2(row,197.38));
  float blockWidth=mix(.859,.463+.307*key,roughWall);
  float horizontal=stone.x/blockWidth+key*4.275;
  vec2 id=vec2(floor(horizontal),row);
  vec2 gap=(.5-abs(fract(vec2(horizontal,vertical))-.5))*vec2(blockWidth,rowHeight);
  float sizePx=max(.0007,max(fwidth(stone.x),fwidth(stone.y))*.5);
  float nearness=1.-smoothstep(.012,.114,sizePx);
  float tooth=stoneNoise(stone*vec2(18.71,25.71))-.5;
  float relief=stoneNoise(stone*vec2(6.71,9.22))-.5;
  float grain=texture2D(stoneGrain,stone*.748).r;
  float course=rockRandom(id);
  float deepJoint=min(gap.x,gap.y)+roughWall*.0297*tooth;
  float joint=1.-smoothstep(-sizePx,.006+sizePx,deepJoint);
  float margin=smoothstep(.003,.024+sizePx,deepJoint);
  float lip=smoothstep(.003,.061+sizePx,deepJoint);
  float grit=.824+.363*grain;
  float faceHeight=margin*.0027+roughWall*lip*(.0173+.029*relief+.0096*tooth+.0017*grain);
  float tone=1.+(course-.5)*mix(.058,.205,roughWall)+roughWall*(.136*relief+.063*tooth);
  float dampness=stoneNoise(stone*vec2(1.46,.782));
  float ageing=1.-(.129+.169*dampness)*(1.-smoothstep(45.58,47.71,stone.y));
  float pitting=(1.-smoothstep(.009,.031,sizePx))*roughWall;
  float brow=smoothstep(.134,.351,relief+.472*tooth);
  ageing*=1.-pitting*.137*brow;
  diffuseColor.rgb+=vec3(.008,.002,-.007)*(course-.5);
  diffuseColor.rgb*=mix(1.,grit,.73*nearness)*tone*ageing*(1.-nearness*(.234*joint+.096*(1.-margin)));
`
const chisel=`
  #include <normal_fragment_begin>
  vec3 ax=dFdx(-vViewPosition),ay=dFdy(-vViewPosition);
  vec3 tx=cross(ay,normal),ty=cross(normal,ax);
  float area=dot(ax,tx);
  vec3 bump=(tx*dFdx(faceHeight)+ty*dFdy(faceHeight))*sign(area);
  // Derivatives straddle silhouette edges at grazing angles. Limiting
  // the perturbed normal here keeps distant quarry faces from flickering.
  vec3 delta=bump/max(abs(area),.00001);
  float tilt=length(delta);
  float rake=.26+.74*smoothstep(.07,.46,abs(dot(normal,normalize(vViewPosition))));
  #if NUM_DIR_LIGHTS > 0
    float sunward=dot(normal,directionalLights[0].direction);
    rake*=mix(.191,1.,smoothstep(-.063,.376,sunward));
  #endif
  normal=normalize(normal-nearness*rake*delta/(1.+.91*tilt));
`
export function stoneMaterial(mat){
  const face=mat.oldArtsStone=new T.MeshLambertMaterial({vertexColors:true})
  face.customProgramCacheKey=()=> 'Old Arts limestone'
  face.onBeforeCompile=s=>{
    s.uniforms.stoneGrain={value:mat.plaster.map}
    s.vertexShader='varying vec3 vCourse;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float roughStone=step(100.,uv.x);
      vCourse=vec3(uv.x-roughStone*200.,uv.y,roughStone);
    `)
    s.fragmentShader=granite+s.fragmentShader.replace('#include <color_fragment>',surface)
      .replace('#include <normal_fragment_begin>',chisel)
  }
}
