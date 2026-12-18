// Bounded traversal through a measured height map. Gradients come from
// the undisplaced surface, so a crack cannot select a much blurrier mip
// level just because the viewing ray crossed its rim.
export function measuredSurface(shader,map){
  // Three shares the material's defines with this callback. Modifying
  // that object here would change the cache key on the next draw.
  shader.defines={...shader.defines,RELIEF_STEPS:map.userData.steps}
  shader.uniforms.reliefMap={value:map}
}

// Project the observer onto the actual UV axes of each sloping street.
export function roadSurface(shader,map){
  measuredSurface(shader,map)
}
