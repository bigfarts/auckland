// Local frames and levels match campusWash in night-lamps-campus-wash.js.
// The Old Arts crown and octagon have separate uplighting. The warm white
// setting and after-hours dimming are representative.
export const campusProfiles = /* wgsl */ `
fn campusEvening() -> f32 {
  let t = (u.localHours + 18.0) % 24.0 - 18.0;
  return 1.0 - 0.647*smoothstep(-0.114, 0.986, t)*(1.0 - smoothstep(4.827, 5.768, t));
}

fn artsCrown(p: vec3f, n: vec3f) -> vec3f {
  let height = p.y + 56.21;
  let radius = length(p.xz);
  let outward = p.xz/max(0.01, radius);
  let radial = max(0.0, dot(outward, n.xz));
  let side = abs(dot(outward, vec2f(n.z, -n.x)));
  let relief = 0.106 + 0.731*radial + 0.179*side + 0.814*max(0.0, -n.y);

  // Four pairs of outer towers rise from the base. Keep the roof and
  // terraces dark between the floodlamps and screened glass.
  let sideWall = abs(p.xz);
  let across = max(sideWall.x, sideWall.y);
  let recess = min(sideWall.x, sideWall.y);
  let lift = height - 56.846;
  let perimeter = smoothstep(2.84, 3.47, radius)*(1.0 - smoothstep(6.98, 7.687, across));
  let lower = smoothstep(0.009, 0.592, lift)*(1.0 - smoothstep(7.488, 10.442, lift))*perimeter;
  let shaft = abs(recess - 3.713)/(0.869 + 0.123*max(0.0, lift));
  let corner = 0.637 + 0.496*exp(-shaft*shaft);
  var base = lower*corner*(0.414 + 0.168*smoothstep(2.1, 4.3, across))/(1.0 + 0.0197*lift*lift);

  // Leave a narrow return along the jambs of each recessed pointed light.
  let turret = abs(sideWall - vec2f(4.147, 4.159));
  let wall = vec2f(max(turret.x, turret.y), min(turret.x, turret.y));
  let recessDepth = dot(wall, vec2f(0.92388, 0.38268));
  let fromCentre = abs(dot(wall, vec2f(-0.38268, 0.92388)));
  var pane = 1.0 - smoothstep(0.026, 0.058, abs(recessDepth - 2.093));
  pane *= 1.0 - smoothstep(0.368, 0.416, fromCentre);
  pane *= smoothstep(58.266, 58.451, height)*(1.0 - smoothstep(61.602, 61.823, height + fromCentre));
  base *= 1.0 - 0.873*pane;

  // The faces glow separately. Raking light catches the raised limestone
  // fern tracery in front of the dark screens on the 3.479 m faces.
  let rise = height - 65.17;
  let d = abs(outward);
  let ridge = max(max(d.x, d.y), 0.707107*(d.x + d.y));
  var band = smoothstep(-0.831, 0.634, rise)*(1.0 - smoothstep(14.86, 19.04, rise));
  band *= smoothstep(2.462, 3.41, radius)*(1.0 - smoothstep(4.179, 4.817, radius));
  let ledge = 1.0 - smoothstep(0.143, 0.712, abs(rise - 12.271));
  let space = 0.686 + 0.36*smoothstep(0.918, 1.0, ridge);
  let face = radius*ridge;
  let inset = smoothstep(66.313, 66.677, height)*(1.0 - smoothstep(78.691, 79.231, height));
  let screen = mix(1.0, smoothstep(3.308, 3.534, face), 0.974*inset);
  let upper = band*space*(0.371 + 0.197*ledge)*screen/(1.0 + 0.0049*rise*rise);
  let spire = (1.0 - smoothstep(0.43, 1.41, radius))*smoothstep(14.921, 15.556, rise)
            * (1.0 - smoothstep(20.83, 21.83, rise));
  let ivory = vec3f(0.989, 0.855, 0.686);
  let limestone = mix(ivory, vec3f(0.861, 0.882, 0.914), 0.492*smoothstep(7.8, 13.4, lift));
  return limestone*(relief*(base + upper) + 0.071*spire)*campusEvening();
}

// Return from the two sconces reaches opposing parapets, stair nosings
// and the short recess behind the Gothic arch.
fn artsSteps(p: vec3f, n: vec3f) -> vec3f {
  let z = p.z + 3.721;
  let x = abs(p.x);
  let h = p.y + 46.046;
  let width = mix(1.628, 2.537, smoothstep(-0.429, 0.52, z));
  let side = 1.0 - smoothstep(width - 0.179, width + 0.151, x);
  let mouth = smoothstep(-1.271, -0.711, z)*(1.0 - smoothstep(5.19, 8.73, z));
  let ground = 47.43 - 1.194*smoothstep(4.161, 6.699, z);
  let tread = smoothstep(-0.29, -0.056, h - ground)*(1.0 - smoothstep(0.652, 1.578, h - ground));
  let spill = side*mouth*tread*(0.006 + 0.021*max(0.0, n.y) + 0.009*max(0.0, n.z));
  var wall = (1.0 - smoothstep(1.353, 2.986, x))*smoothstep(-1.276, -0.531, z);
  wall *= 1.0 - smoothstep(0.152, 1.619, z);
  let arch = wall*(1.0 - smoothstep(0.913, 2.44, abs(h - 49.529)));
  return vec3f(1, 0.746, 0.459)*(spill + 0.019*arch*(0.716 + 0.284*n.z));
}

// White timber around the pendant returns warm light to the pitched soffit.
fn houseSteps(p: vec3f, n: vec3f) -> vec3f {
  let x = abs(p.x);
  let h = p.y + 37.11;
  let side = 1.0 - smoothstep(2.073, 2.808, x);
  let wall = smoothstep(-4.331, -3.347, p.z);
  let top = 1.0 - smoothstep(42.387, 42.484, h + 0.1873*x);
  let porch = 1.0 - smoothstep(2.096, 2.477, p.z);
  let light = (0.061 + 0.073*max(0.0, -n.y))/(1.0 + 0.286*dot(p.xz, p.xz));
  let stepLight = 0.038*max(0.0, n.y)*(1.0 - smoothstep(2.222, 4.512, p.z));
  let door = 0.026*max(0.0, n.z)*(1.0 - smoothstep(-3.213, -1.974, p.z));
  return vec3f(1, 0.713, 0.423)*(porch*light + stepLight + door)*side*wall*top;
}

fn glennGap(p: vec2f, halfSize: vec2f) -> f32 {
  let a = max(abs(p) - halfSize, vec2f(0));
  return dot(a, a);
}

// Project the ceiling grid onto the polished floor along the reflected
// view ray. Broaden the lobe for distant sources and grazing views.
fn glennReflection(x: f32, z: f32, reach: f32, height: f32, reflected: vec3f) -> f32 {
  let farY = max(0.019, reflected.y - 0.481*reflected.z);
  let t = (3.601 + 0.481*reach - height)/farY;
  if t <= 0.0 || t >= 26.0 { return 0.0; }
  let hit = vec2f(x, z) + t*reflected.xz;
  let pitch = vec2f(3.078, 2.411);
  let at = hit - vec2f(-10.77, 18.2) + 0.5*pitch;
  let q = at - floor(at/pitch)*pitch - 0.5*pitch;
  let width = 0.083 + 0.033*t;
  let beam = exp(-dot(q, q)/(width*width));
  var inside = smoothstep(17.636, 18.187, hit.y)*(1.0 - smoothstep(33.198, 34.238, hit.y));
  inside *= smoothstep(-0.33, 0.81, min(hit.x + 12.25 - 0.699*(hit.y - 17.18),
                                         24.33 - hit.x - 0.482*(hit.y - 17.18)));
  return 0.294*beam*inside*(1.0 - smoothstep(13.0, 26.0, t));
}

// Office, atrium and entrances have independent glazing. The ceiling grid
// acts as a large source clipped by the angled margins of the atrium roof.
fn glennCourt(p: vec3f, n: vec3f, ray: vec3f) -> vec3f {
  let x = p.x + 6.0;
  let z = p.z + 11.0;
  let y = p.y + 29.287;
  let reach = z - 17.18;
  let height = y - 29.68;
  let rise = clamp(reach, 0.0, 16.95);
  let soffit = 33.66 + 0.481*rise;
  let edge = min(x + 12.25 - 0.699*rise, 24.33 - x - 0.482*rise);
  let back = 10.66 - length(vec2f(x - 7.62, max(0.0, z - 27.14)));
  let side = mix(edge, back, smoothstep(30.72, 35.267, z));
  let interior = smoothstep(-0.61, 0.72, side)*smoothstep(-0.26, 0.964, reach);
  let opening = smoothstep(-5.876, 0.144, side);
  let interiorTop = 1.0 - smoothstep(0.192, 0.667, y - soffit);
  let up = max(0.0, n.y);
  let down = max(0.0, -n.y);
  let pupil = 1.0 - smoothstep(0.154, 1.336, abs(y - soffit));
  let dz = bayDistance(reach + 0.185, 2.411);
  let dx = bayDistance(x + 12.309, 3.078);
  let cell = exp(-0.589*(dx*dx + dz*dz));
  let rafter = (0.057 + 0.051*cell)*pupil*(1.0 - 0.813*up);
  var floorLight = (0.338 + 0.117*cell)*up*(1.0 - 0.955*pupil);
  var lining = (0.159 + 0.028*down)*(1.0 - 0.836*up);
  lining *= 1.0 + 0.472*(1.0 - smoothstep(2.23, 4.16, height));
  if height < 0.184 && interior > 0.0 && up > 0.89 {
    // Broad contact below the reception desk, pounamu and benches.
    var sq = glennGap(vec2f(x - 7.54, z - 31.06), vec2f(4.23, 0.612));
    sq = min(sq, glennGap(vec2f(x - 4.995, z - 20.365), vec2f(0.876, 0.493)));
    sq = min(sq, glennGap(vec2f(abs(x - 5.815) - 10.445, z - 22.237), vec2f(1.44, 0.387)));
    let seal = 1.0 - 0.674*exp(-3.143*sq);
    let sideShade = smoothstep(0.064, 1.463, side);
    floorLight *= seal*(0.54 + 0.46*sideShade);
    floorLight += seal*glennReflection(x, z, reach, height, reflect(ray, n));
  }

  let insideLight = (lining + floorLight + rafter)*interior*interiorTop;
  let span = max(0.0, -reach);
  let doors = min(abs(x - 1.38), abs(x - 8.62));
  let entry = (0.203 + 0.137*exp(-0.16*doors*doors))/(1.0 + 0.124*span*span);
  var foyer = entry*(0.508 + 0.459*up + 0.113*down)*opening*(1.0 - interior);
  foyer *= smoothstep(-9.839, -2.317, reach)*(1.0 - smoothstep(3.571, 4.676, height));
  foyer *= 1.0 - smoothstep(0.221, 1.857, reach);

  // Weak return from ribbon glazing and a continuous cool strip below the lawn.
  let wing = 1.0 - smoothstep(2.84, 10.493, abs(abs(x - 5.3) - 21.2));
  var office = 0.047*wing*(0.481 + 0.519*up)*smoothstep(-6.73, 3.924, z);
  office *= 1.0 - smoothstep(18.27, 23.81, z);
  office *= 1.0 - smoothstep(4.184, 5.473, height);
  var paving = smoothstep(-15.737, -7.187, z)*(1.0 - smoothstep(12.184, 16.721, z));
  paving *= 1.0 - smoothstep(0.774, 3.672, height);
  paving *= 1.0 - smoothstep(20.741, 28.987, abs(x - 6.0));
  let outcrop = abs(vec2f(x - 0.4, z + 0.035)) - vec2f(7.28, 10.905);
  let seam = length(max(outcrop, vec2f(0)));
  var hem = smoothstep(-0.076, 0.044, max(outcrop.x, outcrop.y));
  hem *= 1.0 - smoothstep(0.316, 0.463, height);
  let strip = 0.108*hem/(1.0 + 3.97*seam*seam);
  let closing = campusEvening();
  var bounce = vec3f(1, 0.978, 0.911)*(insideLight + foyer)*(0.337 + 0.663*closing);
  bounce += vec3f(0.629, 0.757, 1)*(office*closing + strip);
  bounce += vec3f(0.931, 0.968, 1)*(0.009 + 0.024*up)*paving*closing;
  return bounce*smoothstep(-0.336, -0.058, height);
}

// Ground-floor glazing on Grafton Road and the smaller Wynyard entrance.
// Each opening faces down its own ramp or stair flight.
fn glennApron(p: vec3f, n: vec3f, smallDoor: bool) -> vec3f {
  let f = p.z + select(5.284, 5.903, smallDoor);
  let span = select(8.45, 3.25, smallDoor);
  let x = p.x + select(8.15, 6.594, smallDoor);
  let gap = max(0.0, abs(x) - span);
  let distance2 = gap*gap + f*f;
  var window = smoothstep(-0.227, 0.373, f)*(1.0 - smoothstep(6.917, 9.807, f));
  window *= 1.0 - smoothstep(span - 0.114, span + 3.041, abs(x));
  let soffit = select(vec2f(4.977, 6.23), vec2f(3.38, 4.14), smallDoor);
  window *= 1.0 - smoothstep(soffit.x, soffit.y, p.y);
  let direction = 0.231 + 0.386*max(0.0, -n.z) + 0.812*max(0.0, n.y);
  let spill = select(0.203, 0.254, smallDoor)*direction*window/(1.0 + 0.102*distance2);
  var panes = (1.0 - smoothstep(0.019, 0.352, abs(f)))*max(0.0, n.z);
  panes *= 1.0 - smoothstep(span - 0.229, span + 0.119, abs(x));
  let top = select(vec2f(5.636, 5.882), vec2f(3.43, 3.71), smallDoor);
  panes *= smoothstep(0.396, 0.879, p.y)*(1.0 - smoothstep(top.x, top.y, p.y));
  let along = x - select(8.616, 3.817, smallDoor);
  let end = select(vec2f(14.16, 17.954), vec2f(11.023, 14.218), smallDoor);
  var stepLight = smoothstep(-1.387, 3.716, along)*(1.0 - smoothstep(end.x, end.y, along));
  stepLight *= smoothstep(-0.17, 0.388, f)*(1.0 - smoothstep(11.304, 12.127, f));
  let ramp = select(0.589 + 0.403*along, 0.577 + 0.389*along, smallDoor);
  let tread = 1.0 - smoothstep(0.519, 1.921, abs(p.y - ramp));
  let rail = 0.238 + 0.531*max(0.0, n.y) + 0.429*max(0.0, -n.x);
  let landing = 1.0 - smoothstep(9.55, 11.096, p.y);
  let bounce = stepLight*(0.042*rail*tread + 0.009*landing);
  let occupancy = 0.49 + 0.51*campusEvening();
  let tint = select(vec3f(1, 0.839, 0.627), vec3f(0.71, 0.822, 1), smallDoor);
  return vec3f(1, 0.921, 0.694)*(spill + 0.093*panes)*occupancy + tint*bounce;
}

fn chevronLight(p: vec3f, n: vec3f) -> vec3f {
  let h = p.y - 4.654;
  if h < 0.0 {
    let offset = vec2f(0.94*(p.x + 1.728 + 0.364*h), p.z);
    let support = 1.0 - smoothstep(0.356, 0.43, length(offset));
    let foot = (1.0 - smoothstep(0.218, 1.064, length(offset)))*max(0.0, n.y);
    let ground = foot*(1.0 - smoothstep(-4.139, -3.976, h));
    return vec3f(1, 0.786, 0.608)*(0.029*ground + support*(0.063 + 0.092*exp(1.69*h)))*campusEvening();
  }
  // Axis and height of the sloping upper leg in night-lamps-chevron.js.
  let offset = vec2f(0.937*(p.x + 1.728 - 0.373*h), p.z);
  let radial = length(offset);
  let steel = (1.0 - smoothstep(0.36, 0.389, radial))*smoothstep(0.109, 0.164, radial);
  let side = 0.87 + 0.13*abs(n.x);
  let hot = exp(-1.32*max(0.0, h));
  let fade = saturate(h/9.469);
  var rose = mix(vec3f(1, 0.278, 0.198), vec3f(1, 0.68, 0.297), hot);
  rose += vec3f(0, 0.062, 0.116)*fade;
  return rose*steel*side*(0.451 + 0.324*hot)*(1.0 - 0.23*fade)*smoothstep(-0.054, 0.049, h)*campusEvening();
}
`
