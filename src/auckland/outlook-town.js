import * as T from '../../vendor/three/three.module.js'
import {cityFrame,fieldSize,cityShadowUpdate} from './architecture-canyon.js'
import {occupied,skyLobe} from './architecture-light.js'
import {solarLobes,steelLobes} from './architecture-solar.js'
import {roofFilm,roofUniforms} from './architecture-roof-shader.js'
import {broadDaylight} from './outlook-sun.js'
import {oldArtsDial} from './university-clock-dial.js'

// One byte per block. Keep the farther silhouette until the exact street
// mesh is in the scene, including on frames where the visitor outruns a job.
export const occupation=`
uniform sampler2D built;
uniform vec2 firstBlock;
bool resident(vec2 cell){
  vec2 index=cell-firstBlock;
  if(index.x<0.||index.x>=16.||index.y<0.||index.y>=16.)return false;
  return texelFetch(built,ivec2(index),0).r>.5;
}
`
const vertexShader=occupation+`
  attribute vec4 coating;
  attribute vec2 owner;
  varying vec4 surface;
  varying vec2 pane;
  varying vec3 place;
  varying vec2 edge;
  varying float salt;
  varying float tenancyKey;
  varying float range;
  void main(){
    if(resident(owner)){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    surface=vec4(coating.rgb/255.,mod(coating.a,32.));
    edge=coating.a<128.?vec2(-1.):mod(floor(coating.a/vec2(32.,64.)),2.);
    pane=uv/60.;
    salt=fract(dot(owner,vec2(.781751,.362471))+dot(surface.rgb,vec3(5.331,1.9157,2.7361)));
    // Bay counts on the packed facades are integers. The fractional
    // part carries the same lighting seed as the walking windows. Older
    // pages have no key and fall back to the facade palette.
    tenancyKey=floor(salt*59.);
    if(surface.a<17.5&&edge.x>=0.){
      float token=mod(uv.x,60.);
      if(token>.5){
        pane.x=(uv.x-token)/60.;
        tenancyKey=token-1.;
      }
    }
    vec3 p=(modelMatrix*vec4(position,1.)).xyz;
    vec2 d=cameraPosition.xz-p.xz;
    p.y-=min(18.,dot(d,d)*.000000059);
    place=p;
    range=distance(cameraPosition,p);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    // Raised roof signage is drawn in the same batch as the facade. Apply
    // a small depth offset once the extrusion is below depth resolution.
    if(surface.a==21.)gl_Position.z-=gl_Position.w*.00000022*smoothstep(386.,1304.,range);
    // A narrow standing frame can be closer to the glass than one
    // distant depth sample. Only offset these applied metal trims.
    if(surface.a==28.)gl_Position.z-=gl_Position.w*.00000018*smoothstep(221.,796.,range);
  }
`
const fragmentShader=broadDaylight+roofFilm+occupied+skyLobe+solarLobes+steelLobes+oldArtsDial+`
  uniform sampler2D sky;
  uniform vec3 diffuseFlux;
  uniform sampler2D downtown;
  uniform vec4 frame;
  uniform float offset;
  uniform vec3 sunlight;
  varying vec4 surface;
  varying vec2 pane;
  varying vec3 place;
  varying vec2 edge;
  varying float salt;
  varying float tenancyKey;
  varying float range;
  float randomPane(vec2 uv){
    vec3 h=fract(uv.xyx*.1031);
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  // Integrate a repeating interval over a pixel footprint. The upper
  // storeys should keep reflecting the sky even at subpixel bay widths.
  vec2 stripeArea(vec2 p,vec2 width){
    return floor(p)*width+min(fract(p),width);
  }
  vec2 coverage(vec2 width,vec2 centre,vec2 px){
    vec2 x=pane-centre+.5*width;
    return clamp((stripeArea(x+.5*px,width)-stripeArea(x-.5*px,width))/px,0.,1.);
  }
  vec3 skyRadiance(vec3 d,float blur){
    if(weatherMode>.5){
      vec3 current=min(vec3(8.21),exteriorSky(d,blur));
      vec3 ground=mix(vec3(.136,.147,.124),vec3(.037,.102,.127),smoothstep(-.24,-.055,d.y));
      return mix(ground*diffuseFlux,current,smoothstep(-.077,.046,d.y));
    }
    // The horizon and cloud banks come from the same radiance map as the
    // open sky. A facade reflects a much narrower lobe than the sea.
    float elevation=asin(clamp(d.y,.001,.994))*(1.+.219*smoothstep(-.02,.1,d.y));
    vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5+offset,elevation*.31831+.5);
    vec3 light=min(textureLod(sky,uv,blur).rgb,vec3(4.7));
    float blue=smoothstep(.091,.319,(light.b-light.r)/max(.263,light.b));
    light*=mix(vec3(1.451,1.502,1.692),vec3(.541,1.079,1.922),blue*smoothstep(.005,.121,d.y));
    vec3 ground=mix(vec3(.147,.153,.143),vec3(.059,.157,.196),smoothstep(-.21,-.029,d.y));
    return mix(ground,light,smoothstep(-.034,.048,d.y));
  }
  vec2 reflectedBlock(vec2 origin,float y,vec3 ray,float dist){
    vec2 q=origin+ray.xz*(frame.z*dist);
    vec2 h=textureLod(downtown,q,0.).rg*255.;
    float alt=max(3.,y+dist*ray.y);
    // Green is the maximum shadow height behind the intervening block.
    // Blend nearby shaded walls with the progressively bluer long rays.
    float edge=1.04+.027*dist;
    float screen=smoothstep(alt-edge,alt+edge,h.x);
    float shade=smoothstep(alt-.73,alt+4.32,h.y);
    return vec2(screen,screen*(.91-.49*shade));
  }
  // Anti-aliased, aperiodic variation for worn panels and roofing.
  float variation(vec2 p){
    vec2 a=floor(p),b=fract(p);
    b=b*b*(3.-2.*b);
    return mix(mix(randomPane(a),randomPane(a+vec2(1.,0.)),b.x),
      mix(randomPane(a+vec2(0.,1.)),randomPane(a+1.),b.x),b.y);
  }
  // Average over a tenancy, not over each of its narrow mullioned
  // windows. One pixel can span several bays and still show one
  // brightly lit tenant and a dark floor immediately above it.
  vec3 exteriorLamp(float form,float key,vec2 paneWidth,float storeys,float angle){
    bool office=form<5.||form==8.;
    bool apartment=form==5.||form==6.;
    float rangeMix=smoothstep(415.,1960.,range);
    float nearSize=max(paneWidth.x,paneWidth.y);
    if(!office&&!apartment)return tenancy(form,key,pane,nearSize);
    float levels=smoothstep(2.4,8.,storeys);
    float tower=smoothstep(7.,22.,storeys);
    float group=tenantRandom(vec2(12.73,key+.22));
    float width=office?2.+floor(5.*group):2.;
    float occupiedSize=max(paneWidth.y*.699,paneWidth.x/width);
    float footprint=mix(nearSize,occupiedSize,smoothstep(228.,818.,range));
    vec3 light=tenancy(form,key,pane,footprint);
    // Offices use cooler fluorescent or LED strips. Apartments vary
    // more from room to room and have a warmer, dimmer shared lobby.
    float lens=tenantRandom(vec2(key+3.61,27.43));
    float profile=tenantRandom(vec2(key+8.17,floor(pane.y)+7.19));
    vec3 visible=light*sceneGrade;
    float hot=max(visible.r,max(visible.g,visible.b));
    float cool=rangeMix*(office?.51+.437*lens:.218*lens);
    float tint=smoothstep(.204,.86,.611*profile+.497*lens);
    vec3 balance=mix(vec3(1.,.724,.463),vec3(.524,.864,1.142),tint);
    light=mix(visible,hot*balance,cool)/max(sceneGrade,vec3(.009));
    float strip=office?.447+.733*profile+.218*lens:.523+.481*profile;
    float strength=office?1.811+1.431*levels+1.612*tower:1.223+1.003*levels;
    float face=mix(1.,strength*(.263+strip),rangeMix);
    face*=1.-.236*smoothstep(.634,1.941,hot*face);
    return light*face*(1.-.224*angle);
  }
  void main(){
    vec3 norm=cross(dFdx(place),dFdy(place));
    norm*=inversesqrt(max(.00000000001,dot(norm,norm)));
    vec3 eye=normalize(cameraPosition-place);
    vec3 albedo=pow(surface.rgb,vec3(2.2));
    vec2 block=(place.xz-frame.xy)*frame.z;
    bool central=all(greaterThan(block,vec2(.006)))&&all(lessThan(block,vec2(.994)));
    float y=place.y+frame.w;
    float openSun=longShadow(place,norm);
    float ambientLight=1.,canyon=0.;
    if(central){
      vec2 n=norm.xz*frame.z;
      vec2 obstacle=textureLod(downtown,block+n*3.29,0.).rg*255.;
      float shade=smoothstep(y+.82,y+3.6,obstacle.g);
      // The walking shadow map covers near surfaces in much higher detail.
      openSun*=1.-.962*shade*smoothstep(881.,1640.,range);
      // Mean heights in two forward-facing areas approximate the part
      // of the visible sky lost between towers. On upward surfaces the
      // two areas stay centred on the roof and ignore the roof itself.
      vec2 mid=255.*textureLod(downtown,block+n*11.6,2.36).rg;
      vec2 wide=255.*textureLod(downtown,block+n*29.5,3.78).rg;
      canyon=.453*smoothstep(y+.14,y+17.,obstacle.x)+
        .349*smoothstep(y+.18,y+21.,mid.x)+.296*smoothstep(y+.61,y+28.,wide.x);
      ambientLight-=min(.687,.58*canyon+.092*shade);
    }
    float sun=max(0.,dot(sunlight,norm))*openSun;
    vec3 ambient=mix(vec3(.106,.11,.117),vec3(.335,.437,.605),norm.y*.5+.5)*ambientLight*diffuseFlux;
    vec3 direct=sun*vec3(2.224,2.152,1.966)*solarFlux;
    vec3 colour=albedo*(ambient+direct);
    float form=floor(surface.a+.5);
    if(form<17.5){
      bool curtain=form<2.;
      bool apartment=form==5.||form==6.;
      bool domestic=form>=11.&&form<16.;
      bool classic=form==4.||form==8.;
      bool timber=form==11.||form==13.;
      bool metal=form==7.;
      vec2 px=clamp(fwidth(pane),.0006,32.);
      // Solid piers, balcony widths and spandrel depths vary between
      // buildings. Keep their integrated area on long lenses.
      float widthKey=fract(3.173*salt+.313);
      float heightKey=fract(7.587*salt+.241);
      vec2 size=curtain?vec2(.932+.037*widthKey,form<.5?.711+.147*heightKey:.574+.145*heightKey):
        form==2.?vec2(.893+.073*widthKey,.469+.213*heightKey):
        form==3.?vec2(.647+.189*widthKey,.746+.144*heightKey):
        classic?vec2(.528+.063*widthKey,.592+.088*heightKey):
        apartment?(form==5.?vec2(.822+.093*widthKey,.743+.042*heightKey):
            vec2(.633+.101*widthKey,.504+.074*heightKey)):
        metal?vec2(.837,.214):domestic?vec2(timber?.431:.624,.488):vec2(.92,.604);
      float centre=form<.5?.531:apartment?(form==5.?.463:.538):metal?.726:domestic?.489:.529;
      vec2 windowCover=coverage(size,vec2(.5,centre),px);
      float glass=form==10.||form==14.?0.:windowCover.x*windowCover.y;
      float room=randomPane(floor(pane)+salt);
      float cell=randomPane(floor(pane*vec2(.433,.999))+salt);
      float row=randomPane(vec2(floor(pane.y),salt));
      float roomDetail=1.-smoothstep(.386,1.71,max(px.x,px.y));
      float rowDetail=1.-smoothstep(.442,1.914,px.y);
      room=mix(.52,room,roomDetail);
      float rowVariation=(row-.5)*rowDetail;
      float stack=(randomPane(vec2(floor(pane.x*.311),salt))-.5)*(1.-smoothstep(.77,3.14,px.x));
      // Small deviations of neighbouring insulated panes change the
      // reflected patch of sky. Most variation follows the floor stack,
      // leaving contiguous groups of windows at similar brightness.
      float tangent=dot(place.xz,vec2(-norm.z,norm.x));
      float sweep=sin(tangent*.137+salt*174.+y*.027);
      float bow=(fract(pane.y)-.5)*roomDetail;
      float bend=sweep*.0078+sin(y*.129+salt*13.)*.0046;
      float tilt=(salt-.5)*.076+.048*rowVariation+.018*(room-.5)+.042*stack-.009*bow;
      // The slight curvature is shared by adjoining glazing modules.
      // The individual deviations belong to their seals and frames.
      bend+=.013*(room-.5)+.021*stack;
      tilt+=.012*sin(tangent*.071+salt*71.1-y*.022);
      vec3 glossy=reflect(-eye,norm);
      glossy+=vec3(-norm.z*bend,tilt+bend*.391,norm.x*bend);
      vec3 env=skyRadiance(glossy,clamp(1.42+1.16*max(px.x,px.y)+salt*.59,1.69,3.68));
      float reflectedWindows=0.;
      float reflectSky=smoothstep(-.041,.013,glossy.y);
      if(central&&!domestic){
        // Trace the reflected skyline through the measured rooftop
        // field. Keep neighbouring glass, longer-range blue haze and
        // the unoccluded sky on the same radiance scale.
        vec2 a=reflectedBlock(block,y,glossy,12.3);
        vec2 b=reflectedBlock(block,y,glossy,26.9);
        vec2 c=reflectedBlock(block,y,glossy,49.8);
        vec2 d=reflectedBlock(block,y,glossy,81.7);
        vec2 e=reflectedBlock(block,y,glossy,128.9);
        float farWall=max(e.x*.722,d.x*.87);
        float wall=max(max(a.x,b.x),max(c.x*.94,farWall));
        float light=max(max(a.y,b.y),max(c.y,max(d.y,e.y)*.76));
        vec3 tint=mix(vec3(.187,.172,.151),vec3(.126,.193,.268),farWall);
        vec3 reflected=tint*(.402+.81*light)*(.697+.446*room+.673*rowVariation);
        env=mix(env,reflected,wall*.986);
        reflectedWindows=wall*(.262+light);
        reflectSky*=1.-.981*wall;
      }
      float fresnel=pow(1.-clamp(dot(norm,eye),0.,1.),4.29);
      float dyed=clamp((surface.b-surface.r+.081)*1.47,0.,1.);
      vec3 tint=curtain?mix(vec3(.094,.129,.137),vec3(.054,.134,.216),dyed):
        mix(vec3(.072,.099,.123),vec3(.128,.172,.217),salt);
      if(curtain)tint*=.539+surface.rgb/(.163+dot(surface.rgb,vec3(.584,.782,.48)));
      float intensity=max(.274,.758+.322*room+.661*rowVariation+.545*stack)*(curtain?1.223:.648);
      vec3 glazing=env*(tint+vec3(.51,.54,.584)*fresnel)*intensity;
      // The deeply shaded spandrels stay opaque. The taller tilted panes
      // and light-coloured frames see the sky even near the horizon.
      float low=twilightResponse*ambientLight;
      float rise=smoothstep(-.024,.033,glossy.y);
      float skyWindow=reflectSky*rise*(.34+.751*heightKey);
      glazing*=1.+low*skyWindow*(curtain?1.041:.612);
      float street=low*(1.-reflectSky)*(domestic?.482:.796);
      glazing+=diffuseFlux*tint*street*(.077+.537*room+.167*rowVariation);
      float closed=smoothstep(.695,.909,cell)*(.077+.923*roomDetail);
      vec3 blind=mix(vec3(.125,.111,.097),vec3(.177,.184,.176),heightKey);
      glazing+=vec3(.002,.004,.006)+closed*blind*(.104+.427*sun);
      // A few rooms are occupied even in the middle of the day.
      float lamps=smoothstep(.938,.998,cell)*smoothstep(.19,.59,room);
      glazing+=vec3(.083,.056,.032)*lamps*(1.-.71*sun)*roomDetail;
      float gloss=clamp(max(px.x,px.y)*.487,.02,.96);
      float seen=openSun*reflectSky*smoothstep(.0,.2,dot(norm,sunVector));
      glazing+=sunnyPane(glossy,dot(norm,eye),gloss,seen)*(curtain?1.229:.848);
      glazing*=1.-.226*canyon;
      if(form==9.)glazing=vec3(.009,.011,.013);
      vec2 edgePixels=max(fwidth(edge),vec2(.000001));
      if(nightLevel>.002&&glass>.001){
        float levels=edge.y<0.?max(3.,pane.y):px.y/edgePixels.y;
        vec3 light=exteriorLamp(form,tenancyKey,px,levels,fresnel);
        float strip=coverage(vec2(.93,.112),vec2(.5,centre+.41*size.y),px).y;
        float clear=1.-closed*.63;
        vec2 blindCut=coverage(vec2(.546,.31),vec2(.31+.41*room,.324),px);
        float desk=blindCut.x*blindCut.y;
        float occupancy=.387+.363*room+.134*row;
        float depth=(occupancy*(1.-.417*desk)+strip*(.537+1.14*stack))*clear;
        if(form==9.)depth=.291+1.491*strip;
        float shadeSide=coverage(vec2(.201,.691),vec2(.187,.38),px).x;
        float shadeOffice=(curtain||form==2.)?.329:.116;
        glazing+=light*depth*(1.-shadeOffice*shadeSide);
        // A reflection only picks up artificial light where the same
        // skyline ray met another facade rather than the sky or water.
        if(reflectedWindows>.01&&form<7.){
          vec2 tile=floor(pane*vec2(.344,1.39)+tilt*11.);
          float source=tenantRandom(tile+vec2(11.42,67.91));
          float area=mix(.082,smoothstep(.727,.997,source),rowDetail);
          vec3 lights=mix(vec3(.151,.089,.042),vec3(.064,.129,.19),salt);
          glazing+=luminous(lights*area*reflectedWindows*(.376+.842*fresnel));
        }
      }
      float cap=0.,corner=0.;
      if(edge.x>=0.){
        vec2 d=vec2(min(edge.x,1.-edge.x),1.-edge.y)*px/edgePixels;
        vec2 width=vec2(form==3.?.137:.091,domestic?.092:.224);
        vec2 trim=clamp(.5+(width-d)/px,0.,1.);
        cap=trim.y;
        corner=trim.x;
      }
      // Spandrels, sills and narrow shaded reveals are separate from
      // mirror glazing. White apartment slabs cast into recessed balconies.
      vec2 sill=coverage(vec2(.051,apartment?.147:.047),vec2(.985,.041),px);
      vec2 reveal=coverage(vec2(.164,apartment?.27:.096),vec2(.145,centre+size.y*.5-.045),px);
      float lit=(apartment?.941:.742)+.164*rowVariation+.135*stack;
      float vertical=smoothstep(3.,81.,y);
      float stripKey=fract(salt*11.731);
      float division=3.+floor(4.*heightKey);
      vec2 shadowEdge=coverage(vec2(.177,.117),vec2(.072,.803),px);
      colour*=lit*(.894+.106*vertical);
      if(curtain){
        colour=mix(.714*colour,.293*glazing,.34);
        colour+=vec3(.106,.121,.122)*(ambient+direct)*sill.x;
      }else if(apartment){
        colour*=1.-.201*reveal.y-.134*reveal.x;
      }else if(classic||form==3.){
        colour*=1.-.39*reveal.y-.19*reveal.x;
        colour+=vec3(.117,.101,.085)*(ambient+direct)*sill.y;
      }
      float revealShade=(1.-.371*reveal.y)*(1.-.129*reveal.x);
      float profile=apartment?(form==5.?.721:.918):curtain?.959:.861;
      float bottom=smoothstep(-.5*px.y,.5*px.y,pane.y);
      colour=mix(colour,glazing*revealShade*profile,glass*bottom);
      if(curtain||form==2.)colour*=1.-.422*sill.y;
      // Deep slab fronts cast a continuous shadow, interrupted by party
      // walls and the opaque glass of the balustrades.
      if(apartment){
        vec2 joint=coverage(vec2(.021,.023),vec2(.5,.662),px);
        float sash=joint.x;
        if(form==5.){
          colour*=1.-.413*shadowEdge.y-.187*shadowEdge.x;
          vec2 guard=coverage(vec2(.881,.289),vec2(.5,.244),px);
          colour=mix(colour,(ambient+direct*.521)*vec3(.138,.184,.189),
            guard.x*guard.y*.429);
          float ledge=coverage(vec2(.932,.082),vec2(.5,.041),px).y;
          colour=mix(colour,(ambient+direct)*albedo*.933,ledge);
          float hand=coverage(vec2(.939,.021),vec2(.5,.393),px).y;
          colour=mix(colour,(ambient+direct)*vec3(.365,.391,.391),hand);
        }else{
          sash+=joint.y;
          vec2 lip=coverage(vec2(size.x+.037,.028),vec2(.5,.259),px);
          colour*=1.-.153*shadowEdge.y-.482*lip.x*lip.y;
        }
        colour*=1.-.548*glass*min(1.,sash);
      }
      if(form<4.){
        // Grouped vertical fins define a larger scale than the panes.
        // Integrate in grouped coordinates to avoid distant moire.
        float width=form==3.?.359:.159;
        float q=(pane.x+stripKey*division)/division,sw=width/ division;
        float dx=px.x/division;
        float finX=(stripeArea(vec2(q+.5*dx),vec2(sw)).x-stripeArea(vec2(q-.5*dx),vec2(sw)).x)/dx;
        float fin=clamp(finX,0.,1.)*(curtain?.572:.841)*step(.249,stripKey);
        vec3 finColour=curtain?mix(albedo,vec3(.49,.511,.539),.437):albedo;
        colour=mix(colour,(ambient+direct)*finColour*.794,fin);
      }
      vec3 frameLight=(ambient+direct)*mix(albedo,vec3(.315,.329,.341),curtain?.47:.172);
      if(apartment)frameLight=(ambient+direct)*mix(albedo,vec3(.718,.698,.654),.557);
      colour=mix(colour,frameLight,max(cap*.86,corner*(curtain?.347:.527)));
      // Folded parapets and end flashings are only a fraction of a pixel
      // on the horizon. Their upward lip reflects the sky at a shallow
      // angle before direct sun reaches the vertical wall below it.
      float facing=dot(norm,sunVector);
      float roll=smoothstep(-.812,.452,facing);
      float lip=max(cap*(.684+.386*widthKey),corner*(.133+.673*roll));
      float silver=low*lip*(.429+.721*heightKey)*(domestic?.521:1.);
      float lightSky=smoothstep(-.096,.714,dot(-eye,sunVector));
      colour+=silver*(vec3(.109,.143,.203)*diffuseFlux+
        discEnergy()*(.269+openSun*(.628+1.873*roll))*lightSky);
      float contact=smoothstep(-.16,domestic?.571:1.17,pane.y);
      colour*=mix(.185,1.,contact);
      if(!domestic){
        float skyAccess=smoothstep(2.,39.,y);
        colour*=.69+.31*skyAccess;
        colour*=1.-.108*canyon;
      }
    }else if(form==19.){
      // Use the same physical pitches and reflectance as the local mesh,
      // including the projected information from the current flight sheet.
      vec2 footprint=fwidth(pane);
      vec2 q=dot(footprint,footprint)>.0000001?pane*.615:place.xz;
      if(edge.x>=0.){
        vec2 u=normalize(pane);
        vec2 plan=roofPosition(place.xz);
        q=vec2(dot(plan,u),dot(plan,vec2(-u.y,u.x)));
      }
      vec3 skin=roofFinish(albedo,place.xz,q,false);
      colour=skin*(ambient+direct);
      vec3 ray=reflect(-eye,norm);
      float lobe=max(0.,dot(ray,sunlight));
      // The calibrated panorama has no analytic solar term. Dynamic
      // daylight already integrates it over the standing seam below.
      if(weatherMode<.5){
        float section=variation(q*vec2(.066,.123)+salt*13.193);
        colour+=vec3(.129,.124,.119)*solarFlux*sun*pow(lobe,21.)*(.49+section);
      }
      float band=sheetJoin(q.x/.762,.077,max(.0003,fwidth(q.x)/.762));
      float ridge=sheetJoin(q.y/7.196,.036,max(.0003,fwidth(q.y)/7.196));
      float gloss=.437+.313*smoothstep(.757,.994,lobe);
      colour+=enamelGlint(norm,eye,albedo,q,max(band,ridge),1.,openSun,ambientLight)*mix(gloss,1.,twilightResponse);
    }else if(form==22.){
      // Board-formed concrete. Staining follows both the pour heights
      // and long drainage streaks from the weathered roof edges.
      vec2 q=vec2(dot(place.xz,vec2(-norm.z,norm.x)),place.y);
      float vertical=randomPane(vec2(floor(q.x*.798),1.));
      float joint=randomPane(floor(q*vec2(.281,.742)));
      colour*=.707+.234*vertical+.175*joint;
    }else if(form==23.){
      vec2 q=vec2(dot(place.xz,vec2(-norm.z,norm.x)),place.y);
      float detail=1.-smoothstep(.092,1.14,fwidth(q.y));
      vec2 screen=mat2(.81,.59,-.59,.81)*q*vec2(2.71,4.51);
      float tile=randomPane(floor(screen));
      colour*=1.11+detail*(tile-.413)*1.47;
      colour+=vec3(.112,.099,.086)*detail*smoothstep(.713,.991,tile);
    }else if(form==25.){
      vec3 ray=reflect(-eye,norm);
      float lobe=pow(max(0.,dot(ray,sunlight)),16.);
      float patina=variation(place.xz*.447+place.y*.093);
      vec3 metal=skyRadiance(ray,4.3);
      colour=(colour*.52+albedo*metal*.608+vec3(.884,.861,.792)*solarFlux*sun*lobe)*(.921+.091*patina);
      colour+=sunnyPane(ray,dot(norm,eye),.97,openSun*sun)*.631;
    }else if(form==26.){
      colour=opalClock(pane*2.-1.,colour);
    }else if(form==20.){
      colour+=albedo*vec3(2.7,1.17,1.17)+luminous(albedo*mix(5.06,14.6,smoothstep(508.,2417.,range)));
    }else if(form==21.){
      colour+=luminous(albedo*mix(.963,4.13,smoothstep(485.,2361.,range)));
    }
    // In a skyline the opaque spandrels, mullions and the undersides
    // of balconies are often smaller than the pixel they share with a
    // bright pane. Preserve their integrated occlusion at this scale.
    float scaleFade=smoothstep(639.,2072.,range);
    float energy=dot(colour,vec3(.228,.69,.082));
    float reveal=form<10.?mix(.612,.991,smoothstep(.06,.791,energy)):
      form==19.?mix(.647,.874,salt):mix(.828,.996,smoothstep(.153,.54,energy));
    colour*=mix(vec3(1.),vec3(.998,.971,.995)*reveal,scaleFade);
    // At civil dawn the pale rim of a parapet still sees the sky
    // even if the storeys beneath it are in another tower's shadow.
    float rim=twilightResponse*scaleFade*ambientLight;
    colour*=1.+rim*mix(.085,.514,smoothstep(.13,.764,norm.y));
    gl_FragColor=vec4(colour,form==19.?.4375:1.);
  }`
