// Old Arts, 22 Princes Street. Axes and stone heights follow the 2024
// campus point cloud and university-clock.js. The University archive
// shows separate uplighting of the lower crown and the upper octagon.
// The warm white hue and evening schedule are representative.
import {worldPoint,glennFrame} from './university-glenn-plan.js'
import {knee,turn,rise,slope} from './night-lamps-chevron.js'

const theta=.36765,c=Math.cos(theta),s=Math.sin(theta)
export function campusWash(site){
  const u=11.42,v=-.445
  const x=1743.1+c*u-s*v,z=-683.85+s*u+c*v
  site(x,z,56.21,-theta-Math.PI*.5,8,19.18,31.245,19.18)
  site(1743.1-c*3.721+s*.412,-683.85-s*3.721-c*.412,46.046,
    -theta-Math.PI*.5,9,9.896,8.96,10.21)
  const entrance=Math.PI-.94133
  site(1852.735+3.647*Math.sin(entrance),-725.825+3.647*Math.cos(entrance),37.11,
    entrance,10,8.926,5.512,9.41)
  const [a,b]=worldPoint(6,11)
  site(a,b,29.287,-glennFrame[2],11,58.27,14.625,54.68)
  site(1877.376,-375.541,29.076,-Math.PI*.5,12,37.81,11.948,16.94)
  const [d,e]=worldPoint(-31.264,-20.287)
  site(d,e,24.581,-glennFrame[2]-Math.PI*.5,13,26.031,7.24,15.33)
  site(knee[0]+1.728*Math.cos(turn),knee[2]-1.728*Math.sin(turn),knee[1]-4.654,
    turn,14,4.683,rise+4.744,2.208)
}

