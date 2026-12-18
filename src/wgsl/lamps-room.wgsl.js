import {vertexScene, fragmentScene, fixtureInputs, surfaceNormal} from './lamps-common.wgsl.js'
import {tenancy} from './lamps-tenancy.wgsl.js'

const aperture = /* wgsl */ `
struct Room {
  @builtin(position) position: vec4f,
  @location(0) @interpolate(flat) centre: vec3f,
  @location(1) @interpolate(flat) radiance: vec3f,
  @location(2) @interpolate(flat) opening: vec4f,
  @location(3) @interpolate(flat) roomReach: f32,
}
`

export function lampRoom({ROOM_DISTANCE = 49} = {}) {
  const vertex = vertexScene(`
  sceneGrade: vec3f,
  nightLevel: f32,
  localHours: f32,`) + fixtureInputs + aperture + tenancy + /* wgsl */ `
const roomDistance: f32 = ${Number(ROOM_DISTANCE).toFixed(1)};

@vertex
fn main(in: Fixture) -> Room {
  var out: Room;
  out.position = outside;
  let fixture = in.fixture;
  let direction = in.direction;
  let distanceM = length(u.cameraPosition - fixture.xyz);
  if distanceM >= roomDistance { return out; }

  // A negative code packs the tenant key, pane number and pane count
  // of a glazed entrance. Non-negative codes identify domestic apertures.
  let entrance = fixture.w < 0.0;
  var key = fixture.w;
  var bay = vec2f(0);
  var span = 1.0;
  if entrance {
    let part = -1.0 - fixture.w;
    key = part % 64.0;
    let k = floor(part/64.0) % 4.0;
    let width = 2.0 + floor(5.0 * tenantRandom(vec2f(12.73, key + 0.22)));
    let offset = floor(width * tenantRandom(vec2f(0, key + 16.27)));
    let covered = (k + offset) % width;
    // Collapse the panes of one tenant to a single luminous rectangle.
    if k > 0.0 && covered > 0.5 { return out; }
    span = min(1.0 + floor(part/256.0) - k, width - covered);
    bay = vec2f(k + 0.5, 0.5);
  }
  let emission = tenancy(select(11.0, 0.0, entrance), key, bay, 0.0, u.localHours);
  let grade = max(u.sceneGrade, vec3f(0.009));
  let glazing = emission * smoothstep(0.052, 0.836, u.nightLevel) / grade;
  let source = glazing * grade;
  if source.r < 0.0001 { return out; }
  out.radiance = source * (1.0 - smoothstep(0.613*roomDistance, roomDistance, distanceM));

  let right = vec2f(direction.y, -direction.x);
  let shift = right * (span - 1.0) * direction.z / 0.974;
  out.centre = fixture.xyz + vec3f(shift.x, 0, shift.y);
  out.opening = vec4f(direction.xy, direction.z * span, direction.w);
  let reach = select(1.0, 1.04 + 0.498*smoothstep(0.48, 1.34, direction.w), entrance);
  out.roomReach = reach;
  let radius = vec2f(2.23, 2.86) * mix(vec2f(1), vec2f(1.12, 1.69), reach - 1.0);
  let face = in.position.xy * 2.0 * (out.opening.zw + radius);
  let offset = right*face.x + direction.xy * (2.043 + 4.41*in.position.z)*reach;
  let p = out.centre + vec3f(offset.x, face.y, offset.y);
  out.position = clipPosition(u.projectionMatrix * u.viewMatrix * vec4f(p, 1));
  return out;
}
`

  const fragment = fragmentScene() + aperture + surfaceNormal + /* wgsl */ `
// Integrate the four oriented edges of the opening on the unit sphere.
// At the sill the window approaches a hemisphere instead of diverging.
fn solidAngle(p: vec3f, halfSize: vec2f) -> vec3f {
  let lo = -halfSize - p.xy;
  let hi = halfSize - p.xy;
  let edge = vec4f(lo, hi);
  let r2 = edge*edge + vec4f(p.z*p.z);
  let r = sqrt(r2);
  let angle = atan((r2 + (lo*hi).yxyx)/(2.0*halfSize.yxyx*r));
  let theta = (vec4f(1.570796327) - angle)/r;
  let side = p.z * vec2f(theta.x - theta.z, theta.y - theta.w);
  let normal = dot(edge*theta, vec4f(1, 1, -1, -1));
  return vec3f(side, normal)*0.159154943;
}

@fragment
fn main(in: Room) -> @location(0) vec4f {
  let uv = in.position.xy/u.lampSize;
  let d = lampZ(uv);
  let ray = lampRay(uv);
  let offset = u.cameraPosition - in.centre + transpose(worldToView())*ray*d;
  let opening = in.opening;
  let right = vec2f(opening.y, -opening.x);
  let p = vec3f(dot(offset.xz, right), offset.y, dot(offset.xz, opening.xy));
  let reach = in.roomReach;
  let delta = max(abs(p.xy) - opening.zw, vec2f(0)) / mix(vec2f(1), vec2f(1.12, 1.69), reach - 1.0);
  let spread = dot(delta*delta, vec2f(0.211, 0.129)) + 0.054*p.z*p.z/(reach*reach);
  if p.z <= 0.008 || spread >= 1.0 { discard; }

  let film = scenePixel(uv);
  if abs(film.a - 0.775) < 0.027 || abs(film.a - 0.625) < 0.012 { discard; }
  // A bright room on another wall is itself a light source.
  let reflectance = 1.0 - smoothstep(0.861, 1.612, max(film.r, max(film.g, film.b)));
  if reflectance < 0.001 { discard; }
  let normal = litNormal(uv, ray, d);
  let n = vec3f(dot(normal.xz, right), normal.y, dot(normal.xz, opening.xy));
  let cone = solidAngle(p, opening.zw);
  let incoming = max(0.0, dot(n, cone));
  let jamb = smoothstep(0.008, 0.042, p.z) * (1.0 - smoothstep(0.34, 1.0, spread)) * reflectance;
  let frame = exp(-6.2*length(delta) - 3.3*p.z) * (0.068 + 0.111*abs(n.z));
  let surface = clamp(film.rgb, vec3f(0.006), vec3f(0.573));
  let grey = dot(surface, vec3f(0.213, 0.715, 0.072));
  var albedo = surface*(0.754 + 0.168/(0.113 + grey));
  var light = 0.681*incoming + frame;
  if reach > 1.0 {
    // Recover white concrete in the deep reveal and warm return light
    // from the landing on the backs of frames and descending treads.
    let dim = 1.0 - smoothstep(0.022, 0.126, grey);
    albedo = mix(albedo, surface*0.789 + 0.547*sqrt(surface) + vec3f(0.124), dim);
    light += 0.622 * length(cone) * smoothstep(0.083, 0.516, p.z);
    light *= 1.73;
  }
  return vec4f(albedo*in.radiance*light*jamb, 1);
}
`
  return {vertex, fragment}
}
