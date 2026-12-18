import {optics,surfaceNormal,streetSpectrum} from './night-lamps-common.js'
import {wetGeometry} from './rain-common.js'
import {contactVertex,contactFragment} from './night-lamps-shadows.js'
import {home} from './archive.js'
import {marineProfile} from './sky-weather-fog.js'
import {portReach} from './night-lamps-data.js'
import {shelterLens} from './night-lamps-strips.js'
import {railVertex,railFragment,platformReturn} from './night-lamps-station-light.js'

const east=Math.cos(home.angle),north=Math.sin(home.angle)

// The volume and the lens are two instances of the same physical light.
// Depth is the unfiltered main-camera depth, including film-tile offsets.
const sources=`
attribute vec4 fixture;
attribute vec4 direction;
uniform vec2 lampRange;
uniform float localHours;
${streetSpectrum}
// The Lightpath installation has a sensor-triggered wave of colour.
// Use the visitor's position on the deck rather than screen coordinates,
// keeping the wave bounded to the footway above the interchange.
vec3 pathLED(){
  vec3 d=cameraPosition-fixture.xyz;
  float across=dot(d.xz,direction.xy);
  float along=dot(d.xz,vec2(direction.y,-direction.x));
  float deck=smoothstep(-.42,.17,across)*(1.-smoothstep(5.82,6.44,across));
  deck*=1.-smoothstep(1.16,2.79,abs(d.y+.904));
  float crest=deck*(1.-smoothstep(1.7,10.8,abs(along)));
  float ripple=deck*(1.-smoothstep(1.,13.,abs(abs(along)-12.)));
  float pulse=.5+.5*cos(direction.w*.074+localHours*1.571);
  vec3 pink=mix(vec3(1.,.221,.354),vec3(.694,.197,.938),pulse);
  vec3 bloom=mix(pink,vec3(.519,.163,1.),.674*ripple);
  return mix(bloom,vec3(1.,.572,.898),.838*crest);
}
vec3 lampColour(float kind,float salt){
  if(kind==16.)return pathLED();
  if(kind==25.)return vec3(.951,.974,1.);
  if(kind==26.)return vec3(1.,.873,.697);
  if(kind==27.||kind==41.)return vec3(.912,.953,1.)*min(1.,salt/4.887);
  if(kind==28.)return vec3(1.,.016,.003);
  if(kind==29.)return vec3(.018,1.,.223);
  if(kind==30.||kind==31.)return vec3(1.,.962,.864);
  if(kind==33.)return vec3(1.,.913,.716);
  if(kind==34.)return vec3(.041,.196,1.);
  if(kind==35.)return vec3(.918,.968,1.);
  if(kind==42.)return vec3(1.,.833,.491);
  // Auckland Transport's newer LEDs are predominantly 4000 K. The
  // residential end and the traditional lanterns have a warmer balance.
  vec3 white=roadColour(kind,salt);
  if(kind==4.)white=vec3(1.,.955,.871);
  if(kind==6.||kind==11.)white=vec3(.901,.943,1.);
  if(kind==8.)white=vec3(1.,.018,.004);
  if(kind==9.)white=vec3(.059,1.,.536);
  if(kind==10.)white=vec3(.075,.889,1.);
  if(kind==12.||kind==15.)white=mix(vec3(.94,.851,.706),vec3(.934,.927,1.),salt);
  if(kind==13.)white=vec3(1.,.714,.432);
  if(kind==17.)white=vec3(1.,.564,.197);
  if(kind==20.)white=vec3(1.,.691,.417);
  if(kind==21.)white=mix(vec3(1.,.853,.647),vec3(.944,.963,1.),salt);
  if(kind==22.)white=vec3(.944,.964,1.);
  if(kind==23.)white=vec3(1.,.015,.004);
  if(kind==24.)white=mix(vec3(1.,.583,.279),vec3(1.,.832,.614),salt);
  #ifdef ENTRY_LIGHTS
    if(kind==36.)return vec3(1.,.738,.423)*salt;
    if(kind==37.)return vec3(1.,.794,.527);
    if(kind==38.)return vec3(.663,.781,1.);
    if(kind==39.)return vec3(1.,.932,.792)*salt;
    if(kind==32.){
      // Auckland Transport's solar shelter lamps maintain a low standby
      // output after dusk. Model the motion sensor's pickup area in the
      // local passenger bay so that walking up raises both lamps smoothly.
      vec3 p=cameraPosition-fixture.xyz;
      float f=dot(p.xz,direction.xy);
      float side=abs(dot(p.xz,vec2(direction.y,-direction.x)));
      float visitor=smoothstep(-.683*salt-.45,-.424*salt,f)*(1.-smoothstep(1.41,4.68,f));
      visitor*=(1.-smoothstep(1.716,3.883,side))*(1.-smoothstep(.814,1.579,abs(p.y+.879)));
      return vec3(.942,.977,1.)*mix(.416,1.,visitor);
    }
    if(kind==18.||kind==19.){
      float seed=fract(dot(floor(fixture.xz),vec2(.5079,.4371)));
      vec3 warm=mix(vec3(1.,.465,.187),vec3(1.,.816,.579),seed);
      float h=mod(localHours+12.,24.)-12.;
      float rest=smoothstep(-1.86+1.85*seed,.53+1.7*seed,h)*(1.-smoothstep(4.7,6.55,h));
      return warm*salt*(.779+seed*.458)*(1.-rest*(kind==18.?.614:.284));
    }
  #endif
  if(kind==14.){
    float h=mod(localHours+12.,24.)-12.;
    float quiet=smoothstep(-.18,1.27,h)*(1.-smoothstep(4.82,6.84,h));
    return vec3(1.,.611,.321)*salt*(1.-.632*quiet);
  }
  return white*nightDimmer(kind,salt,fixture.xz);
}
`

