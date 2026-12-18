import {clipSpace} from './clip.wgsl.js'
import {rainHash} from './lamps-wet.wgsl.js'
import {rainSites, rainCover} from './rain-common.wgsl.js'

// The three passes use different uniform buffers. Only falling rain
// wraps with the accumulated wind. Crowns have no motion blur at all.
const airborneFields = /* wgsl */ `
  pixel: vec2f,
  windVector: vec2f,
  rainOffset: vec2f,
  eyeSpeed: vec3f,
  rainLevel: f32,
  wetness: f32,`

const satelliteFields = /* wgsl */ `
  pixel: vec2f,
  windVector: vec2f,
  eyeSpeed: vec3f,
  rainLevel: f32,
  wetness: f32,`

const crownFields = /* wgsl */ `
  windVector: vec2f,
  rainLevel: f32,`

function dropScene(fields) {
  return /* wgsl */ `
struct Scene {
  projectionMatrix: mat4x4f,
  viewMatrix: mat4x4f,
  cameraPosition: vec3f,${fields}
  weatherTime: f32,
  rainBox: vec4f,
  rainCars: i32,
  rainCoach: array<vec4f, 6>,
  rainFlank: array<vec4f, 6>,
  rainHulls: i32,
  vesselStern: array<vec4f, 4>,
  vesselBasis: array<vec4f, 4>,
}
@group(0) @binding(0) var<uniform> u: Scene;
@group(1) @binding(0) var rainCapture: texture_2d<f32>;
@group(1) @binding(1) var rainSampler: sampler;
@group(1) @binding(2) var rainFleet: texture_2d<f32>;

struct DropVertex {
  @builtin(position) clip: vec4f,
  @location(0) streak: vec4f,
  @location(1) lens: vec4f,
  @location(2) dropRay: vec3f,
  @location(3) clearance: f32,
}

${clipSpace}
${rainCover}

// All vertices of an inactive drop collapse outside the frustum.
fn inactive() -> DropVertex {
  var vertex: DropVertex;
  vertex.clip = clipSpace(vec4f(2.0, 2.0, 2.0, 1.0));
  return vertex;
}

fn eyeRotation() -> mat3x3f {
  let view = u.viewMatrix;
  return mat3x3f(view[0].xyz, view[1].xyz, view[2].xyz);
}
`
}

// Moving trains and ferries are evaluated in eye-relative metres. Baking
// them into the static overhead survey would leave dry tracks behind.
const vehicles = /* wgsl */ `
fn cabinClearance(relative: vec3f) -> f32 {
  var gap = 100.0;
  for (var i = 0; i < 6 && i < u.rainCars; i++) {
    let mid = u.rainCoach[i];
    let rail = u.rainFlank[i];
    let p = relative - mid.xyz;
    let horizontal = dot(p.xz, vec2f(-rail.y, rail.x));
    let cosine = inverseSqrt(1.0 + rail.z * rail.z);
    let along = (horizontal + p.y * rail.z) * cosine;
    let across = abs(dot(p.xz, rail.xy));
    let edge = max(across - rail.w, abs(along) - mid.w);
    if (edge >= gap) { continue; }

    // Follow the track grade and the curved shoulders of the carriage.
    let s = across / rail.w;
    let shoulder = s * s * (0.204 + 0.427 * s * s);
    let height = (p.y - rail.z * horizontal) * cosine;
    gap = min(gap, max(edge, height + shoulder));
  }
  return gap;
}

// Return XZ displacement during a splash, with roof height in Y. Each
// vessel occupies 400 rows of a 10 cm deck survey, including hatchways.
fn vesselRoof(point: vec2f, age: f32) -> vec3f {
  for (var i = 0; i < 4 && i < u.rainHulls; i++) {
    let stern = u.vesselStern[i];
    let basis = u.vesselBasis[i];
    let forward = basis.yx * vec2f(1.0, -1.0);
    let delta = forward * (age * basis.w);
    let p = point + delta - stern.xz;
    let q = vec2f(dot(p, basis.xy), dot(p, forward));
    if (abs(q.x) > basis.z || q.y < -0.6 || q.y > stern.w) { continue; }

    let cell = vec2i(floor((q + vec2f(8.0, 1.0)) * 10.0));
    let surface = textureLoad(rainFleet, cell + vec2i(0, i * 400), 0).r;
    if (surface > 0.02) {
      return vec3f(delta.x, stern.y + surface, delta.y);
    }
  }
  return vec3f(0.0, -10000.0, 0.0);
}
`

