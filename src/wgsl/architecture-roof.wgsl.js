// Both roof meshes already carry a photographed or selected base hue.
// Compare chromaticities in linear light. An aerial pixel the same hue
// as that paint should not tint it a second time. The scalar relief
// pass handles luminance and retains the original sheet and tile wear.
export const roofPigment=`
fn roofPigment(paint: vec3f, value: vec3f, luma: f32, point: f32, clear: f32) -> vec4f {
  // Limit chroma changes where the image is dominated by glare, or
  // where a light area falls on a much darker neighbouring surface.
  let exposed = (point + 0.02) / (luma*1.21 + 0.04);
  let support = clear*(1.0 - smoothstep(1.76, 3.42, exposed))*(1.0 - smoothstep(0.84, 0.99, point));
  let ratio = (value + vec3f(0.03))*(luma + 0.03) / ((paint + vec3f(0.03))*(point + 0.03));
  let residual = clamp(ratio - vec3f(1.0), vec3f(-0.36), vec3f(0.40));
  return vec4f(vec3f(1.0) + residual*(0.62*support), support);
}
`

// The street mesh and skyline share renderer-space positions after
// modelMatrix. The 1.2 km colour survey uses the local NZTM grid.
export function roofFilm(binding) {
  return `
@group(1) @binding(${binding}) var roofSurvey: texture_2d<f32>;
@group(1) @binding(${binding+1}) var roofSurveySampler: sampler;

// Measured repeats in cycles per metre. Precompute as f32 so that
// material sampling and the glint pass remain aligned across a full tile.
const sheetFrequency = vec2f(1.0/0.762f, 1.0/7.196f);
const seamFrequency = 1.0/4.572f;
const screwFrequency = vec2f(1.0/0.2286f, 1.0/1.171f);
const roofWeights = vec3f(0.225, 0.68, 0.095);

fn roofPosition(p: vec2f) -> vec2f {
  let c = 0.9240773738091304;
  let s = 0.3822054515754854;
  return mat2x2f(c, -s, s, c)*p + vec2f(-199.74371, -67.51509);
}

fn sheetKey(q: vec2f) -> f32 {
  var h = fract(q.xyx*vec3f(0.10729, 0.10961, 0.12113));
  h += vec3f(dot(h, h.zxy + vec3f(33.33)));
  return fract((h.x + h.y)*h.z);
}

fn sheetNoise(q: vec2f) -> f32 {
  let a = floor(q);
  let d = fract(q);
  let weight = d*d*(vec2f(3.0) - 2.0*d);
  let low = mix(sheetKey(a), sheetKey(a + vec2f(1, 0)), weight.x);
  let high = mix(sheetKey(a + vec2f(0, 1)), sheetKey(a + vec2f(1)), weight.x);
  return mix(low, high, weight.y);
}

// Coverage of a narrow fold integrated over one pixel in the pitch plane.
fn sheetJoin(at: f32, size: f32, pixel: f32) -> f32 {
  let e = vec2f(at) + 0.5*vec2f(-pixel, pixel);
  let m = floor(e)*size + min(fract(e), vec2f(size));
  return clamp((m.y - m.x)/pixel, 0.0, 1.0);
}

// A roof can be displaced relative to the ground in an aerial image.
// Use the shift measured within each cluster of co-registered vents.
// Match both swatch and plan location to reject neighbouring buildings.
fn photoOffset(p: vec2f, paint: vec3f, base: u32) -> vec2f {
  let origin = scene.roofVents[base];
  let extent = scene.roofVents[base + 1u];
  let tint = scene.roofVents[base + 2u];
  let delta = paint - tint.rgb;
  if (dot(delta, delta) > 0.000096) { return vec2f(0); }
  let d = p - origin.xy;
  let q = abs(vec2f(dot(extent.xy, d), dot(vec2f(-extent.y, extent.x), d))) - extent.zw;
  return origin.zw * (1.0 - smoothstep(3.8, 12.8, max(q.x, q.y)));
}

fn roofOffset(p: vec2f, paint: vec3f) -> vec2f {
  var shift = photoOffset(p, paint, 0u);
  if (scene.roofClusters > 1) { shift += photoOffset(p, paint, 3u); }
  if (scene.roofClusters > 2) { shift += photoOffset(p, paint, 6u); }
  if (scene.roofClusters > 3) { shift += photoOffset(p, paint, 9u); }
  return shift;
}

${roofPigment}
fn aerialRoof(p: vec2f, paint: vec3f, distanceM: f32) -> vec4f {
  // A pixel can cover metres along the pitch and only a fraction of
  // a sheet across it. Carry that anisotropy into the aerial lookup.
  let luma = dot(paint, roofWeights);
  let dx = dpdx(p);
  let dy = dpdy(p);
  let stepM = scene.roofPage.z*(1.0/1200.0);
  var adjusted = p;
  if (scene.roofClusters > 0 && distanceM < 1120.0) {
    let offset = roofOffset(p - scene.roofPage.xy, paint);
    adjusted -= offset*(1.0 - smoothstep(746.0, 1120.0, distanceM));
  }
  let local = (adjusted - scene.roofPage.xy)*(1.0/1200.0);
  let border = min(local, vec2f(1.0) - local);
  var visible = smoothstep(-0.0001, 0.005, min(border.x, border.y));
  let low = min(length(dx), length(dy));
  let high = max(length(dx), length(dy));
  visible *= 1.0 - smoothstep(2.1, 6.8, max(low, high*0.263));
  if (scene.roofPage.z <= 0.0 || visible <= 0.0) { return vec4f(1, 1, 1, 0); }

  let uv = (local - vec2f(0.5))*scene.roofPage.z + vec2f(0.5);
  let texels = f32(textureDimensions(roofSurvey, 0).x)*stepM;
  let value = textureSampleGrad(roofSurvey, roofSurveySampler, uv, dx*stepM, dy*stepM).rgb;
  let veil = textureSampleLevel(roofSurvey, roofSurveySampler, uv, log2(5.7*texels)).rgb;
  let blur = textureSampleLevel(roofSurvey, roofSurveySampler, uv, log2(1.64*texels)).rgb;
  let point = dot(roofWeights, value);
  let mean = dot(roofWeights, veil);
  let localMean = dot(roofWeights, blur);

  // Avoid imprinting nearby trees, their shadows or reflected blue sky
  // as part of the roof paint.
  let leaf = ((value.g - value.r)*0.71 + (value.g - value.b)*0.63)/(point + 0.049);
  let clear = (1.0 - smoothstep(0.057, 0.196, leaf))*smoothstep(0.023, 0.103, point);
  let sunlit = smoothstep(0.127, 0.562, (point + 0.009)/(luma*1.29 + 0.061));
  let backing = clamp((mean + 0.062)/(luma*1.27 + 0.087), 0.711, 1.219);
  let relief = clamp((point + 0.033)/(localMean + 0.033) - 1.0, -0.479, 0.428);
  let swatch = clamp((localMean + 0.043)/(mean + 0.043) - 1.0, -0.475, 0.483);
  let detail = 1.0 - smoothstep(0.72, 2.51, max(low, 0.327*high));

  // Close up, prefer the actual vent or flashing to its blurred footprint.
  let influence = 0.423 + 0.577*smoothstep(37.0, 141.0, distanceM);
  var ratio = 1.0 + detail*influence*(relief*1.461 + swatch*0.648);
  ratio = mix(0.937, clamp(ratio, 0.396, 1.537), clear*sunlit);
  let tint = roofPigment(paint, value, luma, point, clear*sunlit);
  let gain = ratio*(0.727 + 0.273*backing);
  return vec4f(mix(vec3f(1.0), tint.rgb*gain, visible), tint.a*visible);
}

fn roofFinish(colour: vec3f, place: vec2f, q: vec2f, tiles: bool) -> vec3f {
  var base = colour;
  let p = roofPosition(place);
  let px = clamp(fwidth(q), vec2f(0.0003), vec2f(16.0));
  let distanceM = length(scene.cameraPosition.xz - place);
  let luma = dot(base, roofWeights);
  let useJoint = 1.0 - smoothstep(0.29, 1.55, px.x);
  let closeUp = 1.0 - smoothstep(0.038, 0.167, max(px.x, px.y));
  let key = sheetKey(floor(base.xy*277.0 + vec2f(base.z*482.0)));
  let worn = sheetNoise(p*0.0826 + vec2f(key*41.345));
  let section = sheetNoise(q*vec2f(0.417, 0.16) + vec2f(key*73.74));
  let pitch = sheetNoise(vec2f(floor(q.x*sheetFrequency.x), q.y*0.16));
  var age = 0.897 + 0.282*(worn - 0.5) + 0.188*(section - 0.5);
  if (tiles) {
    age += 0.076*useJoint*(pitch - 0.5);
  } else {
    let panel = sheetJoin(q.x*sheetFrequency.x, 0.046, px.x*sheetFrequency.x);
    let lap = sheetJoin(q.y*sheetFrequency.y, 0.022, px.y*sheetFrequency.y);
    let hem = sheetJoin(q.y*sheetFrequency.y + 0.022, 0.01, px.y*sheetFrequency.y);
    let seam = sheetJoin(q.x*seamFrequency, 0.013, px.x*seamFrequency);
    let sheet = sheetKey(vec2f(floor(q.x*sheetFrequency.x), key*9.0));
    age += useJoint*(0.217*(sheet - 0.5) + 0.129*(pitch - 0.5) - (0.441 - 0.198*closeUp)*panel);
    age += (1.0 - 0.28*closeUp)*(0.155*hem - 0.292*lap - 0.209*seam);
    if (closeUp > 0.0) {
      let run = sheetNoise(q*vec2f(16.17, 0.475));
      let oxidized = sheetNoise(q*vec2f(75.14, 3.259));
      let screw = sheetJoin(q.x*screwFrequency.x, 0.082, px.x*screwFrequency.x)*sheetJoin(q.y*screwFrequency.y, 0.016, px.y*screwFrequency.y);
      age += closeUp*(0.162*(run - 0.5) + 0.104*(oxidized - 0.5) - 0.363*screw);
      let rust = closeUp*0.28*smoothstep(1.21, 1.54, run + 0.614*oxidized + 0.447*(worn - 0.5));
      base = mix(base, vec3f(0.203, 0.085, 0.036)*(0.471 + luma), rust);
    }
  }
  // Remove whitening from the original sky before relighting. A
  // monotonic shoulder keeps bare zinc distinct from a light painted
  // sheet even in a strongly sunlit view.
  let reflectance = 0.552/(1.0 + 2.07*luma);
  let variation = mix(vec3f(1.039, 0.991, 0.953), vec3f(0.93, 0.986, 1.053), key);
  let film = aerialRoof(p, base, distanceM);
  let variationWeight = 1.0 - 0.8*film.a;
  base = max(vec3f(0.009), mix(vec3f(luma), base, 1.149 - 0.149*film.a));
  return base * reflectance * age * mix(vec3f(1), variation, variationWeight) * film.rgb;
}
`
}
