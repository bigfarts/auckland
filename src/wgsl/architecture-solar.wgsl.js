// A filtered sky retains cloud colour but loses the solar disc.
// Recover the unresolved light with the same sun as the shadow maps.
// Normals, eyes and reflected rays are all in renderer space.
export const solarLobes = `
fn fresnelPower(cosine: f32) -> f32 {
  let m = 1.0 - clamp(cosine, 0.0, 1.0);
  let n = m*m;
  return n*n*m;
}

fn discEnergy() -> vec3f {
  return scene.solarFlux*(1.0 - 0.847*scene.sunOcclusion)*smoothstep(-0.009, 0.012, scene.sunVector.y);
}

fn sunnyPane(ray: vec3f, cosine: f32, distortion: f32, clear: f32) -> vec3f {
  if (scene.weatherMode < 0.5 || clear < 0.002) { return vec3f(0); }
  let d = clamp(dot(normalize(ray), scene.sunVector), 0.0, 1.0);
  if (d < 0.718) { return vec3f(0); }
  // Bow, joints and the pixel filter spread a small amount of the
  // narrow lobe. Each lobe conserves energy as it broadens.
  let rough = clamp(distortion, 0.0, 1.0);
  let power = mix(3807.0, 594.0, rough);
  let core = 0.0138*power*exp2((d - 1.0)*1.443*power);
  let glow = (1.53 + 2.27*scene.twilightResponse)*exp2((d - 1.0)*129.0);
  let haze = 1.936*scene.twilightResponse*exp2((d - 1.0)*14.3);
  let glass = 0.167 + 0.837*fresnelPower(cosine);
  return discEnergy()*glass*(core + glow + haze)*clear;
}
`

// A standing seam is a small curved reflector. Treat the folded metal
// separately from the broader distribution of weathered sheet normals.
// Include roofFilm and skyLobe before these functions.
export const steelLobes = `
fn metalLobe(nh: f32, nl: f32, nv: f32, slope: f32) -> f32 {
  let aa = slope*slope;
  let q = nh*nh*(aa - 1.0) + 1.0;
  let ggx = 0.31831*aa/(q*q);
  let light = nv*sqrt(nl*nl*(1.0 - aa) + aa);
  let viewer = nl*sqrt(nv*nv*(1.0 - aa) + aa);
  return min(17.0, ggx*0.5*nl/max(0.0003, light + viewer));
}

fn enamelGlint(
  n: vec3f, eye: vec3f, tint: vec3f, q: vec2f, seam: f32, sheen: f32, visibility: f32, skyAmount: f32,
) -> vec3f {
  if (scene.weatherMode < 0.5 || scene.nightLevel > 0.968) { return vec3f(0); }
  let nv = max(0.016, dot(eye, n));
  let nl = max(0.0, dot(n, scene.sunVector));
  let h = normalize(eye + scene.sunVector + vec3f(0.00001));
  let nh = max(0.0, dot(n, h));
  let hv = max(0.0, dot(eye, h));
  let bright = dot(tint, roofWeights);
  let lightMetal = smoothstep(0.052, 0.47, bright);
  let age = sheetNoise(q*vec2f(0.093, 0.171) + vec2f(bright*24.1));
  let wet = clamp(scene.wetness, 0.0, 1.0);
  let iron = sheen*(0.639 + 0.37*lightMetal);
  let edge = min(0.931, seam*(1.183 + 0.77*age));
  let slope = (mix(0.371, 0.174, iron) + 0.092*(age - 0.5))*(1.0 - 0.354*wet);
  let broad = metalLobe(nh, nl, nv, slope);
  let satin = metalLobe(nh, nl, nv, max(0.066, slope*0.359));
  let reflected = 0.06 + 0.049*lightMetal + 0.804*fresnelPower(hv);
  let hot = reflected*mix(broad, satin, 0.181 + edge*0.641);
  var sun = discEnergy()*visibility*hot*mix(2.46, 4.8, scene.twilightResponse);

  // Weld lines and curved crowns of long-run roofing present a range
  // of incident angles to low sun even on a shallow north-facing plane.
  let ray = reflect(-eye, n);
  let nearSun = max(0.0, dot(ray, scene.sunVector));
  let low = scene.twilightResponse*smoothstep(0.234, 0.879, n.y);
  let grazing = fresnelPower(nv);
  let curl = exp2((nearSun - 1.0)*6.3);
  let face = smoothstep(-0.157, 0.097, dot(n, scene.sunVector));
  let fold = (0.137 + edge*0.873 + 0.293*age)*(0.877 + 0.287*lightMetal);
  sun += discEnergy()*visibility*curl*low*fold*(0.557 + 2.19*face + 1.69*grazing);

  // A curved ridge can still see the horizon when the flat panel
  // reflects the ground. Integrate the narrow strip over each pixel.
  let hem = low*clamp(0.447 + 0.81*fold + 0.453*grazing, 0.0, 1.0);
  let coast = smoothstep(-0.214, 0.204, ray.y);
  var source = ray;
  source.y += hem*max(0.0, 0.096 - ray.y);
  var sky = min(vec3f(4.92), exteriorSky(source, mix(3.31, 5.13, slope)));
  var reflection = (0.039 + 0.231*grazing + 0.106*edge)*mix(0.431, 1.0, coast);
  reflection += hem*(0.041 + 0.152*grazing + 0.161*edge + 0.083*lightMetal);
  reflection *= 0.473 + 0.612*age + 0.287*wet;
  sky *= reflection*skyAmount*(0.426 + 0.987*scene.twilightResponse);
  return (sun + sky)*mix(0.241, 1.0, iron);
}
`