const beam=`
#if LAMP_STEPS > 3 && !defined(ENTRY_LIGHTS)
  #define PAVING_BOUNCE
#endif
flat varying vec4 emitter;
flat varying vec4 aim;
flat varying vec3 spectrum;
bool overhead(float kind){
  return kind==12.||kind==14.||kind==20.||kind>=25.;
}
// Offset and semi-axes of each photometric footprint. Use the same
// profile for the projected volume and actual angular attenuation.
vec3 footprint(float kind,float h){
  if(kind==0.||kind==1.||kind==3.)return vec3(.391,1.576,3.071);
  if(kind==5.)return vec3(.743,1.76,2.453);
  if(kind==4.)return vec3(0.,1.361,.874);
  if(kind==6.)return vec3(0.,2.19,2.453);
  if(kind==12.)return vec3(0.,1.547,2.197);
  if(kind==42.)return vec3(0.,1.65,1.834);
  if(kind==14.)return vec3(0.,1.039,1.46);
  if(kind==18.)return vec3(0.,3.84/h,2.565/h);
  if(kind==19.)return vec3(0.,1.341/h,1.341/h);
  if(kind==20.)return vec3(.462,1.15,.961);
  if(kind==21.)return h>24.?vec3(.144,.797,1.043):vec3(.144,1.144,1.637);
  if(kind==24.)return vec3(.369,1.086,1.539);
  if(kind==25.)return vec3(0.,h<4.?1.963:1.393,1.397);
  if(kind==26.)return vec3(0.,2.183,1.412);
  if(kind==27.)return vec3(0.,2.313,1.567);
  if(kind==41.)return vec3(0.,2.068,3.178);
  if(kind==32.)return vec3(.163,1.036,1.264);
  if(kind==35.)return h>14.?vec3(.747,1.792,2.693):vec3(.181,1.343,1.877);
  if(kind==36.)return vec3(.723,1.039,1.684);
  if(kind==37.)return vec3(0.,1.954,1.954);
  if(kind==38.)return vec3(.978,1.248,1.284);
  if(kind==39.)return vec3(.352,1.268,2.346);
  return vec3(.369,1.381,2.453);
}
`
export const poolVertex=sources+beam+contactVertex+`
void main(){
  vec3 v=fixture.xyz-cameraPosition;
  float d=length(v);
  float kind=direction.z;
  float range=kind==6.||kind==21.||kind==24.?max(lampRange.x,${portReach}.):lampRange.x;
  if(d>range||(kind==4.&&(cameraPosition.y>fixture.y+1.7||d>267.))){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float h=fixture.w;
  #if LAMP_SHADOWS > 0
    contactLens(fixture.xyz,d);
  #endif
  ${railVertex}
  if(kind==16.){
    float reach=min(717.,.265*lampRange.x);
    if(d>reach){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    vec3 pos=fixture.xyz;
    // Include the underside of Hopetoun St and Karangahape Rd.
    float ceiling=direction.w>326.&&direction.w<498.?5.48:0.;
    pos.y+=position.y*(h+.292+ceiling)+ceiling;
    float width=ceiling>0.?9.69:4.76;
    pos.xz+=direction.xy*(2.99+position.x*width)+vec2(-direction.y,direction.x)*position.z*4.17;
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    emitter=fixture;
    aim=direction;
    spectrum=pathLED()*(1.-smoothstep(reach*.734,reach,d));
    return;
  }
  // Back faces allow the eye to enter a light without switching meshes.
  // The octagon circumscribes the batwing lobe, including 25% slopes.
  float top=overhead(kind)?.164*h:.026;
  if(kind==12.||kind==15.)top=.252*h;
  if(kind==21.&&h>24.)top=.471*h;
  #ifdef PAVING_BOUNCE
    bool street=kind==0.||kind==1.||kind==3.||kind==5.;
    float returnLight=street?1.-smoothstep(39.,71.,d):0.;
    if(returnLight>0.)top=.427*h;
  #endif
  #ifdef ENTRY_LIGHTS
    if(kind==18.||kind==19.)top=kind==18.?.36:1.543;
    if(kind==36.)top=2.971;
    if(kind==37.)top=1.186*h;
    if(kind==38.)top=.957;
  #endif
  vec3 p=fixture.xyz,shape=footprint(kind,h);
  #ifdef ENTRY_LIGHTS
    if(kind==38.)shape*=vec3(direction.w,direction.w,sqrt(direction.w));
  #endif
  vec2 offset=shape.yz*position.xz*1.248;
  p.xz+=h*(direction.xy*(shape.x+offset.x)+vec2(-direction.y,direction.x)*offset.y);
  p.y+=top+position.y*(1.595*h+top);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  float fade=1.-smoothstep(range*.734,range,d);
  spectrum=lampColour(kind,direction.w)*fade;
  emitter=fixture;
  aim=direction;
  #ifdef PAVING_BOUNCE
    if(street)aim.w=returnLight;
  #endif
}
`
export const poolFragment=optics+beam+contactFragment+`
uniform sampler2D lampScene;
uniform sampler2D lampStone;
uniform sampler2D lampChips;
uniform float lampRelief;
uniform float wetness;
${wetGeometry}
${surfaceNormal}
${platformReturn}
bool weatheredAsphalt(float kind){
  return kind==0.||kind==1.||kind==3.||kind==4.||kind==5.;
}
#ifdef PAVING_BOUNCE
// First diffuse return from the illuminated road onto a soffit, tree
// or side of a building. Approximate the footprint by a broad emitter
// centred on the street side of the kerb. The finite angular spread
// gives a soft horizon on vertical surfaces near the pavement.
vec3 pavingBounce(vec2 radius,float drop,vec3 n,vec3 film,float spill){
  float height=1.-drop;
  vec3 toRoad=vec3(aim.x*.364-radius.x,-max(.035,height),aim.y*.364-radius.y);
  float angle2=1./(1.461+dot(toRoad,toRoad));
  float mean=dot(n,toRoad)*sqrt(angle2);
  float width=(.033+.504*(1.-n.y*n.y))*angle2;
  float transport=.5*(mean+sqrt(max(.0,mean*mean+width)));
  float band=smoothstep(-.231,-.02,height)*(1.-smoothstep(1.07,1.423,height));
  float weight=spill*band*transport*angle2*(1.-smoothstep(.383,.854,n.y));
  vec3 tint=clamp(film,.006,.493);
  float grey=dot(tint,vec3(.213,.715,.072));
  return tint*(.076+.018/(.147+grey))*weight;
}
#endif
float lampVisibility(vec3 viewP,vec3 worldDelta,vec3 n){
  float range=-viewP.z;
  if(range>77.)return 1.;
  vec3 delta=mat3(viewMatrix)*worldDelta;
  vec3 start=viewP+mat3(viewMatrix)*n*.063;
  float blocked=0.;
  // A distant blocker can span a metre of unresolved depth. Nearby,
  // that tolerance projects a thin rail as a solid strip across a path.
  float thickness=mix(.391,.923,smoothstep(5.,37.,range));
  // Finite receiver-to-lens rays. Suppress self-shadow and depths too
  // far in front of the ray to belong to a nearby branch or parked car.
  for(int j=0;j<LAMP_STEPS;j++){
    float u=(float(j)+.63)/float(LAMP_STEPS);
    vec3 q=start+delta*(.046+.846*u*u);
    if(q.z>-.154)break;
    vec2 uv=.5+.5*(q.xy/(-q.z*lampLens.xy)-lampLens.zw);
    float rim=max(abs(uv.x-.5),abs(uv.y-.5));
    if(rim>.498)break;
    float diff=-q.z-lampZ(uv);
    float gap=.071+.187*u+.00131*range;
    float opacity=smoothstep(gap,2.08*gap,diff)*(1.-smoothstep(.93*thickness,1.947*thickness,diff));
    blocked=max(blocked,opacity*(1.-smoothstep(.419,.497,rim)));
  }
  return 1.-.72*blocked*(1.-smoothstep(30.,77.,range));
}
void main(){
  vec2 uv=gl_FragCoord.xy/lampSize;
  float z=lampZ(uv);
  vec3 ray=lampRay(uv);
  vec3 viewP=ray*z;
  mat3 basis=transpose(mat3(viewMatrix));
  vec3 viewDelta=basis*viewP;
  // Match the orientation and UV scale of the road survey in
  // ground-finish.js, even while passing between streamed blocks.
  mat2 survey=mat2(${east},-${north},${north},${east});
  vec2 dX=survey*dFdx(viewDelta.xz),dY=survey*dFdy(viewDelta.xz);
  vec3 v=cameraPosition-emitter.xyz+viewDelta;
  float h=emitter.w;
  float drop=-v.y;
  float d2=dot(v,v);
  float scale=1./h;
  vec2 radius=v.xz*scale;
  float kind=aim.z;
  ${railFragment}
  bool roof=overhead(kind);
  bool roadLED=kind==0.||kind==1.||kind==3.;
  float top=kind==16.?-5.47:roof?-.159*h:.018;
  bool platform=kind==12.||kind==15.;
  if(platform)top=-.242*h;
  #ifdef PAVING_BOUNCE
    bool street=roadLED||kind==5.;
    if(street&&aim.w>0.)top=-.424*h;
  #endif
  if(kind==21.&&h>24.)top=-.462*h;
  #ifdef ENTRY_LIGHTS
    if(kind==18.||kind==19.)top=kind==18.?-.339:-1.519;
    if(kind==36.)top=-2.934;
    if(kind==37.)top=-1.162*h;
    if(kind==38.)top=-.937;
  #endif
  float limit2=roadLED?13.29:6.52;
  #ifdef ENTRY_LIGHTS
    if(kind==38.)limit2*=aim.w*aim.w;
    if(kind==41.)limit2=11.184;
  #endif
  if(drop<top||drop>h*1.55||(drop>0.&&dot(radius,radius)>limit2))discard;
  vec4 film=textureLod(lampScene,uv,0.);
  if(abs(film.a-.775)<.027||abs(film.a-.625)<.012)discard;
  // The lining and dry chipseal already integrate the complete tray.
  // Only occupied vehicles need the additional moving-surface pass.
  if(kind==4.&&abs(film.a-.125)>.018)discard;
  vec3 N=litNormal(uv,ray,z);
  // Only a curved face advertises a normal azimuth. Decode the four
  // edges of the diamond and retain the geometric slope. Reject an
  // inconsistent angle at cutouts and translucent overlaps.
  float tag=film.a*2048.;
  bool wood=tag>1806.&&tag<1954.;
  bool column=tag>1710.&&tag<1794.;
  if(wood||column){
    float u=wood?(tag-1808.)/36.:(tag-1712.)/20.;
    vec2 side=normalize(vec2(1.-abs(u-2.),abs(abs(u-1.)-2.)-1.));
    float r=length(N.xz);
    float blend=smoothstep(.172,.721,dot(side,N.xz)/max(.001,r));
    if(blend>.0)N=normalize(mix(N,vec3(side.x*r,N.y,side.y*r),blend));
  }
  if(kind==42.){
    // Soft illumination from the canopy. Never draw a second visible
    // bulb or hard cowl shadow under a nearly four-metre-wide source.
    float fall=drop*scale;
    float along=dot(radius,vec2(aim.y,-aim.x));
    float across=dot(radius,aim.xy);
    float area=along*along+.869*across*across;
    float energy=(1.-smoothstep(.921,3.087,area))*exp(-1.02*area);
    energy*=smoothstep(-.156,.017,fall)*(1.-smoothstep(1.067,1.308,fall));
    if(energy<.001)discard;
    vec3 light=vec3(-radius.x,max(.09,fall),-radius.y);
    float proj=dot(N,light)*inversesqrt(dot(light,light)+.41);
    float diffuse=.315+.739*max(0.,proj);
    vec3 base=clamp(film.rgb,.006,.531);
    vec3 albedo=base*(.714+.191/(.143+dot(base,vec3(.213,.715,.072))));
    float shade=lampVisibility(viewP,-v,N);
    float mask=.651+.349*shade;
    gl_FragColor=vec4(spectrum*mask*energy*diffuse*albedo,1.);
    return;
  }
  if(kind==26.){
    // One short row of paired saloon luminaires. Cut off at the hull,
    // cabin roof and tread so that benches never light the water below.
    float across=dot(v.xz,aim.xy);
    float along=dot(v.xz,vec2(aim.y,-aim.x));
    float cover=1.-smoothstep(aim.w-.514,aim.w-.072,abs(across));
    cover*=1.-smoothstep(.946,2.624,abs(along));
    cover*=smoothstep(-.249,-.073,drop)*(1.-smoothstep(h+.043,h+.179,drop));
    if(cover<.001)discard;
    vec3 off=vec3(aim.x,0.,aim.y)*(aim.w>4.4?.986:.905);
    vec3 a=off-v,b=-off-v;
    float l=max(0.,dot(N,normalize(a))),r=max(0.,dot(N,normalize(b)));
    float direct=(.176+l)/(.947+dot(a,a))+(.176+r)/(.947+dot(b,b));
    float indirect=.066+.154*max(0.,-N.y);
    vec3 lining=clamp(film.rgb,.007,.594);
    vec3 upholstery=mix(lining,sqrt(lining),.326);
    float transmission=lampVisibility(viewP,-v,N);
    vec3 glow=upholstery*(indirect+.81*direct*transmission);
    gl_FragColor=vec4(spectrum*cover*glow,1.);
    return;
  }
  if(kind==21.&&drop<.026){
    // Secondary return from white-painted cargo equipment onto the
    // underside of the boom and the service galleries above it.
    float dist=dot(radius,radius)+drop*drop/(h*h);
    float mask=(1.-smoothstep(.014,.211,dist))*(1.-smoothstep(.327,.461,-drop/h));
    float faced=max(0.,dot(N,-v*inversesqrt(max(.0001,d2))));
    vec3 steel=clamp(film.rgb,.021,.411);
    vec3 returnLight=steel*(.107+.197*faced)+vec3(.004);
    gl_FragColor=vec4(returnLight*mask*spectrum,1.);
    return;
  }
  #ifdef ENTRY_LIGHTS
    if(kind==38.){
      // Recesses on a stair wall have a narrow optic. The brighter
      // strips under open rails have to span the width of the flight.
      float f=dot(v.xz,aim.xy)/aim.w;
      float side=dot(v.xz,vec2(aim.y,-aim.x))*inversesqrt(aim.w);
      float aperture=smoothstep(-.082,.127,f)*(1.-smoothstep(1.397,2.231,f));
      aperture*=1.-smoothstep(.618,1.287,abs(side));
      aperture*=smoothstep(-.918,-.087,drop)*(1.-smoothstep(.784,1.389,drop));
      if(aperture<.001)discard;
      vec3 lamp=-v*inversesqrt(max(.0001,d2));
      float light=.042+max(0.,dot(N,lamp))*lampVisibility(viewP,-v,N);
      vec3 finish=clamp(film.rgb,.024,.753);
      vec3 reflectance=.768*finish+.375*sqrt(finish);
      gl_FragColor=vec4(spectrum*reflectance*(.724*light*aperture*aim.w*aim.w/(.296+d2)),1.);
      return;
    }
    if(kind==37.){
      // An opal glass sphere radiates above and below the equator,
      // with a small shadow cone behind the cap and stem.
      float k=d2/(h*h);
      float fade=(1.-smoothstep(1.26,3.719,k))*smoothstep(-1.16,-.697,drop/h);
      fade*=1.-smoothstep(1.282,1.531,drop/h);
      if(fade<.001)discard;
      vec3 L=-v*inversesqrt(max(.0001,d2));
      float stem=1.-.68*smoothstep(.898,.999,L.y);
      float leaf=1.-step(.011,abs(film.a-.6875));
      float direct=max(0.,dot(N,L))+.267*leaf*max(0.,-dot(N,L));
      float flux=aim.w*aim.w*28./(.311+d2);
      float shadow=lampVisibility(viewP,-v,N);
      vec3 surface=clamp(film.rgb,.009,.637);
      vec3 bounce=(.795*surface+.303*sqrt(surface))*(.091+direct*shadow);
      gl_FragColor=vec4(spectrum*(stem*flux*fade)*bounce,1.);
      return;
    }
    if(kind==36.){
      // Frosted vertical panes, a dark bottom cap and a shallow upper
      // hood. The pointed doorway and the stone behind the mount take
      // the near-wall light. The opposite side of the wall stays dark.
      float f=dot(v.xz,aim.xy);
      float mask=smoothstep(-.493,-.238,f)*(1.-smoothstep(6.01,16.32,d2));
      mask*=smoothstep(-2.934,-1.946,drop)*(1.-smoothstep(2.469,3.162,drop));
      if(mask<.001)discard;
      vec3 a=vec3(0.,.137,0.)-v,b=vec3(0.,-.137,0.)-v;
      float dA=dot(a,a),dB=dot(b,b);
      vec3 A=a*inversesqrt(max(.0001,dA)),B=b*inversesqrt(max(.0001,dB));
      float l=max(0.,dot(N,A))/(.323+dA);
      float r=max(0.,dot(N,B))/(.323+dB);
      float shade=1.-.77*smoothstep(.812,.998,.5*abs(A.y+B.y));
      float direct=.237*(l+r)*shade*lampVisibility(viewP,-v,N);
      float returnLight=.083/(1.26+d2);
      vec3 stone=clamp(film.rgb,.006,.679);
      float tone=dot(stone,vec3(.213,.715,.072));
      stone*=.592+.267/(.181+tone);
      vec3 bounce=(direct+returnLight)*stone;
      gl_FragColor=vec4(spectrum*mask*bounce,1.);
      return;
    }
    if(kind==32.){
      vec2 t=vec2(aim.y,-aim.x);
      float x=dot(v.xz,t),f=dot(v.xz,aim.xy);
      float arch=abs(x)-${shelterLens.x};
      float mask=smoothstep(-.152,-.072,drop)*(1.-smoothstep(h+.109,h+.457,drop));
      mask*=smoothstep(-.655*aim.w-.871,-.562*aim.w,f);
      mask*=1.-smoothstep(1.762,2.936,length(vec2(x,max(0.,f-.078))));
      if(mask<.001)discard;
      // Two finite line emitters. Closest points approximate the local
      // solid angle with soft edges over each half of the bench.
      float reach=${shelterLens.w*.5},bay=${shelterLens.x};
      vec3 along=vec3(t.x,0.,t.y);
      vec3 a=along*(clamp(x+bay,-reach,reach)-bay)-v;
      vec3 b=along*(clamp(x-bay,-reach,reach)+bay)-v;
      float left=max(0.,dot(N,a))*inversesqrt(max(.0001,dot(a,a)));
      float right=max(0.,dot(N,b))*inversesqrt(max(.0001,dot(b,b)));
      float direct=left/(1.379+dot(a,a))+right/(1.379+dot(b,b));
      direct*=.546*lampVisibility(viewP,-v,N)*smoothstep(-.269,.427,drop);
      float bounce=.018+.052*max(0.,-N.y);
      vec3 material=clamp(film.rgb,.009,.634);
      material+=.155*sqrt(material);
      // Shade only the physical underside of the diffusers. Their light
      // is depth tested by construction, with no separate billboard.
      float edge=min(reach-abs(arch),${shelterLens.d*.5}-abs(f));
      float lens=smoothstep(-.003,.003,edge)*(1.-smoothstep(.006,.014,abs(drop)));
      lens*=smoothstep(.381,.827,-N.y);
      gl_FragColor=vec4(spectrum*mask*(material*(bounce+direct)+1.572*lens),1.);
      return;
    }
    if(kind==27.||kind==41.){
      // Enclosed platforms receive light back from the broad concrete
      // floor, walls and soffit. Keep that return below the upper deck.
      float across=abs(dot(radius,aim.xy));
      float along=abs(dot(radius,vec2(aim.y,-aim.x)));
      // On a ramp the low screen lights graze along the route. Throw
      // the lobe lengthwise to overlap halfway to the next fixture.
      bool low=kind==41.;
      float mask=1.-smoothstep(.51,1.514,along*(low?.485:1.));
      mask*=smoothstep(-.451,-.237,drop)*(1.-smoothstep(1.319,1.519,drop/h));
      mask*=1.-smoothstep(1.954,2.304,across);
      if(mask<.001)discard;
      vec3 L=-v*inversesqrt(max(.0001,d2));
      float nl=max(0.,dot(N,L));
      float spread=d2/(h*h);
      if(low){
        spread-=.641*along*along;
        nl=mix(nl,max(0.,N.y),min(.682,along*.382));
        mask*=.875*(1.-smoothstep(1.682,2.032,across));
      }
      float direct=(.314+.686*max(.0,L.y))*nl/(.768+spread);
      float floorBounce=.094+.083*max(0.,-N.y);
      float spill=.591+.409/(1.+1.21*across*across);
      vec3 concrete=clamp(film.rgb,.004,.684);
      float luma=dot(concrete,vec3(.213,.715,.072));
      concrete*=.777+.236/(.154+luma);
      float chroma=max(concrete.r,max(concrete.g,concrete.b))-min(concrete.r,min(concrete.g,concrete.b));
      float grey=(1.-smoothstep(.021,.117,luma))*(1.-smoothstep(.016,.052,chroma));
      concrete=mix(concrete,vec3(.108,.105,.103),grey*.434);
      // A sheltered drop-off lane can receive almost exclusively warm
      // fill from timber soffits. Recover the neutral, dark aggregate
      // for direct light, preserving bright traffic markings.
      if(abs(film.a-.3125)<.012&&N.y>.714){
        float dark=1.-smoothstep(.083,.19,luma);
        float tone=max(.038,dot(concrete,vec3(.213,.715,.072)));
        concrete=mix(concrete,vec3(tone)*vec3(.982,1.,1.012),dark*.816);
      }
      vec3 point=cameraPosition+viewDelta;
      vec2 coord=point.xz+point.y*vec2(.671,.903);
      float fine=1.-smoothstep(5.,24.,z);
      float grain=.083*(rainNoise(coord*1.564)-.5);
      grain+=fine*(.124*(rainNoise(coord*11.81)-.5)+.356*(rainNoise(coord*74.3)-.5));
      float shadow=lampVisibility(viewP,-v,N);
      vec3 shade=concrete*(.611*direct*shadow+floorBounce*spill)*(1.+grain);
      gl_FragColor=vec4(spectrum*shade*mask,1.);
      return;
    }
    if(kind==18.||kind==19.){
      // A porch downlight and a much shorter wall lantern illuminate
      // different parts of the entrance. Keep spill in front of the
      // weatherboards, with a soft limit on the lower stair treads.
      bool wall=kind==19.;
      float f=dot(v.xz,aim.xy);
      float x=dot(v.xz,vec2(aim.y,-aim.x));
      float mask;
      if(wall){
        mask=smoothstep(-.428,-.209,f)*(1.-smoothstep(1.14,2.073,d2));
        mask*=smoothstep(-1.519,-.738,drop);
      }else{
        float arc=x*x*.173+f*f*.078;
        mask=smoothstep(-1.43,-.693,f)*(1.-smoothstep(.497,1.471,arc));
        mask*=smoothstep(-.339,-.074,drop)*(1.-smoothstep(1.135,1.546,drop/h));
      }
      if(mask<.001)discard;
      vec3 L=-v*inversesqrt(max(.0001,d2));
      float lambert=max(0.,dot(N,L));
      float flux;
      if(wall){
        float hood=1.-.587*smoothstep(.436,.983,-L.y);
        flux=1.314*hood/(.124+d2);
      }else{
        float cut=.301+.699*smoothstep(-.084,.619,L.y);
        flux=3.749*cut/(.915+d2);
      }
      vec3 paint=clamp(film.rgb,.008,.789);
      float luma=dot(paint,vec3(.212,.715,.073));
      vec3 albedo=paint*(.792+.276/(.139+luma));
      float shade=lampVisibility(viewP,-v,N);
      float bounce=.039+.073*max(.0,-N.y);
      vec3 returned=(albedo*(lambert*shade+bounce)+.004)*flux;
      gl_FragColor=vec4(spectrum*mask*returned,1.);
      return;
    }
  #endif
  if(kind==16.){
    float x=dot(v.xz,aim.xy),y=dot(v.xz,vec2(aim.y,-aim.x));
    float wrap=smoothstep(-.11,.173,x)*(1.-smoothstep(5.62,6.022,x));
    float fade=1.-smoothstep(1.06,2.85,abs(y));
    float footprint=drop<0.?1.-smoothstep(.73,7.13,abs(x-2.48)):wrap;
    float shade=fade*footprint*(1.-smoothstep(.03,.221,drop-h));
    if(shade<.003)discard;
    if(drop<0.){
      vec3 spill=clamp(film.rgb,.038,.17)*vec3(.36,.206,.338);
      float under=max(0.,.013-.987*N.y);
      float spillWeight=shade*under*(1.-smoothstep(3.84,5.47,-drop));
      gl_FragColor=vec4(spill*spectrum*spillWeight,1.);
      return;
    }
    // Integrate the two halves of the 2.175 m tall diffuser. The far
    // side of the deck receives spill from several adjacent poles.
    vec3 a=normalize(vec3(-v.x,drop-.588,-v.z));
    vec3 b=normalize(vec3(-v.x,drop-1.643,-v.z));
    float lambert=.5*(max(dot(N,a),0.)+max(dot(N,b),0.));
    float falloff=1./(1.+.029*x*x+.269*y*y);
    float deck=smoothstep(.68,.953,N.y);
    vec3 albedo=clamp(film.rgb,.016,.51);
    vec3 resin=mix(albedo,vec3(.339,.079,.161),.872*deck);
    vec2 aggregate=(cameraPosition+viewDelta).xz;
    float fine=1.-smoothstep(7.,34.,z);
    float grain=1.+fine*(.263*(rainNoise(aggregate*14.37)-.5)+.118*(rainNoise(aggregate*1.77)-.5));
    vec3 glow=(resin*.984+vec3(.038,.014,.021))*(.205+.69*lambert)*falloff;
    gl_FragColor=vec4(glow*spectrum*shade*grain*(1.-.316*wetness*deck),1.);
    return;
  }
  vec3 indirect=vec3(0.);
  if(platform&&N.y<.891)
    indirect=deckReturn(radius,drop*scale,N,film.rgb,kind==15.);
  // Soft spill on the underside of the timber or shop canopy, including
  // the patch immediately above a flush strip. The direct lobe still
  // terminates at the aperture and can never illuminate the floor above.
  if(roof&&drop<.026){
    float r2=dot(radius,radius);
    float shade=(1.-smoothstep(.022,.74,r2))*max(0.,-N.y);
    vec3 glow=clamp(film.rgb,.019,.317)*(.151+.28/(1.+11.*r2));
    // A membrane above an arched truss can lift over half a metre
    // above a strip. Feather the last part of its vertical profile.
    if(kind==12.)shade*=smoothstep(-.239,-.162,drop*scale);
    gl_FragColor=vec4(spectrum*(glow*shade+indirect),1.);
    return;
  }
  vec3 L=-v*inversesqrt(max(d2,.0001));
  float nl=dot(N,L);
  bool leaf=abs(film.a-.6875)<.011;
  bool vehicle=abs(film.a-.5625)<.011||abs(film.a-.125)<.011;
  float cutoff=vehicle?-.42:-.04;
  #ifndef PAVING_BOUNCE
    if(!platform&&nl<=cutoff&&!leaf&&!wood&&!column)discard;
  #endif
  vec3 V=-normalize(viewDelta);
  float forward=dot(radius,aim.xy);
  vec3 profile=footprint(kind,h);
  float f=forward-profile.x;
  float u=dot(radius,vec2(aim.y,-aim.x));
  // Cut-off optic, biased across the kerb towards the road, with a
  // longitudinal lobe to meet the next pool of light.
  float dx=profile.y,dz=profile.z;
  float ellipse=dot(vec2(f/dx,u/dz),vec2(f/dx,u/dz));
  float cut=1.-smoothstep(.42,1.31,ellipse);
  float downward=roadLED?smoothstep(.193,.474,L.y):smoothstep(.255,.625,L.y);
  if(platform)downward=kind==12.?smoothstep(.079,.69,L.y):smoothstep(.206,.727,L.y);
  // An elevated road intercepts the beam. Leave room for camber and
  // grade but avoid projecting a second disc onto the street below.
  float vertical=kind==5.?1.-smoothstep(1.131,1.207,drop*scale):
                         1.-smoothstep(1.225,1.51,drop*scale);
  float beam=cut*downward*vertical;
  #ifdef PAVING_BOUNCE
    if(street&&aim.w>0.&&N.y<.854&&cut>.0)
      indirect=pavingBounce(radius,drop*scale,N,film.rgb,cut*aim.w);
  #endif
  if((nl<=cutoff&&!leaf&&!wood&&!column)||beam<.002){
    if(dot(indirect,indirect)<1e-9)discard;
    gl_FragColor=vec4(spectrum*indirect,1.);
    return;
  }
  float wide=kind==5.?.727:kind==6.?.987:kind==4.?.345:kind==7.?.438:kind==2.?.665:1.;
  if(kind>=12.)wide=kind==12.?.673:kind==13.?.637:kind==14.?.324:kind==17.?.568:.791;
  if(kind==20.)wide=.246;
  if(kind==21.)wide=h>24.?.203:.314;
  if(kind==24.)wide=h>8.?.246:.208;
  if(kind==25.)wide=.765*min(1.,4.172/h);
  if(kind==35.)wide=h>14.?1.483:.784;
  if(kind==0.)wide=.841;
  if(kind==12.)wide*=min(1.,3.2/h);
  float batwing=1.+(roadLED?3.418:2.28)*(1.-L.y);
  float range=beam*batwing*wide*min(3.597,h*h/(d2+.137*h*h));
  // The existing camera target is still linear and ungraded. Retain
  // its actual chipseal, painted-line and facade texture. Normalize the
  // broad directional component rather than adding a flat bright disc.
  vec3 base=clamp(film.rgb,vec3(.004),vec3(.711));
  float luma=dot(base,vec3(.213,.715,.072));
  vec3 reflectance=base*(.761+.194/(.216+luma));
  if(kind==25.){
    // Recover some of the neutral concrete under the overhead glazing.
    // Keep the chromatic contrast of yellow tactile strips and markings.
    float chroma=max(base.r,max(base.g,base.b))-min(base.r,min(base.g,base.b));
    float grey=1.-smoothstep(.127,.433,chroma/(.021+luma));
    float floorLight=grey*smoothstep(.69,.977,N.y)*(1.-smoothstep(.137,.363,luma));
    reflectance=mix(reflectance,vec3(.142,.143,.145),(h>4.?.193:.397)*floorLight);
  }
  float road=1.-step(.014,abs(film.a-.3125));
  float slab=1.-step(.014,abs(film.a-.375));
  float sealed=max(road,slab*.75);
  if(roadLED){
    // A slight indirect floor on asphalt retains its visible blue-grey
    // aggregate as direct moon shadows pass through a pool of light.
    float paving=sealed*smoothstep(.59,.91,N.y);
    float stone=1.-smoothstep(.072,.181,luma);
    vec3 aggregate=mix(vec3(.043,.045,.048),reflectance,.681);
    reflectance=mix(reflectance,aggregate,paving*stone);
    reflectance*=1.-.137*smoothstep(.126,.53,luma)*(1.-paving);
  }
  float wet=wetness*sealed;
  float shadow=lampVisibility(viewP,-v,N);
  #if LAMP_SHADOWS > 0
    shadow=contactOcclusion(v,leaf&&nl<0.?-N:N,abs(nl),h,aim.xy,shadow);
  #endif
  vec3 bounce=vec3(.014*(1.-.78*smoothstep(0.,.41,nl)));
  // Depth normals switch facets over shallow creases in a car door.
  // Taper indirect light through that transition instead of cutting a
  // constant white contribution at the edge of the direct lamp beam.
  if(vehicle)bounce*=smoothstep(cutoff,.042,nl)*(.37+1.04*sqrt(reflectance));
  vec3 light=(reflectance*(.958-.437*wet)*max(nl,0.)+bounce)*range;
  if(wood||column){
    // A broad, weak return from nearby pavement avoids a hard black
    // cutoff at grazing incidence on a round stem or column.
    float face=max(0.,nl);
    vec3 grain=wood?.638*reflectance+.121*sqrt(reflectance):reflectance;
    float shine=pow(max(0.,dot(N,lampHalfVector(L,V))),wood?16.:26.);
    float gloss=face*(.003+.021*wetness)*shine*(wood?.693:1.);
    indirect+=range*grain*(.022-.009*N.y);
    light=range*(grain*(.875*face+.034)+gloss);
  }else if(leaf){
    // A lamp behind a crown still transmits through its thin leaves.
    // Keep the strongest forward lobe on a single leaf, using the
    // existing depth maps to shadow the layers beneath it.
    float face=max(nl,0.),back=max(-nl,0.);
    float through=pow(max(0.,dot(-L,V)),3.);
    vec3 tissue=reflectance*vec3(.914,1.056,.487);
    vec3 sheen=lampHalfVector(L,V);
    float glint=pow(max(0.,dot(N,sheen)),mix(17.,41.,wetness));
    glint*=face*(.042+.096*wetness)*(1.-smoothstep(14.,48.,z));
    float scatter=.104+.086*through;
    vec3 lamina=reflectance*(.893*face+scatter)+tissue*back*(.262+.428*through);
    light=range*(lamina+glint+.003);
  }else if(vehicle){
    // Thin colourless clear coat above the body pigment. Use a broad
    // lobe for a finite LED head, including a wider base on dry paint.
    float body=film.a>.3?1.:.504;
    vec3 H=lampHalfVector(L,V);
    float nv=clamp(dot(N,V),.0,1.),nh=max(dot(N,H),0.);
    float vh=clamp(dot(V,H),0.,1.);
    float a=mix(.198,.133,wetness);
    float b=1.+nh*nh*(a*a-1.);
    float D=a*a/max(.00018,3.14159*b*b);
    float G=1./(4.*(nv*(1.-a)+a));
    float F=.039+.961*pow(1.-vh,5.);
    float gloss=min(.597,D*G*F)*smoothstep(.0,.216,nl);
    gloss*=body*(1.-smoothstep(37.,97.,z));
    light=light*(1.-.281*body)+range*gloss;
  }
  if(kind==21.)light/=1.+.844*light;
  if(lampRelief>.5&&road>.5&&N.y>.832&&z<62.&&weatheredAsphalt(kind)){
    vec2 metric=vec2(${home.x},${home.z})+survey*(cameraPosition+viewDelta).xz;
    vec3 detail=textureGrad(lampChips,metric/4.65,dX/4.65,dY/4.65).rgb*2.-1.;
    float chips=textureGrad(lampStone,metric*.534,dX*.534,dY*.534).g;
    float exposed=smoothstep(.034,.151,chips);
    float close=(1.-smoothstep(27.,62.,z))*(1.-.737*wet);
    float paint=smoothstep(.089,.247,luma);
    vec2 slope=transpose(survey)*detail.xy/max(.42,detail.z);
    vec3 coarse=normalize(N+vec3(slope.x,0.,slope.y)*mix(.532,.276,paint));
    float lightDelta=clamp(dot(coarse-N,L),-.324,.324);
    vec3 grain=reflectance*lightDelta+reflectance*((exposed-.431)*.221*max(.171,nl));
    light+=range*close*(1.-.43*paint)*grain;
    // A weak, broad specular return survives on dry sealed aggregate.
    // Contrast increases at a grazing view, with no water-like mirror.
    vec3 halfWay=lampHalfVector(L,V);
    float nh=max(0.,dot(coarse,halfWay));
    float nv=clamp(dot(coarse,V),0.,1.);
    float polish=pow(nh,14.73)*(.0061+.0164*pow(1.-nv,3.));
    light+=range*close*polish*(.413+.842*exposed);
    light=max(light,vec3(.0));
  }
  if(wet>.007&&N.y>.801){
    vec3 surface=cameraPosition+viewDelta;
    float lake=wetPile(surface,N);
    float fine=1.-smoothstep(23.,143.,z);
    vec2 r=surface.xz*4.8;
    vec2 noise=vec2(rainNoise(r),rainNoise(r.yx+18.6))-.5;
    vec3 normal=normalize(N+vec3(noise.x,0.,noise.y)*fine*(.097-.074*lake));
    vec3 H=lampHalfVector(L,V);
    float nh=max(0.,dot(normal,H)),hv=max(0.,dot(H,V));
    float a=mix(.219,.047,lake);
    float a2=a*a+.00041*(1.-fine);
    float b=nh*nh*(a2-1.)+1.;
    float D=a2/max(.000004,3.141593*b*b);
    float nv=abs(dot(normal,V));
    float G=1./max(.14,4.*(nv*(1.-a)+a));
    float F=.032+.968*pow(1.-min(1.,hv),5.);
    light+=vec3(1.)*min(4.32,D*G*F*wet*range*.334);
  }
  gl_FragColor=vec4(spectrum*(light*shadow+indirect),1.);
}
`

