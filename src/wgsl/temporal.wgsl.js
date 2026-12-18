import {neighbourTaps} from './film.wgsl.js'

// History shares the display transfer of the current sample. Its alpha
// holds logarithmic view depth, leaving zero for rejected foreground.
export const temporal=/* wgsl */`
${neighbourTaps}
fn packDistance(z: f32) -> f32 {
  return clamp((log2(z) + 4.0) / 16.0, 0.0, 1.0);
}

// Reproject a moving view. Adjacent depths can be very different along
// branch silhouettes. Keep a weak contribution there to suppress sparkle.
fn accumulate(uv: vec2f, p: vec3f, colour: vec3f, gain: vec3f, veil: vec3f) -> vec3f {
  let prior = u.oldClipFromView * vec4f(p.xy, -p.z, 1.0);
  if (prior.w < 0.06) { return colour; }
  let oldUV = vec2f(0.5) + 0.5 * prior.xy / prior.w;
  if (any(abs(oldUV - vec2f(0.5)) > vec2f(0.4999))) { return colour; }

  let old = textureSample(previous, previousSampler, oldUV);
  let depthError = abs(packDistance(prior.w) - old.a);
  let speed = length((oldUV - uv) / u.pixel);
  let amount = mix(0.793, 0.19, smoothstep(0.0027, 0.012, depthError))
             * (1.0 - smoothstep(36.0, 156.0, speed));
  if (amount <= 0.0) { return colour; }

  // Including the centre in the bounds guarantees at least a 0.016 margin
  // around it on all three axes, even before we inspect the neighbours.
  if (all(abs(old.rgb - colour) <= vec3f(0.0159))) {
    return mix(colour, old.rgb, amount);
  }
  var lo = colour;
  var hi = colour;
  for (var i = 0; i < 4; i++) {
    let tap = textureSample(frame, frameSampler, uv + u.pixel * cardinalOffset(i)).rgb;
    let neighbour = display(tap * gain + veil, u.extended != 0u);
    lo = min(lo, neighbour);
    hi = max(hi, neighbour);
  }
  let centre = (lo + hi) * 0.5;
  let size = (hi - lo) * 0.52 + vec3f(0.016);
  let error = abs((old.rgb - centre) / size);
  let amountToClip = max(1.0, max(max(error.r, error.g), error.b));
  let clipped = centre + (old.rgb - centre) / amountToClip;
  return mix(colour, clipped, amount);
}

// Even a still camera can look through several moving layers of leaves.
// Shorten the exposure where a close blade changes colour or reveals the
// next spray. On calm days and for film tiles retain the full sample count.
fn holdExposure(uv: vec2f, colour: vec3f, code: f32, reach: f32, mark: f32) -> vec3f {
  if (u.history <= 0.0) { return colour; }
  let prior = textureSample(previous, previousSampler, uv);
  var hold = u.history;
  if (u.linearOutput == 0u && u.weatherMode > 0.5 && reach < 16.0 && abs(mark - 0.6875) < 0.011) {
    let flex = smoothstep(0.73, 18.0, dot(u.windVector, u.windVector));
    let shift = smoothstep(0.091, 0.231, reach) * (1.0 - smoothstep(3.5, 16.0, reach));
    let delta = dot(abs(prior.rgb - colour), vec3f(0.238, 0.632, 0.13));
    let change = smoothstep(0.037, 0.157, delta);
    let layer = smoothstep(0.004, 0.031, abs(prior.a - code));
    let edge = (1.0 - smoothstep(0.517, 1.13, reach)) * smoothstep(0.012, 0.093, delta);
    hold *= 1.0 - shift * flex * max(0.262 + 0.384 * change + 0.163 * layer, 0.927 * edge);
  }
  return mix(colour, prior.rgb, hold);
}
`
