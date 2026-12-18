import * as T from '../../vendor/three/three.module.js'
import {woodFinish,finishes,woodColour,followSlope} from './vegetation-bark.js'
import {pairedLeaves,broadleafSprigs} from './vegetation-sprig.js'
import {soilMaterials} from './vegetation-soil.js'
import {leafTransport,tissueFrame,tissueLight} from './vegetation-transport.js'
import {lowSun,canopyDawn} from './vegetation-horizon-light.js'
import {treeWind} from './vegetation-wind.js'
import {winterGlass} from './vegetation-glasshouse-light.js'
import {lawnMaterial} from './vegetation-lawn.js'
import {windTime,pattern} from '../materials.js'
import {clamp,jitterSeed} from './world.js'

// The same thresholds are used by the CPU to maintain instance lists and
// by the vertex shader to overlap levels. Distances refer to a 10 m tree.
export const ranges=[
  [-2,-1,32,43],
  [32,43,83,105],
  [83,105,2000,2001]
]
// Resolve the many folds of small herbs closer to the camera than
// high branches. The two profiles meet at a plant height of about 4.6 m.
export const treeScale=(height,quality)=>
  clamp(Math.min(.289+.097*height,.51+.049*height),.31,1.48)*[.57,1,1.24][quality]
export const leafRange=quality=>quality===2?19.6:quality?14.2:0
export const needleRange=1.253
// Connected swathes read as one silhouette well beyond the distance
// at which a single shrub or clump can be resolved.
export const bankRange=219
const levels=`
uniform vec3 plantEye;
uniform vec4 foliageRange;
uniform float foliageQuality;
uniform float standRange;
varying vec2 foliageLevel;
varying float foliagePhase;
void foliageCoverage(){
  vec3 root=(modelMatrix*instanceMatrix[3]).xyz;
  float height=instanceMatrix[1].y*10.;
  float scale=clamp(min(.289+.097*height,.51+.049*height),.31,1.48)*foliageQuality;
  float d=distance(root+vec3(0.,height*.36,0.),plantEye)/scale;
  foliageLevel=vec2(smoothstep(foliageRange.z,foliageRange.w,d),
                     smoothstep(foliageRange.x,foliageRange.y,d));
  float limit=max(standRange,height<1.455?47.:height<4.753?77.:500.);
  foliageLevel.x=max(foliageLevel.x,smoothstep(limit-(standRange>178.&&standRange<300.?32.:14.),limit,d*scale));
}
`
const levelSelection=`
  if(foliageLevel.x>.0001||foliageLevel.y<.9999){
    vec3 h=fract(floor(gl_FragCoord.xyx)*.1031);
    h+=dot(h,h.yzx+33.33);
    float transition=fract((h.x+h.y)*h.z+foliagePhase);
    if(transition<foliageLevel.x||transition>=foliageLevel.y)discard;
  }
`
const dither=levelSelection+`
  float stitch=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  if(dot(vViewPosition,vViewPosition)>74529.&&stitch<smoothstep(273.,310.,length(vViewPosition)))discard;
`
// A leaf scatters light through its underside. The broader forward lobe
// is green, while a glint from a waxy cuticle retains the colour of the sun.
const scatter=T.ShaderChunk.lights_lambert_pars_fragment.replace(
  'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',`
  float nl=dot(geometryNormal,directLight.direction);
  float forward=pow(max(0.,-dot(geometryViewDir,directLight.direction)),5.);
  float transmission=max(0.,-nl)*(.63+1.14*forward);
  float dotNL=.208+.762*max(0.,nl)+.392*forward;
  vec3 sum=geometryViewDir+directLight.direction;
  float spec=pow(max(0.,dot(geometryNormal,sum*inversesqrt(max(.001,dot(sum,sum))))),43.);
  vec3 film=vec3(.048,.051,.043)*spec;
  reflectedLight.directDiffuse+=directLight.color*(film+
    transmission*BRDF_Lambert(material.diffuseColor*vec3(.94,1.13,.613)));
  `)

