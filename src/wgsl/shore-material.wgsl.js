// The ridge, walking surface, and detached rocks use the same mapped
// substrate, horizon, bedding projections and wet line.
export const fleckNoise = `
fn fleckHash(v: vec2f) -> f32 {
  var a = fract(v.xyx * vec3f(0.1031, 0.1030, 0.0973));
  a += vec3f(dot(a, a.yzx + vec3f(33.33)));
  return fract((a.x + a.y) * a.z);
}

fn flecks(v: vec2f) -> f32 {
  let a = floor(v);
  let f = fract(v);
  let weight = f*f*(vec2f(3.0) - 2.0*f);
  let low = mix(fleckHash(a), fleckHash(a + vec2f(1, 0)), weight.x);
  let high = mix(fleckHash(a + vec2f(0, 1)), fleckHash(a + vec2f(1)), weight.x);
  return mix(low, high, weight.y);
}
`

// Trace a short ray in the measured scan only in the near field.
// Each packed displacement plane has a separate range and grain scale.
function traceScan(steps) {
  if (!steps) return ''
  if (!Number.isInteger(steps) || steps < 1) throw new RangeError('Expected a positive shore relief step count')
  return `
  if (dot(ray, ray) > 1e-9) {
    const stepH = 1.0 / ${steps}.0;
    var h = 0.5;
    var last = 1.0;
    for (var i = 0; i < ${steps}; i++) {
      h -= stepH;
      let depth = textureSampleGrad(normalLayers, normalLayersSampler, uv + ray*h, 15, dx, dy).rgb;
      let delta = h + 0.5 - dot(plane, depth);
      if (delta <= 0.0) {
        h += stepH*clamp(-delta/max(0.0001, last - delta), 0.0, 1.0);
        break;
      }
      last = delta;
    }
    coord += ray*h;
  }
`
}

const material = `
struct Shore {
  matched: bool,
  colour: vec3f,
  weight: f32,
  albedo: vec3f,
  slope: vec3f,
  roughness: f32,
}

struct Beach {
  point: vec2f,
  height: f32,
  normal: vec3f,
  section: vec3f,
  tint: vec3f,
  eye: vec3f,
  distanceM: f32,
  close: f32,
  iron: f32,
  volcanic: f32,
  fold: f32,
  ripple: f32,
  shelf: f32,
  grain: f32,
  silt: f32,
  strand: f32,
  wet: f32,
  dry: f32,
  intertidal: f32,
}

struct Finish {
  colour: vec3f,
  slope: vec3f,
  gloss: f32,
}

const beachAxis = mat2x2f(0.807, -0.59, 0.59, 0.807);

// Sand changes from shell and quartz to iron-rich volcanic sand across
// the ridge between the open Tasman shore and the sheltered arms of
// the Kaipara and Manukau. Coordinates are in local NZTM metres.
fn tasmanSand(p: vec2f) -> f32 {
  var west = -51900.0 + 0.44615*(p.y + 48000.0);
  if (p.y > -35000.0) { west = -46100.0 + 0.535*(p.y + 35000.0); }
  if (p.y > -3000.0)  { west = -28980.0 + 0.2623*(p.y + 3000.0); }
  if (p.y > 9200.0)   { west = -25780.0 + 0.15555*(p.y - 9200.0); }
  if (p.y > 20000.0)  { west = -24100.0 + 2.35*(p.y - 20000.0); }
  if (p.y > 22000.0)  { west = -19400.0 + 0.3955*(p.y - 22000.0); }
  return 1.0 - smoothstep(1450.0, 2950.0, p.x - west);
}

fn saltLight(value: f32) -> f32 {
  return clamp(0.2 + 3.14*value*value, 0.105, 2.79);
}

// One possible shell fragment per 6.25 cm cell in the last swash. Blur
// the rim over the pixel footprint, leaving just its mean in the distance.
fn shellGrit(
  p: vec2f, cover: f32, iron: f32, wet: f32, px: f32, sand: Finish,
) -> Finish {
  let detail = 1.0 - smoothstep(0.183, 0.573, px);
  if (detail < 0.003) { return sand; }
  let grid = p*16.0;
  let cell = floor(grid);
  let key = fleckHash(cell + vec2f(0.71));
  let density = (0.053 + 0.864*cover)*(1.0 - 0.716*iron);
  if (key > density) { return sand; }

  let a = fleckHash(cell - vec2f(6.48));
  let b = fleckHash(cell.yx + vec2f(2.86));
  let w = fleckHash(cell.yx - vec2f(13.57));
  let shift = fract(grid) - vec2f(0.5) - 0.541*(vec2f(a, b) - vec2f(0.5));
  let rot = normalize(vec2f(b - 0.493, w - 0.492));
  let axis = mat2x2f(rot, vec2f(-rot.y, rot.x));
  var delta = transpose(axis)*shift;
  delta.y *= 1.0 + 0.917*a;
  let width = 0.027 + 0.151*b*b*b + 0.022*w;
  let angular = max(abs(delta.x)*0.713 + delta.y*1.027, -delta.x*1.65 - delta.y*0.437);
  let radius = max(length(delta) - 0.009, angular);
  let feather = 0.009 + 0.34*px;
  let high = 1.0 - smoothstep(width - feather, width + feather, radius);
  let rim = 1.0 - smoothstep(0.9*width - feather, width*1.382 + feather, length(delta + vec2f(0.014, 0.021)));
  let visible = detail * (1.0 - 0.735*iron) * (1.0 - 0.497*wet);
  let edge = 1.0 - smoothstep(0.0, 0.084, abs(radius - width));
  let shell = mix(vec3f(0.239, 0.091, 0.046), vec3f(0.618, 0.545, 0.421), smoothstep(0.17, 0.49, w));
  let grain = mix(vec3f(0.027, 0.020, 0.016), vec3f(0.196, 0.144, 0.093), b);
  let pigment = select(grain, shell, w > 0.263) * (0.927 - 0.417*wet - 0.141*edge);
  let colour = mix(sand.colour*(1.0 - 0.588*visible*rim), pigment, high*visible);
  let tilt = axis*delta*visible*(2.476*high - 1.42*rim*edge);
  return Finish(colour, sand.slope + vec3f(tilt.x, 0.0, tilt.y), sand.gloss);
}
`

