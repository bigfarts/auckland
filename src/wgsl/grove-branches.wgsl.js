import {coastalForks} from '../auckland/canopy-shape.js'
import {canopyHash, canopyTransition} from './canopy-transition.wgsl.js'

// Keep the four pairs literal. Indexing the full array dynamically can
// allocate temporary storage on every ray through a grove.
function endpoint(bough, start) {
  const point = row => 'vec4f(' + row.slice(start, start+4).map(v => (v*0.001).toFixed(3)).join(', ') + ')'
  return `select(${point(coastalForks[bough])}, ${point(coastalForks[bough+4])}, rock)`
}

const boughs = [0,1,2,3].map(i => `
  joint = forkHit(joint, base, ray,
    ${endpoint(i, 0)},
    ${endpoint(i, 4)}, ${i === 0 ? '0.887' : '0.782'});`).join('')

const coastalWood = `
// Find the closest point on the projected limb. A rounded section
// determines both the front depth and the local normal.
fn forkHit(joint: vec4f, base: vec3f, ray: vec3f, a: vec4f, b: vec4f, gauge: f32) -> vec4f {
  let stem = b.xyz - a.xyz;
  let axis = stem - ray*dot(stem, ray);
  let along = clamp(dot(base - a.xyz, axis)/max(0.00001, dot(axis, axis)), 0.0, 1.0);
  let centre = mix(a, b, along);
  let diff = centre.xyz - base;
  let t = dot(diff, ray);
  let delta = t*ray - diff;
  let radius2 = (gauge*gauge)*(centre.w*centre.w);
  let d = radius2 - dot(delta, delta);
  let edge = sqrt(max(0.0, d));
  if (d > 0.0 && t - edge < joint.w) { return vec4f(delta - edge*ray, t - edge); }
  return joint;
}

// Low pōhutukawa forks extend beyond one tube. Their joints use
// the same growth frame as the deciduous winter silhouette.
fn lowBoughs(p: vec3f, v: vec3f, slot: f32) -> Hit {
  let base = (p + vec3f(0.0, 0.5, 0.0))*growthScale;
  let direction = v*growthScale;
  let invLength = inverseSqrt(dot(direction, direction));
  let ray = direction*invLength;
  let rock = slot == 15.0;
  var joint = vec4f(0.0, 0.0, 0.0, 1e4);
  ${boughs}
  if (joint.w < 1e4) {
    return Hit(joint.w*invLength, 1.0, joint.xyz*growthScale, vec4f(0));
  }
  return miss;
}
`

const stem = `
// The shaft from the soil to the first fork can span only a few pixels.
// Retain its cross section at the measured offset beneath each crown.
struct Shaft {
  offset: vec2f,
  radius: f32,
  top: f32,
}

fn stemProfile(
  k: f32, slot: f32, seed: f32, mid: f32, height: f32, footprint: f32,
) -> Shaft {
  if (k == 1.0 || k == 6.0) {
    // Poplar and plane tapers under the first scaffold.
    let column = k == 6.0;
    let span = select(2.631, 2.186, column);
    let along = clamp((height + 0.5)*10.30928 + 0.689, 0.0, span)/span;
    let drift = select(vec2f(-0.063, -0.245), vec2f(0.081, -0.044), column)*(0.259*along);
    let radius = select(0.368 - 0.182*along, 0.256 - 0.095*along, column);
    return Shaft(drift, radius*0.233 + 0.004*min(1.0, footprint*9.0), select(-0.323, -0.354, column));
  }
  let limit = mid - 0.584;
  if (k == 0.0 || k == 2.0 || k == 3.0) {
    // Preserve a slight lean, particularly on the long exposed column
    // of a mature podocarp.
    let t = clamp(height + 0.5, 0.0, select(0.17, 0.41, k == 3.0));
    var drift = vec2f(-0.004, -0.009) - vec2f(0.078, 0.199)*t;
    var radius = 0.068 - 0.118*t;
    var top = -0.232;
    if (k == 3.0) {
      drift = vec2f(-0.002, 0.002) - vec2f(0.054, 0.052)*t;
      radius = 0.055 - 0.054*t;
      top = 0.037;
    } else if (k == 2.0) {
      drift = vec2f(0.014, -0.016) + vec2f(0.077, -0.201)*t;
      radius = 0.051 - 0.105*t;
      top = -0.271;
    }
    return Shaft(drift, radius + 0.006*min(1.0, footprint*11.0), min(limit, top));
  }
  if (k == 7.0) {
    // The shaft beneath each fan and the characteristic sweep of
    // the two feather palms, in the growth model's local axes.
    let fan = slot == 16.0 || slot == 17.0;
    var joint = 0.328;
    var radius = 0.0523;
    var drift = vec2f(0.0001, 0.05394);
    if (fan) {
      joint = select(0.84, 0.879, slot == 17.0);
      radius = 0.068;
    } else if (slot == 7.0) {
      joint = 0.719;
      radius = 0.089;
      drift = vec2f(0.0028, 0.0818);
    } else if (slot == 18.0) {
      joint = 0.529;
      radius = 0.065;
      drift = vec2f(-0.0198, 0.0502);
    }
    let u = clamp((height + 0.5)/joint, 0.0, 1.0);
    drift = drift*u*(0.273 + 0.727*u);
    if (fan) { drift = vec2f(0.049*min(1.0, u*1.47), u*(0.118 - 0.108*u)); }
    radius = radius*(1.09 - 0.117*u) + 0.032*(1.0 - smoothstep(0.0, 0.112, u));
    return Shaft(drift, radius, joint - 0.48);
  }
  let coastal = k == 9.0;
  let girth = 0.042 + 0.014*seed + select(0.0, 0.009, coastal) + 0.008*min(1.0, footprint*19.0);
  let radius = clamp(girth, 0.03, 0.083)*(0.92 - 0.517*height);
  return Shaft(vec2f(0.0), radius, select(limit, -0.536, coastal));
}

fn stemHit(g: Grove, p: vec3f, v: vec3f, k: f32, slot: f32, footprint: f32) -> Hit {
  if (k >= 10.0) { return miss; }
  let speed = max(0.000001, dot(v.xz, v.xz));
  var t = clamp(-dot(p.xz, v.xz)/speed, -64.0, 64.0);
  let shaft = stemProfile(k, slot, g.form.z, g.crown.y, p.y + t*v.y, footprint);
  t += dot(shaft.offset, v.xz)/speed;
  let axis = p + t*v;
  let side = axis.xz - shaft.offset;
  let diff = shaft.radius*shaft.radius - dot(side, side);
  if (diff > 0.0 && axis.y < shaft.top && axis.y > -0.5 - g.apron/g.crown.x) {
    let depth = t - sqrt(diff/speed);
    let gradient = vec3f(side + (depth - t)*v.xz, 0.003).xzy/g.extent;
    return Hit(depth, 1.0, gradient, vec4f(0));
  }
  return miss;
}
`

