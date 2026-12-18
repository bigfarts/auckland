// Single conservative quad per surveyed plant. Trace a ray through the
// walking model's sheared, scaled 3D shoot and wood distributions. A
// deciduous crown still has its forks when the leaf mass reaches zero.
const atlas = `
const toGrid = vec3f(0.3360215, 0.8196721, 0.3360215);
const gridCentre = vec3f(0.5, 0.489836, 0.5);

struct Atlas {
  cell: vec3f,
  scale: vec3f,
  slot: f32,
  whorls: bool,
  power: f32,
}

fn leafPower(k: f32, slot: f32, width: u32) -> f32 {
  if (k == 8.0) { return 4.537; }
  if (k == 7.0) {
    if (slot >= 18.0) { return 1.752; }
    if (slot >= 16.0) { return 1.127; }
    return select(2.6, 1.437, width > 192u);
  }
  if (k == 4.0 || k == 5.0) {
    if (width <= 144u) { return 1.743; }
    if (k == 4.0) { return 1.117; }
    return select(1.272, 0.964, slot == 13.0);
  }
  return select(1.0, 1.244, slot == 14.0);
}

fn atlasCell(k: f32, index: f32) -> Atlas {
  // Keep cached 12- and 16-form volumes usable until refreshed.
  let width = textureDimensions(stands, 0).x;
  let extended = width > 144u;
  let columns = select(select(3.0, 4.0, extended), 5.0, width > 192u);
  let slot = select(k, floor(index + 0.5), index < 4.0*columns);
  let row = floor(slot/columns);
  let cell = vec3f(slot - row*columns, row - floor(row/2.0)*2.0, floor(slot/(2.0*columns)));
  let scale = vec3f(1.0/columns, 0.5, 0.5);
  return Atlas(cell, scale, slot, extended && k == 5.0, leafPower(k, slot, width));
}

struct Spray {
  phase: f32,
  threshold: f32,
  lod: f32,
  timber: f32,
  bend: vec3f,
}

fn volumeFloor(k: f32) -> f32 {
  if (k == 11.0) { return -0.57; }
  if (k == 1.0) { return -0.212; }
  if (k == 6.0) { return -0.349; }
  return -0.534;
}

// Resolve individual Norfolk pine shelves in the vertical direction,
// using both halves of the current optical slab.
fn distribution(uv: vec3f, field: Atlas, lod: f32) -> vec4f {
  var turn = 0.0;
  var coord = uv;
  if (field.whorls && lod < 0.5) {
    let layer = uv.y*96.0;
    turn = 2.0*fract(layer) - 1.0;
    coord.y = (floor(layer) + 0.5)*(1.0/96.0);
  }
  let texel = textureSampleLevel(stands, standsSampler, coord, lod);
  if (!field.whorls) { return texel; }
  let edge = select(texel.a, texel.r, turn < 0.0);
  let shoot = select(dot(texel.rba, vec3f(0.25, 0.5, 0.25)), mix(texel.b, edge, abs(turn)), lod < 0.5);
  let pigment = select(0.45, 0.49, field.slot == 13.0);
  return vec4f(shoot, texel.g, pigment*shoot, 0.491*shoot);
}
`

const eyeRay = `
fn sprayBend(k: f32) -> f32 {
  if (k == 7.0) { return 0.254; }
  if (k == 8.0) { return 0.673; }
  if (k == 4.0) { return 0.584; }
  if (k == 5.0) { return 0.443; }
  return 1.0;
}

fn crownFloor(k: f32, slot: f32) -> f32 {
  if (k == 7.0) {
    if (slot == 17.0) { return 0.112; }
    return select(-0.077, 0.07, slot == 16.0);
  }
  if (k == 8.0) { return -0.181; }
  if (k == 9.0) { return select(-0.358, -0.246, slot == 15.0); }
  if (k == 3.0) { return -0.161; }
  if (slot == 12.0) { return -0.258; }
  if (k == 11.0) { return -0.57; }
  if (k == 4.0) { return -0.316; }
  return -0.398;
}

fn opticalSpray(
  g: Grove, field: Atlas, p: vec3f, v: vec3f, k: f32, salt: vec3f, leafMip: f32, fineMip: f32,
) -> Spray {
  let detail = 1.0 - leafMip;
  let centre = p - v*(dot(p, v)/dot(v, v));
  let local = centre*vec3f(1.0, 2.42, 1.0);
  let spread = textureSampleLevel(tufts, tuftsSampler, local*0.139 + salt, 0.0);
  let twig = textureSampleLevel(tufts, tuftsSampler, local*0.526 + salt.zxy, 0.3*leafMip);
  let shoot = textureSampleLevel(tufts, tuftsSampler, local*1.77 + salt.yzx, 0.81*fineMip);
  let phase = 0.5 + (spread.r - 0.5)*0.48 + 0.39*(twig.r - 0.5);
  var threshold = clamp(1.204 + 0.835*(spread.r - 0.5) + 1.484*(twig.r - 0.5)
                        + 3.224*(shoot.r - 0.5)*detail, 0.112, 2.49);
  // Integrate fine sprays once a tree shrinks to a four-pixel radius.
  let lod = step(0.371 + 0.241*g.form.z, leafMip);
  let jitter = 1.0 + 0.457*(twig.r - 0.5) + 1.136*(shoot.r - 0.5);
  let timber = 0.652*max(0.03, jitter);
  threshold *= mix(0.787, 1.0, g.cycle.x);
  var bend = (spread.gba - vec3f(0.5))*0.753 + (twig.gba - vec3f(0.5))*0.287
           + (shoot.gba - vec3f(0.5))*0.184*detail;
  bend *= vec3f(1.0, 0.404, 1.0);
  bend *= sprayBend(k);
  bend *= mix(0.131, 1.0, g.cycle.x);
  if (field.whorls) { bend.y *= 0.17; }
  if (k == 9.0) { bend *= 0.658; }
  return Spray(phase, threshold, lod, timber, bend);
}
`

