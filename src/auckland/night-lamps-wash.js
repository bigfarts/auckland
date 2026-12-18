import {optics,surfaceNormal} from './night-lamps-common.js'
import {home,toVilla} from './archive.js'
import {campusProfiles,campusWash} from './night-lamps-campus-wash.js'
import {theatreProfile,theatreWash} from './night-lamps-capitol.js'
import {freyProfile,freyWash} from './night-lamps-frey-wash.js'
import {ocWash,ocProfile} from './night-lamps-oconnell.js'
import {portico} from './architecture-portico.js'
import {clockLights,ferryHouse,ferryTower,facadeOf,toHarbour} from './quay-clock.js'

// A small set of oriented light volumes. Profile each installation in
// the local coordinates used to build its masonry, including the steps.
// Surface position comes from the actual camera depth, so an intervening
// building, visitor or tree outside the narrow cast never receives light.
export function washSites(){
  const sites=[]
  function site(x,z,y,yaw,kind,width,height,depth){
    const [a,b]=toVilla(x,z)
    const angle=yaw-home.angle
    sites.push(a,y-home.alt,b,height,Math.sin(angle),Math.cos(angle),kind,width,depth)
  }
  const {x,z,yaw}=portico
  site(x,z,77.41,yaw,0,87.2,25.74,12.58)
  site(x+18.11*Math.sin(yaw),z+18.11*Math.cos(yaw),74.97,yaw,1,52.4,2.83,9.7)
  site(2479.55,399.5,74.79,yaw,2,8.61,10.68,9.38)
  site(2480.1,375.8,73.139,yaw,6,11.2,1.95,9.521)
  site(ferryTower.x,ferryTower.z,ferryTower.y+21.93,-ferryTower.angle,7,10.94,21.04,10.94)
  for(const [east,south,level,normal] of clockLights)site(east,south,level,normal,3,4.72,6.99,7.36)
  for(let i=0;i<4;i++){
    const side=facadeOf(ferryHouse,i)
    const {width,depth}=ferryHouse
    const [east,south]=toHarbour(side,0,.5*(i%2?width:depth))
    site(east,south,ferryHouse.y-.22,-side.angle,i%2?5:4,(i%2?depth:width)+.48,24.42,9.37)
  }
  campusWash(site)
  theatreWash(site)
  freyWash(site)
  ocWash(site)
  return new Float32Array(sites)
}

const volume=`
flat varying vec4 centre;
flat varying vec4 basis;
flat varying float thickness;
flat varying float rangeFade;
`
export const washVertex=volume+`
attribute vec4 fixture;
attribute vec4 direction;
attribute float depthRange;
uniform vec2 lampRange;
void main(){
  vec3 d=fixture.xyz-cameraPosition;
  float reach=lampRange.y;
  float distance2=dot(d,d);
  if(distance2>reach*reach){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  rangeFade=1.-smoothstep(.742*reach,reach,sqrt(distance2));
  centre=fixture;
  basis=direction;
  thickness=depthRange;
  vec3 p=fixture.xyz;
  p.y+=(position.y+.5)*fixture.w;
  p.xz+=vec2(direction.y,-direction.x)*position.x*direction.w+direction.xy*position.z*depthRange;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`