const impacts = rainHash + rainSites + /* wgsl */ `
fn impactCell(offset: vec2f) -> vec2f {
  return floor(u.cameraPosition.xz * (1.0 / impactSpan)) + offset;
}
`

// An expanding annulus rises a few millimetres and collapses back to
// the street. Its position and start time also drive the ripple shader.
const crowns = /* wgsl */ `
@vertex
fn main(@location(0) position: vec3f, @location(3) site: vec4f) -> DropVertex {
  let cell = impactCell(site.xy);
  let hit = rainImpact(cell, u.weatherTime, u.rainLevel);
  let life = hit.z / (0.049 + 0.029 * site.w);
  if (hit.w <= 0.036 || life > 1.0) { return inactive(); }

  let survey = textureSampleLevel(rainCapture, rainSampler, showerUV(hit.xy), 0.0);
  var centre = vec3f(hit.x, heightAbove(survey), hit.y) - u.cameraPosition;
  if (u.rainHulls > 0) {
    let deck = vesselRoof(centre.xz, hit.z);
    if (deck.y > centre.y) {
      centre = vec3f(centre.x + deck.x, deck.y, centre.z + deck.z);
    }
  }
  let reach = length(centre);
  if (reach > abs(site.z)) { return inactive(); }
  if (u.rainCars > 0 && cabinClearance(centre) < 0.018) { return inactive(); }

  let phase = rainHash(cell) * 6.2831853;
  let c = cos(phase);
  let s = sin(phase);
  let axis = mat2x2f(c, s, -s, c) * position.xz;
  let finger = rainHash(cell + position.xz * 19.723);
  let arch = 4.0 * life * (1.0 - life);
  let radius = (0.0028 + 0.019 * sqrt(life)) * (0.748 + 0.252 * position.y);
  let offset = axis * radius + u.windVector * (hit.z * 0.0065);
  let height = 0.0012 + position.y * (0.004 + 0.0132 * finger * finger) * arch;
  let relative = centre + vec3f(offset.x, height, offset.y);

  let limb = abs(dot(axis, centre.xz)) / max(0.01, reach);
  let brightness = arch * hit.w * (1.0 - smoothstep(0.54, 0.997, reach / abs(site.z)))
                 * (1.0 - 0.362 * smoothstep(0.043, 0.183, survey.b));
  let streak = vec4f(limb, position.y, brightness, finger);
  let lens = vec4f(centre.y / max(0.01, reach), 0.0, 0.0, 0.0);
  let clip = u.projectionMatrix * vec4f(eyeRotation() * relative, 1.0);
  return DropVertex(clipSpace(clip), streak, lens, relative, 1.0);
}
`

// Both the incoming rain and the tiny droplets thrown off by impacts
// sweep camera-facing ribbons over the duration of a shutter exposure.
const motion = /* wgsl */ `
struct Flight {
  relative: vec3f,
  velocity: vec3f,
  diameter: f32,
  exposure: f32,
  opacity: f32,
}
`

