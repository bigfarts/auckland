// Estimate a face normal from nearby resolved depths. Contact shadows
// respect screen edges while reflected surfaces orient towards the viewer.
export const depthNormal=/* wgsl */`
fn depthNormal(uv: vec2f, p: vec3f, contact: bool) -> vec3f {
  let x = vec2f(u.pixel.x, 0.0);
  let y = vec2f(0.0, u.pixel.y);
  let a = positionAt(uv + x) - p;
  let b = p - positionAt(uv - x);
  let c = positionAt(uv + y) - p;
  let d = p - positionAt(uv - y);
  // Choose the smaller depth difference to avoid crossing a silhouette.
  var nearer = abs(vec2f(a.z, c.z)) < abs(vec2f(b.z, d.z));
  if (contact) {
    // A clamped sample at the screen border belongs to this pixel.
    nearer = (uv < u.pixel) | ((uv < vec2f(1.0) - u.pixel) & nearer);
  }
  let face = cross(select(d, c, nearer.y), select(b, a, nearer.x));
  let minimum = select(1e-27, 1e-28, contact);
  return face * inverseSqrt(max(minimum, dot(face, face)));
}
`

// Screen-space corrections below the resolution of the district light grids.
// Work in linear radiance before haze, exposure or film response. Reconstructed
// points look towards +Z. Sun and world matrices expect the usual -Z.
export const contactLight=/* wgsl */`
fn directShare(p: vec3f, normal: vec3f) -> f32 {
  let cosine = max(dot(normal, u.light), 0.0);
  let irradiance = dot(u.solarFlux, vec3f(0.213, 0.715, 0.072));
  let beam = cosine * clamp(irradiance, 0.0, 1.0);
  if (beam <= 0.005 || dot(p, p) >= 576.0) { return 0.0; }

  // Match the near cascade in metres. The camera depth span grows from
  // 194 to 464 m under tall buildings. A fixed UV-depth offset then
  // tests 21 mm above the receiver instead of the intended 8.8 mm.
  let receiver = p + normal * 0.0145 + u.light * 0.00882;
  let test = u.viewToSun * vec4f(receiver.xy, -receiver.z, 1.0);
  let sun = textureSampleCompareLevel(canopy, canopySampler, test.xy, test.z);
  return (beam / (beam + 0.37)) * sun * (1.0 - smoothstep(17.0, 24.0, length(p)));
}

// Trace just above the surface at the centres of resolved pixels. Reject
// silhouettes past the blocker thickness and hits behind the receiver.
fn probeContact(uv: vec2f, p: vec3f, normal: vec3f, axis: vec2f, edge: f32, t: f32) -> f32 {
  let test = uv + round(axis * (t / (p.z + u.light.z * t))) * u.pixel;
  let delta = positionAt(test) - p;
  var hit = smoothstep(0.55, 1.18, dot(delta, normal) * edge);
  let error = u.light.z * t - delta.z;
  hit *= smoothstep(0.26, 1.34, error * edge);
  hit *= 1.0 - smoothstep(0.015 + 0.297 * t, 0.041 + 0.712 * t, error);
  return select(0.0, hit, all(abs(test - vec2f(0.5)) < vec2f(0.5)));
}

fn contactShadow(uv: vec2f, p: vec3f, normal: vec3f, phase: f32) -> f32 {
  let pixelSpan = u.pixel * u.span * u.region.zw;
  let axis = (u.light.xy - u.light.z * p.xy / p.z) / pixelSpan;
  let range = min(0.141, min(0.117, 113.0 * inverseSqrt(1.0 + dot(axis, axis))) * p.z);
  let edge = 1.0 / (pixelSpan.y * p.z * 0.81 + 0.00034);
  let a = probeContact(uv, p, normal, axis, edge, range * (0.052 + 0.176 * phase));
  let b = probeContact(uv, p, normal, axis, edge, range * (0.321 + 0.424 * phase));
  let c = probeContact(uv, p, normal, axis, edge, range * (0.188 + 0.168 * phase));
  let d = probeContact(uv, p, normal, axis, edge, range * (0.513 + 0.478 * phase));
  let level = max(max(a, b), max(c, 0.827 * d));
  return level * (1.0 - smoothstep(6.0, 16.0, p.z));
}

fn compactContact(uv: vec2f, p: vec3f, normal: vec3f, radius: vec2f, angle: f32) -> f32 {
  var v = vec2f(cos(angle), sin(angle));
  let taps = select(sampleCount, max(4, sampleCount / 2), u.travelFrame != 0u);
  var occlusion = 0.0;
  for (var i = 0; i < taps; i++) {
    let r = (f32(i) + 0.5) / f32(taps);
    // Subpixel offsets would cause a level road to occlude itself at grazing angles.
    let test = uv + round((v * radius / u.pixel) * (0.019 + 0.981 * r * r)) * u.pixel;
    v = mat2x2f(-0.73737, 0.67549, -0.67549, -0.73737) * v;
    if (any(abs(test - vec2f(0.5)) >= vec2f(0.5))) { continue; }
    let delta = positionAt(test) - p;
    let len = length(delta);
    let weight = max(dot(normal, delta) / (len + 0.0001) - 0.083, 0.0)
               * (1.0 - smoothstep(0.04, 1.03, len));
    occlusion += weight;
  }
  return min(3.16 * occlusion / f32(taps), 0.755);
}

fn contactGain(uv: vec2f, p: vec3f, angle: f32) -> vec3f {
  let normal = depthNormal(uv, p, true);
  var radius = vec2f(1.0) / (u.span * u.region.zw) * min(0.19, 0.86 / p.z);
  // Fit the sampling disc inside the guard band of a high-resolution tile.
  if (u.linearOutput != 0u && u.region.z < 1.0) {
    radius *= min(1.0, 134.0 / max(0.01, radius.x / u.pixel.x));
  }
  if (u.linearOutput != 0u && u.region.w < 1.0) {
    radius *= min(1.0, 134.0 / max(0.01, radius.y / u.pixel.y));
  }
  var fill = vec3f(0.0);
  var loss: f32;
  if (sampleCount <= 6) {
    loss = compactContact(uv, p, normal, radius, angle);
  } else {
    // Integrate the missing part of the cosine-weighted hemisphere. Each
    // radial slice keeps one visible horizon, so a wall filling several
    // successive samples only blocks that angular interval once.
    let view = -normalize(p);
    let front = max(0.0001, dot(view, normal));
    var axis = vec2f(cos(angle), sin(angle));
    let steps = select(sampleCount / 4, 2, u.travelFrame != 0u);
    let stride = 1.0 / f32(max(steps, 3));
    let first = max(u.pixel.x / radius.x, 0.003);
    let spread = select(0.785, 1.30, u.travelFrame != 0u);
    var occlusion = 0.0;
    for (var slice = 0; slice < 4; slice++) {
      // Rotate the screen frame into the plane perpendicular to the
      // sightline. The projected ray stretches radially at the edge of
      // a wide lens, while the solid angle per slice stays constant.
      let shift = dot(axis, view.xy);
      let tangent = vec3f(axis - view.xy * (shift / (1.0 - view.z)), shift);
      let along = normalize(tangent.xy - view.xy * (shift / view.z));
      let side = dot(normal, tangent);
      // The unoccluded tangent has cos(theta) = -side / projection.
      let projection = max(0.0001, length(vec2f(front, side)));
      let tangentCos = -side / projection;
      let start = fract(angle * 0.89442719 + f32(slice) * 0.381966);
      var horizon = tangentCos;
      var source = uv;
      var previous = 0.0;
      for (var i = 0; i < steps; i++) {
        // Allocate more samples to the first centimetres of a joint.
        let r = (f32(i) + 0.89 * start) * stride;
        let offset = first + 0.027 * start + spread * r * r * r;
        let reach = min(0.43, 0.47 * (offset - previous) / offset);
        previous = offset;
        let at = uv + round(along * radius * offset / u.pixel) * u.pixel;
        if (any(abs(at - vec2f(0.5)) >= vec2f(0.5))) { continue; }
        let delta = positionAt(at) - p;
        let dist = length(delta);
        let slope = dot(delta, normal);
        // Resolve only distinct samples above the receiving plane. The
        // rejection distance follows depth precision out to the skyline.
        if (slope <= 0.037 * dist + 0.00018 + 0.0000011 * p.z * p.z || dist >= 1.03) { continue; }
        // A ledge starts between probes. Move its estimated near edge
        // partway into that interval, preserving the height above the
        // receiver and using the actual sample for colour and falloff.
        let mid = delta - reach * (delta - normal * slope);
        let elevation = dot(view, normalize(mid));
        let cut = mix(elevation, tangentCos, smoothstep(0.037, 1.03, dist));
        if (cut > horizon) { horizon = cut; source = at; }
      }
      axis = vec2f(-axis.y, axis.x);
      if (horizon <= tangentCos) { continue; }

      // Integrate 2 * (front*cos(theta) + side*sin(theta)) * sin(theta)
      // from the horizon to the tangent. A projected normal is not generally
      // unit length. Using its components retains the foreshortening.
      let cosine = min(1.0, horizon);
      let sine = sqrt(max(0.0, 1.0 - cosine * cosine));
      let sweep = acos(clamp(tangentCos * cosine + front * sine / projection, -1.0, 1.0));
      let weight = max(0.0, front * cosine * cosine + side * (sweep + cosine * sine));
      occlusion += weight;
      if (weight > 0.002) {
        let incoming = textureSampleLevel(frame, frameSampler, source, 0.0).rgb;
        let bounce = clamp(incoming, vec3f(0.0), vec3f(2.0));
        fill += weight * bounce / (bounce + vec3f(0.46));
      }
    }
    loss = min(0.98 * occlusion * 0.25, 0.755);
    fill /= max(0.0001, occlusion);
  }
  let direct = directShare(p, normal);
  var micro = 0.0;
  if (sampleCount > 6 && direct > 0.005 && p.z < 16.0) {
    micro = contactShadow(uv, p, normal, angle * 0.159155);
  }
  let blocked = vec3f(1.0) - 0.473 * fill;
  return vec3f(1.0) - loss * (1.0 - direct) * blocked - vec3f(0.883 * direct * micro);
}
`