const magnified = `
  // Sharpen magnified twigs. Keep their true mean coverage at distance.
  // This sampling sequence is independent from the crown transition.
  rank = fract(rank + scene.canopySample.z*0.4774648293);
  let crisp = smoothstep(0.146, 0.694, mask.x);
  cover = mix(crisp, mask.x, smoothstep(0.29, 1.36, resolution));
`

const joinShaft = `
  // Leave the base to the explicit taper, overlapping at the first fork.
  if (depth < 1e4 && p.y + depth*v.y < select(-0.342, -0.373, narrow)) { return miss; }
`

export function groveBranches(caster) {
  return `
const growthScale = vec3f(3.861004, 10.30928, 3.861004);

struct Hit {
  distanceM: f32,
  wood: f32,
  gradient: vec3f,
  sampleValue: vec4f,
}
const miss = Hit(1e5, 0.0, vec3f(0, 1, 0), vec4f(0));

${caster ? canopyHash : canopyTransition + stem + coastalWood}

fn woody(index: vec2f, uv: vec2f, lod: f32) -> vec2f {
  let x = index.x - floor(index.x/16.0)*16.0;
  let coord = (vec2f(x, index.y) + uv)*vec2f(0.0625, 0.08333333);
  return textureSampleLevel(branches, branchesSampler, coord, lod).rg;
}

// Interpolate the branch atlas in the canonical 10.3 m growth frame
// before applying the measured footprint, lean and trunk position.
fn scaffold(g: Grove, p: vec3f, v: vec3f, d: vec3f, narrow: bool, branchPixels: f32) -> Hit {
  let base = p*growthScale;
  let direction = v*growthScale;
  let lengthM = length(direction);
  let eye = -direction/lengthM;
  let across = normalize(vec3f(eye.z + 0.000001, 0.0, -eye.x));
  let up = cross(eye, across);
  let uv = vec2f(0.5) + vec2f(dot(base, across), dot(base, up))*0.078125;
  if (max(abs(uv.x - 0.5), abs(uv.y - 0.5)) > 0.486) { return miss; }

  let azimuth = atan2(eye.x, eye.z)*2.546479;
  let elevation = clamp(1.0 + asin(clamp(eye.y, -1.0, 1.0))*2.546479, 0.0, 4.999);
  let index = vec2f(azimuth, elevation + select(0.0, 6.0, narrow));
  let w = smoothstep(vec2f(0.346), vec2f(0.654), fract(index));
  let ij = floor(index);
  let resolution = branchPixels*min(3.861/min(g.extent.x, g.extent.z), 14.3/g.extent.y);
  let lod = clamp(log2(max(0.5, resolution)) - 0.719, 0.0, 3.0);
  let low = mix(woody(ij, uv, lod), woody(ij + vec2f(1, 0), uv, lod), w.x);
  let high = mix(woody(ij + vec2f(0, 1), uv, lod), woody(ij + vec2f(1), uv, lod), w.x);
  let mask = mix(low, high, w.y);

  let tile = vec2u(g.position.yx);
  let bits = canopyHash(tile.x + tile.y*65536u);
  var rank = f32(bits >> 8u)*(1.0/16777216.0);
  var cover = mask.x;
  ${caster ? '' : magnified}
  if (mask.x <= 0.002 || cover <= rank) { return miss; }
  let depth = (dot(base, eye) - 12.8*(mask.y/mask.x - 0.5))/lengthM;
  ${caster ? '' : joinShaft}
  return Hit(depth, 1.0, vec3f(-d.x, 0.123, -d.z), vec4f(0));
}
`
}
