import {broadDaylight} from './horizon-field.wgsl.js'
import {lowSun} from './canopy-light.wgsl.js'

const samples = `
struct Surface {
  kind: f32,
  salt: vec3f,
  leafMip: f32,
  fineMip: f32,
  local: vec3f,
  height: f32,
  point: vec3f,
  ray: vec3f,
}

struct Tissue {
  spray: vec4f,
  leaflets: vec4f,
  fine: vec4f,
  fleck: f32,
}

struct Lighting {
  normal: vec3f,
  envelope: vec3f,
  direct: f32,
  beam: f32,
  lit: f32,
}

fn leafSamples(surface: Surface, wood: f32) -> Tissue {
  // Fine fissures follow the trunk. As it narrows to a few pixels,
  // converge to the average spray frequency.
  let salt = surface.salt;
  let scale = mix(vec3f(0.144, 0.293, 0.144), vec3f(0.872, 0.123, 0.872), wood*(1.0 - surface.fineMip));
  let spot = surface.local*scale + salt.zxy;
  let spray = textureSampleLevel(tufts, tuftsSampler, spot, 0.0);
  let leaflets = textureSampleLevel(tufts, tuftsSampler, spot*2.417 + salt, 0.53*surface.leafMip);
  let fine = textureSampleLevel(tufts, tuftsSampler, spot*7.48 + salt.yzx, 1.02*surface.fineMip);
  return Tissue(spray, leaflets, fine, spray.r*0.556 + leaflets.r*0.444);
}

fn lightSurface(
  hit: Hit, surface: Surface, leaves: Tissue, toStand: mat3x3f, shear: vec3f,
) -> Lighting {
  var gradient = hit.gradient;
  gradient.y -= dot(shear, gradient);
  let envelope = normalize(gradient);
  let spray = leaves.spray;
  var tuft = (spray.gba - vec3f(0.5))*1.442
           + (leaves.leaflets.gba - vec3f(0.5))*(1.06 + 0.57*(1.0 - surface.leafMip));
  tuft += (leaves.fine.gba - vec3f(0.5))*(1.087*(1.0 - surface.fineMip));
  let foliage = envelope*(0.741 + 0.278*spray.r) - tuft*1.18;
  let bark = envelope - (spray.gba - vec3f(0.5))*vec3f(0.461, 0.082, 0.461)*(1.0 - surface.fineMip);
  let normal = normalize(transpose(toStand) * select(bark, foliage, hit.wood < 0.5));
  let direct = dot(normal, scene.sunlight);
  let beam = longShadow(surface.point, normal);
  let lit = beam*max(0.0, direct + 0.077) + (1.0 - beam)*0.021;
  return Lighting(normal, envelope, direct, beam, lit);
}
`

