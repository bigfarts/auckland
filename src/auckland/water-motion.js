import * as T from '../../vendor/three/three.module.js'
import {WaveWorker} from './workers.js'
import {frames,span,period,n} from './wave-spectrum.js'
import {startE,startS,cosA,sinA,pier} from './crossing.js'
import {toVilla,home} from './archive.js'

export const waveSurface=`
uniform highp sampler2DArray spectrum;
uniform bool isChoppy;
uniform float time;
uniform float weatherMode;
uniform vec2 windVector;
uniform vec2 windOffset;
// The wave atlas was integrated with a mean direction of (.93,.3675).
// Project three systems 60 degrees apart so gusts can change direction
// without swivelling the whole surface about a fixed world origin.
const mat2 oblique=mat2(.5,-.8660254,.8660254,.5);
const mat2 crosswind=mat2(.5,.8660254,-.8660254,.5);
vec3 slopeWeights(){
  vec2 axis=windVector/max(.001,length(windVector));
  vec2 k=vec2(.93,.3675);
  vec3 f=vec3(dot(k,axis),dot(k,oblique*axis),dot(k,crosswind*axis));
  // Air can be still while gravity waves from the gulf continue
  // crossing the harbour. Ease the residual energy into the local
  // wind sea instead of losing every wave at zero wind speed.
  float driven=smoothstep(.12,3.2,length(windVector));
  return mix(vec3(.683,.321,.382),f*f*f*f,driven);
}
vec2 wavetrain(vec2 p){
  vec2 q=p*.0084;
  vec2 meander=vec2(sin(q.y+.77*sin(q.x*1.7)),cos(q.x-.57*cos(q.y)));
  return p+meander*4.81;
}
const mat2 breeze=mat2(.887994,.459855,-.459855,.887994);
const mat2 gust=mat2(.75327,-.65769,.65769,.75327);
vec4 swell(vec2 position,float t,float lod){
  if(!isChoppy)return vec4(0.);
  float frame=mod(t*${frames}.0,${frames}.0);
  float a=floor(frame),b=mod(a+1.,${frames}.0);
  vec2 at=position/${span}.;
  return (mix(textureLod(spectrum,vec3(at,a),lod),textureLod(spectrum,vec3(at,b),lod),fract(frame))
         *255.-128.)*vec4(.384/127.,.384/127.,.236/127.,1./127.);
}
float displacement(vec2 p,float r){
  float t=time/${period};
  if(weatherMode>.5){
    vec2 a=wavetrain(p);
    vec3 weights=slopeWeights();
    vec3 h=vec3(swell(a,t,.0).z,
                swell(oblique*a*1.27+19.,t*1.127+.17,.0).z,
                swell(crosswind*a*.897+6.,t*.947+.72,.0).z);
    return dot(weights,h)*mix(.44,1.18,smoothstep(.1,9.,length(windVector)))*(1.-smoothstep(18.,87.,r));
  }
  float h=swell(p,t,.0).z+
    .38*swell(breeze*p*1.733+11.87,t*1.34+.151,.0).z;
  return h*(1.-smoothstep(18.,87.,r));
}`

