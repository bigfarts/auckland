import * as T from '../../vendor/three/three.module.js'
import {reflectedStreet} from '../materials.js'
import {probeOrigin,localReflection} from '../reflections.js'
import {regionalSun} from './daylight.js'
import {lampExposure,skyLobe} from './architecture-light.js'
import {Finish as f,Animation as motion} from './train-body.js'
import {regionalSets} from './train-terminus.js'

const sweep=`
uniform float railRain;
uniform float railTime;
float sweepAngle(float id){
  float phase=fract(railTime*.507+id*.177);
  return .771*(2.*smoothstep(.042,.958,1.-abs(2.*phase-1.))-1.);
}
float dieselArc(float id){
  return .59*(1.+sweepAngle(id)/.771);
}
`
const attributes=sweep+`
attribute vec4 surface;
attribute vec4 duty;
attribute vec4 details;
#ifndef TRAIN_GLAZING
  attribute vec4 railLight;
  varying vec4 vRailLight;
#endif
varying vec4 vCoating;
varying vec4 vDuty;
varying vec4 vDetails;
varying vec3 vLocal;
varying vec2 vDecal;

mat2 dieselSwing(float side,float id){
  float a=side*dieselArc(id),c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
vec3 turnHead(vec3 p,vec2 angles){
  vec2 c=cos(angles),s=sin(angles);
  p.yz=mat2(c.y,s.y,-s.y,c.y)*p.yz;
  p.xz=mat2(c.x,-s.x,s.x,c.x)*p.xz;
  return p;
}
// Rigid two-link collector. Solve for the elbow by intersecting the
// circles around the fixed roof pivot and the moving carbon strip.
vec2 railElbow(float height){
  vec2 d=vec2(.918+height,-.092);
  float length2=dot(d,d);
  float lower=.536*.536+1.22*1.22;
  float upper=.382*.382+1.312*1.312;
  float projected=.5+.5*(lower-upper)/length2;
  float along=sqrt(max(0.,lower/length2-projected*projected));
  return projected*d+along*vec2(-d.y,d.x);
}
mat2 railSwing(float mechanism,float height){
  vec2 before=vec2(.536,1.22);
  vec2 after=railElbow(height);
  if(mechanism==${motion.upper}.){
    before=vec2(.382,-1.312);
    after=vec2(.918+height,-.092)-after;
  }
  float c=dot(before,after),s=before.x*after.y-before.y*after.x;
  return mat2(c,s,-s,c)/dot(before,before);
}
`
// A plug door moves out of the weather seal before the leaves separate.
// On the high-floor cars the lower tread deploys first and retracts last.
const articulate=`
  vDuty=duty;
  vDetails=details;
  vLocal=position;
  vDecal=uv;
  vCoating=surface;
  #ifndef TRAIN_GLAZING
    vRailLight=railLight;
  #endif
  float mechanism=surface.w;
  if(mechanism>0.&&mechanism<4.&&position.x*duty.x>0.){
    float progress=abs(duty.x);
    if(mechanism==${motion.step}.){
      float reach=position.z<0.?details.z:details.w;
      float lip=clamp((abs(position.x)-1.062)/.258,0.,1.);
      transformed.x+=sign(position.x)*lip*reach*smoothstep(0.,.34,progress);
    }else{
      transformed.x+=sign(position.x)*.092*smoothstep(.06,.34,progress);
      transformed.z+=(mechanism==${motion.plus}.?.789:-.789)*smoothstep(.21,1.,progress);
    }
  }
  if(mechanism==${motion.seated}.&&position.y<0.){
    float height=length(instanceMatrix[1].xyz);
    transformed.y*=mix(1.,1./max(.7,height),smoothstep(.046,.356,-position.y));
  }
  if(mechanism==${motion.portrait}.){
    vec3 pivot=vec3(0.,.594,.014);
    vec3 q=transformed-pivot;
    float seed=fract(duty.w*.318309886);
    float crown=smoothstep(.084,.235,q.y);
    q.y*=.953+.089*seed;
    q.x*=.924+.165*fract(seed*5.37);
    q.z*=.94+.097*fract(seed*6.84);
    if(surface.x==${f.hairstyle}.){
      q.y+=.025*crown*crown*details.x;
      q.x+=.027*(details.x-.5)*crown;
      q.z-=.004*smoothstep(.08,.17,q.y);
    }else if(surface.x==${f.skin}.){
      float covered=smoothstep(.137,.193,q.y);
      q.xz*=1.-.147*covered;
      q.y-=.011*covered;
    }
    transformed=pivot+turnHead(q,details.zw);
  }
  float driving=duty.w<-.5?duty.y*sign(position.z):duty.y;
  if(mechanism==${motion.driver}.&&driving<.5)transformed=vec3(0.);
  if(mechanism>=${motion.wiper}.&&mechanism<=${motion.blade}.&&railRain>.025&&duty.y>.5){
    // A pantograph-style wiper keeps the blade vertical on its arc.
    // Project the arm and rubber onto the doubly curved windscreen.
    float t=mechanism==${motion.blade}.?1.:
      clamp(dot(position.xy-vec2(.051,1.718),vec2(-.698,.72))/1.006,0.,1.);
    float a=sweepAngle(duty.w);
    vec2 offset=vec2(.698+1.002*sin(a),.912*(cos(a)-cos(.771)));
    transformed.xy+=t*offset;
    float dy=transformed.y-position.y,dx=transformed.x-position.x;
    transformed.z-=.126*dx*(position.x+transformed.x)+dy*(.069+.034*(position.y+transformed.y-2.406));
  }
  if(mechanism==${motion.dieselWiper}.&&railRain>.025&&driving>.5){
    // Mirror the opposing radial blades and follow the two inclined
    // planes of the KiwiRail windscreen. Rear blades stay parked.
    float side=sign(position.x);
    vec2 pin=vec2(side*.216,2.413);
    transformed.xy=pin+dieselSwing(side,duty.w)*(position.xy-pin);
    vec2 delta=transformed.xy-position.xy;
    transformed.z-=sign(position.z)*(.043*side*delta.x+.054*delta.y);
  }
  if(mechanism==${motion.pantograph}.||mechanism==${motion.upper}.){
    bool lower=mechanism==${motion.pantograph}.;
    vec2 pivot=lower?vec2(4.181,-8.914):vec2(5.099,-9.006);
    transformed.yz=pivot+railSwing(mechanism,details.z)*(position.yz-pivot);
    if(!lower)transformed.y+=details.z;
  }else if(mechanism==${motion.shoe}.)transformed.y+=details.z;
  else if(mechanism==${motion.damper}.){
    float u=clamp((position.x+.28)/.56,0.,1.);
    transformed.yz+=u*(railElbow(details.z)-vec2(.536,1.22));
  }
  if(mechanism==${motion.wheel}.){
    vec2 axis=vec2(details.x,sign(position.z)*details.z*step(.8,abs(position.z)));
    float c=cos(details.w),s=sin(details.w);
    transformed.yz=axis+mat2(c,s,-s,c)*(position.yz-axis);
  }
`