const sand = `
// Grey-brown mud, dark magnetic sand, shell grit and pale dunes have
// different grain sizes. Streaking runs along the exposed beach.
fn sandFinish(b: Beach, pebbles: f32, dune: f32, shellMix: f32) -> Finish {
  let p = b.point;
  let rot = beachAxis*p;
  let spill = clamp(0.173 + 0.247*b.shelf + 0.661*pebbles - 0.214*b.silt, 0.0, 0.956);
  let drift = rot*(1.0/2.363);
  let ray = beachAxis*b.eye.xz*b.close*0.0056 / max(0.69, b.eye.y);
  let fine = scanGrain(drift, ray, 13, vec3f(0, 0, 1));
  let rough = textureSample(normalLayers, normalLayersSampler, p*(1.0/1.492), 14).rgb;
  let field = flecks(rot*0.039) + 0.392*b.fold + 0.193*b.ripple;
  let wash = smoothstep(0.32, 1.122, field + 0.223*b.shelf - 0.141*b.grain);
  var quartz = mix(vec3f(0.157, 0.115, 0.071), vec3f(0.339, 0.261, 0.167), wash);
  // Buff brown with brighter patches of imported sand and shell.
  let pale = smoothstep(0.247, 0.731, b.tint.r);
  quartz *= mix(vec3f(0.796, 0.761, 0.709), vec3f(1.141, 1.17, 1.219), pale);

  // The iron-rich fraction collects along the last high-water contour.
  // Successive tides widen the streaks. Windblown dry sand above them
  // covers the finer grains.
  var bands = 0.5;
  if (b.iron > 0.001) {
    bands = flecks(vec2f(1.562*b.height + 0.328*b.fold, p.y*0.018));
  }
  let dry = smoothstep(0.06, 2.476, b.strand + 0.194*b.fold - 0.319*b.ripple);
  let tail = smoothstep(0.022, 0.751, dry + 0.153*bands);
  let magnetite = mix(vec3f(0.021, 0.019, 0.018), vec3f(0.076, 0.062, 0.042),
                      0.232*wash + 0.321*bands + 0.447*tail);
  let mud = mix(vec3f(0.095, 0.078, 0.063), vec3f(0.154, 0.144, 0.121), wash);
  var albedo = mix(quartz, magnetite, b.iron);
  albedo = mix(albedo, mud, b.silt);
  albedo = mix(albedo, vec3f(0.185, 0.176, 0.153), pebbles*0.823);
  let shadow = clamp((dot(b.tint, vec3f(0.23, 0.69, 0.08)) - 0.089)*0.76, -0.061, 0.21);
  albedo *= 1.0 + 0.16*dune + 0.174*(b.grain - 0.757) + shadow;
  albedo *= mix(saltLight(fine.b), saltLight(rough.b), spill);

  let pool = b.intertidal * (1.0 - smoothstep(0.241, 0.546, b.shelf));
  let receding = 1.0 - smoothstep(0.062, 0.453 + 0.168*b.iron, b.strand);
  albedo *= 1.0 - 0.676*b.wet - 0.062*pool - 0.146*receding - 0.057*b.intertidal;
  let gloss = 0.913 - 0.459*b.wet - 0.181*b.intertidal - 0.177*receding - 0.057*pool;
  let sheen = receding*smoothstep(0.824, 0.973, b.normal.y);
  let grazing = 1.0 - clamp(abs(b.eye.y)/max(1.0, b.distanceM), 0.0, 1.0);
  albedo += vec3f(0.023, 0.039, 0.067)*sheen*pow(grazing, 3.58 - 0.463*b.iron);
  let fineN = transpose(beachAxis) * (fine.rg*2.0 - vec2f(1));
  let tilt = mix(fineN, (rough.rg*2.0 - vec2f(1))*1.23, spill)
           * (0.808 - 0.315*b.wet - 0.095*pool - 0.327*receding);
  var micro = vec3f(tilt.x, 0.0, tilt.y);

  let mark = 1.438 + 0.511*b.iron + 0.061*sin(0.171*p.x - 0.118*p.y)
           + 0.044*sin(0.307*p.x + 0.491*p.y);
  let curl = abs(b.height - mark + 0.053*(b.grain - 0.714) + 0.044*(b.shelf - 0.706));
  let line = 1.0 - smoothstep(0.029, 0.171, curl);
  let chips = smoothstep(0.011, 0.694, b.shelf + 0.388*b.grain + 0.214*b.fold - 0.732);
  let density = (0.151 + 0.742*line + 0.048*b.intertidal)*(0.052 + 0.982*chips*chips);
  albedo *= 1.0 - (0.224 + 0.202*b.iron)*line*(0.146 + 0.856*chips);
  if (b.close > 0.002) {
    let fineSand = flecks(p*116.24) + 0.53*flecks(rot*47.46) - 0.765;
    let near = 1.0 - smoothstep(0.649, 2.163, length(fwidth(p))*113.0);
    albedo *= 1.0 + 0.425*near*fineSand;
    micro += vec3f(-0.135, 0.0, 0.089)*fineSand*near;
  }
  let base = Finish(albedo, micro, gloss);
  if (b.close > 0.01 && shellMix > 0.227 && b.silt < 0.467) {
    return shellGrit(p, density, b.iron, b.wet, length(fwidth(p))*16.0, base);
  }
  return base;
}
`

