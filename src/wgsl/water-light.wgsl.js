// The sea and inland ponds share a long-range shadow map and a planar
// reflection target. A transient invalid sample must fall back to the sky.
export const waterLight = /* wgsl */ `
fn invalidRadiance(rgb: vec3f) -> bool {
  // Ignore the sign, then test the all-ones exponent of either infinity or NaN.
  let magnitude = bitcast<vec3u>(rgb) & vec3u(0x7fffffffu);
  return any(magnitude >= vec3u(0x7f800000u));
}

fn shadowRim(p: vec3f) -> f32 {
  let edge = abs(p - vec3f(0.5));
  return max(max(edge.x, edge.y), edge.z);
}

fn shadowTaps(depth: texture_depth_2d, comparison: sampler_comparison,
              q: vec3f, stepUV: vec2f) -> f32 {
  let across = vec2f(-stepUV.y, stepUV.x);
  return 0.25 * (textureSampleCompareLevel(depth, comparison, q.xy + stepUV, q.z)
               + textureSampleCompareLevel(depth, comparison, q.xy - stepUV, q.z)
               + textureSampleCompareLevel(depth, comparison, q.xy + across, q.z)
               + textureSampleCompareLevel(depth, comparison, q.xy - across, q.z));
}

fn longShadow(place: vec3f, normal: vec3f) -> f32 {
  if (scene.longBias <= 0.0) { return 1.0; }
  var q = (scene.longClip * vec4f(place + scene.longBias * normal, 1.0)).xyz;
  let rim = shadowRim(q);
  if (rim >= 0.5) { return 1.0; }
  q.z -= 0.000263;
  let stride = vec2f(0.371, 0.16) / vec2f(textureDimensions(longSun, 0));
  let beam = shadowTaps(longSun, longSunSampler, q, stride);
  return mix(beam, 1.0, smoothstep(0.418, 0.5, rim));
}
`
