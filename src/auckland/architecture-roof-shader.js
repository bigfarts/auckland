import * as T from '../../vendor/three/three.module.js'
import {roofPages} from './roof-levels-data.js'
import {SPAN} from './archive.js'

// Match the street mesh and the skyline. Both are in the original villa
// frame after modelMatrix, while the colour survey uses the NZTM grid.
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
  return {flightPlan:page?.flightPlan??{value:null},
    flightArea:page?.flightArea??{value:new T.Vector4(0,0,0,0)},flightPhoto:page?.flightPhoto??{value:null},
    ...roofRegistration(page),roofPage:page?.photoArea??{value:new T.Vector3()},roofSurvey:page?.aerialImage??{value:null}}
}

// Share the existing imagery. Cap the material cache at one instance
// per active aerial sheet and release it with the last referring mesh.
function regionalRoof(material,tiled){
  material.roughness=tiled?.798:.582
  material.metalness=tiled?.021:.163
  material.customProgramCacheKey=()=>tiled?'NZ interlocking tiles':'NZ long-run'
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,roofUniforms())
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
  return m
}
export function roofMaterials(mat){
  mat.ventilation=fanMaterial()
  const iron=mat.archIron=mat.roof.clone()
  iron.color.setRGB(6.187,5.395,5.415)
  regionalRoof(iron,false)
  regionalRoof(mat.panTiles,true)
}