const solarBounds = `
  let low = volumeFloor(k);
  var core = 0.041;
  var vertical = 2.188;
`

const eyeBounds = `
  let low = max(volumeFloor(k), crownFloor(k, field.slot));
  let deciduous = k == 1.0 || k == 6.0;
  let palm = k == 7.0 || k == 8.0;
  var core = select(select(0.027, 0.214, palm), 0.102, deciduous);
  var vertical = select(2.221, 2.873, deciduous || palm);
`

export function groveVolume(caster) {
  return `
${atlas}
${caster ? '' : eyeRay}
// Intersect the atlas cell and the occupied part of its volume. The
// solar view keeps the lower shaft. The eye uses an analytic stem, so
// it need only traverse the upper region carrying foliage.
fn occupiedSpan(head: vec3f, v: vec3f, field: Atlas, k: f32) -> vec2f {
  ${caster ? solarBounds : eyeBounds}
  if (k == 11.0) {
    core = -0.054;
    vertical = 1.817;
  }
  let epsilon = select(vec3f(-1e-7), vec3f(1e-7), v >= vec3f(0.0));
  let inv = vec3f(1.0)/(v + epsilon);
  let a = (vec3f(-1.284, low, -1.284) - head)*inv;
  let b = (vec3f(1.284, 0.565, 1.284) - head)*inv;
  let lo = min(a, b);
  let hi = max(a, b);
  let t0 = max(lo.x, max(lo.y, lo.z));
  let t1 = min(hi.x, min(hi.y, hi.z));

  let bound = select(select(1.884, 1.965, k == 10.0 || k == 6.0), 2.157, k == 2.0);
  let profile = vec3f(1.0, vertical, 1.0);
  let origin = (head - vec3f(0.0, core, 0.0))*profile;
  let direction = v*profile;
  let speed2 = dot(direction, direction);
  let nearT = -dot(origin, direction)/speed2;
  let nearest = origin + direction*nearT;
  let rr = bound - dot(nearest, nearest);
  let halfChord = sqrt(max(0.0, rr)/speed2);
  return vec2f(max(t0, nearT - halfChord), min(t1, nearT + halfChord));
}

fn traceCrown(
  g: Grove, field: Atlas, p: vec3f, v: vec3f, k: f32, spray: Spray, first: Hit,
) -> Hit {
  // Displace the ray before intersecting its cell. Offsetting just the
  // samples may pull sprays from the next species in the atlas.
  let head = p + spray.bend;
  let span = occupiedSpan(head, v, field, k);
  if (span.y <= span.x || span.x >= first.distanceM) { return first; }

  const count = 7;
  let dt = (span.y - span.x)*(1.0/f32(count));
  let step3 = v*dt;
  let gain = length(step3*toGrid)*48.0;
  let block = (field.cell + gridCentre)*field.scale;
  let rate = toGrid*field.scale;
  let analyticWood = k == 1.0 || k == 6.0${caster ? '' : ' || k == 9.0'};
  var pos = head + v*(span.x + spray.phase*dt);
  var depth = 0.0;
  for (var j = 0; j < count; j++) {
    let sampleValue = distribution(block + rate*pos, field, spray.lod);
    let foliage = field.power*g.cycle.x*sampleValue.r;
    let bark = select(sampleValue.g*spray.timber, 0.0, analyticWood);
    let mass = gain*(foliage + bark);
    if (depth + mass > spray.threshold) {
      let fraction = clamp((spray.threshold - depth)/max(mass, 0.001), 0.0, 1.0);
      let distanceM = span.x + dt*(f32(j) + fraction);
      if (distanceM >= first.distanceM) { return first; }
      let gradient = vec3f(pos.x, 2.7*(pos.y - g.crown.y + 0.5), pos.z);
      return Hit(distanceM, step(foliage, bark), gradient, sampleValue);
    }
    depth += mass;
    pos += step3;
  }
  return first;
}
`
}
