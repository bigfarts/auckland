import {vertexScene, fragmentScene, colourBuffer, surfaceNormal, projectPoint} from './lamps-common.wgsl.js'
import {lampKinds, sources} from './lamps-source.wgsl.js'
import {contactVertex, contactFragment, shadowFields} from './lamps-shadow.wgsl.js'
import {entryLights, entryDispatch} from './lamps-entry.wgsl.js'
import {wetGeometry} from './lamps-wet.wgsl.js'
import {paving} from './lamps-paving.wgsl.js'

const profiles = /* wgsl */ `
fn overhead(kind: f32) -> bool {
  return kind == LINEAR || kind == CANOPY || kind == BOARDING || kind >= STRIP;
}

fn roadLED(kind: f32) -> bool {
  return kind == LOCAL || kind == ARTERIAL || kind == MOTORWAY;
}

// Offset and semi-axes of the footprint, in mounting heights. The
// geometry and the angular attenuation must share the same profile.
fn sportPool(kind: f32) -> bool {
  return entryPass && (kind == SPORT || kind == PAIRED_SPORT);
}

// The paired grass-field banks throw across a longer diagonal. Low
// poles need a wider beam to cover the same 55 m synthetic field.
fn wideBeam(kind: f32, h: f32) -> f32 {
  if kind == PAIRED_SPORT { return 1.0; }
  return smoothstep(12.5, 14.0, h)*(1.0 - smoothstep(15.0, 17.2, h));
}

fn footprint(kind: f32, h: f32) -> vec3f {
  if roadLED(kind) { return vec3f(0.391, 1.576, 3.071); }
  if kind == BRIDGE { return vec3f(0.743, 1.76, 2.453); }
  if kind == TUNNEL { return vec3f(0, 1.361, 0.874); }
  if kind == MAST { return vec3f(0, 2.19, 2.453); }
  if sportPool(kind) {
    // Sports luminaires aim well forward of the support. Narrow
    // the broadcast tiers so the lobe ends within the far sideline.
    let normal = vec3f(1.19, 1.31, 1.797)*clamp(18.0/h, 0.781, 1.211);
    let width = select(vec3f(1.34, 1.46, 1.87), vec3f(1.69, 1.946, 2.55), kind == PAIRED_SPORT);
    return mix(normal, width*clamp(18.0/h, 0.78, 1.29), wideBeam(kind, h));
  }
  if kind == LINEAR { return vec3f(0, 1.547, 2.197); }
  if kind == REFLECTED_STRIP { return vec3f(0, 1.65, 1.834); }
  if kind == CANOPY { return vec3f(0, 1.039, 1.46); }
  if kind == PORCH { return vec3f(0, 3.84/h, 2.565/h); }
  if kind == SCONCE { return vec3f(0, 1.341/h, 1.341/h); }
  if kind == BOARDING { return vec3f(0.462, 1.15, 0.961); }
  if kind == CRANE { return select(vec3f(0.144, 1.144, 1.637), vec3f(0.144, 0.797, 1.043), h > 24.0); }
  if kind == SHIP { return vec3f(0.369, 1.086, 1.539); }
  if kind == STRIP { return vec3f(0, select(1.393, 1.963, h < 4.0), 1.397); }
  if kind == SALOON { return vec3f(0, 2.183, 1.412); }
  if kind == COVERED { return vec3f(0, 2.313, 1.567); }
  if kind == LOW_RAIL { return vec3f(0, 2.068, 3.178); }
  if kind == SHELTER { return vec3f(0.163, 1.036, 1.264); }
  if kind == APRON { return select(vec3f(0.181, 1.343, 1.877), vec3f(0.747, 1.792, 2.693), h > 14.0); }
  if kind == BRONZE { return vec3f(0.723, 1.039, 1.684); }
  if kind == OPAL { return vec3f(0, 1.954, 1.954); }
  if kind == RISER { return vec3f(0.978, 1.248, 1.284); }
  if kind == REFLECTOR { return vec3f(0.352, 1.268, 2.346); }
  return vec3f(0.369, 1.381, 2.453);
}
`

