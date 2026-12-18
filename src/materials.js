import {loadImage,fetchAsset} from './asset-load.js'
import * as T from '../vendor/three/three.module.js'
import {probeOrigin,localReflection} from './reflections.js'
import {roadSurface} from './surface.js'
import {sealGLSL} from './auckland/asphalt.js'
import {V,PI} from './mesh.js'
import {daylight} from './skylight.js'

// Estimated solar position 23:57:46 UTC, 27 October 2026 (photo GPS time).
// 65.8° elevation, bearing 4.2° clockwise from true north.
export const sunDir=V(.19126,.91201,-.36285).normalize()
export const asset=name=>window.localAssets?.[name]||new URL((import.meta.env?.BASE_URL||'./public/')+'assets/'+name,document.baseURI).href

export function pattern(w,h,paint){
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  paint(canvas.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=8
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  return tex
}
export const windTime={value:0}
export const windBands={value:new T.Vector4()},windEnvelope={value:new T.Vector4()}
export function advanceWind(dt){
  const t=windTime.value+=Math.min(.1,dt)
  // Primary motion, fine ripple and the two sidebands of the gust envelope.
  const fade=T.MathUtils.smoothstep(t,0,1.35)/512
  const wave=(out,a,b)=>out.set(Math.sin(a*t),Math.cos(a*t),Math.sin(b*t),Math.cos(b*t)).multiplyScalar(fade)
  wave(windBands.value,1.4,3.3)
  wave(windEnvelope.value,.49,2.31)
}
function foliage(map,plane){
  const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:plane ? .603 : .48})
  mat.shadowSide=T.DoubleSide
  mat.onBeforeCompile=s=>{
    s.uniforms.windTime=windTime
    if(plane)s.uniforms.bladeRange={value:new T.Vector2(19,26.7)}
    s.vertexShader='uniform vec2 bladeRange; uniform float windTime; varying vec2 shoot;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      shoot=uv;
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 p=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        float proximity=1.-smoothstep(${plane?'bladeRange.x,bladeRange.y,length(cameraPosition-modelMatrix[3].xyz)':'7.,11.9,length(cameraPosition-instanceMatrix[3].xyz)'});
        transformed*=proximity;
      #else
        vec3 p=(modelMatrix*vec4(position,1.)).xyz;
      #endif
      float gust=sin(windTime*1.4+dot(p,vec3(.45,.14,.21)));
      float ripple=sin(windTime*3.3+p.x*2.6+p.y*1.7+p.z*.97);
      float leafWind=(.019*gust+.005*ripple)*(.6+.4*sin(windTime*.91+p.z*.28));
      vec3 sway=vec3(1.,.31,.43)*leafWind*smoothstep(0.,1.35,windTime)*${plane?'1.53':'0.72'};
      #ifdef USE_INSTANCING
        mat3 basis=mat3(instanceMatrix);
        transformed+=transpose(basis)*sway*proximity/dot(basis[0],basis[0]);
      #else
        transformed+=sway*(.25+.75*uv.y);
      #endif
    `)
    // Thin-leaf diffusion and forward transmission. Avoid the hard lighting
    // transition at the back of a cluster of small, differently tilted leaves.
    s.fragmentShader='varying vec2 shoot;\n'+s.fragmentShader.replace('#include <lights_lambert_pars_fragment>',
      T.ShaderChunk.lights_lambert_pars_fragment.replace(
        'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
        `float NoL=dot(geometryNormal,directLight.direction);
        float through=pow(max(0.,dot(-geometryViewDir,directLight.direction)),5.);
        // Photosynthetic tissue scatters through either face, while the
        // surface wax produces a much narrower, nearly white reflection.
        vec3 halfRay=normalize(directLight.direction+geometryViewDir);
        float glint=pow(max(dot(geometryNormal,halfRay),0.),37.);
        float dotNL=${plane?'.328+.74*abs(NoL)+through*1.32':'.236+.683*abs(NoL)+through*.691'};
        reflectedLight.directDiffuse+=directLight.color*vec3(.082,.096,.073)*glint;`))
      .replace('#include <map_fragment>',`
        #ifdef USE_MAP
          diffuseColor*=texture2D(map,vMapUv,${plane?'-1.157':'-.79'});
          ${plane?'':`
            // Preserve the red flowers and sky-blue florets. Gently roll
            // off the lime-green highlights in the photographic foliage.
            vec3 leaf=diffuseColor.rgb;
            float green=smoothstep(-.043,.012,leaf.g-max(leaf.r,leaf.b));
            vec3 film=leaf*vec3(.86,.886,.983);
            film.b+=leaf.g*.068;
            film.r+=leaf.g*.036;
            film*=1.-.25*smoothstep(.134,.83,leaf.g);
            diffuseColor.rgb=mix(leaf,film,green);
          `}
        #else
          // The near leaf mesh carries its own profile and a fine network
          // of veins in the local lamina. Filter out subpixel venation.
          float t=shoot.y;
          float dist=abs(shoot.x-.5);
          float width=max(.0015,fwidth(dist)+fwidth(t));
          float vein=min(dist,min(abs(t-.733*dist-.051),abs(t-1.42*dist-.19)));
          float inner=1.-smoothstep(.005,.014+width,vein);
          float rib=abs(fract((t-.534*dist)*10.)-.5);
          float tissue=(1.-smoothstep(.023,.089+width,rib))*.088;
          float limit=1.-smoothstep(.073,.41,width);
          diffuseColor.rgb*=1.+limit*(.34*inner+tissue);
          diffuseColor.rgb*=.946+.054*cos(11.*t+4.*dist);
        #endif`)
      .replace('#include <opaque_fragment>',`
        ${plane?`
          float lightEdge=smoothstep(.103,.41,diffuseColor.g);
          #ifdef SUN_THROUGH_LEAVES
            // A translucent leaf filters the spectrum of light on the
            // next. The solar contribution here excludes open-sky rays.
            float transmitted=filteredLight.g/2.86;
            outgoingLight+=diffuseColor.rgb*vec3(1.648,2.46,.396)*transmitted;
            outgoingLight+=diffuseColor.rgb*(.079+.084*lightEdge);
            outgoingLight*=.793+.343*lightEdge;
            // Narrow clear gaps above a lower branch contribute a direct
            // yellow-green beam. Repeated passes through tissue leave
            // the shaded, distant centre of the crown cooler and darker.
            float deep=smoothstep(11.,36.,length(vViewPosition))*(1.-filteredLight.r);
            outgoingLight*=mix(vec3(1.),vec3(.715,.843,.373),deep);
            outgoingLight*=mix(vec3(1.),vec3(1.295,1.258,.613),smoothstep(.187,.856,outgoingLight.g));
          #else
            outgoingLight+=diffuseColor.rgb*(.092+.151*lightEdge);
          #endif
          // The new shoots below the canopy admit a larger proportion
          // of diffuse, green-filtered skylight than the mature upper tier.
          float lower=1.-smoothstep(26.,45.,length(vViewPosition));
          outgoingLight*=vec3(1.668,1.145,.297)*mix(vec3(1.),vec3(1.27,1.243,1.364),lower);
        `:`
          #ifdef GARDEN_SUN
            outgoingLight+=diffuseColor.rgb*vec3(.548,.821,.267)*filteredLight.g;
          #endif
          outgoingLight+=diffuseColor.rgb*.093;
        `}
        #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>plane?'plane':'bush'
  return mat
}
export async function materials(scene,quality,progress,relief=true){
  const loader=new T.TextureLoader(),mat={}
  let n=0
  async function image(file,normal=false){
    const url=asset(file)
    let t
    if(quality&&typeof createImageBitmap==='function'){
      try{
        const response=await fetchAsset(url)
        if(response.ok){
          const source=await createImageBitmap(await response.blob(),{
            imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none'
          })
          t=new T.Texture(source)
          t.flipY=false
          t.needsUpdate=true
        }
      }catch{/* The image loader can use its native decoder. */}
    }
    t??=await loadImage(loader,url)
    if(!quality&&typeof createImageBitmap==='function'){
      const {width,height}=t.image
      const limit=/^(bark|road|plane)/.test(file)?1536:file.startsWith('detail/')?768:1024
      const size=limit/Math.max(width,height)
      if(size<1){
        try{
          t.image=await createImageBitmap(t.image,{
            resizeWidth:Math.round(size*width),resizeHeight:Math.round(size*height),
            imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none',resizeQuality:'high'
          })
          t.flipY=false
        }catch{/* Use the original map on browsers without resize support. */}
      }
    }
    if(!normal)t.colorSpace=T.SRGBColorSpace
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=quality===0?4:8
    progress(++n)
    return t
  }
  const skyTask=daylight(asset('daylight.bin'),!quality)
  const base=(options={})=>new T.MeshLambertMaterial({vertexColors:true,...options})
  const pbr=(options={})=>new T.MeshStandardMaterial({vertexColors:true,...options})
  mat.paint=base()
  mat.detail=base()
  mat.detail.userData.limit=54
  mat.metal=pbr({roughness:.36,metalness:.48})
  mat.iron=base()
  mat.iron.userData.casts=false
  mat.glass=pbr({color:0x485b68,metalness:.38,roughness:.085,envMapIntensity:1.05})
  reflections(mat.glass)
  mat.stripe=base({polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  mat.stripe.userData.casts=false
  mat.far=base({side:T.DoubleSide})
  mat.far.userData.casts=false
  const scans=[
    ['road',4.65,[.297,.304,.277],.526],['path',2.8,[1.66,2.28,3.08],.35],
    ['aggregate',2.45,[1,1.22,1.5],.42],['earth',1.7,[.85,.85,.9],.6],
    ['lawn',2.1,[.453,.934,.539],.72],['grass',2.1,[1.255,2.4,2.88],.65],
    ['bark',2.4,[1.93,2.22,2.29],.72]
  ]
  await Promise.all([
    ...[['siding','white_planks_clean'],['roof','corrugated_iron_03']].map(async([key,name])=>{
      const [map,normalMap]=await Promise.all([image('detail/'+name+'_diff.jpg'),image('detail/'+name+'_nor_gl.jpg',true)])
      if(key==='roof'){
        map.repeat.set(.615/4.65,.615/2.7)
        normalMap.repeat.copy(map.repeat)
        mat.roof=pbr({map,normalMap,roughness:.57,metalness:.23,side:T.DoubleSide,color:new T.Color(6.06,5.43,5.42)})
        mat.roof.normalScale.set(.81,.81)
        mat.roof.userData.tile=.615
      }else{
        mat.siding=pbr({map,normalMap,roughness:.67,metalness:.015,color:new T.Color(2.118,2.54,2.88)})
        mat.siding.normalScale.set(.66,.66)
      }
    }),
    ...['cliff_side','seaside_rock','sand_02','coast_sand_01','coast_depth'].map(async name=>{
      mat[name]=await image('detail/'+name+'.jpg',true)
    }),
    image('detail/short_grass.jpg',true).then(t=>{mat.shortGrass=t.image}),
    ...(quality?['01','03'].map(async key=>{
      mat['forest'+key]=(await image('detail/forest_ground_'+key+'.webp',true)).image
    }):[]),
    ...[['stoneGrain','worn_asphalt_diff'],['fractures','cracked_concrete_02_diff'],['moss','moss']].map(async([key,name])=>{
      mat[key]=await image('detail/'+name+'.jpg')
    }),
    ...scans.map(async ([id,tile,tint,k])=>{
      const [map,normalMap]=await Promise.all([image(id+'_diff.jpg'),image(id+'_nor_gl.jpg',true)])
      const m=mat[id]=(id==='road'?pbr:base)({map,normalMap,color:new T.Color(...tint),normalScale:new T.Vector2(k,k)})
      if(id==='road')m.roughness=.925
      m.userData.tile=tile
      if(id!=='bark')m.userData.casts=false
    }),
    ...[['brick','brick_wall_001',3],['plaster','painted_plaster_wall',2],['rock','stone_tile_wall',2]].map(async ([id,name,tile])=>{
      mat[id]=base({map:await image(name+'.jpg'),color:new T.Color().setScalar(id==='brick'?1.3:1.92)})
      mat[id].userData.tile=tile
    }),
    ...((quality&&relief)?['bark','road']:[]).map(async id=>{
      const map=await image('detail/'+id+'_surface.jpg',true)
      map.userData.steps=quality===1?9:15
      mat[id+'Relief']=map
    }),
    ...(quality?[image('lamina.png').then(t=>{
      t.anisotropy=4
      t.wrapS=t.wrapT=T.ClampToEdgeWrapping
      mat.lamina=t
    })]:[]),
    ...['plane','garden'].map(async id=>{
      const t=await image(id+'.png')
      t.anisotropy=2
      t.wrapS=t.wrapT=T.ClampToEdgeWrapping
      mat[id]=foliage(t,id==='plane')
    })
  ])
  const hdr=await skyTask
  const sky=new T.Mesh(new T.SphereGeometry(3300,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{sky:{value:hdr},sun:{value:sunDir},offset:{value:2437/4096-.5-Math.atan2(sunDir.z,sunDir.x)/(2*PI)}},
    vertexShader:`varying vec3 dir;
    void main(){dir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader:`uniform sampler2D sky;uniform vec3 sun;uniform float offset;varying vec3 dir;
    void main(){
      vec3 d=normalize(dir);
      // Reorient the sky photograph to put its sun at the same position
      // as the light. Feather the correction to zero at the horizon.
      vec3 axis=normalize(vec3(-sun.z,0.,sun.x));
      // Expand the low cloud bank gently so that the upper field of
      // view resolves the broken cumulus above the marine haze. Leave
      // both the horizon and the measured solar altitude fixed.
      float baseAngle=asin(clamp(d.y,-1.,1.));
      float elevation=baseAngle*(1.+.231*(1.-smoothstep(.29,.88,d.y))*smoothstep(-.02,.1,d.y));
      d=vec3(d.x*cos(elevation)/max(.0001,cos(baseAngle)),sin(elevation),d.z*cos(elevation)/max(.0001,cos(baseAngle)));
      float angle=(.83755-asin(sun.y))*smoothstep(.02,.88,d.y);
      d=d*cos(angle)+cross(axis,d)*sin(angle)+axis*dot(axis,d)*(1.-cos(angle));
      vec3 radiance=texture2D(sky,vec2(atan(d.z,d.x)*0.15915494+.5+offset,asin(clamp(d.y,-1.,1.))*.31830989+.5)).rgb;
      // Keep the clear blue at elevation, retaining the full illuminance
      // of the horizon, sun disc and bright cloud edges.
      float angleUp=smoothstep(-.04,.53,normalize(dir).y);
      float blue=smoothstep(.081,.341,(radiance.b-radiance.r)/max(.26,radiance.b));
      float openAir=blue*(1.-smoothstep(.221,.61,radiance.r))*smoothstep(-.023,.134,normalize(dir).y);
      vec3 cloud=mix(vec3(1.514,1.613,1.782),vec3(2.003,2.05,2.03),angleUp);
      vec3 air=mix(vec3(.592,1.024,1.672),vec3(.912,1.311,2.036),angleUp);
      radiance*=mix(cloud,air,openAir);
      // Separate clear air from white edges using the sky photograph's
      // own chroma. Keep the horizon, neutral clouds and solar halo.
      float depth=smoothstep(.013,.329,normalize(dir).y);
      float azure=smoothstep(.309,.689,1.-radiance.r/max(.021,radiance.b));
      float veil=1.-smoothstep(.88,1.62,radiance.g);
      float corona=1.-smoothstep(.723,.978,dot(normalize(dir),sun));
      radiance*=mix(vec3(1.),vec3(.516,.697,1.055),depth*azure*veil*corona);
      gl_FragColor=vec4(min(vec3(120.),radiance),1.);
    }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=100
  scene.add(sky)
  return mat
}

// Canvas type stays sharp on street plates at close range, including macrons.
export function label(b,str,w,h,bg,fg,size=.68,font='Arial',border=false){
  const key='text-'+[str,w,h,bg,fg,size,font,border].join('/')
  if(!b.mat[key]){
    const map=pattern(Math.ceil(w/h*128),128,(ctx,W,H)=>{
      ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)
      ctx.fillStyle=fg;ctx.strokeStyle=fg;ctx.lineWidth=3.5
      if(border)ctx.strokeRect(5,5,W-10,H-10)
      ctx.font='bold '+(H*size)+'px '+font
      ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.fillText(str,W/2,H*.53,W*.91)
    })
    b.mat[key]=new T.MeshLambertMaterial({map,vertexColors:true})
    b.mat[key].userData.casts=false
  }
  return (x,y,z)=>b.face(key,0xffffff,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],[0,0,1,0,1,1,0,1])
}

// Keep the high frequency branch silhouettes in polished surfaces. The
// filtered PMREM alone is too soft on a windscreen. During cube capture the
// sampler points at an empty texture, never at the active framebuffer.
export const reflectedStreet={value:new T.CubeTexture()}
export function reflections(mat,car=false){
  mat.customProgramCacheKey=()=>car||'windows'
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{reflectedStreet,probeOrigin})
    if(car==='house'){
      s.vertexShader='varying vec2 paneUV;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n paneUV=uv;')
      s.fragmentShader='varying vec2 paneUV;\n'+s.fragmentShader
    }
    s.fragmentShader='uniform samplerCube reflectedStreet;\n'+localReflection+s.fragmentShader
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      // Float roundoff can put the dot product a fraction above one at
      // normal incidence. A negative base poisons the fractional powers
      // below, then every lens mip level containing that single pixel.
      float angle=1.-min(1.,abs(dot(normal,eye)));
      vec3 reflected=transformNormalByInverseViewMatrix(reflect(-eye,normal),viewMatrix);
      vec3 environment=min(vec3(3.),textureLod(reflectedStreet,streetRay(reflected,vViewPosition,.55),.55).rgb);
      ${car==='mirror'?`
        outgoingLight=.714*environment+.144*outgoingLight;
      `:car==='house'?`
        // Plane behind the glass for the curtain, then intersect the ray
        // with the walls and back of a recessed interior. The shift between
        // exterior reflections and fabric is most visible walking past a bay.
        vec3 worldN=transpose(mat3(viewMatrix))*normal;
        vec3 worldEye=transpose(mat3(viewMatrix))*eye;
        vec3 U=normalize(cross(vec3(.0001,1.,0.),worldN));
        vec3 pos=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
        float facing=max(.12,abs(dot(worldEye,worldN)));
        vec2 ray=-vec2(dot(worldEye,U),worldEye.y)/facing;
        vec2 curtainUV=paneUV+ray*vec2(.128,.073);
        float seed=fract(9.41*vColor.r+23.71*vColor.b);
        float a=curtainUV.x*(47.+15.*seed)+seed*43.;
        float fold=.65+.233*sin(a+.3*sin(a*1.87))+.094*sin(a*2.+seed);
        float gap=mix(.12,.47,seed);
        float fabric=smoothstep(gap-.047,gap+.037,abs(curtainUV.x-.5)+.04*sin(curtainUV.y*5.+seed));
        vec3 cloth=mix(vec3(.098,.092,.081),vec3(.215,.18,.141),seed)*fold;
        float channel=min(min(paneUV.x,paneUV.y),min(1.-paneUV.x,1.-paneUV.y));
        float inset=.26+.74*smoothstep(.0,.082,channel);
        vec2 mid=paneUV-.5;
        vec2 edge=(sign(ray)*vec2(1.58,.78)-mid)/vec2(abs(ray.x)<.0001?.0001:ray.x,abs(ray.y)<.0001?.0001:ray.y);
        float travel=min(3.41,min(edge.x,edge.y));
        vec2 farUV=mid+ray*travel;
        float horizontal=step(edge.y,edge.x);
        float ledge=1.-smoothstep(.021,.04,abs(farUV.y-.176));
        vec3 room=vec3(.021,.019,.017)*(.41+.48*horizontal+.43*sin(3.7*farUV.x+seed)+.175*ledge);
        room+=vec3(.028,.035,.042)*smoothstep(.41,.54,farUV.y);
        float curtainLight=.28+.72*smoothstep(.0,.26,dot(outgoingLight,vec3(.31,.6,.09))+.025);
        vec3 interior=mix(room,cloth*curtainLight,fabric)*inset;
        float fresnel=.121+.44*pow(angle,3.7);
        outgoingLight=outgoingLight*.32+interior+environment*fresnel;
      `:`
        vec3 pos=cameraPosition-mat3(transpose(viewMatrix))*vViewPosition;
        float fold=dot(pos.xz,vec2(52.))+.004*sin(pos.y*4.);
        float drape=(.65+.27*sin(fold)+.08*sin(fold*2.9))*smoothstep(.65,.94,cos(dot(pos.xz,vec2(4.3))));
        outgoingLight+=vec3(.013,.019,.019)+vec3(.095,.082,.07)*drape+environment*(.16+.21*pow(angle,2.));
      `}
      #include <opaque_fragment>`)
  }
}

