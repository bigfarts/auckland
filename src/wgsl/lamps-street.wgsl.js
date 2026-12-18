// Measured light washes on the Capitol, Freyberg Place and O'Connell.
// The volumes follow the same local axes and NZVD datum as their meshes.
const theatre = /* wgsl */ `
fn festoonWash(p: vec3f, n: vec3f) -> vec3f {
  // Integrate the angular width of all eleven rows. Preserve the broad
  // penumbra and colour spread without tracing 198 individual bulbs.
  let reach = vec2f(0.5*1.558*11.0, 0.5*21.39*0.835*18.0/17.0);
  let a = reach - p.xz;
  let b = reach + p.xz;
  let h = 57.35 - 49.318 - p.y;
  let width = 0.5*(a*inverseSqrt(a*a + vec2f(h*h)) + b*inverseSqrt(b*b + vec2f(h*h)));
  let side = 1.0 - smoothstep(12.146, 15.129, abs(p.x));
  let road = 1.0 - smoothstep(7.339, 9.239, abs(p.z));
  let ground = 1.0 - smoothstep(51.488, 52.981, p.y + 49.318);
  let normal = smoothstep(0.109, 0.937, n.y);
  let violet = vec3f(0.467, 0.128, 0.927);
  var glow = mix(vec3f(1, 0.069, 0.143), violet, smoothstep(-9.512, 0.368, p.x));
  glow = mix(glow, vec3f(0.154, 0.309, 1), smoothstep(-1.27, 6.103, p.x));
  return glow*(0.046*side*road*ground*normal*width.x*width.y);
}

fn theatreBand(x: f32, centre: f32, radius: f32, feather: f32) -> f32 {
  return 1.0 - smoothstep(radius - feather, radius + feather, abs(x - centre));
}

fn capitolWash(p: vec3f, n: vec3f) -> vec3f {
  // The cinema occupies two survey polygons. The marquee and recessed
  // ticket doors have a common centre, offset from the whole frontage.
  const halfSpan = 11.486;
  const canopy = 3.698;
  const doorway = -1.919;
  let x = abs(p.x);
  let y = p.y + 49.61;
  let z = p.z;
  let boundary = abs(p.x - 0.14);
  let up = max(0.0, n.y);
  let down = max(0.0, -n.y);
  let front = max(0.0, n.z);
  let wing = abs(n.x);
  let blue = vec3f(0.006, 0.009, 1);
  let red = vec3f(1, 0.004, 0.011);
  let centre = 1.0 - smoothstep(canopy - 0.093, canopy + 0.143, x);
  if z < -0.25 && y > 53.349 && boundary > halfSpan - 0.21 {
    let side = theatreBand(boundary, halfSpan, 0.158, 0.051)*max(0.0, sign(p.x)*n.x);
    let bay = theatreBand(z, -1.487, 1.886, 0.718)*theatreBand(y, 57.921, 4.177, 0.66);
    let cone = length(vec2f((z + 1.328)/0.881, (y - 55.63)/2.931));
    return blue*bay*side*(0.081 + 0.414*exp(-cone*cone));
  }
  let face = 1.0 - smoothstep(0.743, 1.19, z);
  let wall = smoothstep(-0.619, -0.243, z)*face;
  let rim = 1.0 - smoothstep(halfSpan + 0.038, halfSpan + 0.226, boundary);
  let soffit = mix(53.191, 53.832, centre);
  if y < soffit + 0.339 {
    // The shop and house lamps have different colours and throws. Carry
    // light from the recessed doors all the way to the kerb.
    let entrance = smoothstep(doorway - 0.226, doorway + 0.044, z);
    let depth = smoothstep(-0.283, 0.125, z);
    let beyond = 1.0 - smoothstep(2.399, 6.734, z);
    let ground = up*(1.0 - smoothstep(50.269, 51.412, y));
    let trim = theatreBand(y, soffit - 0.087, 0.233, 0.193);
    let rear = theatreBand(z, doorway, 0.357, 0.209);
    let doors = 1.0 - smoothstep(1.691, 3.007, x);
    let warm = (0.111*front*rear + 0.122*ground*exp(-0.21*(z + 1.732)*(z + 1.732)))*doors;
    let wash = trim*(0.246*down + 0.054*front) + 0.102*(front + 0.739*wing) + 0.088*ground*beyond;
    let washDepth = 1.0 - smoothstep(3.361, 3.794, z);
    let rose = mix(vec3f(0.911, 0.128, 0.273), vec3f(0.271, 0.174, 1), smoothstep(-2.821, 2.07, p.x));
    let lobby = rose*wash*max(washDepth, ground*beyond) + vec3f(1, 0.519, 0.227)*warm;
    var shops = vec3f(1, 0.741, 0.457)*(0.033*front + 0.061*down*trim + 0.042*ground*beyond);
    shops *= max(1.0 - smoothstep(2.91, 3.357, z), ground*beyond);
    let spread = 0.121 + 2.179*saturate((53.751 - y)/3.48);
    let penumbra = 1.0 - smoothstep(canopy - spread, canopy + spread, x);
    let outer = mix(rim, 1.0 - smoothstep(9.33, 11.501, x), ground);
    return outer*mix(shops*depth, lobby*entrance, penumbra);
  }
  if wall*rim < 0.001 { return vec3f(0); }

  // The openings are inset behind the limestone. Gate the wash at
  // the reveals, including the two narrow slit windows.
  var aperture = theatreBand(x, 5.6835, 0.9795, 0.092)*theatreBand(y, 56.4315, 1.6075, 0.112);
  let clerestory = theatreBand(x, 5.7925, 1.9515, 0.086)*theatreBand(y, 60.59, 0.602, 0.067);
  aperture += clerestory;
  aperture += theatreBand(x, 9.832, 0.208, 0.071)
            * (theatreBand(y, 56.3795, 1.5165, 0.099) + theatreBand(y, 60.505, 0.557, 0.066));
  aperture += theatreBand(x, 2.947, 0.134, 0.049)*theatreBand(y, 56.368, 1.218, 0.091);
  let h = max(0.0, y - 53.689);
  let axis = min(min(abs(x - 1.328), abs(x - 3.962)), min(abs(x - 7.179), abs(x - 10.381)));
  let spread = 0.647 + 0.145*h;
  let shaft = exp(-axis*axis/(spread*spread))/(1.0 + 0.052*h*h);
  let base = 0.072 + 1.124*shaft + 0.233/(1.0 + 0.139*h*h);
  let frieze = theatreBand(y, 58.93, 0.572, 0.146)*theatreBand(x, 0.0, 4.01, 0.172);
  let upper = theatreBand(y, 61.127, 1.226, 0.319)*theatreBand(x, 0.0, 3.884, 1.234);
  let crown = theatreBand(y, 62.91, 0.623, 0.161)*theatreBand(x, 0.0, 4.206, 0.461);
  let beam = (0.891 + 0.192*sin(1.329*x))*upper;
  let cornice = theatreBand(y, 61.883, 0.127, 0.206);
  let edge = theatreBand(y, 63.842, 0.213, 0.268);
  let side = 0.047 + 0.813*front + 0.629*down + 0.167*wing;
  let cool = base*(1.0 - 0.61*frieze)*(1.0 - 0.969*upper)*(1.0 - 0.76*crown);
  let ruby = 0.061*crown + 0.924*beam + 0.362*cornice*upper;
  let light = blue*cool + red*ruby + vec3f(0.173, 0.011, 0.098)*edge;

  // Overlap the warm northern rooms and red cornice in the upper panes.
  let room = theatreBand(p.x, -5.748, 1.296, 0.782);
  let turn = theatreBand(p.x, 6.981, 0.611, 0.684);
  let spill = theatreBand(y, 60.396, 0.543, 0.673);
  let inside = vec3f(0.512, 0.057, 0.056)*room + vec3f(0.723, 0.005, 0.059)*turn;
  var glazing = (red*(0.104 + 0.261*upper) + inside*spill + vec3f(0.029, 0.005, 0.021))*clerestory;
  glazing += blue*(0.086 - 0.036*clerestory)*aperture;
  return wall*rim*side*(light*(1.0 - 0.829*saturate(aperture)) + glazing);
}
`

