// Lamp emission is in scene-linear units. Cancel the camera's daylight
// attenuation for the lamp alone. Blinds and reflected daylight remain
// responsive to the sky.
export const lampExposure = `
fn luminous(source: vec3f) -> vec3f {
  return source*smoothstep(0.052, 0.836, scene.nightLevel)/max(scene.sceneGrade, vec3f(0.009));
}
`

export function skyLobe(binding) {
  return `
@group(1) @binding(${binding}) var weatherSky: texture_2d<f32>;
@group(1) @binding(${binding+1}) var weatherSkySampler: sampler;

fn exteriorSky(ray: vec3f, mip: f32) -> vec3f {
  let v = normalize(ray);
  let uv = vec2f(0.5 + atan2(v.z, v.x)*0.159154943, 0.5 + asin(clamp(v.y, -1.0, 1.0))*0.318309886);
  let skyRGB = textureSampleLevel(weatherSky, weatherSkySampler, uv, mip).rgb;
  return skyRGB/max(scene.sceneGrade, vec3f(0.009));
}
`
}

// Adjoining panes share a tenant and an occupation schedule. Source
// variation from the stable building key and bay, never the frame number.
// Integrate towards the mean illuminated area on the outermost skyline.
export const occupied = lampExposure + `
fn tenantRandom(a: vec2f) -> f32 {
  var f = fract(a.xyx*vec3f(0.13791, 0.11923, 0.10339));
  f += vec3f(dot(f, f.zxy + vec3f(33.33)));
  return fract((f.y + f.z)*f.x);
}

fn lampPalette(choice: f32, house: bool) -> vec3f {
  let amber = mix(vec3f(1.0, 0.382, 0.128), vec3f(1.0, 0.765, 0.512), smoothstep(0.03, 0.743, choice));
  let white = mix(vec3f(1.0, 0.893, 0.689), vec3f(0.779, 0.91, 1.0), smoothstep(0.523, 0.987, choice));
  let blend = smoothstep(select(0.197, 0.839, house), select(0.652, 0.993, house), choice);
  return mix(amber, white, blend);
}

fn tenancy(form: f32, key: f32, panes: vec2f, footprint: f32) -> vec3f {
  let shop = (form >= 16.0 && form < 25.0) || (form >= 26.0 && form < 32.0);
  let house = form == 5.0 || form == 6.0 || (form >= 11.0 && form < 16.0);
  let deck = form == 9.0;
  let shed = form == 7.0 || form == 25.0;
  let storey = max(0.0, floor(panes.y));
  let row = tenantRandom(vec2f(storey, key + 16.27));
  let cluster = tenantRandom(vec2f(12.73, key + 0.22));
  var width = 2.0 + floor(5.0*cluster);
  if (shop) { width = 96.0; }
  if (house) { width = select(2.0, 1.0, form > 10.0); }
  let grouping = floor((panes.x + floor(width*row))/width);
  let bay = vec2f(grouping + key*3.275, storey);
  let unit = tenantRandom(bay + vec2f(1.6));
  let value = tenantRandom(bay + vec2f(17.68));
  let choice = tenantRandom(bay + vec2f(8.83));

  // Wrap after the low-demand hours. Lights fade independently as
  // residents return, offices close and shops trade into the evening.
  let clock = scene.localHours + 20.0;
  let h = clock - floor(clock/24.0)*24.0 + 4.0;
  let breakfast = smoothstep(4.21, 7.71, h);
  let office = breakfast*(1.0 - smoothstep(17.65, 22.82, h));
  let trade = breakfast*(1.0 - smoothstep(19.37, 23.49, h));
  let evening = breakfast*(1.0 - smoothstep(21.21, 25.38, h));
  var chance = 0.121 + 0.383*office + 0.195*trade;
  var intensity = 0.368;
  if (house) {
    chance = 0.044 + 0.621*evening;
    intensity = 0.292;
  } else if (shop) {
    chance = 0.207 + 0.733*trade;
    intensity = 0.622;
  } else if (deck) {
    chance = 0.963;
    intensity = 0.063;
  } else if (shed) {
    chance = 0.093 + 0.416*office;
    intensity = 0.157;
  }

  // A weighted sum of two uniform samples has a trapezoidal density.
  // Invert its CDF to maintain the desired lit fraction at every hour.
  // Rooms on one office floor are more correlated than apartments.
  let mixRow = select(0.387, 0.187, house);
  let span = 1.0 - mixRow;
  let cutoff = 0.5*mixRow/span;
  var threshold = chance*span + 0.5*mixRow;
  if (chance < cutoff) {
    threshold = sqrt(2.0*chance*span*mixRow);
  } else if (chance > 1.0 - cutoff) {
    threshold = 1.0 - sqrt(2.0*(1.0 - chance)*span*mixRow);
  }
  let floorKey = mix(unit, row, mixRow);
  let on = 1.0 - smoothstep(threshold - 0.043, threshold + 0.029, floorKey);
  let detail = 1.0 - smoothstep(0.411, 1.711, footprint);
  let level = mix(chance*0.64, on, detail);
  intensity *= 0.561 + 0.976*value;
  var lamp = lampPalette(0.614*choice + 0.214*cluster + 0.172*row, house);
  if (deck) { lamp = vec3f(0.947, 0.829, 0.643); }
  return luminous(lamp*level*intensity);
}
`

