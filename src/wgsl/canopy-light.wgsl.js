// A broad reflection of the cloud layer competes with pigment most in
// shadow. Share incident energy with the diffuse term so a shaded underside
// does not light up. Symonds Street and Great North Road set the range.
export const overcast = `
fn leafOvercast(colour: vec3f, pigment: vec3f, wet: f32) -> vec3f {
  if (scene.cloudCover > 0.61 && scene.weatherMode > 0.5 && scene.sunVector.y > 0.014) {
    let cover = smoothstep(0.61, 0.966, scene.cloudCover) * smoothstep(0.014, 0.284, scene.sunVector.y);
    let green = smoothstep(0.002, 0.019, pigment.g - max(pigment.r, pigment.b));
    let value = dot(colour, vec3f(0.2126, 0.7152, 0.0722));
    let film = 0.456 - 0.369*smoothstep(0.018, 0.112, value);
    let grey = value*vec3f(1.028, 0.988, 1.039);
    return mix(colour, grey, film*cover*green*(1.0 - 0.61*wet));
  }
  return colour;
}
`

// Light through the outermost tiers is strongly forward scattered.
// The caller handles direct sun. Here we shape the remaining skylight
// and account for transmission through a partly exposed spray.
export const lowSun = `
${overcast}
fn grazingDaylight() -> f32 {
  let height = scene.sunVector.y;
  let low = smoothstep(-0.004, 0.011, height)*(1.0 - smoothstep(0.018, 0.204, height));
  return scene.weatherMode * low * (1.0 - smoothstep(0.518, 0.873, scene.cloudCover));
}

fn leafForward(ray: vec3f) -> f32 {
  let c = max(0.0, dot(ray, scene.sunVector));
  let t = c*c*c;
  return t*t;
}

fn grazingSky(sky: f32, gap: f32) -> f32 {
  let opening = 0.079 + 0.957*smoothstep(0.258, 0.507, sky + 0.061*gap);
  let wrap = 1.92 - 1.147*smoothstep(0.288, 0.773, sky);
  return sky*sky*opening*wrap;
}

fn skyWindow(forward: f32) -> vec3f {
  // Blue upper sky over the crown, warmer through sun-facing gaps.
  return mix(vec3f(6.44, 6.11, 5.93), vec3f(15.31, 9.39, 3.42), forward);
}

fn transmittedLeaf(forward: f32) -> vec3f {
  return vec3f(0.629, 0.489, 0.063)*(0.047 + 2.187*forward);
}
`

// The stand and grove quads only bound the ray march. Write depth at
// the actual point of contact so neighbouring crowns can interleave.
export const crownDepth = `
struct CrownPixel {
  @builtin(frag_depth) depth: f32,
  @location(0) colour: vec4f,
}

fn crownPixel(clip: vec4f, colour: vec3f) -> CrownPixel {
  return CrownPixel(0.5 + 0.5*(clip.z/clip.w), vec4f(colour, 1.0));
}
`
