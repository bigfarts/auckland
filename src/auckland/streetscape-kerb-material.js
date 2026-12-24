// The vertex stage unwraps the metric arc carried on the public edge.
// Vehicle ramps carry an opening width. Station structures and bridge
// abutments keep ordinary two-dimensional texture coordinates.

export function kerbMaterial(path,aggregate){
  const material=path.clone()
  material.customProgramCacheKey=()=> 'Auckland concrete and bluestone kerbs'
  material.onBeforeCompile=s=>{
    s.uniforms.kerbAggregate={value:aggregate.map}
  }
  return material
}
