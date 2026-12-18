import * as T from '../../vendor/three/three.module.js'
import {measuredSurface} from '../surface.js'
import {jitterSeed} from './world.js'
import {curvedFace} from './night-lamps-curves.js'

// The transported UV frame follows the branches. Lichen and the pale
// exposed patches of shedding bark also need to span the seams at forks,
// so the larger patterns use a continuous three-dimensional field.
export const finishes=['','Plane','Kauri','Pine','Coast']
export function finishFor(form){
  if(form.startsWith('road-'))form=form.slice(5)
  if(form==='coast'||form==='rock')return 'Coast'
  if(form==='plane'||form==='avenue'||form.startsWith('vault'))return 'Plane'
  if(form==='kauri')return 'Kauri'
  if(form==='pine')return 'Pine'
  return ''
}

let roughness
function pores(){
  if(roughness)return roughness
  const size=48
  const data=new Uint8Array(size**3)
  const rnd=jitterSeed(39341)
  for(let i=0;i<data.length;i++)data[i]=rnd()*256
  const t=new T.Data3DTexture(data,size,size,size)
  t.format=T.RedFormat
  t.minFilter=t.magFilter=T.LinearFilter
  t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping
  t.needsUpdate=true
  return roughness=t
}

// Close stems share their material and geometry with all other instances.
// A negative green component on wood alone marks a local grade vector
// plus the 152 possible combinations of the two original colour seeds.
export const woodColour=T.ShaderChunk.color_vertex.replace('vColor.rgb *= instanceColor.rgb;',`
  if(instanceColor.g<0.){
    float phase=-1.-instanceColor.g;
    float grain=.864+mod(phase,8.)*.049;
    float tint=mod(phase,19.)*.017-.124;
    vColor.rgb*=grain*vec3(1.+tint,1.,1.-tint*.37);
  }else vColor.rgb*=instanceColor.rgb;
`)

// Only the exposed roots and the flare respond to the terrain. Counter
// the lean term in local space so the stem still meets the same surveyed
// ground point. This runs for the shadow map as well as the colour pass.
export const followSlope=`
  #ifdef USE_INSTANCING_COLOR
    if(instanceColor.g<0.&&(position.y<.544||
        (instanceColor.g< -456.5&&position.y*instanceMatrix[1].y<.741)||
        (instanceColor.g< -1245640.5&&position.y*instanceMatrix[1].y<2.829))){
      float mode=floor((-1.-instanceColor.g)/152.);
      float unit=instanceMatrix[1].y;
      mat2 axes=mat2(instanceMatrix[0].xz,instanceMatrix[2].xz);
      vec2 crossSection=axes*position.xz;
      vec2 radial=crossSection+instanceMatrix[1].xz*position.y;
      vec2 slide=vec2(0.);
      float bury=0.;
      vec2 grade=instanceColor.rb;
      if(mode==2.){
        // Sink the lower ring into the bank instead of exposing its
        // underside over the edge of a retaining wall.
        float taper=smoothstep(.068,.384,-position.y);
        slide=-.794*taper*radial;
        bury=.298*taper;
      }else if(mode>=3.){
        // Smoothly approach the kerb plane from the soil side. Work
        // in metres, independent of each tree's yaw, lean and spread.
        // Taller front boundaries use the same profile through the rail.
        // The first 8192 codes are the original zero-lift kerbs.
        float edge=mod(mode-3.,8192.);
        float rail=floor((mode-3.)/8192.)*.348;
        float bearing=mod(edge,64.)*.09817477;
        vec2 axis=vec2(cos(bearing),sin(bearing));
        float room=floor(edge/64.)*.016;
        float reach=max(0.,dot(axis,radial)-.64*room);
        slide=-axis*reach*reach/(.36*room+reach)*(1.-smoothstep(.177,.741,position.y*unit-rail));
        if(grade.x>6.){
          // The second plane only acts at the ground, below the rail.
          vec2 code=floor(grade*.25+.5);
          grade-=4.*code;
          float turn=(code.x-2.)*.09817477;
          vec2 side=vec2(cos(turn),sin(turn));
          float limit=(code.y-2.)*.016;
          float excess=max(0.,dot(side,radial+slide)-.64*limit);
          slide-=side*excess*excess/(.36*limit+excess)*(1.-smoothstep(.177,.741,position.y*unit));
        }
      }
      float height=dot(grade,crossSection+slide);
      float anchor=smoothstep(-1.218,-.507,position.y)*(1.-smoothstep(-.021,.544,position.y));
      float rise=(anchor*clamp(height,-1.634,.249)-bury)/unit;
      transformed.y+=rise;
      transformed.xz+=inverse(axes)*(slide-instanceMatrix[1].xz*rise);
      // Limit root depth over a buried walkway or station roof.
      if(mode==1.)transformed.y=max(transformed.y,-.413/unit);
    }
  #endif
`