// Each far sheet stands in for many leaves with independent normals.
// Conserve their average highlight instead of glinting as a single blade.
const diffuseSprigs=scatter.replace('vec3(.048,.051,.043)','vec3(.009,.012,.008)')
const veins=`
  vec2 leaf=leafUV;
  float rib=abs(leaf.x-.5);
  float span=max(.001,fwidth(rib)+fwidth(leaf.y));
  float centre=1.-smoothstep(.003,.017+span,rib);
  float channel=abs(fract((leaf.y-rib*.32-rib*rib*.22)*10.)-.5);
  float secondary=1.-smoothstep(.009,.073+span,channel);
  float fine=(1.-smoothstep(.057,.226,span))*step(0.,leaf.x);
  diffuseColor.rgb*=1.+fine*(centre*.35+secondary*.093+.057*cos(19.*leaf.y+rib*7.));
`


// The strap leaves have a dark, pigmented edge and near-parallel
// vascular bundles. Filter each frequency to keep moving views stable.
const flaxLight=`
  if(leafUV.x< -2.99){
    float x=leafUV.x+3.5;
    float t=leafUV.y;
    float line=x*81.96+.46*sin(11.86*x+2.11*t);
    float detail=1.-smoothstep(.035,.294,span);
    float keel=1.-smoothstep(.012,.053+span,abs(x));
    float edge=smoothstep(.47-span,.509+span,abs(x));
    float glow=sin(line)+.531*sin(2.217*line)+.32*sin(4.22*line+.163);
    float strands=(1.-smoothstep(.013,.051,span))*.057*glow;
    diffuseColor.rgb*=1.+detail*(keel*.263+strands);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.633,.292,.269),detail*edge);
  }
`

// Large-scale curls and the hinges are geometry. Cut the finer pairs
// of lobes in the fragment stage, retaining the whole rib on both faces.
// The same function is used for the sun shadow on the forest floor.
const fernEdge=`
  bool leaflet=leafUV.x>=0.&&leafUV.x<3.5;
  float uBlade=leafUV.x-step(1.5,leafUV.x)*2.;
  float tx=2.*uBlade-1.;
  float rx=abs(tx),ty=leafUV.y;
  float fineLeaf=1.-smoothstep(.133,.961,fwidth(tx)+1.36*fwidth(ty));
  float lobePhase=6.57*ty-.369*rx-.169*tx;
  float pairs=abs(fract(lobePhase)-.5);
  if(leaflet){
    float outside=(.237+.763*smoothstep(0.,.169,ty))*(1.-.962*smoothstep(.451,1.037,ty));
    float dent=smoothstep(.221,.49,pairs);
    outside*=.983-.351*mix(.327,dent,fineLeaf);
    if(rx>outside)discard;
  }
`
const fernLight=`
  #include <normal_fragment_maps>
  if(leafUV.x< -1.5){
    float theta=6.2831853*(leafUV.x+2.);
    float lengthwise=leafUV.y;
    float ridge=theta*13.+.516*sin(19.*lengthwise+theta*2.);
    float line=1.-smoothstep(.73,2.92,fwidth(ridge));
    float fleck=sin(37.*theta+lengthwise*7.)*sin(81.*lengthwise+theta*17.);
    float tissue=.839+.083*cos(theta*4.+lengthwise*1.83);
    tissue+=line*(.133*cos(ridge)-.271*smoothstep(.426,.941,fleck));
    vec3 scales=mix(vec3(.649,.421,.369),vec3(1.),smoothstep(.027,.66,lengthwise));
    diffuseColor.rgb*=tissue*scales;
  }
  if(leafUV.x>=0.){
    // The pale wax and circular brown sori are on the lower surface.
    // Winding follows the local fold even on near-vertical young leaves.
    float facing=dot(normal,viewMatrix[1].xyz);
    float back=leaflet?(gl_FrontFacing?0.:1.):1.-smoothstep(-.257,.091,facing);
    if(leafUV.x<1.5||(leafUV.x>3.5&&leafUV.x<5.5)){
      float shade=clamp(.387+diffuseColor.g*4.34,.511,1.197);
      vec3 underside=mix(diffuseColor.rgb,vec3(.151,.177,.181),.693)*shade;
      diffuseColor.rgb=mix(diffuseColor.rgb,underside,back);
    }
    if(leaflet){
      float rib=1.-smoothstep(.018,.093,rx);
      float vein=1.-smoothstep(.022,.107,pairs);
      float speck=length(vec2(rx-.569,pairs*1.96));
      float sori=(1.-smoothstep(.054,.143,speck))*back*(1.-smoothstep(.671,.814,ty));
      diffuseColor.rgb*=1.+fineLeaf*(.23*rib+.115*vein-.127*rx);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.133,.071,.023),fineLeaf*sori*.731);
    }
  }
`

