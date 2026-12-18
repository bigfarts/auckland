import {project, curvature, orientation, occupation} from './horizon-field.wgsl.js'
import {treeCalendar} from './canopy-calendar.wgsl.js'
import {canopyCentre} from '../auckland/canopy-shape.js'

// The shadow pass never consumes an optical colour. Both vertex stages
// also produce apron and seed, used by the eye ray only.
export function groveVaryings(caster, fragment = false) {
  const shadowRay = caster && fragment
  return `
struct Grove {
  @builtin(position) position: vec4f,
  @location(0) middle: vec3f,
  @location(1) point: vec3f,
  @location(2) extent: vec3f,
  @location(3) frame: vec4f,
  @location(4) lean: vec3f,
  @location(5) form: vec4f,
  @location(6) crown: vec4f,
  ${shadowRay ? '' : '@location(7) apron: f32,'}
  @location(8) cycle: vec4f,
  ${shadowRay ? '' : '@location(9) treeSeed: f32,'}
  ${caster ? '' : '@location(10) canopyPigment: vec4f,'}
}
`
}

// The walking spray atlas carries most of the colour variation. Retain
// some variation at distance without tinting a whole crown yellow or black.
const pigment = `
fn crownPigment(k: f32, key: f32, seed: f32, cycle: vec4f, spread: f32) -> vec4f {
  let salt = 0.5 + (seed - 0.5)*spread;
  let pine = k == 4.0 || k == 5.0;
  let palm = k == 7.0 || k == 8.0;
  let deciduous = k == 1.0 || k == 6.0;
  var green = mix(vec3f(0.035, 0.081, 0.034), vec3f(0.148, 0.221, 0.052), 0.731*salt + 0.112);
  if (k == 2.0 || k == 3.0) { green = mix(green, vec3f(0.036, 0.086, 0.043), 0.499); }
  if (k == 9.0) { green = mix(green, vec3f(0.042, 0.077, 0.049), 0.594); }
  if (pine) { green = mix(vec3f(0.034, 0.068, 0.032), vec3f(0.066, 0.118, 0.052), salt); }
  if (k == 5.0) {
    // Both whorl profiles use the needle pigment of treePacket().
    let jitter = (key - floor(key/19.0)*19.0)*0.017;
    let tint = 0.029 + (jitter - 0.153)*spread;
    green = vec3f(0.069, 0.083, 0.021)*vec3f(0.793 + tint, 1.0, 1.013 - 0.618*tint);
  }
  if (k == 10.0) { green = vec3f(0.079, 0.134, 0.052); }
  if (palm) { green *= vec3f(1.123, 1.123, 0.763); }

  var daylight = mix(1.0, smoothstep(0.039, 0.492, scene.sunVector.y), scene.weatherMode);
  if (palm || pine || k >= 10.0) { daylight = 0.0; }
  let tint = (salt - 0.5)*0.306;
  var dye = vec3f(0.093, 0.121, 0.031);
  var boost = 1.247;
  if (deciduous) {
    dye = vec3f(0.113, 0.146, 0.028);
    boost = 0.872 + 0.558*cycle.y;
  } else if (k == 9.0) {
    dye = vec3f(0.107, 0.127, 0.066);
    boost = 1.357;
  } else if (k == 0.0) {
    dye = vec3f(0.101, 0.148, 0.041);
    boost = 0.486;
  }
  dye *= vec3f(1.0 + tint, 1.0, 1.0 - (0.618f*0.306f)*(salt - 0.5));
  if (deciduous) { dye *= vec3f(1.0) + vec3f(0.551, 0.267, 0.298)*cycle.y; }
  green = mix(green, dye, daylight*0.792);
  return vec4f(green, daylight*boost);
}
`

