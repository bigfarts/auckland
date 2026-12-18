// All dimensions are fractions of a facade bay. Pixel widths remain
// in bay units so the same filters apply on towers and weatherboards.
export const cityGlazing = `
fn randomPane(uv: vec2f) -> f32 {
  var h = fract(uv.xyx*0.1031);
  h += vec3f(dot(h, h.yzx + vec3f(33.33)));
  return fract((h.x + h.y)*h.z);
}

// Smooth, aperiodic variation for worn panels and roofing.
fn variation(p: vec2f) -> f32 {
  let a = floor(p);
  let f = fract(p);
  let b = f*f*(vec2f(3.0) - 2.0*f);
  return mix(
    mix(randomPane(a), randomPane(a + vec2f(1, 0)), b.x),
    mix(randomPane(a + vec2f(0, 1)), randomPane(a + vec2f(1)), b.x), b.y);
}

// Integrate a repeating interval over a pixel footprint. The upper
// storeys should keep reflecting the sky even at subpixel bay widths.
fn stripeArea(p: vec2f, width: vec2f) -> vec2f {
  return floor(p)*width + min(fract(p), width);
}

fn integratedBand(x: vec2f, width: vec2f, px: vec2f) -> vec2f {
  let integral = stripeArea(x + 0.5*px, width) - stripeArea(x - 0.5*px, width);
  return clamp(integral/px, vec2f(0), vec2f(1));
}

fn coverage(pane: vec2f, width: vec2f, centre: vec2f, px: vec2f) -> vec2f {
  return integratedBand(pane - centre + 0.5*width, width, px);
}

// Fold the constant offset on stock metal trims before it is added
// to the bay index. Otherwise a thin handrail can drift by one ulp.
fn fixedTrim(pane: vec2f, width: vec2f, centre: vec2f, px: vec2f) -> vec2f {
  return integratedBand(pane + (0.5*width - centre), width, px);
}

struct Bays {
  form: f32,
  curtain: bool,
  apartment: bool,
  domestic: bool,
  classic: bool,
  px: vec2f,
  edgePixels: vec2f,
  widthKey: f32,
  heightKey: f32,
  size: vec2f,
  centre: f32,
  glass: f32,
  row: f32,
  room: f32,
  cell: f32,
  stack: f32,
  rowDetail: f32,
  roomDetail: f32,
  rowVariation: f32,
}

fn baySize(form: f32, width: f32, height: f32) -> vec2f {
  if (form < 2.0) {
    let depth = select(0.574 + 0.145*height, 0.711 + 0.147*height, form < 0.5);
    return vec2f(0.932 + 0.037*width, depth);
  }
  if (form == 2.0) { return vec2f(0.893 + 0.073*width, 0.469 + 0.213*height); }
  if (form == 3.0) { return vec2f(0.647 + 0.189*width, 0.746 + 0.144*height); }
  if (form == 4.0 || form == 8.0) { return vec2f(0.528 + 0.063*width, 0.592 + 0.088*height); }
  if (form == 5.0) { return vec2f(0.822 + 0.093*width, 0.743 + 0.042*height); }
  if (form == 6.0) { return vec2f(0.633 + 0.101*width, 0.504 + 0.074*height); }
  if (form == 7.0) { return vec2f(0.837, 0.214); }
  if (form >= 11.0 && form < 16.0) {
    let timber = form == 11.0 || form == 13.0;
    return vec2f(select(0.624, 0.431, timber), 0.488);
  }
  return vec2f(0.92, 0.604);
}

fn bayCentre(form: f32) -> f32 {
  if (form < 0.5) { return 0.531; }
  if (form == 5.0) { return 0.463; }
  if (form == 6.0) { return 0.538; }
  if (form == 7.0) { return 0.726; }
  if (form >= 11.0 && form < 16.0) { return 0.489; }
  return 0.529;
}

fn cityBays(face: City, form: f32) -> Bays {
  var b: Bays;
  b.form = form;
  b.curtain = form < 2.0;
  b.apartment = form == 5.0 || form == 6.0;
  b.domestic = form >= 11.0 && form < 16.0;
  b.classic = form == 4.0 || form == 8.0;
  b.px = clamp(fwidth(face.pane), vec2f(0.0006), vec2f(32));
  b.edgePixels = max(fwidth(face.edge), vec2f(0.000001));

  // Solid piers, balcony widths and spandrel depths vary between
  // buildings. Keep their integrated area on long lenses.
  let salt = face.salt;
  b.widthKey = fract(3.173*salt + 0.313);
  b.heightKey = fract(7.587*salt + 0.241);
  b.size = baySize(form, b.widthKey, b.heightKey);
  b.centre = bayCentre(form);
  let window = coverage(face.pane, b.size, vec2f(0.5, b.centre), b.px);
  b.glass = select(window.x*window.y, 0.0, form == 10.0 || form == 14.0);

  b.row = randomPane(vec2f(floor(face.pane.y), salt));
  b.cell = randomPane(floor(face.pane*vec2f(0.433, 0.999)) + vec2f(salt));
  let room = randomPane(floor(face.pane) + vec2f(salt));
  b.roomDetail = 1.0 - smoothstep(0.386, 1.71, max(b.px.x, b.px.y));
  b.rowDetail = 1.0 - smoothstep(0.442, 1.914, b.px.y);
  b.room = mix(0.52, room, b.roomDetail);
  b.rowVariation = (b.row - 0.5)*b.rowDetail;
  let vertical = randomPane(vec2f(floor(face.pane.x*0.311), salt)) - 0.5;
  b.stack = vertical*(1.0 - smoothstep(0.77, 3.14, b.px.x));
  return b;
}

// Average over a tenancy, rather than each narrow mullioned window.
// One pixel can span several bays and still show one brightly lit
// tenant and a dark floor immediately above it.
fn exteriorLamp(face: City, b: Bays, angle: f32) -> vec3f {
  let office = b.form < 5.0 || b.form == 8.0;
  let key = face.tenancyKey;
  let nearSize = max(b.px.x, b.px.y);
  if (!office && !b.apartment) { return tenancy(b.form, key, face.pane, nearSize); }
  let rangeMix = smoothstep(415.0, 1960.0, face.range);
  let storeys = select(b.px.y/b.edgePixels.y, max(3.0, face.pane.y), face.edge.y < 0.0);
  let levels = smoothstep(2.4, 8.0, storeys);
  let tower = smoothstep(7.0, 22.0, storeys);
  let cluster = tenantRandom(vec2f(12.73, key + 0.22));
  let width = select(2.0, 2.0 + floor(5.0*cluster), office);
  let occupiedSize = max(b.px.y*0.699, b.px.x/width);
  let footprint = mix(nearSize, occupiedSize, smoothstep(228.0, 818.0, face.range));
  let lamp = tenancy(b.form, key, face.pane, footprint);

  // Offices use cooler fluorescent or LED strips. Apartments vary
  // more from room to room and have a warmer, dimmer shared lobby.
  let lens = tenantRandom(vec2f(key + 3.61, 27.43));
  let profile = tenantRandom(vec2f(key + 8.17, floor(face.pane.y) + 7.19));
  let visible = lamp*scene.sceneGrade;
  let hot = max(visible.r, max(visible.g, visible.b));
  let cool = rangeMix*select(0.218*lens, 0.51 + 0.437*lens, office);
  let tint = smoothstep(0.204, 0.86, 0.611*profile + 0.497*lens);
  let balance = mix(vec3f(1.0, 0.724, 0.463), vec3f(0.524, 0.864, 1.142), tint);
  let light = mix(visible, hot*balance, cool)/max(scene.sceneGrade, vec3f(0.009));
  let strip = select(0.523 + 0.481*profile, 0.447 + 0.733*profile + 0.218*lens, office);
  let strength = select(1.223 + 1.003*levels, 1.811 + 1.431*levels + 1.612*tower, office);
  var scale = mix(1.0, strength*(0.263 + strip), rangeMix);
  scale *= 1.0 - 0.236*smoothstep(0.634, 1.941, hot*scale);
  return light * scale * (1.0 - 0.224*angle);
}

struct PaneReflection {
  ray: vec3f,
  tilt: f32,
  env: vec3f,
  windows: f32,
  sky: f32,
}

fn paneReflection(face: City, light: CityLight, b: Bays) -> PaneReflection {
  // Small deviations of neighbouring insulated panes change the
  // reflected patch of sky. Most variation follows the floor stack,
  // leaving contiguous groups of windows at similar brightness.
  let n = light.normal;
  let y = light.altitude;
  let tangent = dot(face.place.xz, vec2f(-n.z, n.x));
  let sweep = sin(tangent*0.137 + face.salt*174.0 + y*0.027);
  let bow = (fract(face.pane.y) - 0.5)*b.roomDetail;
  var bend = sweep*0.0078 + sin(y*0.129 + face.salt*13.0)*0.0046;
  var tilt = (face.salt - 0.5)*0.076 + 0.048*b.rowVariation + 0.018*(b.room - 0.5) + 0.042*b.stack - 0.009*bow;
  // The slight curvature is shared by adjoining glazing modules.
  // The individual deviations belong to their seals and frames.
  bend += 0.013*(b.room - 0.5) + 0.021*b.stack;
  tilt += 0.012*sin(tangent*0.071 + face.salt*71.1 - y*0.022);
  var r: PaneReflection;
  r.tilt = tilt;
  r.ray = reflect(-light.eye, n) + vec3f(-n.z*bend, tilt + bend*0.391, n.x*bend);
  let blur = clamp(1.42 + 1.16*max(b.px.x, b.px.y) + face.salt*0.59, 1.69, 3.68);
  r.env = skyRadiance(r.ray, blur);
  r.sky = smoothstep(-0.041, 0.013, r.ray.y);
  if (light.central && !b.domestic) {
    // Trace the reflected skyline through the measured rooftop field.
    // Keep neighbouring glass, longer-range blue haze and the unoccluded
    // sky on the same radiance scale.
    let near = reflectedBlock(light, r.ray, 12.3);
    let lane = reflectedBlock(light, r.ray, 26.9);
    let road = reflectedBlock(light, r.ray, 49.8);
    let next = reflectedBlock(light, r.ray, 81.7);
    let far = reflectedBlock(light, r.ray, 128.9);
    let farWall = max(far.x*0.722, next.x*0.87);
    let wall = max(max(near.x, lane.x), max(road.x*0.94, farWall));
    let lit = max(max(near.y, lane.y), max(road.y, max(next.y, far.y)*0.76));
    let tint = mix(vec3f(0.187, 0.172, 0.151), vec3f(0.126, 0.193, 0.268), farWall);
    let reflected = tint*(0.402 + 0.81*lit)*(0.697 + 0.446*b.room + 0.673*b.rowVariation);
    r.env = mix(r.env, reflected, wall*0.986);
    r.windows = wall*(0.262 + lit);
    r.sky *= 1.0 - 0.981*wall;
  }
  return r;
}

fn litWindows(face: City, b: Bays, r: PaneReflection, fresnel: f32, closed: f32, base: vec3f) -> vec3f {
  let pane = face.pane;
  let strip = coverage(pane, vec2f(0.93, 0.112), vec2f(0.5, b.centre + 0.41*b.size.y), b.px).y;
  let clear = 1.0 - closed*0.63;
  let blindCut = coverage(pane, vec2f(0.546, 0.31), vec2f(0.31 + 0.41*b.room, 0.324), b.px);
  let desk = blindCut.x*blindCut.y;
  let occupancy = 0.387 + 0.363*b.room + 0.134*b.row;
  var depth = (occupancy*(1.0 - 0.417*desk) + strip*(0.537 + 1.14*b.stack))*clear;
  if (b.form == 9.0) { depth = 0.291 + 1.491*strip; }
  let shadeSide = fixedTrim(pane, vec2f(0.201, 0.691), vec2f(0.187, 0.38), b.px).x;
  let shadeOffice = select(0.116, 0.329, b.curtain || b.form == 2.0);
  var glazing = base + exteriorLamp(face, b, fresnel)*depth*(1.0 - shadeOffice*shadeSide);
  // Pick up artificial light only where the same skyline ray met
  // another facade.
  if (r.windows > 0.01 && b.form < 7.0) {
    let tile = floor(pane*vec2f(0.344, 1.39) + vec2f(r.tilt*11.0));
    let source = tenantRandom(tile + vec2f(11.42, 67.91));
    let area = mix(0.082, smoothstep(0.727, 0.997, source), b.rowDetail);
    let lights = mix(vec3f(0.151, 0.089, 0.042), vec3f(0.064, 0.129, 0.19), face.salt);
    glazing += luminous(lights*area*r.windows*(0.376 + 0.842*fresnel));
  }
  return glazing;
}

fn windowGlass(face: City, light: CityLight, b: Bays) -> vec3f {
  let r = paneReflection(face, light, b);
  let cosine = dot(light.normal, light.eye);
  let fresnel = pow(1.0 - clamp(cosine, 0.0, 1.0), 4.29);
  let surface = face.surface.rgb;
  var tint = mix(vec3f(0.072, 0.099, 0.123), vec3f(0.128, 0.172, 0.217), face.salt);
  if (b.curtain) {
    let dyed = clamp((surface.b - surface.r + 0.081)*1.47, 0.0, 1.0);
    tint = mix(vec3f(0.094, 0.129, 0.137), vec3f(0.054, 0.134, 0.216), dyed);
    tint *= vec3f(0.539) + surface / (0.163 + dot(surface, vec3f(0.584, 0.782, 0.48)));
  }
  let intensity = max(0.274, 0.758 + 0.322*b.room + 0.661*b.rowVariation + 0.545*b.stack)
    * select(0.648, 1.223, b.curtain);
  var glazing = r.env*(tint + vec3f(0.51, 0.54, 0.584)*fresnel)*intensity;

  // The deeply shaded spandrels stay opaque. The taller tilted panes
  // and light-coloured frames see the sky even near the horizon.
  let low = scene.twilightResponse*light.ambientLight;
  let rise = smoothstep(-0.024, 0.033, r.ray.y);
  let skyWindow = r.sky*rise*(0.34 + 0.751*b.heightKey);
  glazing *= 1.0 + low*skyWindow*select(0.612, 1.041, b.curtain);
  let street = low*(1.0 - r.sky)*select(0.796, 0.482, b.domestic);
  glazing += scene.diffuseFlux*tint*street*(0.077 + 0.537*b.room + 0.167*b.rowVariation);
  let closed = smoothstep(0.695, 0.909, b.cell)*(0.077 + 0.923*b.roomDetail);
  let blind = mix(vec3f(0.125, 0.111, 0.097), vec3f(0.177, 0.184, 0.176), b.heightKey);
  glazing += vec3f(0.002, 0.004, 0.006) + closed*blind*(0.104 + 0.427*light.sun);
  // A few rooms are occupied even in the middle of the day.
  let lamps = smoothstep(0.938, 0.998, b.cell)*smoothstep(0.19, 0.59, b.room);
  glazing += vec3f(0.083, 0.056, 0.032)*lamps*(1.0 - 0.71*light.sun)*b.roomDetail;
  let gloss = clamp(max(b.px.x, b.px.y)*0.487, 0.02, 0.96);
  let seen = light.openSun*r.sky*smoothstep(0.0, 0.2, dot(light.normal, scene.sunVector));
  glazing += sunnyPane(r.ray, cosine, gloss, seen)*select(0.848, 1.229, b.curtain);
  glazing *= 1.0 - 0.226*light.canyon;
  if (b.form == 9.0) { glazing = vec3f(0.009, 0.011, 0.013); }
  if (scene.nightLevel > 0.002 && b.glass > 0.001) {
    glazing = litWindows(face, b, r, fresnel, closed, glazing);
  }
  return glazing;
}
`
