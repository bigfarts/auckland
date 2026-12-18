import * as T from '../../vendor/three/three.module.js'
import {measuredSurface} from '../surface.js'
import {jitterSeed} from './world.js'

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
    if(instanceColor.g<0.&&position.y<.544&&position.y> -1.218){
      mat2 axes=mat2(instanceMatrix[0].xz,instanceMatrix[2].xz);
      float height=dot(instanceColor.rb,axes*position.xz);
      float anchor=smoothstep(-1.218,-.507,position.y)*(1.-smoothstep(-.021,.544,position.y));
      float rise=anchor*clamp(height,-1.634,.249)/instanceMatrix[1].y;
      transformed.y+=rise;
      transformed.xz-=inverse(axes)*(instanceMatrix[1].xz*rise);
    }
    // The second set of 152 phase values preserves the wood colour
    // while limiting root depth over a buried walkway or station roof.
    if(instanceColor.g< -152.5&&transformed.y<0.){
      transformed.y=max(transformed.y,-.413/instanceMatrix[1].y);
    }
  #endif
`

const barkVertex=`
  #include <uv_vertex>
  vec3 heart=(modelMatrix*instanceMatrix[3]).xyz;
  vec3 seed=fract(heart.xzz*vec3(.271,.786,.496));
  barkPoint=vec4(mat3(instanceMatrix)*position+seed*17.,instanceMatrix[1].y*position.y);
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
  vec3 grainScale=planeWood?vec3(.612,.489,.612):vec3(.826,.467,.826);
  vec3 grainPoint=barkPoint.xyz*grainScale;
  grainPoint.y+=.041*sin(2.31*grainPoint.x+1.67*grainPoint.z);
  vec3 grainDx=dFdx(grainPoint),grainDy=dFdy(grainPoint);
  if(projected){
    vec3 worldFace=(vec4(vNormal,0.)*viewMatrix).xyz;
    worldFace*=inversesqrt(max(.000001,dot(worldFace,worldFace)));
    planeBlend=worldFace*worldFace;
    planeBlend*=planeBlend;
    planeBlend/=max(.00001,dot(planeBlend,vec3(1.)));
    #ifdef RELIEF_STEPS
      vec3 viewRay=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
      float slope=dot(worldFace,viewRay);
      float weight=(1.-smoothstep(3.874,8.716,rangeM))*smoothstep(.073,.287,slope);
      if(weight>.001){
        vec3 ray=(viewRay-worldFace*slope)*grainScale*(.0139*weight/max(.237,slope));
        vec2 u=grainPoint.zy,v=grainPoint.xz,w=grainPoint.xy;
        if(planeBlend.x>.031)u=surfaceUV(u,ray.zy,grainDx.zy,grainDy.zy);
        if(planeBlend.y>.031)v=surfaceUV(v,ray.xz,grainDx.xz,grainDy.xz);
        if(planeBlend.z>.031)w=surfaceUV(w,ray.xy,grainDx.xy,grainDy.xy);
        float occl=textureGrad(reliefMap,u,grainDx.zy,grainDy.zy).r*planeBlend.x
          +textureGrad(reliefMap,v,grainDx.xz,grainDy.xz).r*planeBlend.y
          +textureGrad(reliefMap,w,grainDx.xy,grainDy.xy).r*planeBlend.z;
        cavity=mix(1.,clamp(1.+1.91*(occl-.948),.27,1.082),weight);
        // Keep the projections independent where two texture axes
        // share the same object-space coordinate.
        grainPoint=vec3(v.x*planeBlend.y+w.x*planeBlend.z,
          u.y*planeBlend.x+w.y*planeBlend.z,u.x*planeBlend.x+v.y*planeBlend.y)+grainPoint*planeBlend;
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
    wood=textureGrad(map,grainPoint.zy,grainDx.zy,grainDy.zy).rgb*planeBlend.x
      +textureGrad(map,grainPoint.xz,grainDx.xz,grainDy.xz).rgb*planeBlend.y
      +textureGrad(map,grainPoint.xy,grainDx.xy,grainDy.xy).rgb*planeBlend.z;
    atlas=grainPoint.xy;
    du=grainDx.xy;
    dv=grainDy.xy;
  }else wood=textureGrad(map,atlas,du,dv).rgb;
  float scaly=1.-smoothstep(19.,42.,rangeM);
  float grain=textureGrad(map,atlas*vec2(1.992,.89)+vec2(.29,.163),du*1.498,dv*1.498).g;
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
        vec3 intact=wood*mix(vec3(.634,.771,.631),vec3(1.134,1.21,.997),oldGrowth);
        wood=mix(intact,vec3(.237,.225,.131)+.369*intact,.653*newGrowth);
        wood*=mix(vec3(.937,.912,.724),vec3(1.084,1.033,.856),newGrowth);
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
    vec3 damp=textureGrad(mossMap,atlas*.761,du*.761,dv*.761).rgb;
    wood=mix(wood,damp*vec3(.486,.708,.489),velvet*.622);
    wood*=1.-base*scaly*.241;
  }
  if(ridged>.5){
    wood*=mix(vec3(.731,.828,.911),vec3(1.083,.869,.741),barkType.w);
    wood*=.733+.357*fracture;
  }
  if(planeWood)wood*=vec3(.483,.539,.513);
  diffuseColor.rgb*=wood*cavity;
`

export function woodFinish(mat,kind){
  const m=mat.bark.clone()
  const profile=new T.Vector4(...finishes.slice(1).map(name=>+(kind===name)))
  m.color.setRGB(2.263,2.331,2.388)
  m.onBeforeCompile=s=>{
    if(mat.barkRelief)measuredSurface(s,mat.barkRelief)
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
        outgoingLight+=diffuseColor.rgb*vec3(.014,.011,.005)*woodBounce*shelter;
        #include <opaque_fragment>
      `)
      .replace('#include <normal_fragment_maps>',`
        if(projected){
          vec2 nx=textureGrad(normalMap,grainPoint.zy,grainDx.zy,grainDy.zy).xy*2.-1.;
          vec2 ny=textureGrad(normalMap,grainPoint.xz,grainDx.xz,grainDy.xz).xy*2.-1.;
          vec2 nz=textureGrad(normalMap,grainPoint.xy,grainDx.xy,grainDy.xy).xy*2.-1.;
          vec3 detail=vec3(0.,nx.y,nx.x)*planeBlend.x+vec3(ny.x,0.,ny.y)*planeBlend.y+vec3(nz,0.)*planeBlend.z;
          normal=normalize(normal+mat3(viewMatrix)*detail*(planeWood?.862:1.086));
        }else{
          vec3 mapN=textureGrad(normalMap,atlas,du,dv).xyz*2.-1.;
          mapN.xy*=normalScale*grainStrength;
          normal=normalize(tbn*mapN);
        }
        if(plated>.5){
          vec3 dxp=dFdx(-vViewPosition),dyp=dFdy(-vViewPosition);
          vec3 a=cross(dyp,normal),b=cross(normal,dxp);
          float det=dot(dxp,a);
          vec3 shift=dFdx(peelHeight)*a+dFdy(peelHeight)*b;
          normal=normalize(normal-sign(det)*shift/max(abs(det),length(shift)*2.251+1.e-11));
        }
      `)
  }
  return m
}
