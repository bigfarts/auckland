// Shared between the walking mesh and the distant optical volume. Both
// stages see the WebGPU fragment position in framebuffer coordinates.
export const canopyHash = `
fn canopyHash(bits: u32) -> u32 {
  var h = (bits ^ (bits >> 16u))*0x7feb352du;
  h = (h ^ (h >> 15u))*0x846ca68bu;
  return h ^ (h >> 16u);
}
`

export const canopyTransition = `
${canopyHash}
fn canopyRank(position: vec2f) -> f32 {
  // Rotate and perturb the four strata once per 4 × 4 cell.
  let p = vec2u(position);
  let h = canopyHash((p.x >> 2u) + ((p.y >> 2u) << 16u));
  var pair = vec2f(p & vec2u(1));
  if ((h & 1u) == 1u) { pair = pair.yx; }
  var group = vec2f((p >> vec2u(1)) & vec2u(1));
  if ((h & 2u) == 2u) { group = group.yx; }
  let delta = vec2f(f32((h >> 1u) & 255u), f32((h >> 9u) & 255u)) * (0.066/255.0) - vec2f(0.033);
  let rank = f32(h >> 17u)*(1.0/32768.0) + dot(pair, vec2f(0.5, 0.25) + delta)
           + dot(group, vec2f(0.125, 0.0625));
  // The shadow angle already advances with each camera sample.
  return fract(rank + scene.canopySample.z*0.15915494309);
}
`