function poolVertex(volume, count, entry) {
  return vertexScene(`
  lampRange: vec2f,
  localHours: f32,
  streetDusk: vec2f,
  ${shadowFields(count)}`) + sources(entry) + volume + profiles + contactVertex(count) + /* wgsl */ `
@vertex
fn main(in: Fixture) -> Pool {
  var out: Pool;
  out.position = outside;
  let fixture = in.fixture;
  let direction = in.direction;
  let pos = in.position;
  let d = length(fixture.xyz - u.cameraPosition);
  let kind = direction.z;
  let dock = kind == MAST || kind == CRANE || kind == SHIP;
  var reach = select(u.lampRange.x, max(u.lampRange.x, PORT_REACH), dock);
  if sportPool(kind) {
    if u.localHours <= 15.5 || u.localHours >= 22.0 { return out; }
    reach = 241.0;
  }
  if d > reach || (kind == TUNNEL && (u.cameraPosition.y > fixture.y + 1.7 || d > 267.0)) { return out; }
  let h = fixture.w;
  out.emitter = fixture;
  out.aim = direction;
  ${count ? 'out.projector = contactLens(fixture.xyz, d);' : ''}
  let tangent = vec2f(-direction.y, direction.x);
  if entryPass && kind == RAIL_GUIDE {
    // Shear the volume by the signed rise per horizontal metre so even
    // steep handrails cover the flight without lighting the deck below.
    if d > 162.0 { return out; }
    let run = pos.z*(h*0.5 + 2.264)*1.227;
    let xz = direction.xy*(1.277 + pos.x*2.421) + tangent*run;
    let extra = 2.245*abs(direction.w);
    let y = run*direction.w + 0.45 + extra + pos.y*(2.16 + 2.0*extra);
    let p = fixture.xyz + vec3f(xz.x, y, xz.y);
    out.position = clipPosition(u.projectionMatrix * u.viewMatrix * vec4f(p, 1));
    out.spectrum = vec3f(0.963, 0.982, 0.994)*(1.0 - smoothstep(97.0, 162.0, d));
    return out;
  }
  if kind == RIBBON {
    let extent = min(717.0, 0.265*u.lampRange.x);
    if d > extent { return out; }
    // Include the underside of Hopetoun Street and Karangahape Road.
    let ceiling = select(0.0, 5.48, direction.w > 326.0 && direction.w < 498.0);
    let y = pos.y*(h + 0.292 + ceiling) + ceiling;
    let width = select(4.76, 9.69, ceiling > 0.0);
    let xz = direction.xy*(2.99 + pos.x*width) + tangent*pos.z*4.17;
    let p = fixture.xyz + vec3f(xz.x, y, xz.y);
    out.position = clipPosition(u.projectionMatrix * u.viewMatrix * vec4f(p, 1));
    out.spectrum = pathLED(in)*(1.0 - smoothstep(extent*0.734, extent, d));
    return out;
  }

  // Render back faces so the eye can enter a volume. The octagon
  // circumscribes the batwing lobe even on a 25 percent slope.
  var top = select(0.026, 0.164*h, overhead(kind));
  if kind == LINEAR || kind == STATION { top = 0.252*h; }
  if kind == CRANE && h > 24.0 { top = 0.471*h; }
  if roadBounce && (roadLED(kind) || kind == BRIDGE) {
    out.aim.w = 1.0 - smoothstep(39.0, 71.0, d);
    if out.aim.w > 0.0 { top = 0.427*h; }
  }
  var shape = footprint(kind, h);
  if entryPass {
    if kind == PORCH { top = 0.36; }
    if kind == SCONCE { top = 1.543; }
    if kind == BRONZE { top = 2.971; }
    if kind == OPAL { top = 1.186*h; }
    if kind == RISER {
      top = 0.957;
      shape *= vec3f(direction.w, direction.w, sqrt(direction.w));
    }
  }
  let offset = shape.yz*pos.xz*1.248;
  let xz = h*(direction.xy*(shape.x + offset.x) + tangent*offset.y);
  let y = top + pos.y*(1.595*h + top);
  let p = fixture.xyz + vec3f(xz.x, y, xz.y);
  out.position = clipPosition(u.projectionMatrix * u.viewMatrix * vec4f(p, 1));
  out.spectrum = lampColour(in)*(1.0 - smoothstep(reach*0.734, reach, d));
  return out;
}
`
}