// Warm white, as in the exterior studies by Lightemotion and the Ferry
// Building retrofit by Philips Lighting. These are representative settings,
// independent of special-event colours and venue calendars.
const profiles=`
vec3 porticoWash(vec3 p,vec3 n){
  float x=abs(p.x),h=p.y-.09;
  float flank=abs(n.x),front=max(0.,n.z),under=max(0.,-n.y);
  vec3 stone=vec3(1.,.601,.294);
  vec3 brass=vec3(1.,.466,.112);
  if(p.z>1.24){
    float spill=(1.-smoothstep(.93,6.4,p.z))*(1.-smoothstep(13.,16.,x));
    return stone*.057*spill*max(0.,n.y);
  }
  float top=0.;
  if(x<15.53){
    if(h<13.41){
      float high=smoothstep(1.14,1.639,h);
      float col=abs(mod(x,4.004)-2.002);
      float back=1.-smoothstep(-3.627,-1.,p.z);
      float lit=1./(1.+.0137*(h-1.143)*(h-1.143));
      // Bellies of the fluted columns stay in partial shadow between
      // floor washers. A separate bounce lights the recessed vestibule.
      float pillar=.065+.437*flank*flank+.077*front;
      float edge=smoothstep(.16,.827,col);
      float wall=(.347+.376*edge)*(.18+.82*front);
      float face=mix(pillar,wall,back);
      float lower=.071*max(0.,n.y);
      return mix(brass,stone,.69)*(lit*face*high+.219*under+lower);
    }
    float lower=1.-smoothstep(13.31,15.88,h);
    top=lower*(.094+.178*under)+(1.-lower)*(.118+.21*smoothstep(15.88,19.63,h));
    if(h>19.94)top=.113+.097*under;
  }else if(x<18.98){
    if(p.z>-.87&&h<12.92)return vec3(0.);
    top=.061+.12*under+.043*flank;
  }else{
    if(h>16.95||p.z>-3.26)return vec3(0.);
    float bay=abs(mod(x-18.74+2.412,4.824)-2.412);
    float sigma=.636+.092*h;
    float peak=exp(-bay*bay/(sigma*sigma));
    float fall=1./(1.+h*h*.0096);
    float crown=smoothstep(12.73,14.65,h);
    top=mix(.046+peak*fall*.558,.166+.167*under,crown);
  }
  float frieze=1.-smoothstep(.04,.231,abs(h-19.49));
  return mix(brass,stone,.69)*((.112+.888*front)*top+.36*frieze*front);
}
vec3 treadWash(vec3 p,vec3 n){
  // Match the sixteen risers of the middle flight. The outer white
  // arrays are inset into the exposed vertical edge of each nosing.
  float y=p.z+18.11;
  if(y<13.79||y>22.407)return vec3(0.);
  float rise=(y-13.81)*(16./8.57);
  float at=2.236-rise*(2.005/16.);
  float side=abs(abs(p.x)-19.54);
  float light=1.-smoothstep(.851,1.09,side);
  float face=max(0.,n.z);
  float band=1.-smoothstep(.017,.047,abs(p.y-at-.061));
  float edge=(1.-smoothstep(.003,.032,abs(fract(rise+.5)-.5)))*(.26+.74*face);
  float spill=.062*(1.-smoothstep(.75,2.68,side));
  return vec3(.674,1.,.889)*(spill+1.352*light*band*edge);
}
vec3 memorialWash(vec3 p,vec3 n){
  float y=p.y;
  float around=max(abs(n.x),abs(n.z));
  float projected=1.-smoothstep(1.621,2.66,length(p.xz*vec2(1.,.64)));
  float access=.11+.89*around;
  float falloff=1./(1.+y*y*.064);
  float stepLight=max(0.,n.y)*.033*(1.-smoothstep(1.7,3.1,length(p.xz)));
  return vec3(1.,.733,.424)*(.361*access*falloff*projected+stepLight);
}
vec3 courtWater(vec3 p,vec3 n,vec3 ray){
  float x=abs(p.x);
  if(p.z>3.66){
    float plaque=1.-smoothstep(.46,.582,abs(mod(x+1.7705,3.541)-1.7705));
    float plate=smoothstep(.43,.468,p.y)*(1.-smoothstep(.172,.266,abs(p.z-4.139)));
    return vec3(1.,.711,.443)*(.015+.068*plate*plaque)*(.4+.6*max(0.,n.y));
  }
  if(x>5.037||p.z>2.306||p.z< -2.237||p.y<.262)return vec3(.012,.012,.014);
  float wall=.272+(2.3-p.z)*(.951/4.531);
  if(p.y<wall-.043)return vec3(.004,.005,.007);
  // Reflect the portico above the sloping polished stone. Project the
  // reflected direction to the north elevation and the two lamp rows.
  vec3 upper=normalize(vec3(0.,1.,.951/4.531));
  vec3 r=reflect(ray,upper);
  float fresnel=pow(1.-clamp(-dot(ray,upper),0.,1.),4.);
  vec3 light=vec3(.013,.019,.033);
  if(r.z<-.092){
    vec3 q=p+r*((-58.84-p.z)/r.z);
    float col=abs(mod(q.x,4.004)-2.002);
    float hall=(1.-smoothstep(14.,17.,abs(q.x)))*smoothstep(3.,6.,q.y)*(1.-smoothstep(15.,22.,q.y));
    float wing=(1.-smoothstep(39.,46.,abs(q.x)))*(1.-smoothstep(20.,26.,q.y))*smoothstep(3.,7.,q.y);
    light+=vec3(.159,.088,.034)*(hall*(.39+.61*smoothstep(.16,1.85,col))+.44*wing);
    vec3 lamp=p+r*((-13.04-p.z)/r.z);
    float d=length(vec2(abs(lamp.x)-32.74,(lamp.y-6.364)*1.37));
    light+=vec3(.271,.161,.104)*exp(-d*d*.31);
  }
  return light*(.36+1.18*fresnel)+vec3(.009,.012,.022);
}
vec3 towerWash(vec3 p,vec3 n){
  float h=p.y+21.93;
  vec2 a=abs(p.xz);
  float side=max(a.x,a.y),axis=min(a.x,a.y);
  float down=max(0.,-n.y),flank=max(abs(n.x),abs(n.z));
  float edge=.184+.653*flank+1.46*down;
  float radiance=.016;
  if(h<28.63){
    // From the low brick stage up to the segmental cornice above
    // the backlit dials. Leave the clock movements to the dial shader.
    float brick=smoothstep(22.39,26.54,h);
    float cog=1.-smoothstep(.053,.246,abs(h-24.871));
    float ledge=smoothstep(26.92,27.423,h);
    float moulding=length(vec2(axis/2.087,max(0.,h-27.292)/1.422));
    ledge+=.516*(1.-smoothstep(.041,.213,abs(moulding-1.)));
    float triangle=smoothstep(1.219,1.844,axis);
    float spill=exp(-.294*(axis-2.557)*(axis-2.557));
    radiance=brick*(.044+.107*spill)+.107*cog*(1.-triangle);
    radiance+=ledge*(.157+.098*triangle);
    radiance*=smoothstep(4.18,4.423,side);
    if(h>27.925)radiance*=1.-smoothstep(28.31,28.628,h);
  }else if(h>33.78){
    // Four pairs of grazing beams rise along the folded roof and
    // meet below the vane. The two projecting bands catch more light.
    float upper=smoothstep(34.73,35.86,h);
    float d=axis-.739*side;
    float ridge=exp(-d*d*2.06);
    float cap=smoothstep(41.31,41.679,h);
    float top=1.-smoothstep(42.123,42.879,h);
    float accent=1.-smoothstep(.073,.318,abs(h-35.627));
    radiance=mix(.093+.219*accent,.233+.391*ridge+.093*cap,upper)*top;
    radiance*=smoothstep(33.78,34.339,h);
  }
  return vec3(1.,.554,.147)*radiance*edge;
}
vec3 belfryWash(vec3 p,vec3 n){
  float height=p.y;
  float diameter=.537+.123*height;
  float behind=p.z+.34+.068*height;
  float d=p.x*p.x+.74*behind*behind;
  float spot=exp(-d/(diameter*diameter));
  float wall=.158+.547*max(0.,n.z)+1.077*max(-n.y,0.);
  float falloff=1./(1.+.036*height*height);
  return vec3(1.,.57,.174)*(1.028*spot*wall*falloff*(1.-smoothstep(5.75,6.97,height)));
}
vec3 ferryWash(vec3 p,vec3 n,bool shortSide){
  float x=abs(p.x),h=p.y-.22;
  // Warm spill from the arcaded ground floor. Project each opening
  // along its outward normal, retaining the dark piers between windows.
  vec3 arcade=vec3(0.);
  if(h<5.34&&p.z>-.124){
    float door=shortSide?min(x,abs(x-4.388)):x<15.?abs(mod(x+3.005,6.01)-3.005):
               min(abs(x-19.092),abs(x-27.84));
    float t=max(0.,p.z);
    float radius=shortSide?1.091:x>15.&&x<23.?2.989:1.733;
    float window=1.-smoothstep(radius*.462,radius+1.292+t*.308,door);
    float opening=window*smoothstep(-.124,.184,p.z)*(1.-smoothstep(2.49,4.633,t));
    float foot=(.041+window*.102)*max(0.,n.y)/(1.+.278*t*t);
    float jamb=(.041*abs(n.x)+.068*max(-n.y,0.)+.039*max(n.z,0.))*(1.-smoothstep(.36,1.615,t));
    arcade=vec3(1.,.579,.282)*(foot+jamb)*opening*(1.-smoothstep(4.36,5.322,h));
  }
  float lower=1.-smoothstep(5.23,5.92,h);
  float upper=smoothstep(14.173,14.832,h);
  float spread=.448+.099*max(0.,h-5.113);
  float axis=shortSide?min(abs(x-2.06),abs(x-3.13)):min(abs(x-15.03),abs(x-23.154));
  float shaft=exp(-axis*axis/(spread*spread));
  float bow=0.;
  if(!shortSide){
    vec2 ap=vec2((x-19.092)/4.66,max(0.,h-14.375)/2.994);
    float arc=smoothstep(13.547,14.647,h);
    float radial=(1.-smoothstep(.05,.246,abs(length(ap)-1.)));
    bow=.272*arc*radial+.048*arc*(1.-smoothstep(.684,1.,length(ap)));
    float d=abs(mod(x,6.01)-3.005);
    shaft+=.258*exp(-d*d/(spread*spread))*(1.-smoothstep(10.,14.,x));
  }
  float fall=1./(1.+.007*(h-5.32)*(h-5.32));
  float crown=1.-smoothstep(.047,.48,abs(h-14.67));
  float rim=1.-smoothstep(.037,.31,abs(h-21.93));
  float edge=.12+.88*max(0.,n.z)+1.274*max(0.,-n.y);
  float wax=(.066+shaft*.762)*(1.-lower*.914)*(1.-.871*upper)*fall;
  float coverage=(1.-smoothstep(1.1,2.54,abs(p.z)))*smoothstep(2.8,5.95,h);
  return arcade+vec3(1.,.571,.177)*edge*(bow+wax+.194*crown+.094*rim)*coverage;
}
`