export const seaNormals=`
uniform vec4 alignment;
vec3 ripples(vec2 p,float lod,float fetch){
  float t=time/${period};
  if(weatherMode>.5){
    vec3 weights=slopeWeights();
    vec4 a=swell(p,t,lod);
    vec4 b=swell(oblique*p*1.27+19.,t*1.127+.17,lod+.345);
    vec4 c=swell(crosswind*p*.897+6.,t*.947+.72,lod-.157);
    vec2 slope=(weights.x+.143)*a.xy+(weights.y+.148)*(b.xy*oblique)+(weights.z+.157)*(c.xy*crosswind);
    float ridge=dot(vec3(a.a,b.a,c.a),weights);
    if(lod<2.4){
      vec4 d=swell(gust*p*8.413,t*2.928+.312,lod+2.071);
      // Sub-pixel waves contribute to roughness. Fade this band
      // before dropping its two interpolated atlas samples.
      float resolved=1.-smoothstep(1.61,2.4,lod);
      slope+=1.119*resolved*(d.xy*gust);
      ridge+=.327*resolved*d.a;
    }
    if(lod<.84){
      vec4 e=swell(p*19.738,t*4.384+.734,lod+3.287);
      vec4 f=swell(breeze*p*36.642,t*6.192+.63,lod+4.326);
      slope+=1.079*e.xy+.81*(f.xy*breeze);
      ridge+=(.183*e.a+.091*f.a)*(1.-smoothstep(.16,.84,lod));
    }
    return vec3(slope*fetch,ridge);
  }
  vec4 a=swell(p,t,lod);
  vec4 b=swell(breeze*p*1.733+11.87,t*1.34+.151,lod+.78);
  vec2 slope=a.xy+.66*(b.xy*breeze);
  float ridge=a.a+.39*b.a;
  // Short wind ripples at two different angles to the longer crests.
  if(lod<3.1){
    vec4 c=swell(gust*p*5.127,t*2.26+.312,lod+2.359);
    slope+=.474*(c.xy*gust);
    ridge+=.27*c.a;
  }
  if(lod<1.7){
    vec4 d=swell((gust*breeze)*p*9.141,t*3.023+.431,lod+2.992);
    slope+=.389*(d.xy*(gust*breeze));
    ridge+=.177*d.a;
  }
  if(lod<.6){
    vec4 e=swell(p*19.738,t*4.38+.734,lod+4.31);
    vec4 f=swell(breeze*p*48.142,t*6.712+.63,lod+5.59);
    slope+=.329*e.xy+.319*(f.xy*breeze);
  }
  return vec3(slope*fetch,ridge);
}
float weather(vec2 p);
float pierDistance(float s){
  vec4 south=abs(vec4(s)-vec4(${pier.slice(0,4).join(",")}));
  vec4 north=abs(vec4(s)-vec4(${pier.slice(4).join(",")}));
  vec4 d=min(south,north);
  return min(min(d.x,d.y),min(d.z,d.w));
}
// Turbulent, narrow eddies down-current of the concrete. The length and
// spread of each wake depend on distance from its own cutwater.
vec3 eddies(vec2 p,vec2 flow,float ridge){
  vec2 v=p-alignment.xy;
  float r=dot(v,alignment.zw);
  float s=dot(v,vec2(alignment.w,-alignment.z));
  // Flood tide runs up-harbour, to the western side of the span.
  r=-r;
  if(s<35.||s>1150.||r< -44.||r>212.)return vec3(0.,1.,0.);
  float breadth=(s<117.||s>1021.)?13.79:11.77;
  float thickness=breadth>12.?4.28:3.66;
  float d=pierDistance(s);
  vec2 q=vec2(abs(r)-breadth,d-thickness);
  float distanceM=length(max(q,0.))+min(max(q.x,q.y),0.);
  float swirl=smoothstep(-.73,1.13,ridge*.52+flow.y*2.56);
  float tail=max(.0,r-breadth);
  // A chain of staggered vortices, alternately shed from each side,
  // makes a soft filament of sediment. Advect the small eddies along it.
  float phase=tail*.153-time*.224+s*.0128;
  float speed=tail-time*1.08;
  float crossFlow=weather(vec2(speed*.116,s*.308))-.5;
  float small=weather(vec2(speed*.387,s*.941))-.5;
  float run=tail*.059;
  float centre=run*(.57*sin(phase)+1.047*crossFlow)+.472*sin(speed*.241);
  float meander=weather(vec2(speed*.076,s*.224+sin(phase)*.31))-.5;
  float crossLine=pierDistance(s+centre+small*1.66+meander*1.883);
  float widening=thickness+run;
  // Turbulence diffuses into a single broken tail. Phase and strength
  // vary across the two wake shoulders as the rollers separate.
  float wobble=weather(vec2(speed*.042+.73,s*.167+phase*.668));
  float fade=exp(-tail*.024);
  float flowline=(crossLine-widening+wobble*run)/(1.12+run*1.383);
  float threads=exp(-flowline*flowline);
  float wake=(1.-smoothstep(-.51,1.91,flowline))*
             smoothstep(-1.,2.,r-breadth)*(1.-smoothstep(9.,147.,tail));
  float edge=abs(flowline+.183+flow.x*1.884+crossFlow*.386);
  float streak=smoothstep(.0,2.1,tail)*(1.-smoothstep(1.,107.,tail))*
    (1.-smoothstep(.0,.79,edge))*clamp(.584+.61*small+.398*ridge,.0,1.);
  // Breaking wavelets and the short, brighter upstream bow wave hug the
  // footing. The downstream current widens much more slowly than foam.
  float foamNoise=weather(vec2(speed*.624+swirl*.517,s*1.68));
  float crest=sin(distanceM*3.827-time*2.266+2.013*crossFlow);
  float headWave=(1.-smoothstep(.12,5.196,distanceM))*(.5+.5*crest);
  float lip=.37+.77*swirl+1.114*foamNoise+.91*crossFlow;
  float contact=1.-smoothstep(.052,max(.126,lip),distanceM);
  float foam=(contact*(.277+.31*swirl)+.16*headWave)*(.41+.957*foamNoise);
  foam+=streak*(.042+.141*foamNoise)*fade*wobble;
  float mist=weather(vec2(speed*.052+sin(phase)*.29,s*.171+phase*.34));
  float sand=wake*(.127+.374*threads)*(.139+.731*swirl+.581*mist+.47*small);
  sand*=.137+1.091*fade+.517*mist;
  // Attenuate light beside the piers, including the broad shadow caused
  // by a wall blocking the underwater sky through Snell's window.
  float contactShadow=1.-.876*exp(-.329*max(.0,distanceM));
  return vec3(foam,contactShadow,sand);
}`
export function surfaceMotion(view,coast){
  const angle=home.angle+Math.atan2(sinA,cosA)
  const [x,z]=toVilla(startE,startS)
  const alignment={value:new T.Vector4(x,z,Math.cos(angle),Math.sin(angle))}
  const isChoppy={value:false},spectrum={value:null}
  const worker=new WaveWorker()
  if(coast)coast.worker=worker
  worker.onmessage=({data})=>{
    if(data.bed){
      if(coast?.complete(data))view.invalidate()
      return
    }
    const tex=new T.DataArrayTexture(data,n,n,data.length/(n*n*4))
    tex.generateMipmaps=true
    tex.minFilter=T.LinearMipmapLinearFilter
    tex.magFilter=T.LinearFilter
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.needsUpdate=true
    spectrum.value=tex
    isChoppy.value=true
    view.invalidate()
  }
  worker.postMessage(true)
  return {alignment,isChoppy,spectrum}
}
