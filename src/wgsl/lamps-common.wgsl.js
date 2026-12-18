// Lamp passes accumulate linear radiance after the scene is graded. They
// use the ungraded colour and depth at the same pixel, before ray haze.
// Vertex and fragment uniforms share a bind group but have distinct buffers.
export function vertexScene(fields, readDepth = false) {
  return /* wgsl */ `
struct Scene {
  projectionMatrix: mat4x4f,
  viewMatrix: mat4x4f,
  cameraPosition: vec3f,
  ${fields.trim()}
}
@group(0) @binding(0) var<uniform> u: Scene;
${readDepth ? depthBuffer(0) : ''}
${viewRotation}

// The shared matrices project into the GL clip volume. Texture coordinates
// remain in the survey renderer's convention, including for the mirror.
fn clipPosition(p: vec4f) -> vec4f {
  return vec4f(p.x, -p.y, 0.5 * (p.z + p.w), p.w);
}

const outside = vec4f(2, -2, 1.5, 1);
`
}

export const fixtureInputs = /* wgsl */ `
struct Fixture {
  @location(0) position: vec3f,
  @location(3) fixture: vec4f,
  @location(4) direction: vec4f,
}
`

const viewRotation = /* wgsl */ `
fn worldToView() -> mat3x3f {
  return mat3x3f(u.viewMatrix[0].xyz, u.viewMatrix[1].xyz, u.viewMatrix[2].xyz);
}
`

export function depthBuffer(binding) {
  return /* wgsl */ `
@group(1) @binding(${binding}) var aku_lampDepth_tex: texture_depth_2d;
@group(1) @binding(${binding + 1}) var aku_lampDepth_smp: sampler;

fn lampZ(uv: vec2f) -> f32 {
  let d = textureSampleLevel(aku_lampDepth_tex, aku_lampDepth_smp, saturate(uv), 0i);
  let clip = u.lampClip;
  return clip.x*clip.y / (clip.y*(1.0 - d) + clip.x*d);
}
`
}

export function colourBuffer(binding) {
  return /* wgsl */ `
@group(1) @binding(${binding}) var aku_lampScene_tex: texture_2d<f32>;
@group(1) @binding(${binding + 1}) var aku_lampScene_smp: sampler;

fn scenePixel(uv: vec2f) -> vec4f {
  return textureSampleLevel(aku_lampScene_tex, aku_lampScene_smp, uv, 0.0);
}
`
}

export function fragmentScene(fields = '', readColour = true) {
  return /* wgsl */ `
struct Scene {
  viewMatrix: mat4x4f,
  cameraPosition: vec3f,
  lampClip: vec2f,
  lampLens: vec4f,
  lampSize: vec2f,
  ${fields.trim()}
}
@group(0) @binding(1) var<uniform> u: Scene;
${viewRotation}
${depthBuffer(32)}
${readColour ? colourBuffer(34) : ''}
fn lampRay(uv: vec2f) -> vec3f {
  return vec3f((uv*2.0 - vec2f(1) + u.lampLens.zw) * u.lampLens.xy, -1);
}
`
}

export const projectPoint = /* wgsl */ `
fn projectEye(p: vec3f) -> vec2f {
  return vec2f(0.5) + 0.5 * (p.xy / (-p.z * u.lampLens.xy) - u.lampLens.zw);
}
`

export const surfaceNormal = /* wgsl */ `
// Directly in front of a lamp, a leaf can make the vectors cancel.
// The resulting specular contribution should vanish.
fn lampHalfVector(light: vec3f, view: vec3f) -> vec3f {
  let h = light + view;
  return h * inverseSqrt(max(1e-10, dot(h, h)));
}

fn litNormal(uv: vec2f, ray: vec3f, z: f32) -> vec3f {
  let du = vec2f(1.0 / u.lampSize.x, 0);
  let dv = vec2f(0, 1.0 / u.lampSize.y);
  let l = lampZ(uv - du) - z;
  let r = lampZ(uv + du) - z;
  let b = lampZ(uv - dv) - z;
  let t = lampZ(uv + dv) - z;
  // At silhouettes use the closer depth derivative. Factor out the
  // distance before differencing so shallow kerbs keep their gradients.
  let dx = vec3f(2.0*u.lampLens.x/u.lampSize.x*z, 0, 0) + ray*select(r, -l, abs(l)<abs(r));
  let dy = vec3f(0, 2.0*u.lampLens.y/u.lampSize.y*z, 0) + ray*select(t, -b, abs(b)<abs(t));
  let normal = transpose(worldToView()) * cross(dx, dy);
  return normal * inverseSqrt(max(1e-14, dot(normal, normal)));
}
`

// The pavement and its filtered image at the horizon see the same lamp
// temperature and gradual switch-on. Keep salt quantisation in sync with
// the 24-bit survey record in distantStreets.
export const streetSpectrum = /* wgsl */ `
fn roadColour(kind: f32, salt: f32) -> vec3f {
  var white = mix(vec3f(1, 0.733, 0.492), vec3f(0.947, 0.927, 0.867), salt);
  if kind == 0.0 {
    white = mix(vec3f(1, 0.659, 0.368), vec3f(1, 0.869, 0.676), smoothstep(0.16, 0.95, salt));
  }
  if kind == 3.0 || kind == 5.0 { white = vec3f(0.992, 0.943, 0.857); }
  if kind == 1.0 { white = mix(white, vec3f(1, 0.814, 0.602), 0.32); }
  if kind == 2.0 || kind == 7.0 {
    white = mix(vec3f(1, 0.481, 0.204), vec3f(1, 0.73, 0.452), salt);
  }
  return white;
}

fn nightDimmer(kind: f32, salt: f32, site: vec2f) -> f32 {
  // Quiet roads are dimmed further overnight than arterial routes.
  let quiet = (1.0 - smoothstep(4.11, 5.59, u.localHours)) * smoothstep(0.03, 0.663, u.localHours);
  var dim = 0.0;
  if kind == 0.0 { dim = 0.316; }
  if kind == 1.0 { dim = 0.164; }
  if kind == 2.0 { dim = 0.216; }
  var strength = (0.867 + 0.221*salt) * (1.0 - dim*quiet);
  if u.streetDusk.y > 0.0 && (kind <= 3.0 || kind == 5.0) {
    let block = floor(site * vec2f(0.0061, 0.0057));
    let offset = fract(dot(block, vec2f(0.618034, 0.317838)) + 0.293);
    let sensor = 0.838*offset + 0.162*floor(63.0*salt + 0.5)/63.0;
    var delay = 0.012;
    if kind == 0.0 { delay = 0.198*sensor; }
    if kind == 1.0 { delay = 0.087*sensor; }
    if kind == 2.0 { delay = 0.128*sensor; }
    let phase = smoothstep(0.296 + delay, 0.608 + delay, u.streetDusk.x);
    strength *= phase * u.streetDusk.y;
  }
  return strength;
}
`
