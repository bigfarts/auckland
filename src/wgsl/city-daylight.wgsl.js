// Skyline daylight and the measured central-city height field. The
// second channel holds the maximum height of shade behind each obstacle.
export const cityDaylight = `
struct CityLight {
  normal: vec3f,
  eye: vec3f,
  albedo: vec3f,
  block: vec2f,
  central: bool,
  altitude: f32,
  openSun: f32,
  ambientLight: f32,
  canyon: f32,
  sun: f32,
  ambient: vec3f,
  direct: vec3f,
}

fn heightField(uv: vec2f, mip: f32) -> vec2f {
  return textureSampleLevel(downtown, downtownSampler, uv, mip).rg * 255.0;
}

fn cityLight(face: City) -> CityLight {
  var light: CityLight;
  let raw = cross(dpdx(face.place), dpdy(face.place));
  let n = raw * inverseSqrt(max(0.00000000001, dot(raw, raw)));
  light.normal = n;
  light.eye = normalize(scene.cameraPosition - face.place);
  light.albedo = pow(face.surface.rgb, vec3f(2.2));
  let block = (face.place.xz - scene.frame.xy)*scene.frame.z;
  light.block = block;
  light.central = all(block > vec2f(0.006)) && all(block < vec2f(0.994));
  let y = face.place.y + scene.frame.w;
  light.altitude = y;
  light.openSun = longShadow(face.place, n);
  light.ambientLight = 1.0;
  if (light.central) {
    let stepUV = n.xz*scene.frame.z;
    let obstacle = heightField(block + stepUV*3.29, 0.0);
    let shade = smoothstep(y + 0.82, y + 3.6, obstacle.g);
    // The walking shadow map covers near surfaces in much higher detail.
    light.openSun *= 1.0 - 0.962*shade*smoothstep(881.0, 1640.0, face.range);

    // Mean heights in two forward-facing areas approximate the part
    // of the visible sky lost between towers. On upward surfaces the
    // two areas stay centred on the roof and ignore the roof itself.
    let mid = heightField(block + stepUV*11.6, 2.36);
    let wide = heightField(block + stepUV*29.5, 3.78);
    light.canyon = 0.453*smoothstep(y + 0.14, y + 17.0, obstacle.x)
      + 0.349*smoothstep(y + 0.18, y + 21.0, mid.x)
      + 0.296*smoothstep(y + 0.61, y + 28.0, wide.x);
    light.ambientLight -= min(0.687, 0.58*light.canyon + 0.092*shade);
  }
  light.sun = max(0.0, dot(scene.sunlight, n))*light.openSun;
  let hemisphere = mix(vec3f(0.106, 0.11, 0.117), vec3f(0.335, 0.437, 0.605), n.y*0.5 + 0.5);
  light.ambient = hemisphere * light.ambientLight * scene.diffuseFlux;
  light.direct = light.sun * vec3f(2.224, 2.152, 1.966) * scene.solarFlux;
  return light;
}

fn skyRadiance(d: vec3f, blur: f32) -> vec3f {
  if (scene.weatherMode > 0.5) {
    let current = min(vec3f(8.21), exteriorSky(d, blur));
    let ground = mix(vec3f(0.136, 0.147, 0.124), vec3f(0.037, 0.102, 0.127),
      smoothstep(-0.24, -0.055, d.y));
    return mix(ground * scene.diffuseFlux, current, smoothstep(-0.077, 0.046, d.y));
  }
  // The horizon and cloud banks come from the same radiance map as the
  // open sky. A facade reflects a much narrower lobe than the sea.
  let elevation = asin(clamp(d.y, 0.001, 0.994))*(1.0 + 0.219*smoothstep(-0.02, 0.1, d.y));
  let uv = vec2f(atan2(d.z, d.x)*0.15915494 + 0.5 + scene.offset, elevation*0.31831 + 0.5);
  var light = min(textureSampleLevel(sky, skySampler, uv, blur).rgb, vec3f(4.7));
  let blue = smoothstep(0.091, 0.319, (light.b - light.r)/max(0.263, light.b));
  light *= mix(vec3f(1.451, 1.502, 1.692), vec3f(0.541, 1.079, 1.922),
    blue*smoothstep(0.005, 0.121, d.y));
  let ground = mix(vec3f(0.147, 0.153, 0.143), vec3f(0.059, 0.157, 0.196), smoothstep(-0.21, -0.029, d.y));
  return mix(ground, light, smoothstep(-0.034, 0.048, d.y));
}

// Return the opacity and illumination of an intervening block along
// the reflected ray. Longer rays fade to blue as the distance grows.
fn reflectedBlock(light: CityLight, ray: vec3f, metres: f32) -> vec2f {
  let uv = light.block + ray.xz*(scene.frame.z*metres);
  let h = heightField(uv, 0.0);
  let alt = max(3.0, light.altitude + metres*ray.y);
  let edge = 1.04 + 0.027*metres;
  let wall = smoothstep(alt - edge, alt + edge, h.x);
  let shade = smoothstep(alt - 0.73, alt + 4.32, h.y);
  return vec2f(wall, wall*(0.91 - 0.49*shade));
}
`
