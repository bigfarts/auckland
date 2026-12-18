import * as T from '../../vendor/three/three.module.js'
import {wovenPanel,blueGlass} from './station-screen-material.js'
import {castSurface} from './station-cast.js'
import {paintStencils} from './station-signs.js'
import {stationIllumination} from './station-lighting.js'

// UV is in platform metres. Both the dot spacing and the raised bars
// remain the same width around a bend, independent of the deck width.
const surfaceUV=`
varying vec2 platformUV;
`
const markings=`
float stripe(float d,float width){
  float aa=max(.00045,.61*fwidth(d));
  return 1.-smoothstep(width-aa,width+aa,abs(d));
}
`
const deckColour=`
  vec2 P=platformUV;
  float d=P.y;
  float along=P.x;
  vec3 asphalt=texture2D(map,P*vec2(.264,.207)).rgb;
  float grit=dot(asphalt,vec3(.284,.569,.147));
  float weather=clamp(1.21*(grit-.172),-.263,.296);
  vec2 broad=vec2(.039*along+.012*d,.127*d-.013*along);
  float stains=texture2D(map,broad).g;
  float crumbs=texture2D(map,P*vec2(1.087,.81)).b;
  float pool=texture2D(map,broad*.59+.21).r;
  diffuseColor.rgb*=asphalt*mix(1.04,1.69,stains)*clamp(.834+.553*crumbs,.805,1.41);
  diffuseColor.rgb*=mix(.844,1.125,smoothstep(.242,.68,pool));
  float join=stripe((fract((along+.11)/4.42+.5)-.5)*4.42,.0047);
  #ifdef STATION_PAVERS
    vec2 seam=abs(fract(P/vec2(.81,.604)+.5)-.5)*vec2(.81,.604);
    join=max(stripe(seam.x,.0036),stripe(seam.y,.0036));
    diffuseColor.rgb=vec3(.207,.223,.225)*(.634+.58*grit+.32*stains+.11*pool);
  #endif
  float kerb=1.-smoothstep(.167,.173,d);
  float white=stripe(d-.078,.0635);
  vec3 paint=vec3(.792,.794,.746)*clamp(.846+weather,.478,1.26);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.317,.302,.269)*(.821+weather),kerb*.73);
  diffuseColor.rgb=mix(diffuseColor.rgb,paint,white);
  diffuseColor.rgb*=1.-join*mix(.147,.66,kerb);

  // Warning dots, resting in a dark bed. Filter the pattern to its
  // coverage fraction before the camera reaches Nyquist.
  float pitch=.052;
  float band=stripe(d-.648,.208);
  vec2 tile=vec2(along,d-.440)/pitch;
  vec2 pin=fract(tile)-.5;
  float fade=smoothstep(.134,.915,length(fwidth(tile)));
  float aa=clamp(.423*length(fwidth(tile)),.016,.491);
  float radial=length(pin);
  float rim=1.-smoothstep(.361-aa,.361+aa,radial);
  float dotTop=1.-smoothstep(.276-aa,.276+aa,radial);
  float coverage=mix(.594*rim+.406*dotTop,.318,fade);
  float glint=(rim-dotTop)*dot(pin,vec2(-.24,1.29))*(1.-fade);
  vec2 offset=pin-vec2(.042,.077);
  float shadow=1.-smoothstep(.373-aa,.373+aa,length(offset));
  diffuseColor.rgb*=1.-band*(.08+.29*shadow*(1.-fade));
  vec3 gold=vec3(.911,.526,.074)*(.859+weather*.56);
  diffuseColor.rgb=mix(diffuseColor.rgb,gold*(1.+glint),coverage*band);
  float run=fract(along/.283);
  float lanes=stripe(d-1.934,.121);
  float bars=stripe((fract((d-1.934)/.06)-.5)*.06,.0166);
  float chain=stripe((run-.5)*.283,.125);
  diffuseColor.rgb=mix(diffuseColor.rgb,gold,lanes*bars*chain*.938);
  diffuseColor.rgb*=1.-.55*stripe(d-.168,.0038);
`
const deckNormal=`
  vec3 uAxis=dFdx(-vViewPosition)*dFdy(P).y-dFdy(-vViewPosition)*dFdx(P).y;
  vec3 vAxis=dFdy(-vViewPosition)*dFdx(P).x-dFdx(-vViewPosition)*dFdy(P).x;
  float areaSign=sign(dFdx(P).x*dFdy(P).y-dFdy(P).x*dFdx(P).y);
  float bevelWeight=(rim-dotTop)*band*(1.-fade)*1.48*areaSign;
  normal=normalize(normal+bevelWeight*(
    uAxis*inversesqrt(max(1e-15,dot(uAxis,uAxis)))*pin.x+
    vAxis*inversesqrt(max(1e-15,dot(vAxis,vAxis)))*pin.y));
`