// Integrate the visible part of a downlight through the humid air. The
// finite lobe is a tapered ellipsoid in the optic's own axes. A closed
// integral avoids marching samples and the associated noise in motion.
const medium=`
flat varying vec3 radius;
flat varying float offset;
`
export const scatterVertex=optics+sources+beam+medium+contactVertex+`
void main(){
  vec3 v=fixture.xyz-cameraPosition;
  float d=length(v);
  if(d>191.){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  #if LAMP_SHADOWS > 0
    contactLens(fixture.xyz,d);
  #endif
  float kind=direction.z;
  radius=vec3(.873,.697,1.123);
  if(kind==2.||kind==15.)radius.xz*=.79;
  if(kind==6.)radius.xz=vec2(1.046);
  offset=kind==6.?0.:.151;
  vec3 p=fixture.xyz;
  p.y+=fixture.w*((position.y*2.+1.)*radius.y-.704);
  p.xz+=fixture.w*(direction.xy*(offset+1.088*position.x*radius.x)+
               vec2(-direction.y,direction.x)*1.088*position.z*radius.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  float flood=kind==6.?.599:kind==2.||kind==15.?.587:kind==5.?.731:1.;
  float density=max(.0,mistDensity-.000127)+.000376*rainLevel;
  float scatter=min(.137,density*fixture.w)*.116;
  float fade=(1.-smoothstep(104.,191.,d))*exp(-mistDensity*d*.796);
  spectrum=lampColour(kind,direction.w)*fade*flood*scatter;
  emitter=fixture;
  aim=direction;
}
`
export const scatterFragment=optics+beam+medium+contactFragment+`
void main(){
  vec2 uv=gl_FragCoord.xy/lampSize;
  vec3 ray=lampRay(uv);
  vec3 local=cameraPosition-emitter.xyz;
  float h=emitter.w;
  // Use the closest point on the ray as parameter zero. The squared
  // distance from the lens now has no linear term, even for a low view.
  vec3 axis=vec3(aim.x,0.,aim.y);
  vec3 width=vec3(-aim.y,0.,aim.x);
  mat3 optic=mat3(axis,vec3(0.,1.,0.),width);
  vec3 origin=transpose(optic)*local/h;
  float lengthRay=length(ray);
  vec3 V=transpose(optic)*transpose(mat3(viewMatrix))*ray/lengthRay;
  float zero=-dot(origin,V);
  vec3 q=origin+zero*V;
  vec3 a=V/radius,b=(q-vec3(offset,-.704,0.))/radius;
  float A=dot(a,a),B=dot(a,b),C=dot(b,b);
  float discriminant=B*B+A*(1.-C);
  if(discriminant<=0.)discard;
  float root=sqrt(discriminant);
  float lo=max(-zero,(-B-root)/A);
  float hi=min(lampZ(uv)*lengthRay/h-zero,(-B+root)/A);
  if(hi<=lo)discard;
  // Integral of (1 - A t^2 - 2 B t - C)/(t^2 + r^2). The softening
  // radius keeps the finite aperture well behaved at grazing incidence.
  float r2=dot(q,q)+.0054;
  float r=sqrt(r2);
  float kernel=(atan(hi/r)-atan(lo/r))/r;
  float total=(1.-C+A*r2)*kernel-B*log((r2+hi*hi)/(r2+lo*lo))-A*(hi-lo);
  float mid=.51*clamp(0.,lo,hi)+.245*(lo+hi);
  float mu=-mid*inversesqrt(r2+mid*mid);
  float g=.39+.151*rainLevel;
  float phase=(1.-g*g)*pow(1.+g*g-2.*g*mu,-1.5);
  float weight=1.;
  #if LAMP_SHADOWS > 0
    // A representative shadow test stops the glow beneath a canopy.
    weight=contactOcclusion(optic*(q+V*mid)*h,vec3(0.),1.,h,aim.xy,1.);
  #endif
  gl_FragColor=vec4(spectrum*weight*phase*clamp(total,0.,12.),0.);
}
`

