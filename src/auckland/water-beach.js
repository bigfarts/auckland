import {frames} from './wave-spectrum.js'
export const beachProfile=`
uniform sampler2D coastBed;
uniform vec4 coastBox;
// Re-enter the survey grid from the renderer's rotated local frame.
vec4 beachProfile(vec2 p){
  vec2 uv=(p-coastBox.xy)*coastBox.z;
  uv=mat2(.92407737,-.38220545,.38220545,.92407737)*uv;
  float margin=max(abs(uv.x),abs(uv.y));
  if(coastBox.z<.00001||margin>.473+.441*coastBox.w)return vec4(3.,248.,0.,0.);
  vec4 sampleBed=textureLod(coastBed,.5+uv,0.);
  float depth=(sampleBed.r*255.-128.)/64.;
  float d=256.*sampleBed.g*sampleBed.g-8.;
  if(coastBox.w>.5){
    float mixDown=smoothstep(.299,.439,margin);
    if(mixDown>.0){
      float distant=255.*textureLod(coastBed,.5+uv*.5,0.).a;
      d=mix(d,distant,mixDown);
      depth=mix(depth,1.74,mixDown);
    }
    return vec4(depth,d,sampleBed.b,1.-smoothstep(.633,.913,margin));
  }
  float cover=1.-smoothstep(.307,.473,margin);
  return vec4(depth,d,sampleBed.b,sampleBed.a*cover);
}
// Long crests refract around the exposed west coast. The sheltered
// eastern beaches have much shorter ripples and a quieter swash.
vec4 beachWave(vec4 bed,vec2 p){
  float ocean=coastBox.w;
  float energy=bed.a*(1.-smoothstep(mix(8.,167.,ocean),mix(28.,230.,ocean),bed.g));
  if(energy<.012)return vec4(0.);
  vec2 at=p*mix(.173,.032,ocean);
  float d=bed.g;
  float phase=time*mix(2.56,.756,ocean)+d*mix(1.318,.145-.000237*max(.0,d),ocean);
  phase+=1.16*sin(at.y+.513*at.x)+.768*sin(.609*at.x-.753*at.y);
  phase+=.357*sin(phase*.477+at.x*.417);
  float pressure=1.,crest,slope;
  if(ocean>.5){
    // A west-southwesterly swell bends toward the local slope as it
    // enters shallow water. A shorter train crosses the first, leaving
    // irregular packets of white water and clear sections between sets.
    float swellPhase=phase+dot(p,vec2(-.0734,.0241));
    float second=time*.941+dot(p,vec2(-.126,-.0353))+d*(.103-.000161*d);
    second+=.647*sin(.521*at.x+1.83*at.y);
    float group=sin(.381*swellPhase+at.y*2.04)+.613*cos(1.731*at.y-.213*second);
    pressure=clamp(.592+.264*group+.316*cos(swellPhase-second),.183,1.091);
    crest=.734*cos(swellPhase)+.454*cos(second);
    slope=.734*sin(swellPhase)+.454*sin(second);
  }else{
    pressure=.759+.239*cos(.491*phase-at.x*.461-time*.096);
    crest=cos(phase);
    slope=sin(phase);
  }
  float lift=mix(.071,.57,ocean)*mix(.173,1.,smoothstep(-1.,mix(1.99,21.,ocean),d));
  float seaState=weatherMode>.5?mix(.872,1.241,smoothstep(1.,11.,length(windVector))):1.;
  float amplitude=energy*lift*pressure*seaState;
  return vec4(amplitude*(crest+.296*crest*crest-.137),crest,slope,energy*pressure);
}
`
export const beachLight=`
// The bed remains visible through clear shallow water. A refracted ray
// travels farther through the red-absorbing water at grazing angles.
vec3 bottomLight(vec4 bed,float depth,float incidence,vec3 body,vec2 slope,float grit){
  float sand=bed.b,ocean=coastBox.w;
  float low=smoothstep(.008,.151,bed.a)*(1.-smoothstep(39.,132.,bed.g));
  vec3 rock=vec3(.069,.067,.042);
  vec3 beach=mix(vec3(.145,.096,.05),vec3(.014,.011,.009),ocean);
  vec3 bottom=mix(rock,beach,sand);
  float trail=max(0.,depth)*(1.+.43*(1.-incidence));
  bottom*=.787+.39*grit;
  vec3 absorption=mix(vec3(4.692,3.32,2.86),vec3(1.337,1.037,.857),sand);
  absorption+=ocean*vec3(.703,.863,.481);
  vec3 transmit=exp(-absorption*trail);
  float caustic=smoothstep(.13,.31,dot(slope,vec2(.789,1.25))+.041*grit);
  vec3 sandbar=vec3(.013,.074,.043)*sand*(1.-ocean*.536);
  sandbar*=.77+.23*grit+.253*caustic;
  vec3 through=mix(body+sandbar,bottom,transmit);
  through+=ocean*smoothstep(.043,.628,trail)*vec3(.027,.046,.015);
  return mix(body,through,low);
}
float shorelineFoam(vec4 bed,vec4 front,vec2 p,float depth,float chop,float pixel,float patches,vec2 eddy){
  float ocean=coastBox.w;
  float d=bed.g;
  float decay=1.-smoothstep(mix(3.,94.,ocean),mix(9.,216.,ocean),d);
  vec2 a=mat2(.775,-.632,.632,.775)*p;
  vec2 uv=a*mix(.087,.024,ocean)+vec2(chop*.016,time*.0049);
  vec4 mass=textureLod(spectrum,vec3(uv,${frames}.),clamp(pixel*3.-.51,0.,2.));
  float bubbles=mass.a*.773+.147*mass.b+.162*chop;
  float spume=.537;
  if(pixel<.097){
    vec2 twist=.023*time*vec2(.637,.422)+vec2(.121*mass.r,.119*mass.g+.063*mass.a);
    vec4 cells=textureLod(spectrum,vec3(a*.572+twist,${frames}.),clamp(38.*pixel-.532,0.,3.));
    float spray=smoothstep(.023,.71,dot(cells.rgb,vec3(.71,.476,.351)));
    spume=mix(.537,spray,1.-smoothstep(.054,.097,pixel));
    bubbles+=.44*(spume-.537)+.31*(cells.a-.5);
  }
  float lip=1.-smoothstep(.002,.007+.04*bubbles+.021*ocean,depth);
  lip*=smoothstep(.063,.41,bubbles)*(.247+1.111*spume);
  // A roller breaks over its leading edge. Ragged remnants stay
  // behind it, spreading down the trailing face before they disperse.
  float reach=smoothstep(-.002,.097+ocean*.102,depth);
  if(ocean>.5){
    if(front.x>.0){
      float pulse=dot(p,vec2(-.0734,.0241))+d*(.145-.000237*d)+time*.756;
      float bend=weather(p*.041+time*.029)+.38*eddy.y;
      float shelf=.873*cos(pulse+3.23*bend)+.537*cos(1.234*pulse+1.546*patches);
      front.y=mix(front.y,shelf,front.x);
      front.z=mix(front.z,.573*sin(pulse+3.23*bend),front.x);
      front.w=mix(front.w,.124+.766*bend,front.x);
    }
    // Running foam wraps around the next breaker. Shoaling on the
    // bars leaves wide bands of turbulent aerated water in its lee.
    float bank=weather(p*.087+vec2(-time*.109,.047*time));
    float rip=weather(a*vec2(.224,.311)+bank*.691-.197*time);
    float rough=.627*(bank-.5)+.348*(rip-.5)+.517*(patches-.53)+.214*(eddy.x-.5);
    float white=front.y+.773*front.z+rough+.417*(front.w-.447)+(bubbles-.473)*1.62;
    float peak=smoothstep(.576,.86,white);
    float depthMask=smoothstep(.081,.46,front.w+.43*rough);
    float roller=peak*depthMask;
    float flecks=2.183*(bubbles-.317)+1.343*rough;
    float trail=smoothstep(.268,1.11,flecks+.377*front.z+.487*front.y);
    float remnants=mix(.663,.887,front.w)*smoothstep(.051,.862,d)*trail;
    float shade=.376+.704*bubbles+.219*rip;
    float foam=max(lip*.416,reach*mix(remnants,shade,roller));
    return foam*decay*smoothstep(.051,.934,bed.a);
  }
  float wash=front.y+.381*front.z+1.966*(bubbles-.422);
  float surf=smoothstep(.66,1.219,wash);
  float run=abs(depth-.069-.074*mass.b);
  float line=mix(1.-smoothstep(.007,.096,run),.853,.146);
  float crest=.474*surf*line*reach*smoothstep(.067,.37,front.w);
  float foam=max(lip*(.231+.372*bubbles),crest*(.521+.919*spume));
  return foam*decay*smoothstep(.051,.247,bed.a);
}
`
