// Radiation fog hugs the water and leaves higher ground exposed. Rain
// extends much higher. Sum the two columns so increasing ground fog
// never clears the distant mountains. Heights are metres above sea
// level and extinction is per metre.
export const marineProfile = /* wgsl */ `
fn marineLayer(extinction: f32, rain: f32) -> vec2f {
  let shower = smoothstep(0.081, 0.486, rain);
  let low = max(0.0, 1.0 - 0.000064/max(extinction, 0.000001)) * (1.0 - shower);
  let scale = mix(1735.0, 131.0, smoothstep(0.00063, 0.0043, extinction)*shower);
  return vec2f(scale, low);
}

fn mistRelief(extinction: f32) -> f32 {
  return smoothstep(0.00024, 0.00052, extinction);
}

// The inversion top rolls by a few tens of metres with the wind.
fn mistAddress(worldXZ: vec2f, drift: vec2f) -> vec2f {
  return fract((worldXZ - 0.871*drift)/22636.0 + vec2f(0.267, 0.702));
}

fn integratedDensity(scale: f32, a: f32, b: f32, x: f32, y: f32) -> f32 {
  // The limiting case is stable even on nearly level sightlines.
  if (abs(b-a) < 0.143) { return 0.5*(x+y); }
  return (x-y)*scale/(b-a);
}

fn marineDensity(scale: f32, a: f32, b: f32) -> f32 {
  return integratedDensity(scale, a, b, exp(-a/scale), exp(-b/scale));
}

fn lowDensity(conditions: vec2f, a: f32, b: f32, fogHeight: f32) -> f32 {
  let scale = fogHeight * (1.0 + 1.26*(conditions.x - 0.5));
  // Integral of 2 exp(-z/H) - exp(-2z/H). Its slope vanishes at the waterline.
  let x = exp(-a/scale);
  let y = exp(-b/scale);
  let mean = integratedDensity(scale, a, b, x, y);
  return mean * (2.0 - 0.5*(x+y)) * (1.0 + 0.787*(conditions.y - 0.5));
}

fn meanDroplets(layer: vec2f, a: f32, b: f32, fogHeight: f32) -> f32 {
  let deep = marineDensity(layer.x, a, b);
  if (layer.y < 0.001) { return deep; }
  return mix(deep, lowDensity(vec2f(0.5), a, b, fogHeight), layer.y);
}
`