// A fine branch silhouette for the middle and distant tiers. Keep space
// between the little whorls so that, after minification, green and sky
// remain visible between the ends of neighbouring sprays.
function needleSheet(){
  const texture=pattern(640,640,(ctx,w,h)=>{
    const random=jitterSeed(92747)
    ctx.setTransform(w,0,0,-h,0,h)
    ctx.lineCap='round'
    const line=(x,y,u,v,width,colour)=>{
      ctx.lineWidth=width;ctx.strokeStyle=colour
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
    }
    const rosette=(x,y,angle,span,light)=>{
      for(let j=0;j<27;j++){
        const a=angle+random(-1.281,1.284)
        const len=random(.058,.123)*span
        const px=x+Math.cos(a)*len*1.71,py=y+Math.sin(a)*len*.728
        const luminance=random(19,43)*light
        const c='hsl('+random(74,104)+', '+random(22,41)+'%, '+luminance+'%)'
        line(x,y,px,py,random(.0033,.0061),c)
      }
    }
    let x=.5,y=.004
    for(let i=0;i<8;i++){
      const f=(i+1)/8
      const px=.5+Math.sin(f*5.92)*.036,py=f*.894
      line(x,y,px,py,.029-.018*f,'#66513b')
      const side=i%2?-1:1
      const reach=random(.293,.366)*(1-f*.791)
      const u=px+side*reach,v=py+random(.026,.082)
      line(px,py,u,v,.0123,'#6b603c')
      for(let j=0;j<3;j++){
        const t=j*.327+.331
        const p=px+(u-px)*t,q=py+(v-py)*t
        const light=.769+.14*f+.17*t
        const spread=random(.641,1.123)*(1-.184*f)
        const a=side>0?random(.287,1.21):random(1.937,2.839)
        rosette(p,q,a,spread,light)
        if(j===1){
          const tip=p+side*reach*.146
          line(p,q,tip,q+.042,.006,'#61563a')
          rosette(tip,q+.042,a+side*.466,.613,light)
        }
      }
      rosette(px,py,1.523,.761,1)
      x=px;y=py
    }
  })
  texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping
  texture.anisotropy=2
  return texture
}

// The shadow passes use the same hand-off between a branch and its
// individual blades. Otherwise close foliage casts an oversized flat shadow.
const recede=`
  vec3 attachment=(modelMatrix*instanceMatrix*vec4(shootRoot,1.)).xyz;
  float fade=smoothstep(.52*tipRange,tipRange+.001,distance(plantEye,attachment));
  transformed=mix(shootRoot,position,mix(.598,1.,fade));
`
const unfurl=`
  float fade=smoothstep(.52*tipRange,tipRange+.001,distance(plantEye,(modelMatrix*instanceMatrix[3]).xyz));
  transformed*=sqrt(1.-fade);
`

