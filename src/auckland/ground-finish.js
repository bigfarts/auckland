import * as T from '../../vendor/three/three.module.js'
import {measuredSurface} from '../surface.js'
import {coastScan} from './shore-material.js'
import {home} from './archive.js'
import {rainGround} from './rain-tags.js'
import {accessDetail} from './access-material.js'
import {deckGLSL} from './airport-finish.js'

// A texture array keeps all the measured normal fields in one sampler,
// even on WebGL implementations limited to 16 fragment texture units.
export function groundNormals(mat){
  if(mat.groundNormals)return mat.groundNormals
  const order=['road','lawn','path','earth','aggregate',mat.aggregate.map,mat.earth.map,mat.stoneGrain,mat.fractures,mat.path.map,mat.moss,
    mat.cliff_side,mat.seaside_rock,mat.sand_02,mat.coast_sand_01,mat.coast_depth]
  const n=[512,1024,1536][mat.plantQuality||0]
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  const g=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  const pixels=new Uint8Array(n*n*4*order.length)
  for(let i=0;i<order.length;i++){
    const source=typeof order[i]==='string'?mat[order[i]].normalMap.image:order[i].image
    // The low memory path hands us pre-flipped ImageBitmaps.
    const flip=typeof ImageBitmap!=='undefined'&&source instanceof ImageBitmap
    g.setTransform(1,0,0,flip?1:-1,0,flip?0:n)
    g.drawImage(source,0,0,n,n)
    pixels.set(g.getImageData(0,0,n,n).data,i*n*n*4)
  }
  const tex=new T.DataArrayTexture(pixels,n,n,order.length)
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=4
  tex.needsUpdate=true
  mat.groundNormals=tex
  return tex
}
const c=Math.cos(home.angle),s=Math.sin(home.angle)
const grain=`
uniform highp sampler2DArray normalLayers;
vec3 stoneLayer(vec2 uv,float layer){
  vec4 value=texture(normalLayers,vec3(uv,layer));
  return sRGBTransferEOTF(value).rgb;
}
vec2 landSlope=vec2(0.);
float landRoughness=.89;
float fleckHash(vec2 v){
  vec3 a=fract(v.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float flecks(vec2 v){
  vec2 a=floor(v),f=fract(v);f=f*f*(3.-2.*f);
  return mix(mix(fleckHash(a),fleckHash(a+vec2(1.,0.)),f.x),
    mix(fleckHash(a+vec2(0.,1.)),fleckHash(a+1.),f.x),f.y);
}
vec2 relief(vec2 uv,float layer){
  vec3 n=texture(normalLayers,vec3(uv,layer)).xyz*2.-1.;
  return n.xy/max(.42,n.z);
}
${coastScan}
vec3 turfSurface(vec2 p,vec3 tint,float exposed){
  vec2 detail=p/2.1;
  vec3 fibre=texture2D(turf,detail).rgb;
  vec3 second=texture2D(turf,vec2(p.y,-p.x)*.377).rgb;
  float deep=flecks(p*.133);
  float strip=flecks(p*vec2(.2,.83)+.74)+.17*flecks(p*2.6);
  float leaf=flecks(p*2.98)+.49*flecks(p*10.46);
  float thatch=deep*.46+strip*.26+leaf*.37;
  // Infer the state of the grass from the green excess in the aerial
  // image. Limit the signal to broad, sunlit regions with healthy chroma,
  // so a roof, a passing car or a baked shadow cannot appear in the grass.
  float moist=clamp((tint.g-tint.r)*8.6+.55-.21*exposed,0.,1.);
  float sand=0.;
  if(photoArea.z>0.){
    vec2 st=((p-photoArea.xy)/1200.-.5)*photoArea.z+.5;
    float lod=clamp(log2(max(1.,.0018/max(.00005,1.-photoArea.z))),0.,1.35);
    vec3 nearRGB=textureLod(aerialImage,st,lod).rgb;
    float chroma=(nearRGB.g-nearRGB.r)*.63+(nearRGB.g-nearRGB.b)*.37;
    float green=smoothstep(.005,.037,chroma)*smoothstep(.032,.107,nearRGB.g);
    float ratio=chroma/max(.071,nearRGB.g);
    float ochre=(nearRGB.r-nearRGB.b)/max(.08,nearRGB.r);
    moist=mix(moist,clamp(2.84*ratio-.241,0.,1.),green*.83);
    sand=smoothstep(.134,.62,ochre)*smoothstep(.052,.197,nearRGB.r)*(1.-green);
  }
  float dry=smoothstep(.767,1.092,thatch+.046*exposed+.099*(1.-moist)+.092*sand);
  vec3 pigment=mix(vec3(.188,.325,.147),vec3(.094,.265,.134),moist);
  vec3 grass=mix(fibre,second,.214)*pigment;
  grass*=mix(vec3(.59,.627,.715),vec3(1.168,1.095,.996),smoothstep(.249,.934,strip));
  grass*=mix(vec3(1.),vec3(1.456,.865,.779),dry);
  grass*=.787+.30*leaf;
  grass*=.704+.322*exposed;
  float scale=length(fwidth(p));
  float blades=1.-smoothstep(.029,.172,scale);
  float loose=0.;
  if(blades>.002)loose=blades*(flecks(p*38.76)+.27*flecks(p*117.)-.626);
  grass*=1.+.284*loose;
  // Matting, dormant grass and soil show through in isolated patches.
  float mottled=thatch+.058*loose+.135*sand-.073*moist;
  float trampled=smoothstep(.988,1.201,mottled);
  if(trampled>.008){
    vec3 earth=stoneLayer(p*.469,6.)*vec3(.849,.772,.607);
    grass=mix(grass,earth,.715*trampled);
  }
  landSlope=relief(detail,1.)*(.836+loose*.41);
  landRoughness=.986;
  return grass;
}
${deckGLSL}
// Reclaimed land is cast in bays. Align their long axes with the
// finger wharves and rotate at the two faces of the container terminal.
vec3 castConcrete(vec2 p,vec3 pavement,vec3 cracks){
  vec2 axis=vec2(.943,.333);
  if(p.x>2720.)axis=p.y< -1691.?vec2(.993,.118):vec2(.982,-.189);
  else if(p.x>620.&&p.x<990.&&p.y< -1830.)axis=vec2(.928,.373);
  vec2 pitch=vec2(3.619,5.946);
  deckBasis(p,axis,pitch);
  vec2 st=mat2(axis.x,-axis.y,axis.y,axis.x)*p;
  vec2 slab=st/pitch;
  float joinWidth=max(.00036,max(fwidth(slab.x),fwidth(slab.y)));
  vec2 edge=abs(fract(slab+.5)-.5);
  float d=min(edge.x,edge.y);
  float seam=(1.-smoothstep(.0008,.0021+joinWidth*.68,d))*min(1.,.0051/joinWidth);
  float id=fleckHash(floor(slab));
  float salt=flecks(st*.331)+.274*flecks(st*1.873);
  float bronze=flecks(st*.096)*.67+flecks(st*vec2(.51,.123))*.33;
  float spall=1.-smoothstep(.015,.151,cracks.g);
  float cut=(1.-smoothstep(.001,.023,d))*(.296+.7*salt);
  vec2 uv=st*.457+vec2(.193,.691)*id;
  vec3 grit=stoneLayer(uv,7.);
  vec3 aggregate=stoneLayer(uv*.653,5.);
  float exposed=smoothstep(.45,.915,bronze);
  vec3 cement=vec3(.297,.291,.273)*(.651+.247*salt+.262*id);
  cement*=mix(vec3(.871,.862,.861),vec3(1.14,1.113,1.038),bronze);
  cement*=.74+.97*grit.r+aggregate.r*.177;
  cement=mix(cement,pavement*.73,.21);
  cement*=1.-.493*spall*exposed;
  cement*=1.-.731*seam-.107*cut;
  landSlope=relief(uv,4.)*.29+relief(st*.247,2.)*.213;
  landRoughness=.847-.108*salt+.118*seam;
  return cement;
}
vec3 weatheredChip(vec2 p,vec2 uv,vec3 colour,vec3 old,float coating,float paint){
  vec2 chips=p*.534;
  vec3 grit=stoneLayer(chips,7.);
  float patchTone=flecks(p*.295)+.31*flecks(p*.751)+.117*flecks(p*4.684);
  float fade=smoothstep(.58,.656,patchTone);
  float macro=flecks(p*.074)+.31*flecks(p*.801);
  float split=1.-smoothstep(.036,.084,old.g);
  float fleck=smoothstep(.036,.183,grit.g);
  colour*=.788+.187*fade+.081*macro;
  colour*=.811+.343*fleck;
  colour+=vec3(.037,.034,.029)*smoothstep(.193,.381,grit.g);
  colour*=1.-.364*split*smoothstep(.52,.9,patchTone);
  colour*=clamp(coating,.66,1.);
  landRoughness=.935-.095*fade;
  #ifdef RELIEF_STEPS
    vec3 surface=texture2D(reliefMap,uv).rgb;
    landRoughness=clamp(landRoughness+1.876*(surface.b-.931),.682,.985);
    colour*=clamp(1.+1.08*(surface.r-.966),.74,1.065);
  #endif
  landSlope=relief(uv,0.)*mix(.484,.255,paint);
  return colour;
}
vec2 binderUV(vec2 xz){
  vec2 uv=xz/4.65;
  #ifdef RELIEF_STEPS
    vec3 v=transpose(mat3(viewMatrix))*vViewPosition;
    float nearAmount=1.-smoothstep(4.9,11.3,length(v));
    vec2 slope=vec2(v.x*${c}+v.z*${s},v.z*${c}-v.x*${s});
    vec2 ray=slope*(.0138/4.65)*nearAmount/max(.89,v.y);
    uv=surfaceUV(uv,ray,dFdx(uv),dFdy(uv));
  #endif
  return uv;
}
${accessDetail}
`
export const terrainGrain=grain.slice(0,grain.indexOf('vec3 turfSurface'))
export function groundFinish(shader,mat,library=grain){
  shader.uniforms.normalLayers={value:groundNormals(mat)}
  shader.fragmentShader=shader.fragmentShader
    .replace('vec3 groundTexture(',library+'\nvec3 groundTexture(')
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=landRoughness;')
    .replace('#include <normal_fragment_maps>',`
      vec3 reliefAxis=vec3(landSlope.x*${c}-landSlope.y*${s},0.,landSlope.y*${c}+landSlope.x*${s});
      reliefAxis+=vec3(rockSlope.x*${c}-rockSlope.z*${s},rockSlope.y,rockSlope.z*${c}+rockSlope.x*${s});
      normal=normalize(normal+mat3(viewMatrix)*reliefAxis);
    `)
  if(mat.roadRelief)measuredSurface(shader,mat.roadRelief)
  if(library===grain)rainGround(shader)
}