const declarations=lampExposure+skyLobe+sweep+`
uniform sampler2D trainSheet;
uniform sampler2D trainNetwork;
uniform samplerCube reflectedStreet;
${localReflection}
uniform float wetness;
uniform float cabinView;
#ifndef TRAIN_GLAZING
  varying vec4 vRailLight;
#endif
varying vec4 vCoating;
varying vec4 vDuty;
varying vec4 vDetails;
varying vec3 vLocal;
varying vec2 vDecal;

vec3 trainSpecular(vec3 n,float rough){
  vec3 eye=normalize(vViewPosition);
  vec3 ray=transformNormalByInverseViewMatrix(reflect(-eye,n),viewMatrix);
  vec3 environment=textureLod(reflectedStreet,streetRay(ray,vViewPosition,rough*3.),rough*3.).rgb;
  if(weatherMode>.5&&ray.y>.012&&cabinView<.5){
    vec3 cloud=exteriorSky(ray,rough*4.);
    environment=mix(environment,cloud,smoothstep(.012,.39,ray.y));
  }
  return min(vec3(4.92),environment);
}
float trainGrain(vec2 tile){
  vec3 fractal=fract(vec3(tile.xyx)*vec3(.1031,.103,.0973));
  fractal+=dot(fractal,fractal.yzx+33.33);
  return fract((fractal.x+fractal.y)*fractal.z);
}
float trainMottle(vec2 p){
  vec2 q=floor(p);
  vec2 t=fract(p);
  t*=t*(3.-2.*t);
  float a=mix(trainGrain(q),trainGrain(q+vec2(1.,0.)),t.x);
  float b=mix(trainGrain(q+vec2(0.,1.)),trainGrain(q+vec2(1.)),t.x);
  return mix(a,b,t.y);
}
float loomed(vec2 p){
  float span=max(fwidth(p.x),fwidth(p.y));
  float warp=abs(fract(p.x)-.5);
  float v=abs(fract(p.y+warp)-.5);
  return (.14+.86*smoothstep(.038,.225,v))*(1.-smoothstep(.16,.69,span))+.61*smoothstep(.16,.69,span);
}
vec3 amberDots(float index,vec2 uv){
  vec2 grid=vec2(512.,44.);
  vec2 at=vec2(mod(index,4.),floor(index*.25));
  vec2 loc=uv*grid;
  float footprint=max(fwidth(loc.x),fwidth(loc.y));
  vec2 dotUV=loc-3.*floor(loc/3.)-1.5;
  float raster=1.-smoothstep(.978,1.51,length(dotUV));
  float letters=texture2D(trainSheet,(at*grid+loc)/2048.).a;
  letters*=mix(.12+1.47*raster,1.,smoothstep(.038,1.69,footprint));
  return vec3(1.87,.527,.043)*letters;
}
`
const colour=`
  float code=floor(vCoating.x+.5);
  float finish=vCoating.y/255.;
  float metallic=vCoating.z/255.;
  float exposureInside=clamp(vDetails.y,0.,1.);
  float darkness=max(exposureInside,nightLevel);
  vec3 interiorLamps=vec3(.96,.989,1.)/max(sceneGrade,vec3(.009));
  vec3 colour=pow(vColor.rgb,vec3(2.2));
  vec3 emission=vec3(0.);
  bool steel=code==${f.steel}.;
  bool routeMap=code==${f.decal}.&&vDecal.x>1.5;
  bool seat=code==${f.cloth}.||code==${f.moquette}.;
  bool person=vCoating.w==${motion.seated}.||vCoating.w==${motion.portrait}.;
  bool saloon=seat||person||code==${f.ceiling}.||code==${f.hairstyle}.||code==${f.lining}.||code==${f.rail}.||code==${f.floor}.||
    code==${f.tread}.||code==${f.diamond}.||code==${f.fabric}.||code==${f.skin}.||code==${f.hiVis}.;
  vec2 uvRail=vec2(vDecal.x,1.-vDecal.y);
  if(code==${f.passenger}.&&!gl_FrontFacing)uvRail.x=1.-uvRail.x;
  if(code==${f.decal}.){
    vec2 sticker=abs(vDecal);
    if(vDecal.y<0.&&abs(vDuty.w)==${regionalSets[1].engine}.)sticker.x+=202./2048.;
    vec4 printed=routeMap?texture2D(trainNetwork,vDecal-vec2(2.,0.),-.53):texture2D(trainSheet,sticker);
    if(printed.a<.355)discard;
    colour=printed.rgb;
  }else if(code==${f.number}.){
    float id=floor(vDuty.w+.5);
    vec2 label=vec2(102.*mod(id,20.),846.+28.*floor(id/20.));
    vec4 printNumber=texture2D(trainSheet,(label+uvRail*vec2(102.,28.))/2048.);
    if(printNumber.a<.32)discard;
    colour=vec3(.891,.907,.888);
  }else if(code==${f.headboard}.||code==${f.sideboard}.||code==${f.passenger}.){
    colour=vec3(.006,.011,.013);
    float row=code==${f.passenger}.?vDetails.x:vDuty.z;
    if(code!=${f.headboard}.||vDuty.y!=0.){
      emission=amberDots(floor(row+.5),uvRail)*mix(1.123,.641,darkness);
    }
  }else if(code==${f.head}.||code==${f.marker}.||code==${f.tail}.){
    bool red=code==${f.tail}.;
    bool diesel=vDuty.w<-.5;
    float endMarker=diesel?sign(vLocal.z)*vDuty.y:vDuty.y;
    bool activeLamp=red?endMarker<(diesel?-1.5:-.5):endMarker>.5;
    if(activeLamp){
      vec3 white=vec3(1.,.874,.708);
      emission=red?vec3(4.215,.019,.005):white*(code==${f.head}.?9.367:5.16);
    }else colour*=red?.691:.321;
  }else if(code==${f.button}.){
    if(vLocal.x*vDuty.x>.154)emission=colour*2.387;
    else colour*=.133;
  }else if(code==${f.light}.||code==${f.lamp}.){
    emission=colour*(code==${f.light}.?1.5:1.84)*mix(1.,.64,darkness);
  }else if(code==${f.huia}.){
    // The two end wraps are different birds. A dark head and long,
    // pale bill sweep over the pillars outside each pair of doors.
    float u=vLocal.z*sign(vLocal.x),h=vLocal.y;
    float face=sign(u);
    vec2 p=vec2(8.56-abs(u),h-1.975);
    vec2 head=p*vec2(1.,face);
    float neck=length((head-vec2(-.322,-.019))/vec2(.416,.404));
    float wings=length((head-vec2(-.674,-.813))/vec2(1.151,.812));
    float bridge=length((head-vec2(-.426,-.392))/vec2(.48,.643));
    float bird=1.-smoothstep(.967,1.014,min(min(neck,wings),bridge));
    vec3 feather=vec3(.013,.017,.032)+.008*cos(floor((p.y+sin(p.x*.863))*.62));
    colour=mix(colour,feather,bird);
    float beak=.071+.019*p.x-.167*p.x*p.x;
    float bill=(1.-smoothstep(.038,.075,abs(p.y-beak)+.019*p.x))*
      smoothstep(-.082,.063,p.x)*(1.-smoothstep(1.423,1.588,p.x));
    colour=mix(colour,feather,bill);
    colour=mix(colour,vec3(.791,.771,.687),bill*smoothstep(beak-.008,beak+.026,p.y));
    float wattles=length((p-vec2(.015,-.117))/vec2(.083,.119));
    colour=mix(colour,vec3(1.,.411,.024),1.-smoothstep(.9,1.04,wattles));
    float eye=length(p-vec2(-.098,.125));
    colour=mix(colour,vec3(.236,.214,.207),1.-smoothstep(.021,.039,eye));
    colour=mix(colour,vec3(.052,.189,.501),smoothstep(2.874,3.31,h)*.856);
    colour*=.648+.352*smoothstep(.69,1.389,h);
  }else if(code==${f.clothTop}.){
    float fold=sin(71.*vLocal.y+4.*sin(vLocal.x*18.+16.*vLocal.y));
    float weave=trainGrain(floor(vLocal.xy*vec2(588.,624.)));
    colour*=vDuty.xyz*(1.207+.116*fold+.102*weave);
    colour+=vec3(.004,.005,.006);
  }else if(code==${f.hairstyle}.&&person){
    float angle=atan(vLocal.x,vLocal.z-.007)+sin(22.*vLocal.y)*.076;
    float strands=trainGrain(vec2(floor(angle*97.),vDuty.w));
    colour*=mix(vec3(.297,.268,.242),vec3(6.14,4.7,3.42),pow(vDetails.x,2.47));
    colour*=1.+.32*(strands-.5)*(1.-smoothstep(.001,.022,fwidth(angle)));
  }else if(code==${f.phone}.){
    emission=vec3(.083,.132,.189);
  }else if(code==${f.skin}.){
    colour*=mix(vec3(.353,.298,.261),vec3(1.456,1.453,1.416),trainGrain(vec2(vDuty.w,53.41)));
    if(person&&vLocal.y>.546){
      float chin=smoothstep(.594,.687,vLocal.y);
      float fringe=smoothstep(.725,.813,vLocal.y);
      float cheeks=exp(-82.*length(vec2(abs(vLocal.x)-.051,vLocal.y-.688)));
      float socket=exp(-88.*length(vec2(abs(vLocal.x)-.031,vLocal.y-.705)));
      colour*=.63+.37*chin-.154*fringe-.37*socket;
      colour+=vec3(.062,.016,.014)*cheeks;
      float screen=smoothstep(.318,.532,vDetails.w)*smoothstep(.031,.089,vLocal.z);
      emission+=colour*vec3(.012,.016,.028)*screen;
    }
  }else if(code==${f.moquette}.){
    vec2 weave=vec2(vLocal.x+vLocal.z,vLocal.y+vLocal.z*.374);
    float focus=1.-smoothstep(.002,.008,length(fwidth(weave)));
    float fleck=trainGrain(floor(weave*vec2(223.,146.)));
    float yarn=trainGrain(floor(weave*vec2(103.,73.)));
    colour*=1.+focus*((fleck-.5)*.51+(yarn-.5)*.33);
  }else if(seat){
    vec2 cloth=vec2((vLocal.x+vLocal.z)*25.,vLocal.y*29.+(vLocal.z-vLocal.x)*14.);
    float diamond=loomed(cloth)*loomed(vec2(cloth.x,-cloth.y+.075));
    colour*=mix(vec3(.265,.329,.38),vec3(1.739,1.816,1.94),diamond);
  }else if(code==${f.vent}.){
    float louvres=sin(vLocal.y*282.+vLocal.z*188.);
    colour*=1.03+.65*louvres*(1.-smoothstep(.04,.62,fwidth(vLocal.z)*25.));
  }else if(code==${f.diamond}.){
    vec2 plate=vec2(vLocal.x,vLocal.y+vLocal.z)*45.;
    vec2 d=fract(plate)-.5;
    float k=mod(dot(floor(plate),vec2(1.)),2.)*2.-1.;
    float len=length(vec2(d.x+d.y*k,(d.x-d.y*k)*3.61));
    float facet=smoothstep(.62,.77,len)-.54;
    float visibility=1.-smoothstep(.168,.844,length(fwidth(plate)));
    colour*=1.+visibility*(.5*facet+.4*d.y);
    finish+=visibility*.113*facet;
  }else if(code==${f.floor}.||code==${f.tread}.){
    float ridge=code==${f.floor}.?1544.:533.;
    float fibre=trainGrain(floor(vLocal.xz*vec2(327.,571.)));
    colour*=1.+(fibre-.5)*.24*(1.-smoothstep(.005,.018,fwidth(vLocal.z)));
    float weave=cos(ridge*vLocal.x)*.162;
    colour*=1.+weave*(1.-smoothstep(.3,1.75,fwidth(vLocal.x)*ridge));
  }else if(code==${f.chassis}.||steel){
    float blemish=trainGrain(floor(vec2(vLocal.z*9.,vLocal.y*197.)));
    float dust=trainGrain(floor(vec2(vLocal.z+vDuty.w,vLocal.y)*48.));
    float patina=mix(.043,.216,float(code==${f.chassis}.));
    colour*=1.-patina*(.88-blemish+.71*dust)*(1.-smoothstep(.04,.306,fwidth(vLocal.y)));
    colour*=mix(vec3(.716,.647,.589),vec3(1.),smoothstep(.189,1.64,vLocal.y));
    finish+=.061*(dust-.5);
    if(steel)finish*=1.-.247*wetness;
  }
  // Diesel exhaust, wash marks and fine ballast dust on the working
  // locomotive. Derive all wear in its own frame, including the pilot.
  if(vDuty.w<-.5&&(steel||code==${f.paint}.||code==${f.decal}.||
                    code==${f.vent}.||code==${f.chassis}.)){
    vec2 bodyUV=vec2(vLocal.x+vLocal.z,vLocal.y);
    float rubbed=trainMottle(bodyUV*vec2(4.3,7.4));
    float drips=trainMottle(bodyUV*vec2(44.,2.67)+3.);
    float sharp=1.-smoothstep(.006,.038,length(fwidth(bodyUV)));
    float fleck=trainGrain(floor(bodyUV*187.));
    float splash=1.-smoothstep(.136,1.13,vLocal.y-.241*(rubbed-.5));
    float soot=smoothstep(3.37,3.75,vLocal.y)*
               (1.-smoothstep(.23,3.71,abs(vLocal.z+1.34+.27*rubbed)));
    float stain=.014+.073*rubbed+.08*drips*sharp+.096*(fleck-.5)*sharp;
    stain+=splash*(.211+.34*drips)+soot*(.242+.351*rubbed);
    colour=mix(colour,vec3(.046,.029,.018),clamp(stain,0.,.848));
    finish=min(.942,finish+.288*stain);
  }
  diffuseColor.rgb=colour;
`

