import * as T from '../../vendor/three/three.module.js'

// The atlas photographs include both the colour of the leaf and lighting
// from the shoot. Fit a diffuse base before applying the live illumination.
// Keep the brighter central vein and margin, but compress sunlit patches.
// Instance colour, including seasonal pigment, is applied afterwards.
const deciduous=`
  float green=smoothstep(-.093,.051,photo.g-photo.r+.042);
  vec3 pigment=vec3(.873*photo.r+.113*photo.g,
                    .884*photo.g,.89*photo.b+.194*photo.g);
  pigment*=1./(.881+.678*photo.g);
  photo.rgb=mix(photo.rgb,pigment,green);
`
const sprig=`
  // The canvas sprays have transparent black gaps between their tips.
  // Compensate for that lost area only on the partially covered mips.
  photo.rgb*=mix(1.,1./max(.434,photo.a),.63);
  photo.rgb=vec3(.873*photo.r+.079*photo.g,.911*photo.g,.886*photo.b+.113*photo.g);
`
const ornamental=`
  float green=smoothstep(-.062,.057,photo.g-max(photo.r,photo.b)+.021);
  vec3 pigment=vec3(.846*photo.r+.091*photo.g,.917*photo.g,.907*photo.b+.139*photo.g);
  photo.rgb=mix(photo.rgb,pigment/(.931+.444*photo.g),green);
`
export function foliageMap(mode){
  const plane=mode==='plane'||mode==='lamina'
  const spray=mode==='crown'||mode==='manawa'||mode==='needle'
  const bias=mode==='needle'?'-1.31':mode==='lamina'?'-.323':spray?'-.829':'-.701'
  return `
    if(leafUV.x>=0.){
      vec4 photo=texture2D(map,vMapUv,${bias});
      ${plane?deciduous:spray?sprig:ornamental}
      diffuseColor*=photo;
    }
  `
}

// The blade geometry already has a keel and tapers at both ends. Sample
// the pigment inside one lamina and let the central rib narrow towards
// the tip. The shorter veins leave the midrib in staggered pairs.
// On mobile, use a single intact leaf in the existing garden atlas.
// The angle and gain follow its midrib and average linear reflectance.
export const bladeTissue=compact=>`
  if(leafUV.x>=0.){
    vec2 p=leafUV;
    float rib=abs(p.x-.5);
    float footprint=max(.001,fwidth(p.x)+fwidth(p.y));
    float fine=1.-smoothstep(.041,.213,footprint);
    float tip=1.-p.y;
    float shaft=.004+.013*tip;
    float centre=1.-smoothstep(shaft*.43,shaft+footprint,rib);
    float arch=p.y-rib*(.393-.147*p.y+.143*rib);
    float pair=arch*(7.28+1.51*arch)+.216*step(.5,p.x);
    float line=abs(fract(pair)-.5);
    float crossrib=1.-smoothstep(.006,.057+footprint*1.98,line);
    vec2 tissueUV=${compact?'vec2(.667,.21)+vec2(.082,-.043)*p.y+vec2(.021,.07)*(p.x-.5)':
      'vec2(.078,.59)+p*vec2(.347,.317)'};
    vec4 tissue=texture2D(leafTissue,tissueUV);
    float fibres=clamp(tissue.g*${compact?'7.31':'3.82'},.633,1.491);
    float light=mix(1.,fibres,tissue.a*.736);
    light*=1.+centre*(.226+.191*tip)+crossrib*.127;
    float lip=smoothstep(.461-footprint,.509+footprint,rib);
    vec3 rim=mix(vec3(1.),vec3(1.073,.912,.627),lip*tip);
    diffuseColor.rgb*=mix(vec3(1.),light*rim,fine);
  }
`