const barkVertex=`
  #include <uv_vertex>
  vec3 heart=(modelMatrix*instanceMatrix[3]).xyz;
  vec3 seed=fract(heart.xzz*vec3(.271,.786,.496));
  // Instance data is survey-local, while the projection weights and
  // parallax ray are in scene axes. Keep all three in one frame.
  vec3 local=mat3(modelMatrix)*(mat3(instanceMatrix)*position);
  barkPoint=vec4(local+seed*17.,instanceMatrix[1].y*position.y);
  float girth=.5*(length(instanceMatrix[0].xyz)+length(instanceMatrix[2].xyz));
  vec2 scale=vec2(clamp(floor(girth+.46),1.,3.),clamp(instanceMatrix[1].y,.53,2.971));
  vec2 coord=uv*scale;
  // Pine still carries its deep fissures along the original axis of a limb.
  if(barkType.z>.5)coord=vec2(.71*coord.y,-coord.x);
  vMapUv=coord+seed.xy;
  vNormalMapUv=vMapUv;
`
const barkFragment=`
  varying vec4 barkPoint;
  uniform vec4 barkType;
  uniform highp sampler3D barkNoise;
  uniform sampler2D mossMap;
  float cellsAt(vec3 p){
    return texture(barkNoise,p/48.).r;
  }
  // Apply relief in metres along both tangents. Limit the slope on the
  // thin lips of a peeling plate and the breaks between cut fronds.
  vec3 grainSlope(vec3 n,vec3 p,float height,float limit){
    vec3 dxp=dFdx(p),dyp=dFdy(p);
    vec3 a=cross(dyp,n),b=cross(n,dxp);
    float det=dot(dxp,a);
    vec3 shift=dFdx(height)*a+dFdy(height)*b;
    return normalize(n-sign(det)*shift/max(abs(det),length(shift)*limit+1.e-11));
  }
`
const albedo=`
  vec2 atlas=vMapUv;
  vec2 du=dFdx(atlas),dv=dFdy(atlas);
  float rangeM=length(vViewPosition);
  float plated=barkType.x+barkType.y;
  float ridged=barkType.z+barkType.w;
  float grainStrength=1.-.52*plated+.19*ridged;
  float cavity=1.;
  float peelHeight=0.;
  // Keep the grain continuous around the root flare and fused collars.
  // The same three projections carry the relief, albedo and normals.
  bool planeWood=barkType.x>.5;
  bool projected=barkType.z<.5;
  vec3 planeBlend=vec3(.0);
  vec3 faceAxis=(vec4(vNormal,0.)*viewMatrix).xyz;
  faceAxis*=inversesqrt(max(.000001,dot(faceAxis,faceAxis)));
  float fineWood=1.-smoothstep(4.36,12.76,rangeM);
  float pockets=0.;
  vec3 fibreNormal=vec3(0.);
  vec3 grainScale=planeWood?vec3(.612,.489,.612):vec3(.826,.467,.826);
  vec3 grainPoint=barkPoint.xyz*grainScale;
  grainPoint.y+=.041*sin(2.31*grainPoint.x+1.67*grainPoint.z);
  vec3 grainDx=dFdx(grainPoint),grainDy=dFdy(grainPoint);
  // Store each ray separately all the way to the colour and normal
  // lookups. At a fork, two projections sharing a world coordinate
  // can hit entirely different parts of the bark scan.
  vec2 u=grainPoint.zy,v=grainPoint.xz,w=grainPoint.xy;
  if(projected){
    vec3 worldFace=faceAxis;
    planeBlend=worldFace*worldFace;
    planeBlend*=planeBlend;
    planeBlend/=max(.00001,dot(planeBlend,vec3(1.)));
    #ifdef RELIEF_STEPS
      vec3 viewRay=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
      float slope=dot(worldFace,viewRay);
      float weight=(1.-smoothstep(3.874,8.716,rangeM))*smoothstep(.073,.287,slope);
      if(weight>.001){
        vec3 ray=(viewRay-worldFace*slope)*grainScale*(.0139*weight/max(.237,slope));
        if(planeBlend.x>.031)u=surfaceUV(u,ray.zy,grainDx.zy,grainDy.zy);
        if(planeBlend.y>.031)v=surfaceUV(v,ray.xz,grainDx.xz,grainDy.xz);
        if(planeBlend.z>.031)w=surfaceUV(w,ray.xy,grainDx.xy,grainDy.xy);
        vec2 plate=textureGrad(reliefMap,u,grainDx.zy,grainDy.zy).rg*planeBlend.x
          +textureGrad(reliefMap,v,grainDx.xz,grainDy.xz).rg*planeBlend.y
          +textureGrad(reliefMap,w,grainDx.xy,grainDy.xy).rg*planeBlend.z;
        pockets=weight*(1.-smoothstep(.736,.956,plate.r))*(1.-smoothstep(.226,.677,plate.g));
        cavity=mix(1.,clamp(1.+1.96*(plate.r-.948),.27,1.082),weight);
      }
    #endif
  }
  #ifdef RELIEF_STEPS
    if(!projected){
    // Project the viewing ray onto the two *actual* surface tangents
    // in metres. Each cut vertex therefore uses the same depth scale,
    // including on old, leaning or nearly horizontal leaders.
    vec3 tx=dFdx(-vViewPosition),ty=dFdy(-vViewPosition);
    vec3 area=cross(tx,ty);
    float weight=1.-smoothstep(3.37,8.174,rangeM);
    if(weight>.001){
      float areaSize=max(length(area),1.e-12);
      vec3 axis=area/areaSize;
      vec3 sight=normalize(vViewPosition);
      float slope=dot(sight,axis);
      vec2 screenRay=vec2(dot(cross(sight,ty),axis),dot(cross(tx,sight),axis))/areaSize;
      float shift=.0138*grainStrength*weight*smoothstep(.078,.236,slope)/max(.24,slope);
      vec2 ray=mat2(du,dv)*screenRay*shift;
      atlas=surfaceUV(atlas,clamp(ray,vec2(-.045),vec2(.045)),du,dv);
      float sky=textureGrad(reliefMap,atlas,du,dv).r;
      cavity=mix(1.,clamp(1.+1.478*(sky-.956),.348,1.103),weight);
    }
    }
  #endif
  vec3 wood;
  if(projected){
    wood=textureGrad(map,u,grainDx.zy,grainDy.zy).rgb*planeBlend.x
      +textureGrad(map,v,grainDx.xz,grainDy.xz).rgb*planeBlend.y
      +textureGrad(map,w,grainDx.xy,grainDy.xy).rgb*planeBlend.z;
  }else wood=textureGrad(map,atlas,du,dv).rgb;
  // A secondary sample along the dominant surface plane gives a
  // thin rough layer to the older, fissured plates. Use world metres
  // rather than UV stretch on the narrowest terminal twigs.
  float scaly=1.-smoothstep(19.,42.,rangeM);
  float flakes=.5;
  if(projected&&fineWood>.001){
    vec3 scale=vec3(4.79,3.58,4.79);
    vec3 pt=grainPoint*scale+vec3(.723,.324,.188);
    vec3 gx=grainDx*scale,gy=grainDy*scale;
    vec2 a=textureGrad(normalMap,pt.zy,gx.zy,gy.zy).xy*2.-1.;
    vec2 b=textureGrad(normalMap,pt.xz,gx.xz,gy.xz).xy*2.-1.;
    vec2 d=textureGrad(normalMap,pt.xy,gx.xy,gy.xy).xy*2.-1.;
    fibreNormal=(vec3(0.,a.y,a.x)*planeBlend.x+vec3(b.x,0.,b.y)*planeBlend.y+vec3(d,0.)*planeBlend.z)*fineWood;
    flakes=clamp(.526+dot(fibreNormal,vec3(.38,.87,.25)),0.,1.);
  }
  // The smaller ridges and moss follow the arc of each curved limb.
  // A fixed XY projection collapses to lines on east-west faces.
  vec2 fineScale=vec2(2.,.89);
  float grain=textureGrad(map,atlas*fineScale+vec2(.29,.163),du*fineScale,dv*fineScale).g;
  float fracture=smoothstep(.014,.092,grain*.734+wood.g*.517);
  wood*=mix(.679,1.163,fracture);
  if(plated>.5||scaly>.001){
    vec3 p=barkPoint.xyz*(planeWood?vec3(5.713,5.176,5.713):vec3(4.181,3.311,4.181));
    float grainA=cellsAt(p);
    float grainB=cellsAt(p*2.734);
    float grainC=cellsAt(p*6.311);
    float cells=grainA*.563+grainB*.246+grainC*.118+cellsAt(p*15.73)*.073;
    float blur=(planeWood?.015:.024)+.083*(1.-scaly);
    float threshold=.543+.054*barkType.y;
    float newGrowth=smoothstep(threshold-blur,threshold+blur,cells);
    float oldGrowth=smoothstep(.396-blur,.396+blur,cells);
    if(plated>.5){
      // The plane exposes cream beneath olive plates, while kauri shed
      // much larger patches of blue-grey bark to expose russet scars.
      vec3 outer=mix(vec3(.064,.069,.059),vec3(.104,.128,.176),barkType.y);
      vec3 middle=mix(vec3(.116,.127,.098),vec3(.131,.161,.213),barkType.y);
      vec3 inner=mix(vec3(.226,.213,.159),vec3(.116,.054,.038),barkType.y);
      vec3 plates=mix(mix(outer,middle,oldGrowth),inner,newGrowth);
      float lip=1.-smoothstep(.001,.027,abs(cells-threshold+.007));
      peelHeight=(.000846*lip-.00137*newGrowth)*scaly;
      if(planeWood){
        // Plane bark sheds to reveal a paler, smoother inner layer.
        // Remaining olive and grey plates hold lichens in the grooves.
        vec3 intact=wood*mix(vec3(.632,.843,.819),vec3(1.106,1.244,1.172),oldGrowth);
        float lime=smoothstep(.581,.713,grainB*.564+grainC*.307+grainA*.129+.03*flakes);
        intact=mix(intact,vec3(.152,.17,.147),.49*lime*scaly);
        wood=mix(intact,vec3(.239,.223,.157)+.316*intact,.655*newGrowth);
        wood*=mix(vec3(.948,.959,.893),vec3(1.061,1.043,.957),newGrowth);
        fibreNormal*=1.-.625*newGrowth;
      }else wood=mix(wood,plates*(.734+.371*fracture),.739);
      wood*=1.-.186*lip*scaly;
    }else{
      float colony=smoothstep(.608,.699,cells+.273*grain)*scaly;
      wood*=mix(vec3(.747,.83,.776),vec3(1.164,1.174,1.131),oldGrowth);
      wood=mix(wood,vec3(.163,.179,.167),.69*colony);
    }
    float base=1.-smoothstep(.028,1.732,barkPoint.w);
    float patchy=cellsAt(p*.416)+.338*grainB+.184*grainC+.201*base;
    float velvet=smoothstep(.973,1.279,patchy)*scaly*(1.-.734*barkType.y);
    vec2 mossScale=projected?vec2(1.,.761):vec2(.761);
    vec3 damp=textureGrad(mossMap,atlas*mossScale,du*mossScale,dv*mossScale).rgb;
    wood=mix(wood,damp*vec3(.486,.708,.489),velvet*.622);
    wood*=1.-base*scaly*.241;
  }
  if(ridged>.5){
    wood*=mix(vec3(.731,.828,.911),vec3(1.083,.869,.741),barkType.w);
    wood*=.733+.357*fracture;
  }
  if(planeWood)wood*=vec3(.527,.591,.593);
  float oldBark=1.-smoothstep(.053,.216,wood.g);
  wood*=1.+fineWood*(flakes-.526)*(.272+.317*oldBark);
  wood*=1.-.294*pockets;
  diffuseColor.rgb*=wood*cavity;
`


