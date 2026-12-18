import * as T from '../../vendor/three/three.module.js'
import {sunDir,windTime} from '../materials.js'
import {surfaceMotion,waveSurface,seaNormals} from './water-motion.js'
import {ShoreMap} from './water-coast.js'
import {n,frames} from './wave-spectrum.js'
import {beachProfile,beachLight} from './water-beach.js'
import {inlandReflection} from './vegetation-pond-reflection.js'
import {broadDaylight} from './outlook-sun.js'
import {spanShadow} from './harbour-light.js'
import {reflectedLamps} from './night-lamps-common.js'
import {home,toVilla} from './archive.js'
import {dryStations} from './station-terrain.js'
import {V} from '../mesh.js'

const tide=.271-home.alt
const vertexShader=`
varying vec3 shore;
#ifdef SHALLOWS
varying vec4 bed;
varying vec3 breaker;
#endif
uniform vec3 centre;
${waveSurface}
#ifdef SHALLOWS
${beachProfile}
#endif
void main(){
  vec3 p=position;
  p.xz+=centre.xz;
  float dr=length(p.xz-centre.xz);
#ifdef SHALLOWS
  float rise=dr<88.?displacement(p.xz,dr):.0;
  // Resolve the shore survey and refracted wave phase per vertex. The
  // near mesh has denser sampling than the intertidal profile.
  bed=vec4(3.,248.,0.,0.);
  breaker=vec3(0.);
  if(coastBox.z>0.&&dr<293.+595.*coastBox.w){
    bed=beachProfile(p.xz);
    bed.a*=1.-smoothstep(187.+439.*coastBox.w,283.+576.*coastBox.w,dr);
    if(bed.a>.01){
      vec4 front=beachWave(bed,p.xz);
      breaker=front.yzw;
      float fade=1.-smoothstep(48.,143.,dr);
      rise+=front.x*fade;
      // Limit chop as a crest reaches shallow sand. Allow a thin
      // swash up the beach, then expose the retreating wet edge.
      float shallows=fade*bed.b*smoothstep(.086,.29,bed.a);
      float pool=max(.0,bed.r);
      float run=mix(.016,.058,coastBox.w);
      float heave=rise*(.007+.993*smoothstep(-.092,.312,pool));
      float sheet=run*(.593+.407*front.y);
      float wrinkle=sin(p.x*4.183+p.z*.901+time*1.33)+.61*sin(p.z*4.714-p.x*.66-time*1.724);
      float fringe=.008*wrinkle*(1.-smoothstep(7.,24.,dr));
      float lip=heave+(sheet+fringe)*(1.-smoothstep(.0,.19,pool));
      rise=mix(rise,max(.006-.731*pool+fringe,lip),shallows);
    }
  }
  p.y+=rise;
#else
  if(dr<88.)p.y+=displacement(p.xz,dr);
#endif
  p.y-=dr*dr*.000000064;
  shore=p;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const fragmentShader=`
${spanShadow}
${broadDaylight}
uniform sampler2D sky;
uniform sampler2D weatherSky;
uniform sampler2D cloudShadow;
uniform vec4 cloudShadowBox;
uniform vec3 solarFlux;
uniform vec3 diffuseFlux;
uniform vec3 sceneGrade;
uniform vec3 sunVector;
uniform float nightLevel;
uniform float rainLevel;
uniform float mistDensity;
uniform float cloudCover;
uniform float offset;
uniform sampler2D reflection;
uniform sampler2D reflectedDepth;
uniform vec3 reflectedSkyGrade;
uniform mat4 lifted;
uniform sampler2D dryRoad;
uniform vec2 roadOrigin;
uniform bool hasDry;
uniform mat4 reflectedProjection;
uniform highp sampler2DShadow worldSun;
uniform mat4 sunClip;
uniform vec3 sun;
${waveSurface}
${seaNormals}
#ifdef SHALLOWS
uniform vec4 coastBox;
#endif
uniform bool reflected;
varying vec3 shore;
#ifdef SHALLOWS
varying vec4 bed;
varying vec3 breaker;
#endif