// Cosine-weighted diffuse return and reflection of three co-planar
// fittings. The honed tile finish broadens the reflected lobe.
export const indoorOptics = /* wgsl */ `
fn fittingRow(x: f32, h: f32, z: vec3f, n: vec3f, reflected: vec3f, radius: f32, count: i32) -> vec2f {
  let inverseR = inverseSqrt(z*z + vec3f(x*x + h*h + radius*radius));
  let cosine = max(vec3f(0), h*inverseR);
  let facing = max(vec3f(0), (vec3f(x*n.x + h*n.y) + z*n.z)*inverseR);
  var flux = facing*cosine*cosine*inverseR*inverseR;
  if count < 3 { flux.z = 0.0; }
  if count < 2 { flux.y = 0.0; }
  let alignment = (vec3f(x*reflected.x + h*reflected.y) + z*reflected.z)*inverseR;
  let lobe = vec3f(1)/(vec3f(1) + max(vec3f(0), vec3f(1) - alignment)*163.0);
  return vec2f(dot(flux, vec3f(1)), dot(flux, lobe*lobe));
}
`

// The hall has four rows of fittings. All five bays cross the portico,
// with only the centre three continuing over the community room.
export const hallProfile = indoorOptics + /* wgsl */ `
fn melvilleLight(p: vec3f, n: vec3f, incident: vec3f) -> vec3f {
  let x = abs(p.x + 17.102);
  let side = mix(6.358, 8.496, smoothstep(-2.771, -2.435, p.z));
  let lip = smoothstep(2.472, 4.764, p.z);
  var mask = 1.0 - smoothstep(side - 0.016, side + 0.179 + lip*1.796, x);
  mask *= smoothstep(-8.937, -8.621, p.z)*(1.0 - smoothstep(3.603, 7.814, p.z));
  mask *= smoothstep(12.414, 12.776, p.y)*(1.0 - smoothstep(16.24, 16.408, p.y));
  if mask < 0.001 { return vec3f(0); }
  let reflected = reflect(incident, n).zyx;
  let h = 16.213 - p.y;
  let left = vec3f(-24.519, -21.342, -17.102) - vec3f(p.x);
  let right = vec3f(-12.862, -9.689, -9.689) - vec3f(p.x);
  let centre = vec3f(-21.342, -17.102, -12.862) - vec3f(p.x);
  let front = fittingRow( 1.667 - p.z, h, left, n.zyx, reflected, 0.147, 3)
            + fittingRow( 1.667 - p.z, h, right, n.zyx, reflected, 0.147, 2)
            + fittingRow(-1.396 - p.z, h, left, n.zyx, reflected, 0.147, 3)
            + fittingRow(-1.396 - p.z, h, right, n.zyx, reflected, 0.147, 2);
  let rear = fittingRow(-4.654 - p.z, h, centre, n.zyx, reflected, 0.147, 3)
           + fittingRow(-7.231 - p.z, h, centre, n.zyx, reflected, 0.147, 3);

  // Only the direct path extends beyond the colonnade to the granite.
  let room = 1.0 - smoothstep(-4.217, -1.684, p.z);
  let bounce = 0.081 + 0.097*room + 0.062*max(0.0, -n.y);
  let white = vec3f(1, 0.96, 0.883);
  let warm = vec3f(1, 0.936, 0.819);
  let body = mix(white, warm, room)*bounce*(1.0 - lip);
  let direct = white*(0.862*front.x + 0.19*front.y) + warm*(1.036*rear.x + 0.237*rear.y);
  return mask*(body + min(vec3f(0.62), direct));
}
`

