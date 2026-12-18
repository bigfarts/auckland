// A single lamp-lit material for the double-height public vestibule.
// UV.x packs the finish index and a local metric coordinate. Surface
// gradients and shadow lengths below are in metres in the architect's
// floor plan, so seals, tiles and dirt line up across separate meshes.
import * as T from '../../vendor/three/three.module.js'
import {probeOrigin,localReflection} from '../reflections.js'
import {reflectedStreet} from '../materials.js'
import {lampExposure} from './architecture-light.js'
import {campbellLighting} from './night-lamps-campbell.js'

const grain=`
varying vec2 foyerUV;
uniform samplerCube reflectedStreet;
${localReflection}
float mineral(vec2 p){
  vec3 r=fract(vec3(p.xyx)*vec3(.11369,.13787,.15173));
  r+=dot(r,r.yzx+19.19);
  return fract((r.x+r.y)*r.z);
}
float sediment(vec2 p){
  vec2 i=floor(p),w=fract(p);
  w=w*w*(3.-2.*w);
  vec2 a=mix(vec2(mineral(i),mineral(i+vec2(0.,1.))),
             vec2(mineral(i+vec2(1.,0.)),mineral(i+vec2(1.))),w.x);
  return mix(a.x,a.y,w.y);
}
float boxDistance(vec2 p,vec4 limits){
  vec2 q=max(limits.xy-p,p-limits.zw);
  return length(max(q,vec2(0.)))+min(0.,max(q.x,q.y));
}
float ceramic(vec2 p,float px,vec2 area,out float joint){
  // Measure each projected grout width separately. At grazing angles
  // the far edge can be several times longer than the near seam.
  vec2 cell=p/area;
  vec2 fw=clamp(fwidth(p),vec2(.0005),vec2(.23));
  vec2 d=abs(fract(cell+.5)-.5)*area;
  float chip=sediment(p*178.)-.5;
  vec2 halfWidth=vec2(.00245+.00082*chip);
  vec2 brushWidth=.441*fw+vec2(.00044);
  vec2 band=(1.-smoothstep(halfWidth-brushWidth,halfWidth+brushWidth,d));
  band*=min(vec2(1.),1.63*halfWidth/brushWidth);
  joint=max(band.x,band.y);
  // A narrow chamfer catches the overhead light next to each joint.
  vec2 bevel=(1.-smoothstep(vec2(.002),vec2(.0051)+.51*fw,d));
  float rim=max(bevel.x,bevel.y)*clamp(.013/px,0.,1.);
  float shade=mineral(floor(cell));
  vec2 r=mat2(.971,.239,-.239,.971)*(p+shade*12.734);
  float coarse=sediment(r*vec2(3.33,4.87));
  vec2 vein=r+vec2(.061,.12)*coarse;
  float growth=sediment(vein*vec2(5.1,15.4));
  float cloud=sediment(vein*vec2(24.,63.));
  float oxides=smoothstep(.527,.871,growth+.091*cloud);
  float fleck=mineral(floor(r*312.));
  float fine=1.-smoothstep(.0024,.019,px);
  float grit=(.51-fleck)*.196-.147*step(fleck,.061);
  return .832+.091*shade+.086*coarse+.091*cloud-.072*oxides+
    .051*growth+fine*grit-.628*joint+.114*rim;
}
// Distance to the fixed edges of the room, the reception hatch return
// and the sealed corners. A soft second lobe follows feet and upholstery.
float soles(vec2 q){
  float d=min(min(q.x-50.427,63.61-q.x),min(q.y-4.274,12.778-q.y));
  d=max(d,min(min(q.x-54.83,56.628-q.x),5.362-q.y));
  d=min(d,boxDistance(q,vec4(61.,4.262,63.7,7.04)));
  d=min(d,boxDistance(q,vec4(59.2,10.61,63.69,13.64)));
  float foot=boxDistance(q,vec4(59.769,7.742,60.593,10.027));
  float rug=boxDistance(q,vec4(54.116,4.413,57.337,5.739));
  float pot=min(length(q-vec2(50.927,9.522))-.271,length(q-vec2(51.039,10.11))-.214);
  pot=min(pot,length(q-vec2(54.43,12.145))-.384);
  float wall=1.-.385*exp(-15.5*max(0.,d))-.114*exp(-3.6*max(0.,d));
  float edge=1.-.319*exp(-89.*abs(rug));
  float chair=1.-.761*exp(-7.77*max(foot,0.));
  float channel=boxDistance(q,vec4(61.177,11.676,63.62,12.634));
  float cafe=1.-.647*exp(-10.7*max(0.,channel));
  float office=1.-.317*exp(-10.2*abs(q.y-10.615))*smoothstep(59.1,59.225,q.x);
  float timber=1.-.423*exp(-8.7*max(0.,12.674-q.y))*smoothstep(53.73,54.113,q.x);
  return wall*edge*chair*cafe*office*timber*(1.-.741*exp(-16.*max(pot,0.)));
}
`
const surface=`
  vec3 campRay=transpose(mat3(viewMatrix))*vViewPosition;
  vec3 campP=cameraPosition-campRay;
  vec3 campN=transpose(mat3(viewMatrix))*normal;
  vec3 campV=normalize(campRay);
  vec3 room=foyerLocal(campP);
  vec3 axes=foyerAxes(campN);
  float fKind=floor(foyerUV.x/64.);
  vec2 fUV=vec2(foyerUV.x-64.*fKind,foyerUV.y);
  vec2 paper=abs(axes.y)>.66?room.xz:vec2(abs(axes.x)>.69?room.z:room.x,room.y);
  float filtered=clamp(max(length(dFdx(paper)),length(dFdy(paper))),.0002,.23);
  float tooth=(mineral(floor(paper*248.))-.5)*(1.-smoothstep(.0026,.017,filtered));
  float glazing=0.,contact=1.;
  float mottling=sediment(paper*17.);
  float wear=.981+.04*mottling+.038*tooth;
  if(fKind==3.){
    // Warm grey limestone-look porcelain, dry near the glazed door.
    float joint;
    wear=ceramic(room.xz-vec2(54.531,4.316),filtered,vec2(.599),joint);
    contact=soles(room.xz);
    glazing=(1.-joint)*(.063+.031*mottling);
  }else if(fKind==4.){
    // Acoustic panels. Carry their narrow shadow joints over the two
    // legs of the ceiling. The thin perimeter is the recessed reveal.
    vec2 grid=abs(fract((room.xz-vec2(50.417,4.228))/vec2(1.224,.612)+.5)-.5);
    float slot=min(grid.x*1.224,grid.y*.612);
    wear-=.48*(1.-smoothstep(.001,.003+.45*filtered,slot))*min(1.,.009/filtered);
    float d=min(min(room.x-50.417,63.669-room.x),min(room.z-4.24,12.804-room.z));
    contact=1.-.285*exp(-6.4*max(d,0.));
  }else if(fKind==5.){
    // Rift-sawn timber. Short, staggered fibres, fine and coarse grain.
    vec2 uv=vec2(paper.x+sediment(paper*vec2(13.,.64))*.012,paper.y);
    float fibre=sediment(uv*vec2(278.,2.574));
    wear=.854+.107*fibre+.121*sediment(uv*vec2(51.,1.886))+.066*tooth;
    contact*=.57+.43*smoothstep(-.88,.998,-axes.z);
    glazing=.048;
  }else if(fKind==6.){
    // Coarse muted wool. Filter the two thread directions separately.
    vec2 w=paper*vec2(187.,216.);
    vec2 yarn=cos(w*6.283)*(1.-smoothstep(vec2(.16),vec2(.72),fwidth(w)));
    wear=.996+.051*(yarn.x+yarn.y)+.29*tooth+.044*(mottling-.5);
    glazing=.027;
  }else if(fKind==7.){
    // An inset dirt-trapping mat with a small aluminium perimeter.
    float rib=room.z*56.;
    wear=.866+.136*tooth+.242*(1.-smoothstep(.21,.47,fwidth(rib)))*cos(rib*6.283);
    contact=.755+.177*sediment(room.xz*4.6);
  }else if(fKind==2.||fKind==8.){
    float brush=mineral(floor(fUV*vec2(183.,1.17)))-.5;
    wear+=.141*brush*(1.-smoothstep(.003,.02,filtered));
    glazing=fKind==2.?.157:.237;
  }else if(fKind==9.){
    float gap;
    wear=ceramic(room.xz-vec2(50.414,1.269),filtered,vec2(.8811,.74775),gap);
    float barrier=min(boxDistance(room.xz,vec4(50.418,1.272,51.934,3.787)),
      boxDistance(room.xz,vec4(61.25,4.23,63.33,6.91)));
    float sill=min(abs(4.219-room.z),abs(room.z-1.355));
    contact=(1.-.426*exp(-8.67*sill))*(1.-.691*exp(-6.641*max(0.,barrier)));
    glazing=.027;
  }else if(fKind==10.){
    float vein=abs(sin(128.*room.y+5.2*room.x+17.6*room.z));
    wear=.913+.119*vein+.138*tooth+(.145-.147*mottling);
    glazing=.015;
  }else{
    wear+=.087*tooth;
    contact*=1.-.336*exp(-8.9*abs(room.y-26.992));
    contact*=1.-.256*exp(-6.2*abs(room.y-33.568));
  }
  if(fKind==1.||fKind==0.){
    // Slightly darkened paint where the hatch folds into the wall,
    // plus the narrow skirting, partitions and seams at the canopy.
    if(room.x<50.581&&room.y<30.008){
      float lower=abs(room.y-27.869);
      float insideA=smoothstep(5.18,5.611,room.z)*(1.-smoothstep(9.42,9.821,room.z));
      contact*=1.-insideA*.303*exp(-15.38*lower);
    }
    float height=max(0.,room.y-26.986);
    contact*=1.-.157*exp(-2.787*height);
    float dirt=(.785-mottling)*smoothstep(.517,.687,sediment(paper*6.3));
    wear-=.117*dirt*(1.-smoothstep(.018,.44,height));
  }else if(fKind==3.||fKind==9.){
    // Porcelain picks up scuffs mostly at the busy threshold and at
    // the drawn-in grit near the outer jambs, not across the whole floor.
    float matLane=1.-smoothstep(.016,1.86,abs(room.x-55.774));
    matLane*=1.-smoothstep(.13,3.727,abs(room.z-4.31));
    float scuff=sediment(paper*vec2(47.,11.)+mottling*.378);
    wear*=1.-matLane*(.017+.046*scuff+.158*smoothstep(.681,.997,scuff));
    glazing*=1.-.74*matLane;
  }
  vec3 albedoC=diffuseColor.rgb*wear;
  // Keep daylight directional. Only the practical lamps compensate
  // for automatic grading of exterior moonlight.
  vec3 lumens=foyerLight(campP,campN,campV,albedoC);
  vec3 fixture=lumens/max(sceneGrade,vec3(.012));
  outgoingLight=(outgoingLight*wear+fixture)*contact;
  float grazing=pow(1.-clamp(dot(campN,campV),0.,1.),4.);
  if(glazing>.003){
    // A low-sheen reflection of the actual street outside. The tile
    // is honed, so keep even the near reflection rough and understated.
    vec3 rayC=reflect(-campV,campN);
    float blurC=(fKind==2.||fKind==8.)?3.31:4.06;
    vec3 probeC=streetRay(rayC,vViewPosition,blurC);
    vec3 glowC=textureLod(reflectedStreet,probeC,blurC).rgb;
    vec3 sheenC=min(glowC,vec3(1.76)/max(sceneGrade,vec3(.035)));
    float polish=.316+.969*grazing;
    outgoingLight+=glazing*contact*polish*(sheenC+fixture*.316);
  }
  #include <opaque_fragment>
  // Compensated interior. Match the exposure meter while retaining
  // the existing .625 exclusion from exterior lamp projections.
  gl_FragColor.a=.6171875;
`
export function campbellMaterial(mat){
  const m=mat.campbell=new T.MeshLambertMaterial({vertexColors:true})
  m.customProgramCacheKey=()=> 'Campbell House reception'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{reflectedStreet,probeOrigin})
    s.vertexShader='varying vec2 foyerUV;\n'+s.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nfoyerUV=uv;')
    s.fragmentShader=lampExposure+campbellLighting+grain+
      s.fragmentShader.replace('#include <opaque_fragment>',surface)
  }
}
