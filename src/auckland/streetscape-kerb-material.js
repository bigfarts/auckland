// The vertex stage unwraps the metric arc carried on the public edge.
// Other meshes in this batch (station structures, bridge abutments and
// driveways) still use their ordinary two-dimensional texture coordinates.

export function kerbMaterial(path,aggregate){
  const material=path.clone()
  material.customProgramCacheKey=()=> 'Auckland concrete and bluestone kerbs'
  material.onBeforeCompile=s=>{
    s.uniforms.kerbAggregate={value:aggregate.map}
  }
  return material
}