export const washFragment=optics+surfaceNormal+volume+profiles+campusProfiles+theatreProfile+freyProfile+ocProfile+`
uniform sampler2D lampScene;
void main(){
  vec2 uv=gl_FragCoord.xy/lampSize;
  float z=lampZ(uv);
  vec3 ray=lampRay(uv);
  vec3 worldRay=transpose(mat3(viewMatrix))*ray;
  vec3 delta=cameraPosition-centre.xyz+z*worldRay;
  vec2 side=vec2(basis.y,-basis.x);
  vec3 p=vec3(dot(delta.xz,side),delta.y,dot(delta.xz,basis.xy));
  if(p.y<0.||p.y>centre.w||abs(p.x)>.5*basis.w||abs(p.z)>.5*thickness)discard;
  vec4 film=textureLod(lampScene,uv,0.);
  if(abs(film.a-.625)<.012||abs(film.a-.775)<.029)discard;
  vec3 N=litNormal(uv,ray,z);
  vec3 n=vec3(dot(N.xz,side),N.y,dot(N.xz,basis.xy));
  float kind=basis.z;
  if(kind>=8.&&kind!=20.&&kind!=23.&&abs(film.a-.6875)<.012)discard;
  vec3 incident=vec3(dot(worldRay.xz,side),worldRay.y,dot(worldRay.xz,basis.xy));
  vec3 lamp=kind==8.?artsCrown(p,n):kind==9.?artsSteps(p,n):kind==10.?houseSteps(p,n):
    kind==11.?glennCourt(p,n,normalize(incident)):kind==14.?chevronLight(p,n):
    kind==23.?ocFronds(p,n):kind>=21.?ocLight(p,n,normalize(incident),kind==21.):
    kind==20.?grassSpot(p,n):kind==19.?hallSpill(p,n,normalize(incident)):
    kind>=17.?slotLight(p,n,normalize(incident),basis.w,kind==18.):
    kind==16.?festoonWash(p,n):kind==15.?capitolWash(p,n):
    kind>=12.?glennApron(p,n,kind==13.):
    kind==0.?porticoWash(p,n):kind==1.?treadWash(p,n):kind==2.?memorialWash(p,n):
    kind==3.?belfryWash(p,n):kind==7.?towerWash(p,n):kind==6.?
      courtWater(p,n,normalize(incident)):
      ferryWash(p,n,kind==5.);
  float Y=max(.0,dot(film.rgb,vec3(.213,.715,.072)));
  float exposed=1.-smoothstep(.87,2.74,Y);
  vec3 rock=clamp(film.rgb,.018,.659);
  vec3 gain=mix(vec3(.727),rock/(Y+.044),.64);
  gain*=.448+.731*smoothstep(.021,.203,Y);
  // Resolve fine foliage and bark independently of the masonry.
  // A low-lit crown still absorbs red and blue at grazing incidence.
  if(kind==23.){
    bool leaflet=abs(film.a-.6875)<.012;
    vec3 tissue=leaflet?vec3(.366,.818,.271):vec3(.686,.744,.496);
    float strength=clamp(.435+Y*2.646,.468,1.);
    gain*=mix(vec3(1.),tissue*strength,smoothstep(.093,.77,p.y));
  }
  gl_FragColor=vec4(lamp*gain*rangeFade*exposed,1.);
}
`