function register(mat,id,level,m,mode){
  const old=m.onBeforeCompile
  const shoot=mode==='blade'||mode==='lamina'||mode==='bushBlade'||mode==='spines'
  const planeLeaf=mode==='plane'||mode==='lamina'
  const filtered=planeLeaf||mode==='crown'||mode==='blade'
  const sheet=mode==='plane'||mode==='crown'||mode==='garden'||mode==='needle'||mode==='bush'||mode==='manawa'
  const stem=mode==='bark'||mode==='palmWood'
  const spreading=planeLeaf||id.startsWith('treeWoodPlane')
  const moving=!stem&&mode!=='stone'
  const cutBack=sheet&&level===0
  const key='Auckland vegetation '+mode+(spreading?' mature':'')+(cutBack?' core':'')
  const growth=cutBack?(mode==='needle'?recede.replace('.598','.531'):recede):shoot?unfurl:''
  const tipScale=mode==='bush'||mode==='bushBlade'||mode==='manawa'?.47:mode==='needle'||mode==='spines'?needleRange:1
  const veinsEnabled=shoot&&mode!=='spines'&&!m.map&&mat.lamina
  // Anchor fresh growth at its petiole. Larger fronds respond more at
  // their tips, leaving the basal strap and woody support stationary.
  const bend=shoot?'smoothstep(0.,.361,length(position))':
    cutBack?'smoothstep(0.,.337,length(position-shootRoot))':'smoothstep(0.,1.861,position.y)'
  const vary='varying vec2 leafUV; varying vec2 foliageLevel; varying float foliagePhase;\n'
  const vertex=(s,lighting=false)=>{
    const quality=mat.plantQuality??1
    s.uniforms.plantEye={value:mat.plantEye||new T.Vector3()}
    s.uniforms.tipRange={value:leafRange(quality)*tipScale}
    s.uniforms.windTime=windTime
    s.uniforms.standRange={value:id.startsWith('treeBank')?bankRange:mode==='manawa'?500:mode==='stone'?77:0}
    s.uniforms.foliageQuality={value:treeScale(10,quality)}
    s.uniforms.foliageRange={value:new T.Vector4().fromArray(ranges[level])}
    s.vertexShader=levels+(cutBack?'attribute vec3 shootRoot;\n':'')+
      'uniform float windTime; uniform float tipRange; varying vec2 leafUV;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        leafUV=uv;
        foliagePhase=fract(dot(projectionMatrix[2].xy,vec2(847.293,1324.71)));
        ${shoot?'foliageLevel=vec2(0.,1.);':'foliageCoverage();'}
        ${growth}
      `)
    if(stem)s.vertexShader=s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+followSlope)
      .replace('#include <color_vertex>',woodColour)
    if(spreading&&!(lighting&&filtered))s.vertexShader='attribute float standLayer;\n'+s.vertexShader
    if(moving||stem)treeWind(s,mat,shoot,moving?bend:null,moving&&lighting,lighting&&filtered?tissueFrame(shoot):'',spreading)
  }
  // Draw the same fraction of each tier in the shadow pass. Otherwise
  // the transition between two levels casts both silhouettes at once.
  const depth=m.plantDepth=new T.MeshDepthMaterial({map:m.map,alphaTest:m.alphaTest,side:T.DoubleSide})
  const silhouette=mode==='silver'?fernEdge:''
  const shape=mode==='silver'?'pinna':cutBack?(mode==='needle'?'needle':'branch'):shoot?'tip':moving?'frond':stem?'stem':'stone'
  depth.customProgramCacheKey=()=>'Auckland plant depth '+shape+(spreading?' mature':'')
  depth.onBeforeCompile=s=>{
    vertex(s)
    s.fragmentShader=vary+s.fragmentShader
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+levelSelection+silhouette)
  }
  m.customProgramCacheKey=()=>key
  m.name=id
  if(!moving)m.userData.trunk=true
  else m.userData.vegetation=true
  m.side=T.DoubleSide
  m.shadowSide=T.DoubleSide
  mat[id]=m
  m.onBeforeCompile=(s,r)=>{
    old.call(m,s,r)
    vertex(s,true)
    if(veinsEnabled)s.uniforms.leafTissue={value:mat.lamina}
    s.fragmentShader=vary+s.fragmentShader
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+dither+silhouette)
    if(!moving)return
    if(filtered)leafTransport(s,mat)
    s.uniforms.canopyFill=mat.weather?.diffuseFlux||{value:new T.Vector3(1,1,1)}
    s.uniforms.sunVector=mat.weather?.sunVector||{value:new T.Vector3(0,1,0)}
    s.uniforms.weatherMode=mat.weather?.weatherMode||{value:0}
    s.uniforms.cloudCover=mat.weather?.cloudCover||{value:0}
    s.fragmentShader='uniform vec3 canopyFill; varying vec4 leafLayer;\n'+lowSun+s.fragmentShader
    if(veinsEnabled)s.fragmentShader='uniform sampler2D leafTissue;\n'+s.fragmentShader
    s.fragmentShader=s.fragmentShader
      .replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        // Very close passages through soft leaves should not cover the
        // lens with one magnified blade, even off the surveyed paths.
        if(dot(vViewPosition,vViewPosition)<.63){
          float reach=smoothstep(.245,.786,length(vViewPosition));
          float noise=fract(17.389*fract(dot(gl_FragCoord.xy,vec2(.7065,.1582)))+foliagePhase);
          if(reach<noise)discard;
        }
      `)
      .replace('#include <lights_lambert_pars_fragment>',sheet?diffuseSprigs:scatter)
      .replace('#include <map_fragment>',m.map?`
        if(leafUV.x>=0.){
          vec4 photo=texture2D(map,vMapUv,${mode==='needle'?'-1.57':sheet?'-1.04':'-.57'});
          photo.rgb*=vec3(.824,.899,1.08);
          photo.b+=.114*photo.g;
          photo.r+=.043*photo.g;
          photo.rgb=mix(photo.rgb,vec3(dot(photo.rgb,vec3(.29,.57,.14))),.132);
          ${mode==='needle'?`
            // Transparent canvas texels are black. Recover some of the
            // lost colour on mips that average many needles with sky.
            photo.rgb*=mix(1.,1./max(.466,photo.a),.618);
          `:''}
          diffuseColor*=photo;
        }
      `:mode==='spines'||mode==='silver'?'':veins+(mode==='strap'?flaxLight:'')+(veinsEnabled?`
        vec4 textureLeaf=texture2D(leafTissue,vec2(.092,.609)+vec2(.319,.262)*leafUV);
        float fibres=clamp(textureLeaf.g*3.41,.611,1.399);
        diffuseColor.rgb*=mix(1.,fibres,fine*textureLeaf.a*.69);
      `:''))
      .replace('#include <opaque_fragment>',`
        outgoingLight+=diffuseColor.rgb*vec3(.101,.145,.081)*canopyFill;
        ${filtered?tissueLight(planeLeaf):''}
        ${canopyDawn}
        #include <opaque_fragment>
        // Wet streetlights see transmission through leaf faces. Exclude
        // the twigs and fern stalks sharing these instanced draw calls.
        if(leafUV.x>=0.||leafUV.x< -2.99)gl_FragColor.a=.6875;
      `)
    if(mode==='silver')s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',fernLight)
  }
}

