import {Finish} from './train-body.js'

// Small beads fixed to the actual glass, plus larger coalescing drops
// sliding down it. Object-space metres avoid stretching as a car moves
// and preserve sub-millimetre detail far from the map origin.
const installed=new WeakSet()
const bindings=new WeakMap()
const masks={
  glass:'1.',urbanGlass:'glaze',housePane:'step(roomData.y,15.)',windows:'glass',
  growPane:'(growUV.y<0.?.821:.382)',
  stationGlass:'1.',podGlass:'1.',screenGlass:'1.',balustrade:'1.',
  glennPane:'(glennUV.y<140.?1.:0.)',glennScreen:'1.',
  ferryGlass:'1.',pierGlass:'1.',libraryPane:'1.',
  windscreen:'1.',
  coachPane:`(code==${Finish.pane}.?1.:code==${Finish.screen}.?screenWet:0.)`
}
const beadShader=`
varying vec4 glassPoint;
uniform sampler2D beadMap;
uniform samplerCube beadProbe;
uniform vec4 beadBox;
uniform vec2 beadWind;
uniform float beadClock,beadWet,beadRain;
vec3 beadKey(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1733,.1231,.1067));
  q+=dot(q,q.yzx+19.19);
  return fract((q.xxy+q.yzz)*q.zyx);
}
vec3 paneBead(vec2 offset,float radius,float pixelM){
  float d=length(offset);
  float coverage=(1.-smoothstep(radius-pixelM,radius+pixelM,d))*
    min(1.,radius/max(.00006,pixelM));
  return vec3(offset/max(radius,.00008),coverage);
}
vec3 pinnedDrop(vec2 uv,float pitch,float fill,float pixelM){
  vec2 cell=uv/pitch;
  vec3 seed=beadKey(floor(cell));
  vec2 d=(fract(cell)-.5-(seed.xy-.5)*.646)*pitch;
  d.y*=.75+seed.y*.26;
  float radius=pitch*(.039+.077*seed.z*seed.z);
  float life=fract(3.714*seed.z+seed.y*.692);
  radius*=smoothstep(0.,.19,fill-life);
  return paneBead(d,radius,pixelM);
}
vec3 slidingDrop(vec2 uv,float fill,float pixelM,out float trail){
  // The path is stamped on the glass. Speed varies independently in
  // each strip, with a short pause before a droplet starts moving again.
  float column=floor(uv.x/.081);
  vec3 seed=beadKey(vec2(column,37.54));
  float t=beadClock*(.417+.801*seed.x)+seed.z*5.13;
  float period=.443+.281*seed.y;
  float y=uv.y+period*seed.z+t*.113+.027*sin(3.863*t);
  vec2 d=vec2((fract(uv.x/.081)-.5)*.081+(seed.y-.5)*.041,
              (fract(y/period)-.5)*period);
  d.x+=sin(uv.y*32.+seed.x*15.)*.00284+sin(uv.y*74.+seed.z*11.)*.00084;
  float life=smoothstep(.012,.24,fill-seed.x*.866);
  float r=(.00243+.00186*seed.z)*life;
  float bead=d.y>0.?.388:.781;
  float width=r*(.264+.123*cos(uv.y*191.));
  trail=(1.-smoothstep(width-pixelM,width+pixelM,abs(d.x)))*
    min(1.,width/pixelM)*smoothstep(.001,.009,d.y)*(1.-smoothstep(.064,.19,d.y));
  return paneBead(vec2(d.x,d.y*bead),r,pixelM);
}
void glassRain(inout vec3 light,inout float opacity,vec3 normalEye,vec3 toEye,float surface){
  if(beadWet<.046||surface<.013||dot(toEye,toEye)>81.)return;
  #ifdef VEHICLE_GLAZING
    // A curved windscreen needs a fixed basis. Projecting onto the
    // normal at each vertex would stretch droplets around the corners.
    vec3 p=glassPoint.xyz;
    vec2 glassMetres=glassPoint.w>.0
      ?vec2(p.x*sign(p.z),.81*p.y-.586*abs(p.z))
      :vec2(-p.z*sign(p.x),.978*p.y-.21*abs(p.x));
  #else
    vec2 glassMetres=glassPoint.xy;
  #endif
  float pixelM=max(.000117,.576*length(fwidth(glassMetres)));
  if(pixelM>.0078)return;
  vec3 N=normalize(transpose(mat3(viewMatrix))*normalEye);
  if(N.y<-.178)return;
  vec3 ray=-transpose(mat3(viewMatrix))*toEye;
  vec3 point=cameraPosition+ray;
  // Sample in front of the pane so its own lintel and mullions do not
  // get mistaken for the roof of an arcade or a covered waiting area.
  vec2 local=point.xz-beadBox.xy+N.xz*.479;
  vec2 uv=.5+local*vec2(1.,-1.)*beadBox.z;
  vec4 survey=textureLod(beadMap,uv,0.);
  float top=beadBox.w+dot(survey.rg,vec2(255.,1.));
  float roof=smoothstep(.637,1.274,top-point.y)*step(.001,beadBox.z);
  float tree=smoothstep(.042,.204,survey.b);
  float wind=clamp(-dot(N.xz,beadWind)*.118+max(0.,N.y),0.,1.);
  #if defined(TRAIN_GLAZING) || defined(FERRY_GLAZING)
    // Moving glass retains its film as it enters a sheltered stop.
    // The light and number of newly sliding beads change first.
    float exposed=(.694+.293*wind)*(1.-.229*roof);
    float motion=1.-.837*roof;
  #else
    float exposed=(.517+.481*wind)*(1.-.279*tree)*(1.-.916*roof);
    float motion=1.;
  #endif
  float fill=beadWet*exposed;
  if(fill<.054)return;
  vec3 sphere=pinnedDrop(glassMetres,.0217,fill,pixelM);
  if(pixelM<.0029){
    vec3 fine=pinnedDrop(glassMetres+.633,.00837,fill,pixelM);
    if(fine.z>sphere.z)sphere=fine;
  }
  float trail;
  vec3 falling=slidingDrop(glassMetres,fill*(.256+.921*beadRain)*motion,pixelM,trail);
  if(falling.z>sphere.z)sphere=falling;
  float fade=surface*(1.-smoothstep(.0037,.0078,pixelM));
  light*=1.+.064*trail*fade;
  float coverage=sphere.z*fade;
  if(coverage<.004)return;
  // Sample a different reflected ray across the convex air/water
  // interface. A dark rim and concentrated caustic at the lower edge
  // preserve contrast over both a bright display and a shaded cabin.
  vec3 T=normalize(cross(vec3(.00001,1.,0.),N));
  vec3 U=cross(N,T);
  vec2 slope=sphere.xy/max(1.,length(sphere.xy));
  vec3 dome=normalize(N+.876*(slope.x*T+slope.y*U));
  vec3 bounce=reflect(normalize(ray),dome);
  vec3 localImage=min(vec3(2.32),textureLod(beadProbe,bounce,1.17).rgb);
  #ifdef TRAIN_GLAZING
    localImage*=1.-.871*roof;
  #endif
  float rim=smoothstep(.413,1.,length(slope));
  float glint=smoothstep(.191,.871,-slope.y)*(.92-.807*abs(slope.x));
  vec3 lens=light*(.861-.361*rim+.423*glint)+localImage*(.098+.182*rim);
  lens+=vec3(.109,.142,.173)*glint;
  light=mix(light,lens,coverage*.886);
  opacity+=coverage*(1.-opacity)*(.148+.172*rim);
}
`

