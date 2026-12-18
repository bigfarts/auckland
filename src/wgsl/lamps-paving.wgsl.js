// The survey grid and its chipseal scale must match ground-finish.js.
// Keep gradients in the shared frame while moving between street blocks.
export function paving(binding) {
  return /* wgsl */ `
@group(1) @binding(${binding}) var aku_lampStone_tex: texture_2d<f32>;
@group(1) @binding(${binding + 1}) var aku_lampStone_smp: sampler;
@group(1) @binding(${binding + 2}) var aku_lampChips_tex: texture_2d<f32>;
@group(1) @binding(${binding + 3}) var aku_lampChips_smp: sampler;

const survey = mat2x2f(0.9240773738091304, -0.3822054515754854,
                       0.3822054515754854,  0.9240773738091304);
const surveyOrigin = vec2f(-199.74371, -67.51509);

fn weatheredAsphalt(kind: f32) -> bool {
  return kind == LOCAL || kind == ARTERIAL || kind == MOTORWAY || kind == TUNNEL || kind == BRIDGE;
}

// Approximate the illuminated road by a broad emitter on the street
// side of the kerb. Its finite spread gives a soft horizon on walls.
fn pavingBounce(s: Receiver, aim: vec2f, height: f32, spill: f32) -> vec3f {
  let n = s.normal;
  let toRoad = vec3f(aim.x*0.364 - s.radius.x, -max(0.035, height), aim.y*0.364 - s.radius.y);
  let angle2 = 1.0/(1.461 + dot(toRoad, toRoad));
  let mean = dot(n, toRoad)*sqrt(angle2);
  let width = (0.033 + 0.504*(1.0 - n.y*n.y))*angle2;
  let transport = 0.5*(mean + sqrt(max(0.0, mean*mean + width)));
  let band = smoothstep(-0.231, -0.02, height)*(1.0 - smoothstep(1.07, 1.423, height));
  let weight = spill*band*transport*angle2*(1.0 - smoothstep(0.383, 0.854, n.y));
  let tint = clamp(s.film.rgb, vec3f(0.006), vec3f(0.493));
  let grey = dot(tint, lumaWeights);
  return tint*(0.076 + 0.018/(0.147 + grey))*weight;
}

fn chipseal(s: Receiver, light: vec3f, view: vec3f, nl: f32, wet: f32, flux: f32,
            reflectance: vec3f, luma: f32, dx: vec2f, dy: vec2f, incoming: vec3f) -> vec3f {
  let metric = surveyOrigin + survey*(u.cameraPosition + s.viewDelta).xz;
  let detail = textureSampleGrad(aku_lampChips_tex, aku_lampChips_smp,
                                 metric/4.65, dx/4.65, dy/4.65).rgb*2.0 - vec3f(1);
  let chips = textureSampleGrad(aku_lampStone_tex, aku_lampStone_smp,
                                metric*0.534, dx*0.534, dy*0.534).g;
  let exposed = smoothstep(0.034, 0.151, chips);
  let close = (1.0 - smoothstep(27.0, 62.0, s.z))*(1.0 - 0.737*wet);
  let paint = smoothstep(0.089, 0.247, luma);
  let slope = transpose(survey)*detail.xy/max(0.42, detail.z);
  let coarse = normalize(s.normal + vec3f(slope.x, 0, slope.y)*mix(0.532, 0.276, paint));
  let lightDelta = clamp(dot(coarse - s.normal, light), -0.324, 0.324);
  let grain = reflectance*lightDelta + reflectance*((exposed - 0.431)*0.221*max(0.171, nl));
  let textured = incoming + flux*close*(1.0 - 0.43*paint)*grain;
  // A weak broad return survives on dry aggregate at grazing incidence.
  let halfWay = lampHalfVector(light, view);
  let nh = max(0.0, dot(coarse, halfWay));
  let nv = saturate(dot(coarse, view));
  let polish = pow(nh, 14.73)*(0.0061 + 0.0164*pow(1.0 - nv, 3.0));
  return max(textured + vec3f(flux*close*polish*(0.413 + 0.842*exposed)), vec3f(0));
}

fn wetGloss(s: Receiver, light: vec3f, view: vec3f, wet: f32, flux: f32) -> f32 {
  let surface = u.cameraPosition + s.viewDelta;
  let lake = wetPile(surface, s.normal, u.wetness);
  let fine = 1.0 - smoothstep(23.0, 143.0, s.z);
  let r = surface.xz*4.8;
  let noise = vec2f(rainNoise(r), rainNoise(r.yx + vec2f(18.6))) - vec2f(0.5);
  let normal = normalize(s.normal + vec3f(noise.x, 0, noise.y)*fine*(0.097 - 0.074*lake));
  let h = lampHalfVector(light, view);
  let nh = max(0.0, dot(normal, h));
  let hv = max(0.0, dot(h, view));
  let a = mix(0.219, 0.047, lake);
  let a2 = a*a + 0.00041*(1.0 - fine);
  let b = nh*nh*(a2 - 1.0) + 1.0;
  let distribution = a2/max(0.000004, 3.141593*b*b);
  let nv = abs(dot(normal, view));
  let geometry = 1.0/max(0.14, 4.0*(nv*(1.0 - a) + a));
  let fresnel = 0.032 + 0.968*pow(1.0 - min(1.0, hv), 5.0);
  return min(4.32, distribution*geometry*fresnel*wet*flux*0.334);
}
`
}
