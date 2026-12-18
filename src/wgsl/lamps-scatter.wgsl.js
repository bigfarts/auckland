import {vertexScene, fragmentScene} from './lamps-common.wgsl.js'
import {sources} from './lamps-source.wgsl.js'
import {shadowFields, contactVertex, contactFragment} from './lamps-shadow.wgsl.js'

// Finite scattering volume in local luminaire coordinates. Clip to the
// nearest visible surface before integrating along the camera ray.
export function lampScatter({LAMP_SHADOWS = 0} = {}) {
  const count = Number(LAMP_SHADOWS)
  const volume = /* wgsl */ `
struct Volume {
  @builtin(position) position: vec4f,
  @location(0) @interpolate(flat) emitter: vec4f,
  @location(1) @interpolate(flat) aim: vec4f,
  @location(2) @interpolate(flat) spectrum: vec3f,
  @location(3) @interpolate(flat) radius: vec3f,
  @location(4) @interpolate(flat) offset: f32,
  ${count ? '@location(5) @interpolate(flat) projector: vec3f,' : ''}
}
`
  const vertex = vertexScene(`
  rainLevel: f32,
  mistDensity: f32,
  localHours: f32,
  streetDusk: vec2f,
  ${shadowFields(count)}`) + volume + sources() + contactVertex(count) + /* wgsl */ `
@vertex
fn main(in: Fixture) -> Volume {
  var out: Volume;
  out.position = outside;
  let fixture = in.fixture;
  let direction = in.direction;
  let d = length(fixture.xyz - u.cameraPosition);
  if d > 191.0 { return out; }
  ${count ? 'out.projector = contactLens(fixture.xyz, d);' : ''}
  let kind = direction.z;
  let compact = kind == PATH || kind == STATION;
  out.radius = vec3f(0.873, 0.697, 1.123);
  if compact { out.radius *= vec3f(0.79, 1, 0.79); }
  if kind == MAST { out.radius = vec3f(1.046, 0.697, 1.046); }
  out.offset = select(0.151, 0.0, kind == MAST);

  let pos = in.position;
  let y = fixture.w * ((pos.y*2.0 + 1.0)*out.radius.y - 0.704);
  let tangent = vec2f(-direction.y, direction.x);
  let xz = fixture.w * (direction.xy*(out.offset + 1.088*pos.x*out.radius.x)
                      + tangent*1.088*pos.z*out.radius.z);
  let p = fixture.xyz + vec3f(xz.x, y, xz.y);
  out.position = clipPosition(u.projectionMatrix * u.viewMatrix * vec4f(p, 1));

  var flood = 1.0;
  if kind == MAST { flood = 0.599; }
  if compact { flood = 0.587; }
  if kind == BRIDGE { flood = 0.731; }
  let density = max(0.0, u.mistDensity - 0.000127) + 0.000376*u.rainLevel;
  let scatter = min(0.137, density*fixture.w)*0.116;
  let fade = (1.0 - smoothstep(104.0, 191.0, d))*exp(-u.mistDensity*d*0.796);
  out.spectrum = lampColour(in)*fade*flood*scatter;
  out.emitter = fixture;
  out.aim = direction;
  return out;
}
`

  const fragment = fragmentScene('rainLevel: f32,', false) + volume + contactFragment(count) + /* wgsl */ `
@fragment
fn main(in: Volume) -> @location(0) vec4f {
  let uv = in.position.xy/u.lampSize;
  let ray = lampRay(uv);
  let h = in.emitter.w;
  let axis = vec3f(in.aim.x, 0, in.aim.y);
  let width = vec3f(-in.aim.y, 0, in.aim.x);
  let optic = mat3x3f(axis, vec3f(0, 1, 0), width);
  let origin = transpose(optic)*(u.cameraPosition - in.emitter.xyz)/h;
  let lengthRay = length(ray);
  let view = transpose(optic)*transpose(worldToView())*ray/lengthRay;

  // Place parameter zero at the closest point on the ray. Its squared
  // distance from the lamp has no linear term even at grazing incidence.
  let zero = -dot(origin, view);
  let q = origin + zero*view;
  let a = view/in.radius;
  let b = (q - vec3f(in.offset, -0.704, 0))/in.radius;
  let A = dot(a, a);
  let B = dot(a, b);
  let C = dot(b, b);
  let discriminant = B*B + A*(1.0 - C);
  if discriminant <= 0.0 { discard; }
  let root = sqrt(discriminant);
  let lo = max(-zero, (-B - root)/A);
  let hi = min(lampZ(uv)*lengthRay/h - zero, (-B + root)/A);
  if hi <= lo { discard; }

  // Integral of (1 - A t² - 2 B t - C)/(t² + r²). A finite aperture
  // keeps the integral well behaved when the eye approaches the lamp.
  let r2 = dot(q, q) + 0.0054;
  let r = sqrt(r2);
  let kernel = (atan(hi/r) - atan(lo/r))/r;
  let total = (1.0 - C + A*r2)*kernel - B*log((r2 + hi*hi)/(r2 + lo*lo)) - A*(hi - lo);
  let mid = 0.51*clamp(0.0, lo, hi) + 0.245*(lo + hi);
  let mu = -mid*inverseSqrt(r2 + mid*mid);
  let g = 0.39 + 0.151*u.rainLevel;
  let phase = (1.0 - g*g)*pow(1.0 + g*g - 2.0*g*mu, -1.5);
  // A representative depth test stops the glow beneath a canopy.
  let weight = ${count ? 'contactOcclusion(in.projector, optic*(q + view*mid)*h, vec3f(0), 1.0, h, in.aim.xy, 1.0)' : '1.0'};
  return vec4f(in.spectrum*weight*phase*clamp(total, 0.0, 12.0), 0);
}
`
  return {vertex, fragment}
}
