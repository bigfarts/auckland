import {twinTrayOffset} from './night-lamps-tunnels.js'

// Interior luminance is independent of the outdoor cloud shadow and
// rain. A modest day/night adjustment simulates the road lighting
// controller. Alpha .775 marks a graded surface, .792 dry tunnel paving.
const lining=`
varying vec2 boreMetric;
varying vec3 boreView;
uniform float nightLevel;
uniform sampler2D boreGrain;
float seam(float distanceM,float width,float px){
  return 1.-smoothstep(width-.5*px,width+.5*px,distanceM);
}
float run(float u,float pitch,float size,float px){
  float offset=abs(mod(u+.5*pitch,pitch)-.5*pitch);
  float overlap=max(0.,min(offset+.5*px,.5*size)-max(offset-.5*px,-.5*size));
  return mix(overlap/px,size/pitch,smoothstep(.374*pitch,.961*pitch,px));
}
vec3 bore(vec3 paint){
  vec2 m=boreMetric;
  vec2 px=max(fwidth(m),vec2(.0002));
  float s=m.x,y=m.y;
  float dim=1.-.327*nightLevel;
  float aggregate=texture2D(boreGrain,m*.254).g;
  float finish=.928+.783*clamp(aggregate,.008,.38);
  if(y<0.){
    float id=floor(.5-y),x=abs(y+id);
    float casing=.022+.019*seam(abs(x-.391),.031,px.y);
    if(id==5.){
      float slot=run(s,.472,.043,px.x);
      float rail=seam(abs(x-.374),.044,px.y);
      return vec3(.0022+.0094*slot+.017*rail)*dim*finish;
    }
    float width=id==1.?.197:id==3.?.243:.293;
    float pitch=id==2.?5.5:id==4.?.617:1.375;
    float len=id==2.?.427:id==4.?.364:1.317;
    float cell=run(s,pitch,len,px.x);
    float lens=seam(x,width,px.y);
    float bloom=exp(-11.9*abs(x-width));
    float outputM=id==1.?6.77:id==3.?1.96:3.69;
    vec3 housing=vec3(casing*finish*dim);
    return housing+paint*cell*dim*(outputM*lens+.122*bloom);
  }
  if(y>6.){
    float rib=run(s-.44,3.3,.086,px.x);
    float cable=run(y-16.,.332,.051,px.y);
    return paint*dim*finish*(.077+.125*exp(-2.16*abs(y-16.))+.104*rib-.032*cable);
  }
  // The lower wearing surface and the smooth, pale wall above it have
  // different gloss and joint spacings. Give each panel a shallow roll.
  float curb=1.-smoothstep(.68,.79,y);
  float upper=smoothstep(3.59,3.75,y)*(1.-smoothstep(.256,.572,paint.r));
  float spacing=mix(1.517,3.034,curb);
  float joint=run(s,spacing,.016,px.x);
  float bolt=run(s-.105,1.517,.054,px.x)*run(y-.189,.816,.052,px.y);
  float form=run(y-.173,.816,.012,px.y);
  float falloff=.69+.31*smoothstep(.46,1.81,y);
  float change=1.-.124*curb-.387*upper;
  float wear=.037*sin(4.141*s)*(.48+.52*upper)+.019*sin(.733*s+.54*y);
  float sampleM=finish*falloff*change*(1.+wear-.352*joint-upper*(.218*form+.479*bolt));
  float footing=seam(y,.094,px.y);
  float gleam=pow(max(0.,1.-abs(dot(normalize(boreView),normalize(cross(dFdx(boreView),dFdy(boreView)))))),3.);
  float height=1.-smoothstep(.13,1.381,abs(y-2.11+.026*sin(5.21*s)));
  float gloss=.096*height*gleam*(1.-joint);
  vec3 diffuse=paint*(.318*sampleM)*(1.-.731*footing);
  // Small inset edge reflectors, clear of the painted traffic lines.
  float marker=run(s-.631,8.25,.136,px.x)*seam(abs(y-.512),.047,px.y);
  float line=seam(abs(y-.162),.033,px.y)*(.26+.524*gleam);
  return dim*(diffuse+gloss+vec3(1.134,1.063,.842)*(marker+line));
}
`

const sealed=`
uniform float nightLevel;
uniform float trayOffset;
float reflectedStrip(float x,float facing,float side){
  float err=(x*facing-5.348*side)/length(vec2(5.348,x));
  return exp(-178.*err*err);
}
vec3 tunnelAsphalt(vec3 base,vec2 metric,vec3 viewP){
  vec3 px=dFdx(-viewP),py=dFdy(-viewP);
  vec2 a=dFdx(metric),b=dFdy(metric);
  vec3 across=normalize((px*b.y-py*a.y)*sign(a.x*b.y-a.y*b.x));
  vec3 normal=normalize(cross(px,py));
  vec3 view=normalize(viewP);
  float facing=clamp(abs(dot(normal,view)),.0,1.);
  float side=dot(across,view);
  // Angular distance of the reflected direction to the continuous
  // strip. The rough return is wider and dimmer than on a wet road.
  float grazing=(1.-facing)*(1.-facing);
  float lobe=reflectedStrip(metric.x-trayOffset,facing,side);
  if(trayOffset>.1)lobe=.567*(lobe+reflectedStrip(metric.x+trayOffset,facing,side));
  float streak=.108*lobe*grazing;
  float glow=.157/(1.+.176*metric.x*metric.x);
  float chip=clamp(base.g*47.,.17,1.72);
  vec3 gloss=vec3(1.,.943,.814)*streak*(.597+.403*chip);
  float paint=smoothstep(.047,.133,base.g);
  return (base*(1.297+.938*paint+glow)+gloss)*(1.-.312*nightLevel);
}
`

export function tunnelMaterials(mat,T){
  const liner=mat.tunnelLiner=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  liner.customProgramCacheKey=()=> 'Tunnel wall panels and lamp carriers'
  liner.onBeforeCompile=s=>{
    s.uniforms.nightLevel=mat.weather.nightLevel
    s.uniforms.boreGrain={value:mat.stoneGrain}
    s.vertexShader='varying vec2 boreMetric; varying vec3 boreView;\n'+s.vertexShader
      .replace('#include <project_vertex>','#include <project_vertex>\nboreMetric=uv;boreView=-mvPosition.xyz;')
    s.fragmentShader=lining+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight=bore(vColor.rgb);
      #include <opaque_fragment>
      gl_FragColor.a=.775;
    `)
  }
  for(const [name,offset] of [['tunnelRoad',0],['tunnelTwinRoad',twinTrayOffset]]){
    const road=mat[name]=mat.motorway.clone()
    const finish=mat.motorway.onBeforeCompile
    road.customProgramCacheKey=()=> 'Motorway under tunnel lighting'
    road.onBeforeCompile=(s,renderer)=>{
      finish.call(road,s,renderer)
      s.uniforms.nightLevel=mat.weather.nightLevel
      s.uniforms.trayOffset={value:offset}
      // Continuous thermoplastic dividers through the three-lane bores.
      // Keep the painted edge antialiasing and wear from the same profile.
      s.fragmentShader=sealed+s.fragmentShader
        .replace('pulse(s,10.71,3.1)','(lane.x>4.91?1.:pulse(s,10.71,3.1))')
        .replace('#include <opaque_fragment>',`
          outgoingLight=tunnelAsphalt(diffuseColor.rgb,vMapUv*4.65,vViewPosition);
          #include <opaque_fragment>
          gl_FragColor.a=.792;
        `)
    }
  }
}