// Detached strata and rockfall use the same projections, wet line and
// measured surface response as the attached face of the headland.
export function coastalStone(mat){
  const rock=new T.MeshStandardMaterial({vertexColors:true,roughness:.863,side:T.DoubleSide})
  rock.customProgramCacheKey=()=> 'Auckland outcrops'
  rock.onBeforeCompile=shader=>{
    const frame=`
      varying vec4 terrainFrame;
      varying vec2 cellPosition;
    `
    shader.vertexShader=frame+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 surveyPoint=(modelMatrix*vec4(position,1.)).xyz;
      cellPosition=vec2(surveyPoint.x*${c}+surveyPoint.z*${s},surveyPoint.z*${c}-surveyPoint.x*${s})+vec2(${home.x},${home.z});
      terrainFrame=vec4(normal,surveyPoint.y+${home.alt});
    `)
    shader.fragmentShader=frame+shader.fragmentShader
      .replace('#include <map_pars_fragment>',`
        const vec3 beachSection=vec3(1.,0.,0.);
        vec3 groundTexture(vec2 p){
          vec3 col;
          shoreFinish(p,.611,1.,vec3(.09),vec3(.09),col);
          return col;
        }
      `)
      .replace('#include <map_fragment>','diffuseColor.rgb*=groundTexture(cellPosition);')
    groundFinish(shader,mat,terrainGrain)
  }
  return rock
}