const apertures=sources+marineProfile+`
float lensDensity(float a,float b,float mist,float rain){
  return meanDroplets(marineLayer(mist,rain),max(-2.,a+${home.alt}),max(-2.,b+${home.alt}));
}
float lampLimit(float kind){
  if(kind==42.)return 0.;
  float radius=kind==8.?14600.:kind==12.?814.:lampRange.y;
  if(kind==11.||kind>=21.&&kind<=24.)radius=max(radius,${portReach}.);
  return radius;
}
float lensRadius(float kind){
  float r=kind==5.?.167:kind==7.?.195:kind==11.?.343:kind==12.?.16:kind>=8.?.118:.124;
  if(kind>=21.)r=kind==21.?.248:kind==22.?.144:.097;
  if(kind==25.)r=direction.w*.167;
  if(kind>=28.&&kind<=31.)r=kind==30.?.081:.063;
  if(kind==33.||kind==34.)r=.067;
  if(kind==35.)r=fixture.w>14.?.396:.223;
  return r;
}
float luminousIntensity(float kind,vec3 fromCamera,float range){
  float below=fromCamera.y;
  // At short range archBeacon and archSign already resolve the actual
  // fittings. Transition only the subpixel image to a soft optical spot.
  if(kind==33.||kind==34.)return smoothstep(31.,113.,range)*(kind==33.?.426:.318);
  if(kind==35.){
    float side=smoothstep(-.381,.574,-dot(fromCamera.xz,direction.xy));
    return smoothstep(71.,246.,range)*(.083+.286*side)*(.617+.383*smoothstep(-.36,.273,below));
  }
  if(kind>=28.&&kind<=31.){
    // Maritime NZ Part 22.21. A 225 degree white masthead sector,
    // split into red and green sidelights, and the white stern sector
    // aft. Soften the boundary by about a degree for smooth motion.
    vec2 ray=-fromCamera.xz/max(.00001,length(fromCamera.xz));
    float forward=dot(ray,direction.xy);
    float starboard=dot(ray,vec2(-direction.y,direction.x));
    float ahead=smoothstep(-.399,-.366,forward);
    float side=kind==29.?starboard:-starboard;
    float arc=kind==30.?ahead:kind==31.?1.-ahead:ahead*smoothstep(-.028,-.007,side);
    float vertical=1.-.972*smoothstep(.131,.674,abs(below));
    return arc*vertical*(kind==30.?1.:.811);
  }
  float scatter=.043+.32*smoothstep(-.068,.031,below);
  float direct=smoothstep(-.019,.29,below);
  float energy=scatter+direct*.983;
  // The mast cowls direct flux down onto the wharf. At the very low
  // angle seen from across the harbour, only a narrow spill remains.
  if(kind==11.)energy=smoothstep(.037,.753,-dot(fromCamera.xz,direction.xy))
                        *(.274+.726*smoothstep(-.018,.236,below));
  else if(kind==21.||kind==22.){
    float side=smoothstep(-.206,.549,-dot(fromCamera.xz,direction.xy));
    energy=(.317+.683*side)*(.383+.617*smoothstep(-.019,.286,below));
  }else if(kind==23.)energy=.842;
  else if(kind==24.)energy=.347+.26*smoothstep(.03,.34,below);
  else if(kind==25.)energy*=.467;
  else if(kind>=7.&&kind<12.)energy=kind==7.?.731:1.;
  else if(kind==12.)energy*=.662;
  if(kind<4.||kind==5.){
    // From across a valley the luminous pavement and air immediately
    // under a cowl merge with the aperture. Favour the open street side
    // and taper this contribution when looking steeply down from above.
    float lowAngle=1.-smoothstep(.127,.732,abs(below));
    float openSide=smoothstep(-.42,.65,-dot(fromCamera.xz,direction.xy));
    float spill=kind==0.?.123:kind==1.?.201:kind==2.?.076:kind==5.?.199:.256;
    float outputScale=(.651+.463*openSide)*(.729+.527*direction.w);
    energy+=lowAngle*spill*outputScale*smoothstep(117.,634.,range);
  }
  return energy;
}
`