const visibility = `
  // Match the walking model at 97% of survey height. Always measure
  // from the actual eye, including during a water reflection.
  let distanceM = distance(scene.plantEye, root + vec3f(0.0, h*0.3492, 0.0));
  root.y -= horizonDrop(gap);
  let wet = (u32(kind.y) & 32u) != 0u;
  let radius = clamp(0.7*h + (0.3f*0.1f)*max(spread.x, spread.y), 1.0, 28.0);
  var changeover = 310.0;
  if (!wet && h < 5.0) { changeover = select(77.0, 47.0, h < 1.5); }
  // Keep measured silhouettes until walking meshes arrive. Switching
  // too early leaves an empty circle around a new viewpoint.
  if (distanceM < changeover + radius && !resident(floor(stem.xz * (1.0/60.0)))) {
    changeover = -1.0;
  }
  if (changeover > 0.0) {
    let band = select(14.0, 37.0, changeover > 80.0);
    visibility = smoothstep(changeover - band, changeover, distanceM);
  }
  // Stagger the overlap with 12 m stands in world space. A screen-space
  // test reads as a grid when a long lens resolves individual trees.
  let outer = scene.groveLimit*mix(0.724, 1.0, smoothstep(2.0, 7.0, h));
  let fade = 1.0 - smoothstep(outer*0.832, outer, gap);
  let rank = fract(salt*5.487 + 0.147)*0.589;
  keep = sqrt(smoothstep(rank, rank + 0.411, fade));
  if (keep < 0.078 || visibility < 0.0001) {
    result.position = clipPosition(vec4f(2, 2, 2, 1));
    return result;
  }
`

const eyeFields = `groveLimit: f32,
  firstBlock: vec2f,
  canopyDay: f32,
  plantEye: vec3f,
  sunVector: vec3f,
  weatherMode: f32,`

const shadowFields = `sunlight: vec3f,
  canopyDay: f32,`

const eyeColour = `
  if (k == 5.0) { grade = clamp(0.58 + 0.027*light, 0.63, 0.963)*(1.0 - 0.04*grove); }
  // The tall tree handoff starts at five packed metres. Keep the
  // walking pigment response separate from the geometric seed.
  let hasSample = stem.w >= 5.0 && (k <= 6.0 || k == 9.0) && !wet;
  let tone = select(0.0, clamp(light - 9.0, -5.0, 4.0), hasSample);
  let pigment = crownPigment(k, kind.w, salt, cycle, select(1.0, 0.66, hasSample));
  grade *= 1.0 + 0.007*tone;
  let shift = vec3f(1.0 + 0.022*tone, 1.0, 1.0 - 0.013*tone);
  result.canopyPigment = vec4f(pigment.rgb*shift, pigment.a);
`

