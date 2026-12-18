import * as T from '../../vendor/three/three.module.js'

// Emission is in exterior scene-linear units. The camera grades the incoming
// daylight in post, including objects reflected by other surfaces. Cancel
// that attenuation on the lamp component alone, keeping blinds and reflected
// daylight responsive to the sky.
export const lampExposure=`
uniform vec3 sceneGrade;
uniform float nightLevel;
uniform float localHours;
vec3 luminous(vec3 source){
  return source*smoothstep(.052,.836,nightLevel)/max(sceneGrade,vec3(.009));
}
`

export const skyLobe=`
uniform sampler2D weatherSky;
uniform float weatherMode;
vec3 exteriorSky(vec3 ray,float mip){
  vec3 v=normalize(ray);
  vec2 skyUV=vec2(.5+atan(v.z,v.x)*.159154943,.5+asin(clamp(v.y,-1.,1.))*.318309886);
  vec3 skyRGB=textureLod(weatherSky,skyUV,mip).rgb;
  return skyRGB/max(sceneGrade,vec3(.009));
}
`

// Adjoining panes share a tenant and an occupation schedule. Source the
// variation from the stable building id and bay, never the frame number.
// Integrate towards the mean illuminated area on the outermost skyline.
export const occupied=lampExposure+`
float tenantRandom(vec2 a){
  vec3 f=fract(a.xyx*vec3(.13791,.11923,.10339));
  f+=dot(f,f.zxy+33.33);
  return fract((f.y+f.z)*f.x);
}
vec3 lampPalette(float choice,bool house){
  vec3 amber=mix(vec3(1.,.382,.128),vec3(1.,.765,.512),smoothstep(.03,.743,choice));
  vec3 white=mix(vec3(1.,.893,.689),vec3(.779,.91,1.),smoothstep(.523,.987,choice));
  return mix(amber,white,smoothstep(house?.839:.197,house?.993:.652,choice));
}
vec3 tenancy(float form,float key,vec2 panes,float footprint){
  bool shop=form>=16.&&form<25.||form>=26.&&form<32.;
  bool house=form==5.||form==6.||form>=11.&&form<16.;
  bool deck=form==9.;
  bool shed=form==7.||form==25.;
  float storey=max(0.,floor(panes.y));
  float row=tenantRandom(vec2(storey,key+16.27));
  float cluster=tenantRandom(vec2(12.73,key+.22));
  float width=shop?96.:house?(form>10.?1.:2.):2.+floor(5.*cluster);
  float grouping=floor((panes.x+floor(width*row))/width);
  vec2 bay=vec2(grouping+key*3.275,storey);
  float unit=tenantRandom(bay+1.6);
  float value=tenantRandom(bay+17.68);
  float choice=tenantRandom(bay+8.83);
  // The clock wraps after the low demand hours. Lights fade independently
  // as residents return, offices close and shops trade into the evening.
  float h=mod(localHours+20.,24.)+4.;
  float breakfast=smoothstep(4.21,7.71,h);
  float office=breakfast*(1.-smoothstep(17.65,22.82,h));
  float trade=breakfast*(1.-smoothstep(19.37,23.49,h));
  float evening=breakfast*(1.-smoothstep(21.21,25.38,h));
  float chance=house?.044+.621*evening:shop?.207+.733*trade:
    deck?.963:shed?.093+.416*office:.121+.383*office+.195*trade;
  // The sum of two uniforms is trapezoidal. Invert its CDF to retain
  // the intended fraction of lit spaces at every hour while keeping
  // offices on a common floor more correlated than adjacent apartments.
  float mixRow=house?.187:.387;
  float range=1.-mixRow;
  float cutoff=.5*mixRow/range;
  float threshold=chance<cutoff?sqrt(2.*chance*range*mixRow):
    chance>1.-cutoff?1.-sqrt(2.*(1.-chance)*range*mixRow):chance*range+.5*mixRow;
  float floorKey=mix(unit,row,mixRow);
  float on=1.-smoothstep(threshold-.043,threshold+.029,floorKey);
  float detail=1.-smoothstep(.411,1.711,footprint);
  float level=mix(chance*.64,on,detail);
  float intensity=(house?.292:shop?.622:deck?.063:shed?.157:.368)*(.561+.976*value);
  vec3 lamp=lampPalette(.614*choice+.214*cluster+.172*row,house);
  if(deck)lamp=vec3(.947,.829,.643);
  return luminous(lamp*level*intensity);
}
`

// Retail and wayfinding signs share the same texture atlas. Label the
// light-box faces separately so pole plates, kerb notices and sign backs
// keep their daylight reflectance. The clock is illustrative, never a
// source of actual opening hours.
export function signLight(text,kind){
  if(!text||kind!=='shopfront'&&kind!=='shop')return 0
  let seed=0
  for(let i=0;i<text.length;i++)seed=(Math.imul(seed,31)+text.charCodeAt(i))>>>0
  const late=/restaurant|grill|pizza|burger|bar\b|hotel|takeaway|noodle|kebab|diner|curry|chicken|thai|sushi|food|night/i.test(text)
  const day=/centre|college|school|church|library|tutor|dental|dentist|clinic|therapy|vet\b|museum|academy/i.test(text)
  return Math.round((late?171:day?18:kind==='shopfront'?75:39)+seed%(late?82:day?46:85))
}

export function illuminateLabels(face,geometry,lights){
  if(!lights.some(Boolean))return
  geometry.setAttribute('letterLight',new T.Uint8BufferAttribute(lights,1,true))
  face.customProgramCacheKey=()=> 'Lit retail lettering'
  face.onBeforeCompile=s=>{
    s.vertexShader='attribute float letterLight; varying float signFlux;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nsignFlux=letterLight;')
    s.fragmentShader='varying float signFlux;\n'+lampExposure+s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      if(signFlux>.001&&nightLevel>.001){
        float h=mod(localHours+20.,24.)+4.;
        // Atlas codes 254 and 255 identify station and backlit panels.
        // Keep the outdoor sign's original timing and brightness.
        float flux=signFlux>.994&&signFlux<.998?189./255.:signFlux;
        float end=19.6+flux*5.89;
        float elapsed=smoothstep(4.76,7.24,h)*(1.-smoothstep(end-.47,end+.551,h));
        vec3 stock=diffuseColor.rgb*vec3(1.041,.992,.914);
        totalEmissiveRadiance+=luminous(stock*(.084+.954*elapsed)*flux);
      }
    `)
  }
}

export function fixtureMaterials(mat){
  const lantern=mat.archLantern=new T.MeshBasicMaterial({vertexColors:true})
  lantern.customProgramCacheKey=()=> 'Canopy and aisle lamps'
  lantern.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
    s.fragmentShader=lampExposure+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=luminous(vColor.rgb*vec3(1.316,1.216,1.071));
      #include <opaque_fragment>
      gl_FragColor.a=.625;
    `)
  }
  for(const id of ['archBeacon','archSign']){
    const m=mat[id]=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    m.customProgramCacheKey=()=>id
    m.onBeforeCompile=s=>{
      s.fragmentShader=lampExposure+s.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight+=luminous(vColor.rgb*${id==='archBeacon'?'5.06':'.963'});
        #include <opaque_fragment>
        if(nightLevel>.024)gl_FragColor.a=.625;
      `)
    }
  }
}
