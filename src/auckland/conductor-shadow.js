import * as T from '../../vendor/three/three.module.js'

// A 16.8 mm line on the 36 mm near shadow grid misses entire rows of
// depth samples. Conserve the projected area in each run of columns
// instead. Adjacent blockers then share the same PCF footprint.
function sizeGrid(renderer,mesh){
  const target=renderer.getRenderTarget()
  mesh.customDepthMaterial.uniforms.wireGrid.value.set(target.width*.5,target.height*.5)
}

export function conductorShadow(mesh){
  mesh.customDepthMaterial=mesh.material.wireDepth??=new T.ShaderMaterial({
    wgslProgram:'conductor/cast',
    vertexColors:true,colorWrite:false,uniforms:{wireGrid:{value:new T.Vector2()}}
  })
  mesh.onBeforeShadow=sizeGrid
}
