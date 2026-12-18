import {frames} from './wave-spectrum.js'
export const beachProfile=`
uniform sampler2D coastBed;
uniform vec4 coastBox;
// Re-enter the survey grid from the renderer's rotated local frame.
vec4 beachProfile(vec2 p){
  vec2 uv=(p-coastBox.xy)*coastBox.z;
  uv=mat2(.92407737,-.38220545,.38220545,.92407737)*uv;
  float margin=max(abs(uv.x),abs(uv.y));
  if(coastBox.z<.00001||margin>.473)return vec4(3.,248.,0.,0.);
  vec4 c=textureLod(coastBed,.5+uv,0.);
  float cover=1.-smoothstep(.307,.473,margin);
  return vec4((c.r*255.-128.)/64.,256.*c.g*c.g-8.,c.b,c.a*cover);
}
// Long crests refract around the exposed west coast. The sheltered
// eastern beaches have much shorter ripples and a quieter swash.
vec4 beachWave(vec4 bed,vec2 p){
  float ocean=coastBox.w;
  float energy=bed.a*(1.-smoothstep(mix(8.,167.,ocean),mix(28.,230.,ocean),bed.g));
  if(energy<.012)return vec4(0.);
  vec2 at=p*mix(.173,.032,ocean);
  float d=bed.g;
  float phase=time*mix(2.56,.789,ocean)+d*mix(1.318,.193,ocean);
  phase+=1.16*sin(at.y+.513*at.x)+.768*sin(.609*at.x-.753*at.y);
  phase+=(.257+.336*ocean)*sin(phase*.477+at.x*.417);
  // Intersecting trains make uneven gaps in a breaking crest.
  phase+=.323*ocean*sin(.328*phase+at.y*2.721+at.x*.842);
  float group=.759+.239*cos(.491*phase-at.x*.461-time*.096);
  group*=1.-ocean*(.153+.201*sin(.328*phase-.913*at.y+.756*at.x));
  float lift=mix(.071,.526,ocean)*mix(.173,1.,smoothstep(-1.,mix(1.99,21.,ocean),d));
  float crest=cos(phase);
  float seaState=weatherMode>.5?mix(.872,1.241,smoothstep(1.,11.,length(windVector))):1.;
  float amplitude=energy*lift*group*seaState;
  return vec4(amplitude*(crest+.296*crest*crest-.137),crest,sin(phase),energy*group);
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
  through+=ocean*smoothstep(.043,.628,trail)*vec3(.019,.018,.008);
  return mix(body,through,low);
}
float shorelineFoam(vec4 bed,vec4 front,vec2 p,float depth,float chop,float pixel,float patches){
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
  float wash=front.y+.267*front.z+1.937*(bubbles-.435);
  wash+=ocean*(.362*(patches-.53)+1.226*(front.w-.69));
  float reach=smoothstep(-.002,.097+ocean*.102,depth);
  float surf=smoothstep(.66-.296*ocean,1.219-.226*ocean,wash);
  float run=abs(depth-.069-.074*mass.b);
  float line=mix(1.-smoothstep(.007,.096,run),.853,.146+.854*ocean);
  float bank=(.474+.619*ocean)*surf+.177*smoothstep(-.42,.24,wash)*ocean;
  float crest=bank*line*reach*smoothstep(.067,.37,front.w);
  float foam=max(lip*(.231+.372*bubbles),crest*(.521+.919*spume));
  return foam*decay*smoothstep(.051,.247,bed.a);
}
`