// Indoor geometry is shielded from sun and the moving outdoor probe.
// A continuous low-intensity fill supports the pools of direct light
// below each luminaire. Specular glints follow the eye in the same
// reference frame as the outdoor reflections.
// Underground lighting is already compensated for sceneGrade.
// Meter its final brightness. Refine the polished-floor tag only past
// the platform edge, preserving the existing reflection boundary.
const interior=`
  vec3 railN=transpose(mat3(viewMatrix))*normal;
  vec3 railEye=transpose(mat3(viewMatrix))*normalize(vViewPosition);
  vec3 pos=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
  vec3 response=stationShade(pos,railN,railEye,diffuseColor.rgb);
  vec3 ray=reflect(-railEye,railN);
  float spec=pow(max(0.,dot(ray,normalize(vec3(.14,.99,-.28)))),32.);
  response+=vec3(.033,.031,.026)*spec;
  outgoingLight=(response+reflectedLight.indirectSpecular*.034)/max(sceneGrade,vec3(.012));
`

const terrazzo=`
  vec2 P=platformUV;
  float d=P.y,u=P.x;
  vec3 chip=texture2D(map,vec2(u*.93,d*1.27)).rgb;
  vec3 tint=texture2D(map,vec2(u*.096,d*.27)).rgb;
  float baseGrain=dot(chip,vec3(.16,.58,.26));
  float fleck=smoothstep(.39,.68,baseGrain)-smoothstep(.73,.821,baseGrain);
  vec2 seams=abs(fract(P/vec2(1.226,.613)+.5)-.5)*vec2(1.226,.613);
  float grout=max(stripe(seams.x,.0023),stripe(seams.y,.0023));
  #ifdef MANUKAU
    vec3 stone=vec3(.194,.211,.221)*(.791+.393*baseGrain+.248*tint.b);
    stone=mix(stone,vec3(.736,.747,.739)*(.88+.192*baseGrain),stripe(d-.174,.181));
    vec2 grid=vec2(u,d-.373)/.05;
    float lens=length(fract(grid)-.5);
    float fade=smoothstep(.071,.831,length(fwidth(grid)));
    float aa=clamp(length(fwidth(grid))*.384,.027,.431);
    float rim=1.-smoothstep(.319-aa,.342+aa,lens);
    float pin=1.-smoothstep(.248-aa,.281+aa,lens);
    float studs=mix(.6*rim+.4*pin,.318,fade);
    vec3 gold=vec3(.927,.565,.056)*(.895+.14*baseGrain);
    gold*=.771+.263*studs-.231*(rim-pin)*(1.-fade);
    stone=mix(stone,gold,stripe(d-.674,.3));
  #elif defined(BRITOMART)
    vec3 stone=vec3(.264,.234,.217)*(.61+.74*baseGrain+.21*tint.b);
    float border=stripe(d-.304,.298);
    stone=mix(stone,vec3(.056,.058,.062)*(.87+.26*tint.g),border);
    stone=mix(stone,vec3(.907,.456,.021),stripe(d-.41,.132));
    vec2 grid=vec2(u,d-.552)/.047;
    float lens=length(fract(grid)-.5);
    float fade=smoothstep(.09,.72,length(fwidth(grid)));
    float pin=mix(1.-smoothstep(.27,.358,lens),.319,fade)*stripe(d-.767,.19);
    stone=mix(stone,vec3(.671,.663,.593),pin*.895);
  #else
    vec3 stone=vec3(.635,.612,.566)*(.737+.291*baseGrain+.23*tint.g);
    stone=mix(stone,vec3(.124,.133,.141)*(.917+.26*baseGrain),stripe(d-.196,.202));
    stone=mix(stone,vec3(.977,.634,.026),stripe(d-.463,.073));
    vec2 grid=vec2(u,d-.549)/.048;
    float lens=length(fract(grid)-.5);
    float fade=smoothstep(.093,.89,length(fwidth(grid)));
    float pin=mix(1.-smoothstep(.24,.337,lens),.286,fade)*stripe(d-.746,.192);
    stone=mix(stone,vec3(.217,.237,.243),pin*.805);
  #endif
  diffuseColor.rgb=stone*(1.-grout*.378+.081*fleck);
`
const polished=`
  vec3 grad=dFdx(-vViewPosition)*dFdy(P).y-dFdy(-vViewPosition)*dFdx(P).y;
  vec3 U=grad*inversesqrt(max(1e-15,dot(grad,grad)))*sign(dFdx(P).x*dFdy(P).y-dFdx(P).y*dFdy(P).x);
  vec3 R=reflect(-normalize(vViewPosition),normal);
  float reflected=P.x+dot(U,R)*5.12/max(.073,ray.y);
  float glare=pow(max(0.,.5+.5*cos(reflected*1.01345)),6.);
  float distanceFade=1.-smoothstep(11.,42.,length(vViewPosition));
  vec3 wash=vec3(.222,.219,.216)*(.36+.64*glare);
  #ifdef BRITOMART
    wash+=vec3(.016,.032,.285)*pow(max(0.,sin(reflected*.419+.1)),3.);
    response*=.932+.129*cos(P.x*.515);
  #else
    response*=.983+.076*cos(P.x*1.053);
  #endif
  response+=wash*distanceFade*(.034+.038*pow(1.-railEye.y,2.));
  outgoingLight=response/max(sceneGrade,vec3(.012));
`