const freyberg = hallProfile + /* wgsl */ `
fn grassSpot(point: vec3f, n: vec3f) -> vec3f {
  let p = point - vec3f(0, 0.164, 0);
  let height = max(0.0, p.y);
  let radius = 0.154 + 0.82*height;
  let axis = p.xz - vec2f(0, 0.557*height);
  let cone = exp2(-1.27*dot(axis, axis)/(radius*radius));
  var edge = 1.0 - smoothstep(1.21, 1.583, abs(p.x));
  edge *= 1.0 - smoothstep(1.96, 2.86, abs(p.z));
  edge *= smoothstep(-0.116, 0.047, p.y)*(1.0 - smoothstep(1.883, 2.94, p.y));
  // Sedge blades transmit light as well as scattering the low-angle beam.
  let fade = 0.091 + dot(p, p);
  let response = 0.582 + 0.418*abs(dot(n, p))*inverseSqrt(fade);
  return vec3f(1, 0.754, 0.346)*(0.361*cone*edge*response/fade);
}

fn slotLight(point: vec3f, n: vec3f, incident: vec3f, span: f32, curb: bool) -> vec3f {
  // The angular width of a finite line diffuser falls smoothly beyond
  // its ends, including along the side of the tray.
  let end = span*0.5 - 1.057;
  let r = vec2f(end - point.x, end + point.x);
  let p = point - vec3f(0, 0.423, 0);
  let dist2 = dot(p.yz, p.yz) + 0.0099;
  let width = 0.5*dot(r, inverseSqrt(r*r + vec2f(dist2)));
  let nearest = vec3f(clamp(p.x, -end, end) - p.x, -p.y, -p.z);
  let inverseD = inverseSqrt(0.0037 + dot(nearest, nearest));
  let falloff = width*inverseD;
  let edge = 1.0 - smoothstep(0.787, 1.042, abs(p.x) - end);
  var mask = edge*(1.0 - smoothstep(0.763, 1.215, abs(p.z)));
  mask *= smoothstep(-0.381, -0.157, p.y)*(1.0 - smoothstep(0.697, 1.046, p.y));
  let lit = max(0.0, dot(n, nearest)*inverseD);
  if curb {
    // The projecting lip shields the paving and the top of the planter.
    let rim = 1.0 - smoothstep(0.031, 0.116, p.y);
    let ground = 1.0 - smoothstep(0.031, 0.184, p.z);
    var wall = 1.0 - smoothstep(0.091, 0.189, abs(p.z));
    wall *= max(0.0, -n.z)*(1.0 - smoothstep(0.27, 0.396, p.y));
    let wash = 0.104*wall + 0.45*rim*ground*(0.021 + 0.042*lit);
    return vec3f(1, 0.933, 0.766)*mask*falloff*wash;
  }
  // The first wet riser blocks the direct path onto the upper tray.
  let wet = 1.0 - smoothstep(0.019, 0.124, p.z);
  let tray = smoothstep(0.68, 0.982, n.y);
  let reflection = reflect(incident, n);
  let alignment = max(0.0, dot(reflection, nearest)*inverseD);
  var glint = alignment*alignment;
  glint *= glint;
  let forward = wet*tray*(0.009 + 0.051*glint*glint);
  let side = (0.014 + 0.057*lit)*(0.217 + 0.783*wet);
  return vec3f(0.789, 0.956, 1)*mask*falloff*(forward + side);
}

fn hallSpill(p: vec3f, n: vec3f, incident: vec3f) -> vec3f {
  return 0.872*melvilleLight(p + vec3f(-17.102, 12.363, 0), n, incident);
}
`

