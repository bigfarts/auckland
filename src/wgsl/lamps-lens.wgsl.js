import {vertexScene, fragmentScene} from './lamps-common.wgsl.js'
import {lampKinds, sources} from './lamps-source.wgsl.js'
import {marineProfile} from './sky-fog.wgsl.js'

const apertures = sources() + marineProfile + /* wgsl */ `
fn lensDensity(a: f32, b: f32) -> f32 {
  let layer = marineLayer(u.mistDensity, u.rainLevel);
  return meanDroplets(layer, max(-2.0, a + 55.54), max(-2.0, b + 55.54), u.fogHeight);
}

fn lampLimit(kind: f32) -> f32 {
  if kind == REFLECTED_STRIP { return 0.0; }
  if kind == SPORT_LENS { return 254.0; }
  if kind == AVIATION { return 14600.0; }
  if kind == LINEAR { return 814.0; }
  if kind == FLOOD || (kind >= CRANE && kind <= SHIP) { return max(u.lampRange.y, PORT_REACH); }
  return u.lampRange.y;
}

fn lensRadius(in: Fixture) -> f32 {
  let kind = in.direction.z;
  if kind == BRIDGE { return 0.167; }
  if kind == LANTERN { return 0.195; }
  if kind == FLOOD { return 0.343; }
  if kind == SPORT_LENS { return 0.321; }
  if kind == LINEAR { return 0.16; }
  if kind == CRANE { return 0.248; }
  if kind == SERVICE { return 0.144; }
  if kind == STRIP { return in.direction.w * 0.167; }
  if kind >= PORT_SIDE && kind <= STERN { return select(0.063, 0.081, kind == MASTHEAD); }
  if kind == WHITE_EDGE || kind == BLUE_EDGE { return 0.067; }
  if kind == APRON { return select(0.223, 0.396, in.fixture.w > 14.0); }
  if kind >= CRANE { return 0.097; }
  return select(0.124, 0.118, kind >= AVIATION);
}

fn luminousIntensity(direction: vec4f, fromCamera: vec3f, distanceM: f32) -> f32 {
  let below = fromCamera.y;
  let kind = direction.z;
  let face = -dot(fromCamera.xz, direction.xy);
  if kind == SPORT_LENS {
    let aperture = smoothstep(0.021, 0.414, below*0.934 + face*0.357);
    return aperture*(0.247 + 0.559*smoothstep(-0.386, 0.643, face));
  }
  // Nearby beacon meshes resolve the actual fittings. Transition only
  // their subpixel images into a soft optical spot.
  if kind == WHITE_EDGE || kind == BLUE_EDGE {
    return smoothstep(31.0, 113.0, distanceM)*select(0.318, 0.426, kind == WHITE_EDGE);
  }
  if kind == APRON {
    let side = smoothstep(-0.381, 0.574, face);
    return smoothstep(71.0, 246.0, distanceM)*(0.083 + 0.286*side)*(0.617 + 0.383*smoothstep(-0.36, 0.273, below));
  }
  if kind >= PORT_SIDE && kind <= STERN {
    // Split a white 225 degree masthead sector into red and green
    // sidelights. Soften each boundary by a degree for smooth motion.
    let ray = -fromCamera.xz/max(0.00001, length(fromCamera.xz));
    let forward = dot(ray, direction.xy);
    let starboard = dot(ray, vec2f(-direction.y, direction.x));
    let ahead = smoothstep(-0.399, -0.366, forward);
    let side = select(-starboard, starboard, kind == STARBOARD);
    var arc = ahead*smoothstep(-0.028, -0.007, side);
    if kind == MASTHEAD { arc = ahead; }
    if kind == STERN { arc = 1.0 - ahead; }
    let vertical = 1.0 - 0.972*smoothstep(0.131, 0.674, abs(below));
    return arc*vertical*select(0.811, 1.0, kind == MASTHEAD);
  }

  let scatter = 0.043 + 0.32*smoothstep(-0.068, 0.031, below);
  let direct = smoothstep(-0.019, 0.29, below);
  var energy = scatter + direct*0.983;
  // Cowls aim down at the wharf. Only a narrow spill is visible across
  // the harbour at very low angles.
  if kind == FLOOD {
    energy = smoothstep(0.037, 0.753, face)*(0.274 + 0.726*smoothstep(-0.018, 0.236, below));
  } else if kind == CRANE || kind == SERVICE {
    let side = smoothstep(-0.206, 0.549, face);
    energy = (0.317 + 0.683*side)*(0.383 + 0.617*smoothstep(-0.019, 0.286, below));
  } else if kind == WARNING {
    energy = 0.842;
  } else if kind == SHIP {
    energy = 0.347 + 0.26*smoothstep(0.03, 0.34, below);
  } else if kind == STRIP {
    energy *= 0.467;
  } else if kind >= LANTERN && kind < LINEAR {
    energy = select(1.0, 0.731, kind == LANTERN);
  } else if kind == LINEAR {
    energy *= 0.662;
  }
  if kind < TUNNEL || kind == BRIDGE {
    // Distant pavement and the air immediately below the cowl merge
    // with the aperture. Favour the open side facing the street.
    let lowAngle = 1.0 - smoothstep(0.127, 0.732, abs(below));
    let openSide = smoothstep(-0.42, 0.65, face);
    var spill = 0.256;
    if kind == LOCAL { spill = 0.123; }
    if kind == ARTERIAL { spill = 0.201; }
    if kind == PATH { spill = 0.076; }
    if kind == BRIDGE { spill = 0.199; }
    let outputScale = (0.651 + 0.463*openSide)*(0.729 + 0.527*direction.w);
    energy += lowAngle*spill*outputScale*smoothstep(117.0, 634.0, distanceM);
  }
  return energy;
}
`