const receiver = /* wgsl */ `
struct Receiver {
  v: vec3f,           // From the optical centre to the receiver
  radius: vec2f,      // Horizontal offset in mounting heights
  drop: f32,
  d2: f32,
  z: f32,
  viewP: vec3f,       // Relative to the eye, in camera axes
  viewDelta: vec3f,   // Relative to the eye, in world axes
  normal: vec3f,
  film: vec4f,
}

const lumaWeights = vec3f(0.213, 0.715, 0.072);

fn chroma(c: vec3f) -> f32 {
  return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
}

fn lampVisibility(viewP: vec3f, worldDelta: vec3f, n: vec3f) -> f32 {
  let range = -viewP.z;
  if range > 77.0 { return 1.0; }
  let delta = worldToView()*worldDelta;
  let start = viewP + worldToView()*n*0.063;
  var blocked = 0.0;
  // A distant blocker spans more unresolved depth. Reusing that
  // tolerance nearby would project a thin rail as a broad strip.
  let thickness = mix(0.391, 0.923, smoothstep(5.0, 37.0, range));
  for (var j = 0; j < steps; j++) {
    let t = (f32(j) + 0.63)/f32(steps);
    let q = start + delta*(0.046 + 0.846*t*t);
    if q.z > -0.154 { break; }
    let uv = projectEye(q);
    let rim = max(abs(uv.x - 0.5), abs(uv.y - 0.5));
    if rim > 0.498 { break; }
    let diff = -q.z - lampZ(uv);
    let gap = 0.071 + 0.187*t + 0.00131*range;
    let opacity = smoothstep(gap, 2.08*gap, diff)*(1.0 - smoothstep(0.93*thickness, 1.947*thickness, diff));
    blocked = max(blocked, opacity*(1.0 - smoothstep(0.419, 0.497, rim)));
  }
  return 1.0 - 0.72*blocked*(1.0 - smoothstep(30.0, 77.0, range));
}

// Only curved surfaces encode normal azimuth. Decode the diamond,
// retaining the geometric slope and rejecting inconsistent cutout tags.
fn curvedNormal(n: vec3f, tag: f32, wood: bool) -> vec3f {
  let angle = select((tag - 1712.0)/20.0, (tag - 1808.0)/36.0, wood);
  let side = normalize(vec2f(1.0 - abs(angle - 2.0), abs(abs(angle - 1.0) - 2.0) - 1.0));
  let r = length(n.xz);
  let blend = smoothstep(0.172, 0.721, dot(side, n.xz)/max(0.001, r));
  if blend > 0.0 { return normalize(mix(n, vec3f(side.x*r, n.y, side.y*r), blend)); }
  return n;
}
`