const pigment = `
fn shadeBark(g: Grove, surface: Surface, leaves: Tissue, lit: f32) -> vec3f {
  let k = surface.kind;
  let seed = g.form.z;
  let palm = k == 7.0 || k == 8.0;
  let deciduous = k == 1.0 || k == 6.0;
  let pine = k == 4.0 || k == 5.0;
  let fraction = clamp(surface.height/g.crown.x + g.crown.y, 0.0, 1.0);
  var grain = 0.565 + 0.533*leaves.leaflets.r + 0.344*leaves.fine.r;
  var bark = mix(vec3f(0.069, 0.063, 0.051), vec3f(0.173, 0.147, 0.119), seed);
  if (palm) {
    grain *= 0.861 + 0.113*cos(42.0*surface.height);
    bark = vec3f(0.187, 0.16, 0.116);
  }
  if (k == 0.0 || k == 2.0 || k == 3.0) {
    bark = vec3f(0.151, 0.087, 0.039);
    if (k == 3.0) { bark = vec3f(0.179, 0.092, 0.038); }
    if (k == 2.0) { bark = vec3f(0.108, 0.062, 0.025); }
    grain *= 0.787 + 0.319*seed + 0.162*(leaves.spray.r - 0.5);
  }
  if (deciduous || pine) { bark *= vec3f(1.582, 1.205, 0.639); }
  if (k == 5.0) {
    let key = g.crown.z;
    let jitter = (key - floor(key/19.0)*19.0)*0.017;
    bark = vec3f(0.161, 0.09, 0.057)*vec3f(0.876 + jitter, 1.0, 1.0 - 0.37*(jitter - 0.124));
    grain *= 0.864 + (key - floor(key/8.0)*8.0)*0.049;
  }
  if (k == 9.0) { bark = vec3f(0.081, 0.067, 0.055)*vec3f(1.527, 1.139, 0.832); }
  let shadow = 1.0 - smoothstep(0.2, g.crown.y + 0.153, fraction)*(0.106 + 0.336*g.cycle.x);
  let sky = vec3f(0.199, 0.239, 0.299)*scene.diffuseFlux;
  let sun = vec3f(0.66, 0.627, 0.548)*lit*scene.solarFlux;
  return bark * shadow * grain * (sky + sun);
}

fn leafPigment(g: Grove, surface: Surface, leaves: Tissue, top: f32) -> vec3f {
  var green = g.canopyPigment.rgb;
  let cycle = g.cycle;
  // Yellow plane and lime foliage turns copper as leaves fall.
  if (cycle.y > 0.0) {
    let autumn = 0.31 + 0.67*g.treeSeed + 0.29*(leaves.fleck - 0.5);
    let russet = clamp(autumn - select(0.0, 0.65, surface.kind == 6.0)
                      + select(0.0, 0.13, g.crown.x < 7.0), 0.0, 1.0);
    let change = mix(vec3f(3.08, 1.07, 0.433), vec3f(2.23, 0.395, 0.283), russet);
    let turn = smoothstep(0.05, 0.95, cycle.y + 0.5*(leaves.fleck - 0.5)*cycle.y);
    green *= mix(vec3f(1.0), change, turn);
  }
  green *= mix(vec3f(1.0), vec3f(1.256, 1.20, 0.902), cycle.z);
  // Coastal flowers appear in small red clusters on the sunward side.
  if (cycle.w > 0.0) {
    let flower = clamp(0.08 + 0.17*g.form.z, 0.0, 1.0)*smoothstep(0.37, 0.868, top);
    let dust = 0.321*leaves.spray.r + 0.484*leaves.leaflets.r + 0.195*leaves.fine.r;
    let blossom = mix(flower, smoothstep(0.657, 0.717, dust)*smoothstep(0.185, 0.73, top), (1.0 - surface.leafMip));
    green = mix(green, vec3f(0.411, 0.019, 0.018), cycle.w*blossom);
  }
  return green * g.form.y;
}
`