function platformMaterial(mat,indoor,pavers=false){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.878,
    map:mat.road.map,normalMap:mat.road.normalMap,normalScale:new T.Vector2(.327,.327)})
  if(indoor)m.normalScale.set(.044,.044)
  if(indoor==='britomart')m.defines={BRITOMART:1}
  if(indoor==='manukau')m.defines={MANUKAU:1}
  if(pavers)m.defines={STATION_PAVERS:1}
  m.customProgramCacheKey=()=>indoor==='manukau'?'MIT stone':pavers?'Manukau pavers':indoor==='britomart'?'Britomart stone':indoor?'Inside platform':'Platform asphalt'
  m.onBeforeCompile=s=>{
    s.vertexShader=surfaceUV+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nplatformUV=uv;')
    s.fragmentShader=surfaceUV+markings+(indoor?stationIllumination:'')+s.fragmentShader
      .replace('#include <map_fragment>','')
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(indoor?terrazzo:deckColour))
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(indoor?'':deckNormal))
      .replace('#include <opaque_fragment>',indoor?interior+polished+'#include <opaque_fragment>\ngl_FragColor.a=d>.972 ? .27734375 : .6171875;':
        'outgoingLight+=diffuseColor.rgb*vec3(.19,.227,.261);\n#include <opaque_fragment>\ngl_FragColor.a=.3125;')
  }
  return m
}

function inside(aggregate){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.688,side:T.DoubleSide,
    ...(aggregate?{map:aggregate.map,normalMap:aggregate.normalMap,
      normalScale:new T.Vector2(.251,.251),color:new T.Color(1.462,1.587,1.751)}:{})})
  m.customProgramCacheKey=()=>aggregate?'Lined station':'Station hall'
  m.onBeforeCompile=s=>{
    s.fragmentShader=stationIllumination+s.fragmentShader.replace('#include <opaque_fragment>',
      interior+'#include <opaque_fragment>\ngl_FragColor.a=.6171875;')
  }
  return m
}

