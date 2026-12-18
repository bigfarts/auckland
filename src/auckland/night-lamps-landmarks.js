// The illuminated surfaces must be present in the reflection camera,
// including the parts of the steel hidden behind the span from the street.
// Keep the extra radiance in the same HDR domain as the daylight materials.
// The city and harbour passes apply their atmospheric grades afterwards.
function illuminate(m,name,profile,eveningOnly=false){
  const hook=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+' lights '+name
  m.onBeforeCompile=(s,r)=>{
    hook.call(m,s,r)
    if(!s.uniforms.nightLevel||!s.uniforms.sceneGrade)return
    s.uniforms.fixtureNight=s.uniforms.nightLevel
    if(eveningOnly)s.uniforms.fixtureHours=s.uniforms.localHours||{value:0}
    s.uniforms.fixtureGrade=s.uniforms.sceneGrade
    const local='varying vec3 fixturePoint; varying vec3 fixtureAxis;\n'
    s.vertexShader=local+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      fixturePoint=position;
      fixtureAxis=normal;`)
    // Evening accents fade up towards the end of civil twilight and
    // close at midnight in Auckland local time. At dawn and after hours,
    // the crossing keeps only its roadway and navigational lights.
    const period=eveningOnly?'smoothstep(.842,.99,fixtureNight)*step(12.,fixtureHours)*(1.-smoothstep(23.93,24.,fixtureHours))'
      :'smoothstep(.312,.951,fixtureNight)'
    const clock=eveningOnly?'uniform float fixtureHours;\n':''
    s.fragmentShader=local+clock+'uniform float fixtureNight; uniform vec3 fixtureGrade;\n'+profile+s.fragmentShader
      .replace('#include <opaque_fragment>',`
        float accent=0.;
        float power=${period};
        if(power>0.){
          vec3 beam=fixtureLight(fixturePoint,fixtureAxis,diffuseColor.rgb);
          accent=power*max(max(beam.r,beam.g),beam.b);
          outgoingLight+=beam*power/max(fixtureGrade,vec3(.009));
        }
        #include <opaque_fragment>
        // Keep the diffuse street pass from lighting luminous material
        // a second time. Leave wet asphalt and dry barriers untouched.
        if(accent>.013)gl_FragColor.a=.625;`)
  }
}

// Representative non-event neutral white, without a programmed show.
// The fitted curves below follow harbour.js in local span coordinates,
// independent of both the camera and the currently loaded road tiles.
const steel=`
vec3 fixtureLight(vec3 q,vec3 n,vec3 albedo){
  float s=-q.z,r=abs(q.x);
  float d=abs(s-792.10);
  float level=d<122.?46.26-.05*d*d/244.:43.21-.05*(d-122.);
  float y=q.y-level+.0163*r;
  float fall=64.463-.000642*d*d-q.y;
  float face=n.x*sign(q.x);
  float radial=max(face,0.);
  float outward=.076+.924*radial;
  float textureGain=clamp(albedo.g*6.89,.17,1.26);
  vec3 waterline=mix(vec3(.681,.713,.742),vec3(.732,.706,.658),smoothstep(90.,1190.,s));
  vec3 ice=vec3(.686,.746,.831);
  // The cap rail sits above the web of the arch. Illuminate the outer
  // face and the cross braces behind it, leaving the traffic side dark.
  float upright=1.-smoothstep(.38,.67,abs(r-7.365));
  float arc=1.-smoothstep(193.1,195.1,d);
  float cap=1.-smoothstep(.161,.353,abs(fall-.059));
  float rim=smoothstep(.34,.416,r-7.365);
  float bay=abs(fract(d/12.19+.5)-.5)*2.;
  float wash=.44+.41*(1.-smoothstep(.025,.192,bay))+.337*smoothstep(.682,.972,bay);
  float glow=.25+.75*smoothstep(.5,3.7,y);
  float side=.052+.948*max(radial,abs(n.z)*.356);
  float web=arc*upright*glow*(1.-smoothstep(-.42,.101,-fall))*smoothstep(-.95,.54,y);
  float lamp=.64+.18*cos(.157*d+.104*y)+.18*cos(.298*d-.174*y);
  vec3 arch=(ice*wash*.246+waterline*.109)*web*textureGain*side*(.42+.89*lamp);
  arch+=vec3(1.047,1.103,1.191)*cap*rim*arc*upright*outward*(.764+.247*wash);

  // Taper the service lights at each abutment. Lamellae painted on the
  // lower brace faces leave darkness between the two banks of steel.
  float run=smoothstep(65.,77.,s)*(1.-smoothstep(1086.,1101.,s));
  float below=1.-smoothstep(-1.64,-.83,y);
  float webSide=smoothstep(3.93,4.72,r)*(1.-smoothstep(7.57,8.46,r));
  float crossbeam=.118+.882*abs(n.x);
  float gleam=.572+.428*cos(.592*s+.543*q.y);
  vec3 lattice=(waterline*(.17+.218*gleam)+ice*(.027+.067*gleam))*textureGain*crossbeam*webSide;
  float brace=smoothstep(14.28,14.98,r)*(1.-smoothstep(15.64,16.33,r));
  lattice+=waterline*(.244+.12*gleam)*brace*crossbeam;
  vec3 girder=waterline*smoothstep(15.77,16.27,r)*(.047+.031*gleam)*outward*textureGain;
  float edge=1.-smoothstep(.068,.168,abs(y+.239));
  float lip=smoothstep(17.274,17.427,r);
  vec3 strip=vec3(.693,.737,.792)*edge*lip*outward;
  return .842*arch+run*(.627*below*(lattice+girder)+strip);
}`

const concrete=`
vec3 fixtureLight(vec3 q,vec3 n,vec3 albedo){
  // The fittings face down from the two ends of each hammerhead. The
  // changing heights match the bearing shelves, not the sloped road.
  float s=-q.z;
  if(s<66.8||s>1096.)return vec3(0.);
  vec2 seat=s<120.?vec2(71.10,6.181):s<220.?vec2(171.65,8.870):
            s<320.?vec2(272.25,13.046):s<440.?vec2(382.08,17.605):
            s<580.?vec2(493.30,23.711):s<790.?vec2(670.18,24.719):
            s<1000.?vec2(914.02,24.719):vec2(1090.90,23.711);
  float offset=abs(s-seat.x),drop=seat.y-q.y;
  if(offset>4.6||drop<-.47)return vec3(0.);
  float cap=smoothstep(2.71,7.71,drop);
  float across=abs(q.x);
  float width=seat.x<80.||seat.x>1000.?13.4:11.38;
  float front=smoothstep(width-6.8,width+1.,across);
  float outer=.063+.937*max(0.,n.x*sign(q.x));
  float sideGlow=outer*(1.-.793*smoothstep(.52,3.7,offset));
  float reach=1./(1.+drop*drop*.0063);
  float textureGain=clamp(albedo.g*4.61,.042,1.12);
  float beam=sideGlow*(.29+.71*cap)+front*.193*abs(n.z);
  vec3 white=vec3(.687,.712,.749);
  float spot=length(vec2(.53*offset,drop-4.172));
  vec3 point=vec3(.425,.413,.381)*(1.-smoothstep(.06,1.32,spot))*sideGlow;
  return textureGain*(point+white*beam*.384*reach)*smoothstep(.51,2.62,q.y);
}
`

export function bridgeLights(m,kind){
  if(kind==='concrete'||kind==='steel')illuminate(m,kind,kind==='steel'?steel:concrete,true)
}

// The standard white lighting scheme of the Sky Tower. Model the
// upward and downward throws separately. The splayed piers and octants
// of the lift shaft intercept the spill from the lower catwalk.
const shaft=`
vec3 fixtureLight(vec3 q,vec3 n,vec3 albedo){
  float h=q.y;
  float r=length(q.xz);
  float facing=dot(n.xz,q.xz)/max(r,.1);
  float outward=.18+.82*max(facing,0.);
  float reflectance=clamp(albedo.g*2.387,.023,1.16);
  float a=atan(q.x,q.z)+.343;
  float flank=.57+.43*cos(a*8.);
  float throwUp=max(h-45.,0.)/47.;
  float throwDown=max(159.-h,0.)/37.;
  float uplight=1./(1.+throwUp*throwUp);
  float downlight=1./(1.+throwDown*throwDown);
  vec3 white=vec3(.813,.91,1.);
  vec3 pearl=vec3(1.,.86,.698);
  float plinth=smoothstep(4.,12.,h)*(1.-smoothstep(37.,46.,h));
  float base=(.069+.253*smoothstep(17.,42.,h))*(.422+.578*flank);
  vec3 flood=pearl*plinth*base;
  float shoulder=smoothstep(43.,48.,h)*(1.-smoothstep(157.7,160.,h));
  flood+=white*shoulder*(.621*uplight+.667*downlight)*
    (1.-.39*flank*smoothstep(.14,.984,max(uplight,downlight)));
  // The lower service drum and radio bell are lit up from their rings.
  float row=.817+.183*cos(a*24.+.51);
  float rings=max(0.,1.-smoothstep(159.,175.,h))*smoothstep(158.56,159.45,h);
  rings+=.68*smoothstep(181.85,182.3,h)*(1.-smoothstep(183.,184.3,h));
  rings+=.848*smoothstep(202.1,202.7,h)*(1.-smoothstep(202.5,216.32,h));
  rings+=1.02*smoothstep(218.9,219.64,h)*(1.-smoothstep(220.6,231.93,h));
  flood+=white*(.847*rings*row+.056*smoothstep(158.,161.,h)*(1.-smoothstep(231.,233.,h)));
  float restaurant=smoothstep(183.85,184.41,h)*(1.-smoothstep(198.6,199.83,h));
  flood+=pearl*.251*restaurant;
  // Individual antenna sections continue to catch faint spill. Leave a
  // gap below the aircraft warning beacon at the tip.
  float mast=smoothstep(231.,233.,h)*(1.-smoothstep(291.,327.,h));
  flood+=white*mast*(.071+.481*exp(-.033*max(0.,h-232.)));
  return flood*reflectance*outward;
}
`
const pod=`
vec3 fixtureLight(vec3 q,vec3 n,vec3 albedo){
  float h=q.y;
  if(h>15.&&h<183.9)return vec3(.007,.014,.021);
  float floorId=h<15.?floor(h/4.15):h<186.9?5.:h<190.6?6.:h<195.16?7.:h<199.1?8.:9.;
  float panes=h>215.?40.:h>183.?64.:40.;
  float u=(atan(q.x,q.z)*.15915494+.5)*panes;
  float id=floor(u)+floorId*73.;
  float variety=fract(sin(id*2.131+7.004)*1384.13);
  float edge=abs(fract(u)-.5);
  float pixel=min(.48,fwidth(u))*.612;
  float frame=1.-smoothstep(.442-pixel,.487+pixel,edge);
  float lit=.218+.782*smoothstep(.06,.48,variety);
  float deck=h>183.9?.645:.191;
  float detail=1.-smoothstep(.3,1.4,fwidth(u));
  vec3 warm=mix(vec3(1.,.492,.198),vec3(1.,.838,.611),variety);
  return deck*mix(vec3(.693,.51,.327),warm*lit*(.31+.69*frame),detail);
}
`
export function towerLights(mat){
  // These materials also serve trees, roofs and signs elsewhere. Scope the
  // shader and its program cache key to the tower's own draw calls.
  const set=Object.create(mat)
  for(const id of ['paint','plaster','metal','podGlass']){
    const source=mat[id],m=set[id]=source.clone()
    m.onBeforeCompile=source.onBeforeCompile
    m.customProgramCacheKey=source.customProgramCacheKey
    illuminate(m,id==='podGlass'?'pod':'tower',id==='podGlass'?pod:shaft)
  }
  return set
}
