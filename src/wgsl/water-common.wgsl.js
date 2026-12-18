// The renderer uses the same camera matrices for the water, the shore
// and their reflections. Only final device coordinates change convention.
export const clipPosition = /* wgsl */ `
fn clipPosition(p: vec4f) -> vec4f {
  return vec4f(p.x, -p.y, 0.5 * (p.z + p.w), p.w);
}
`

export const localAxes = /* wgsl */ `
fn localAxes(m: mat4x4f) -> mat3x3f {
  return mat3x3f(m[0].xyz, m[1].xyz, m[2].xyz);
}
`

// Bow spray and wake foam respond to the same illumination. Fine bubbles
// scatter skylight even when the direct beam is below the horizon.
export const foamLight = /* wgsl */ `
fn foamLight(diffuse: f32, direct: f32, dark: f32) -> vec3f {
  var light = vec3f(1.0);
  if (scene.weatherMode > 0.5) {
    light = scene.sceneGrade * (diffuse * scene.diffuseFlux + direct * scene.solarFlux);
  }
  return light + dark * vec3f(0.044, 0.055, 0.086);
}
`