const rockDetail = `
// Clusters of pale shells collect above the waterline at Lake Pupuke.
// In the distance, area coverage replaces individual raised rims.
fn pupukeShells(b: Beach, local: vec2f, grit: vec3f, pupuke: f32, surface: Finish) -> Finish {
  let band = smoothstep(0.023, 0.267, b.strand) * (1.0 - smoothstep(0.987, 1.826, b.strand));
  let dry = 1.0 - smoothstep(1.245, 4.526, b.strand);
  let density = 0.017 + 0.136*dry + 0.626*band;
  let patchy = clamp(2.673*b.shelf + 0.573*b.grain + 0.352*grit.b - 1.973, 0.017, 0.989);
  let cover = density*patchy;
  let closeShell = 1.0 - smoothstep(4.5, 17.0, b.distanceM);
  var living = cover*0.069;
  var result = surface;
  if (closeShell > 0.002) {
    const skew = mat3x3f(0.36, 0.80, -0.48, -0.48, 0.60, 0.64, 0.80, 0.0, 0.60);
    let uv = skew * vec3f(local.x, b.height, local.y)*29.816 + 0.314*grit;
    let cell = floor(uv);
    let seed = cell.xz + cell.y*vec2f(0.719, 0.277);
    let r0 = fleckHash(seed);
    let r1 = fleckHash(seed + vec2f(6.027));
    let r2 = fleckHash(seed - vec2f(3.372));
    let delta = fract(uv) - vec3f(0.5) - 0.423*(vec3f(r0, r1, r2) - vec3f(0.5));
    let d = length(delta) + 0.175*(grit.r - 0.5);
    let w = 0.163 + 0.209*r0;
    let shell = smoothstep(0.009, 0.126, d)*(1.0 - smoothstep(w - 0.096, w, d));
    let high = shell*smoothstep(-0.073, 0.049, cover - fleckHash(seed + vec2f(2.27)));
    living = mix(living, high*(0.28 + 0.62*r1), closeShell);
    result.slope += transpose(skew)*delta*high*closeShell;
  }
  result.colour = mix(result.colour, vec3f(0.295, 0.277, 0.216), living*pupuke);
  result.colour *= 1.0 + 0.34*b.wet*pupuke;
  return result;
}

// The laser-scale mesh supplies the platform's bedding. Cool, salt-bleached
// tops and darker joints follow local contrast.
fn ledgeDetail(b: Beach, ledge: f32, grit: vec3f, layer: f32, surface: Finish) -> Finish {
  var result = surface;
  let support = smoothstep(0.03, 0.96, ledge);
  let brightness = smoothstep(0.18, 0.811, b.section.g);
  let seam = 1.0 - smoothstep(0.127, 0.413, b.section.g);
  let waterline = mix(vec3f(0.624, 0.694, 0.747), vec3f(1.095, 1.269, 1.447), b.dry);
  result.colour *= mix(vec3f(1), (0.409 + 1.108*brightness)*waterline, support);
  result.colour *= 1.0 - 0.357*support*seam;

  // Water finds cracks between the exposed rock layers. Trace short
  // tension fractures across the major breaks supplied by the scan.
  let show = support * (1.0 - smoothstep(21.0, 63.0, b.distanceM));
  if (show > 0.005) {
    let st = mat2x2f(0.676, -0.737, 0.737, 0.676) * b.point;
    let warp = 0.19*flecks(st*0.494) + 0.056*flecks(st*1.166) + 0.029*b.grain;
    let bed = 0.342*b.height + 0.114*st.y + warp + 0.021*grit.b;
    let line = fract(bed + 0.147) - 0.5;
    let fault = flecks(st*vec2f(0.692, 0.186) + vec2f(warp)) + 0.044*b.grain - 0.511;
    let weather = 1.0 - smoothstep(0.539, 1.0, b.shelf - 0.11*layer);
    let reach = 1.0 - smoothstep(0.427, 0.974, abs(line)*4.019);
    let lip = 1.0 - smoothstep(0.002, 0.021, abs(line));
    let split = (1.0 - smoothstep(0.011, 0.054, abs(fault)))*weather;
    let narrow = (1.0 - smoothstep(0.006, 0.031, abs(fault)))*reach;
    let fractures = max(lip, split*0.91 + narrow*0.094);
    let bandLip = 1.0 - smoothstep(0.002, 0.061, abs(line));
    result.colour *= 1.0 - show*(0.49*fractures + 0.18*bandLip);
    result.colour *= 1.0 + show*(0.28*(layer - 0.39) + 0.145*(b.grain - 0.74));
    let ridge = vec3f(0.254, -0.1, -0.248)*sign(line)*bandLip
              + vec3f(0.151, 0.173, 0.197)*sign(fault)*split;
    result.slope += show*(ridge - b.normal*dot(b.normal, ridge));
  }
  return result;
}

// Dark branching cracks and pale seams cross the larger joint sets on
// volcanic faces, from boulder scale to grit.
fn volcanicNeck(b: Beach, basin: f32, layer: f32, fissure: f32) -> vec3f {
  let p = b.point;
  let igneous = smoothstep(0.148, 0.873, basin*0.79 + layer*0.271 + 0.123*(b.fold - 0.441));
  var neck = mix(vec3f(0.031, 0.027, 0.023), vec3f(0.212, 0.166, 0.107), igneous);
  if (b.volcanic > 0.014) {
    let vent = vec2f(0.819*p.x - 0.621*p.y, 0.732*b.height + 0.149*b.fold);
    let cut = flecks(vent*vec2f(0.673, 0.536) + vec2f(0.28*b.shelf, 0.563*basin));
    let vein = abs(cut + 0.102*b.grain - 0.595);
    let narrow = 1.0 - smoothstep(0.001, 0.033 + 0.009*b.fold, vein);
    let lichen = smoothstep(0.697, 0.967, cut + 0.18*b.grain)*smoothstep(0.193, 0.487, b.normal.y);
    neck *= 0.703 + 0.32*cut + 0.233*b.shelf + 0.141*b.grain;
    neck *= 1.0 - narrow*0.429;
    neck += vec3f(0.056, 0.051, 0.017)*lichen;
    neck += vec3f(0.041, 0.026, 0.008)*smoothstep(0.537, 0.806, cut + 0.092*b.shelf)*(0.317 + 0.747*basin);
    neck *= vec3f(1.0, 0.957, 0.891);
  }
  return neck * (1.0 - fissure*0.522) * vec3f(0.821, 0.814, 0.828);
}
`