const lighting=`
  vec3 trainEye=normalize(vViewPosition);
  float ci=clamp(abs(dot(normal,trainEye)),0.,1.);
  float fresnel=pow(1.-ci,4.);
  float lightFloor=smoothstep(.054,1.046,vLocal.y);
  float access=1.,flux=0.,traced=0.;
  #ifndef TRAIN_GLAZING
    if(vRailLight.w>.001){
      access=gl_FrontFacing?vRailLight.r:vRailLight.g;
      flux=gl_FrontFacing?vRailLight.b:max(0.,(vRailLight.a*255.-1.)/254.);
      traced=1.;
    }
  #endif
  if(saloon){
    float height=person?vLocal.y+1.545:vLocal.y;
    float sideShading=1.-.22*smoothstep(.95,1.32,abs(vLocal.x));
    float aisleLight=smoothstep(.896,3.07,height);
    float occlusion=sideShading*(.61+.39*aisleLight);
    float upDot=dot(normal,mat3(viewMatrix)[1]);
    float underSeat=smoothstep(.313,.883,abs(vLocal.x));
    if(code==${f.floor}.)occlusion*=1.-.63*underSeat;
    if(seat)occlusion*=.854+.201*upDot;
    if(person)occlusion*=.88+.19*smoothstep(.289,.736,vLocal.y);
    // Integrate the two long luminaires above the aisle. Most of the
    // indirect light at the floor is hidden by seats and vestibule walls.
    float lampHeight=max(.114,3.167-height);
    float nearest=abs(vLocal.x)-.943;
    float distance2=lampHeight*lampHeight+nearest*nearest;
    float incidence=clamp(.62+.34*upDot,.18,.97);
    float spill=lampHeight/(distance2+.216);
    float lit=.198+.297*incidence*spill;
    float bounce=.063+.176*access;
    if(person||code==${f.fabric}.||code==${f.skin}.||code==${f.hiVis}.)
      lit*=.46+.54*access;
    else lit=mix(lit,bounce+.363*flux*flux,traced);
    vec3 lamps=colour*interiorLamps*lit;
    float skyAccess=.267+.733*access;
    outgoingLight=occlusion*(outgoingLight*(.468-.424*exposureInside)*skyAccess+lamps);
    if(code==${f.ceiling}.){
      vec3 reflection=trainSpecular(normal,.217);
      float silver=(.197+.392*fresnel)*cabinView;
      outgoingLight=mix(outgoingLight,reflection,silver);
      outgoingLight+=interiorLamps*colour*(.024+.046*fresnel);
    }
    if(code==${f.rail}.){
      vec3 poleReflection=trainSpecular(normal,.269);
      outgoingLight=mix(outgoingLight,poleReflection,(.067+.26*fresnel)*cabinView);
      outgoingLight*=vec3(1.013,.898,.815);
    }
    if(person){
      vec3 wN=transpose(mat3(viewMatrix))*normal;
      float key=max(0.,dot(wN,vec3(.547,.759,.354)));
      float rim=pow(1.-ci,2.5);
      float reflected=clamp(dot(wN,vec3(-.612,.532,-.583)),0.,1.);
      outgoingLight*=.671+.721*key+.238*reflected;
      outgoingLight+=colour*interiorLamps*rim*.121;
      if(code==${f.skin}.)outgoingLight+=colour*vec3(.037,.024,.018)*interiorLamps;
      if(code==${f.hairstyle}.)outgoingLight+=vec3(.017,.013,.01)*key*rim;
    }
    if(vCoating.w==${motion.driver}.)outgoingLight*=mix(vDuty.w<-.5?.356:.69,.264,darkness);
  }else{
    outgoingLight*=mix(.454,1.,lightFloor)*(1.-.927*exposureInside);
    outgoingLight+=colour*exposureInside*.106*interiorLamps;
    if(steel||code==${f.paint}.){
      float strength=steel?.159:.038;
      outgoingLight+=trainSpecular(normal,finish)*(strength+.321*fresnel)*(1.-.914*exposureInside);
    }
    if(code==${f.cab}.||code==${f.driver}.)outgoingLight*=.48;
    outgoingLight*=.329+.671*access;
  }
  #ifdef TRAIN_GLAZING
    float nt=1.519;
    float ct=sqrt(1.-(1.-ci*ci)/(nt*nt));
    float rs=(ci-nt*ct)/(ci+nt*ct);
    float rp=(nt*ci-ct)/(nt*ci+ct);
    float reflectance=.5*(rs*rs+rp*rp);
    float F=2.*reflectance/(1.+reflectance);
    float transmittance=code==${f.divider}.?.934:code==${f.screen}.?.646:.607;
    vec3 reflectedTrain=trainSpecular(normal,.092);
    #ifdef FLIP_SIDED
      transmittance=code==${f.divider}.?.952:.878;
      reflectedTrain=mix(vec3(.041,.052,.065)*interiorLamps,
        min(vec3(1.036),reflectedTrain),cabinView*.416);
    #else
      reflectedTrain*=1.-.962*exposureInside;
    #endif
    diffuseColor.a=1.-pow(transmittance,1./ct)*(1.-F);
    outgoingLight=vec3(.008,.014,.017)+reflectedTrain*vec3(.88,.968,.905)*F/diffuseColor.a;
  #endif
  if(routeMap){
    // Matt white stock lit from the nearby overhead diffuser. The
    // narrow ink strokes stay readable in tunnels as well as daylight.
    outgoingLight=colour*interiorLamps*.395+outgoingLight*.193;
  }
  float screenWet=1.;
  #ifdef TRAIN_GLAZING
    if(code==${f.screen}.&&vLocal.z>11.&&vDuty.y>.5&&railRain>.025){
      float sinA=clamp((vLocal.x-.031)/1.002,-1.,1.);
      float mid=2.438+.912*(sqrt(1.-sinA*sinA)-cos(.771));
      float swept=(1.-smoothstep(.402,.425,abs(vLocal.y-mid)))*
                  (1.-smoothstep(.686,.71,abs(sinA)));
      float travel=abs(sin(sweepAngle(vDuty.w))-sinA);
      screenWet=mix(1.,.08+.165*travel*railRain,swept);
    }else if(code==${f.screen}.&&vDuty.w<-.5&&abs(vLocal.z)>8.64&&vDuty.y*sign(vLocal.z)>.5&&railRain>.025){
      vec2 q=vec2(abs(vLocal.x)-.216,vLocal.y-2.413);
      float r=length(q);
      float a=atan(q.y,q.x)-asin(clamp((.151+.013*r)/max(r,.01),0.,1.));
      float swept=smoothstep(.203,.229,r)*(1.-smoothstep(.837,.866,r))*
                  smoothstep(-.025,.015,a)*(1.-smoothstep(1.171,1.213,a));
      screenWet=mix(1.,.075+.158*abs(dieselArc(vDuty.w)-a)*railRain,swept);
    }
  #endif
  outgoingLight+=emission/max(sceneGrade,vec3(.009));
  #include <opaque_fragment>
  #ifndef TRAIN_GLAZING
    gl_FragColor.a=.125;
  #endif
`

