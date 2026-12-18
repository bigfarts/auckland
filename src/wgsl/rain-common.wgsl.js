import {wetGeometry} from './lamps-wet.wgsl.js'

// Both the filmed puddle and the splash mesh need the same event for a
// given cell. The XY pair is a world XZ position, Z is age in seconds
// and W controls intensity. Include rainHash alongside this snippet.
export const rainSites = /* wgsl */ `
const impactSpan: f32 = 0.38;

fn rainImpact(cell: vec2f, time: f32, intensity: f32) -> vec4f {
  let a = fract(cell * vec2f(0.75487767, 0.56984029) + vec2f(0.742));
  let shift = rainHash(cell);
  let frequency = 1.381 + 0.988 * a.x;
  let clock = time * frequency + shift;
  let cycle = floor(clock);
  let age = fract(clock) / frequency;
  let spot = fract(a + vec2f(0.7145183, 0.42716) * cycle + vec2f(shift * 0.734));
  let hit = (cell + vec2f(0.318) + spot * 0.364) * impactSpan;
  let chance = fract(shift * 9.733 + a.y * 2.768 + cycle * 0.6123);
  let size = (0.827 + 0.31 * spot.y) * smoothstep(0.0, 0.18, 1.18 * intensity - chance);
  return vec4f(hit, age, size);
}
`

// The local survey looks down. Its top row corresponds to positive Z.
// Pin samples to level zero to preserve small gaps between buildings.
export const rainCover = /* wgsl */ `
fn showerUV(xz: vec2f) -> vec2f {
  let box = u.rainBox;
  return vec2f(0.5) + (xz - box.xy) * vec2f(1.0, -1.0) * box.z;
}

fn heightAbove(survey: vec4f) -> f32 {
  return u.rainBox.w + dot(survey.rg, vec2f(255.0, 1.0));
}

fn showerHeight(uv: vec2f) -> f32 {
  return heightAbove(textureSampleLevel(rainCapture, rainSampler, uv, 0.0));
}
`

// Wind lets fine spray reach under a canopy. Spread the transition at
// the drip line in metres, then fade it at the edge of the survey.
const shelter = /* wgsl */ `
fn roofAbove(uv: vec2f, y: f32) -> f32 {
  return smoothstep(0.122, 0.515, showerHeight(uv) - y);
}

fn shelter(world: vec3f) -> vec3f {
  let uv = showerUV(world.xz);
  let edge = max(abs(uv.x - 0.5), abs(uv.y - 0.5));
  if (edge > 0.49 || u.rainBox.z <= 0.0) { return vec3f(0.0); }

  let axis = vec2f(-u.windVector.x, u.windVector.y) * (u.rainBox.z * 0.081);
  let a = vec2f(0.140, 0.073) * u.rainBox.z;
  let b = vec2f(-a.y, a.x);
  let survey = textureSampleLevel(rainCapture, rainSampler, uv, 0.0);
  var cover = smoothstep(0.122, 0.515, heightAbove(survey) - world.y) * 0.29;
  cover += 0.158 * roofAbove(uv + a, world.y) + 0.158 * roofAbove(uv - b, world.y);
  cover += 0.115 * roofAbove(uv - a + axis, world.y) + 0.115 * roofAbove(uv + b + axis, world.y);
  cover += 0.164 * roofAbove(uv + axis * 1.87, world.y + 0.612);
  let trees = smoothstep(1.16, 8.75, 51.0 * survey.b);
  return vec3f(cover, trees, survey.a * 2.0 - 1.0) * (1.0 - smoothstep(0.407, 0.49, edge));
}
`

export const rainFilm = wetGeometry + rainSites + rainCover + shelter
