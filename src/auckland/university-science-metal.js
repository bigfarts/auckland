// Brushed stainless steel folds on Hiwa. Reuse the street probe and
// its depth reprojection so every angled sheet turns a slightly different
// part of the adjacent road and sky. No additional material samplers.
export function steelMaterials(mat){
  const parent=mat.archSign,sign=parent.onBeforeCompile
  const room=mat.facultyInterior=parent.clone()
  room.customProgramCacheKey=()=> 'Science and Recreation occupied interiors'
  room.onBeforeCompile=(shader,renderer)=>{
    sign.call(parent,shader,renderer)
  }
  const sheet=mat.balustrade,prepare=sheet.onBeforeCompile
  const m=mat.hiwaSteel=sheet.clone()
  m.transparent=false
  m.opacity=1
  m.depthWrite=true
  m.customProgramCacheKey=()=> 'Hiwa stainless steel folds'
  m.onBeforeCompile=(shader,renderer)=>{
    prepare.call(sheet,shader,renderer)
  }
}