// Measurements run along the curved shaft. The UV stream identifies
// nīkau, fan and date palms separately from the collar and petioles.
// Use the same low-frequency field for stems that cross a texture seam.
const palmVertex=`
  #include <uv_vertex>
  vec3 foot=(modelMatrix*instanceMatrix[3]).xyz;
  vec3 seed=fract(foot.xzz*vec3(.141,.263,.529));
  barkPoint=vec4(mat3(instanceMatrix)*position+seed*17.,position.y);
  vMapUv=vec2(mod(uv.x,16.),uv.y);
  if(uv.x>=80.)vMapUv=vec2(3.42*vMapUv.y,-vMapUv.x);
  vMapUv+=seed.xy;
  vNormalMapUv=vMapUv;
`

const palmSkin=`
  float habit=floor(leafUV.x/16.);
  float scar=0.;
  vec3 fibre=texture2D(map,vMapUv).rgb;
  if(habit<.5){
    diffuseColor.rgb*=fibre;
  }else{
    // Recover the limb parameter in model metres and along its surface.
    float u=leafUV.x-16.*habit-1.723;
    float v=(leafUV.y-.35*1.723)/.526;
    float scale=length(fwidth(barkPoint.xyz));
    float fine=1.-smoothstep(.006,.037,scale);
    float fresh=smoothstep(.49,7.14,barkPoint.w);
    float split=clamp(fibre.r*7.36+fibre.g*3.19,.328,1.87);
    float growth=cellsAt(barkPoint.xyz*2.93)-.5;
    float moss=cellsAt(barkPoint.xyz*6.87)-.5;
    float tear=(cellsAt(barkPoint.xyz*35.37)-.5)*fine;
    float pits=(cellsAt(barkPoint.xyz*83.72)-.5)*fine;
    float splinter=0.;
    if(scale<.014){
      vec3 streak=habit==5.?vec3(123.72,261.98,123.72):vec3(261.98,73.29,261.98);
      splinter=(cellsAt(barkPoint.xyz*streak)-.5)*(1.-smoothstep(.0028,.014,scale));
    }
    float erosion=.48*growth+.308*moss+.174*tear+.157*pits+.104*splinter;
    vec3 paint;
    if(habit==5.){
      // Overlapping rhomboid scars from old Canary Island date fronds.
      // Pale exposed vascular tissue sits above an open, fibrous groove.
      vec2 plate=vec2(u+.251*v,v*9.81+.25*u);
      float detail=1.-smoothstep(.147,.582,fwidth(plate.y)+fwidth(plate.x));
      plate+=vec2(.213*growth+.157*moss+.086*tear,.225*growth+.265*moss+.177*tear+.097*pits);
      vec2 a=fract(plate)-.5,b=fract(plate+.5)-.5;
      a.y+=.443*a.x*a.x;
      b.y+=.443*b.x*b.x;
      vec2 metric=vec2(.639,1.);
      float left=dot(abs(a),metric),right=dot(abs(b),metric);
      float edge=.328-min(left,right)+.069*tear+.062*pits+.118*splinter;
      float body=smoothstep(-.076,.055,edge);
      float rim=1.-smoothstep(.013,.102,abs(edge-.042));
      float blade=smoothstep(-.017,.19,(left<right?a.y:b.y)+.067*tear);
      float cut=body*(1.-.43*blade);
      vec3 centre=mix(vec3(.268,.188,.129),vec3(.491,.472,.437),.684+.91*erosion);
      vec3 weave=vec3(.117,.083,.069)*(.48+.55*split+.63*tear+.22*pits);
      paint=mix(vec3(.283,.237,.209),mix(weave,centre,cut),detail);
      paint+=detail*vec3(.051,.043,.039)*rim;
      paint*=1.+.663*splinter+.199*pits;
      paint*=mix(1.,1.273,smoothstep(.021,.118,.24*moss+edge+.389*splinter))*mix(.96,1.17,fresh);
      scar=detail*(.0119*body+.00282*rim+.0057*blade*body+.0031*tear+.00114*splinter);
    }else{
      // Narrow nīkau rings are greyer than the green growth above.
      // The fan palms retain a rough crossed layer below the old boots.
      bool nikau=habit==1.;
      bool tall=habit==3.;
      float row=v*(nikau?3.96:tall?3.09:3.67);
      float warp=sin(6.283185*u+.714*v);
      row+=.049*warp+.248*growth+.093*moss+.062*tear+.033*pits;
      float blur=clamp(fwidth(row),.011,.414);
      float detail=1.-smoothstep(.136,.414,blur);
      float gap=abs(fract(row)-.5);
      float joint=(1.-smoothstep(.022,.086+blur,gap))*detail;
      float ridge=(1.-smoothstep(.021,.087+blur,abs(fract(row)-.394)))*detail;
      if(nikau){
        float green=smoothstep(-.02,.939,.221+.728*fresh+.674*erosion);
        paint=mix(vec3(.263,.24,.191),vec3(.121,.253,.076),green);
        paint=mix(paint,vec3(.362,.336,.286),.826*ridge);
        paint*=1.+.213*tear+.117*pits-.379*joint;
        scar=.0026*ridge-.0031*joint+.00038*pits;
      }else{
        float w=sin(83.407*v+125.664*u+14.86*erosion);
        float crossgrain=sin(117.947*v-201.062*u+16.03*erosion);
        float husk=mix(w,crossgrain,.46+.49*growth)*fine+.619*splinter;
        float matting=(tall?.24:.83)+.193*fresh;
        vec3 base=mix(vec3(.339,.288,.246),vec3(.261,.183,.127),matting*.61);
        float sheath=smoothstep(-.17,.43,erosion+joint*.17);
        paint=mix(base,vec3(.078,.042,.027),matting*sheath*.759);
        paint*=1.+.192*matting*husk-.211*joint+.143*ridge+.378*tear+.219*pits+.437*splinter;
        scar=.0021*ridge-.0033*joint+.0012*husk+.0026*tear;
      }
    }
    paint*=mix(1.,split,.169+.213*fine);
    paint*=1.+.421*erosion+.207*pits;
    float patina=smoothstep(.106,.412,moss-.496*growth+.48*tear);
    paint=mix(paint,paint*vec3(.684,.793,.631),patina);
    diffuseColor.rgb=paint;
  }
`

