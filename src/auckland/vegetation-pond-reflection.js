// Inland ponds share the harbour's planar reflection target. Only the
// most visible inland surface uses it, and only when the sea pass would
// be idle. Shores and ponds share the same light and shadow coordinates.
import * as T from '../../vendor/three/three.module.js'
import {broadDaylight} from './outlook-sun.js'
import {ripples} from './vegetation-ripples.js'
import {home,toVilla} from './archive.js'

const views=new WeakMap()
const off=-9999
const vertexShader=`
attribute vec4 shoreInfo;
varying float matCover;
varying vec4 surface;
varying vec3 shore;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  shore=p.xyz;
  matCover=shoreInfo.w;
  surface=vec4(shoreInfo.x,abs(shoreInfo.y)+modelMatrix[3].y,shoreInfo.z,step(0.,-shoreInfo.y));
  gl_Position=projectionMatrix*viewMatrix*p;
}
`
const fragmentShader=`
${broadDaylight}
uniform highp sampler2DShadow worldSun;
uniform mat4 sunClip;
uniform sampler2D sky;
uniform float offset;
uniform sampler2D reflection;
uniform sampler2D reflectedDepth;
uniform mat4 reflectedProjection;
uniform mat4 lifted;
uniform float mirrorLevel;
varying float matCover;
uniform sampler2D mud;
uniform sampler2D grit;
uniform sampler2D bankTurf;
uniform vec3 sun;
uniform vec3 solarFlux;
uniform vec3 diffuseFlux;
uniform vec3 sceneGrade;
uniform sampler2D weatherSky;
uniform float weatherMode;
uniform vec2 windVector;
uniform float rainLevel;
uniform float time;
varying vec4 surface;
varying vec3 shore;

float hash(vec2 xy){
  vec3 p=fract(xy.xyx*vec3(.1031,.1137,.1313));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
${ripples}
float grain(vec2 p){
  vec2 k=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(k),hash(k+vec2(1,0)),u.x),mix(hash(k+vec2(0,1)),hash(k+1.),u.x),u.y);
}
float shadow(vec3 n){
  vec3 origin=shore+n*.116;
  float beam=longShadow(origin,n);
  vec3 q=(sunClip*vec4(origin,1.)).xyz;
  float edge=max(max(abs(q.x-.5),abs(q.y-.5)),abs(q.z-.5));
  if(edge>.499)return beam;
  q.z-=.000121;
  vec2 s=vec2(.431,.22)/vec2(textureSize(worldSun,0));
  vec2 t=vec2(-s.y,s.x);
  float nearBeam=.25*(texture(worldSun,q+vec3(s,0.))+texture(worldSun,q-vec3(s,0.))+
                      texture(worldSun,q+vec3(t,0.))+texture(worldSun,q-vec3(t,0.)));
  return min(beam,mix(nearBeam,1.,smoothstep(.431,.493,edge)));
}
vec3 reflectedSky(vec3 r){
  vec2 uv=vec2(atan(r.z,r.x)*.15915494+.5+offset,asin(clamp(r.y,0.,1.))*.31831+.5);
  vec3 light=clamp(texture2D(sky,uv).rgb*vec3(1.04,1.29,1.54),vec3(.018),vec3(2.91));
  if(weatherMode>.5)light=textureLod(weatherSky,uv-vec2(offset,0.),.84).rgb/max(sceneGrade,vec3(.009));
  float canopy=grain(r.xz*9.53)+.29*grain(r.zx*28.31);
  float horizon=smoothstep(.018,.096+.28*canopy,r.y);
  return mix(vec3(.052,.097,.057)*diffuseFlux*(.52+canopy*.76),light,horizon);
}
vec3 reflectedLight(vec3 ray,float reach,float footprint){
  vec3 light=reflectedSky(ray);
  if(abs(mirrorLevel-surface.y)>.108)return light;
  vec4 pos=reflectedProjection*vec4(shore,1.);
  if(pos.w<.01)return light;
  vec2 coord=pos.xy/pos.w;
  float z=texture2D(reflectedDepth,.5+.5*coord).r;
  vec4 probe=lifted*vec4(coord,z*2.-1.,1.);
  float depth=z>.99999||abs(probe.w)<1.e-5?reach*3.:min(reach*3.,length(shore-probe.xyz/probe.w));
  vec4 bent=reflectedProjection*vec4(shore+ray*depth,1.);
  vec2 shift=clamp(bent.xy/max(.01,bent.w)-coord,vec2(-.28),vec2(.28));
  vec2 uv=.5+.5*(coord+shift*(.816-.29*footprint));
  vec2 edge=min(uv,1.-uv);
  float fade=smoothstep(.016,.083,min(edge.x,edge.y));
  vec3 local=texture2D(reflection,uv).rgb;
  if(any(isnan(local))||any(isinf(local)))return light;
  if(weatherMode>.5){
    // Sky radiance in the reflection target is already graded. Surface
    // samples and the pond itself receive the grade together later.
    vec3 gain=max(sceneGrade,vec3(.009));
    if(texture2D(reflectedDepth,uv).r>.999992)local/=gain;
    return mix(light,clamp(local,vec3(.0),vec3(6.3)/gain),fade);
  }
  return mix(light,clamp(local,vec3(.001),vec3(3.1)),fade);
}
vec2 slope(vec2 p,vec2 wave,float phase,float scale,float pixel){
  float f=length(wave);
  return wave*(scale*cos(dot(wave,p)+phase)*(1.-smoothstep(1.,4.9,pixel*f))/f);
}
void main(){
  vec3 delta=cameraPosition-shore;
  float dist=length(delta);
  vec3 v=delta/max(.001,dist);
  vec2 p=shore.xz;
  float pixel=sqrt(max(1.e-9,length(dFdx(p))*length(dFdy(p))));
  vec3 face=cross(dFdx(shore),dFdy(shore));
  float covered=surface.x;
  float formal=surface.w;
  float blur=smoothstep(.012,.395,pixel);
  vec3 n=vec3(0.,1.,0.);
  float grainA=grain(p*.426);
  float grainB=grain(p*2.718);
  float silt=.543*grainA+.284*grainB+.173*grain(p*10.);
  float rootlets=.76;
  if(covered<.45)rootlets=grain(p*13.62)+.52*grain(p*37.98);
  if(formal<.5){
    // At a high bank the measured ground can obscure the water well
    // inside its mapped outline. Follow the vertical clearance instead
    // of drawing exposed triangles at the crest of the retaining fill.
    float gap=shore.y-surface.y+surface.z;
    if(gap<.078){
      float brace=covered<.45?rootlets:grain(p*13.62)+.26;
      float rim=.012+.019*(grainB-.5)+.013*(brace-.76);
      rim+=.006*(grain(p*43.21)-.5)*(1.-blur);
      if(gap<max(.002,rim)*(1.-.875*smoothstep(.21,1.89,covered)))discard;
    }
    // Fingerlets of silt alternate with small inlets up to 5 cm
    // across the foot of the slope. Keep fountains and stone coping sharp.
    covered+=.056*(grainB-.5)+.036*(rootlets-.76);
  }
  if(covered<0.){
    if(dot(face,face)>1.e-19)n=normalize(face);
    vec2 site=p;
    if(formal<.5){
      // Continue the surveyed coordinates and texture scale used in
      // vegetation-floor. The camera/harbour axes can point elsewhere.
      vec2 row=vec2(${Math.cos(home.angle)},${Math.sin(home.angle)});
      site=vec2(dot(row,p),dot(vec2(-row.y,row.x),p))+vec2(${home.x},${home.z});
    }
    vec2 uv=formal>.5?(p+shore.y*vec2(.317,.443))*.671:vec2(site.y,-site.x)*.791;
    vec3 gravel=texture2D(grit,uv).rgb;
    vec3 soil=texture2D(mud,site*.632).rgb;
    float wet=1.-smoothstep(.011,.23,-covered+.167*(silt-.5));
    vec3 earth=mix(soil*vec3(.536,.758,.831),gravel*vec3(.144,.176,.152),smoothstep(.217,.793,silt));
    vec3 reed=texture2D(bankTurf,site/2.1).rgb*vec3(.131,.309,.136);
    float cover=smoothstep(.078,.832,-covered+.529*(silt-.31)+.316*(rootlets-.569));
    earth=mix(earth,reed,cover*.847);
    vec3 stone=gravel*vec3(.701,.721,.746)*(.847+.371*grainB);
    vec3 bank=mix(earth,stone,formal)*(1.-mix(.354,.431,formal)*wet);
    float beam=shadow(n)*max(0.,dot(sun,n));
    bank*=vec3(.287,.347,.416)*diffuseFlux+vec3(1.482,1.394,1.331)*beam*solarFlux;
    float gleam=pow(clamp(dot(reflect(-v,n),sun),0.,1.),34.);
    gl_FragColor=vec4(bank+vec3(.063)*wet*gleam*beam*solarFlux,1.);
    return;
  }
  // Short wind trains cross the longer capillary ripples. Damp the
  // disturbance next to a planted bank and filter sub-pixel ridges.
  float shelter=smoothstep(.01,1.31,covered)+.329;
  float drift=grain(p*.226-.113*time);
  float deformed=grain(p*vec2(.716,1.597)+time*vec2(-.142,.043));
  vec2 u=p+vec2(.447*drift+.137*deformed,.319*grain(p*.357+.037*time)+.115*grainB);
  float fineWind=grain(p.yx*3.86-time*vec2(.271,.596));
  u+=.037*vec2(fineWind,grain(p*3.16+time*vec2(.371,.088)));
  float filtered=.436*pixel+.564*max(length(dFdx(p)),length(dFdy(p)));
  mat2 flow=mat2(1.);
  float speed=length(windVector);
  if(weatherMode>.5&&speed>.01){
    vec2 axis=windVector/speed;
    flow=mat2(axis,vec2(-axis.y,axis.x));
    // Change the direction of the waves without rotating the entire
    // surface about the remote world origin as the wind backs.
    u+=.036*vec2(grain(p+time*.213),deformed);
  }
  vec2 waves=slope(u,vec2(4.17,1.76),-1.732*time,.009,pixel)
            +slope(u,vec2(11.62,-4.6),-3.416*time,.014,pixel)
            +slope(u,vec2(7.73,16.8),2.17*time,.011,pixel)
            +slope(u,vec2(35.99,9.87),-5.15*time,.014,filtered)
            +slope(u,vec2(-23.21,49.43),7.33*time,.011,filtered)
            +slope(u,vec2(72.11,13.51),-11.31*time,.009,filtered)
            +slope(u,vec2(94.71,-39.89),-12.71*time,.008,filtered)
            +slope(u,vec2(86.93,87.07),14.21*time,.006,filtered);
  waves*=shelter*(.236+.611*drift+.419*deformed)*(.978-.263*formal);
  vec3 splash=vec3(.0);
  vec2 basin=vec2(0.);
  if(matCover<-.5)splash=fountain(p,filtered,basin);
  if(weatherMode>.5){
    waves=flow*waves*clamp(.274+speed*.128+.275*rainLevel,.247,1.91);
    if(rainLevel>.01&&pixel<.019)splash+=shower(p,pixel);
  }
  float froth=splash.z*(1.-smoothstep(.036,.21,pixel));
  float bubbles=grain(p*28.7+time*2.61);
  waves+=splash.xy+froth*(vec2(bubbles,grain(p.yx*36.7-time*3.18))-.5)*.353;
  n=normalize(vec3(waves.x,1.,waves.y));
  vec3 ray=reflect(-v,n);
  float beam=shadow(vec3(0.,1.,0.));
  float nv=clamp(dot(n,v),0.,1.);
  float fresnel=.021+.949*pow(1.-nv,5.);
  float visibility=smoothstep(.006,.193,covered);
  float depth=max(.0,surface.z)+.297*covered;
  float transmission=exp(-depth*2.97/max(.36,nv));
  vec3 bed=texture2D(mud,p*.637+waves*1.64).rgb*vec3(.688,.631,.672);
  float bloom=grain(p*.132+drift*.331);
  vec3 body=mix(vec3(.016,.055,.058),vec3(.043,.071,.028),bloom);
  body=mix(body,vec3(.012,.087,.101),formal*.59);
  body=mix(body,bed,transmission*.713);
  if(matCover<-.5){
    if(matCover> -1.5)body=mix(body,vec3(.082,.248,.214),.731);
    else{
      body=mix(body,vec3(.047,.119,.091),.44);
      if(length(basin)<1.14)body=mosaic(basin,waves,v,filtered);
    }
  }
  float ndl=max(0.,dot(n,sun));
  body*=vec3(.214,.267,.321)*diffuseFlux+vec3(.971,.953,.887)*beam*ndl*solarFlux;
  vec3 reflected=reflectedLight(ray,dist,blur);
  vec3 bent=mix(reflected*vec3(.769,.808,.852),vec3(.093,.136,.136)*diffuseFlux,blur*.111);
  float glint=pow(max(0.,dot(ray,sun)),mix(2754.,133.,blur));
  vec3 colour=mix(body,bent,clamp(.861*fresnel+.014,.018,.912));
  colour+=vec3(6.12,5.73,5.68)*solarFlux*beam*glint*(1.-.952*blur);
  if(froth>.001){
    vec3 scatter=vec3(.198,.271,.307)*diffuseFlux+vec3(.911,.927,.829)*beam*solarFlux;
    colour=mix(colour,scatter,clamp(.831*froth*smoothstep(.119,.779,bubbles),0.,.951));
  }
  colour*=.939+.107*drift;
  if(matCover>.003){
    // Floating colonies gather along a sheltered edge. Small clear
    // openings reveal the moving water and its reflected surroundings.
    vec2 f=p+vec2(.328*silt,.219*drift);
    float mass=.396*grain(f*.146)+.264*grain(f*.384)+.214*grain(f*1.484)+.126*grain(f*5.621);
    mass+=.121*(1.-smoothstep(.23,2.15,covered));
    float thresh=.734-.407*matCover;
    // Two measured noise scales provide mottling across a raft of
    // thousands of overlapping leaves without a visible repeating grid.
    vec2 raft=mat2(.772,-.636,.636,.772)*p;
    vec3 buds=texture2D(grit,raft*1.074-.003*drift).rgb;
    vec3 leaves=texture2D(mud,p.yx*2.781+.017*drift).rgb;
    float dots=clamp(1.783*buds.g+2.914*leaves.r-.129,.023,1.312);
    float fine=smoothstep(.224,.873,dots)-.499;
    float broken=(.141*(grain(f*17.21)-.5)+.112*fine)*(1.-blur);
    float film=smoothstep(thresh-.036,thresh+.027,mass+broken);
    float light=grain(f*3.218)+.431*grain(f*9.18)+.19*grain(raft*32.84)+.449*fine;
    if(pixel<.0091){
      // Pairs of millimetre-scale oval fronds are visible near the feet.
      vec2 field=raft*104.+.316*vec2(grain(p*81.),grain(p.yx*41.));
      vec2 cell=floor(field);
      float k=hash(cell);
      vec2 local=fract(field)-.5;
      float a=k*6.28318;
      local=mat2(cos(a),sin(a),-sin(a),cos(a))*local;
      float leaf=length(vec2(abs(local.x)-.191,local.y*1.196));
      float close=1.-smoothstep(.002,.0091,pixel);
      float centre=1.-smoothstep(.137,.221,leaf);
      film*=1.-close*.241*(1.-centre);
      light+=close*(.332*centre+.627*k-.391);
    }
    vec3 herbs=mix(vec3(.134,.198,.063),vec3(.357,.426,.171),clamp(.711*light+.214*mass,0.,1.));
    herbs*=.781+.312*clamp(dots,0.,1.322);
    herbs*=vec3(.178,.224,.285)*diffuseFlux+vec3(.989,.947,.749)*beam*ndl*solarFlux;
    colour=mix(colour,herbs,film*(.701+.291*smoothstep(.019,.211,nv)));
  }
  gl_FragColor=vec4(colour*(.618+.382*visibility),1.);
}
`

