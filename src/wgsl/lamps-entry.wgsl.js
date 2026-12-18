// Additional optics only in the entrance, canopy and stairwell batch.
// Heights and distances are in metres. The long axis follows each built
// fixture, including the slope of the handrail matching its stair flight.
export const entryLights = /* wgsl */ `
fn handrail(in: Pool, uv: vec2f, ray: vec3f, z: f32, v: vec3f) -> vec4f {
  let h = in.emitter.w;
  let along = vec2f(-in.aim.y, in.aim.x);
  let run = dot(v.xz, along);
  let f = dot(v.xz, in.aim.xy);
  let nearest = clamp(run, -h*0.5, h*0.5);
  let y = nearest*in.aim.w - v.y;
  let gap = abs(run - nearest);
  if gap > 2.02 || f < -0.248 || f > 3.14 || y < -0.27 || y > 1.46 { discard; }
  let film = scenePixel(uv);
  if abs(film.a - 0.775) < 0.027 || abs(film.a - 0.625) < 0.012 { discard; }
  let n = litNormal(uv, ray, z);
  let horizontal = along*(nearest - run) - in.aim.xy*f;
  let light = vec3f(horizontal.x, y, horizontal.y);
  let r2 = f*f + y*y + 0.042;
  // The integral over a finite strip keeps adjacent sections continuous,
  // even where the source crosses a boundary between streamed blocks.
  let ends = vec2f(0.5*h - run, 0.5*h + run);
  let projected = ends*inverseSqrt(ends*ends + vec2f(r2));
  var mask = 0.5*(projected.x + projected.y);
  mask *= smoothstep(-0.248, 0.033, f)*(1.0 - smoothstep(2.08, 3.14, f));
  mask *= smoothstep(-0.27, 0.106, y)*(1.0 - smoothstep(1.19, 1.46, y));
  mask *= 1.0 - smoothstep(1.013, 2.02, gap);
  let nl = max(0.0, dot(n, light)*inverseSqrt(r2 + gap*gap));
  let beam = 0.58 + 0.42*smoothstep(-0.021, 0.77, f);
  let direct = (0.076 + 0.512*nl)*beam/(1.0 + 0.671*r2);
  let riser = abs(dot(n.xz, along));
  let bounce = 0.024 + 0.037*max(0.0, -n.y) + 0.049*riser;
  var albedo = clamp(film.rgb, vec3f(0.004), vec3f(0.69));
  let luma = dot(albedo, lumaWeights);
  albedo = albedo*(0.753 + 0.179/(0.142 + luma)) + vec3f(0.023*(1.0 - smoothstep(0.0, 0.061, luma)));
  return vec4f(albedo*in.spectrum*mask*(direct + bounce), 1);
}

// Wall recesses have a narrow optic. Brighter strips under open rails
// extend across the full flight, scaled by the width stored in aim.w.
fn stairLight(in: Pool, s: Receiver) -> vec4f {
  let f = dot(s.v.xz, in.aim.xy)/in.aim.w;
  let side = dot(s.v.xz, vec2f(in.aim.y, -in.aim.x))*inverseSqrt(in.aim.w);
  var aperture = smoothstep(-0.082, 0.127, f)*(1.0 - smoothstep(1.397, 2.231, f));
  aperture *= 1.0 - smoothstep(0.618, 1.287, abs(side));
  aperture *= smoothstep(-0.918, -0.087, s.drop)*(1.0 - smoothstep(0.784, 1.389, s.drop));
  if aperture < 0.001 { discard; }
  let lamp = -s.v*inverseSqrt(max(0.0001, s.d2));
  let light = 0.042 + max(0.0, dot(s.normal, lamp))*lampVisibility(s.viewP, -s.v, s.normal);
  let finish = clamp(s.film.rgb, vec3f(0.024), vec3f(0.753));
  let reflectance = 0.768*finish + 0.375*sqrt(finish);
  let flux = 0.724*light*aperture*in.aim.w*in.aim.w/(0.296 + s.d2);
  return vec4f(in.spectrum*reflectance*flux, 1);
}

// A milk-glass sphere radiates both upward and downward. Leave a small
// shadow under the cap and behind the stem.
fn opalLight(in: Pool, s: Receiver) -> vec4f {
  let h = in.emitter.w;
  let k = s.d2/(h*h);
  var fade = (1.0 - smoothstep(1.26, 3.719, k))*smoothstep(-1.16, -0.697, s.drop/h);
  fade *= 1.0 - smoothstep(1.282, 1.531, s.drop/h);
  if fade < 0.001 { discard; }
  let light = -s.v*inverseSqrt(max(0.0001, s.d2));
  let stem = 1.0 - 0.68*smoothstep(0.898, 0.999, light.y);
  let leaf = 1.0 - step(0.011, abs(s.film.a - 0.6875));
  let nl = dot(s.normal, light);
  let direct = max(0.0, nl) + 0.267*leaf*max(0.0, -nl);
  let flux = in.aim.w*in.aim.w*28.0/(0.311 + s.d2);
  let shadow = lampVisibility(s.viewP, -s.v, s.normal);
  let surface = clamp(s.film.rgb, vec3f(0.009), vec3f(0.637));
  let bounce = (0.795*surface + 0.303*sqrt(surface))*(0.091 + direct*shadow);
  return vec4f(in.spectrum*(stem*flux*fade)*bounce, 1);
}

// Frosted vertical panes with a dark bottom cap and a shallow hood.
// Keep the stone behind the mount lit but the opposite wall face dark.
fn bronzeLight(in: Pool, s: Receiver) -> vec4f {
  let f = dot(s.v.xz, in.aim.xy);
  var mask = smoothstep(-0.493, -0.238, f)*(1.0 - smoothstep(6.01, 16.32, s.d2));
  mask *= smoothstep(-2.934, -1.946, s.drop)*(1.0 - smoothstep(2.469, 3.162, s.drop));
  if mask < 0.001 { discard; }
  let a = vec3f(0, 0.137, 0) - s.v;
  let b = vec3f(0, -0.137, 0) - s.v;
  let dA = dot(a, a);
  let dB = dot(b, b);
  let upper = a*inverseSqrt(max(0.0001, dA));
  let lower = b*inverseSqrt(max(0.0001, dB));
  let l = max(0.0, dot(s.normal, upper))/(0.323 + dA);
  let r = max(0.0, dot(s.normal, lower))/(0.323 + dB);
  let shade = 1.0 - 0.77*smoothstep(0.812, 0.998, 0.5*abs(upper.y + lower.y));
  let direct = 0.237*(l + r)*shade*lampVisibility(s.viewP, -s.v, s.normal);
  let reflected = 0.083/(1.26 + s.d2);
  var stone = clamp(s.film.rgb, vec3f(0.006), vec3f(0.679));
  let tone = dot(stone, lumaWeights);
  stone *= 0.592 + 0.267/(0.181 + tone);
  return vec4f(in.spectrum*mask*((direct + reflected)*stone), 1);
}

fn shelterLight(in: Pool, s: Receiver) -> vec4f {
  // Two finite diffusers above the bench, dimensioned by shelterLens.
  const bay = 0.841;
  const reach = 1.142*0.5;
  const depth = 0.093*0.5;
  let h = in.emitter.w;
  let tangent = vec2f(in.aim.y, -in.aim.x);
  let x = dot(s.v.xz, tangent);
  let f = dot(s.v.xz, in.aim.xy);
  let arch = abs(x) - bay;
  var mask = smoothstep(-0.152, -0.072, s.drop)*(1.0 - smoothstep(h + 0.109, h + 0.457, s.drop));
  mask *= smoothstep(-0.655*in.aim.w - 0.871, -0.562*in.aim.w, f);
  mask *= 1.0 - smoothstep(1.762, 2.936, length(vec2f(x, max(0.0, f - 0.078))));
  if mask < 0.001 { discard; }
  let along = vec3f(tangent.x, 0, tangent.y);
  let a = along*(clamp(x + bay, -reach, reach) - bay) - s.v;
  let b = along*(clamp(x - bay, -reach, reach) + bay) - s.v;
  let left = max(0.0, dot(s.normal, a))*inverseSqrt(max(0.0001, dot(a, a)));
  let right = max(0.0, dot(s.normal, b))*inverseSqrt(max(0.0001, dot(b, b)));
  var direct = left/(1.379 + dot(a, a)) + right/(1.379 + dot(b, b));
  direct *= 0.546*lampVisibility(s.viewP, -s.v, s.normal)*smoothstep(-0.269, 0.427, s.drop);
  let bounce = 0.018 + 0.052*max(0.0, -s.normal.y);
  var material = clamp(s.film.rgb, vec3f(0.009), vec3f(0.634));
  material += 0.155*sqrt(material);
  // Shade only the physical underside. The scene depth already hides it.
  let edge = min(reach - abs(arch), depth - abs(f));
  var lens = smoothstep(-0.003, 0.003, edge)*(1.0 - smoothstep(0.006, 0.014, abs(s.drop)));
  lens *= smoothstep(0.381, 0.827, -s.normal.y);
  return vec4f(in.spectrum*mask*(material*(bounce + direct) + vec3f(1.572*lens)), 1);
}

// Enclosed platforms return light from the broad concrete floor and
// soffit. Keep that light under the upper deck.
fn platformLight(in: Pool, s: Receiver) -> vec4f {
  let h = in.emitter.w;
  let across = abs(dot(s.radius, in.aim.xy));
  let along = abs(dot(s.radius, vec2f(in.aim.y, -in.aim.x)));
  let low = in.aim.z == LOW_RAIL;
  var mask = 1.0 - smoothstep(0.51, 1.514, along*select(1.0, 0.485, low));
  mask *= smoothstep(-0.451, -0.237, s.drop)*(1.0 - smoothstep(1.319, 1.519, s.drop/h));
  mask *= 1.0 - smoothstep(1.954, 2.304, across);
  if mask < 0.001 { discard; }
  let light = -s.v*inverseSqrt(max(0.0001, s.d2));
  var nl = max(0.0, dot(s.normal, light));
  var spread = s.d2/(h*h);
  if low {
    // Extend a ramp light lengthwise to overlap the next fixture.
    spread -= 0.641*along*along;
    nl = mix(nl, max(0.0, s.normal.y), min(0.682, along*0.382));
    mask *= 0.875*(1.0 - smoothstep(1.682, 2.032, across));
  }
  let direct = (0.314 + 0.686*max(0.0, light.y))*nl/(0.768 + spread);
  let floorBounce = 0.094 + 0.083*max(0.0, -s.normal.y);
  let spill = 0.591 + 0.409/(1.0 + 1.21*across*across);
  var concrete = clamp(s.film.rgb, vec3f(0.004), vec3f(0.684));
  let luma = dot(concrete, lumaWeights);
  concrete *= 0.777 + 0.236/(0.154 + luma);
  let grey = (1.0 - smoothstep(0.021, 0.117, luma))*(1.0 - smoothstep(0.016, 0.052, chroma(concrete)));
  concrete = mix(concrete, vec3f(0.108, 0.105, 0.103), grey*0.434);
  // Timber soffits leave a warm fill on sheltered asphalt. Restore
  // the neutral aggregate in direct light, preserving traffic markings.
  if abs(s.film.a - 0.3125) < 0.012 && s.normal.y > 0.714 {
    let dark = 1.0 - smoothstep(0.083, 0.19, luma);
    let tone = max(0.038, dot(concrete, lumaWeights));
    concrete = mix(concrete, tone*vec3f(0.982, 1, 1.012), dark*0.816);
  }
  let point = u.cameraPosition + s.viewDelta;
  let coord = point.xz + point.y*vec2f(0.671, 0.903);
  let fine = 1.0 - smoothstep(5.0, 24.0, s.z);
  var grain = 0.083*(rainNoise(coord*1.564) - 0.5);
  grain += fine*(0.124*(rainNoise(coord*11.81) - 0.5) + 0.356*(rainNoise(coord*74.3) - 0.5));
  let shadow = lampVisibility(s.viewP, -s.v, s.normal);
  let shade = concrete*(0.611*direct*shadow + floorBounce*spill)*(1.0 + grain);
  return vec4f(in.spectrum*shade*mask, 1);
}

// A porch downlight and a short wall sconce illuminate different parts
// of the entrance. Keep the spill in front of the weatherboards.
fn porchLight(in: Pool, s: Receiver) -> vec4f {
  let wall = in.aim.z == SCONCE;
  let f = dot(s.v.xz, in.aim.xy);
  let x = dot(s.v.xz, vec2f(in.aim.y, -in.aim.x));
  var mask: f32;
  if wall {
    mask = smoothstep(-0.428, -0.209, f)*(1.0 - smoothstep(1.14, 2.073, s.d2));
    mask *= smoothstep(-1.519, -0.738, s.drop);
  } else {
    let arc = x*x*0.173 + f*f*0.078;
    mask = smoothstep(-1.43, -0.693, f)*(1.0 - smoothstep(0.497, 1.471, arc));
    mask *= smoothstep(-0.339, -0.074, s.drop)*(1.0 - smoothstep(1.135, 1.546, s.drop/in.emitter.w));
  }
  if mask < 0.001 { discard; }
  let light = -s.v*inverseSqrt(max(0.0001, s.d2));
  let lambert = max(0.0, dot(s.normal, light));
  var flux: f32;
  if wall {
    let hood = 1.0 - 0.587*smoothstep(0.436, 0.983, -light.y);
    flux = 1.314*hood/(0.124 + s.d2);
  } else {
    let cut = 0.301 + 0.699*smoothstep(-0.084, 0.619, light.y);
    flux = 3.749*cut/(0.915 + s.d2);
  }
  let paint = clamp(s.film.rgb, vec3f(0.008), vec3f(0.789));
  let luma = dot(paint, vec3f(0.212, 0.715, 0.073));
  let albedo = paint*(0.792 + 0.276/(0.139 + luma));
  let shade = lampVisibility(s.viewP, -s.v, s.normal);
  let bounce = 0.039 + 0.073*max(0.0, -s.normal.y);
  let reflected = (albedo*(lambert*shade + bounce) + vec3f(0.004))*flux;
  return vec4f(in.spectrum*mask*reflected, 1);
}
`

export const entryDispatch = /* wgsl */ `
  if kind == RISER { return stairLight(in, s); }
  if kind == OPAL { return opalLight(in, s); }
  if kind == BRONZE { return bronzeLight(in, s); }
  if kind == SHELTER { return shelterLight(in, s); }
  if kind == COVERED || kind == LOW_RAIL { return platformLight(in, s); }
  if kind == PORCH || kind == SCONCE { return porchLight(in, s); }
`