export function groveVertex(caster) {
  return `
struct Scene {
  modelMatrix: mat4x4f,
  projectionMatrix: mat4x4f,
  viewMatrix: mat4x4f,
  cameraPosition: vec3f,
  ${caster ? shadowFields : eyeFields}
}
@group(0) @binding(0) var<uniform> scene: Scene;
${project}
${orientation}
${treeCalendar}
${groveVaryings(caster)}
${caster ? '' : curvature + occupation + pigment}

const canopyCentre = array<f32, 20>(
  ${canopyCentre.join(', ')}
);

fn treeSalt(k: f32, key: f32, xz: vec2f) -> f32 {
  // Whorled trees store their planting key in the fourth byte.
  // Derive variation from their position, as in outlook-build.js.
  if (k != 5.0) { return key*(1.0/255.0); }
  let coord = floor(xz*vec2f(9.371, 7.373));
  let grid = coord - floor(coord/256.0)*256.0;
  let code = dot(grid, vec2f(37.0, 11.0));
  return (code - floor(code/256.0)*256.0)*(1.0/255.0);
}

fn treeHeightVariation(k: f32) -> f32 {
  if (k == 7.0 || k == 8.0) { return 0.052; }
  if (k == 2.0) { return 0.144; }
  if (k == 9.0) { return 0.117; }
  if (k == 5.0 || k == 4.0 || k == 6.0) { return 0.094; }
  return 0.083;
}

@vertex fn main(
  @location(0) position: vec3f,
  @location(3) stem: vec4f,
  @location(4) spread: vec4f,
  @location(5) kind: vec4f,
  @location(6) groundDrop: f32,
  @location(7) survey: vec2f,
) -> Grove {
  var result: Grove;
  var h = stem.w;
  let k = kind.x;
  let salt = treeSalt(k, kind.w, stem.xz);
  let measured = survey.x > 0.5;
  let angle = select(kind.z*0.02454369, (survey.x - 1.0)*0.000095876726, measured);
  var root = (scene.modelMatrix * vec4f(stem.xyz, 1.0)).xyz;
  root.y += 0.055;

  // Packed species codes from canopy-records.mjs. Plane, lime and verge
  // share 1, poplar is 6 and both pōhutukawa forms use 9.
  var cycle = treeCycle(root.xz);
  let seed = treePhase(root.zx + vec2f(0.5, 1.5));
  if (k != 1.0 && k != 6.0) { cycle = vec4f(1.0, 0.0, 0.0, cycle.w); }
  // Short ornamentals share the later spring flush of the walking sprays.
  if (k == 1.0 && h < 7.0 && seed > 0.62) {
    let late = scene.canopyDay + 26.0*(treePhase(root.xz) - 0.5);
    if (late > 218.0) { cycle.x = smoothstep(269.0, 302.0, late); }
  }
  if (k != 9.0) { cycle.w = 0.0; }
  result.cycle = cycle;
  result.treeSeed = seed;

  let gap = distance(root.xz, scene.cameraPosition.xz);
  result.apron = 0.293 + groundDrop*0.25 + 0.77*(1.0 - smoothstep(310.0, 961.0, gap));
  var visibility = 1.0;
  var keep = 1.0;
  ${caster ? '' : visibility}
  h *= sqrt(keep);
  let high = fract(4.473*salt) - 0.5;
  let centreHeight = canopyCentre[u32(survey.y)] + high*treeHeightVariation(k);
  let axes = max(vec2f(0.29), spread.xy*0.1)*keep;
  result.extent = vec3f(axes.x, h, axes.y);

  // Measured radii follow the map axes. Fitted avenue and architectural
  // crowns use local radii. Match the rotation and non-uniform scaling
  // order of treeAxes() in vegetation-packet.
  let c = cos(angle);
  let s = sin(angle);
  let map = mat2x2f(scene.modelMatrix[0].xz, scene.modelMatrix[2].xz);
  let ratio = select(vec2f(1.0), axes/axes.yx, measured);
  let frame = vec4f(map*vec2f(c, -s*ratio.x), map*vec2f(s*ratio.y, c));
  let lean = linearPart(scene.modelMatrix)*vec3f((spread.z - 128.0)*(1.0/12.0), 0.0, (spread.w - 128.0)*(1.0/12.0))*keep;
  let middle = root + vec3f(0.0, h*0.5, 0.0) + lean*0.639;
  let front = ${caster ? 'scene.sunlight' : 'normalize(scene.cameraPosition - middle)'};
  let across = normalize(vec3f(front.z + 0.00001, 0.0, -front.x));
  let vertical = cross(front, across);
  let local = vec2f(dot(across.xz, frame.xy), dot(across.xz, frame.zw));
  let planar = select(local, transpose(map)*across.xz, measured);
  let widthM = length(axes*planar)*1.313 + 0.163 + abs(dot(lean, across))*0.652;
  let heightM = length(axes*planar.yx)*1.313 + 0.163 + abs(dot(lean, front))*0.65;
  let ry = h*0.586*vertical.y + heightM*abs(front.y);
  let centre = root + vec3f(0.0, h*0.509, 0.0) + lean*0.61;
  let point = centre + across*(position.x*widthM) + vertical*(position.y*(ry + 0.274));
  let grove = f32((u32(kind.y) >> 4u) & 1u);
  let light = f32(u32(kind.y) & 15u);
  var grade = mix(0.653, 1.174, light*(1.0/15.0))*(1.0 - 0.108*grove);
  ${caster ? '' : eyeColour}
  result.middle = middle;
  result.point = point;
  result.frame = frame;
  result.lean = lean;
  result.form = vec4f(k, grade, salt, survey.y);
  result.crown = vec4f(h, centreHeight, kind.w, visibility);
  result.position = clipPosition(scene.projectionMatrix * scene.viewMatrix * vec4f(point, 1.0));
  return result;
}
`
}