export function inlandReflection(longLight,water){
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,
    uniforms:{...water,mirrorLevel:{value:off},mud:{value:null},grit:{value:null},bankTurf:{value:null}}})
  const mirrors=new Set()
  views.set(longLight,{mirrors,material})
  const active=material.uniforms.mirrorLevel
  return {
    material,
    select(camera,dir,enabled){
      let best=.00063,next=off
      if(enabled){
        const p=camera.position
        const tan=Math.tan(camera.fov*Math.PI/360)
        const spread=1/Math.sqrt(1+tan*tan*(1+camera.aspect*camera.aspect))
        for(const item of mirrors){
          const {x,y,z,r}=item
          if(p.y<=y+.18)continue
          const dx=x-p.x,dy=y-p.y,dz=z-p.z
          const d=Math.hypot(dx,dy,dz)
          if(d>r+117||dx*dir.x+dy*dir.y+dz*dir.z+r<spread*d)continue
          const score=r*r/(d*d+3)*(y===active.value?1.3:1)
          if(score>best){best=score;next=y}
        }
      }
      active.value=next
      return next===off?null:next
    }
  }
}

export function pondMesh(packet,mat,chunk){
  const {material,mirrors}=views.get(mat.flightSun)
  const {data,offset,level}=packet
  if(mat.weather&&!material.uniforms.solarFlux)Object.assign(material.uniforms,mat.weather)
  material.uniforms.mud.value=mat.earth.map
  material.uniforms.grit.value=mat.aggregate.map
  material.uniforms.bankTurf.value=mat.lawn.map
  const g=new T.BufferGeometry()
  const fields=new T.InterleavedBuffer(data.subarray(0,offset),7)
  g.setAttribute('position',new T.InterleavedBufferAttribute(fields,3,0))
  g.setAttribute('shoreInfo',new T.InterleavedBufferAttribute(fields,4,3))
  g.setIndex(new T.BufferAttribute(new Uint32Array(data.buffer,offset*4),1))
  g.computeBoundingSphere()
  const surface=new T.Mesh(g,material)
  surface.name='Auckland freshwater'
  surface.renderOrder=74
  const centre=g.boundingSphere.center
  const [x,z]=toVilla(centre.x+chunk.x,centre.z+chunk.z)
  const area={x,y:level-home.alt,z,r:g.boundingSphere.radius}
  mirrors.add(area)
  g.addEventListener('dispose',()=>mirrors.delete(area))
  return surface
}