export function paneWeather(weather,cover,cache){
  bindings.set(weather,{
    beadMap:cover.rainCapture,beadBox:cover.rainBox,beadProbe:cache.rainProbe,
    beadClock:weather.weatherTime,beadWet:weather.wetness,beadRain:weather.rainLevel,
    beadWind:weather.windVector
  })
}

export function rainPanes(mat){
  const {weather}=mat
  if(!weather)return
  for(const [id,m] of Object.entries(mat)){
    if(!m?.isMaterial||installed.has(m))continue
    const mask=masks[id]||(/^window(Street)?\d+$/.test(id)?'1.':null)
    if(!mask)continue
    installed.add(m)
    const previous=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+' wet glazing '+mask
    m.onBeforeCompile=function(s,renderer){
      previous.call(this,s,renderer)
      const inputs=bindings.get(weather)
      if(!inputs)return
      Object.assign(s.uniforms,inputs)
      if(id==='windscreen')s.defines={...s.defines,VEHICLE_GLAZING:1}
      if(id==='ferryGlass')s.defines={...s.defines,FERRY_GLAZING:1}
      s.vertexShader='varying vec4 glassPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef VEHICLE_GLAZING
          glassPoint=vec4(position,abs(normal.z)-abs(normal.x));
        #else
          vec2 railDir=normal.zx*vec2(1.,-1.);
          railDir*=inversesqrt(max(.002,dot(railDir,railDir)));
          glassPoint=vec4(dot(position.xz,railDir),position.y,0.,0.);
          #ifdef TRAIN_GLAZING
            glassPoint.x+=fract(duty.w*.163)*4.61;
          #endif
        #endif`)
      s.fragmentShader=beadShader+s.fragmentShader.replace('#include <opaque_fragment>',`
        #ifndef FLIP_SIDED
          glassRain(outgoingLight,diffuseColor.a,normal,vViewPosition,${mask});
        #elif defined(TRAIN_GLAZING) || defined(FERRY_GLAZING)
          glassRain(outgoingLight,diffuseColor.a,-normal,vViewPosition,.786*${mask});
        #endif
        #include <opaque_fragment>`)
    }
  }
}