const cliff = `
fn rockFinish(b: Beach, stone: f32, ledge: f32) -> Finish {
  let p = b.point;
  let n = b.normal;
  let y = b.height;
  let fold = b.fold;
  let shelf = b.shelf;
  let grain = b.grain;
  let rot = beachAxis*p;

  // Use the same gently dipping bed height on both projections of
  // Waitematā sandstone, so the horizontal joint sets meet on corners.
  var h = y + 0.022*p.x - 0.051*p.y + 0.27*fold + 0.042*shelf;

  // Around Maungauika the wave-cut benches expose the tuff cone.
  // Its beds dip outwards around the headland.
  let cone = p - vec2f(5605, -3114);
  let radius = length(cone);
  let tuff = (1.0 - smoothstep(296.0, 327.0, radius))*smoothstep(5503.0, 5587.0, p.x);
  if (tuff > 0.01) {
    let dip = radius*0.207 + 0.36*fold + 0.096*shelf + 0.025*grain;
    h = mix(h, y + dip, tuff);
  }
  var fissure = 0.0;
  var basin = 0.0;
  if (b.volcanic > 0.014) {
    let r = vec2f(0.719*p.x + 0.829*p.y, y);
    let f = r*vec2f(0.187, 0.098);
    let u = flecks(f + vec2f(fold));
    let v = flecks(f*0.461 + vec2f(u*0.197));
    let t = flecks(vec2f(r.x*0.624, r.y*0.348 + v));
    basin = 0.556*v + 0.316*u + 0.128*t;
    h += b.volcanic*(basin*5.6 + fold*0.668 + 0.117*shelf + grain*0.13 + r.x*0.079);
    let fluting = flecks(vec2f(f.x*1.91 + v*0.626, f.y*0.51 + u*0.29));
    fissure = 1.0 - smoothstep(0.0, 0.233, 0.18*fluting + 0.82*abs(fluting - 0.463));
  }

  // Blend the cliff scans by normal, then project the small ridges
  // into the tangent plane of the actual terrain.
  let spacing = vec2f(0.115, 0.216);
  var ux = vec2f(p.y + fold*0.452, h)*spacing;
  var uz = vec2f(p.x + fold*0.412, h)*spacing;
  ux = mix(ux, vec2f(ux.x*1.372 + basin*0.36, ux.y*0.506), b.volcanic);
  uz = mix(uz, vec2f(uz.x*1.479 + basin*0.39, uz.y*0.479), b.volcanic);
  let uy = rot*0.367;
  var weights = n*n;
  weights *= weights;
  weights /= max(0.01, weights.x + weights.y + weights.z);
  let shift = b.eye*b.close*0.076/max(0.78, dot(b.eye, n));
  let wallX = scanGrain(ux, shift.zy*spacing, 11, vec3f(1, 0, 0));
  let wallZ = scanGrain(uz, shift.xy*spacing, 11, vec3f(1, 0, 0));
  let top = scanGrain(uy, beachAxis*shift.xz*0.284, 12, vec3f(0, 1, 0));
  let gritUV = vec2f(p.x + p.y*0.529, h + rot.x*0.434)*0.683;
  let grit = textureSample(normalLayers, normalLayersSampler, gritUV, 12).rgb;
  let dx = vec3f(0.0, wallX.g, wallX.r)*2.0 - vec3f(0, 1, 1);
  let dz = vec3f(wallZ.rg*2.0 - vec2f(1), 0.0);
  let dy = transpose(beachAxis) * (top.rg*2.0 - vec2f(1));
  var ridges = weights.x*dx + weights.z*dz + weights.y*vec3f(dy.x, 0.0, dy.y);
  ridges += 0.371*(grit.rgr*2.0 - vec3f(1));
  ridges -= n*dot(n, ridges);

  var layer = dot(weights, vec3f(wallX.b, top.b, wallZ.b));
  let bandEdge = 0.585 + 0.172*fold;
  let pocket = flecks(vec2f(rot.x*0.82, h*0.93)) + 0.392*flecks(vec2f(rot.y*0.923, h*4.13));
  let reliefBand = smoothstep(0.34, bandEdge, pocket + 0.275*layer + 0.168*shelf);
  let undercut = 1.0 - smoothstep(0.218, 0.417, pocket + 0.23*layer);
  layer *= 0.813 + 0.214*reliefBand - 0.113*undercut;
  let lines = flecks(vec2f(rot.x*0.051, h*1.746)) + 0.23*flecks(vec2f(p.y*0.043, h*4.173));
  let pale = smoothstep(0.136, 0.997, lines*0.616 + fold*0.292 + 0.24*shelf);
  let sandstone = mix(vec3f(0.067, 0.048, 0.034), vec3f(0.261, 0.197, 0.144), pale);
  let basalt = mix(vec3f(0.030, 0.028, 0.025), vec3f(0.117, 0.102, 0.089), pale);
  var pigment = mix(sandstone, basalt, b.iron);
  pigment = mix(pigment, volcanicNeck(b, basin, layer, fissure), b.volcanic);

  if (tuff > 0.01) {
    let stains = smoothstep(0.327, 0.921, grit.b*0.36 + shelf*0.46 + fold*0.24);
    var ash = mix(vec3f(0.027, 0.022, 0.021), vec3f(0.139, 0.109, 0.083), pale);
    ash *= mix(vec3f(0.775, 0.887, 0.986), vec3f(1.251, 1.018, 0.863), stains);
    let bed = fract(h*1.927 + 0.098*layer + 0.037*grain) - 0.5;
    let rib = 1.0 - smoothstep(0.011, 0.147, abs(bed));
    let grained = smoothstep(0.214, 0.816, 0.57*layer + 0.294*grain + 0.419*grit.b);
    ash *= 0.793 + 0.321*grained - 0.237*rib;
    ash *= 1.0 + b.wet*0.352;
    pigment = mix(pigment, ash, tuff);
    let radial = 0.211*cone/max(1.0, radius);
    let edgeNormal = vec3f(radial.x, 1.0, radial.y);
    ridges += 0.294*tuff*sign(bed)*rib*(edgeNormal - n*dot(n, edgeNormal));
  }

  // The eastern shore of Lake Pupuke has dark vesicular lava, including
  // detached lobes and tree moulds.
  let local = p - vec2f(2558, -8237);
  let a = abs(local)*vec2f(0.00697, 0.00241);
  let pupuke = stone*(1.0 - smoothstep(0.818, 1.0, max(a.x, a.y)));
  if (pupuke > 0.008) {
    let light = smoothstep(0.181, 1.22, pale*0.561 + fold*0.42 + grit.b*0.391);
    var flow = mix(vec3f(0.014, 0.014, 0.015), vec3f(0.051, 0.053, 0.063), light);
    let curl = flecks(local*1.3) + 0.53*flecks(local*2.274);
    let rope = fract(local.x*2.3 + local.y*5.04 + y*4.62 + 2.28*curl) - 0.43;
    let foldEdge = smoothstep(0.792, 1.15, curl)*b.close*smoothstep(0.384, 0.789, b.strand);
    let ridge = 1.0 - smoothstep(0.003, 0.141, abs(rope));
    flow *= 1.0 - 0.438*foldEdge*ridge;
    let holes = 1.0 - smoothstep(0.273, 0.546, 0.53*grit.b + 0.271*layer + 0.199*grain);
    let rust = smoothstep(0.59, 0.994, shelf + 0.27*fold);
    flow *= mix(vec3f(1), vec3f(1.323, 1.046, 0.852), rust);
    flow *= 0.964 - 0.516*holes;
    ridges += vec3f(0.243, 0.174, 0.336)*ridge*sign(rope)*foldEdge;
    pigment = mix(pigment, flow, pupuke);
  }

  layer = mix(layer, 0.37*layer + 0.296*grit.b + 0.24*basin + 0.135*fold, b.volcanic);
  pigment *= mix(1.0, 0.696, weights.y);
  pigment *= saltLight(layer)*(0.693 + 0.296*saltLight(grit.b));
  pigment *= 0.583 + 0.36*shelf + 0.104*grain;
  pigment *= 0.917 + 0.153*flecks(vec2f(h*0.11 + rot.y*0.13, p.x*0.414 - p.y*0.268));
  let algae = smoothstep(0.456, 0.882, shelf + 0.19*fold)*(1.0 - smoothstep(0.24, 2.319, b.strand));
  pigment *= mix(vec3f(1), vec3f(0.541, 0.701, 0.518), algae);
  pigment *= 1.0 - 0.652*b.wet - 0.091*b.intertidal;
  pigment *= mix(vec3f(1), vec3f(0.523, 0.572, 0.469), b.silt*0.341);

  let gloss = 0.836 - 0.267*b.wet - 0.19*b.intertidal + 0.128*pupuke*b.wet;
  var surface = Finish(pigment, ridges, gloss);
  if (pupuke > 0.008) { surface = pupukeShells(b, local, grit, pupuke, surface); }
  if (ledge > 0.002) { surface = ledgeDetail(b, ledge, grit, layer, surface); }
  return surface;
}
`