// Surface gradient of the vein relief on the closest, individually
// folded leaves. Work in camera metres rather than UV space so the
// same rib is shallow on the petiole and in an oblique view. Suppress
// subpixel detail and clipped edges before they can become sparkles.
export const leafRelief=`
  #include <normal_fragment_maps>
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  float stroma=diffuseColor.g/(.114+diffuseColor.g);
  vec3 a=cross(dy,normal),b=cross(normal,dx);
  vec3 g=dFdx(stroma)*a+dFdy(stroma)*b;
  float area=dot(dx,a);
  float extent=max(dot(dx,dx),dot(dy,dy));
  float detail=(1.-smoothstep(.000011,.000146,extent))*step(0.,leafUV.x);
  float strength=.00352*detail*smoothstep(.543,.953,diffuseColor.a);
  g*=strength;
  normal=normalize(normal-sign(area)*g/max(abs(area),4.63*length(g)+1e-12));
`

// A coastal leaf has a dark, leathery upper face and a layer of pale
// hairs below. A rolled blade can expose both, even at one eye height.
// A broad spray represents several overlapping leaf angles at once.
export const evergreenFaces=shoot=>`
  float form=mod(floor(tissueRay.w+.5),16.);
  if(leafUV.x>=0.&&(form==9.||form==10.||form==11.)){
    float back=smoothstep(-.056,.749,-dot(viewMatrix[1].xyz,normal));
    vec3 upper=diffuseColor.rgb;
    float luma=dot(upper,vec3(.23,.65,.12));
    if(form==11.){
      // Pale new kauri growth and the cooler underside of a stiff spray.
      float tip=smoothstep(.572,.893,tissueBase.y);
      upper*=mix(vec3(.843,.938,1.053),vec3(1.183,1.138,.953),tip);
      diffuseColor.rgb=mix(upper,vec3(1.113,1.369,1.106)*luma,.373*back);
    }else{
      float leaf=smoothstep(-.116,.167,(upper.g-upper.r)/(.01+luma));
      vec3 felt=vec3(1.73,1.798,1.697)*luma;
      float lower=${shoot?'.763*back':'.067+.479*back'};
      vec3 tissue=mix(upper*vec3(.854,.931,.948),felt,lower);
      diffuseColor.rgb=mix(upper,tissue,leaf);
    }
  }
`

// The resolved blades have an oriented upper and lower surface. Farther
// out, a single curved spray contains blades with a range of orientations.
// Integrate the latter over a wider lobe so a whole spray never flashes
// when its mean normal reflects the sun. Both lobes are shadowed by the
// same near and wide solar maps as the branch supporting them.
export function foliageLight(sheet){
  return T.ShaderChunk.lights_lambert_pars_fragment.replace(
    'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',`
    float nl=dot(geometryNormal,directLight.direction);
    float front=max(nl,0.);
    float dotNL=front;
    if(leafUV.x>=0.||leafUV.x< -2.99){
      vec3 dye=material.diffuseColor;
      float path=dot(geometryViewDir,directLight.direction);
      float forward=max(.0,-path);
      forward*=forward;
      forward*=forward;
      vec3 H=geometryViewDir+directLight.direction;
      H*=inversesqrt(max(.001,dot(H,H)));
      float nh=max(.0,dot(geometryNormal,H));
      float wet=leafWetness;
      float film=pow(nh,${sheet?'14.+9.*wet':'36.+39.*wet'});
      float fresnel=1.-max(0.,dot(H,geometryViewDir));
      fresnel*=fresnel;
      float gloss=film*(1.+3.57*fresnel*fresnel)*front;
      gloss*=${sheet?'.0081+.011*wet':'.036+.057*wet'};
      float back=max(0.,-nl);
      float thin=${sheet?'.103+.412*back':'.028+.626*back'};
      float diffuse=${sheet?'.173+.682*front':'.064+.864*front'};
      dotNL=diffuse*(1.-.119*wet);
      // Fresnel reflection is nearly colourless. Transmission favours
      // wavelengths between the red and blue absorption bands.
      vec3 transmitted=dye*vec3(.821,1.018,.554)*thin*(.731+.849*forward);
      reflectedLight.directDiffuse+=directLight.color*(BRDF_Lambert(transmitted)+gloss);
    }
    `)
}

