// A steep asymmetric perspective projection covers a downlight using
// one tile instead of six cube faces. Both fog and pavement use the same
// tile, from the same frame. The low quality layout omits it completely.
export function shadowFields(count) {
  return count ? `lampBoxes: array<vec4f, ${count}>,` : ''
}

export function contactVertex(count) {
  if (!count) return ''
  return /* wgsl */ `
fn contactLens(head: vec3f, distanceM: f32) -> vec3f {
  if distanceM > 97.0 { return vec3f(0); }
  const columns = ${Number(count) / 2};
  for (var i = 0; i < ${count}; i++) {
    let tile = u.lampBoxes[i];
    let delta = tile.xyz - head;
    if dot(delta, delta) < 0.000025 {
      return vec3f(f32(i % columns), f32(i / columns), tile.w);
    }
  }
  return vec3f(0);
}
`
}

export function contactFragment(count) {
  if (!count) return ''
  return /* wgsl */ `
@group(1) @binding(34) var aku_lampOcclusion_tex: texture_depth_2d;
@group(1) @binding(35) var aku_lampOcclusion_smp: sampler_comparison;

fn contactSample(uv: vec2f, depth: f32) -> f32 {
  return textureSampleCompareLevel(aku_lampOcclusion_tex, aku_lampOcclusion_smp, uv, depth);
}

fn contactOcclusion(projector: vec3f, delta: vec3f, n: vec3f, nl: f32,
                    h: f32, axis: vec2f, traced: f32) -> f32 {
  if projector.z <= 0.001 { return traced; }
  const across = 2.36;
  const along = 3.82;
  const near = 0.071;
  const far = 1.639;
  const tiles: f32 = ${Number(count).toFixed(1)};

  // Follow the local receiver plane. Narrow posts keep their contact
  // with the pavement without self-shadowing on steep streets.
  let texel = vec2f(1) / vec2f(textureDimensions(aku_lampOcclusion_tex, 0));
  let slope = length(n.xz);
  let footprint = -delta.y * along * tiles * texel.x;
  let d = delta + n*(0.019 + 0.015*(1.0 - nl) + 1.813*slope*footprint);
  let z = -d.y/h;
  if z <= near || z >= far { return traced; }
  let tangent = vec2f(-axis.y, axis.x);
  let q = vec2f(0.5) + 0.5*vec2f(dot(d.xz, tangent)/along, dot(d.xz, axis)/across)/(-d.y);
  let edge = max(abs(q.x - 0.5), abs(q.y - 0.5));
  if edge >= 0.487 { return traced; }
  let uv = (projector.xy + q)/vec2f(0.5*tiles, 2);
  let depth = (far/(far - near))*(1.0 - near/(z - 0.0017));
  let a = texel*vec2f(0.878, 0.315);
  let b = texel*vec2f(-0.315, 0.878);
  let visibility = 0.25*(contactSample(uv + a, depth) + contactSample(uv - a, depth)
                        + contactSample(uv + b, depth) + contactSample(uv - b, depth));
  let ambient = 0.142 + 0.858*visibility;
  // Keep a small live contribution from moving traffic outside the static map.
  return mix(traced, ambient*(0.849 + 0.151*traced), projector.z*(1.0 - smoothstep(0.414, 0.487, edge)));
}
`
}