export function townMaterial(uniforms,page=null){
  return new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{
    downtown:{value:null},frame:{value:new T.Vector4(...cityFrame)},...uniforms,...roofUniforms(page)
  }})
}
export function envelopeMesh(section,material){
  const {city,i,j}=section
  if(city.heights){
    const data=new T.DataTexture(city.heights,fieldSize,fieldSize,T.RGFormat)
    data.generateMipmaps=true
    data.magFilter=T.LinearFilter
    data.minFilter=T.LinearMipmapLinearFilter
    const update=cityShadowUpdate(data,material.uniforms.sunlight.value)
    update()
    material.onBeforeRender=update
    material.uniforms.downtown.value=data
  }
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(city.index,1))
  g.setAttribute('position',new T.BufferAttribute(city.position,3))
  g.setAttribute('owner',new T.BufferAttribute(city.owner,2))
  g.setAttribute('coating',new T.BufferAttribute(city.colour,4))
  g.setAttribute('uv',new T.BufferAttribute(city.uv,2))
  if(city.bounds){
    const [x,y,z,r]=city.bounds
    g.boundingSphere=new T.Sphere(new T.Vector3(x,y,z),r)
  }else g.computeBoundingSphere()
  const mesh=new T.Mesh(g,material)
  if(city.position instanceof Int16Array){
    mesh.position.set(i*1200+600,0,j*1200+600)
    mesh.scale.setScalar(1/32)
  }
  if(city.ranges)skylineRange(mesh,city.ranges)
  mesh.name='Auckland elevations'
  return mesh
}

