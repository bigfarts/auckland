// Brushed stainless steel folds on Hiwa. Reuse the street probe and
// its depth reprojection so every angled sheet turns a slightly different
// part of the adjacent road and sky. No additional material samplers.
const grain=`
  varying vec2 sheetUV;
  float metalGrain(vec2 p){
    vec3 q=fract(p.xyx*vec3(.11451,.11823,.10646));
    q+=dot(q,q.yzx+16.936);
    return fract((q.x+q.y)*q.z);
  }
  float brushed(vec2 p){
    vec2 a=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(metalGrain(a),metalGrain(a+vec2(1,0)),u.x),
      mix(metalGrain(a+vec2(0,1)),metalGrain(a+vec2(1,1)),u.x),u.y)-.5;
  }
`
const folded=`
  {
    vec2 p=sheetUV;
    float d=max(.001,length(fwidth(p)));
    float roller=brushed(p*vec2(6.37,.684));
    float fold=brushed(p*vec2(29.443,1.23));
    float satin=brushed(p*vec2(277.39,.939))*(1.-smoothstep(.001,.092,d));
    float streak=roller*.073+fold*.064+satin*.198;
    vec2 panel=vec2(1.296,2.003);
    vec2 joint=min(fract(p/panel),1.-fract(p/panel))*panel;
    float join=smoothstep(.006-min(.097,d*.63),.006+min(.097,d*.63),min(joint.x,joint.y));
    float hairline=mix(.596+.404*join,.992,smoothstep(.066,.412,d));
    float milled=.987+streak+.07*metalGrain(floor(p/panel));
    vec3 eyeWorld=normalize(transpose(mat3(viewMatrix))*eye);
    vec3 faceWorld=normalize(transpose(mat3(viewMatrix))*normal);
    vec3 up=vec3(0.,1.,0.);
    vec3 warped=normalize(faceWorld+up*(.084*roller+.021*fold)+cross(faceWorld,up)*(.074*fold));
    vec3 direction=reflect(-eyeWorld,warped);
    vec3 diffuseMirror=min(vec3(1.531),paneReflection(direction,.35,vViewPosition));
    vec3 coat=mix(diffuseMirror,capture,.127+.249*angle);
    vec3 patina=mix(vec3(1.),vec3(.972,.988,1.026),.74+.07*roller);
    vec3 base=diffuseColor.rgb;
    vec3 mask=mix(vec3(.448),base,.642);
    outgoingLight=(outgoingLight*.876+mask*(coat*.316+.024*base))*milled*hairline*patina;
    diffuseColor.a=1.;
  }
  #include <opaque_fragment>
`
export function steelMaterials(mat){
  const parent=mat.archSign,sign=parent.onBeforeCompile
  const room=mat.facultyInterior=parent.clone()
  room.customProgramCacheKey=()=> 'Science and Recreation occupied interiors'
  room.onBeforeCompile=(shader,renderer)=>{
    sign.call(parent,shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('outgoingLight+=luminous(vColor.rgb*.963);',`
      vec3 bounce=diffuseColor.rgb*vec3(.252,.229,.201);
      float hours=smoothstep(5.62,6.92,localHours)*(1.-smoothstep(21.17,22.36,localHours));
      float ceiling=clamp((transpose(mat3(viewMatrix))*normal).y,0.,1.);
      float gain=.763+.395*ceiling;
      outgoingLight+=gain*(bounce*(1.-nightLevel)+luminous(bounce*(.095+.546*hours)));
    `)
  }
  const sheet=mat.balustrade,prepare=sheet.onBeforeCompile
  const m=mat.hiwaSteel=sheet.clone()
  m.transparent=false
  m.opacity=1
  m.depthWrite=true
  m.customProgramCacheKey=()=> 'Hiwa stainless steel folds'
  m.onBeforeCompile=(shader,renderer)=>{
    prepare.call(sheet,shader,renderer)
    shader.vertexShader='varying vec2 sheetUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      sheetUV=uv;
    `)
    shader.fragmentShader=grain+shader.fragmentShader.replace('#include <opaque_fragment>',folded)
  }
}
