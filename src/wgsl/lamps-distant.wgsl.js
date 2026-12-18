import {vertexScene, depthBuffer, colourBuffer, streetSpectrum} from './lamps-common.wgsl.js'

const footprint = /* wgsl */ `
struct Footprint {
  @builtin(position) position: vec4f,
  @location(0) offset: vec2f,
  @location(1) @interpolate(flat) conic: vec3f,
  @location(2) @interpolate(flat) irradiance: vec3f,
  @location(3) occlusion: vec2f,
}
`

// Project the integrated street footprint beyond the detailed neighbourhood.
// The 24 significant bits of point.w hold yaw, height, class and lamp colour.
export function lampDistant(defines = {}) {
  const vertex = vertexScene(`
  lampSize: vec2f,
  lampRange: vec2f,
  lampClip: vec2f,
  localHours: f32,
  wetness: f32,
  streetDusk: vec2f,`) + footprint + streetSpectrum + /* wgsl */ `
fn projectAxis(axis: vec3f, perspective: vec2f, scale: vec2f) -> vec3f {
  let v = worldToView() * axis;
  return vec3f(scale * (v.xy + perspective*v.z), -v.z);
}

@vertex
fn main(@location(0) position: vec3f, @location(3) point: vec4f) -> Footprint {
  var out: Footprint;
  out.position = outside;
  let v = point.xyz - u.cameraPosition;
  let d2 = dot(v, v);
  let start = u.lampRange.x * 0.734;
  if d2 <= start*start || d2 >= u.lampClip.y*u.lampClip.y { return out; }

  var eye = worldToView()*v;
  let focus = 0.5*u.lampSize * vec2f(u.projectionMatrix[0].x, u.projectionMatrix[1].y);
  let p = u.projectionMatrix * vec4f(eye, 1);
  if p.w < 0.01 || any(abs(p.xy) > vec2f(p.w) + focus*96.0/u.lampSize) { return out; }

  let d = sqrt(d2);
  let bits = u32(point.w);
  let kind = f32((bits >> 16u) & 3u);
  let salt = f32(bits >> 18u)/63.0;
  let height = f32((bits >> 8u) & 255u) * 0.1;
  // Survey grid bearing, in radians, from archive.home.
  let yaw = f32(bits & 255u)*0.02454369260617026 - 0.39218177442028024;
  let crossRoad = vec3f(sin(yaw), 0, cos(yaw));
  let alongRoad = vec3f(crossRoad.z, 0, -crossRoad.x);
  let foot = height*(crossRoad*0.348 - vec3f(0, 0.828, 0));
  eye += worldToView()*foot;
  let z = -eye.z;
  let perspective = eye.xy/z;
  let scale = focus/z;

  // The projected ellipsoid includes the return from verges, vehicles
  // and low walls. Its image narrows naturally toward grazing incidence.
  let local = 1.0 - smoothstep(1587.0, 3478.0, d);
  let a = projectAxis(crossRoad, perspective, scale) * (height*(0.584 - 0.177*local));
  let b = projectAxis(alongRoad, perspective, scale) * (height*(1.173 + 0.099*local));
  let c = projectAxis(vec3f(0, 1, 0), perspective, scale) * (height*0.164);
  let xAxis = vec3f(a.x, b.x, c.x);
  let yAxis = vec3f(a.y, b.y, c.y);
  var xx = dot(xAxis, xAxis);
  var yy = dot(yAxis, yAxis);
  let xy = dot(xAxis, yAxis);
  let area = max(0.0, xx*yy - xy*xy);
  // Convolve with the pixel response. The determinant ratio conserves
  // energy as the lens zooms, even when the light becomes subpixel.
  xx += 0.353;
  yy += 0.353;
  let det = xx*yy - xy*xy;
  out.conic = vec3f(yy, -2.0*xy, xx)/det;
  out.offset = position.xy*5.85 * sqrt(vec2f(xx, yy));
  let white = roadColour(kind, salt) * nightDimmer(kind, salt, point.xz);
  let power = array<f32, 4>(0.076, 0.098, 0.056, 0.112)[u32(kind)];
  let fade = smoothstep(start, u.lampRange.x, d) * (1.0 - smoothstep(0.799, 1.0, d/u.lampClip.y));
  out.irradiance = white*(power*fade*sqrt(area/det)*(1.0 - 0.241*u.wetness)*(1.0 - 0.192*local));

  // The conditional depth and its variance vary across the footprint.
  // A test against only its centre would cut off the near end of the pool.
  let depth = vec3f(a.z, b.z, c.z);
  let slope = vec2f(dot(xAxis, depth), dot(yAxis, depth));
  let plane = mat2x2f(yy, -xy, -xy, xx)*slope/det;
  let thickness = sqrt(max(0.0, dot(depth, depth) - dot(slope, plane)));
  let stepZ = z*z*0.0000000715/u.lampClip.x;
  out.occlusion = vec2f(z + dot(plane, out.offset), stepZ + 0.317*height + 0.594*thickness);
  let clip = u.projectionMatrix * vec4f(eye, 1);
  out.position = clipPosition(vec4f(clip.xy + out.offset*2.0*clip.w/u.lampSize, clip.zw));
  return out;
}
`

  const fragment = footprint + /* wgsl */ `
struct Scene {
  @align(16) lampClip: vec2f,
  lampSize: vec2f,
}
@group(0) @binding(1) var<uniform> u: Scene;
${depthBuffer(32)}
${colourBuffer(34)}
@fragment
fn main(in: Footprint) -> @location(0) vec4f {
  let q = dot(in.conic, in.offset.xxy*in.offset.xyy);
  if q >= 8.5 { discard; }
  let uv = in.position.xy/u.lampSize;
  let z = lampZ(uv);
  if z >= u.lampClip.y - 0.5 { discard; }
  let visible = smoothstep(-1.24, 0.197, (z - in.occlusion.x)/in.occlusion.y);
  if visible < 0.001 { discard; }
  var flux = exp(-0.5*q)*(1.0 - smoothstep(6.74, 8.5, q));
  if z < 3478.0 {
    // Preserve lane paint, vehicle paint and crowns at the handoff.
    let film = scenePixel(uv);
    let luma = dot(film.rgb, vec3f(0.213, 0.715, 0.072));
    var gain = clamp(0.337 + 8.972*luma, 0.341, 1.915);
    if abs(film.a - 0.3125) < 0.012 { gain = max(gain, 0.86); }
    if abs(film.a - 0.6875) < 0.012 { gain *= 0.283; }
    flux *= mix(gain, 1.0, smoothstep(1587.0, 3478.0, z));
  }
  return vec4f(in.irradiance * (flux*visible), 1);
}
`
  return {vertex, fragment}
}