export function vegetationMaterials(mat){
  soilMaterials(mat)
  lawnMaterial(mat)
  winterGlass(mat)
  const leaf=(map=null,alphaTest=0)=>new T.MeshLambertMaterial({map,vertexColors:true,alphaTest})
  // A very fine spray is mostly sky after minification. A gentler
  // alpha threshold on the smaller mips keeps the needle silhouettes.
  const needles=needleSheet(),olive=pairedLeaves(),sprigs=broadleafSprigs()
  for(let level=0;level<3;level++){
    for(const kind of finishes)
      register(mat,'treeWood'+kind+level,level,woodFinish(mat,kind),'bark')
    const palm=mat.bark.clone()
    palm.normalScale.set(.26,.26)
    palm.color.setRGB(2.06,2.37,2.58)
    palm.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float tier=vMapUv.y*15.13+.16*sin(vMapUv.x*6.283);
        float seam=abs(fract(tier)-.5);
        float blur=clamp(fwidth(tier),.001,.46);
        float ring=(1.-smoothstep(.026,.091+blur,seam))*(1.-smoothstep(.136,.46,blur));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.187,.169,.119),.412);
        diffuseColor.rgb*=1.-.342*ring;
      `)
    }
    register(mat,'treeWoodPalm'+level,level,palm,'palmWood')
    const stone=leaf(mat.bark.map)
    stone.normalMap=mat.bark.normalMap
    stone.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 stonePosition;\n'+s.vertexShader
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          stonePosition=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        `)
      s.fragmentShader='varying vec3 stonePosition;\n'+s.fragmentShader
        .replace('#include <map_fragment>',`
          vec3 p=stonePosition;
          vec3 edge=cross(dFdx(p),dFdy(p));
          vec3 weights=abs(edge);
          weights*=weights;
          weights/=max(1e-19,dot(weights,vec3(1.)));
          vec2 sx=p.zy*1.824,sy=p.xz*1.914,sz=p.xy*1.953;
          float grain=weights.x*texture2D(map,sx).g+
                      weights.y*texture2D(map,sy).g+
                      weights.z*texture2D(map,sz).g;
          float rough=texture2D(map,(p.zx+p.xy*.466)*.621).g;
          float fleck=texture2D(map,(p.xy+p.yz*.752)*7.81).r;
          float relief=smoothstep(.039,.157,grain*.932+rough*.386);
          float dark=smoothstep(.061,.12,fleck);
          float tone=(.122+relief*1.026)*(.537+.991*dark);
          diffuseColor.rgb*=tone*vec3(.886,.901,.837);
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.13,1.21,.76),smoothstep(.168,.314,rough));
        `)
        .replace('#include <normal_fragment_maps>',`
          vec2 nx=texture2D(normalMap,sx).xy*2.-1.;
          vec2 ny=texture2D(normalMap,sy).xy*2.-1.;
          vec2 nz=texture2D(normalMap,sz).xy*2.-1.;
          vec3 grit=vec3(0.,nx.yx)*weights.x+vec3(ny.x,0.,ny.y)*weights.y+
                    vec3(nz,0.)*weights.z;
          normal=normalize(normal+mat3(viewMatrix)*grit*1.619);
        `)
    }
    register(mat,'treeWoodStone'+level,level,stone,'stone')
    register(mat,'treePlane'+level,level,leaf(mat.plane.map,.553),'plane')
    register(mat,'treeCrown'+level,level,leaf(sprigs,[.464,.412,.337][level]),'crown')
    register(mat,'treeGarden'+level,level,leaf(mat.garden.map,.489),'garden')
    register(mat,'treeManawa'+level,level,leaf(olive,[.428,.39,.324][level]),'manawa')
    register(mat,'treeFlax'+level,level,leaf(),'strap')
    if(level){
      register(mat,'treeBankFlax'+level,level,leaf(),'strap')
      register(mat,'treeBankGarden'+level,level,leaf(mat.garden.map,.489),'garden')
    }
    register(mat,'treeSilver'+level,level,leaf(),'silver')
    register(mat,'treeNeedles'+level,level,leaf(needles,[.293,.236,.196][level]),'needle')
  }
  register(mat,'treeBushBlade',0,leaf(),'bushBlade')
  register(mat,'treeBush',0,leaf(mat.garden.map,.491),'bush')
  register(mat,'treeBlade',0,leaf(),'blade')
  register(mat,'treeSpines',0,leaf(),'spines')
  register(mat,'treeLamina',0,leaf(mat.lamina,.498),'lamina')
}
