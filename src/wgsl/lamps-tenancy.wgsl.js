// Keep occupancy and colour stable between the glazing and its projected
// light. Only the surface shader compensates for the subsequent sky grade.
export const tenancy = /* wgsl */ `
fn tenantRandom(a: vec2f) -> f32 {
  var f = fract(a.xyx * vec3f(0.13791, 0.11923, 0.10339));
  f += vec3f(dot(f, f.zxy + vec3f(33.33)));
  return fract((f.y + f.z)*f.x);
}

fn lampPalette(choice: f32, house: bool) -> vec3f {
  let amber = mix(vec3f(1, 0.382, 0.128), vec3f(1, 0.765, 0.512), smoothstep(0.03, 0.743, choice));
  let white = mix(vec3f(1, 0.893, 0.689), vec3f(0.779, 0.91, 1), smoothstep(0.523, 0.987, choice));
  let limits = select(vec2f(0.197, 0.652), vec2f(0.839, 0.993), house);
  return mix(amber, white, smoothstep(limits.x, limits.y, choice));
}

// Adjoining windows share a tenant within one bay. Return linear emission
// before the night ramp, so the same function can be used on a facade.
fn tenancy(form: f32, key: f32, panes: vec2f, footprint: f32, hours: f32) -> vec3f {
  let shop = (form >= 16.0 && form < 25.0) || (form >= 26.0 && form < 32.0);
  let house = form == 5.0 || form == 6.0 || (form >= 11.0 && form < 16.0);
  let deck = form == 9.0;
  let shed = form == 7.0 || form == 25.0;
  let storey = max(0.0, floor(panes.y));
  let row = tenantRandom(vec2f(storey, key + 16.27));
  let cluster = tenantRandom(vec2f(12.73, key + 0.22));
  var width = 2.0 + floor(5.0*cluster);
  if shop { width = 96.0; }
  if house { width = select(2.0, 1.0, form > 10.0); }
  let grouping = floor((panes.x + floor(width*row))/width);
  let bay = vec2f(grouping + key*3.275, storey);
  let unit = tenantRandom(bay + vec2f(1.6));
  let value = tenantRandom(bay + vec2f(17.68));
  let choice = tenantRandom(bay + vec2f(8.83));

  // Roll the clock at 04:00 to keep late trading continuous at midnight.
  let h = (hours + 20.0) % 24.0 + 4.0;
  let breakfast = smoothstep(4.21, 7.71, h);
  let office = breakfast * (1.0 - smoothstep(17.65, 22.82, h));
  let trade = breakfast * (1.0 - smoothstep(19.37, 23.49, h));
  let evening = breakfast * (1.0 - smoothstep(21.21, 25.38, h));
  var chance = 0.121 + 0.383*office + 0.195*trade;
  var power = 0.368;
  if house {
    chance = 0.044 + 0.621*evening;
    power = 0.292;
  } else if shop {
    chance = 0.207 + 0.733*trade;
    power = 0.622;
  } else if deck {
    chance = 0.963;
    power = 0.063;
  } else if shed {
    chance = 0.093 + 0.416*office;
    power = 0.157;
  }

  // Invert the CDF of two weighted uniforms. Tenants on the same office
  // floor are more correlated than adjacent apartments.
  let mixRow = select(0.387, 0.187, house);
  let span = 1.0 - mixRow;
  let cutoff = 0.5*mixRow/span;
  var threshold = chance*span + 0.5*mixRow;
  if chance < cutoff {
    threshold = sqrt(2.0*chance*span*mixRow);
  } else if chance > 1.0 - cutoff {
    threshold = 1.0 - sqrt(2.0*(1.0 - chance)*span*mixRow);
  }
  let floorKey = mix(unit, row, mixRow);
  let on = 1.0 - smoothstep(threshold - 0.043, threshold + 0.029, floorKey);
  let detail = 1.0 - smoothstep(0.411, 1.711, footprint);
  let level = mix(chance*0.64, on, detail);
  let intensity = power * (0.561 + 0.976*value);
  let lamp = lampPalette(0.614*choice + 0.214*cluster + 0.172*row, house);
  return select(lamp, vec3f(0.947, 0.829, 0.643), deck) * level * intensity;
}
`
