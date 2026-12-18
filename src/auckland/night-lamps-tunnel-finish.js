import {twinTrayOffset} from './night-lamps-tunnels.js'
import {signalOffset,signalPitch} from './night-lamps-bore-fittings.js'

// Four 5-column characters fit in one 24-bit row. Keep the two small
// door notices in the existing material, including at night underground.
const type={
  F:[31,16,16,30,16,16,16],I:[31,4,4,4,4,4,31],R:[30,17,17,30,20,18,17],
  E:[31,16,16,30,16,16,31],X:[17,17,10,4,10,17,17],T:[31,4,4,4,4,4,4]
}
const rows=word=>Array.from({length:7},(_,i)=>[...word].reduce((v,c)=>(v<<6)+type[c][i],0)).join(',')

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
float segmentInset(vec2 p,vec2 a,vec2 b){
  vec2 d=b-a;
  return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
}
vec3 signFace(vec2 p,vec2 px){
  float width=max(px.x,px.y);
  float r=length(p);
  float ring=seam(abs(r-.418),.034,width);
  vec2 q=vec2(p.x+.123,abs(p.y)-.098);
  float eight=abs(length(q)-.083);
  float zero=abs(length(vec2(p.x-.123,max(0.,abs(p.y)-.091)))-.084);
  float digits=seam(min(eight,zero),.021,width);
  float spot=length(fract((p+.003)*67.)-.5);
  float grain=1.-.738*smoothstep(.331,.493,spot)*(1.-smoothstep(.003,.016,width));
  float glow=exp(-22.*abs(r-.418));
  return vec3(.003)+vec3(2.443,.026,.011)*(ring*grain+.083*glow)
           +vec3(2.77,2.56,2.364)*digits*grain;
}
vec3 exitPanel(vec2 p,vec2 px,vec3 paint){
  float width=max(px.x,px.y);
  p.x=-p.x;
  float door=seam(abs(p.x-.336),.117,width)*seam(abs(p.y),.371,width);
  vec2 shoulder=vec2(-.038,.169),hip=vec2(-.109,-.043);
  float fig=length(p-vec2(.028,.263))-.022;
  fig=min(fig,segmentInset(p,shoulder,hip)-.019);
  fig=min(fig,segmentInset(p,shoulder,vec2(-.212,.202)));
  fig=min(fig,segmentInset(p,vec2(-.212,.202),vec2(-.298,.082)));
  fig=min(fig,segmentInset(p,shoulder,vec2(.088,.052)));
  fig=min(fig,segmentInset(p,vec2(.088,.052),vec2(.189,.111)));
  fig=min(fig,segmentInset(p,hip,vec2(-.211,-.19)));
  fig=min(fig,segmentInset(p,vec2(-.211,-.19),vec2(-.36,-.151)));
  fig=min(fig,segmentInset(p,hip,vec2(.053,-.134)));
  fig=min(fig,segmentInset(p,vec2(.053,-.134),vec2(.156,-.334)));
  return mix(vec3(.219,.322,.237),paint*.61,max(door,seam(fig,.046,width)));
}
float arrowLeft(vec2 p,vec2 px){
  float bar=seam(abs(p.y),.089,px.y)*seam(abs(p.x),.283,px.x);
  float tip=seam(abs(.31+p.x-abs(p.y)*.366),.028,max(px.x,px.y*.366));
  return max(bar,tip*seam(abs(p.y),.407,px.y));
}
float notice(vec2 p,vec2 px){
  const int leftWord[7]=int[7](${rows('FIRE')});
  const int rightWord[7]=int[7](${rows('EXIT')});
  vec2 q=vec2(59.4*p.x+(p.x>0.?-2.5:25.5),(.364-p.y)*22.1);
  float text=0.;
  if(q.x>=0.&&q.x<23.&&q.y>=0.&&q.y<7.){
    int glyph=p.x<0.?leftWord[int(q.y)]:rightWord[int(q.y)];
    float pixel=float((glyph>>(22-int(q.x)))&1);
    text=mix(pixel,.394,smoothstep(.011,.037,px.x));
  }
  float edge=seam(abs(abs(p.y)-.476),.011,px.y)+seam(abs(abs(p.x)-.482),.008,px.x);
  float arrow=arrowLeft(vec2(p.x,(p.y+.213)*2.97),px*vec2(1.,2.97));
  return max(text,max(arrow,min(1.,edge)));
}
float access(vec2 p,vec2 px){
  float aa=max(px.x,px.y);
  float disc=seam(length(p-vec2(-.102,.292)),.084,aa);
  float chair=segmentInset(p,vec2(-.104,.174),vec2(-.077,-.042));
  chair=min(chair,segmentInset(p,vec2(-.091,-.042),vec2(.193,-.042)));
  chair=min(chair,segmentInset(p,vec2(-.086,.091),vec2(.11,.091)));
  chair=min(chair,segmentInset(p,vec2(.182,-.044),vec2(.277,-.239)));
  chair=min(chair,segmentInset(p,vec2(.27,-.238),vec2(.344,-.219)));
  float wheel=abs(length(p-vec2(-.101,-.127))-.219);
  float ring=seam(wheel,.032,aa)*(1.-smoothstep(-.026,.041,min(p.x+.161,p.y+.128)));
  return max(disc,max(seam(chair,.039,aa),ring));
}
vec3 fittings(vec2 m,vec2 px,vec3 n,vec3 paint,float dim){
  float id=floor(m.y);
  vec2 p=vec2(m.x,m.y-id-.5);
  if(id==31.)return signFace(p,px);
  if(id==32.)return exitPanel(p,px,paint)*dim;
  if(id==33.)return paint*1.36+.917*arrowLeft(p,px);
  if(id==34.)return paint*1.743;
  if(id==35.)return mix(paint*.636,vec3(.635),notice(p,px))*dim;
  if(id==36.)return mix(paint*.571,vec3(.688),access(p,px))*dim;
  if(id==37.){
    vec2 mark=vec2((p.x-.281)*3.91,p.y);
    if(abs(mark.x)<.479&&abs(p.y)<.433)return exitPanel(mark,px*vec2(3.91,1.),paint)*dim;
    vec2 scale=vec2(1.92,1.);
    return (paint*.852+.589*arrowLeft((p+vec2(.179,0.))*scale,px*scale))*dim;
  }
  vec3 v=normalize(boreView);
  vec3 up=viewMatrix[1].xyz;
  float face=abs(dot(n,v));
  float highlight=dot(reflect(-v,n),up);
  float roll=pow(max(0.,1.-abs(highlight-.31)),13.);
  float rim=pow(max(0.,1.-face),3.);
  float vertical=abs(dot(n,up));
  return dim*paint*(.174+.05*vertical+.19*rim+.63*roll);
}
vec3 bore(vec3 paint){
  vec2 m=boreMetric;
  float band=m.y>56.?floor((m.y+8.)/16.):0.;
  m.y-=16.*band;
  vec2 px=max(fwidth(m),vec2(.0002));
  float s=m.x,y=m.y;
  float dim=1.-.327*nightLevel;
  vec3 surface=cross(dFdx(boreView),dFdy(boreView));
  vec3 normal=surface*inversesqrt(max(dot(surface,surface),1e-18));
  if(y>=30.)return fittings(m,px,normal,paint,dim);
  float aggregate=texture2D(boreGrain,m*.254).g;
  float finish=.928+.783*clamp(aggregate,.008,.38);
  if(y<-.5){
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
  // Bored segments have pairs of service recesses and shallow cast
  // joint shadows beneath the enamel, visible even in the glossy band.
  vec3 reflected=vec3(0.);
  if(band>0.){
    float course=run(y-.734,1.437,.019,px.y);
    float pair=run(s-.275,1.517,.089,px.x)+run(s+.275,1.517,.089,px.x);
    float pocket=min(1.,pair)*run(y-.979,1.437,.121,px.y);
    float lip=run(y-1.023,1.437,.027,px.y)*min(1.,pair);
    sampleM*=1.-(.245*course+.188*pocket+.151*lip)*(1.-curb);
    float d=abs(mod(s-${signalOffset}.+${signalPitch/2}.,${signalPitch}.)-${signalPitch/2}.);
    float amber=exp(-.451*d)*smoothstep(2.4,4.6,y)*(1.-step(2250.,s));
    reflected=vec3(.113,.023,.004)*amber;
    // A softer return of the green cross-passage lamp on its reveal.
    if(band<6.){
      float phase=band==4.?s-113.:(s-111.55)*.9928;
      float next=abs(phase-clamp(floor(phase/150.+.5),0.,15.)*150.);
      reflected+=vec3(.004,.019,.009)*exp(-.172*max(.0,next-1.37))*(1.-upper);
    }
  }
  float footing=seam(y,.094,px.y);
  float gleam=pow(max(0.,1.-abs(dot(normalize(boreView),normal))),3.);
  float height=1.-smoothstep(.13,1.381,abs(y-2.11+.026*sin(5.21*s)));
  float gloss=.096*height*gleam*(1.-joint);
  vec3 diffuse=paint*(.318*sampleM)*(1.-.731*footing);
  // Small inset edge reflectors, clear of the painted traffic lines.
  float marker=run(s-.631,8.25,.136,px.x)*seam(abs(y-.512),.047,px.y);
  float line=seam(abs(y-.162),.033,px.y)*(.26+.524*gleam);
  return dim*(diffuse+gloss+reflected+vec3(1.134,1.063,.842)*(marker+line));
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