const brightness=`
float lensGain(float kind,float radiusPx){
  float strength=min(1.,pow(max(.001,radiusPx*1.87),1.22));
  if(kind>=8.&&kind<=11.)strength=max(strength,.075);
  if(kind==11.)strength*=.57;
  if(kind==21.)strength*=.862;
  if(kind==22.)strength*=.539;
  if(kind==23.)strength=max(strength,.034);
  if(kind>=28.&&kind<=31.)strength=max(strength,kind==30.?.071:.048);
  if(kind==33.||kind==34.)strength=max(strength,.021);
  return strength;
}
`

// The reflected eye sees the same intensity profile as the viewer,
// projected into its own pixel grid. This Gaussian is energy-stable
// across pixel boundaries. The water shader handles the wave slopes,
// haze, roughness and Fresnel response after resolving these sources.
const reflected=`
flat varying vec3 radiance;
varying vec2 dist;
`
export const mirrorVertex=apertures+brightness+reflected+`
uniform vec2 reflectionSize;
uniform float lampPower;
uniform vec3 sceneGrade;
uniform float mistDensity;
uniform float rainLevel;
uniform float reflectionPlane;
void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  float kind=direction.z;
  if(kind==4.||kind==6.||kind==16.||kind==20.||kind==26.)return;
  vec3 p=fixture.xyz-vec3(0.,.036,0.);
  vec4 clip=projectionMatrix*(viewMatrix*vec4(p,1.));
  if(clip.w<=.13||any(greaterThan(abs(clip.xy),vec2(1.1*clip.w))))return;
  float radius=lampLimit(kind),d=distance(cameraPosition,p);
  if(d>=radius)return;
  float px=.5*reflectionSize.y*projectionMatrix[1][1]*lensRadius(kind)/clip.w;
  float sigma=sqrt(.398+.207*px*px);
  float power=lensGain(kind,px)*luminousIntensity(kind,(p-cameraPosition)/d,d);
  // Extinction on just the leg between the lens and the water, before
  // a bright source spreads into sky texels in the reflected mip. The
  // atmosphere pass integrates the return leg from water to observer.
  float leg=d*clamp((p.y-reflectionPlane)/max(.001,p.y-cameraPosition.y),0.,1.);
  float fog=lensDensity(p.y,reflectionPlane,mistDensity,rainLevel);
  power*=lampPower*(1.-smoothstep(.707*radius,radius,d))*exp(-mistDensity*leg*fog);
  if(power<.0005)return;
  radiance=lampColour(kind,direction.w)*(power*10.78)/max(sceneGrade,vec3(.009));
  dist=position.xy*6.;
  gl_Position=clip;
  gl_Position.xy+=dist*sigma*2.*clip.w/reflectionSize;
}
`
export const mirrorFragment=reflected+`
void main(){
  float r=dot(dist,dist);
  if(r>8.19)discard;
  gl_FragColor=vec4(radiance*exp(-.5*r),0.);
}
`

