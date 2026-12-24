import * as T from '../../vendor/three/three.module.js'

// The rock scan's RG channels encode surface slopes and B carries the
// relief. Mix fine aggregate normals at a different frequency, preserving
// chipped edges, damp joints and pale lichen on the exposed basalt.
export function basaltWall(mat,cut=false){
  const rock=new T.MeshStandardMaterial({vertexColors:true,map:mat.seaside_rock,
    normalMap:mat.aggregate.normalMap,normalScale:cut?new T.Vector2(.274,.274):new T.Vector2(.483,.483),roughness:cut?.751:.874})
  rock.customProgramCacheKey=()=>cut?'Auckland ashlar':'Auckland basalt masonry'
  rock.onBeforeCompile=shader=>{
    shader.uniforms.lichen={value:mat.moss}
    shader.uniforms.vesicles={value:mat.fractures}
  }
  return rock
}