// Rain fills the recesses in bark first. A rough water film then
// darkens the fibre and picks up the sky on exposed flakes. Reuse
// the shadowed beam and bounced light already reaching the surface.
const dampWood=`
  if(woodWet>.006){
    vec3 eye=normalize(vViewPosition);
    vec3 ray=reflect(-eye,normal);
    vec3 world=transpose(mat3(viewMatrix))*ray;
    vec3 energy=1./max(vec3(.019),diffuseColor.rgb);
    vec3 sky=reflectedLight.indirectDiffuse*energy;
    vec3 beam=reflectedLight.directDiffuse*energy;
    float pale=dot(diffuseColor.rgb,vec3(.28,.59,.13));
    float soak=woodWet*(.83+.17*smoothstep(.03,.676,woodWet));
    float film=soak*smoothstep(.05,.58,woodWet+.24*pale);
    float gloss=1.-clamp(dot(eye,normal),0.,1.);
    float fresnel=.018+.204*gloss*gloss*gloss*gloss;
    float cloud=smoothstep(-.214,.825,world.y);
    float sun=pow(max(0.,dot(world,woodAxis)),21.);
    float relief=smoothstep(.036,.127,pale);
    vec3 reflected=sky*mix(.173,1.617,cloud)+beam*(6.614*sun);
    outgoingLight*=1.-soak*(.281-.107*relief);
    outgoingLight+=reflected*fresnel*film*(.396+.544*relief);
  }
`

