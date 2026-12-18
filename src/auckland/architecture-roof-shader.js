import * as T from '../../vendor/three/three.module.js'
import {roofPages} from './roof-levels-data.js'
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
uniform int roofClusters;
uniform vec4 roofVents[12];
// A roof can be displaced relative to the ground in an aerial image.
// Use the measured shift within its group of co-registered vents. Match
// the swatch as well as plan location to exclude neighbouring buildings.
vec2 photoOffset(vec2 p,vec3 paint,vec4 origin,vec4 extent,vec4 tint){
  vec3 delta=paint-tint.rgb;
  if(dot(delta,delta)>.000096)return vec2(0.);
  vec2 d=p-origin.xy;
  vec2 q=abs(vec2(dot(extent.xy,d),dot(vec2(-extent.y,extent.x),d)))-extent.zw;
  return origin.zw*(1.-smoothstep(3.8,12.8,max(q.x,q.y)));
}
vec2 roofOffset(vec2 p,vec3 paint){
  vec2 shift=photoOffset(p,paint,roofVents[0],roofVents[1],roofVents[2]);
  if(roofClusters>1)shift+=photoOffset(p,paint,roofVents[3],roofVents[4],roofVents[5]);
  if(roofClusters>2)shift+=photoOffset(p,paint,roofVents[6],roofVents[7],roofVents[8]);
  if(roofClusters>3)shift+=photoOffset(p,paint,roofVents[9],roofVents[10],roofVents[11]);
  return shift;
}
vec3 aerialRoof(vec2 p,vec3 paint,float distanceM){
  float luma=dot(paint,roofWeights);
  // At a shallow viewing angle a pixel may cover metres along the pitch
  // and only a fraction of one sheet across it. Carry that anisotropic
  // footprint into the aerial texture instead of losing both directions.
  vec2 dx=dFdx(p),dy=dFdy(p);
  float stepM=roofPage.z/${SPAN}.;
  if(roofClusters>0&&distanceM<1120.)p-=roofOffset(p-roofPage.xy,paint)*(1.-smoothstep(746.,1120.,distanceM));
  vec2 local=(p-roofPage.xy)/${SPAN}.;
  vec2 border=min(local,1.-local);
  float visible=smoothstep(-.0001,.005,min(border.x,border.y));
  float low=min(length(dx),length(dy)),high=max(length(dx),length(dy));
  visible*=1.-smoothstep(2.1,6.8,max(low,high*.263));
  if(roofPage.z<=0.||visible<=0.)return vec3(1.);
  vec2 uv=(local-.5)*roofPage.z+.5;
  float texels=float(textureSize(roofSurvey,0).x)*stepM;
  vec3 value=textureGrad(roofSurvey,uv,dx*stepM,dy*stepM).rgb;
  vec3 veil=textureLod(roofSurvey,uv,log2(5.7*texels)).rgb;
  vec3 blur=textureLod(roofSurvey,uv,log2(1.64*texels)).rgb;
  float point=dot(roofWeights,value);
  float mean=dot(roofWeights,veil);
  float localMean=dot(roofWeights,blur);
  // The nearest trees, their shadows and blue sky reflected in eaves
  // should not turn into paint or a second, frozen, shadow on the roof.
  float leaf=((value.g-value.r)*.71+(value.g-value.b)*.63)/(point+.049);
  float clear=(1.-smoothstep(.057,.196,leaf))*smoothstep(.023,.103,point);
  float sunlit=smoothstep(.127,.562,(point+.009)/(luma*1.29+.061));
  float backing=clamp((mean+.062)/(luma*1.27+.087),.711,1.219);
  float relief=clamp((point+.033)/(localMean+.033)-1.,-.479,.428);
  float swatch=clamp((localMean+.043)/(mean+.043)-1.,-.475,.483);
  float detail=1.-smoothstep(.72,2.51,max(low,.327*high));
  // Close up, the location of an individual vent or flashing matters
  // more than the blurred footprint of that same fitting in the image.
  float influence=.423+.577*smoothstep(37.,141.,distanceM);
  float ratio=1.+detail*influence*(relief*1.461+swatch*.648);
  ratio=mix(.937,clamp(ratio,.396,1.537),clear*sunlit);
  vec3 dye=clamp((value+.03)/(point+.03),.641,1.371);
  vec3 tone=mix(vec3(1.),dye,clear*sunlit*.519);
  tone*=ratio*(.727+.273*backing);
  return mix(vec3(1.),tone,visible);
}
vec3 roofFinish(vec3 base,vec2 place,vec2 q,bool tiles){
  vec2 p=roofPosition(place);
  vec2 px=clamp(fwidth(q),.0003,16.);
  float distanceM=length(cameraPosition.xz-place);
  float luma=dot(base,roofWeights);
  float useJoint=1.-smoothstep(.29,1.55,px.x);
  float closeUp=1.-smoothstep(.038,.167,max(px.x,px.y));
  float key=sheetKey(floor(base.xy*277.+base.z*482.));
  float worn=sheetNoise(p*.0826+key*41.345);
  float section=sheetNoise(q*vec2(.417,.16)+key*73.74);
  float pitch=sheetNoise(vec2(floor(q.x/.762),q.y*.16));
  float age=.897+.282*(worn-.5)+.188*(section-.5);
  if(!tiles){
    float panel=sheetJoin(q.x/.762,.046,px.x/.762);
    float lap=sheetJoin(q.y/7.196,.022,px.y/7.196);
    float hem=sheetJoin(q.y/7.196+.022,.01,px.y/7.196);
    float seam=sheetJoin(q.x/4.572,.013,px.x/4.572);
    float sheet=sheetKey(vec2(floor(q.x/.762),key*9.));
    age+=useJoint*(.217*(sheet-.5)+.129*(pitch-.5)-(.441-.198*closeUp)*panel);
    age+=(1.-.28*closeUp)*(.155*hem-.292*lap-.209*seam);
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
  // A monotonic shoulder keeps the distinction between bare zinc and
  // a light painted sheet, even in a strongly sunlit view.
  float reflectance=.552/(1.+2.07*luma);
  vec3 variation=mix(vec3(1.039,.991,.953),vec3(.93,.986,1.053),key);
  vec3 film=aerialRoof(p,base,distanceM);
  base=max(vec3(.009),mix(vec3(luma),base,1.149));
  return base*reflectance*age*variation*film;
}
`
// The walking model uses the sRGB transfer and the skyline approximates
// it with gamma 2.2. Half the difference fits the shader tolerance for
// either representation including half-float vertex colours.
function swatch(value){
  const q=value/255
  return (q**2.2+(q<.04045?q/12.92:((q+.055)/1.055)**2.4))*.5
}
const empty=new Float32Array(4)
function roofRegistration(page){
  const at=page?.photoArea?.value
  const aligned=at&&roofPages[at.x/SPAN+'_'+at.y/SPAN]
  const data=[]
  if(aligned)for(let k=2;k<aligned.length;k++){
    const unit=aligned[k][2],shift=aligned[k][7]
    if(!unit||!shift||!shift[0]&&!shift[1]||data.length>=48)continue
    const t=unit[0]*Math.PI/720,c=Math.cos(t),s=Math.sin(t)
    let a=1e4,b=1e4,u=-1e4,v=-1e4
    for(let p=1;p<unit.length;p+=5){
      const x=unit[p]*.1,z=unit[p+1]*.1
      const along=x*c+z*s,across=z*c-x*s
      a=Math.min(a,along);b=Math.min(b,across);u=Math.max(u,along);v=Math.max(v,across)
    }
    const x=(a+u)*.5,z=(b+v)*.5
    const colour=shift[2]
    data.push(c*x-s*z,s*x+c*z,shift[0]*.25,shift[1]*.25,c,s,(u-a)*.5,(v-b)*.5,
      swatch(colour>>16),swatch(colour>>8&255),swatch(colour&255),0)
  }
  return {roofClusters:{value:data.length/12},roofVents:{value:data.length?new Float32Array(data):empty}}
}
export function roofUniforms(page){
  return {...roofRegistration(page),roofPage:page?.photoArea??{value:new T.Vector3()},roofSurvey:page?.aerialImage??{value:null}}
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
          ${tiled?'.083':'1.'},unblocked,.87)*(.608+.392*twilightResponse);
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