// Perforated timber ceiling at the MIT atrium. Alternate the fine
// veneer direction across a repeated diamond, filtering the holes to
// an average tone when the viewer reaches the street.
function campusLining(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.749,side:T.DoubleSide})
  m.customProgramCacheKey=()=> 'MIT perforated panels'
  m.onBeforeCompile=s=>{
    s.vertexShader=surfaceUV+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nplatformUV=uv;')
    s.fragmentShader=surfaceUV+markings+stationIllumination+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 wood=platformUV;
        vec2 panel=wood/vec2(.654,1.158);
        vec2 q=abs(fract(panel)-.5);
        float k=q.x+q.y;
        float mask=step(.5,k);
        float joint=stripe(k-.5,.029);
        float seam=max(stripe(q.x-.5,.006),stripe(q.y-.5,.003));
        vec2 dotGrid=wood*vec2(74.,61.);
        float aa=min(.384,.446*length(fwidth(dotGrid)));
        float fade=smoothstep(.14,.38,aa);
        float hole=1.-smoothstep(.243-aa,.277+aa,length(fract(dotGrid)-.5));
        float grain=.5+.5*sin(wood.x*231.+wood.y*7.21+sin(wood.y*.653)*2.4);
        vec3 maple=vec3(.86,.723,.583);
        vec3 oak=vec3(.471,.307,.173);
        diffuseColor.rgb=mix(oak,maple,joint*.813+.117*mask);
        diffuseColor.rgb*=1.-seam*.396-.467*mix(hole,.219,fade)-grain*.087*(1.-fade);
      `).replace('#include <opaque_fragment>',interior+'#include <opaque_fragment>\ngl_FragColor.a=.6171875;')
  }
  return m
}
function windScreen(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.118,metalness:.193,
    transparent:true,depthWrite:false,side:T.DoubleSide,envMapIntensity:.961})
  m.forceSinglePass=true
  m.customProgramCacheKey=()=> 'Station windscreens'
  m.onBeforeCompile=s=>{
    s.vertexShader=surfaceUV+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nplatformUV=uv;')
    s.fragmentShader=surfaceUV+s.fragmentShader.replace('#include <opaque_fragment>',`
      // Acid-etched concentric arcs and a fine privacy frit near the foot.
      vec2 P=platformUV;
      float panel=mod(floor(P.x/.556),2.);
      vec2 uv=vec2(mod(P.x,.556),mod(P.y+panel*.388,.864));
      uv.x=mix(uv.x,.556-uv.x,panel);
      float arc=length(uv-vec2(.0,.037));
      float dist=abs((fract(arc/.087+.5)-.5)*.087);
      float aa=max(.00072,.63*length(fwidth(uv)));
      float etch=(1.-smoothstep(.0048-aa,.0048+aa,dist))*(1.-smoothstep(.616,.619,arc));
      float coat=1.-smoothstep(.265,.347,P.y);
      vec2 pt=fract(64.*P)-.5;
      float frit=coat*mix(1.-smoothstep(.31,.42,length(pt)),.421,smoothstep(.12,.71,64.*aa));
      float ink=clamp(etch*(1.-smoothstep(.015,.082,aa))+frit,.0,1.);
      vec3 n=normalize(normal),eye=normalize(vViewPosition);
      float fresnel=pow(1.-abs(dot(n,eye)),3.);
      outgoingLight=mix(outgoingLight*1.19,vec3(.877,.909,.858),.571*ink);
      diffuseColor.a=.154+.33*fresnel+ink*.532;
      #include <opaque_fragment>
    `)
  }
  return m
}

// Lamella finishes on station roofs. UV coordinates are physical metres
// along a panel and across adjacent boards. The same spacing continues
// around the curved roof and over separately streamed structural bays.
function lining(){
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
    roughness:.618,metalness:.023,envMapIntensity:.632})
  m.customProgramCacheKey=()=> 'Station timber slats'
  m.onBeforeCompile=s=>{
    s.vertexShader=surfaceUV+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nplatformUV=uv;')
    s.fragmentShader=surfaceUV+markings+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 wood=platformUV;
      float across=wood.y/.168;
      float board=floor(across);
      float width=fract(across);
      float rand=fract(sin(board+1.78)*1819.241);
      float distanceToSeam=.168*(width-.5);
      float line=abs(distanceToSeam);
      float groove=stripe(.084-line,.0032);
      float edge=stripe(line-.078,.0019);
      float factor=1.-smoothstep(.114,1.335,fwidth(across));
      float boardTint=.857+.277*rand;
      float wave=sin(68.*width+rand*91.+.53*sin(wood.x*1.47+rand*8.));
      float grain=sin(183.*width+19.*rand+wave+.753*sin(wood.x*.78));
      float detail=(.053*wave+.047*grain)*(1.-smoothstep(.006,.08,fwidth(across)));
      float change=boardTint*(1.+detail)*(.993-.881*groove+.155*edge);
      diffuseColor.rgb*=mix(.971,change,factor);
    `)
  }
  return m
}
function cascade(mat){
  const stone=new T.MeshStandardMaterial({vertexColors:true,map:mat.aggregate.map,
    normalMap:mat.aggregate.normalMap,normalScale:new T.Vector2(.176,.087),
    roughness:.235,metalness:.331,envMapIntensity:1.23})
  stone.customProgramCacheKey=()=> 'Maungawhau basalt water curtain'
  stone.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
    s.fragmentShader='uniform float weatherTime;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 flowUv=vMapUv*vec2(1.576,.114);
        vec3 grit=texture2D(map,vMapUv).rgb;
        vec3 run=texture2D(map,flowUv+vec2(.0,weatherTime*.239)).rgb;
        vec3 rill=texture2D(map,flowUv*vec2(2.349,.814)+vec2(.137,weatherTime*.397)).rgb;
        diffuseColor.rgb*=.793+.761*grit+.272*run;
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor*=.431+.887*run.g;
      `)
      .replace('#include <opaque_fragment>',`
        outgoingLight+=vec3(.093,.123,.154)*(.31+.951*run.g+.362*rill.r);
        #include <opaque_fragment>
      `)
  }
  return stone
}

// Back-lit PTFE. UV counts complete panels so each welded seam crosses
// a physical arch. The reverse face admits light from above the canopy.
function sail(mat){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.customProgramCacheKey=()=> 'Tensioned station membrane'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
    s.vertexShader=surfaceUV+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      platformUV=uv;
    `)
    s.fragmentShader='uniform vec3 sceneGrade;\nuniform float nightLevel;\n'+surfaceUV+markings+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 cloth=fract(platformUV+.5)-.5;
        float seam=max(stripe(cloth.x,.0062),stripe(cloth.y,.005));
        float weld=stripe(abs(cloth.x)-.0057,.0011);
        float rib=stripe(abs(cloth.y)-.131,.0018);
        float detail=1.-smoothstep(.001,.006,length(fwidth(platformUV)));
        vec2 weave=platformUV*vec2(2791.,2413.);
        float threads=sin(weave.x)*sin(weave.y);
        float wear=(.58+.42*sin(platformUV.x*18.+cos(platformUV.y*8.)));
        diffuseColor.rgb*=1.-seam*.141+weld*.109-rib*.067+threads*.072*detail;
        diffuseColor.rgb*=1.-wear*smoothstep(.398,.50,abs(cloth.y))*.062;
      `)
      .replace('#include <opaque_fragment>',`
        if(!gl_FrontFacing){
          float sky=.088;
          #if NUM_DIR_LIGHTS > 0
            sky+=.131*max(0.,-dot(normal,directionalLights[0].direction));
          #endif
          // One concealed projector on every second bow. Its beam
          // spreads along the arch and across the welded centre seam.
          vec2 q=cloth*vec2(4.371,1.35)+vec2(.0,.117);
          float glow=exp(-dot(q,q));
          float spill=.5+.5*cos(6.283185*cloth.x);
          float bow=1.-smoothstep(.007,.055,abs(cloth.x-.013));
          float bar=1.-smoothstep(.0,.021,abs(cloth.y-.341));
          float mask=(1.-.287*bow)*(1.-.294*bar);
          float energy=.042+.063*spill+.637*glow*mask;
          vec3 tube=energy*vec3(1.,.831,.416)*smoothstep(.184,.695,nightLevel);
          outgoingLight+=diffuseColor.rgb*(vec3(sky)+tube/max(sceneGrade,vec3(.01)));
        }
        #include <opaque_fragment>
        if(!gl_FrontFacing)gl_FragColor.a=.625;
      `)
  }
  return m
}

// A single continuous field of lozenge pavers crosses the angular
// Panmure concourse. Both halves of a joint use the same local UVs.
function basalt(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.538,
    map:mat.aggregate.map,normalMap:mat.aggregate.normalMap,normalScale:new T.Vector2(.108,.108)})
  m.customProgramCacheKey=()=> 'Panmure basalt flags'
  m.onBeforeCompile=s=>{
    s.vertexShader=surfaceUV+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nplatformUV=uv;')
    s.fragmentShader=surfaceUV+markings+s.fragmentShader.replace('#include <map_fragment>','')
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p=platformUV*vec2(.87,1.87);
        vec2 flag=p.x+vec2(p.y,-p.y);
        vec2 tile=floor(flag),join=fract(flag);
        float seam=min(min(join.x,1.-join.x),min(join.y,1.-join.y));
        float depth=1.-.61*stripe(seam,.0074)+.214*stripe(seam-.012,.004);
        float grain=texture2D(map,platformUV*.263).r;
        float wear=texture2D(map,platformUV*1.167).g;
        float key=fract(sin(dot(tile,vec2(178.12,173.13)))*1701.3);
        diffuseColor.rgb*=depth*(.861+.312*key)*(.74+.687*grain+.169*wear);
      `)
  }
  return m
}

