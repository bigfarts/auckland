// The recess and stair behind the entrance receive little skylight. Keep
// their diffuse return separate from reflected sunlight and retain a
// low safety light after the public areas close for the night.
function interiorMaterial(mat){
  const m=mat.libraryAisle=mat.archSign.clone()
  m.customProgramCacheKey=()=> 'University foyer'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
  }
}

// Stainless cable cloth on Symonds Street. The outer wire and the
// interior glazing have different depths. A footprint-filtered weave
// keeps narrow threads from aliasing on the skyline and while walking.
function sunshadeMaterial(mat){
  const m=mat.libraryMesh=mat.archSign.clone()
  m.customProgramCacheKey=()=> 'Kate Edger sunshade'
  m.transparent=true
  m.opacity=1
  m.depthWrite=false
  m.forceSinglePass=true
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather)
  }
}

export function libraryMaterials(mat){
  sunshadeMaterial(mat)
  interiorMaterial(mat)
  const pane=mat.balustrade,prepare=pane.onBeforeCompile
  const m=mat.libraryPane=pane.clone()
  m.transparent=false
  m.opacity=1
  m.depthWrite=true
  m.customProgramCacheKey=()=> 'University reading rooms'
  m.onBeforeCompile=(s,r)=>{
    prepare.call(pane,s,r)
    Object.assign(s.uniforms,mat.weather)
  }
}