const oconnell = /* wgsl */ `
// Local offsets and surveyed lens heights above the 7.735 m NZVD
// O'Connell Street datum. Two adjacent washers can reach a single point.
const ionicLamps = array<vec2f, 4>(
  vec2f(-4.942, 1.214), vec2f(-2.715, 1.091), vec2f(2.715, 0.766), vec2f(4.942, 0.707)
);
const generalLamps = array<vec2f, 10>(
  vec2f(-16.2248, 0.785), vec2f(-12.6193, 0.730), vec2f(-9.0138, 0.611),
  vec2f(-5.4083, 0.600), vec2f(-1.8028, 0.564), vec2f(1.8028, 0.547),
  vec2f(5.4083, 0.599), vec2f(9.0138, 0.651), vec2f(12.6193, 0.715), vec2f(16.2248, 0.789)
);

// Soil lamps aim up the palm stems and light both sides of fine leaflets.
// Keep the lobe off the opposite wall of this narrow lane.
fn ocFronds(point: vec3f, n: vec3f) -> vec3f {
  let p = point - vec3f(0, 0.172, 0);
  let h = max(0.0, p.y);
  let tip = p.xz - vec2f(0, min(0.864, 0.434*h));
  let radius = 0.165 + 0.386*h;
  let cone = exp2(-1.576*dot(tip, tip)/(radius*radius));
  var mask = (1.0 - smoothstep(1.716, 2.303, abs(p.x)))*(1.0 - smoothstep(2.014, 2.615, abs(p.z)));
  mask *= smoothstep(-0.064, 0.031, p.y)*(1.0 - smoothstep(4.27, 5.914, h));
  let scatter = 0.291 + 0.709*abs(dot(n, p))*inverseSqrt(0.081 + dot(p, p));
  let direct = cone*scatter/(0.294 + 0.157*dot(p, p));
  let spill = 0.174*(1.0 - smoothstep(0.0, 0.988, length(p)));
  return vec3f(1, 0.702, 0.286)*mask*(0.861*direct + spill);
}

fn ocBeam(p: vec3f, n: vec3f, ray: vec3f, lamp: vec2f) -> f32 {
  let v = p - vec3f(lamp, 0.427);
  let h = max(v.y, 0.0);
  let cutoff = 1.0 - smoothstep(1.311, 2.093, abs(v.x));
  let width = 0.348 + 0.127*h;
  let cone = exp2(-1.46*v.x*v.x/(width*width));
  let broad = 1.0/(1.0 + 1.81*v.x*v.x);
  let fade = 1.0 - smoothstep(0.518, 1.354, p.z);
  let fall = 1.0/(0.749 + 0.183*h*h);
  let light = -v*inverseSqrt(max(0.005, dot(v, v)));
  let lit = max(0.0, dot(n, light));
  let bounce = 0.098*broad + 0.162*cone;
  let direct = fade*fall*(0.874*lit*cone + bounce);

  // Warm return in the first course of stone and the glass lens rim.
  let plane = smoothstep(0.34, 0.815, n.y)*(1.0 - smoothstep(0.031, 0.301, h));
  let radial = dot(v.xz, v.xz);
  let spec = max(0.0, dot(reflect(ray, n), light));
  let rim = plane*(0.083 + 0.831*pow(spec, 24.0))/(1.0 + 12.81*radial);
  return cutoff*smoothstep(-0.074, -0.009, v.y)*(direct*(1.0 - 0.74*plane) + rim);
}

fn ocLight(point: vec3f, n: vec3f, ray: vec3f, admin: bool) -> vec3f {
  let p = point + vec3f(0, 0, 1.95);
  var a: vec2f;
  var b: vec2f;
  if admin {
    let i = select(select(2, 1, p.x < ionicLamps[2].x), 0, p.x < ionicLamps[1].x);
    a = ionicLamps[i];
    b = ionicLamps[i + 1];
  } else {
    let i = i32(clamp(floor(p.x/3.60552 + 4.5), 0.0, 8.0));
    a = generalLamps[i];
    b = generalLamps[i + 1];
  }
  let beams = ocBeam(p, n, ray, a) + ocBeam(p, n, ray, b);
  let width = select(16.6918, 5.6351, admin);
  let side = 1.0 - smoothstep(width - 0.024, width + 0.055, abs(p.x));
  let mask = side*smoothstep(-0.148, -0.016, p.z)*(1.0 - smoothstep(1.392, 1.73, p.z));
  let front = max(n.z, 0.0);
  let y = p.y + 7.735;
  let top = select(18.98, 18.51, admin);
  let back = 1.0 - smoothstep(0.408, 0.947, p.z);
  let light = select(1.226, 1.034, admin);

  // Stone and the underside of the cornice return diffuse light. Keep
  // the recessed glass bays independent.
  var returnLight = select(0.017, 0.032, admin);
  returnLight *= back*(0.34 + 0.66*front)*(1.0 - smoothstep(13.47, 18.76, y));
  let led = select(vec3f(1, 0.69, 0.328), vec3f(1, 0.739, 0.343), admin);

  // A lit bay returns some light to the lane. Interpolate the grade under
  // adjacent washers to keep the lobe below the ground-floor sill.
  let t = saturate((p.x - a.x)/(b.x - a.x));
  let rise = p.y - mix(a.y, b.y, t);
  var street = smoothstep(-0.06, 0.39, p.z)*(1.0 - smoothstep(2.812, 4.462, p.z));
  street *= smoothstep(-0.368, -0.06, rise)*(1.0 - smoothstep(0.245, 1.417, rise));
  street *= 1.0 - smoothstep(width - 1.132, width, abs(p.x));
  let d = vec3f(p.x - select(b.x, a.x, t < 0.5), rise - 1.185, p.z);
  let src = vec3f(p.x - mix(a.x, b.x, smoothstep(0.31, 0.69, t)), d.yz);
  let fromWall = -src*inverseSqrt(0.138 + dot(src, src));
  let facing = max(0.0, dot(n, fromWall));
  let diffuse = (0.018 + 0.073*facing)/(1.0 + 0.225*dot(d, d));
  let sheen = pow(max(0.0, dot(reflect(ray, n), fromWall)), 11.0);
  let lane = street*(diffuse + 0.069*sheen);
  return led*(mask*(light*beams + returnLight)*(1.0 - smoothstep(top - 0.86, top, y)) + lane);
}
`

export const streetProfiles = theatre + freyberg + oconnell
