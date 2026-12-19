import {flowerCalendar} from './vegetation-bloom.js'
import {seasonalGarden} from './vegetation-garden-calendar.js'
import {leafCalendar} from './vegetation-phenology.js'
import * as T from '../../vendor/three/three.module.js'
import {woodFinish,palmFinish,finishes} from './vegetation-bark.js'
import {pairedLeaves,broadleafSprigs} from './vegetation-sprig.js'
import {soilMaterials} from './vegetation-soil.js'
import {leafTransport} from './vegetation-transport.js'
import {treeWind} from './vegetation-wind.js'
import {winterGlass} from './vegetation-glasshouse-light.js'
import {lawnMaterial} from './vegetation-lawn.js'
import {windTime,pattern} from '../materials.js'
import {jitterSeed} from './world.js'
import {treeScale,bankRange,tallTreeHeight} from './vegetation-habits.js'
export {treeScale,bankRange,tallTreeHeight}

// The same thresholds are used by the CPU to maintain instance lists and
// by the vertex shader to overlap levels. Distances refer to a 10 m tree.
export const ranges=[
  [-2,-1,32,43],
  [32,43,83,105],
  [83,105,2000,2001]
]

// The two phases of a close hedge partition the same canopyRank value.
// Interleave them over about a metre on a typical 2.7 m planting.
export const hedgeBands=[
  new T.Vector4(5.1,7.1,ranges[0][2],ranges[0][3]),
  new T.Vector4(ranges[0][0],ranges[0][1],5.1,7.1)
]

// Keep both sides of a transition in sync on CPU, screen and shadows.
// A narrow lens can make a distant tree fill the frame. Retain its
// middle model for longer, leaving visibility and the close range alone.
const lensGain=[.599,.272,.179]
export function plantBands(mat){
  const bands=mat.plantBands??=ranges.map(r=>new T.Vector4(...r))
  const fov=mat.plantLens?.fov??50
  if(mat.plantFov!==fov){
    mat.plantFov=fov
    const focus=T.MathUtils.smoothstep(38-fov,0,21)
    const far=1+focus*lensGain[mat.plantQuality??1]
    bands[1].z=bands[2].x=ranges[1][2]*far
    bands[1].w=bands[2].y=ranges[1][3]*far
  }
  return bands
}

// Mobile uses the folded tips in the evergreen and shrub models,
// confined to a reach of about two metres.
export function leafRange(quality,shrub=false){
  if(quality===0)return shrub?1.783:2.357
  const distance=quality===2?19.6:14.2
  return shrub?distance*.47:distance
}
// Inside a broad crown the individual terminal shoots only need to
// separate at arm's length. Beyond that, keep their folded outline.
export const innerFraction=.298
export const needleRange=1.253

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