const rainfall = /* wgsl */ `
const metresPerUnit = 0.001;
const coveragePower = 0.681;

// Quantise the terminal speed and drag so a whole number of cells passes
// during each repeating period, without losing precision on long walks.
fn periodic(value: f32, period: f32, box: f32) -> f32 {
  return floor(value * period / box + 0.5) * box / period;
}

fn flight(site: vec4f, form: vec4f) -> Flight {
  let box = form.x;
  let seed = site.w;
  // Atlas terminal velocity uses equivalent drop diameter in millimetres.
  // Small drops follow the wind more closely than heavy drops.
  let diameter = 0.615 + 1.97 * form.y * form.y;
  let downward = periodic(9.65 - 10.3 * exp(-0.6 * diameter), 512.0, box);
  let drag = periodic(0.296 + 0.219 * (1.0 - form.y) + 0.083 * seed, 16384.0, box);
  let phase = u.weatherTime * (1.61 + form.z) + seed * 47.1;
  let drift = u.rainOffset * drag + vec2f(sin(phase), cos(phase)) * 0.052;
  let current = u.windVector * drag + vec2f(cos(phase), -sin(phase)) * (0.052 * (1.61 + form.z));
  let velocity = vec3f(current.x, -downward, current.y);

  // Three nested volumes wrap outside the fade zone. Floor also wraps
  // negative survey coordinates correctly as the camera passes zero.
  let phaseTime = u.weatherTime - floor(u.weatherTime / 512.0) * 512.0;
  let path = vec3f(drift.x, -phaseTime * downward, drift.y);
  let halfBox = vec3f(box * 0.5);
  let p = site.xyz * box + path - u.cameraPosition + halfBox;
  let relative = p - floor(p / box) * box - halfBox;
  let distanceM = length(relative);
  if (distanceM > box * 0.487 || distanceM < 0.224 || distanceM < form.w * 0.517) {
    return Flight();
  }

  let visible = (1.0 - smoothstep(0.383, 0.484, distanceM / box))
              * smoothstep(max(0.23, form.w * 0.524), max(0.713, form.w * 0.882), distanceM);
  let opacity = visible * mix(0.109, 0.268, seed) * (0.343 + 0.657 * form.y)
              * (0.279 + 0.721 * smoothstep(0.011, 0.618, u.rainLevel));
  return Flight(relative, velocity, diameter, 0.0101 + 0.0061 * seed, opacity);
}
`

const satellites = /* wgsl */ `
const metresPerUnit = 1.0;
const coveragePower = 0.613;

fn flight(site: vec4f, form: vec4f) -> Flight {
  // One satellite traces the final part of the incoming drop's path.
  // Its impact coincides with the origin of the crown and ripples.
  let cell = impactCell(site.xy);
  let lead = select(0.0, 0.081, site.z < 0.0);
  let hit = rainImpact(cell, u.weatherTime + lead, u.rainLevel);
  let age = hit.z - lead;
  if (hit.w <= 0.025 || age > 0.293) { return Flight(); }

  var origin = hit.xy;
  var ground = showerHeight(showerUV(origin));
  if (u.rainHulls > 0) {
    let deck = vesselRoof(origin - u.cameraPosition.xz, max(age, 0.0));
    if (deck.y + u.cameraPosition.y > ground) {
      ground = deck.y + u.cameraPosition.y;
      origin += deck.xz;
    }
  }

  var drop: Flight;
  if (age < 0.0) {
    drop.velocity = vec3f(0.389 * u.windVector.x, -6.31 - 1.81 * form.y, 0.389 * u.windVector.y);
    drop.relative = vec3f(origin.x, ground, origin.y) + drop.velocity * age - u.cameraPosition;
    drop.diameter = 0.00172 + 0.00077 * form.z;
    drop.exposure = 0.0118;
    drop.opacity = 0.169 * hit.w * smoothstep(-0.081, -0.053, age);
  } else {
    // Each ejected drop follows a short ballistic arc.
    let t = age - 0.004 - form.w * 0.017;
    let vertical = (0.491 + 0.819 * form.x) * (0.77 + 0.29 * hit.w);
    if (t < 0.0 || t > vertical * 0.204) { return Flight(); }

    let cycle = floor((u.weatherTime - age) * 0.831);
    let angle = (site.w + rainHash(cell + vec2f(cycle))) * 6.2831853;
    let speed = vec2f(cos(angle), sin(angle)) * (0.161 + form.y * 0.496) + u.windVector * 0.011;
    let flow = origin + speed * t;
    let height = t * (vertical - 4.905 * t);
    drop.relative = vec3f(flow.x, ground + height + 0.007, flow.y) - u.cameraPosition;
    drop.velocity = vec3f(speed.x, vertical - 9.81 * t, speed.y);
    drop.diameter = 0.00087 + form.z * 0.00191;
    drop.exposure = 0.009;
    drop.opacity = hit.w * (0.164 + 0.153 * site.w) * (1.0 - smoothstep(0.755, 1.0, 4.905 * t / vertical));
  }
  if (dot(drop.relative, drop.relative) > site.z * site.z) { return Flight(); }
  drop.opacity *= 1.0 - smoothstep(0.6, 0.93, length(drop.relative) / abs(site.z));
  return drop;
}
`

