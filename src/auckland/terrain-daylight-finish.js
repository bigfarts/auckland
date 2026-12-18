// Filtered daylight still illuminates the walls and road between the
// ribs. Apply the weather response to that component only. The warm
// wash from the recessed fittings remains visible under a night sky.
export function lightWellMaterials(mat,T){
  const wall=mat.galleryWall=mat.pierFace.clone()
  const road=mat.galleryRoad=mat.motorway.clone()
  const paint=mat.galleryLamp=new T.MeshBasicMaterial({vertexColors:true})
  paint.customProgramCacheKey=()=> 'Recessed road lights'
  const chain=mat.motorway.onBeforeCompile
  for(const m of [wall,road]){
    const tar=m===road
    m.customProgramCacheKey=()=>tar?'Daylight screen chipseal':'Daylight screen panels'
    m.onBeforeCompile=(s,r)=>{
      if(tar)chain.call(m,s,r)
      s.uniforms.coverGrade=mat.weather.sceneGrade
      s.uniforms.coverNight=mat.weather.nightLevel
    }
  }
}