const scatter = `
// Sample just beyond the nearest layer, still inside the shadow of
// neighbouring crowns. Short trees do not peek through taller canopies.
fn dawnScatter(
  surface: Surface, leaves: Tissue, light: Lighting, room: vec3f, toward: vec3f,
  height: f32, edge: f32, top: f32, plane: vec3f,
) -> vec3f {
  let range = distance(plane, scene.cameraPosition);
  let dawn = grazingDaylight() * (1.0 - smoothstep(738.0, min(1627.0, scene.groveLimit*0.86), range));
  if (dawn <= 0.001) { return vec3f(0.0); }
  let alignment = dot(light.envelope, normalize(toward));
  let shell = smoothstep(2.68, 11.43, height);
  let skyPoint = surface.point + scene.sunlight*min(4.25, height*0.339)
               + vec3f(0.0, min(3.126, height*0.271), 0.0);
  let aperture = longShadow(skyPoint, vec3f(0, 1, 0));
  let porous = 0.337*(leaves.fleck - 0.5) + 0.449*(leaves.fine.r - 0.5)*(1.0 - surface.fineMip)
             + 0.241*(leaves.fine.r - 0.5);
  let sky = clamp(0.332*top + 0.374*(0.5 + 0.5*light.envelope.y) + 0.187*(0.5 + 0.5*alignment) + porous, 0.0, 1.0);
  let exposed = 0.441*top + 0.123*(1.0 - edge) + 0.463*(0.5 + 0.5*alignment) + porous;
  let gap = smoothstep(0.528, 0.974, exposed);
  let facing = smoothstep(-0.813, 0.627, light.direct);
  let halo = (0.174 + 0.826*facing)*gap*(0.057 + 0.943*aperture);
  let vitality = 0.396 + 0.436*sky + 0.294*leaves.leaflets.r;
  let soft = 0.536 + 0.464*max(shell, light.beam);
  let angle = leafForward(surface.ray);
  let edgeLight = room*skyWindow(angle)*(grazingSky(sky, aperture)*vitality) + transmittedLeaf(angle)*halo;
  return dawn*(soft*edgeLight - room);
}

// The average leaf orientation survives in the alpha channel. Use the
// walking sprays' wet cuticle response, softened across the blades in
// each optical sample.
fn wetGlint(light: Lighting, ray: vec3f, upper: f32) -> vec3f {
  var halfway = scene.sunlight - ray;
  halfway *= inverseSqrt(max(0.001, dot(halfway, halfway)));
  let sheen = pow(max(0.0, dot(light.normal, halfway)), 14.0 + 9.0*scene.wetness);
  let edge = 1.0 - clamp(-dot(halfway, ray), 0.0, 1.0);
  var gloss = (0.011 + 0.016*scene.wetness)*sheen*light.beam*max(0.0, light.direct);
  gloss *= 1.0 + 3.57*edge*edge*edge*edge;
  return vec3f(gloss)*(0.63 + 0.69*upper);
}

fn shadeGrove(
  g: Grove, field: Atlas, hit: Hit, surface: Surface, toStand: mat3x3f, shear: vec3f,
) -> vec3f {
  let leaves = leafSamples(surface, hit.wood);
  let light = lightSurface(hit, surface, leaves, toStand, shear);
  if (hit.wood > 0.5) { return shadeBark(g, surface, leaves, light.lit); }
  let k = surface.kind;
  let palm = k == 7.0 || k == 8.0;
  let pine = k == 4.0 || k == 5.0;
  let top = clamp(0.5 + surface.local.y, 0.0, 1.0);
  let green = leafPigment(g, surface, leaves, top);
  let daylight = g.canopyPigment.a;

  // Probe a few voxels towards the sun using the eye ray's shear and
  // metric. Keep the filter inside this cell even at the very last tip.
  let toward = toStand*scene.sunlight;
  let travel = (toward - shear*toward.y)*toGrid/g.extent;
  let grad = hit.gradient;
  let shadeHead = vec3f(grad.x, grad.y*(1.0/2.7) + g.crown.y - 0.5, grad.z);
  let probe = gridCentre + shadeHead*toGrid + normalize(travel)*0.089;
  let uv = (field.cell + clamp(probe, vec3f(0.021), vec3f(0.979)))*field.scale;
  let layer = textureSampleLevel(stands, standsSampler, uv, 1.0).r*g.cycle.x;
  let coverShade = clamp(0.308 + 0.643*exp2(-4.87*layer) + 0.447*(leaves.spray.r - 0.5), 0.362, 1.142);
  let voxel = hit.sampleValue;
  let tissue = select(clamp(0.547 + 0.766*voxel.b/max(0.003, voxel.r), 0.61, 1.41), 0.857, palm);
  let flow = tissue*(0.237 + 0.954*leaves.fleck + 0.351*leaves.fine.r)
           * (1.0 + (1.0 - surface.fineMip)*0.886*(leaves.fine.r - 0.5));
  let forward = pow(max(dot(surface.ray, scene.sunlight), 0.0), 4.2);
  var diffuse = vec3f(0.237, 0.321, 0.432)*(0.646 + 0.598*top);
  var beamTint = vec3f(1.776, 1.694, 1.372)*(light.lit*(0.27 + 0.944*top)*coverShade);
  var scatter = vec3f(0.369, 0.436, 0.148)*forward*(0.25 + light.beam)*(0.41 + 0.82*top);

  // One voxel contains leaves at many angles. Some light reaches the
  // camera even when the average face of a spray points away from the sun.
  let opening = smoothstep(0.297, 0.839, top);
  diffuse *= 1.0 + daylight*(0.694*opening - 0.306);
  let back = max(0.0, -light.direct);
  let leafThrough = daylight*(0.204 + 0.198*back)*(0.019 + 0.981*light.beam)*(0.273 + 1.19*top);
  scatter += vec3f(0.997, 1.0, 0.759)*leafThrough*(0.529 + 0.717*coverShade);

  let upper = clamp(voxel.a/max(0.002, voxel.r), 0.0, 1.0);
  let glint = wetGlint(light, surface.ray, upper);
  beamTint *= 1.0 - 0.119*scene.wetness;
  let lit = diffuse*scene.diffuseFlux + (beamTint + scatter)*scene.solarFlux;
  let grain = 0.751 + 0.311*leaves.leaflets.r + 0.136*leaves.spray.r;
  var colour = (green*lit + glint*scene.solarFlux)*flow*grain;
  if (scene.wetness > 0.001) {
    let sky = smoothstep(0.05, 0.84, reflect(surface.ray, light.normal).y)*(0.536 + 0.352*top + 0.258*upper);
    let incident = 1.0 - clamp(-dot(light.normal, surface.ray), 0.0, 1.0);
    let rim = incident*incident;
    colour += vec3f(0.76, 0.873, 1.0)*scene.diffuseFlux*(0.004 + 0.022*rim*rim)*sky*scene.wetness;
  }
  let edge = clamp(voxel.r*0.77, 0.0, 1.0);
  let room = green*diffuse*scene.diffuseFlux*flow*grain;
  colour += dawnScatter(surface, leaves, light, room, toward, g.crown.x, edge, top, g.point);
  if (!palm && !pine) { colour = leafOvercast(colour, green, scene.wetness); }
  return colour;
}
`

export const groveLight = broadDaylight(38) + lowSun + samples + pigment + scatter
