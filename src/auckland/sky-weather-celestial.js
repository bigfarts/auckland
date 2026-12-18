// The sun and moon remain sharp at any atlas resolution. Sky alpha stores
// their transmittance through the intervening vapour, including thin cirrus.
export const cloudAtlas=`
  uniform sampler2D weatherSky,skyFocus;
  uniform mat3 skyWindow;
  uniform vec4 windowShift;
  vec4 skySample(vec3 d){
    // Reproject the last cloud bank by the relative translation of the
    // camera and wind. Between updates a near bank crosses the view more
    // quickly than a distant one, while the horizon itself stays put.
    vec3 ray=normalize(d+windowShift.xyz*(windowShift.w*max(0.,d.y)));
    vec2 uv=vec2(.5+atan(ray.z,ray.x)*.15915494,.5+asin(clamp(ray.y,-1.,1.))*.31830989);
    vec4 skyValue=textureLod(weatherSky,uv,0.);
    vec3 windowCoord=skyWindow*ray;
    if(windowCoord.z>.001){
      vec2 q=windowCoord.xy/windowCoord.z;
      vec2 edge=min(q,1.-q);
      float margin=min(edge.x,edge.y);
      if(margin>.0){
        // Resolve the interleaved ray offsets in the camera's cloud
        // window. Four half-texel taps suppress the march pattern while
        // leaving the separately rendered sun, moon and stars sharp.
        vec2 a=.5/vec2(textureSize(skyFocus,0)),b=vec2(a.x,-a.y);
        vec4 crisp=.25*(textureLod(skyFocus,q-a,0.)+textureLod(skyFocus,q+a,0.)+
                        textureLod(skyFocus,q-b,0.)+textureLod(skyFocus,q+b,0.));
        skyValue=mix(skyValue,crisp,smoothstep(.0,.032,margin));
      }
    }
    return skyValue;
  }
`
export const celestial=cloudAtlas+`
  uniform sampler2D pathLight,lunar;
  uniform float lunarTable;
  uniform mat3 moonBody;
  uniform float weatherMode,solarScale;
  uniform vec3 observer,sunVector,moonVector;
  vec3 directDisc(vec3 d,vec3 toward,float r,float pixel,bool moon){
    float delta=length(toward-d);
    float disc=1.-smoothstep(r-.51*pixel,r+.51*pixel,delta);
    if(disc<=0.)return vec3(0.);
    float penumbra=sqrt(max(.001,1.-(delta*delta)/(r*r)));
    vec2 uv=vec2(.5+.5*sign(d.y)*sqrt(abs(d.y)),sqrt(max(.0,observer.y*.01)));
    vec3 transmittance=textureLod(pathLight,uv,0.).rgb;
    if(moon){
      vec3 sphere=normalize((d-toward)/r-penumbra*toward);
      float solar=max(.0,dot(sphere,sunVector));
      float albedo=.541;
      if(lunarTable>.5){
        vec3 moonNormal=moonBody*sphere;
        vec2 lunarUV=vec2(.5+atan(moonNormal.y,moonNormal.x)*.15915494,
                          .5-asin(clamp(moonNormal.z,-1.,1.))*.31830989);
        float lod=log2(max(1.,pixel*80./r));
        float rock=textureLod(lunar,lunarUV,lod).r;
        albedo=rock*rock*mix(.625,1.144,smoothstep(.326,.822,rock));
      }
      float scattering=mix(sqrt(solar),2.*solar/(solar+penumbra+.018),.517);
      float phase=.5-.5*dot(moonVector,sunVector);
      float day=smoothstep(-.064,.329,sunVector.y);
      vec3 earthshine=vec3(.021,.028,.037)*(1.-phase);
      vec3 light=earthshine+vec3(2.87,2.78,2.66)*scattering*mix(1.,.136,day);
      float adaptation=mix(.47,1.,smoothstep(.000081,.0005,pixel));
      return transmittance*disc*albedo*light*adaptation;
    }
    return min(vec3(119.),154.*transmittance)*disc*(.58+.42*penumbra);
  }
  vec3 atmosphereLight(vec3 d){
    float pixel=max(.000001,.5*(length(dFdx(d))+length(dFdy(d))));
    vec4 skyValue=skySample(d);
    vec3 discs=directDisc(d,sunVector,.00465305*solarScale,pixel,false)+directDisc(d,moonVector,.00457,pixel,true);
    return skyValue.rgb+discs*skyValue.a;
  }
`
