import * as T from '../../vendor/three/three.module.js'
import {home,SPAN} from './archive.js'
import {lampExposure,skyLobe} from './architecture-light.js'
import {solarLobes,steelLobes} from './architecture-solar.js'

// Match the street mesh and the skyline. Both are in the original villa
// frame after modelMatrix, while the colour survey uses the NZTM grid.
const c=Math.cos(home.angle),s=Math.sin(home.angle)
export const roofFilm=`
uniform sampler2D roofSurvey;
uniform vec3 roofPage;
vec2 roofPosition(vec2 p){
  return mat2(${c},${-s},${s},${c})*p+vec2(${home.x},${home.z});
}
float sheetKey(vec2 q){
  vec3 h=fract(q.xyx*vec3(.10729,.10961,.12113));
  h+=dot(h,h.zxy+33.33);
  return fract((h.x+h.y)*h.z);
}
float sheetNoise(vec2 q){
  vec2 a=floor(q),d=fract(q);
  d=d*d*(3.-2.*d);
  return mix(mix(sheetKey(a),sheetKey(a+vec2(1.,0.)),d.x),
    mix(sheetKey(a+vec2(0.,1.)),sheetKey(a+1.),d.x),d.y);
}
// Coverage of a narrow fold integrated over one pixel in the pitch plane.
float sheetJoin(float at,float size,float pixel){
  vec2 e=at+.5*vec2(-pixel,pixel);
  vec2 m=floor(e)*size+min(fract(e),size);
  return clamp((m.y-m.x)/pixel,0.,1.);
}
const vec3 roofWeights=vec3(.225,.68,.095);
vec3 aerialRoof(vec2 p,float luma,float footprint){
  vec2 local=(p-roofPage.xy)/${SPAN}.;
  vec2 border=min(local,1.-local);
  float visible=smoothstep(-.0001,.005,min(border.x,border.y));
  if(roofPage.z<=0.||visible<=0.)return vec3(1.);
  vec2 uv=(local-.5)*roofPage.z+.5;
  // Separate the within-roof information from the irradiance already
  // present in the photograph. Filtering in *metres* keeps the grain
  // scale stable across different source resolutions.
  float texels=float(textureSize(roofSurvey,0).x)/${SPAN}.;
  float px=max(.08,footprint)*texels;
  float detail=max(0.,log2(px));
  float coarse=max(detail,log2(5.6*texels));
  vec3 value=textureLod(roofSurvey,uv,detail).rgb;
  vec3 veil=textureLod(roofSurvey,uv,coarse).rgb;
  float point=dot(roofWeights,value);
  float mean=dot(roofWeights,veil);
  float leaf=(value.g-value.r)*.73+(value.g-value.b)*.67;
  float clear=(1.-smoothstep(.011,.086,leaf))*smoothstep(.005,.047,point);
  // Strong shade and foliage at a verge can belong to the adjoining
  // garden. Limit both their reach and the apparent colour temperature.
  float contrast=clamp((point+.048)/(mean+.048),.291,1.753);
  float bounce=clamp((mean+.092)/(luma*1.144+.163),.568,1.372);
  vec3 dye=clamp((value+.037)/(point+.037),.663,1.461);
  vec3 tone=mix(vec3(1.),dye,clear*.531);
  tone*=mix(.857+.143*bounce,.764+.236*bounce,clear);
  tone*=1.+(.329+.374*clear)*(contrast-1.);
  return mix(vec3(1.),tone,visible*(1.-smoothstep(2.7,9.,footprint)));
}
vec3 roofFinish(vec3 base,vec2 place,vec2 q,bool tiles){
  vec2 p=roofPosition(place);
  vec2 px=clamp(fwidth(q),.0003,16.);
  vec2 worldPx=fwidth(place);
  float footprint=max(worldPx.x,worldPx.y);
  float luma=dot(base,roofWeights);
  float useJoint=1.-smoothstep(.29,1.55,px.x);
  float closeUp=1.-smoothstep(.038,.167,max(px.x,px.y));
  float key=sheetKey(floor(base.xy*277.+base.z*482.));
  float worn=sheetNoise(p*.0826+key*41.345);
  float section=sheetNoise(q*vec2(.417,.16)+key*73.74);
  float pitch=sheetNoise(vec2(floor(q.x/.762),q.y*.16));
  float age=.913+.235*(worn-.5)+.143*(section-.5);
  if(!tiles){
    float panel=sheetJoin(q.x/.762,.046,px.x/.762);
    float lap=sheetJoin(q.y/7.196,.022,px.y/7.196);
    float hem=sheetJoin(q.y/7.196+.022,.01,px.y/7.196);
    float seam=sheetJoin(q.x/4.572,.013,px.x/4.572);
    float sheet=sheetKey(vec2(floor(q.x/.762),key*9.));
    age+=useJoint*(.167*(sheet-.5)+.102*(pitch-.5)-.248*panel);
    age+=.123*hem-.188*lap-.187*seam;
    if(closeUp>0.){
      float run=sheetNoise(q*vec2(16.17,.475));
      float oxidized=sheetNoise(q*vec2(75.14,3.259));
      float screw=sheetJoin(q.x/.2286,.082,px.x/.2286)*sheetJoin(q.y/1.171,.016,px.y/1.171);
      age+=closeUp*(.162*(run-.5)+.104*(oxidized-.5)-.363*screw);
      base=mix(base,vec3(.203,.085,.036)*(.471+luma),
        closeUp*.28*smoothstep(1.21,1.54,run+.614*oxidized+.447*(worn-.5)));
    }
  }else{
    age+=.076*useJoint*(pitch-.5);
  }
  // Survey colours include whitening from the sky. Restore the paint
  // reflectance before the live directional and sky lighting are applied.
  float reflectance=mix(.706,.359,smoothstep(.021,.55,luma));
  vec3 variation=mix(vec3(1.039,.991,.953),vec3(.93,.986,1.053),key);
  base=max(vec3(.009),mix(vec3(luma),base,1.149));
  return base*reflectance*age*variation*aerialRoof(p,luma,footprint);
}
`
export function roofUniforms(page){
  return {roofPage:page?.photoArea??{value:new T.Vector3()},roofSurvey:page?.aerialImage??{value:null}}
}