// The scanned surfaces tile over metres. Add larger variations at street
// scale so that successive panels and bays never repeat the same wear.
const surfaceNoise=`
float hash12(vec2 p){
 vec3 q=fract(p.xyx*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float grain(vec2 p){
 vec2 i=floor(p),u=fract(p);
 u=u*u*(3.-2.*u);
 return mix(mix(hash12(i),hash12(i+vec2(1,0)),u.x),
            mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),u.x),u.y);
}`
function variation(mat,name,code,detail={},surface){
  mat.customProgramCacheKey=()=>name
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 site;\n'+s.vertexShader.replace('#include <project_vertex>',`
      site=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`)
    let declare=''
    for(const [key,tex] of Object.entries(detail)){
      s.uniforms[key]={value:tex}
      declare+='uniform sampler2D '+key+';\n'
    }
    if(name==='road')declare+=sealGLSL
    s.fragmentShader=declare+'varying vec3 site;\n'+surfaceNoise+'\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      ${code}
    `)
    if(surface)roadSurface(s,surface)
    if(name==='road')s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      // The asphalt itself supplies the contrast. Scaling reflected
      // sunlight by its own brightness magnifies dark patches at noon.
      reflectedLight.indirectSpecular*=.318;
      reflectedLight.indirectDiffuse*=vec3(1.011,1.008,.983);
      reflectedLight.directSpecular*=.713;
      reflectedLight.directDiffuse*=vec3(.957,.983,1.013);
    `)
  }
}
export function weathering(mat){
  variation(mat.bark,'bark',`
    vec2 p=vMapUv*8.;
    float m=grain(p)+.45*grain(p*2.8)+.17*grain(p*7.)+.085*grain(p*17.);
    float pale=smoothstep(.91,.96,m);
    float olive=smoothstep(.64,.69,m);
    diffuseColor.rgb*=mix(vec3(.63,.652,.673),vec3(1.19,1.16,.98),olive);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.317,.188)+.32*diffuseColor.rgb,pale*(.24+.72*smoothstep(.41,1.78,vMapUv.y)));
  `)
  variation(mat.stripe,'paintWear',`
    vec2 p=site.xz;
    vec2 coverageWidth=fwidth(p);
    float limit=1.-smoothstep(.004,.025,max(coverageWidth.x,coverageWidth.y));
    float m=grain(p*27.)+.6*grain(p*83.);
    float chip=texture2D(grit,p*.498).g;
    // All raised linework shares abrasion at the same physical scale.
    // Modulate the coverage at close range and integrate chips at distance.
    float abrasion=grain(p*64.)+.244*grain(p*189.);
    float weather=grain(p*1.33)+.28*grain(p*14.3);
    float wear=1.-smoothstep(.19,.41,abrasion);
    float scuff=(.13+.33*limit)*smoothstep(.27,1.05,weather);
    diffuseColor.rgb*=1.-wear*scuff;
    diffuseColor.rgb*=.60+.41*smoothstep(.36,1.17,m);
    diffuseColor.rgb*=1.+(.48-smoothstep(.019,.097,chip))*.144*limit;
    if(m<.21)discard;`,{grit:mat.stoneGrain})
  variation(mat.siding,'clapboards',`
    vec2 side=vec2(site.x+site.z,site.y);
    float brush=grain(side*vec2(.41,24.))+.2*grain(side*vec2(24.,129.));
    float streak=grain(side*vec2(13.,.94))*grain(side*vec2(27.,.47));
    diffuseColor.rgb*=.953+.124*brush-.10*streak;
  `)
  variation(mat.roof,'corrugatedIron',`
    float streak=grain(vMapUv*vec2(22.,.5))+.41*grain(vMapUv*vec2(186.,3.));
    diffuseColor.rgb*=.875+.16*streak;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.122,.043),.18*smoothstep(1.02,1.35,streak));
  `)
  variation(mat.paint,'timber',`
    vec2 p=vec2(site.x+site.z,site.y);
    float fleck=grain(p*vec2(3.,.78))+.33*grain(p*vec2(36.,5.3));
    float fiber=grain(p*vec2(355.,3.1));
    diffuseColor.rgb*=.887+fleck*.119+fiber*.055;
  `)
  for(const id of ['road','path','lawn','aggregate']){
    variation(mat[id],id,`
      vec2 p=site.xz;
      float d=grain(p*.57)+.42*grain(p*1.38)+.14*grain(p*5.2);
      ${id==='road'?`
        diffuseColor.rgb*=binderGain(map,vMapUv);
        float age=grain(p*.057)+.296*grain(p*.279);
        float distress=grain(p*.141)+.316*grain(p*.791)+.112*grain(p*6.155);
        vec3 chip=texture2D(stoneGrain,p*.563).rgb;
        float crack=texture2D(fractures,p*.177).g;
        float split=1.-smoothstep(.028,.061,crack);
        // Restrict cracks to older patches. Recover the warm scoria
        // flecks within the grey basalt at pedestrian viewing distances.
        diffuseColor.rgb*=vec3(.988,1.018,1.082)*(.861+.089*age+.067*d+.052*distress);
        diffuseColor.rgb*=.913+.137*wornBinder(chip);
        diffuseColor.rgb+=vec3(.034,.032,.023)*smoothstep(.121,.312,chip.g);
        diffuseColor.rgb*=1.-.34*split*smoothstep(.63,.86,distress);
      `:id==='lawn'?`
        diffuseColor.rgb*=mix(vec3(.94,.78,.71),vec3(1.2,1.18,1.1),smoothstep(.28,1.34,d));
        // Fine leaf litter, dry patches and subtle variations in the
        // direction of the cut break up large lawns at walking height.
        float thatch=grain(.93*p)+.46*grain(p*3.13)+.19*grain(p*18.7);
        float dry=smoothstep(.944,1.33,thatch);
        float height=grain(vec2(p.x*.29,p.y*.77))+.22*grain(p*5.27);
        diffuseColor.rgb*=mix(vec3(.675,.742,.923),vec3(1.14,1.14,1.),height);
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.26,.896,.789),dry);
        float speck=grain(p*41.17)+.177*grain(p*109.);
        diffuseColor.rgb*=1.+.221*(speck-.55);
      `:`
        vec2 broken=p*.46+.026;
        float crack=texture2D(fractures,broken).g;
        vec3 lichen=texture2D(moss,p*.38).rgb;
        float stain=smoothstep(.924,1.24,d)*smoothstep(.073,.22,lichen.g);
        diffuseColor.rgb*=.778+d*.211;
        diffuseColor.rgb*=.72+.28*smoothstep(.04,.087,crack);
        diffuseColor.rgb=mix(diffuseColor.rgb,lichen*vec3(1.,.78,1.06),.63*stain);
      `}
    `,id==='road'?{stoneGrain:mat.stoneGrain,fractures:mat.fractures}:id==='lawn'?{}:{fractures:mat.fractures,moss:mat.moss},id==='road'?mat.roadRelief:null)
  }
}