const brightness = /* wgsl */ `
fn lensGain(kind: f32, radiusPx: f32) -> f32 {
  var strength = min(1.0, pow(max(0.001, radiusPx*1.87), 1.22));
  if kind >= AVIATION && kind <= FLOOD { strength = max(strength, 0.075); }
  if kind == FLOOD { strength *= 0.57; }
  if kind == CRANE { strength *= 0.862; }
  if kind == SERVICE { strength *= 0.539; }
  if kind == WARNING { strength = max(strength, 0.034); }
  if kind >= PORT_SIDE && kind <= STERN {
    strength = max(strength, select(0.048, 0.071, kind == MASTHEAD));
  }
  if kind == WHITE_EDGE || kind == BLUE_EDGE { strength = max(strength, 0.021); }
  return strength;
}
`

const reflected = /* wgsl */ `
struct Reflection {
  @builtin(position) position: vec4f,
  @location(0) @interpolate(flat) radiance: vec3f,
  @location(1) dist: vec2f,
}
`

// The reflected eye uses the same intensity profile on its own pixel
// grid. Water applies wave slopes, roughness and Fresnel after resolving.
export function lampReflection(defines = {}) {
  const vertex = vertexScene(`
  lampRange: vec2f,
  localHours: f32,
  streetDusk: vec2f,
  fogHeight: f32,
  reflectionSize: vec2f,
  lampPower: f32,
  sceneGrade: vec3f,
  mistDensity: f32,
  rainLevel: f32,
  reflectionPlane: f32,`) + apertures + brightness + reflected + /* wgsl */ `
@vertex
fn main(in: Fixture) -> Reflection {
  var out: Reflection;
  out.position = outside;
  let kind = in.direction.z;
  if kind == TUNNEL || kind == MAST || kind == RIBBON || kind == BOARDING || kind == SALOON { return out; }
  let p = in.fixture.xyz - vec3f(0, 0.036, 0);
  let clip = u.projectionMatrix * (u.viewMatrix * vec4f(p, 1));
  if clip.w <= 0.13 || any(abs(clip.xy) > vec2f(1.1*clip.w)) { return out; }
  let radius = lampLimit(kind);
  let d = distance(u.cameraPosition, p);
  if d >= radius { return out; }
  let px = 0.5*u.reflectionSize.y*u.projectionMatrix[1].y*lensRadius(in)/clip.w;
  let sigma = sqrt(0.398 + 0.207*px*px);
  var power = lensGain(kind, px)*luminousIntensity(in.direction, (p - u.cameraPosition)/d, d);
  // Extinction only on the lens-to-water leg. The scene atmosphere
  // integrates the return leg from the water to the observer.
  let leg = d*saturate((p.y - u.reflectionPlane)/max(0.001, p.y - u.cameraPosition.y));
  let fog = lensDensity(p.y, u.reflectionPlane);
  power *= u.lampPower*(1.0 - smoothstep(0.707*radius, radius, d))*exp(-u.mistDensity*leg*fog);
  if power < 0.0005 { return out; }
  out.radiance = lampColour(in)*(power*10.78)/max(u.sceneGrade, vec3f(0.009));
  out.dist = in.position.xy*6.0;
  let xy = clip.xy + out.dist*sigma*2.0*clip.w/u.reflectionSize;
  out.position = clipPosition(vec4f(xy, clip.zw));
  return out;
}
`

  const fragment = reflected + /* wgsl */ `
@fragment
fn main(in: Reflection) -> @location(0) vec4f {
  let r = dot(in.dist, in.dist);
  if r > 8.19 { discard; }
  return vec4f(in.radiance*exp(-0.5*r), 0);
}
`
  return {vertex, fragment}
}