function register(mat,id,level,m,mode,band){
  const old=m.onBeforeCompile
  const shoot=mode==='blade'||mode==='lamina'||mode==='bushBlade'||mode==='spines'
  const planeLeaf=mode==='plane'||mode==='lamina'
  const filtered=planeLeaf||mode==='crown'||mode==='blade'
  const sheet=mode==='plane'||mode==='crown'||mode==='garden'||mode==='needle'||mode==='bush'||mode==='manawa'
  const stem=mode==='bark'||mode==='palmWood'
  const spreading=planeLeaf||id.startsWith('treeWoodPlane')
  const moving=!stem&&mode!=='stone'
  const cutBack=sheet&&level===0
  const shrub=mode==='bush'||mode==='bushBlade'||mode==='manawa'
  const compact=shrub||mode==='crown'||mode==='blade'
  const tipScale=mode==='needle'||mode==='spines'?needleRange:1
  const bedding=mode==='strap'&&level===0&&!!mat.lamina
  const tissue=bedding?mat.lamina:shoot&&mode!=='spines'&&!m.map&&(mat.lamina||mat.garden.map)
  const key='Auckland vegetation '+mode+(spreading?' mature':'')+(cutBack?' core':'')+(bedding?' tissue':tissue&&!mat.lamina?' garden texture':'')
  const vertex=(s,lighting=false)=>{
    const quality=mat.plantQuality??1
    s.uniforms.plantEye={value:mat.plantEye||new T.Vector3()}
    const reach=quality||compact?leafRange(quality,shrub)*tipScale:0
    s.uniforms.tipRange={value:reach}
    s.uniforms.innerRange={value:quality?reach*innerFraction:0}
    s.uniforms.windTime=windTime
    s.uniforms.standRange={value:id.startsWith('treeBank')?bankRange:mode==='manawa'?500:mode==='stone'?77:0}
    s.uniforms.foliageQuality={value:treeScale(10,quality)}
    s.uniforms.foliageRange={value:band??plantBands(mat)[level]}
    if(moving||stem)treeWind(s,mat)
    if(filtered)leafCalendar(s,mat)
    if(mode==='flower')flowerCalendar(s,mat)
    if(mode==='strap')seasonalGarden(s,mat)
    if(mode==='frond'&&lighting){
      s.uniforms.palmDay=mat.weather?.canopyDay||{value:46}
    }
  }
  // Draw the same fraction of each tier in the shadow pass. Otherwise
  // the transition between two levels casts both silhouettes at once.
  const depth=m.plantDepth=new T.MeshDepthMaterial({map:m.map,alphaTest:m.alphaTest,side:T.DoubleSide})
  const shape=mode==='silver'?'pinna':cutBack?(mode==='needle'?'needle':'branch'):shoot?'tip':moving?'frond':stem?'stem':'stone'
  depth.customProgramCacheKey=()=>'Auckland plant depth '+shape+(filtered?' seasonal':mode==='flower'?' flowering':mode==='strap'?' garden':'')+(spreading?' mature':'')
  depth.onBeforeCompile=s=>{
    vertex(s)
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
    s.uniforms.canopySample=mat.weather?.canopySample||{value:new T.Vector3()}
    if(tissue)s.uniforms.leafTissue={value:tissue}
    if(!moving)return
    if(filtered)leafTransport(s,mat)
    s.uniforms.canopyFill=mat.weather?.diffuseFlux||{value:new T.Vector3(1,1,1)}
    s.uniforms.leafWetness=mat.weather?.wetness||{value:0}
    s.uniforms.sunVector=mat.weather?.sunVector||{value:new T.Vector3(0,1,0)}
    s.uniforms.weatherMode=mat.weather?.weatherMode||{value:0}
    s.uniforms.cloudCover=mat.weather?.cloudCover||{value:0}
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
    register(mat,'treeWoodPalm'+level,level,palmFinish(mat),'palmWood')
    const stone=leaf(mat.bark.map)
    stone.normalMap=mat.bark.normalMap
    register(mat,'treeWoodStone'+level,level,stone,'stone')
    register(mat,'treeBloom'+level,level,leaf(),'flower')
    register(mat,'treePlane'+level,level,leaf(mat.plane.map,.553),'plane')
    register(mat,'treeCrown'+level,level,leaf(sprigs,[.464,.412,.337][level]),'crown')
    register(mat,'treeGarden'+level,level,leaf(mat.garden.map,.489),'garden')
    register(mat,'treeManawa'+level,level,leaf(olive,[.428,.39,.324][level]),'manawa')
    register(mat,'treeFlax'+level,level,leaf(),'strap')
    register(mat,'treeFlaxPalm'+level,level,leaf(),'frond')
    if(level){
      register(mat,'treeBankFlax'+level,level,leaf(),'strap')
      register(mat,'treeBankGarden'+level,level,leaf(mat.garden.map,.489),'garden')
    }
    register(mat,'treeSilver'+level,level,leaf(),'silver')
    register(mat,'treeNeedles'+level,level,leaf(needles,[.293,.236,.196][level]),'needle')
  }
  if(mat.lamina){
    register(mat,'treeGriselinia',0,leaf(),'strap',hedgeBands[0])
    register(mat,'treeGriseliniaClose',0,leaf(),'strap',hedgeBands[1])
  }
  register(mat,'treeBushBlade',0,leaf(),'bushBlade')
  register(mat,'treeBush',0,leaf(mat.garden.map,.491),'bush')
  register(mat,'treeBlade',0,leaf(),'blade')
  register(mat,'treeSpines',0,leaf(),'spines')
  register(mat,'treeLamina',0,leaf(mat.lamina,.498),'lamina')
}