// Surface code and spiral index are stored outside the unit square
// by markFrond(). Change the colour of a whole frond together.
// The same spiral index survives the reduction in folds at distance.
export const palmLeafVertex=`
  leafUV=uv;
  if(uv.x<3.){
    leafUV.x=-1.;
  }else{
    float kind=floor((uv.x+1.)*.25);
    float indexPalm=floor((uv.y+1.)*.25);
    float t=uv.y-indexPalm*4.;
    leafUV.y=t;
    #ifdef USE_INSTANCING
      float site=fract(dot(instanceMatrix[3].xz,vec2(.1523,.1871)));
      float age=fract(site+indexPalm*.618034);
      if(kind>=6.){
        // The smooth sleeve and fruit spikes share this draw call.
        // Keep both outside the transmissive range of the leaf pass.
        float u=uv.x-4.*kind;
        leafUV.x=4.875-kind-.75*u;
        if(kind==6.){
          vColor.rgb*=vec3(.97+.21*site,.993+.097*site,1.056-.161*site);
          vColor.rgb*=mix(vec3(.608,.716,.801),vec3(1.143,1.079,.93),smoothstep(.041,.38,t));
          vColor.rgb*=mix(vec3(1.),vec3(.531,.617,.643),smoothstep(.534,1.,t));
        }else{
          // Flowering generally spans November to April, with fruit
          // reaching red at different times on successive racemes.
          float group=mod(indexPalm,4.);
          float phase=11.*site+8.*age;
          float opening=mod(palmDay+61.,365.)-phase;
          float flower=smoothstep(1.,29.,opening-21.*group)*(1.-smoothstep(97.,156.,opening));
          float day=palmDay-phase-16.*(2.-group);
          float fruit=smoothstep(29.,65.,day)*(1.-smoothstep(259.,301.,day));
          vec3 berries=mix(vec3(.167,.143,.057),vec3(.61,.039,.014),smoothstep(87.,201.,day));
          vec3 pigment=mix(vec3(.091,.064,.044),vec3(.672,.397,.333),flower);
          vColor.rgb*=mix(pigment,berries,fruit);
          vColor.rgb*=.631+.554*age;
        }
      }else if(kind==5.){
        // Hanging straw turns silvery from the tip inward. Bleaching
        // and the warm shadow under a persistent leaf base vary by tree.
        float dry=clamp(.36*age+.59*t+.28*site-.16,0.,1.);
        float luma=dot(vColor.rgb,vec3(.213,.715,.072));
        vec3 straw=vColor.rgb*vec3(1.589,1.396,.787);
        vColor.rgb=mix(straw,luma*vec3(2.414,1.878,1.335),dry)*(.672+.671*age);
      }else{
        vec3 pigment=kind==1.?vec3(.876,1.038,.971):
          kind==2.?vec3(1.313,1.137,.544):
          kind==3.?vec3(1.038,.957,.943):vec3(.936,1.04,.952);
        vColor.rgb*=pigment*(.888+.219*age);
        vColor.rgb*=mix(vec3(.854,.91,1.05),vec3(1.093,1.061,.897),t);
      }
    #endif
  }
`

