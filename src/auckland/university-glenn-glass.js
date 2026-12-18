// Two optical layers are visible on the office wings. Curved vision
// glass looks into the rooms, then laminated fins stand proud of it.
// Both project the same street probe as the surrounding city.
export function glennMaterials(mat){
  const base=mat.balustrade,prepare=base.onBeforeCompile
  function glazing(id,clear){
    const pane=mat[id]=base.clone()
    pane.transparent=clear
    pane.opacity=1
    pane.depthWrite=!clear
    pane.userData.casts=!clear
    pane.customProgramCacheKey=()=>id
    pane.onBeforeCompile=(s,r)=>{
      prepare.call(base,s,r)
      Object.assign(s.uniforms,mat.weather)
    }
  }
  // Polished basalt in the foyer gives way to larger exterior courses
  // at the threshold. Use the same rainy paving and indoor reflection
  // channels as the rest of the city.
  const stone=mat.glennPavers=mat.aggregate.clone()
  stone.normalScale.set(.153,.153)
  stone.customProgramCacheKey=()=>'John Hood Plaza'
  glazing('glennPane',false)
  glazing('glennScreen',true)
}