float hash(vec2 st) {
  vec3 p3=fract(st.xyx*vec3(.1031,.103,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
// The foam layer also stores independent uniform noise in its alpha
// channel. One bilinear fetch interpolates four samples of the breeze
// field, with a cubic transition across each lattice cell.
float weather(vec2 p){
  if(!isChoppy)return .5;
  vec2 f=fract(p);
  vec2 uv=(floor(p)+f*f*(3.-2.*f)+.5)/${n}.;
  return textureLod(spectrum,vec3(uv,${frames}.),.0).a;
}
#ifdef SHALLOWS
${beachLight}
#endif
// Light scattered by suspended sediment travels some distance before
// leaving the water. Integrate the sun's visibility through that column,
// including refraction, across the troughs and peaks of a wave.
float wetShadow(vec3 world,vec3 n,vec3 v,float pixel){
  if(spanTexel==0.)return 1.;
  vec3 q=(spanClip*vec4(world,1.)).xyz;
  if(any(greaterThan(abs(q-.5),vec3(.494))))return 1.;
  q.z-=spanTexel*.000622;
  vec3 through=refract(-v,n,.75);
  vec3 beam=refract(-sun,n,.75);
  vec3 column=through/max(.376,-through.y)-beam/max(.376,-beam.y);
  vec3 offset=mat3(spanClip)*column;
  float phase=hash(floor(world.xz*7.9));
  vec2 seed=vec2(cos(phase*6.28318),sin(phase*6.28318));
  vec2 pitch=(.294+min(2.46,pixel*.57))/(spanTexel*vec2(textureSize(spanDepth,0)));
  float sum=0.;
  for(int i=0;i<7;i++){
    float u=(float(i)+phase)*.14285714;
    float dep=-3.194*log(1.-min(.992,u));
    vec2 jitter=pitch*seed*(.711+dep*.584);
    sum+=texture(spanDepth,q+dep*offset+vec3(jitter,0.));
    seed=mat2(-.73737,.67549,-.67549,-.73737)*seed;
  }
  return sum*.14285714;
}
vec2 seaToSky(vec3 d){
  return vec2(.5+atan(d.z,d.x)*.159154943,.5+asin(clamp(d.y,.0,1.))*.318309886);
}
float directCloud(vec3 p){
  if(cloudShadowBox.z<=0.||sunVector.y<.0)return 1.;
  vec2 uv=(p.xz-cloudShadowBox.xy-(p.y-cloudShadowBox.w)*sunVector.xz/max(.035,sunVector.y))*cloudShadowBox.z;
  return 1.-textureLod(cloudShadow,.5+uv,0.).r*(1.-smoothstep(.441,.5,max(abs(uv.x),abs(uv.y))));
}
vec3 skyColour(vec3 d){
  if(weatherMode>.5)return textureLod(weatherSky,seaToSky(d),.84).rgb;
  vec3 incoming=texture2D(sky,vec2(atan(d.z,d.x)*.15915494+.5+offset,asin(clamp(d.y,0.,1.))*.31831+.5)).rgb;
  return clamp(incoming*vec3(1.23,1.49,1.895),vec3(.014,.036,.076),vec3(2.2,2.95,4.7));
}
void main(){
  if(hasDry){
    vec2 delta=shore.xz-roadOrigin;
    vec2 dry=mat2(.92407737,-.38220545,.38220545,.92407737)*delta/1024.;
    if(all(greaterThan(dry,vec2(0.)))&&all(lessThan(dry,vec2(1.)))&&texture2D(dryRoad,dry).r>.237)discard;
  }
  vec3 v=cameraPosition-shore;
  float dist=length(v);
  v=normalize(v);
  vec2 a=shore.xz;
  vec2 dx=dFdx(a),dz=dFdy(a);
  // Resolve the crosswind ridges even when a pixel is long and narrow
  // in the direction of view. Integrate sub-pixel ripples into the lobe.
  float footprint=sqrt(length(dx)*length(dz));
  float lod=log2(max(.0001,footprint*2.54));
  float blurred=smoothstep(-2.33,3.9,lod);
  float distant=smoothstep(215.,1039.,dist);
  float shoal=1.-smoothstep(40.,481.,dist);
  float weatherA=weather(a*.0036+17.);
  // Parallel shear bands collect small ripples and foam. Compress
  // distance across the wind, perturbing the run by the broad currents.
  vec2 fetchAxis=mat2(.941,-.338,.338,.941)*a;
  vec2 bands=fetchAxis*vec2(.0371,.187)+weatherA*3.193;
  bands.y+=1.183*weather(a*.0184+6.7)+.291*weather(a*.0994);
  float slick=weather(bands+vec2(-time*.105,.0));
  float gustLine=weather(bands*vec2(2.43,3.71)+vec2(-time*.296,.0));
  float windField=.61*weather(a*vec2(.014,.031)+weatherA*.917)+.39*weather(a*.061);
  float wind=smoothstep(.145,.823,.54*windField+.352*weatherA+.108*slick);
  vec2 flow=a+vec2(weather(a*.029),weather(a*.034+3.28))*2.74;
  // The projected footprint becomes very long downrange. Model the
  // mean reflected radiance of that unresolved spectrum instead of
  // letting isolated steep slopes alias into a field of bright flecks.
  // Long wind shadows and slicks sit between gust fronts on the harbour.
  // Advect their envelopes independently of individual wave phases.
  float fetch=.642+.966*wind+.273*gustLine;
  float streaks=0.;
  float drift=.5;
  if(weatherMode>.5){
    flow=wavetrain(a)+(flow-a-1.37)*.683;
    vec2 shelf=mat2(.923,-.385,.385,.923)*(a-windOffset*.418);
    float channel=weather(shelf*vec2(.0043,.0111));
    vec2 stream=shelf+13.83*channel+3.72*weather(shelf*.027);
    float front=weather(stream*vec2(.022,.058));
    float filament=weather(stream*vec2(.033,.109)+.451*front);
    float longSlick=weather(stream*vec2(.0034,.031)+.41*front);
    float damp=smoothstep(.21,.782,.301*channel+.416*longSlick+.219*front+.064*filament);
    streaks=smoothstep(.46,.83,.477*longSlick+.321*front+.202*filament);
    drift=mix(channel,damp,.83);
    fetch=(.309+.741*damp+.271*filament)*(.86+.588*wind+.193*gustLine);
    wind=mix(wind,drift,.51);
  }
  // Above the old cap every distant pixel still fetched the
  // short ripples. Carry the footprint through that final fade.
  vec3 w=ripples(flow,min(weatherMode>.5?3.59:2.38,lod-.29),fetch);
  float breezeStrength=length(windVector);
  float force=weatherMode>.5?clamp(.441+.231*smoothstep(.4,3.26,breezeStrength)+breezeStrength*.101+.278*rainLevel,.317,1.738):1.;
  float lowView=1.-smoothstep(.109,.512,abs(v.y));
  float textureDetail=lowView*(1.-smoothstep(.841,3.126,footprint));
  vec2 n=w.xy*force*(1.+.308*lowView);
  // Wind-driven corrugations cross the longer wave faces. Fade out
  // the finite wind rows once their separation falls below a pixel.
  vec2 crossFetch=vec2(.34,-.941);
  n+=crossFetch*((gustLine-.5)*.164+w.z*.093)*textureDetail*force;
  vec3 current=eddies(a,n,w.z);
  n*=(1.+.48*current.z)*(1.-.46*blurred*distant);
#ifdef SHALLOWS
  float depth=bed.x+shore.y-(${tide});
  vec4 front=vec4(coastBox.w*smoothstep(147.,353.,dist),breaker);
  vec2 grade=vec2(dFdx(bed.g),dFdy(bed.g));
  if(bed.a>.01&&bed.g<mix(28.,230.,coastBox.w)){
    float det=dx.x*dz.y-dx.y*dz.x;
    vec2 rise=(grade.x*vec2(dz.y,-dz.x)+grade.y*vec2(-dx.y,dx.x))*sign(det);
    rise/=max(length(rise),.0000001);
    rise=mix(rise,vec2(-.991,.129),.362*coastBox.w);
    n*=.211+.789*smoothstep(.0,.284,depth);
    n+=rise*front.z*(.86+.47*front.y)*front.w*mix(.103,.143,coastBox.w);
  }
#endif
  vec3 normal=normalize(vec3(n.x,1.,n.y));
  float tilt=dot(normal,v);
  float nv=clamp(tilt,.0,1.);
  float fresnel=.021+.958*pow(max(0.,1.-nv),5.);
  vec3 ray=reflect(-v,normal);
  vec3 reflectedColour=skyColour(ray);
  float structure=0.;
  bool variableSky=weatherMode>.5;
  float veil=variableSky?1.-directCloud(shore):0.;
  vec3 beamFlux=solarFlux*(1.-veil*.94);
  float strength=clamp(dot(beamFlux,vec3(.23,.67,.10)),0.,1.);
  if(variableSky){
    vec3 diffuse=textureLod(weatherSky,seaToSky(ray),3.5+blurred*1.7).rgb;
    reflectedColour=mix(reflectedColour,diffuse,.18+.55*blurred);
  }
  if(reflected){
    vec4 pos=reflectedProjection*vec4(shore,1.);
    vec2 uv=.5+.5*pos.xy/pos.w;
    float z=texture2D(reflectedDepth,uv).r;
    vec4 hit=lifted*vec4(uv*2.-1.,z*2.-1.,1.);
    float remaining=z>.99999?dist*3.:min(dist*3.,distance(shore,hit.xyz/max(.00001,hit.w)));
    vec4 bent=reflectedProjection*vec4(shore+ray*remaining,1.);
    vec2 shift=clamp(.5+.5*bent.xy/max(.001,bent.w)-uv,vec2(-.201,-.241),vec2(.201,.241));
    // At grazing incidence a small change in facet slope moves a
    // reflected point light mainly down the wave face. Preserve that
    // stretch while narrowing the footprint across the wave.
    float narrow=nightLevel*(1.-.71*nv);
    uv+=shift*(mix(.517,.291,blurred)+vec2(0.,.273*blurred*narrow));
    float feather=smoothstep(.012,.084,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
    // A distant skyline occupies a narrow part of the reflected
    // hemisphere. Integrate the unresolved curvature of capillary waves
    // along a vertical lobe while keeping nearby piles well defined.
    float depthWeight=remaining/max(1.,remaining+dist);
    float slopeCone=mix(.00152,.0384,blurred)*(.687+.437*wind)*depthWeight;
    vec2 extent=vec2(textureSize(reflection,0));
    float mip=clamp(log2(max(1.,extent.y*slopeCone*(.657-.341*narrow))),0.,5.);
    vec2 streak=vec2(.137-.083*narrow,1.)*slopeCone*(.553-.093*narrow);
    vec3 land=textureLod(reflection,uv,mip).rgb*.465;
    land+=(textureLod(reflection,uv-streak,mip).rgb+
           textureLod(reflection,uv+streak,mip).rgb)*.2675;
    if(any(isnan(land))||any(isinf(land)))land=reflectedColour;
    if(variableSky){
      // Match the mirror exposure before combining the sky and surface
      // lobes. Bright coastal lights can span both in the filtered mip.
      float hitDepth=texture2D(reflectedDepth,uv).r;
      if(hitDepth<.999992){
        land*=sceneGrade;
        float haze=1.-exp(-remaining*min(.004,mistDensity+.000037));
        land=mix(land,reflectedColour,.755*haze);
      }else{
        land=mix(reflectedColour,land*reflectedSkyGrade,.52+.37*narrow);
      }
      if(narrow>0.){
        // The isotropic mip still dilutes unresolved glints across the
        // short axis. Recover the bright lobe relative to the local sky.
        vec3 glint=max(vec3(0.),land-reflectedColour*1.37);
        land+=glint*narrow*blurred*(.97+.37*wind);
      }
    }
    structure=feather*(1.-smoothstep(.022,.171,dot(land,vec3(.22,.67,.11))))*(1.-.317*distant);
    vec3 cap=variableSky?vec3(18.):vec3(2.8,3.7,4.5);
    reflectedColour=mix(reflectedColour,min(land,cap),feather);
  }
  vec3 q=(sunClip*vec4(shore,1.)).xyz;
  // A refracted ray meets a different point of a rough wave than
  // on a level waterline. Vary the entry point over the integrated
  // light column, keeping the hard contact with the nearest pile.
  float capillary=weather(flow*.913-windOffset*.208)-.5;
  float wavering=(.592*(gustLine-.5)+3.47*capillary+2.114*w.z)*min(1.,force);
  vec2 bend=4.13*n+v.xz*wavering;
  vec3 surfaceAt=shore+vec3(bend.x,.18*w.z,bend.y);
  float beam=wetShadow(surfaceAt,normal,v,footprint);
  beam=min(beam,longShadow(shore,vec3(0.,1.,0.)));
  float edge=max(max(abs(q.x-.5),abs(q.y-.5)),abs(q.z-.5));
  if(edge<.499)beam=min(beam,mix(texture(worldSun,q),1.,smoothstep(.43,.494,edge)));
  // The harbour carries green estuarine sediment in streaks on a
  // turquoise base. Only the direct part of that scattering is in shadow.
  float plume=.48*weather((a+flow)*.00157+1.67)+.32*weather(a*.00621+weatherA)+.2*weather(a*.016+weatherA*.938);
  float sediment=smoothstep(.207,.784,plume+.157*current.z);
  // Suspended particles return more green-blue light when the sun
  // is high. Preserve the separate spectrum of the refracted bottom.
  float highSun=variableSky?smoothstep(.47,.94,sunVector.y)*smoothstep(.183,.926,strength):0.;
  float exposed=highSun*(1.-.361*lowView);
  vec3 body=mix(vec3(.0096,.052,.078),vec3(.0163,.067,.061),sediment);
  body*=.758+.232*wind+.141*slick;
  body*=1.+vec3(-.311,.152,-.162)*exposed;
#ifdef SHALLOWS
  if(bed.a>.01&&bed.g<132.)body=bottomLight(bed,depth,nv,body,n,gustLine);
#endif
  // The upper column still sees the unscreened part of the sky
  // when a bridge cuts the direct beam. Keep the blue-green volume
  // response in the penumbra and the narrow contact at each pier.
  vec3 ambient=vec3(.142,.166,.204)+vec3(.167,.287,.188)*(1.-beam);
  body*=ambient*diffuseFlux+vec3(.958,.947,.944)*beamFlux*max(dot(sun,normal),.0)*beam;
  if(variableSky)body*=sceneGrade*mix(vec3(1.),vec3(.382,.474,.578),nightLevel);
  float scatter=mix(.036,.492,blurred)*(.81+.32*wind);
  vec3 diffuseSky=mix(vec3(.071,.194,.257),vec3(.103,.307,.457),distant);
  vec3 reflectedSky=reflectedColour*mix(vec3(.387,.481,.489),vec3(.326,.592,.702),distant);
  if(variableSky){
    // Integrate the changed sky over a broadened cone around the wave
    // normal. The low sun and shore lights streak across the same chop.
    vec3 d=normalize(ray+vec3(.0,.097+.073*blurred,.0));
    vec3 scatterSky=textureLod(weatherSky,seaToSky(d),4.78+1.232*blurred).rgb;
    float twilight=(1.-smoothstep(.072,.334,sunVector.y))*smoothstep(-.104,.011,sunVector.y);
    vec3 tone=vec3(.466,.571,.604)+vec3(.329,.272,.293)*nightLevel+twilight*vec3(.379,.413,.305);
    // At grazing angles a wave flank intercepts skylight even where
    // the average plane reflects a shadowed structure. Integrate those
    // facets over the whole upwind lobe, keeping the pier silhouettes.
    float daylight=(1.-nightLevel)*(1.-twilight);
    float flank=(.134+.151*wind)*(.749+.251*force)*(.31+.69*twilight)+.183*daylight*lowView;
    float steep=1.-smoothstep(.196,.79,nv);
    // The inclined facets that carry the near-horizon reflection are
    // partly hidden by the windward crest. The masking is stronger at
    // grazing incidence and suppresses the back face of each wavelet.
    float crestMask=smoothstep(-.043,.149,tilt);
    tone*=1.-daylight*steep*(.812-.634*crestMask);
    reflectedSky=mix(reflectedColour,scatterSky,flank*steep)*tone;
    float gold=twilight*pow(max(0.,dot(normalize(vec3(v.x,0.,v.z)),-sunVector)),5.46);
    float warmSide=gold*smoothstep(-.033,.019,sunVector.y);
    warmSide*=1.-.71*smoothstep(.16,.466,nv);
    reflectedSky*=mix(vec3(1.),vec3(1.361,1.087,.627),warmSide);
    reflectedSky+=vec3(.117,.072,.016)*warmSide*directCloud(shore);
    body+=sceneGrade*vec3(.021,.039,.052)*(.31+.69*twilight)*(.71+.259*wind)*steep;
    diffuseSky=scatterSky*tone*mix(vec3(1.),vec3(1.248,1.071,.651),warmSide);
    scatter*=1.-.39*(1.-drift);
    scatter*=1.-.731*nightLevel;
    structure*=mix(.964,.456,nightLevel);
    beam=mix(.897,beam,strength);
  }
  vec3 lit=mix(reflectedSky,diffuseSky,scatter*(1.-.91*structure));
  lit*=vec3(.876+.124*beam,.959+.041*beam,.887+.113*beam);
  float reflectance=clamp(fresnel*(.834-.073*blurred)+.022,.012,.789);
  if(variableSky)reflectance=mix(reflectance,clamp(fresnel*.919+.034,.018,.916),1.-nightLevel);
  lit*=1.+vec3(-.372,.098,-.082)*exposed*(1.-.741*structure)*smoothstep(.035,.211,nv);
  vec3 result=mix(body,lit,reflectance)*current.y;
  result*=1.-.196*structure*(1.-.396*wind);
  float textureContrast=textureDetail*mix(1.,.53,nightLevel);
  float acrossSwell=smoothstep(.063,.226,v.y)*(1.-smoothstep(.411,.697,v.y));
  textureContrast+=exposed*(.547+.392*acrossSwell)*(1.-.619*textureDetail)*(1.-.723*distant);
  float facets=3.312*dot(n,v.xz)+.253*w.z;
  facets+=exposed*acrossSwell*(.417*capillary+.163*w.z)*(1.-smoothstep(.814,2.8,footprint));
  result*=1.+textureContrast*clamp(facets,-.593,.461);
  result*=mix(.799,1.138,wind)*(.983+(.108-.053*distant)*w.z);
  result*=1.-.071*shoal*(1.-beam);
  float windrow=smoothstep(.592,.953,w.z*.207+.309*gustLine+.565*slick);
  float foam=smoothstep(.784,1.14,w.z+.317*gustLine+.182*wind)*windrow;
  float sparkle=smoothstep(.338,.631,abs(dot(w.xy,vec2(.832,.591)))+.253*w.z);
  float flare=(.407*foam+.024*windrow+.356*sparkle)*(.31+.69*wind);
  // Individual capillary ridges become sub-pixel glints at distance.
  // Nearby, the phase-resolved spectrum carries the actual whitecaps.
  // Retain small highlights under calm conditions. Breaking waves
  // need a developed fetch. Keep the separate solar glint below.
  float breaking=variableSky?smoothstep(1.54,5.71,breezeStrength):1.;
  flare*=mix(mix(.51,.16,blurred),1.,breaking);
  float spray=exposed*breaking*smoothstep(23.,87.,dist)*(1.-.719*distant);
  flare+=spray*smoothstep(.401,.764,w.z+.463*capillary+.118)*(.084+.146*windrow);
  vec3 spindrift=variableSky?sceneGrade*(.289*diffuseFlux+.711*beamFlux):vec3(1.);
  result+=spindrift*vec3(.429,.601,.667)*flare*(.147+.853*beam)*(1.-.57*distant);
  result+=spindrift*mix(vec3(.072,.111,.125),vec3(.543,.612,.628),beam)*current.x;
  result+=spindrift*vec3(.027,.046,.036)*current.z*(.39+.61*beam);
  float glint=pow(max(dot(sun,ray),0.),mix(1643.,102.,blurred));
  vec3 sparkleTint=vec3(8.93,8.16,7.71);
  if(variableSky){
    // Sun glitter comes from the slopes which exactly half the view
    // and solar directions. A circular lobe on the reflected vector
    // would spread the low sun sideways across the entire harbour.
    vec3 source=sunVector.y>-.009?sunVector:sun;
    vec3 halfSlope=normalize(v+source);
    float radiance=textureLod(weatherSky,seaToSky(source),.7).a;
    float low=(1.-smoothstep(.035,.243,source.y))*smoothstep(-.006,.023,sunVector.y);
    float variance=mix(.000066,.00213,blurred)*(.414+force*.586)*(.641+.593*wind);
    vec2 slopes=halfSlope.xz/max(.003,halfSlope.y);
    vec2 err=slopes-normal.xz;
    float footprintSun=.00243/max(.035,source.y+v.y);
    vec2 across=normalize(source.xz+vec2(.00001));
    vec2 basis=vec2(dot(err,across),dot(err,vec2(-across.y,across.x)));
    vec2 rough=vec2(variance,variance+footprintSun*footprintSun);
    float density=dot(basis*basis,1./rough);
    float glimmer=.907*exp(-.5*density)+.093*exp(-.086*density);
    float power=clamp((.081+.292*low)/(variance*512.+.027),.077,6.47);
    vec3 emitter=sceneGrade*beamFlux+vec3(.85,.362,.064)*low;
    result+=sparkleTint*emitter*glimmer*power*beam*mix(.254,1.,radiance);
    result*=.963+.177*streaks;
    // The finest band is a mix of smooth menisci and broken sky,
    // with a wider lobe on the windward face of each gust.
    result+=vec3(.010,.017,.019)*(.31+.69*sediment)*smoothstep(.051,.184,nv)*sceneGrade*beam;
    glint=0.;
  }
  result+=beam*sparkleTint*glint*mix(1.,.069,blurred);
#ifdef SHALLOWS
  if(bed.a>.017&&bed.g<mix(9.,216.,coastBox.w)){
    float foamCover=shorelineFoam(bed,front,a,max(0.,depth),w.z,footprint,wind,vec2(windField,gustLine));
    vec3 wash=spindrift*vec3(.73,.8,.774)*(.396+.604*beam);
    result=mix(result,wash,clamp(foamCover,0.,.957));
  }
#endif
  gl_FragColor=vec4(result,variableSky?.75:1.);
}`

function circles(){
  const vertices=[0,tide,0],indices=[]
  // Resolve waves nearest the camera. At a low grazing angle only the
  // glitter and the normal spectrum need to remain finely sampled.
  const N=216
  let last=0
  for(let d=.109;d<25800;d=d<45?d*1.028+.083:d<340?d*1.032+.198:d*1.07+.214){
    const start=vertices.length/3
    for(let j=0;j<N;j++){
      const a=2*Math.PI*j/N
      vertices.push(d*Math.sin(a),tide,d*Math.cos(a))
      const next=(j+1)%N
      if(!last)indices.push(0,start+j,start+next)
      else indices.push(last+j,start+j,start+next,last+j,start+next,last+next)
    }
    last=start
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(indices)
  return geo
}

export function ocean(view,quality,longLight){
  const {scene,renderer,camera,overview}=view
  const map=scene.children.find(o=>o.renderOrder===100).material.uniforms
  const mirror=new T.PerspectiveCamera()
  mirror.layers.enable(reflectedLamps)
  const sheet=new T.WebGLRenderTarget(1024,640,{
    type:view.info.hdr?T.HalfFloatType:T.UnsignedByteType,
    depthTexture:new T.DepthTexture(1024,640,T.UnsignedIntType),
    depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter
  })
  const dry=new T.DataTexture(new Uint8Array(512*512),512,512,T.RedFormat)
  dry.minFilter=dry.magFilter=T.LinearFilter
  dry.needsUpdate=true
  const coast=new ShoreMap()
  const uniforms={...coast.uniforms,dryRoad:{value:dry},hasDry:{value:false},roadOrigin:{value:new T.Vector2()},...overview,...longLight,...view.spanLight,...surfaceMotion(view,coast),sky:map.sky,offset:map.offset,time:windTime,sun:{value:sunDir},centre:{value:V()},
    reflectedDepth:{value:sheet.depthTexture},lifted:{value:new T.Matrix4()},reflectedSkyGrade:{value:new T.Vector3(1,1,1)},
    reflection:{value:sheet.texture},reflectedProjection:{value:new T.Matrix4()},reflected:{value:false}}
  // A plain open-water shader avoids profile and spindrift work in
  // shipping channels and inland views. The mesh and reflections are
  // shared, with exactly one sea draw in either case.
  const options={vertexShader,fragmentShader,uniforms,side:T.DoubleSide}
  const plain=new T.ShaderMaterial(options)
  const shallows=new T.ShaderMaterial({...options,defines:{SHALLOWS:1}})
  const water=new T.Mesh(circles(),plain)
  const inland=inlandReflection(longLight,uniforms)
  water.name='Waitematā and the gulf'
  water.frustumCulled=false
  water.renderOrder=78
  scene.add(water)
  let cx=Infinity,cz=Infinity
  // Water follows a tidal plane outside. A dry motorway tunnel can lie
  // below that plane. Clip it only within the swept road clearance.
  view.dryCrossings=(motorways,x,z)=>{
    if(Math.abs(x-cx)<116&&Math.abs(z-cz)<116)return
    cx=x;cz=z
    const a=x-512,c=z-512
    const pixels=dry.image.data
    pixels.fill(0)
    let visible=false
    for(let i=Math.floor(a/60);i<=Math.floor((x+512)/60);i++){
      for(let j=Math.floor(c/60);j<=Math.floor((z+512)/60);j++){
        const parts=motorways.owned(60*i+30,60*j+30)
        if(!parts)continue
        for(const seg of parts){
          const p=seg.a
          if(p.y>1.65||p.y< -10.34||seg.route.flags&2)continue
          visible=true
          const r=(Math.max(p.left,p.right)+4.04)*.5
          const u=(p.x-a)*.5,v=(p.z-c)*.5
          for(let g=Math.max(0,Math.floor(v-r));g<Math.min(512,v+r);g++){
            const w=Math.sqrt(Math.max(0,r*r-(g+.5-v)*(g+.5-v)))
            if(u+w<0||u-w>511)continue
            pixels.fill(255,g*512+Math.max(0,Math.floor(u-w)),g*512+Math.min(512,Math.ceil(u+w)))
          }
        }
      }
    }
    if(dryStations(pixels,a,c))visible=true
    uniforms.roadOrigin.value.set(...toVilla(a,c))
    uniforms.hasDry.value=visible
    dry.needsUpdate=visible
  }
  const previous=V(90000,0,0),dir=V(),lastDirection=V(),plane=new T.Plane()
  const clip=new T.Vector4(),q=new T.Vector4()
  let stamp=0,aspect=0,fov=0,previousLevel=tide,revision=-1,mode=-1
  view.reflectSea=(sample,breeze,film)=>{
    const p=camera.position
    uniforms.centre.value.copy(p)
    camera.getWorldDirection(dir)
    const nearShore=view.region?.seaNearby
    if(nearShore)coast.move(view.region.world,view.region.lastX,view.region.lastZ)
    water.material=nearShore&&coast.active&&coast.patch.z?shallows:plain
    const angle=dir.y<Math.sin(camera.fov*Math.PI/360)+.1
    const lake=inland.select(camera,dir,quality>0&&!nearShore&&angle)
    const level=lake??tide
    const draw=quality>0&&(nearShore||lake!==null)&&p.y>level+.18&&angle
    uniforms.reflected.value=!!draw&&lake===null
    if(!draw)return
    const age=performance.now()-stamp
    const turn=1-lastDirection.dot(dir)
    // Refresh while walking and when settling. Small ripples animate
    // independently and need no new mirrored render on an idle camera.
    const w=view.weather
    const stale=revision!==w.clockRevision.value||mode!==w.weatherMode.value||
      w.weatherMode.value>.5&&!film&&age>(w.timeRate.value>=24?165:447)
    if(!stale&&level===previousLevel&&camera.aspect===aspect&&camera.fov===fov&&turn<.00012&&p.distanceToSquared(previous)<.109&&
       !(sample===1&&!breeze&&!film&&age>37))return
    previousLevel=level
    revision=w.clockRevision.value
    mode=w.weatherMode.value
    const width=quality===2?1536:944
    const height=Math.min(1544,Math.round(width/camera.aspect))
    sheet.setSize(width,height)
    stamp=performance.now()
    lastDirection.copy(dir);previous.copy(p)
    aspect=camera.aspect;fov=camera.fov
    mirror.fov=Math.min(143,camera.fov*1.284)
    mirror.aspect=aspect;mirror.near=Math.max(.135,camera.near);mirror.far=camera.far
    mirror.position.copy(p)
    mirror.position.y=2*level-p.y
    mirror.up.set(0,1,0)
    const look=mirror.position.clone().add(V(dir.x,-dir.y,dir.z))
    mirror.lookAt(look)
    mirror.updateMatrixWorld(true)
    mirror.updateProjectionMatrix()
    const mat=mirror.projectionMatrix
    // A slanted near plane at mean sea level keeps submerged roads and
    // pier footings from appearing over the real reflections.
    plane.normal.set(0,1,0);plane.constant=-level+(lake===null?.14:.016)
    plane.applyMatrix4(mirror.matrixWorldInverse)
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    const P=mat.elements
    q.set((Math.sign(clip.x)+P[8])/P[0],(Math.sign(clip.y)+P[9])/P[5],-1,(1+P[10])/P[14])
    clip.multiplyScalar(2/clip.dot(q))
    P[2]=clip.x;P[6]=clip.y;P[10]=clip.z+1;P[14]=clip.w
    uniforms.reflectedProjection.value.multiplyMatrices(mat,mirror.matrixWorldInverse)
    uniforms.lifted.value.copy(uniforms.reflectedProjection.value).invert()
    const target=renderer.getRenderTarget()
    const previousShadow=renderer.shadowMap.needsUpdate
    // The sky arrives graded and the city is graded after reflection.
    // Undo that difference at night before generating the sea mip chain.
    // Otherwise a subpixel beacon against the sky gains up to 48 times
    // the energy it has against the pier, flickering as the eye moves.
    const gain=map.mirrorGain?.value
    const grade=uniforms.reflectedSkyGrade.value.setScalar(1)
    water.visible=inland.material.visible=false
    try{
      if(gain&&lake===null&&w.nightLevel.value>0){
        grade.lerp(w.sceneGrade.value,w.nightLevel.value)
        gain.setScalar(1).divide(grade)
      }
      renderer.shadowMap.needsUpdate=false
      renderer.setRenderTarget(sheet)
      renderer.render(scene,mirror)
    }finally{
      gain?.setScalar(1)
      water.visible=inland.material.visible=true
      renderer.setRenderTarget(target)
      renderer.shadowMap.needsUpdate=previousShadow
    }
  }
  return water
}