const substrate = `
// The shoreline polygons describe substrate classes. Blend their edges
// using the same noise field on the walking mesh, ridge and detached rock.
fn shoreFinish(
  p: vec2f, label: f32, beach: f32, tint: vec3f, grass: vec3f,
  terrainFrame: vec4f, beachSection: vec3f, viewPosition: vec3f,
) -> Shore {
  var result: Shore;
  result.colour = grass;
  let n = normalize(terrainFrame.xyz);
  let y = terrainFrame.w;
  let inBeach = dot(beachSection, vec3f(1));
  let low = 1.0 - smoothstep(14.0, 55.0, y);
  let bank = 1.0 - smoothstep(0.411 + 0.117*low, 0.591 + 0.175*low, n.y);
  if (inBeach < 0.018 && bank < 0.002 && label < 0.41) { return result; }

  let iron = tasmanSand(p);
  // West coast outcrops break up into volcanic masses at several scales.
  let volcanic = iron * smoothstep(-19600.0, -14350.0, p.y) * (1.0 - smoothstep(22000.0, 27000.0, p.y));
  let rot = beachAxis*p;
  let fold = flecks(p*0.087);
  let ripple = flecks(rot*vec2f(0.146, 0.913));
  let shelf = flecks(p*0.363) + 0.281*flecks(rot*1.354) + 0.137*flecks(p*5.2);
  let grain = flecks(rot*2.41) + 0.57*flecks(p*13.12);
  let edge = 0.216*(grain - 0.746) + 0.461*(shelf - 0.721) + 0.148*(ripple - 0.513);
  let mapped = smoothstep(0.231, 0.712, inBeach + 0.72*edge)*smoothstep(0.017, 0.21, inBeach);
  let ledge = clamp(inBeach - 1.0, 0.0, 1.0);
  let mixId = beachSection / max(0.018, min(1.0, inBeach));
  let stone = smoothstep(0.336, 0.846, mixId.r + edge)*mapped;
  let steep = bank*0.904 + 0.37*fold + 0.43*shelf + 0.114*grain - 0.601;
  var rock = max(stone, smoothstep(0.193, 0.698, steep)*smoothstep(0.016, 0.39, bank));
  rock = max(rock, mapped*smoothstep(0.067, 0.384, 1.0 - n.y)*smoothstep(1.04, 4.28, y));
  if (volcanic > 0.02 && n.y < 0.97) {
    let face = 1.0 - smoothstep(0.697, 0.951, n.y + 0.169*fold - 0.139*shelf);
    let grassPatch = smoothstep(0.013, 0.062, tint.g - tint.r)*smoothstep(0.343, 0.854, n.y);
    rock = max(rock, face*volcanic*(1.0 - 0.873*grassPatch));
  }
  result.weight = max(mapped, rock);
  if (result.weight < 0.007) {
    result.matched = label >= 0.41;
    return result;
  }

  let silt = clamp(max(0.0, mixId.g - ledge) + edge*0.464, 0.0, 1.0)*mapped;
  let strand = y - 0.271 + 0.117*(grain - 0.73) + 0.254*(shelf - 0.732);
  let intertidal = 1.0 - smoothstep(0.021, 0.647, strand);
  let dry = smoothstep(0.107, 1.578 + 0.46*ripple, strand + 0.091*grain);
  let view = scene.viewMatrix;
  let viewer = transpose(mat3x3f(view[0].xyz, view[1].xyz, view[2].xyz))*viewPosition;
  let c = 0.9240773738091304;
  let s = 0.3822054515754854;
  let eye = vec3f(viewer.x*c + viewer.z*s, viewer.y, viewer.z*c - viewer.x*s);
  let distanceM = length(viewer);
  let close = 1.0 - smoothstep(7.0, 15.2, distanceM);
  let b = Beach(p, y, n, beachSection, tint, eye, distanceM, close, iron, volcanic,
                fold, ripple, shelf, grain, silt, strand, 1.0 - dry, dry, intertidal);
  var surface = Finish(vec3f(0.111), vec3f(0), 0.92);
  if (rock < 0.997) {
    let pebbles = smoothstep(0.033, 0.205, mixId.r)*(1.0 - stone)*mapped;
    let dune = smoothstep(0.107, 0.186, beach)*(1.0 - smoothstep(0.216, 0.314, beach))*mapped;
    surface = sandFinish(b, pebbles, dune, mixId.b);
  }
  if (rock > 0.003) {
    let cliff = rockFinish(b, stone, ledge);
    surface.slope = mix(surface.slope, cliff.slope*0.912, rock);
    surface.colour = mix(surface.colour, cliff.colour, rock);
    surface.gloss = mix(surface.gloss, cliff.gloss, rock);
  }

  // Keep the flight's water and shadows off close walls, then converge
  // back to the surveyed colour at the far edge.
  result.matched = true;
  result.albedo = surface.colour;
  result.slope = surface.slope*result.weight;
  result.roughness = max(0.167, surface.gloss);
  result.colour = mix(grass, surface.colour, result.weight);
  return result;
}
`

// The ridge uses the colour and the already weighted rock slope. For
// physical ground materials fade the land slope by 1-weight, then mix
// roughness into the land finish by weight when weight is at least .007.
export function coastScan(reliefSteps = 0) {
  return `
fn scanGrain(uv: vec2f, ray: vec2f, layer: i32, plane: vec3f) -> vec3f {
  let dx = dpdx(uv);
  let dy = dpdy(uv);
  var coord = uv;${traceScan(reliefSteps)}
  return textureSampleGrad(normalLayers, normalLayersSampler, coord, layer, dx, dy).rgb;
}
${material}
${sand}
${rockDetail}
${cliff}
${substrate}
`
}

export function terrainGrain(binding, reliefSteps = 0) {
  return `
@group(1) @binding(${binding}) var normalLayers: texture_2d_array<f32>;
@group(1) @binding(${binding+1}) var normalLayersSampler: sampler;
${fleckNoise}
${coastScan(reliefSteps)}
`
}