// Two-colour chevrons in the raised approach tables. Model the
// brick bond in metres so every streamed block meets on a joint.
function entryPaving(mat){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.671,
    map:mat.aggregate.map,normalMap:mat.aggregate.normalMap,normalScale:new T.Vector2(.108,.108)})
  m.customProgramCacheKey=()=> 'Station approach bricks'
  m.onBeforeCompile=s=>{
    s.vertexShader=surfaceUV+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nplatformUV=uv;')
    s.fragmentShader=surfaceUV+markings+s.fragmentShader.replace('#include <map_fragment>','')
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p=(platformUV.x+vec2(platformUV.y,-platformUV.y))*vec2(6.31,3.16);
        p.y+=.5*mod(floor(p.x),2.);
        vec2 tile=floor(p);
        vec2 join=abs(fract(p)-.5);
        float stepX=.5+abs(mod(tile.x+11.,22.)-11.);
        float band=mod(floor(.5*stepX)+tile.y,11.);
        float key=fract(sin(dot(tile,vec2(51.214,67.112)))*1738.7);
        float mortar=1.-.78*stripe(.5-join.x,.023)-.3*stripe(.5-join.y,.012);
        float fade=smoothstep(.1,1.7,length(fwidth(p)));
        float grain=texture2D(map,platformUV*.847).r;
        // Charcoal chevrons cross a red clay field with fewer buff
        // bricks. Vary shade independently of which clay was selected.
        float mottled=fract(key*17.53);
        vec3 buff=diffuseColor.rgb*vec3(.761,.824,.757);
        vec3 brick=band<3.?vec3(.037,.038,.044):key<.597?vec3(.246,.065,.036):buff;
        diffuseColor.rgb=mix(brick,vec3(.217,.101,.057),fade)*mix(.785+.32*mottled,.946,fade)
          *max(.2,mix(mortar,.913,fade))*(.775+.848*grain);
      `)
  }
  return m
}

function perforated(){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,depthWrite:false})
  m.customProgramCacheKey=()=> 'Pedestrian bridge perforated guard'
  m.onBeforeCompile=s=>{
    s.vertexShader=surfaceUV+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      platformUV=uv;
    `)
    s.fragmentShader=surfaceUV+markings+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 pattern=platformUV*vec2(38.,47.);
      pattern.x+=.5*mod(floor(pattern.y),2.);
      float wave=.5+.5*sin(platformUV.x*3.17-5.411*platformUV.y);
      float rad=.241+.188*wave;
      float aa=max(.01,.423*length(fwidth(pattern)));
      float open=1.-smoothstep(rad-aa,rad+aa,length(fract(pattern)-.5));
      open=mix(open,3.14159*rad*rad,smoothstep(.181,.691,aa));
      float rail=stripe(platformUV.y-1.077,.051);
      diffuseColor.rgb*=.91-.417*rail;
      diffuseColor.a*=mix(1.-open,1.,rail);
    `)
  }
  return m
}

// A woven field of circular perforations on the warm metal bridge
// screens. This map is shared by colour and depth passes, so the sun
// also leaves broken bands on the floor. Generate it only on demand.
function perforatedCopper(){
  const canvas=document.createElement('canvas')
  const w=768,h=384
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  c.fillStyle='#fff';c.fillRect(0,0,w,h)
  c.globalCompositeOperation='destination-out'
  for(let j=0;j<64;j++){
    c.beginPath()
    for(let i=0;i<128;i++){
      const x=i*6+1.5+3*(j%2),z=j*6+3,t=x/w*Math.PI*2,v=z/h
      const bend=.97*Math.sin(t+v*1.86)+.62*Math.sin(2*t-5*v)
      const rib=Math.cos(6*t+5.22*bend+v*22.63)
      const radius=rib>.822?1.083:2.51+.289*Math.sin(3*t+3*v)
      c.moveTo(x+radius,z)
      c.arc(x,z,radius,0,Math.PI*2)
    }
    c.fill()
  }
  const map=new T.CanvasTexture(canvas)
  map.wrapS=T.RepeatWrapping
  map.anisotropy=6
  const m=new T.MeshPhongMaterial({map,vertexColors:true,side:T.DoubleSide,transparent:true,
    depthWrite:false,alphaTest:.174,specular:0x574336,shininess:29})
  m.forceSinglePass=true
  return m
}

export function stationMaterials(mat){
  mat.stationCast=castSurface(mat)
  mat.stationWireMesh=wovenPanel()
  mat.stationFrit=blueGlass()
  mat.stationBasalt=basalt(mat)
  mat.stationBrick=entryPaving(mat)
  mat.stationMesh=perforated()
  mat.stationSail=sail(mat)
  mat.stationCascade=cascade(mat)
  mat.stationTimber=lining()
  mat.stationDeck=platformMaterial(mat,false)
  mat.stationPavers=platformMaterial(mat,false,true)
  mat.subwayDeck=platformMaterial(mat,true)
  mat.mitFloor=platformMaterial(mat,'manukau')
  mat.britomartDeck=platformMaterial(mat,'britomart')
  mat.stationInside=inside()
  mat.stationStone=inside(mat.aggregate)
  mat.stationLining=campusLining()
  mat.stationGlass=windScreen()
  const glow=mat.stationLight=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  glow.customProgramCacheKey=()=> 'Station luminaire'
  glow.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
    s.fragmentShader='uniform vec3 sceneGrade;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight=outgoingLight*vec3(2.84,2.894,2.77)/max(sceneGrade,vec3(.01));
      #include <opaque_fragment>
      gl_FragColor.a=.625;
    `)
  }
  if(typeof document==='undefined')return
  let copper
  Object.defineProperty(mat,'stationCopper',{enumerable:true,get:()=>copper??=perforatedCopper()})
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=512
  paintStencils(canvas.getContext('2d'))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  mat.stationMark=new T.MeshStandardMaterial({map,alphaTest:.37,roughness:.814,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
}