// Share the existing imagery. Cap the material cache at one instance
// per active aerial sheet and release it with the last referring mesh.
function regionalRoof(material,tiled){
  material.roughness=tiled?.798:.582
  material.metalness=tiled?.021:.163
  material.customProgramCacheKey=()=>tiled?'NZ interlocking tiles':'NZ long-run'
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,roofUniforms())
    s.vertexShader='varying vec4 pitchCoords;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pitchCoords=vec4((modelMatrix*vec4(position,1.)).xz,uv*${tiled?'1.':'.615'});
    `)
    s.fragmentShader='varying vec4 pitchCoords;\n'+roofFilm+lampExposure+skyLobe+solarLobes+steelLobes+s.fragmentShader
      .replace('#include <color_fragment>',`
        diffuseColor.rgb*=roofFinish(vColor.rgb,pitchCoords.xy,pitchCoords.zw,${tiled?'true':'false'});
      `).replace('#include <opaque_fragment>',`
        vec3 eyeRoof=normalize(transpose(mat3(viewMatrix))*vViewPosition);
        vec3 nRoof=normalize(transpose(mat3(viewMatrix))*normalize(mix(vNormal,normal,.29)));
        vec2 atRoof=pitchCoords.zw;
        float crest=sheetJoin(atRoof.x/.762,.064,max(.0003,fwidth(atRoof.x)/.762));
        float crimp=sheetJoin(atRoof.y/7.196,.022,max(.0003,fwidth(atRoof.y)/7.196));
        float inputLux=dot(reflectedLight.directDiffuse,roofWeights);
        float expected=dot(max(vec3(.001),diffuseColor.rgb)*solarFlux,roofWeights)*max(.009,dot(nRoof,sunVector));
        float unblocked=smoothstep(.031,.812,inputLux/max(.000001,expected));
        outgoingLight+=enamelGlint(nRoof,eyeRoof,vColor.rgb,atRoof,max(crest,crimp),
          ${tiled?'.083':'1.'},unblocked,.87);
        #include <opaque_fragment>
      `)
  }
  const byPage=new WeakMap()
  material.onSheet=(page,g)=>{
    let entry=byPage.get(page)
    if(!entry){
      const m=material.clone()
      m.customProgramCacheKey=material.customProgramCacheKey
      m.onBeforeCompile=(s,r)=>{
        material.onBeforeCompile(s,r)
        Object.assign(s.uniforms,roofUniforms(page))
      }
      entry={material:m,users:0}
      byPage.set(page,entry)
    }
    entry.users++
    function release(){
      g.removeEventListener('dispose',release)
      if(--entry.users)return
      byPage.delete(page)
      entry.material.dispose()
    }
    g.addEventListener('dispose',release)
    return entry.material
  }
}
// One quad per bank of condenser fans. Use a metric louvre pattern on the
// sides and preserve the dark average of the intakes at long distances.
function fanMaterial(){
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.customProgramCacheKey=()=> 'Air handling equipment'
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 fanUv;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfanUv=uv;')
    s.fragmentShader='varying vec2 fanUv;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 pt=fract(fanUv)-.5;
      vec2 pixel=max(vec2(.001),fwidth(fanUv));
      float reach=max(pixel.x,pixel.y);
      if(fanUv.y>31.){
        float y=fanUv.y-32.;
        float joint=1.-smoothstep(.42,.46+pixel.x,abs(pt.x));
        float frame=joint*smoothstep(.056,.133,y)*smoothstep(.047,.108,1.-y);
        float dark=.237+.137*cos(y*119.)*(1.-smoothstep(.007,.05,pixel.y));
        diffuseColor.rgb*=mix(.896,dark,frame);
      }else{
        float detail=1.-smoothstep(.125,.582,reach);
        float r=length(pt);
        float hollow=1.-smoothstep(.37-reach,.385+reach,r);
        float ring=1.-smoothstep(.012,.023+reach,abs(r-.397));
        float angle=atan(pt.y,pt.x+.00001);
        float blade=smoothstep(-.25,.19,sin(angle*7.+r*8.1));
        float spindle=1.-smoothstep(.061,.091+reach,r);
        float grille=.5+.5*cos(r*186.);
        float dark=.109+.117*blade+.276*spindle+
          .136*grille*(1.-smoothstep(.007,.041,reach));
        float shade=mix(.901,dark,hollow)-.261*ring;
        diffuseColor.rgb*=mix(.542,shade,detail);
      }
    `)
  }
  return m
}
export function roofMaterials(mat){
  mat.ventilation=fanMaterial()
  const iron=mat.archIron=mat.roof.clone()
  iron.color.setRGB(6.187,5.395,5.415)
  regionalRoof(iron,false)
  regionalRoof(mat.panTiles,true)
}
