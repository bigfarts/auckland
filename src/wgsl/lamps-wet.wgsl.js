// Rain streaks, road film and lamp projections use the same survey-space
// pattern. Preserve the order of operations here so patches stay aligned.
export const rainHash = /* wgsl */ `
fn rainHash(p: vec2f) -> f32 {
  var q = fract(p.xyx * vec3f(0.1031, 0.1173, 0.1077));
  q += vec3f(dot(q, q.yzx + vec3f(33.33)));
  return fract((q.x + q.y) * q.z);
}
`

export const wetGeometry = rainHash + /* wgsl */ `
fn rainNoise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let t = f*f * (vec2f(3) - 2.0*f);
  let a = mix(rainHash(i), rainHash(i + vec2f(1, 0)), t.x);
  let b = mix(rainHash(i + vec2f(0, 1)), rainHash(i + vec2f(1)), t.x);
  return mix(a, b, t.y);
}

// Depressions fill progressively. A tilted surface sheds the water film.
fn wetPile(world: vec3f, normal: vec3f, wetness: f32) -> f32 {
  let slope = length(normal.xz);
  let level = wetness * (1.0 - smoothstep(0.062, 0.236, slope));
  if level < 0.035 { return 0.0; }
  let r = mat2x2f(0.779, 0.627, -0.627, 0.779) * world.xz;
  let depression = 0.483 * rainNoise(r * vec2f(0.63, 0.84))
                 + 0.291 * rainNoise(world.xz * 1.925)
                 + 0.150 * rainNoise(r * 6.183)
                 + 0.076 * rainNoise(world.xz * 18.793);
  let height = 0.801 - 0.18*level + 0.066*smoothstep(0.019, 0.111, slope);
  return smoothstep(height - 0.066, height + 0.049, depression)
       * smoothstep(0.041, 0.501, level);
}
`