// Less common source shapes share the main receiver reconstruction.
const areaLights = /* wgsl */ `
fn canopyReturn(in: Pool, s: Receiver) -> vec4f {
  let fall = s.drop/in.emitter.w;
  let along = dot(s.radius, vec2f(in.aim.y, -in.aim.x));
  let across = dot(s.radius, in.aim.xy);
  let area = along*along + 0.869*across*across;
  var energy = (1.0 - smoothstep(0.921, 3.087, area))*exp(-1.02*area);
  energy *= smoothstep(-0.156, 0.017, fall)*(1.0 - smoothstep(1.067, 1.308, fall));
  if energy < 0.001 { discard; }
  let light = vec3f(-s.radius.x, max(0.09, fall), -s.radius.y);
  let proj = dot(s.normal, light)*inverseSqrt(dot(light, light) + 0.41);
  let diffuse = 0.315 + 0.739*max(0.0, proj);
  let base = clamp(s.film.rgb, vec3f(0.006), vec3f(0.531));
  let albedo = base*(0.714 + 0.191/(0.143 + dot(base, lumaWeights)));
  let shade = lampVisibility(s.viewP, -s.v, s.normal);
  let mask = 0.651 + 0.349*shade;
  return vec4f(in.spectrum*mask*energy*diffuse*albedo, 1);
}

fn saloonLight(in: Pool, s: Receiver) -> vec4f {
  // Paired luminaires cut off at the hull and deck. No spill on water.
  let h = in.emitter.w;
  let across = dot(s.v.xz, in.aim.xy);
  let along = dot(s.v.xz, vec2f(in.aim.y, -in.aim.x));
  var cover = 1.0 - smoothstep(in.aim.w - 0.514, in.aim.w - 0.072, abs(across));
  cover *= 1.0 - smoothstep(0.946, 2.624, abs(along));
  cover *= smoothstep(-0.249, -0.073, s.drop)*(1.0 - smoothstep(h + 0.043, h + 0.179, s.drop));
  if cover < 0.001 { discard; }
  let off = vec3f(in.aim.x, 0, in.aim.y)*select(0.905, 0.986, in.aim.w > 4.4);
  let a = off - s.v;
  let b = -off - s.v;
  let l = max(0.0, dot(s.normal, normalize(a)));
  let r = max(0.0, dot(s.normal, normalize(b)));
  let direct = (0.176 + l)/(0.947 + dot(a, a)) + (0.176 + r)/(0.947 + dot(b, b));
  let indirect = 0.066 + 0.154*max(0.0, -s.normal.y);
  let lining = clamp(s.film.rgb, vec3f(0.007), vec3f(0.594));
  let upholstery = mix(lining, sqrt(lining), 0.326);
  let transmission = lampVisibility(s.viewP, -s.v, s.normal);
  let glow = upholstery*(indirect + 0.81*direct*transmission);
  return vec4f(in.spectrum*cover*glow, 1);
}

fn craneReturn(in: Pool, s: Receiver) -> vec4f {
  // Bounce from the white cargo equipment up onto the boom and galleries.
  let h = in.emitter.w;
  let dist = dot(s.radius, s.radius) + s.drop*s.drop/(h*h);
  let mask = (1.0 - smoothstep(0.014, 0.211, dist))*(1.0 - smoothstep(0.327, 0.461, -s.drop/h));
  let faced = max(0.0, dot(s.normal, -s.v*inverseSqrt(max(0.0001, s.d2))));
  let steel = clamp(s.film.rgb, vec3f(0.021), vec3f(0.411));
  let bounce = steel*(0.107 + 0.197*faced) + vec3f(0.004);
  return vec4f(bounce*mask*in.spectrum, 1);
}

fn lightpath(in: Pool, s: Receiver) -> vec4f {
  let x = dot(s.v.xz, in.aim.xy);
  let y = dot(s.v.xz, vec2f(in.aim.y, -in.aim.x));
  let wrap = smoothstep(-0.11, 0.173, x)*(1.0 - smoothstep(5.62, 6.022, x));
  let fade = 1.0 - smoothstep(1.06, 2.85, abs(y));
  let span = select(wrap, 1.0 - smoothstep(0.73, 7.13, abs(x - 2.48)), s.drop < 0.0);
  let shade = fade*span*(1.0 - smoothstep(0.03, 0.221, s.drop - in.emitter.w));
  if shade < 0.003 { discard; }
  if s.drop < 0.0 {
    let spill = clamp(s.film.rgb, vec3f(0.038), vec3f(0.17))*vec3f(0.36, 0.206, 0.338);
    let under = max(0.0, 0.013 - 0.987*s.normal.y);
    let weight = shade*under*(1.0 - smoothstep(3.84, 5.47, -s.drop));
    return vec4f(spill*in.spectrum*weight, 1);
  }
  // Integrate both halves of the 2.175 m diffuser. Several neighbours
  // overlap on the far side of the deck.
  let a = normalize(vec3f(-s.v.x, s.drop - 0.588, -s.v.z));
  let b = normalize(vec3f(-s.v.x, s.drop - 1.643, -s.v.z));
  let lambert = 0.5*(max(dot(s.normal, a), 0.0) + max(dot(s.normal, b), 0.0));
  let falloff = 1.0/(1.0 + 0.029*x*x + 0.269*y*y);
  let deck = smoothstep(0.68, 0.953, s.normal.y);
  let albedo = clamp(s.film.rgb, vec3f(0.016), vec3f(0.51));
  let resin = mix(albedo, vec3f(0.339, 0.079, 0.161), 0.872*deck);
  let aggregate = (u.cameraPosition + s.viewDelta).xz;
  let fine = 1.0 - smoothstep(7.0, 34.0, s.z);
  let grain = 1.0 + fine*(0.263*(rainNoise(aggregate*14.37) - 0.5) + 0.118*(rainNoise(aggregate*1.77) - 0.5));
  let glow = (resin*0.984 + vec3f(0.038, 0.014, 0.021))*(0.205 + 0.69*lambert)*falloff;
  return vec4f(glow*in.spectrum*shade*grain*(1.0 - 0.316*u.wetness*deck), 1);
}

// Cosine-weighted return from the platform onto an open shelter.
// Normalising by mounting height spreads the return from taller masts.
fn deckReturn(s: Receiver, drop: f32, mast: bool) -> vec3f {
  var edge = smoothstep(-0.238, -0.095, drop)*(1.0 - smoothstep(1.07, 1.37, drop));
  let radial = dot(s.radius, s.radius);
  edge *= 1.0 - smoothstep(0.381, 0.891, s.normal.y);
  edge *= 1.0 - smoothstep(0.563, select(1.91, 1.14, mast), radial);
  let deck = vec3f(-s.radius.x, -max(0.059, 1.0 - drop), -s.radius.y);
  let width = 1.0/(1.0 + dot(deck, deck));
  let proj = dot(deck, s.normal)*sqrt(width);
  let area = 0.5*(proj + sqrt(proj*proj + 0.448*width));
  let base = clamp(s.film.rgb, vec3f(0.008), vec3f(0.314));
  let tint = base + 0.146*sqrt(base);
  return tint*(edge*width*area*select(0.367, 0.151, mast));
}

fn opticalGain(kind: f32, h: f32) -> f32 {
  if kind == BRIDGE { return 0.727; }
  if kind == MAST { return 0.987; }
  if sportPool(kind) { return 1.07; }
  if kind == TUNNEL { return 0.345; }
  if kind == LANTERN { return 0.438; }
  if kind == PATH { return 0.665; }
  if kind == LINEAR { return 0.673*min(1.0, 3.2/h); }
  if kind == TWIN { return 0.637; }
  if kind == CANOPY { return 0.324; }
  if kind == SODIUM { return 0.568; }
  if kind == BOARDING { return 0.246; }
  if kind == CRANE { return select(0.314, 0.203, h > 24.0); }
  if kind == SHIP { return select(0.208, 0.246, h > 8.0); }
  if kind == STRIP { return 0.765*min(1.0, 4.172/h); }
  if kind == APRON { return select(0.784, 1.483, h > 14.0); }
  if kind == LOCAL { return 0.841; }
  return select(1.0, 0.791, kind >= LINEAR);
}
`

