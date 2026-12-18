// Reflection, refraction and shadows over the Waitematā. Keep scene
// geometry, sky exposure and water-column shading separate until the
// final Fresnel blend at the moving surface.
export const seaReflection = /* wgsl */ `
fn seaHash(xy: vec2f) -> f32 {
  var p = fract(xy.xyx * vec3f(0.1031, 0.103, 0.0973));
  p += vec3f(dot(p, p.yzx + vec3f(33.33)));
  return fract((p.x + p.y) * p.z);
}

// Light scattered by suspended sediment travels some distance before
// leaving the water. Integrate visibility along that column, including
// refraction across the troughs and crests of a wave.
fn wetShadow(world: vec3f, normal: vec3f, eye: vec3f, pixel: f32) -> f32 {
  if (scene.spanTexel == 0.0) { return 1.0; }
  var q = (scene.spanClip * vec4f(world, 1.0)).xyz;
  if (shadowRim(q) > 0.494) { return 1.0; }
  q.z -= scene.spanTexel * 0.000622;
  let through = refract(-eye, normal, 0.75);
  let beam = refract(-scene.sun, normal, 0.75);
  let column = through / max(0.376, -through.y) - beam / max(0.376, -beam.y);
  let offset = localAxes(scene.spanClip) * column;
  let phase = seaHash(floor(world.xz * 7.9));
  var seed = vec2f(cos(phase * 6.28318), sin(phase * 6.28318));
  let pitch = (0.294 + min(2.46, pixel * 0.57)) / (scene.spanTexel * vec2f(textureDimensions(spanDepth, 0)));
  var sum = 0.0;
  for (var i = 0; i < 7; i++) {
    let u = (f32(i) + phase) * 0.14285714;
    let depth = -3.194 * log(1.0 - min(0.992, u));
    let jitter = pitch * seed * (0.711 + depth * 0.584);
    let probe = q + depth * offset + vec3f(jitter, 0.0);
    sum += textureSampleCompareLevel(spanDepth, spanDepthSampler, probe.xy, probe.z);
    seed = mat2x2f(-0.73737, 0.67549, -0.67549, -0.73737) * seed;
  }
  return sum * 0.14285714;
}

// Vary the entry point over the integrated light column while keeping
// hard contacts with nearby piles in the foreground shadow map.
fn seaShadow(shore: vec3f, normal: vec3f, eye: vec3f, pixel: f32, slope: vec2f,
             ridge: f32, force: f32, gustLine: f32, capillary: f32) -> f32 {
  let wavering = (0.592 * (gustLine - 0.5) + 3.47 * capillary + 2.114 * ridge) * min(1.0, force);
  let bend = 4.13 * slope + eye.xz * wavering;
  let surfaceAt = shore + vec3f(bend.x, 0.18 * ridge, bend.y);
  var beam = wetShadow(surfaceAt, normal, eye, pixel);
  beam = min(beam, longShadow(shore, vec3f(0.0, 1.0, 0.0)));
  let q = (scene.sunClip * vec4f(shore, 1.0)).xyz;
  let edge = shadowRim(q);
  if (edge < 0.499) {
    let contact = textureSampleCompareLevel(worldSun, worldSunSampler, q.xy, q.z);
    beam = min(beam, mix(contact, 1.0, smoothstep(0.43, 0.494, edge)));
  }
  return beam;
}

fn seaToSky(d: vec3f) -> vec2f {
  return vec2f(0.5 + atan2(d.z, d.x) * 0.159154943, 0.5 + asin(clamp(d.y, 0.0, 1.0)) * 0.318309886);
}

fn directCloud(p: vec3f) -> f32 {
  let box = scene.cloudShadowBox;
  let sun = scene.sunVector;
  if (box.z <= 0.0 || sun.y < 0.0) { return 1.0; }
  let uv = (p.xz - box.xy - (p.y - box.w) * sun.xz / max(0.035, sun.y)) * box.z;
  let shadow = textureSampleLevel(cloudShadow, cloudShadowSampler, vec2f(0.5) + uv, 0.0).r;
  return 1.0 - shadow * (1.0 - smoothstep(0.441, 0.5, max(abs(uv.x), abs(uv.y))));
}

fn skyColour(ray: vec3f, blurred: f32) -> vec3f {
  if (scene.weatherMode > 0.5) {
    let uv = seaToSky(ray);
    let incoming = textureSampleLevel(weatherSky, weatherSkySampler, uv, 0.84).rgb;
    let diffuse = textureSampleLevel(weatherSky, weatherSkySampler, uv, 3.5 + blurred * 1.7).rgb;
    return mix(incoming, diffuse, 0.18 + 0.55 * blurred);
  }
  let uv = vec2f(atan2(ray.z, ray.x) * 0.15915494 + 0.5 + scene.offset,
                 asin(clamp(ray.y, 0.0, 1.0)) * 0.31831 + 0.5);
  let incoming = textureSample(sky, skySampler, uv).rgb;
  return clamp(incoming * vec3f(1.23, 1.49, 1.895), vec3f(0.014, 0.036, 0.076), vec3f(2.2, 2.95, 4.7));
}

struct MirrorLight {
  colour: vec3f,
  structure: f32,
}

fn mirrorLight(shore: vec3f, ray: vec3f, dist: f32, facing: f32,
               blurred: f32, distant: f32, wind: f32) -> MirrorLight {
  let skyLight = skyColour(ray, blurred);
  if (scene.reflected == 0u) { return MirrorLight(skyLight, 0.0); }

  // Reconstruct the undisturbed mirror hit before projecting the bent
  // ray. The inverse camera expects the original [-1,1] depth convention.
  let pos = scene.reflectedProjection * vec4f(shore, 1.0);
  let centre = 0.5 * pos.xy / pos.w;
  var uv = vec2f(0.5) + centre;
  let z = textureSample(reflectedDepth, reflectedDepthSampler, uv);
  let hit = scene.lifted * vec4f(uv * 2.0 - vec2f(1.0), z * 2.0 - 1.0, 1.0);
  var remaining = dist * 3.0;
  if (z <= 0.99999) {
    remaining = min(remaining, distance(shore, hit.xyz / max(0.00001, hit.w)));
  }
  let bent = scene.reflectedProjection * vec4f(shore + ray * remaining, 1.0);
  let shift = clamp(0.5 * bent.xy / max(0.001, bent.w) - centre,
                    vec2f(-0.201, -0.241), vec2f(0.201, 0.241));

  // At grazing incidence a small change in facet slope moves a reflected
  // point light down the wave face. Preserve that stretch while narrowing
  // the footprint across the wave.
  let narrow = scene.nightLevel * (1.0 - 0.71 * facing);
  uv += shift * (vec2f(mix(0.517, 0.291, blurred)) + vec2f(0.0, 0.273 * blurred * narrow));
  let feather = smoothstep(0.012, 0.084, min(min(uv.x, uv.y), min(1.0 - uv.x, 1.0 - uv.y)));

  // The distant skyline occupies a narrow part of the reflected
  // hemisphere. Integrate the unresolved curvature of capillary waves
  // along a vertical lobe while keeping nearby piles well defined.
  let depthWeight = remaining / max(1.0, remaining + dist);
  let slopeCone = mix(0.00152, 0.0384, blurred) * (0.687 + 0.437 * wind) * depthWeight;
  let extent = vec2f(textureDimensions(reflection, 0));
  let mip = clamp(log2(max(1.0, extent.y * slopeCone * (0.657 - 0.341 * narrow))), 0.0, 5.0);
  let streak = vec2f(0.137 - 0.083 * narrow, 1.0) * slopeCone * (0.553 - 0.093 * narrow);
  var land = textureSampleLevel(reflection, reflectionSampler, uv, mip).rgb * 0.465;
  land += (textureSampleLevel(reflection, reflectionSampler, uv - streak, mip).rgb
         + textureSampleLevel(reflection, reflectionSampler, uv + streak, mip).rgb) * 0.2675;
  if (invalidRadiance(land)) { land = skyLight; }
  if (scene.weatherMode > 0.5) {
    // Match mirror exposure before combining the sky and surface lobes.
    // Bright coastal lights can span both in the filtered mip.
    let hitDepth = textureSample(reflectedDepth, reflectedDepthSampler, uv);
    if (hitDepth < 0.999992) {
      land *= scene.sceneGrade;
      let haze = 1.0 - exp(-remaining * min(0.004, scene.mistDensity + 0.000037));
      land = mix(land, skyLight, 0.755 * haze);
    } else {
      land = mix(skyLight, land * scene.reflectedSkyGrade, 0.52 + 0.37 * narrow);
    }
    if (narrow > 0.0) {
      // An isotropic mip dilutes unresolved glints across the short
      // axis. Recover the bright lobe relative to the local sky.
      let glint = max(vec3f(0.0), land - skyLight * 1.37);
      land += glint * narrow * blurred * (0.97 + 0.37 * wind);
    }
  }

  let shadowed = 1.0 - smoothstep(0.022, 0.171, dot(land, vec3f(0.22, 0.67, 0.11)));
  let structure = feather * shadowed * (1.0 - 0.317 * distant);
  let cap = select(vec3f(2.8, 3.7, 4.5), vec3f(18.0), scene.weatherMode > 0.5);
  return MirrorLight(mix(skyLight, min(land, cap), feather), structure);
}
`