function woodWeather(s,mat,r){
  curvedFace(s,r,mat.weather,true)
  s.uniforms.woodWet=mat.weather?.wetness||{value:0}
  s.uniforms.woodAxis=mat.weather?.sunVector||{value:new T.Vector3(0,1,0)}
  s.fragmentShader='uniform float woodWet; uniform vec3 woodAxis;\n'+
    s.fragmentShader.replace('#include <opaque_fragment>',dampWood+'#include <opaque_fragment>')
}

export function palmFinish(mat){
  const m=mat.bark.clone()
  m.normalScale.set(.24,.24)
  m.color.setRGB(2.04,2.17,2.25)
  m.onBeforeCompile=(s,r)=>{
    woodWeather(s,mat,r)
    s.uniforms.barkNoise={value:pores()}
    s.vertexShader='varying vec4 barkPoint;\n'+s.vertexShader.replace('#include <uv_vertex>',palmVertex)
    s.fragmentShader=barkFragment+s.fragmentShader
      .replace('#include <map_fragment>',palmSkin)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        if(habit>.5)normal=grainSlope(normal,-vViewPosition,scar,1.523);
      `)
  }
  return m
}

export function woodFinish(mat,kind){
  const m=mat.bark.clone()
  const profile=new T.Vector4(...finishes.slice(1).map(name=>+(kind===name)))
  m.color.setRGB(2.263,2.331,2.388)
  m.onBeforeCompile=(s,r)=>{
    if(mat.barkRelief)measuredSurface(s,mat.barkRelief)
    woodWeather(s,mat,r)
    s.uniforms.barkType={value:profile}
    s.uniforms.woodBounce=mat.weather?.diffuseFlux||{value:new T.Vector3(1,1,1)}
    s.uniforms.barkNoise={value:pores()}
    s.uniforms.mossMap={value:mat.moss}
    s.uniforms.budDay=mat.weather?.canopyDay||{value:46}
    s.vertexShader='varying vec4 barkPoint; uniform vec4 barkType; uniform float budDay;\n'+s.vertexShader
      .replace('#include <uv_vertex>',barkVertex)
      .replace('#include <color_vertex>',`
        #include <color_vertex>
        // Terminal buds have separate vertices. They swell and green
        // around September without turning the supporting twig green.
        if(uv.y< -10.){
          float spring=smoothstep(239.,273.,budDay)*(1.-smoothstep(284.,294.,budDay));
          vColor.rgb*=mix(vec3(.72,.49,.313),vec3(2.13,3.57,1.19),spring);
        }
      `)
    s.fragmentShader='uniform vec3 woodBounce;\n'+barkFragment+s.fragmentShader
      .replace('#include <map_fragment>',albedo)
      .replace('#include <opaque_fragment>',`
        float shelter=1.-smoothstep(.008,.13,outgoingLight.r);
        // Under a dense crown the irradiance field sees the stem
        // itself in nearby cells. Approximate the missing weak second
        // bounce off the understory, leaving lit sides and nights alone.
        vec3 scatter=vec3(.014,.011,.005);
        if(woodAxis.y>-.061&&rangeM<24.){
          vec3 luma=vec3(.24,.66,.1);
          float sky=dot(reflectedLight.indirectDiffuse,luma)/max(.02,dot(diffuseColor.rgb,luma));
          float screened=1.-smoothstep(.038,.265,sky);
          float low=1.-smoothstep(.284,4.27,barkPoint.w);
          float horizon=dot(normal,mat3(viewMatrix)[1]);
          float facing=clamp(.882+.447*horizon,.43,1.29);
          vec3 reflected=mix(vec3(.029,.036,.042),vec3(.058,.069,.055),low);
          float day=smoothstep(-.061,.137,woodAxis.y)/max(1.12,dot(woodBounce,luma));
          scatter+=reflected*(facing*screened*day*(1.-smoothstep(8.,24.,rangeM)));
        }
        // Above a canopy's dark floor the hemisphere is bright at
        // the horizon. Separate inward and upward faces even in shade.
        float openSky=clamp(.5+.5*dot(normal,mat3(viewMatrix)[1]),0.,1.);
        float diffuseSky=smoothstep(-.09,.21,woodAxis.y)*fineWood;
        outgoingLight+=diffuseColor.rgb*scatter*woodBounce*shelter;
        outgoingLight+=reflectedLight.indirectDiffuse*diffuseSky*
          (mix(vec3(-.176,-.164,-.149),vec3(.223,.286,.354),openSky)-.347*pockets);
        #include <opaque_fragment>
      `)
      .replace('#include <normal_fragment_maps>',`
        if(projected){
          vec2 nx=textureGrad(normalMap,u,grainDx.zy,grainDy.zy).xy*2.-1.;
          vec2 ny=textureGrad(normalMap,v,grainDx.xz,grainDy.xz).xy*2.-1.;
          vec2 nz=textureGrad(normalMap,w,grainDx.xy,grainDy.xy).xy*2.-1.;
          vec3 detail=vec3(0.,nx.y,nx.x)*planeBlend.x+vec3(ny.x,0.,ny.y)*planeBlend.y+vec3(nz,0.)*planeBlend.z;
          // Detail is a height gradient in three projection planes.
          // Project it into the surface tangent plane before shading.
          detail=detail*(planeWood?.983:1.142)+fibreNormal*.552;
          detail-=faceAxis*dot(detail,faceAxis);
          normal=normalize(normal+mat3(viewMatrix)*detail);
        }else{
          vec3 mapN=textureGrad(normalMap,atlas,du,dv).xyz*2.-1.;
          mapN.xy*=normalScale*grainStrength;
          normal=normalize(tbn*mapN);
        }
        if(plated>.5)normal=grainSlope(normal,-vViewPosition,peelHeight,2.251);
      `)
  }
  return m
}