const materials = /* wgsl */ `
// The camera target still contains linear ungraded colour. Normalise its
// broad directional lighting while retaining lane paint and stone texture.
fn surfaceColour(base: vec3f, luma: f32, sealed: f32, normalY: f32, kind: f32, h: f32) -> vec3f {
  var reflectance = base*(0.761 + 0.194/(0.216 + luma));
  if kind == STRIP {
    // Recover neutral concrete under glass without bleaching tactile strips.
    let grey = 1.0 - smoothstep(0.127, 0.433, chroma(base)/(0.021 + luma));
    let floorLight = grey*smoothstep(0.69, 0.977, normalY)*(1.0 - smoothstep(0.137, 0.363, luma));
    reflectance = mix(reflectance, vec3f(0.142, 0.143, 0.145), select(0.397, 0.193, h > 4.0)*floorLight);
  }
  if roadLED(kind) {
    let pavement = sealed*smoothstep(0.59, 0.91, normalY);
    let stone = 1.0 - smoothstep(0.072, 0.181, luma);
    let aggregate = mix(vec3f(0.043, 0.045, 0.048), reflectance, 0.681);
    reflectance = mix(reflectance, aggregate, pavement*stone);
    reflectance *= 1.0 - 0.137*smoothstep(0.126, 0.53, luma)*(1.0 - pavement);
  }
  return reflectance;
}

// A lamp behind a crown still transmits through individual leaves. Use
// the existing depth maps to shadow the layers underneath.
fn leafResponse(s: Receiver, light: vec3f, view: vec3f, nl: f32, reflectance: vec3f) -> vec3f {
  let face = max(nl, 0.0);
  let back = max(-nl, 0.0);
  let through = pow(max(0.0, dot(-light, view)), 3.0);
  let tissue = reflectance*vec3f(0.914, 1.056, 0.487);
  let sheen = lampHalfVector(light, view);
  var glint = pow(max(0.0, dot(s.normal, sheen)), mix(17.0, 41.0, u.wetness));
  glint *= face*(0.042 + 0.096*u.wetness)*(1.0 - smoothstep(14.0, 48.0, s.z));
  let scatter = 0.104 + 0.086*through;
  let lamina = reflectance*(0.893*face + scatter) + tissue*back*(0.262 + 0.428*through);
  return lamina + vec3f(glint) + vec3f(0.003);
}

// Thin colourless coating over the vehicle pigment. Widen the lobe for
// a finite LED head, including a broader base on dry paint.
fn clearCoat(s: Receiver, light: vec3f, view: vec3f, nl: f32, body: f32) -> f32 {
  let halfWay = lampHalfVector(light, view);
  let nv = saturate(dot(s.normal, view));
  let nh = max(dot(s.normal, halfWay), 0.0);
  let vh = saturate(dot(view, halfWay));
  let a = mix(0.198, 0.133, u.wetness);
  let b = 1.0 + nh*nh*(a*a - 1.0);
  let distribution = a*a/max(0.00018, 3.14159*b*b);
  let geometry = 1.0/(4.0*(nv*(1.0 - a) + a));
  let fresnel = 0.039 + 0.961*pow(1.0 - vh, 5.0);
  let gloss = min(0.597, distribution*geometry*fresnel)*smoothstep(0.0, 0.216, nl);
  return gloss*body*(1.0 - smoothstep(37.0, 97.0, s.z));
}
`

