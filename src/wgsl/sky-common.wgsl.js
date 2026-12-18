// All sky stages use the same group layout. Texture and sampler occupy
// adjacent bindings, with 0–31 reserved for the vertex stage.
export function sampled(name, binding, dimension = '2d') {
  return `@group(1) @binding(${binding}) var ${name}: texture_${dimension}<f32>;
@group(1) @binding(${binding + 1}) var ${name}Sampler: sampler;`
}

// Preserve the orientation of render targets sampled by the rest of the
// renderer. The input projection still uses a depth range of [-w, w].
export const clip = /* wgsl */ `
fn clipPosition(p: vec4f) -> vec4f {
  return vec4f(p.x, -p.y, 0.5 * (p.z + p.w), p.w);
}
`

export const quad = /* wgsl */ `
${clip}
struct SkyVertex {
  @builtin(position) position: vec4f,
  @location(0) coord: vec2f,
}

@vertex
fn main(@location(0) position: vec3f, @location(2) uv: vec2f) -> SkyVertex {
  return SkyVertex(clipPosition(vec4f(position.xy, 0.0, 1.0)), uv);
}
`

// Spherical atmosphere in kilometres. Extinction coefficients are RGB
// samples for molecules, aerosols and ozone. Two small weather-independent
// tables hold irradiance and the nearly isotropic multiple-scatter term.
export const air = /* wgsl */ `
const earth = 6371.0;
const topAir = 100.0;
const airRows = 176.0;
const pi = 3.14159265359;
const solar = vec3f(10.8, 11.9, 12.8);

fn sq(a: f32) -> f32 { return a * a; }
fn sat(a: f32) -> f32 { return clamp(a, 0.0, 1.0); }

fn hg(g: f32, mu: f32) -> f32 {
  let k = 1.0 + g * g - 2.0 * g * mu;
  return 0.07957747 * (1.0 - g * g) / (k * sqrt(k));
}

// Distance to the far intersection with a sphere at height h.
fn shell(alt: f32, mu: f32, h: f32) -> f32 {
  let c = (alt + earth) * mu;
  return sqrt(max(0.0, c*c + (h-alt) * (2.0*earth + h + alt))) - c;
}

fn altitude(alt: f32, mu: f32, d: f32) -> f32 {
  // Subtracting the Earth radius directly loses the lowest metre.
  let r2 = (d + 2.0 * (earth + alt) * mu) * d + alt * (2.0*earth + alt);
  return max(0.0, r2 / (sqrt(max(0.0, earth*earth + r2)) + earth));
}

fn skyUV(h: f32, y: f32) -> vec2f {
  return vec2f(0.5 + 0.5*sign(y)*sqrt(abs(y)), sqrt(max(0.0, h) / topAir));
}

fn skyInputs(uv: vec2f) -> vec2f {
  let q = uv.x * 2.0 - 1.0;
  return vec2f(sq(uv.y) * topAir, q * abs(q));
}

struct Optical {
  molecular: vec3f,
  spray: f32,
  extinction: vec3f,
}

fn optical(h: f32) -> Optical {
  // The shallow marine aerosol layer gives blue skies depth while
  // leaving the white clouds above it much less blue.
  let gas = vec3f(0.005802, 0.013558, 0.0331);
  let ozone = vec3f(0.00065, 0.001881, 0.000085);
  let molecular = gas * exp(-0.125 * h);
  let spray = 0.00364 * exp(-h / 1.21);
  let extinction = molecular + vec3f(spray * 1.104) +
    ozone * max(0.0, 1.0 - abs(h - 25.0) / 15.0);
  return Optical(molecular, spray, extinction);
}
`

export const beams = /* wgsl */ `
fn beam(h: f32, y: f32) -> vec3f {
  return textureSampleLevel(pathLight, pathLightSampler, skyUV(h, y), 0.0).rgb;
}

fn cosineAt(h: f32, mu: f32, along: f32, distanceKm: f32, heightKm: f32) -> f32 {
  return ((earth + h)*mu + distanceKm*along) / (earth + heightKm);
}

fn beer(extinction: vec3f, through: vec3f) -> vec3f {
  return (vec3f(1.0) - through) / max(extinction, vec3f(1e-8));
}
`

export const clearSky = /* wgsl */ `
${air}
${beams}
fn diffuseLight(h: f32, mu: f32) -> vec3f {
  return textureSampleLevel(skyMultiple, skyMultipleSampler, skyUV(h, mu), 0.0).rgb;
}

fn incidentSun() -> vec3f {
  return solar * sq(scene.solarScale);
}

fn airMap(v: vec3f) -> vec2f {
  // Square-root elevation spends samples near the horizon. Map the
  // pole to a texel centre so every azimuth agrees at the zenith.
  let height = asin(clamp(v.y, -1.0, 1.0)) * 0.636619772;
  let azimuth = 0.5 + atan2(v.z, v.x) * 0.159154943;
  let elevation = 0.5 + 0.5 * ((airRows - 1.0) / airRows) * sign(height) * sqrt(abs(height));
  return vec2f(azimuth, elevation);
}
`

// The emission grid has 1 km texels. Larger mip levels approximate the
// wider footprint of the upward hemisphere as the scatterer climbs.
export const uplight = /* wgsl */ `
fn localLight(xz: vec2f, footprint: f32) -> f32 {
  let uv = vec2f(0.5) + xz * (1.0 / 256.0);
  let level = log2(max(1.0, footprint));
  return textureSampleLevel(urbanLight, urbanLightSampler, uv, level).r;
}
`