// The four Old Arts dials have an opal minute band, a twelve-spoke
// inner ring and two enamel hands showing Auckland local time.
export const oldArtsDial = `
fn clockNeedle(p: vec2f, phase: f32, extent: f32, width: f32) -> f32 {
  let d = vec2f(sin(phase), cos(phase));
  let t = dot(d, p);
  let a = abs(dot(p, vec2f(d.y, -d.x)));
  let spear = max(0.0, 1.0 - abs(t/extent - 0.683)*5.3);
  let shaft = width*(1.0 - 0.516*clamp(t/extent, 0.0, 1.0) + 0.914*spear);
  return max(a - shaft, max(-t - 0.136, t - extent));
}

fn opalClock(p: vec2f, light: vec3f) -> vec3f {
  const tau = 6.28318531;
  let time = scene.localHours*tau;
  let minute = clockNeedle(p, time, 0.867, 0.032);
  let hour = clockNeedle(p, time/12.0, 0.574, 0.048);
  let r = length(p);
  let px = max(0.0015, 0.457*length(fwidth(p)));
  let angle = atan2(p.x, p.y + 0.00001)/tau;
  let phi = (fract(angle*12.0 + 0.5) - 0.5)*tau/12.0;
  let dial = r*vec2f(abs(sin(phi)), cos(phi));
  var stroke = min(min(min(minute, hour), r - 0.081), abs(r - 0.549) - 0.017);
  let marker = max(dial.x - 0.019, max(0.542 - dial.y, dial.y - 0.931));
  let diamond = dial.x*0.931 + abs(dial.y - 0.724)*0.64 - 0.061;
  stroke = min(min(stroke, marker), diamond);
  let tick = abs(fract(angle*60.0 + 0.5) - 0.5)*0.093;
  let bar = abs(r - 0.896) - 0.055;
  stroke = min(stroke, max(tick - 0.012, bar));
  stroke = min(stroke, min(abs(r - 0.852) - 0.012, select(0.019, -0.018, r > 0.956)));
  let coverage = 1.0 - smoothstep(-px, px, stroke);
  let rods = 0.161 + 0.219*smoothstep(0.777, 1.0, r);
  let opal = light*vec3f(0.864, 0.926, 0.994) + luminous(vec3f(0.398, 0.53, 0.676));
  let face = mix(opal, light*vec3f(0.021, 0.024, 0.032), mix(coverage, rods, smoothstep(0.041, 0.163, px)));
  return mix(face, light*0.122, smoothstep(0.967 - px, 1.0 + px, r));
}
`