const glare = /* wgsl */ `
struct Glare {
  @builtin(position) position: vec4f,
  @location(0) @interpolate(flat) centre: vec4f,
  @location(1) @interpolate(flat) colour: vec3f,
  @location(2) @interpolate(flat) lens: vec4f,
  @location(3) @interpolate(flat) image: vec4f,
  @location(4) delta: vec2f,
}
`

export function lampBulb(defines = {}) {
  const vertex = vertexScene(`
  lampClip: vec2f,
  lampLens: vec4f,
  lampSize: vec2f,
  rainLevel: f32,
  mistDensity: f32,
  lampRange: vec2f,
  localHours: f32,
  streetDusk: vec2f,
  fogHeight: f32,`, true) + apertures + glare + /* wgsl */ `
fn visibleSpot(spot: vec2f, z: f32, tolerance: f32) -> f32 {
  return smoothstep(-tolerance*1.73, -tolerance*0.54, lampZ(spot) - z);
}

@vertex
fn main(in: Fixture) -> Glare {
  var out: Glare;
  out.position = outside;
  let kind = in.direction.z;
  let pos = u.viewMatrix*vec4f(in.fixture.xyz, 1);
  let z = -pos.z;
  let d = length(pos.xyz);
  let radius = lampLimit(kind);
  let clip = u.projectionMatrix*pos;
  out.lens = vec4f(in.direction.xy, kind, z);
  if kind == RIBBON {
    let reach = min(717.0, 0.265*u.lampRange.x);
    if d >= reach { return out; }
    // The actual inclined Lightpath panel, including its diffuser.
    out.delta = vec2f(in.position.x*0.562, in.position.y*2.634 - 1.0875);
    let shift = vec2f(in.direction.y, -in.direction.x)*out.delta.x - in.direction.xy*0.021*out.delta.y;
    let p = in.fixture.xyz + vec3f(shift.x, out.delta.y, shift.y);
    out.position = clipPosition(u.projectionMatrix * u.viewMatrix * vec4f(p, 1));
    out.colour = pathLED(in)*(1.0 - smoothstep(reach*0.734, reach, d))*exp(-u.mistDensity*d*0.41);
    return out;
  }
  if z <= u.lampClip.x || d >= radius || kind == MAST || kind == TUNNEL || kind == BOARDING || kind == SALOON {
    return out;
  }

  // Include the finite luminous aperture in the point-spread function.
  // The minimum width is measured in final image pixels.
  let uv = vec2f(0.5) + 0.5*clip.xy/clip.w;
  let focus = 0.5*u.lampSize.y/u.lampLens.y;
  let radiusPx = (focus/z)*lensRadius(in);
  let spot = clamp(radiusPx*0.82, 0.694, 2.5);
  let halo = focus*mix(0.0061, 0.023, 1.0 - smoothstep(7.0, 165.0, d));
  let extent = 5.66*spot + max(3.86*radiusPx, halo);
  if any(abs(uv - vec2f(0.5)) > vec2f(0.5) + vec2f(extent)/u.lampSize) { return out; }
  let pixelZ = z*z*0.0000000874/u.lampClip.x;
  var bias = select(0.079, 0.309, kind == LANTERN || kind == FLOOD) + pixelZ;
  if kind == CRANE || kind == SERVICE { bias += 0.174; }
  if kind == WHITE_EDGE || kind == BLUE_EDGE { bias += 0.193; }
  if kind == APRON { bias += 0.398; }
  let stepPx = min(vec2f(0.008), vec2f(max(0.46, radiusPx*0.486))/u.lampSize);
  let a = vec2f(stepPx.x, 0);
  let b = vec2f(0, stepPx.y);
  let visibility = 0.39*visibleSpot(uv, z, bias) + 0.1525*(
      visibleSpot(uv + a, z, bias) + visibleSpot(uv - a, z, bias)
    + visibleSpot(uv + b, z, bias) + visibleSpot(uv - b, z, bias));
  if visibility < 0.003 { return out; }

  let fromCamera = normalize(in.fixture.xyz - u.cameraPosition);
  let energy = luminousIntensity(in.direction, fromCamera, d);
  let optical = exp(-u.mistDensity*d*0.87*lensDensity(u.cameraPosition.y, in.fixture.y));
  let fade = 1.0 - smoothstep(0.707*radius, radius, d);
  out.colour = lampColour(in)*(visibility*energy*optical*fade);
  out.centre = in.fixture;
  if kind == STRIP { out.centre.w = in.direction.w; }
  out.image = vec4f(spot, radiusPx, bias, extent);
  out.delta = in.position.xy*2.0*extent;
  out.position = clipPosition(vec4f(clip.xy + out.delta*2.0*clip.w/u.lampSize, clip.zw));
  return out;
}
`

  const fragment = fragmentScene('rainLevel: f32,', false) + lampKinds + brightness + glare + /* wgsl */ `
fn panel(in: Glare, uv: vec2f, width: vec2f) -> vec4f {
  let at = 1.0/in.position.w;
  let penumbra = 0.019 + at*at*0.000000081/u.lampClip.x;
  let visible = smoothstep(-1.7*penumbra, -0.09*penumbra, lampZ(uv) - at);
  let q = in.delta + vec2f(0, 1.0875);
  let size = vec2f(0.051, 1.0875);
  let cover = max(vec2f(0), min(size, q + width) - max(-size, q - width))/(2.0*width);
  let dist = length(max(vec2f(0), abs(q) - size));
  let blur = (1.0 - smoothstep(0.0, 0.227, dist))*0.039;
  return vec4f(in.colour*visible*(4.167*cover.x*cover.y + blur), 1);
}

// Resolve the lens itself where it spans several pixels. For a downward
// facing cowl intersect the world ray with the plane of the diffuser.
fn resolvedLens(in: Glare, uv: vec2f, stop: f32, dd: f32) -> f32 {
  let kind = in.lens.z;
  if kind == SPORT_LENS {
    // The tilted diffuser lies on a real face, not a camera-facing
    // circle. Resolve it in the bank frame where it spans pixels.
    let ray = transpose(worldToView()) * lampRay(uv);
    let q = in.centre.xyz - u.cameraPosition;
    let n = vec3f(-in.lens.x*0.357, 0.934, -in.lens.y*0.357);
    let t = dot(q,n)/max(0.00002, dot(ray,n));
    let v = ray*t-q;
    let p = vec2f(dot(v.xz, vec2f(in.lens.y, -in.lens.x)), dot(v.xz, in.lens.xy)/0.934);
    let edge = 0.32 - max(abs(p.x), abs(p.y));
    let soft = max(0.001, in.lens.w*(1.5*u.lampLens.y/u.lampSize.y));
    return 9.87*smoothstep(-soft, soft, edge)*smoothstep(-0.107, -0.001, stop-t);
  }
  if kind < LANTERN || (kind >= LINEAR && kind < PORT_SIDE && kind != WARNING) {
    let ray = transpose(worldToView()) * lampRay(uv);
    let q = in.centre.xyz - u.cameraPosition;
    let t = q.y/max(ray.y, 0.00002);
    let v = ray.xz*t - q.xz;
    let pos = vec2f(dot(v, vec2f(in.lens.y, -in.lens.x)), dot(v, in.lens.xy));
    var halfSize = select(vec2f(0.105, 0.164), vec2f(0.136, 0.21), in.centre.w > 9.0);
    if kind == BRIDGE { halfSize = vec2f(0.138, 0.368); }
    if kind == LINEAR { halfSize = vec2f(0.54, 0.052); }
    if kind == CRANE { halfSize = vec2f(0.254, 0.19); }
    if kind == SERVICE { halfSize = vec2f(0.193, 0.098); }
    if kind == STRIP { halfSize = vec2f(in.centre.w*0.5, 0.069); }
    let a = halfSize - abs(pos);
    let edge = select(min(a.x, a.y), 0.101 - length(pos), kind == TWIN);
    let pixel = max(0.001, in.lens.w*(2.0*u.lampLens.y/u.lampSize.y));
    let soft = pixel*(0.65 + 0.146/max(0.06, normalize(ray).y));
    return 15.2*smoothstep(-soft, soft, edge)*smoothstep(0.0, 0.04, q.y)
         * smoothstep(-0.11, -0.006, stop - t);
  }
  let bound = dd/(in.image.y*in.image.y);
  return 8.2*(1.0 - smoothstep(0.51, 1.16, bound));
}

@fragment
fn main(in: Glare) -> @location(0) vec4f {
  let uv = in.position.xy/u.lampSize;
  let z = in.lens.w;
  let kind = in.lens.z;
  // Keep the derivative outside varying flow control.
  let width = max(vec2f(0.0001), 0.515*fwidth(in.delta));
  if kind == RIBBON { return panel(in, uv, width); }

  let spot = in.image.x;
  let radiusPx = in.image.y;
  let dd = dot(in.delta, in.delta);
  let blurred = 1.0 - smoothstep(0.63, 2.01, radiusPx);
  let size = mix(spot, 0.715, blurred);
  let core = exp(-0.712*dd/(size*size));
  let strength = lensGain(kind, radiusPx);
  var ink = 11.5*strength*core;
  let stop = lampZ(uv);
  let visible = smoothstep(-in.image.z*1.18, -in.image.z*0.7, stop - z);
  if blurred < 0.999 { ink = mix(resolvedLens(in, uv, stop, dd), ink, blurred); }
  let r = dd/(2.62 + 0.223*radiusPx*radiusPx);
  let spill = 0.588/(1.0 + r*1.146) + 0.047/(1.0 + r*0.067);
  let rough = 0.354 + 0.791*smoothstep(0.04, 1.54, radiusPx) + 0.573*u.rainLevel;

  // The sensor streak broadens continuously as the lens approaches.
  let q = abs(in.delta)/max(spot, 0.693);
  let streak = 0.036*exp(-0.31*q.x - 0.711*q.y*q.y);
  var halo = (spill + streak)*rough*max(0.031, strength);
  if kind < TUNNEL || kind == BRIDGE { halo *= 1.0 + 1.09*smoothstep(231.0, 1011.0, z); }
  if kind == STRIP { halo *= 0.167; }
  let taper = 1.0 - smoothstep(0.022, 0.991, dd/(in.image.w*in.image.w));
  return vec4f(in.colour*(ink*visible + halo*taper), 1);
}
`
  return {vertex, fragment}
}