// Palm veins follow the long axis of each fold. Filter the wide keel
// independently of the parallel ribs so the latter recede smoothly.
export const palmSurface=`
  #include <normal_fragment_maps>
  if(leafUV.x< -2.){
    vec2 spike=vec2((-2.125-leafUV.x)/.75,leafUV.y);
    vec2 seed=vec2(5.,28.)*spike;
    float detail=1.-smoothstep(.194,.793,fwidth(seed.y));
    seed.y+=.112*sin(18.84956*spike.x+.771*seed.y);
    seed.x+=.68*fract(floor(seed.y)*.61803);
    vec2 bud=2.*fract(seed)-1.;
    float bead=smoothstep(.412,1.074,dot(bud,bud));
    float ripe=fract(dot(floor(seed),vec2(.398,.687)));
    if(detail*bead>.71&&abs(dot(normal,normalize(vViewPosition)))<.887)discard;
    float skin=(.533+.97*ripe)*(.683-.394*bud.y+.43*(1.-bead));
    diffuseColor.rgb*=mix(.749,mix(skin,.193,bead),detail);
    diffuseColor.rgb+=vec3(.042,.023,.011)*detail*(1.-bead)*smoothstep(.114,.552,bud.x-bud.y);
  }else if(leafUV.x< -1.){
    float u=(-1.125-leafUV.x)/.75,t=leafUV.y;
    float edge=6.2831853*(u+t*.241);
    float seam=1.-smoothstep(.018,.084+fwidth(edge),abs(sin(.5*edge)));
    float side=6.2831853*(u+.052*t*t);
    float broad=sin(13.*side+2.781*t)+.47*sin(41.*side-5.142*t);
    float detail=1.-smoothstep(.002,.041,fwidth(side));
    float blade=sin(84.*side+5.17*t)*(.061+.057*sin(43.*side+.363*t));
    float mark=sin(9.*side-19.47*t)+sin(35.*side+18.714*t)+.423*broad;
    float wear=smoothstep(1.471,2.383,mark+.392*blade);
    diffuseColor.rgb*=1.-.207*seam+.068*broad+detail*blade;
    diffuseColor.rgb*=mix(vec3(1.),vec3(.798,.513,.494),wear);
  }else if(leafUV.x>3.){
    float kind=floor((leafUV.x+1.)*.25);
    vec2 uvPalm=leafUV-vec2(4.*kind+.5,0.);
    float x=uvPalm.x,t=uvPalm.y;
    float px=fwidth(x)+.083*fwidth(t);
    float rib=1.-smoothstep(.006,.052+px,abs(x));
    float rim=smoothstep(.428-px,.526+px,abs(x));
    float groove=x*69.84+.338*sin(13.7*x+2.871*t);
    float fibre=sin(groove)+.48*sin(2.61*groove);
    float crisp=1.-smoothstep(.018,.067,px);
    float detail=1.-smoothstep(.063,.337,px);
    float back=smoothstep(.02,.763,-dot(viewMatrix[1].xyz,normal));
    float pale=kind==5.?.04:.121*back;
    float yPalm=dot(diffuseColor.rgb,vec3(.213,.715,.072));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.197,1.242,.917)*yPalm,pale);
    diffuseColor.rgb*=1.+detail*(.31*rib-.257*rim)+crisp*.079*fibre;
    // Exposed ends dry first. Fade this fine discolouration as
    // the leaf edges become smaller than a pixel.
    float edge=smoothstep(.759,.998,t)*(.264+rim+.057*fibre*crisp);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.648,.96,.632),detail*edge);
  }
`

// Weak return from above, including the cool reflection of an overcast
// sky in the wet cuticle. Trunk fibres share the batch, not this finish.
export const leafSky=`
  if(leafUV.x>=0.||leafUV.x< -2.99){
    vec3 n=transpose(mat3(viewMatrix))*normal;
    float upper=clamp(leafLayer.y/max(leafLayer.w,1.),0.,1.);
    float skylight=.748+.344*upper+.152*n.y;
    vec3 fill=diffuseColor.rgb*vec3(.143,.158,.156)*canopyFill;
    outgoingLight+=fill*skylight;
    if(leafWetness>.001){
      vec3 V=normalize(vViewPosition);
      float mirror=dot(viewMatrix[1].xyz,reflect(-V,normal));
      float incidence=1.-clamp(dot(normal,V),0.,1.);
      float sky=smoothstep(.05,.84,mirror)*skylight;
      float edge=incidence*incidence;
      outgoingLight+=canopyFill*vec3(.76,.873,1.)*(.004+.022*edge*edge)*sky*leafWetness;
    }
  }
`