export function trainMaterial(view,labels,glazing){
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,transparent:glazing})
  if(glazing){
    m.forceSinglePass=false
    m.blending=T.CustomBlending
    m.blendSrc=T.SrcAlphaFactor
    m.blendDst=T.OneMinusSrcAlphaFactor
    m.blendSrcAlpha=T.ZeroFactor
    m.blendDstAlpha=T.ZeroFactor
  }
  const cabin=m.userData.cabinView={value:0}
  m.customProgramCacheKey=()=>glazing?'rail glazing':'rail finish'
  m.onBeforeCompile=s=>{
    if(glazing)s.defines={...s.defines,TRAIN_GLAZING:1}
    Object.assign(s.uniforms,view.weather,{trainSheet:{value:labels.texture},trainNetwork:{value:labels.network},
      probeOrigin,reflectedStreet,
      railTime:view.weather.weatherTime,railRain:view.weather.rainLevel,cabinView:cabin})
    s.vertexShader=attributes+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+articulate)
      .replace('#include <defaultnormal_vertex>',`
        if(surface.w==${motion.portrait}.)objectNormal=turnHead(objectNormal,details.zw);
        if(surface.w==${motion.pantograph}.||surface.w==${motion.upper}.){
          objectNormal.yz=railSwing(surface.w,details.z)*objectNormal.yz;
        }
        if(surface.w==${motion.dieselWiper}.&&railRain>.025&&duty.y*sign(position.z)>.5){
          objectNormal.xy=dieselSwing(sign(position.x),duty.w)*objectNormal.xy;
        }
        if(surface.w==${motion.wheel}.){
          float c=cos(details.w),s=sin(details.w);
          objectNormal.yz=mat2(c,s,-s,c)*objectNormal.yz;
        }
        #include <defaultnormal_vertex>`)
    s.fragmentShader=s.fragmentShader.replace('void main() {',declarations+'\nvoid main() {')
      .replace('#include <color_fragment>',colour)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=finish;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=metallic;')
      .replace('#include <opaque_fragment>',lighting)
  }
  return regionalSun(m,view.overview)
}