function poolFragment(volume, count, entry, steps) {
  const textureBase = count ? 36 : 34
  const scene = fragmentScene(`
  lampRelief: f32,
  wetness: f32,`, false) + colourBuffer(textureBase)
  const common = scene + volume + lampKinds + profiles + projectPoint + surfaceNormal + wetGeometry
  return common + receiver + paving(textureBase + 2) + contactFragment(count)
    + areaLights + materials + (entry ? entryLights : '') + /* wgsl */ `
const steps: i32 = ${steps};

@fragment
fn main(in: Pool) -> @location(0) vec4f {
  let uv = in.position.xy/u.lampSize;
  let z = lampZ(uv);
  let ray = lampRay(uv);
  let viewP = ray*z;
  let viewDelta = transpose(worldToView())*viewP;
  let dx = survey*dpdx(viewDelta.xz);
  let dy = survey*dpdy(viewDelta.xz);
  let v = u.cameraPosition - in.emitter.xyz + viewDelta;
  let h = in.emitter.w;
  let drop = -v.y;
  let d2 = dot(v, v);
  let scale = 1.0/h;
  let radius = v.xz*scale;
  let aim = in.aim;
  let kind = aim.z;
  ${entry ? 'if kind == RAIL_GUIDE { return handrail(in, uv, ray, z, v); }' : ''}
  let roof = overhead(kind);
  let street = roadLED(kind) || kind == BRIDGE;
  let platform = kind == LINEAR || kind == STATION;
  var top = select(0.018, -0.159*h, roof);
  if kind == RIBBON { top = -5.47; }
  if platform { top = -0.242*h; }
  if roadBounce && street && aim.w > 0.0 { top = -0.424*h; }
  if kind == CRANE && h > 24.0 { top = -0.462*h; }
  var limit2 = select(6.52, 13.29, roadLED(kind));
  if sportPool(kind) { limit2 = 16.81; }
  if entryPass {
    if kind == PORCH { top = -0.339; }
    if kind == SCONCE { top = -1.519; }
    if kind == BRONZE { top = -2.934; }
    if kind == OPAL { top = -1.162*h; }
    if kind == RISER {
      top = -0.937;
      limit2 *= aim.w*aim.w;
    }
    if kind == LOW_RAIL { limit2 = 11.184; }
  }
  if drop < top || drop > h*1.55 || (drop > 0.0 && dot(radius, radius) > limit2) { discard; }
  let film = scenePixel(uv);
  if abs(film.a - 0.775) < 0.027 || abs(film.a - 0.625) < 0.012 { discard; }
  // The tunnel lining integrates the complete tray. Only the vehicles
  // need this additional, moving-surface pass.
  if kind == TUNNEL && abs(film.a - 0.125) > 0.018 { discard; }
  var normal = litNormal(uv, ray, z);
  let tag = film.a*2048.0;
  let wood = tag > 1806.0 && tag < 1954.0;
  let column = tag > 1710.0 && tag < 1794.0;
  if wood || column { normal = curvedNormal(normal, tag, wood); }

  let s = Receiver(v, radius, drop, d2, z, viewP, viewDelta, normal, film);
  if kind == REFLECTED_STRIP { return canopyReturn(in, s); }
  if kind == SALOON { return saloonLight(in, s); }
  if kind == CRANE && drop < 0.026 { return craneReturn(in, s); }
  ${entry ? entryDispatch.trim() : ''}
  if kind == RIBBON { return lightpath(in, s); }
  var indirect = vec3f(0);
  if platform && normal.y < 0.891 {
    indirect = deckReturn(s, drop*scale, kind == STATION);
  }
  if roof && drop < 0.026 {
    // Soft spill onto the underside of a canopy. Feather the profile of
    // the arched membrane, keeping the direct lobe off the floor above.
    let r2 = dot(radius, radius);
    var shade = (1.0 - smoothstep(0.022, 0.74, r2))*max(0.0, -normal.y);
    let glow = clamp(film.rgb, vec3f(0.019), vec3f(0.317))*(0.151 + 0.28/(1.0 + 11.0*r2));
    if kind == LINEAR { shade *= smoothstep(-0.239, -0.162, drop*scale); }
    return vec4f(in.spectrum*(glow*shade + indirect), 1);
  }

  let light = -v*inverseSqrt(max(d2, 0.0001));
  let nl = dot(normal, light);
  let leaf = abs(film.a - 0.6875) < 0.011;
  let vehicle = abs(film.a - 0.5625) < 0.011 || abs(film.a - 0.125) < 0.011;
  let cutoff = select(-0.04, -0.42, vehicle);
  let unlit = nl <= cutoff && !leaf && !wood && !column;
  if !roadBounce && !platform && unlit { discard; }

  // The asymmetric optic aims across the kerb, with a long lobe along
  // the road to meet the next pool. End the beam at an elevated deck.
  let view = -normalize(viewDelta);
  let shape = footprint(kind, h);
  let across = dot(radius, aim.xy) - shape.x;
  let along = dot(radius, vec2f(aim.y, -aim.x));
  let axis = vec2f(across, along)/shape.yz;
  let cut = 1.0 - smoothstep(0.42, 1.31, dot(axis, axis));
  var downward = smoothstep(0.255, 0.625, light.y);
  if roadLED(kind) { downward = smoothstep(0.193, 0.474, light.y); }
  if kind == LINEAR { downward = smoothstep(0.079, 0.69, light.y); }
  if kind == STATION { downward = smoothstep(0.206, 0.727, light.y); }
  if sportPool(kind) {
    let forward = smoothstep(-0.113, 0.456, dot(radius, aim.xy));
    let regular = smoothstep(0.239, 0.431, light.y)/(0.27 + 0.73*light.y);
    // Finite asymmetric throw. Counter horizontal foreshortening
    // towards midfield, then roll off before the edge of the volume.
    let c = max(0.26, light.y);
    let wide = smoothstep(0.19, 0.305, light.y)*(1.0 - smoothstep(12.96, 16.81, dot(radius,radius)));
    let profile = 0.708/(c*c*(0.29 + 0.71*c)*(1.0 + 2.28*(1.0 - light.y)));
    downward = forward*mix(regular, wide*profile, wideBeam(kind,h));
  }
  var vertical = 1.0 - smoothstep(1.225, 1.51, drop*scale);
  if kind == BRIDGE { vertical = 1.0 - smoothstep(1.131, 1.207, drop*scale); }
  let beam = cut*downward*vertical;
  if roadBounce && street && aim.w > 0.0 && normal.y < 0.854 && cut > 0.0 {
    indirect = pavingBounce(s, aim.xy, 1.0 - drop*scale, cut*aim.w);
  }
  if unlit || beam < 0.002 {
    if dot(indirect, indirect) < 1e-9 { discard; }
    return vec4f(in.spectrum*indirect, 1);
  }
  let batwing = 1.0 + select(2.28, 3.418, roadLED(kind))*(1.0 - light.y);
  let flux = beam*batwing*opticalGain(kind, h)*min(3.597, h*h/(d2 + 0.137*h*h));
  let base = clamp(film.rgb, vec3f(0.004), vec3f(0.711));
  let luma = dot(base, lumaWeights);
  let road = 1.0 - step(0.014, abs(film.a - 0.3125));
  let slab = 1.0 - step(0.014, abs(film.a - 0.375));
  let sealed = max(road, slab*0.75);
  var reflectance = surfaceColour(base, luma, sealed, normal.y, kind, h);
  if sportPool(kind) && slab > 0.5 {
    // Undo only the moon shadow carried by this synthetic surface.
    // A plain slab retains 0.375 (96/255 in the low-precision pass).
    let loss = clamp((film.a - 96.0/255.0)*68.0, 0.0, 0.78);
    let neutral = base/(1.0-loss);
    reflectance = surfaceColour(neutral, dot(neutral, lumaWeights), sealed, normal.y, kind, h);
  }
  let wet = u.wetness*sealed;
  var shadow = lampVisibility(viewP, -v, normal);
  ${count ? 'shadow = contactOcclusion(in.projector, v, select(normal, -normal, leaf && nl < 0.0), abs(nl), h, aim.xy, shadow);' : ''}

  // Taper the indirect contribution through depth-normal discontinuities
  // on car doors and at the grazing edge of posts and stems.
  var bounce = vec3f(0.014*(1.0 - 0.78*smoothstep(0.0, 0.41, nl)));
  if vehicle { bounce *= smoothstep(cutoff, 0.042, nl)*(vec3f(0.37) + 1.04*sqrt(reflectance)); }
  var direct = (reflectance*(0.958 - 0.437*wet)*max(nl, 0.0) + bounce)*flux;
  if wood || column {
    let face = max(0.0, nl);
    let grain = select(reflectance, 0.638*reflectance + 0.121*sqrt(reflectance), wood);
    let shine = pow(max(0.0, dot(normal, lampHalfVector(light, view))), select(26.0, 16.0, wood));
    let gloss = face*(0.003 + 0.021*u.wetness)*shine*select(1.0, 0.693, wood);
    indirect += flux*grain*(0.022 - 0.009*normal.y);
    direct = flux*(grain*(0.875*face + 0.034) + vec3f(gloss));
  } else if leaf {
    direct = flux*leafResponse(s, light, view, nl, reflectance);
  } else if vehicle {
    let body = select(0.504, 1.0, film.a > 0.3);
    let gloss = clearCoat(s, light, view, nl, body);
    direct = direct*(1.0 - 0.281*body) + vec3f(flux*gloss);
  }
  if kind == CRANE { direct /= vec3f(1) + 0.844*direct; }
  if u.lampRelief > 0.5 && road > 0.5 && normal.y > 0.832 && z < 62.0 && weatheredAsphalt(kind) {
    direct = chipseal(s, light, view, nl, wet, flux, reflectance, luma, dx, dy, direct);
  }
  if wet > 0.007 && normal.y > 0.801 {
    direct += vec3f(wetGloss(s, light, view, wet, flux));
  }
  return vec4f(in.spectrum*(direct*shadow + indirect), 1);
}
`
}

export function lampPool({LAMP_STEPS = 5, LAMP_SHADOWS = 0, ENTRY_LIGHTS = 0} = {}) {
  const entry = Boolean(Number(ENTRY_LIGHTS))
  const count = Number(LAMP_SHADOWS)
  const volume = /* wgsl */ `
const entryPass = ${entry};
const roadBounce = ${LAMP_STEPS > 3 && !entry};
struct Pool {
  @builtin(position) position: vec4f,
  @location(0) @interpolate(flat) emitter: vec4f,
  @location(1) @interpolate(flat) aim: vec4f,
  @location(2) @interpolate(flat) spectrum: vec3f,
  ${count ? '@location(3) @interpolate(flat) projector: vec3f,' : ''}
}
`
  return {
    vertex: poolVertex(volume, count, entry),
    fragment: poolFragment(volume, count, entry, Number(LAMP_STEPS))
  }
}
