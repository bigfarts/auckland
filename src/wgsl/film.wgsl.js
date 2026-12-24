// Screen-space conventions shared by the meter, film and temporal passes.
// The scene uses upward-positive clip Y and depth in [-w,w]. WebGPU takes
// downward-positive target coordinates and depth in [0,w]. Full-screen
// geometry arrives at z=0, w=1, so its converted depth is exactly 0.5.
export const screenVertex=/* wgsl */`
struct ScreenVertex {
  @builtin(position) clip: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn main(@location(0) position: vec3f, @location(2) uv: vec2f) -> ScreenVertex {
  return ScreenVertex(vec4f(position.x, -position.y, 0.5, 1.0), uv);
}
`

export function screenPass(fragment){
  return {vertex:screenVertex,fragment}
}

// Handle an exceptional sample before it reaches generated mips, temporal
// history or a neighbouring pixel. An all-ones exponent is non-finite.
export const finiteColour=/* wgsl */`
fn invalidColour(rgb: vec3f) -> bool {
  let exponent = vec3u(0x7f800000u);
  return any((bitcast<vec3u>(rgb) & exponent) == exponent);
}
`

export const viewDepth=/* wgsl */`
// Keep cleared depth distinct from the furthest terrain. Reassociating
// the denominator can otherwise cost ~72 m at the 19.7 km far plane.
fn viewDistanceAt(depth: f32, planes: vec2f) -> f32 {
  if (depth >= 1.0) { return planes.y; }
  return planes.y / (1.0 + (1.0 - depth) * ((planes.y - planes.x) / planes.x));
}
`

// Four axial taps. Sign and order matter when adding half-float samples.
export const neighbourTaps=/* wgsl */`
fn cardinalOffset(i: i32) -> vec2f {
  let side = select(-1.0, 1.0, i % 2 == 0);
  return select(vec2f(0.0, side), vec2f(side, 0.0), i < 2);
}
`

export const filmGrain=/* wgsl */`
fn grainAt(pixel: vec2f) -> f32 {
  return fract(52.982 * fract(dot(pixel, vec2f(0.06711, 0.005837))));
}
`

// Encode gains up to two stops on both byte and half-float targets.
export const exposureScale=/* wgsl */`
const exposureRange = 4.0;
`

export const lensResponse=/* wgsl */`
${exposureScale}
fn lensGain(uv: vec2f, exposure: f32) -> vec3f {
  let corner = uv - vec2f(0.5);
  let meter = textureSample(exposureValue, exposureSampler, vec2f(0.5)).r;
  let falloff = 1.0 - 0.215 * dot(corner, corner);
  return (exposure * meter * exposureRange * falloff) * vec3f(1.036, 0.995, 0.991);
}
`

export const lensSpill=/* wgsl */`
fn lightSpill(uv: vec2f, scale1080p: f32) -> vec3f {
  let lod = clamp(log2(scale1080p), -0.5, 2.0);
  return 0.51 * textureSampleLevel(highlights, highlightsSampler, uv, 1.1 + lod).rgb
       + 0.31 * textureSampleLevel(highlights, highlightsSampler, uv, 2.8 + lod).rgb
       + 0.18 * textureSampleLevel(highlights, highlightsSampler, uv, 4.9 + lod).rgb;
}
`

export const filmCurve=/* wgsl */`
// Low-angle forward scatter can cover several stops. Drive the adjustment
// from luminance to keep hue stable across deep shade and middle tones.
fn developLight(light: vec3f) -> vec3f {
  if (u.twilightResponse <= 0.0) { return light; }
  let luminance = dot(light, vec3f(0.213, 0.715, 0.072));
  let middle = smoothstep(0.024, 0.149, luminance);
  let weight = 1.0 - smoothstep(0.52, 1.78, luminance);
  let lift = mix(0.812, 1.374, middle) * weight + 1.049 * (1.0 - weight);
  return light * mix(vec3f(1.0), lift * vec3f(0.986, 1.073, 1.058), u.twilightResponse);
}

// Keep the shoulder monotone through white. The old curve crossed 1.0
// at about four times diffuse white and lost the remaining cloud layers.
// Share the linear result with both display paths and the JPEG gain map.
fn printLight(light: vec3f, extended: bool) -> vec3f {
  let linear = max(developLight(light), vec3f(0.0));
  let y = dot(linear, vec3f(0.2126, 0.7152, 0.0722));
  // Allow a little spectral overlap before the nonlinear response.
  // Proportional overlap in deep shade preserves colour in dark greens.
  let x = mix(linear, vec3f(y), 0.058);
  let base = x * (2.245 * x + vec3f(0.142)) / (x * (2.245 * x + vec3f(0.761)) + vec3f(0.241));
  if (!extended) { return base; }
  // Reserve the two stops above paper white for specular reflections
  // and the sky. At low luminance both displays get the same signal.
  let h = max(x - vec3f(0.42), vec3f(0.0));
  return base + 2.93 * (h / (h + vec3f(6.73))) * (h / (h + vec3f(1.342)));
}

fn encodeDisplay(linear: vec3f) -> vec3f {
  let toe = 12.92 * linear;
  let high = 1.055 * pow(linear, vec3f(1.0 / 2.4)) - vec3f(0.055);
  return select(high, toe, linear <= vec3f(0.0031308));
}

fn display(light: vec3f, extended: bool) -> vec3f {
  return encodeDisplay(printLight(light, extended));
}
`

// Use the same reconstruction optics on saved photos and settled views.
// Raise small texture contrasts without outlining dark twigs against
// bright sky. One limiter for RGB keeps the hue at a coloured edge.
export const lensDetail=/* wgsl */`
fn resolveDetail(colour: vec3f, surround: vec3f, amount: f32) -> vec3f {
  let diff = colour - surround;
  let magnitude = abs(diff);
  let peak = max(max(magnitude.x, magnitude.y), magnitude.z);
  let response = amount / (1.0 + peak * (3.1 + 102.0 * peak));
  return max(vec3f(0.0), colour + diff * response);
}
`