const ribbon = /* wgsl */ `
@vertex
fn main(
  @location(0) position: vec3f,
  @location(3) site: vec4f,
  @location(4) form: vec4f,
) -> DropVertex {
  let drop = flight(site, form);
  if (drop.opacity < 0.0008) { return inactive(); }
  let eye = eyeRotation();
  let centre = eye * drop.relative;
  if (centre.z > -0.181) { return inactive(); }

  // Project shutter motion perpendicular to the sight line. The fallback
  // tangent keeps an oncoming drop's short streak well defined.
  let depth = max(0.078, -centre.z);
  let motion = (eye * (drop.velocity - u.eyeSpeed)) * drop.exposure;
  let sight = normalize(centre);
  let tangent = motion - sight * dot(motion, sight);
  let blur = max(0.00001, length(tangent));
  let along = select(vec3f(0.0, 1.0, 0.0), tangent / blur, blur > 0.0001);
  let side = normalize(cross(sight, along));

  // Include defocus close to the camera and minimum pixel coverage at
  // distance. Compensate subpixel drops in opacity after clipping.
  let pixelM = 2.0 * depth * u.pixel.y / u.projectionMatrix[1].y;
  let focus = 0.00171 * (1.0 - smoothstep(0.24, 2.79, depth));
  let halfWidth = drop.diameter * (0.676 * metresPerUnit) + focus + 0.687 * pixelM;
  let offset = side * (position.x * halfWidth) + (motion * 0.5 + along * halfWidth) * position.y;
  let corner = drop.relative + transpose(eye) * offset;
  let point = u.cameraPosition + corner;

  // Use each corner's clearance to cut the streak at the receiver.
  let uv = showerUV(point.xz);
  let edge = max(abs(uv.x - 0.5), abs(uv.y - 0.5));
  let roof = textureSampleLevel(rainCapture, rainSampler, uv, 0.0);
  let scale = u.rainBox.z;
  var clearance = select(point.y - heightAbove(roof), 1.0, scale <= 0.0);

  // Dense crowns screen the direct rain. Keep the drops visible above
  // the leaves when looking up, and restore some drips in a downpour.
  let treeHeight = 51.0 * roof.b;
  let cover = smoothstep(1.46, 8.43, treeHeight) * (1.0 - smoothstep(0.394, 0.494, edge))
            * step(0.001, scale);
  let below = cover * (1.0 - smoothstep(0.28, 1.0, clearance / max(0.1, treeHeight)));
  var opacity = drop.opacity;
  if (isSplash) {
    clearance = 1.0;
    opacity *= 1.0 - below * (0.58 - 0.316 * u.wetness);
  } else {
    // Trace the wind back to a veranda lip. Fine spray may drift beneath
    // a roof while a higher obstruction farther upwind casts a rain shadow.
    if (edge < 0.484 && scale > 0.001 && clearance > -3.38) {
      let rise = clamp(-clearance, 0.689, 2.81);
      let travel = drop.velocity.xz * (rise / -drop.velocity.y);
      let upstream = uv + travel * vec2f(-1.0, 1.0) * scale;
      let obstacle = showerHeight(upstream) - point.y;
      if (clearance < 0.0 && obstacle < 0.0) {
        opacity *= 0.67 * (1.0 - smoothstep(0.61, 1.27, length(travel)));
        clearance = 0.113;
      } else if (clearance > 0.0) {
        let blocked = smoothstep(0.591, 0.896, obstacle);
        let upwind = uv + 2.731 * (upstream - uv);
        let margin = max(abs(upwind.x - 0.5), abs(upwind.y - 0.5));
        let back = showerHeight(upwind) - point.y;
        let shadow = 0.888 * smoothstep(1.725, 2.15, back) * (1.0 - smoothstep(0.418, 0.495, margin));
        opacity *= 1.0 - 0.914 * max(blocked, shadow);
      }
    }
    let drip = smoothstep(0.51, 0.92, form.y) * u.wetness;
    opacity *= 1.0 - below * (0.834 - 0.416 * drip);
    if (u.rainHulls > 0) {
      clearance = min(clearance, corner.y - vesselRoof(corner.xz, 0.0).y);
    }
  }
  if (u.rainCars > 0) {
    clearance = min(clearance, cabinClearance(corner));
  }

  let weight = min(1.0, drop.diameter * (0.84 * metresPerUnit) / halfWidth);
  let streak = vec4f(position.xy, opacity * pow(weight, coveragePower), site.w);
  let incline = drop.relative.y / max(0.06, length(drop.relative));
  let lens = vec4f(incline, blur, drop.diameter * metresPerUnit, halfWidth);
  let clip = u.projectionMatrix * vec4f(centre + offset, 1.0);
  return DropVertex(clipSpace(clip), streak, lens, drop.relative, clearance);
}
`