export const campusProfiles=`
uniform float localHours;
float campusEvening(){
  float t=mod(localHours+18.,24.)-18.;
  return 1.-.647*smoothstep(-.114,.986,t)*(1.-smoothstep(4.827,5.768,t));
}
vec3 artsCrown(vec3 p,vec3 n){
  float height=p.y+56.21;
  float radius=length(p.xz);
  vec2 outward=p.xz/max(.01,radius);
  float radial=max(0.,dot(outward,n.xz));
  float side=abs(dot(outward,vec2(n.z,-n.x)));
  float relief=.106+.731*radial+.179*side+.814*max(0.,-n.y);
  // The base rises in four paired outer towers. Keep the low roof and
  // the terraces dark between the floodlamps and the screened glass.
  vec2 sideWall=abs(p.xz);
  float across=max(sideWall.x,sideWall.y);
  float recess=min(sideWall.x,sideWall.y);
  float lift=height-56.846;
  float perimeter=smoothstep(2.84,3.47,radius)*(1.-smoothstep(6.98,7.687,across));
  float lower=smoothstep(.009,.592,lift)*(1.-smoothstep(7.488,10.442,lift))*perimeter;
  float shaft=abs(recess-3.713)/(.869+.123*max(0.,lift));
  float corner=.637+.496*exp(-shaft*shaft);
  float base=lower*corner*(.414+.168*smoothstep(2.1,4.3,across))/(1.+.0197*lift*lift);
  // Pointed lights in the four outer turrets are recessed. Leave a
  // narrow illuminated return along their jambs and sill.
  vec2 turret=abs(sideWall-vec2(4.147,4.159));
  vec2 wall=vec2(max(turret.x,turret.y),min(turret.x,turret.y));
  float recessDepth=dot(wall,vec2(.92388,.38268));
  float fromCentre=abs(dot(wall,vec2(-.38268,.92388)));
  float pane=1.-smoothstep(.026,.058,abs(recessDepth-2.093));
  pane*=1.-smoothstep(.368,.416,fromCentre);
  pane*=smoothstep(58.266,58.451,height)*(1.-smoothstep(61.602,61.823,height+fromCentre));
  base*=1.-.873*pane;
  // Clock faces are separate luminous objects. Raking light catches
  // the stone fins between the narrow dark openings and pinnacles.
  float rise=height-65.17;
  vec2 d=abs(outward);
  float ridge=max(max(d.x,d.y),.707107*(d.x+d.y));
  float band=smoothstep(-.831,.634,rise)*(1.-smoothstep(14.86,19.04,rise));
  band*=smoothstep(2.462,3.41,radius)*(1.-smoothstep(4.179,4.817,radius));
  float ledge=1.-smoothstep(.143,.712,abs(rise-12.271));
  float space=.686+.36*smoothstep(.918,1.,ridge);
  // The screen is set behind the 3.479 m face. Keep the dark
  // apertures distinct from the raised limestone fern tracery.
  float face=radius*ridge;
  float inset=smoothstep(66.313,66.677,height)*(1.-smoothstep(78.691,79.231,height));
  float screen=mix(1.,smoothstep(3.308,3.534,face),.974*inset);
  float upper=band*space*(.371+.197*ledge)*screen/(1.+.0049*rise*rise);
  float spire=(1.-smoothstep(.43,1.41,radius))*smoothstep(14.921,15.556,rise)*
              (1.-smoothstep(20.83,21.83,rise));
  vec3 ivory=vec3(.989,.855,.686);
  vec3 limestone=mix(ivory,vec3(.861,.882,.914),.492*smoothstep(7.8,13.4,lift));
  return limestone*(relief*(base+upper)+.071*spire)*campusEvening();
}

// Indirect light from the two warm sconces reaches the opposing
// parapets, nosings and short return behind the Gothic arch.
vec3 artsSteps(vec3 p,vec3 n){
  float z=p.z+3.721,x=abs(p.x),h=p.y+46.046;
  float width=mix(1.628,2.537,smoothstep(-.429,.52,z));
  float side=1.-smoothstep(width-.179,width+.151,x);
  float mouth=smoothstep(-1.271,-.711,z)*(1.-smoothstep(5.19,8.73,z));
  float ground=47.43-1.194*smoothstep(4.161,6.699,z);
  float tread=smoothstep(-.29,-.056,h-ground)*(1.-smoothstep(.652,1.578,h-ground));
  float spill=side*mouth*tread*(.006+.021*max(0.,n.y)+.009*max(0.,n.z));
  float wall=(1.-smoothstep(1.353,2.986,x))*smoothstep(-1.276,-.531,z);
  wall*=1.-smoothstep(.152,1.619,z);
  float arch=wall*(1.-smoothstep(.913,2.44,abs(h-49.529)));
  return vec3(1.,.746,.459)*(spill+.019*arch*(.716+.284*n.z));
}

// Old Government House has a single pendant under its porch.
// Its white timber returns the light up to the pitched soffit.
vec3 houseSteps(vec3 p,vec3 n){
  float x=abs(p.x),z=p.z,h=p.y+37.11;
  float side=1.-smoothstep(2.073,2.808,x);
  float wall=smoothstep(-4.331,-3.347,z);
  float top=1.-smoothstep(42.387,42.484,h+.1873*x);
  float porch=1.-smoothstep(2.096,2.477,z);
  float light=(.061+.073*max(0.,-n.y))/(1.+.286*dot(p.xz,p.xz));
  float stepLight=.038*max(0.,n.y)*(1.-smoothstep(2.222,4.512,z));
  float door=.026*max(0.,n.z)*(1.-smoothstep(-3.213,-1.974,z));
  return vec3(1.,.713,.423)*(porch*light+stepLight+door)*side*wall*top;
}

// The office, atrium, and two entrances of the business school are
// independently glazed. Integrate the visible ceiling grid as an area
// emitter. Its spill stops at the angled edges of the atrium roof.
float glennGap(vec2 p,vec2 halfSize){
  vec2 a=max(abs(p)-halfSize,vec2(0.));
  return dot(a,a);
}
vec3 glennCourt(vec3 p,vec3 n,vec3 ray){
  float x=p.x+6.,z=p.z+11.,y=p.y+29.287;
  float reach=z-17.18;
  float height=y-29.68;
  float rise=clamp(reach,0.,16.95);
  float soffit=33.66+.481*rise;
  float left=x+12.25-.699*rise,right=24.33-x-.482*rise;
  float edge=min(left,right);
  float back=10.66-length(vec2(x-7.62,max(0.,z-27.14)));
  float side=mix(edge,back,smoothstep(30.72,35.267,z));
  float interior=smoothstep(-.61,.72,side)*smoothstep(-.26,.964,reach);
  float opening=smoothstep(-5.876,.144,side);
  float interiorTop=1.-smoothstep(.192,.667,y-soffit);
  float up=max(0.,n.y),down=max(0.,-n.y);
  float pupil=1.-smoothstep(.154,1.336,abs(y-soffit));
  float dz=abs(mod(reach+.185,2.411)-1.2055);
  float dx=abs(mod(x+12.309,3.078)-1.539);
  float cell=exp(-.589*(dx*dx+dz*dz));
  float rafter=(.057+.051*cell)*pupil*(1.-.813*up);
  float floorLight=(.338+.117*cell)*up*(1.-.955*pupil);
  float lining=(.159+.028*down)*(1.-.836*up);
  lining*=1.+.472*(1.-smoothstep(2.23,4.16,height));
  if(height<.184&&interior>0.&&up>.89){
    // Broad contact below the reception desk, pounamu and benches.
    float sq=glennGap(vec2(x-7.54,z-31.06),vec2(4.23,.612));
    sq=min(sq,glennGap(vec2(x-4.995,z-20.365),vec2(.876,.493)));
    sq=min(sq,glennGap(vec2(abs(x-5.815)-10.445,z-22.237),vec2(1.44,.387)));
    float seal=1.-.674*exp(-3.143*sq);
    float sideShade=smoothstep(.064,1.463,side);
    floorLight*=seal*(.54+.46*sideShade);
    // A ray from the polished floor to the measured aperture grid.
    // Broaden the lobe for distant sources and grazing views.
    vec3 spec=reflect(ray,n);
    float farY=max(.019,spec.y-.481*spec.z);
    float t=(3.601+.481*reach-height)/farY;
    if(t>0.&&t<26.){
      vec2 hit=vec2(x,z)+t*spec.xz;
      vec2 pitch=vec2(3.078,2.411);
      vec2 q=mod(hit-vec2(-10.77,18.2)+.5*pitch,pitch)-.5*pitch;
      float width=.083+.033*t;
      float beam=exp(-dot(q,q)/(width*width));
      float inside=smoothstep(17.636,18.187,hit.y)*(1.-smoothstep(33.198,34.238,hit.y));
      inside*=smoothstep(-.33,.81,min(hit.x+12.25-.699*(hit.y-17.18),24.33-hit.x-.482*(hit.y-17.18)));
      floorLight+=.294*beam*inside*seal*(1.-smoothstep(13.,26.,t));
    }
  }
  float insideLight=(lining+floorLight+rafter)*interior*interiorTop;
  float span=max(0.,-reach);
  float doors=min(abs(x-1.38),abs(x-8.62));
  float entry=(.203+.137*exp(-.16*doors*doors))/(1.+.124*span*span);
  float foyer=entry*(.508+.459*up+.113*down)*opening*(1.-interior);
  foyer*=smoothstep(-9.839,-2.317,reach)*(1.-smoothstep(3.571,4.676,height));
  foyer*=1.-smoothstep(.221,1.857,reach);
  // Low indirect light from the curved ribbon glazing. The courtyard
  // receives a cool skirt from the continuous ring under the grass edge.
  float wing=1.-smoothstep(2.84,10.493,abs(abs(x-5.3)-21.2));
  float office=.047*wing*(.481+.519*up)*smoothstep(-6.73,3.924,z);
  office*=1.-smoothstep(18.27,23.81,z);
  office*=1.-smoothstep(4.184,5.473,height);
  float paving=smoothstep(-15.737,-7.187,z)*(1.-smoothstep(12.184,16.721,z));
  paving*=1.-smoothstep(.774,3.672,height);
  paving*=1.-smoothstep(20.741,28.987,abs(x-6.));
  vec2 outcrop=abs(vec2(x-.4,z+.035))-vec2(7.28,10.905);
  float seam=length(max(outcrop,vec2(0.)));
  float hem=smoothstep(-.076,.044,max(outcrop.x,outcrop.y));
  hem*=1.-smoothstep(.316,.463,height);
  float strip=.108*hem/(1.+3.97*seam*seam);
  float closing=campusEvening();
  vec3 bounce=vec3(1.,.978,.911)*(insideLight+foyer)*(.337+.663*closing);
  bounce+=vec3(.629,.757,1.)*(office*closing+strip);
  bounce+=vec3(.931,.968,1.)*(.009+.024*up)*paving*closing;
  return bounce*smoothstep(-.336,-.058,height);
}

// Ground-level glazing on Grafton Road, and the smaller entrance
// facing the lower Wynyard landing. Both point down their own apron.
vec3 glennApron(vec3 p,vec3 n,bool smallDoor){
  float f=p.z+(smallDoor?5.903:5.284);
  float span=smallDoor?3.25:8.45;
  float u=p.x+(smallDoor?6.594:8.15);
  float distance2=max(0.,abs(u)-span);
  distance2=distance2*distance2+f*f;
  float window=smoothstep(-.227,.373,f)*(1.-smoothstep(6.917,9.807,f));
  window*=1.-smoothstep(span-.114,span+3.041,abs(u));
  window*=1.-smoothstep(smallDoor?3.38:4.977,smallDoor?4.14:6.23,p.y);
  float direction=.231+.386*max(0.,-n.z)+.812*max(0.,n.y);
  float spill=(smallDoor?.254:.203)*direction*window/(1.+.102*distance2);
  float panes=(1.-smoothstep(.019,.352,abs(f)))*max(0.,n.z);
  panes*=1.-smoothstep(span-.229,span+.119,abs(u));
  panes*=smoothstep(.396,.879,p.y)*(1.-smoothstep(smallDoor?3.43:5.636,smallDoor?3.71:5.882,p.y));
  float lengthAlong=u-(smallDoor?3.817:8.616);
  float stepLight=smoothstep(-1.387,3.716,lengthAlong);
  stepLight*=1.-smoothstep(smallDoor?11.023:14.16,smallDoor?14.218:17.954,lengthAlong);
  stepLight*=smoothstep(-.17,.388,f)*(1.-smoothstep(11.304,12.127,f));
  float ramp=smallDoor?.577+.389*lengthAlong:.589+.403*lengthAlong;
  float tread=1.-smoothstep(.519,1.921,abs(p.y-ramp));
  float rail=.238+.531*max(0.,n.y)+.429*max(0.,-n.x);
  float landing=1.-smoothstep(9.55,11.096,p.y);
  float returnLight=stepLight*(.042*rail*tread+.009*landing);
  float occupancy=.49+.51*campusEvening();
  return vec3(1.,.921,.694)*(spill+.093*panes)*occupancy+
    (smallDoor?vec3(.71,.822,1.):vec3(1.,.839,.627))*returnLight;
}

vec3 chevronLight(vec3 p,vec3 n){
  float h=p.y-4.654;
  if(h<0.){
    vec2 offset=vec2(.94*(p.x+1.728+.364*h),p.z);
    float support=1.-smoothstep(.356,.43,length(offset));
    float foot=(1.-smoothstep(.218,1.064,length(offset)))*max(0.,n.y);
    float ground=foot*(1.-smoothstep(-4.139,-3.976,h));
    return vec3(1.,.786,.608)*(.029*ground+support*(.063+.092*exp(1.69*h)))*campusEvening();
  }
  vec2 offset=vec2(.937*(p.x+1.728-${slope}*h),p.z);
  float radial=length(offset);
  float steel=(1.-smoothstep(.36,.389,radial))*smoothstep(.109,.164,radial);
  float side=.87+.13*abs(n.x);
  float hot=exp(-1.32*max(0.,h));
  float fade=clamp(h/${rise},0.,1.);
  vec3 rose=mix(vec3(1.,.278,.198),vec3(1.,.68,.297),hot);
  rose.g+=.062*fade;
  rose.b+=.116*fade;
  return rose*steel*side*(.451+.324*hot)*(1.-.23*fade)*smoothstep(-.054,.049,h)*campusEvening();
}
`