const glare=`
flat varying vec4 centre;
flat varying vec3 colour;
flat varying vec4 lens;
flat varying vec4 image;
varying vec2 delta;
`

export const bulbVertex=optics+apertures+glare+`
float visibleSpot(vec2 spot,float z,float tolerance){
  return smoothstep(-tolerance*1.73,-tolerance*.54,lampZ(spot)-z);
}
void main(){
  float kind=direction.z;
  vec4 pos=viewMatrix*vec4(fixture.xyz,1.);
  float z=-pos.z;
  float d=length(pos.xyz);
  float radius=lampLimit(kind);
  vec4 clipPos=projectionMatrix*pos;
  gl_Position=vec4(2.,2.,2.,1.);
  if(kind==16.){
    float reach=min(717.,.265*lampRange.x);
    if(d>=reach)return;
    // Actual inclined panel, in metres. A narrow margin contains the
    // diffuser glow. Perspective interpolation also works alongside it.
    delta=vec2(position.x*.562,position.y*2.634-1.0875);
    vec3 p=fixture.xyz;
    p.y+=delta.y;
    p.xz+=vec2(direction.y,-direction.x)*delta.x-direction.xy*.021*delta.y;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    lens=vec4(direction.xy,kind,z);
    colour=pathLED()*(1.-smoothstep(reach*.734,reach,d))*exp(-mistDensity*d*.41);
    return;
  }
  if(z<=lampClip.x||d>=radius||kind==6.||kind==4.||kind==20.||kind==26.)return;
  vec2 uv=.5+.5*clipPos.xy/clipPos.w;
  // Include the finite luminous aperture in the projected point-spread
  // function. The minimum width is measured in final image pixels.
  float focus=.5*lampSize.y/lampLens.y;
  float k=focus/z;
  float r=lensRadius(kind);
  float radiusPx=k*r;
  float spot=clamp(radiusPx*.82,.694,2.5);
  float extent=5.66*spot+max(3.86*radiusPx,focus*mix(.0061,.023,1.-smoothstep(7.,165.,d)));
  if(any(greaterThan(abs(uv-.5),.5+extent/lampSize)))return;
  float pixelZ=z*z*.0000000874/lampClip.x;
  float bias=(kind==7.||kind==11.?.309:.079)+pixelZ;
  if(kind==21.||kind==22.)bias+=.174;
  if(kind==33.||kind==34.)bias+=.193;
  if(kind==35.)bias+=.398;
  float visibility=visibleSpot(uv,z,bias);
  vec2 stepPx=min(vec2(.008),vec2(max(.46,radiusPx*.486))/lampSize);
  vec2 a=vec2(stepPx.x,0.),b=vec2(0.,stepPx.y);
  visibility=.39*visibility+.1525*(visibleSpot(uv+a,z,bias)+visibleSpot(uv-a,z,bias)+
                  visibleSpot(uv+b,z,bias)+visibleSpot(uv-b,z,bias));
  if(visibility<.003)return;
  vec3 fromCamera=normalize(fixture.xyz-cameraPosition);
  float energy=luminousIntensity(kind,fromCamera,d);
  float optical=exp(-mistDensity*d*.87*lensDensity(cameraPosition.y,fixture.y,mistDensity,rainLevel));
  float fade=1.-smoothstep(.707*radius,radius,d);
  vec3 rgb=lampColour(kind,direction.w);
  colour=rgb*(visibility*energy*optical*fade);
  centre=fixture;
  if(kind==25.)centre.w=direction.w;
  lens=vec4(direction.xy,kind,z);
  image=vec4(spot,radiusPx,bias,extent);
  delta=position.xy*2.*extent;
  gl_Position=clipPos;
  gl_Position.xy+=delta*2.*gl_Position.w/lampSize;
}
`
export const bulbFragment=optics+brightness+glare+`
void main(){
  vec2 uv=gl_FragCoord.xy/lampSize;
  float z=lens.w;
  float kind=lens.z;
  if(kind==16.){
    float at=1./gl_FragCoord.w;
    float penumbra=.019+at*at*.000000081/lampClip.x;
    float visible=smoothstep(-1.7*penumbra,-.09*penumbra,lampZ(uv)-at);
    vec2 width=max(vec2(.0001),.515*fwidth(delta));
    vec2 q=vec2(delta.x,delta.y+1.0875),size=vec2(.051,1.0875);
    vec2 cover=max(vec2(0.),min(size,q+width)-max(-size,q-width))/(2.*width);
    float dist=length(max(vec2(0.),abs(q)-size));
    float blur=(1.-smoothstep(.0,.227,dist))*.039;
    gl_FragColor=vec4(colour*visible*(4.167*cover.x*cover.y+blur),1.);
    return;
  }
  float spot=image.x;
  float radiusPx=image.y;
  float dd=dot(delta,delta);
  float blurred=1.-smoothstep(.63,2.01,radiusPx);
  float size=mix(spot,.715,blurred);
  float core=exp(-.712*dd/(size*size));
  float strength=lensGain(kind,radiusPx);
  float ink=11.5*strength*core;
  float stop=lampZ(uv);
  float hidden=1.-smoothstep(-image.z*1.18,-image.z*.7,stop-z);
  if(blurred<.999){
    vec3 D=transpose(mat3(viewMatrix))*lampRay(uv);
    vec3 q=centre.xyz-cameraPosition;
    float physical=0.;
    if(kind<7.||kind>=12.&&kind<28.&&kind!=23.){
      float den=max(D.y,.00002);
      float t=q.y/den;
      vec2 v=D.xz*t-q.xz;
      vec2 pos=vec2(dot(v,vec2(lens.y,-lens.x)),dot(v,lens.xy));
      vec2 halfSize=kind==5.?vec2(.138,.368):centre.w>9.?vec2(.136,.21):vec2(.105,.164);
      if(kind==12.)halfSize=vec2(.54,.052);
      if(kind==21.)halfSize=vec2(.254,.19);
      if(kind==22.)halfSize=vec2(.193,.098);
      if(kind==25.)halfSize=vec2(centre.w*.5,.069);
      vec2 a=halfSize-abs(pos);
      float edge=kind==13.?.101-length(pos):min(a.x,a.y);
      float pixel=max(.001,z*(2.*lampLens.y/lampSize.y));
      float soft=pixel*(.65+.146/max(.06,normalize(D).y));
      physical=15.2*smoothstep(-soft,soft,edge)*smoothstep(.0,.04,q.y)*
               smoothstep(-.11,-.006,stop-t);
    }else{
      float bound=dd/(radiusPx*radiusPx);
      physical=8.2*(1.-smoothstep(.51,1.16,bound));
    }
    ink=mix(physical,ink,blurred);
  }
  float r=dd/(2.62+.223*radiusPx*radiusPx);
  float spill=(.588/(1.+r*1.146)+.047/(1.+r*.067));
  float rough=.354+.791*smoothstep(.04,1.54,radiusPx)+.573*rainLevel;
  // A narrow optical streak aligned to the image sensor broadens
  // gradually around a bright lens. Its falloff is continuous in size.
  vec2 q=abs(delta)/max(spot,.693);
  float streak=.036*exp(-.31*q.x-.711*q.y*q.y);
  float halo=(spill+streak)*rough*max(.031,strength);
  if(kind<4.||kind==5.)halo*=1.+1.09*smoothstep(231.,1011.,z);
  if(kind==25.)halo*=.167;
  // Taper the scattering lobe to zero well inside the proxy quad.
  float taper=1.-smoothstep(.022,.991,dd/(image.w*image.w));
  vec3 glare=colour*(ink*(1.-hidden)+halo*taper);
  gl_FragColor=vec4(glare,1.);
}
`
