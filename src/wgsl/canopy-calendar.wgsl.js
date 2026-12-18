// Auckland-local day of year is supplied by the clock. Peak curing
// follows the December solstice, with a shorter late-summer dry period.
export const lawnCycle = `
fn lawnCycle(day: f32) -> vec2f {
  let heat = clamp(0.5 + 0.5*cos(0.017202*(day - 48.0)), 0.0, 1.0);
  return vec2f(heat, heat*heat*sqrt(heat));
}
`

// Leaf cover, autumn colour, new leaves and the midsummer flowering
// pulse. Use the same cycle for shoots, sun silhouettes and distant stands.
export const canopyCycle = `
fn canopyCycle(day: f32) -> vec4f {
  let opening = smoothstep(252.0, 291.0, day);
  let leaf = 1.0 - smoothstep(136.0, 169.0, day) + opening;
  let turn = smoothstep(103.0, 134.0, day)*(1.0 - smoothstep(172.0, 212.0, day));
  let flush = opening * (1.0 - smoothstep(289.0, 330.0, day));
  let date = day + (9.0 + 182.5);
  let midsummer = abs(date - floor(date/365.0)*365.0 - 182.5);
  return vec4f(leaf, turn, flush, 1.0 - smoothstep(5.0, 27.0, midsummer));
}
`

export const treeCalendar = `
${canopyCycle}
// Quantise after the world transform. One tree sampled from adjacent
// survey tiles has one calendar, shifted by up to a fortnight.
fn treePhase(worldRoot: vec2f) -> f32 {
  let cell = floor(worldRoot*2.0 + vec2f(0.5));
  return fract(dot(fract(cell*vec2f(0.1031, 0.11369)), vec2f(6.731, 8.731)));
}

fn treeCycle(worldRoot: vec2f) -> vec4f {
  return canopyCycle(scene.canopyDay + 26.0*(treePhase(worldRoot) - 0.5));
}
`