// The same mesh is used from the main eye, sea reflection and probes.
// Find only the outer limits of the visible run so each mesh
// remains a single draw. Test side planes
// only. Signs use depth biases, and the vertex shader can lower roofs by
// up to 18 m for Earth curvature.
function skylineRange(mesh,rows){
  const drop=18/mesh.scale.y
  const projection=new T.Matrix4()
  const m=projection.elements
  function visible(i){
    for(let k=0;k<2;k++)for(let s=-1;s<=1;s+=2){
      const x=m[3]+s*m[k],y=m[7]+s*m[k+4],z=m[11]+s*m[k+8]
      const a=rows[i+(x<0?2:5)],b=y<0?rows[i+3]-drop:rows[i+6],c=rows[i+(z<0?4:7)]
      if(x*a+y*b+z*c+m[15]+s*m[k+12]<-.25)return false
    }
    return true
  }
  mesh.onBeforeRender=(_renderer,_scene,camera)=>{
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld)
    let start=0,end=rows.length-8
    while(start<=end&&!visible(start))start+=8
    while(end>start&&!visible(end))end-=8
    if(end<start)mesh.geometry.setDrawRange(0,0)
    else mesh.geometry.setDrawRange(rows[start],rows[end+1]-rows[start])
  }
  // The independent sunlight caster shares the full index buffer.
  mesh.onAfterRender=()=>mesh.geometry.setDrawRange(0,Infinity)
}