const illumination = /* wgsl */ `
struct Lighting {
  cameraPosition: vec3f,
  nightLevel: f32,
  dropCentre: vec3f,
  lampPower: f32,
  sceneGrade: vec3f,
}
@group(0) @binding(1) var<uniform> light: Lighting;
@group(1) @binding(32) var dropLight: texture_3d<f32>;
@group(1) @binding(33) var dropSampler: sampler;

@fragment
fn main(
  @location(0) streak: vec4f,
  @location(1) lens: vec4f,
  @location(2) dropRay: vec3f,
  @location(3) clearance: f32,
) -> @location(0) vec4f {
  if (clearance < -0.008) { discard; }
  let x = streak.x;
  let y = streak.y;
  let seed = streak.w;
  var filament: f32;
  var attenuation: f32;
  if (isCrown) {
    filament = smoothstep(0.021, 0.55, y) * (0.127 + 0.451 * smoothstep(0.476, 1.0, y));
    attenuation = (0.931 - 0.364 * x) * (0.329 + 0.756 * seed);
  } else {
    // Refracted highlights occupy bands along the streak's shutter path.
    let fade = clamp(2.7 * lens.w / max(0.0001, lens.y + 2.0 * lens.w), 0.121, 0.893);
    filament = exp2(-4.87 * x * x) * (1.0 - smoothstep(1.0 - fade, 1.0, abs(y)));
    let bright = sin((seed + 0.446) * y * 8.2 + seed * 27.0);
    let caustic = pow(max(0.0, bright), 6.0);
    attenuation = 0.651 + 0.248 * bright + 0.44 * caustic;
  }

  // The sky has already been exposed. Avoid luminous daytime streaks
  // above the horizon when the rest of the street is dark.
  let tint = mix(vec3f(0.723, 0.831, 0.899), vec3f(0.983, 1.024, 1.046), vec3f(seed));
  let night = smoothstep(0.018, 0.254, lens.x) * light.nightLevel;
  let sky = mix(vec3f(1.0), light.sceneGrade, vec3f(night));
  var colour = tint * sky;
  if (isSplash) {
    colour *= 1.647;
    attenuation += 0.128;
  }

  // Sample street lighting along the drop trajectory, independently of
  // the background. This also keeps adjacent tiles of a still aligned.
  if (light.lampPower > 0.001) {
    let invExtent = vec3f(1.0 / 70.0, 1.0 / 26.0, 1.0 / 70.0);
    let at = vec3f(0.5) + (light.cameraPosition - light.dropCentre + dropRay) * invExtent;
    let fade = (1.0 - smoothstep(18.0, 28.0, length(dropRay)))
             * (1.0 - smoothstep(6.0, 9.0, abs(dropRay.y)));
    let glow = textureSampleLevel(dropLight, dropSampler, at, 0.0).rgb * (0.6 * light.lampPower * fade);
    colour += glow * (0.461 + 0.72 * seed) * sky / max(light.sceneGrade, vec3f(0.019));
  }
  let alpha = streak.z * filament * attenuation * smoothstep(-0.008, 0.018, clearance);
  return vec4f(colour, clamp(alpha, 0.0, 0.57));
}
`

export function rainDrops(defines = {}) {
  const crown = Boolean(defines.CROWN)
  const splash = crown || Boolean(defines.SPLASH)
  const variant = /* wgsl */ `
const isSplash = ${splash};
const isCrown = ${crown};
`
  const fields = crown ? crownFields : splash ? satelliteFields : airborneFields
  const geometry = crown ? crowns : motion + (splash ? satellites : rainfall) + ribbon
  const vertex = variant + dropScene(fields) + vehicles + (splash ? impacts : '') + geometry
  const fragment = variant + illumination
  return {vertex, fragment}
}
