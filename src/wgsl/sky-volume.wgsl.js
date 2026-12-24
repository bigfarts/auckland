import { sampled } from './sky-common.wgsl.js'

// The two passes share all weather inputs up through fibreTable. Keep
// this prefix in one place so density and shadow always use the same
// snapshot of wind, layers, field and time.
export const weatherFields = /* wgsl */ `
  @align(16) stratusTable: f32,
  windOffset: vec2f,
  weatherTime: f32,
  cloudBase: f32,
  cloudCover: f32,
  rainLevel: f32,
  mistDensity: f32,
  sunVector: vec3f,
  cloudField: vec3f,
  cloudLayers: vec4f,
  iceTurn: vec2f,
  fibreTable: f32,`

// All positions below are kilometres in the local tangent frame.
// Lower clouds, their lighting, and the ground shadow integrate the
// same moving density field, including the de-lit stratus survey.
export const volume = /* wgsl */ `
${sampled('weatherVolume', 32, '3d')}
${sampled('stratus', 34)}
${sampled('cirrus', 36)}

const yaw = mat2x2f(0.82913, -0.55906, 0.55906, 0.82913);

fn climateOrigin() -> vec2f {
  return vec2f(13.236, -15.428) + 0.284*scene.cloudField.xy;
}

fn deckUV(ground: vec2f) -> vec2f {
  return yaw*ground*0.1876 + vec2f(0.172, 0.389);
}

fn baseHeight() -> f32 {
  return max(0.087, 0.001*scene.cloudBase);
}

fn broken() -> f32 {
  return 1.0 - smoothstep(0.465, 0.814, scene.cloudCover);
}

fn convection() -> f32 {
  return smoothstep(0.174, 0.422, scene.sunVector.y);
}

fn coupling() -> f32 {
  return (1.0 - smoothstep(0.042, 0.323, scene.sunVector.y)) *
         (1.0 - smoothstep(0.45, 0.77, scene.cloudCover));
}

fn depthKm() -> f32 {
  return 0.751 + 1.035*scene.cloudCover + 0.468*scene.rainLevel - 0.491*coupling();
}

fn opticalScale() -> f32 {
  return 17.9 + 8.0*scene.rainLevel + 6.48*broken()*(1.0 - coupling());
}

fn cells(p: vec3f, lod: f32) -> vec4f {
  return textureSampleLevel(weatherVolume, weatherVolumeSampler, p, lod);
}

// The shadow's red channel belongs to direct sun. Green and blue carry
// inversion height and opacity. Both are periodic under translation and
// independent of the position of the moving shadow box.
fn mistField(q: vec2f) -> vec2f {
  let rolls = cells(vec3f(q*vec2f(4.0, 6.0), 0.264), 0.0);
  let shifted = q + 0.0124*(rolls.ga - vec2f(0.5));
  let mass = cells(vec3f(shifted*vec2f(6.0, 12.0), 0.653), 0.0);
  let curls = cells(vec3f(shifted*vec2f(17.0, 22.0) + 0.133*(mass.gr - vec2f(0.5)), 0.723), 0.0);
  let height = 0.344*rolls.b + 0.347*mass.r + 0.139*mass.g + 0.17*curls.r;
  let opacity = 0.218*rolls.r + 0.352*mass.a + 0.257*curls.g + 0.173*curls.a;
  let adjustment = vec2f(1.78, 1.531) * (vec2f(height, opacity) - vec2f(0.492));
  return clamp(vec2f(0.5) + adjustment, vec2f(0.0), vec2f(1.0));
}

struct Droplets {
  erosion: f32,
  optics: f32,
}

fn smallDroplets(q: vec3f, billow: vec4f, lod: f32, evolution: f32, cool: f32,
                 h: f32, structure: f32, connected: f32, cumulus: f32, updraft: f32) -> Droplets {
  // Match the filter footprint to the scale of each octave. A step
  // across a dense top can cover many strands of the smallest field.
  var fine = vec3f(yaw*q.xz, q.y) + cool*vec3f(0.124, 0.088, 0.082)*(billow.gra - vec3f(0.5));
  fine.z *= 1.0 + 0.437*cool;
  let tufts = cells(fine*0.614 + vec3f(0.172, 0.684, 0.717-evolution*2.71), lod-1.501 + 0.351*updraft);
  let curl = fine.yzx + 0.096*cool*(tufts.arg - vec3f(0.5));
  let wisps = cells(curl*2.72 + vec3f(0.47-evolution*1.46, 0.563, 0.71), lod-0.216 + 0.563*updraft);
  var erosion = (0.153+0.044*cool)*(tufts.r-0.49) + (0.129+0.035*cool)*(tufts.g-0.53) + 0.092*(tufts.a-0.53);
  erosion += (0.078+0.038*cool)*(wisps.r-0.57) + 0.062*(wisps.g-0.58) + 0.044*(wisps.a-0.552);

  // Condensate is continuous inside a plume. Near a sunlit boundary
  // turbulent air cuts small lobes out of the updraft.
  let height = smoothstep(0.018, 0.199, h);
  let fringe = 1.0 - smoothstep(0.046, 0.192, abs(structure));
  let edge = 0.098*(tufts.g-0.522) + 0.059*(wisps.a-0.535);
  erosion += edge*fringe*cumulus;
  // The two cellular channels describe nested billows. Weight them
  // more strongly than the fine turbulence near a rising cap.
  let lobe = 0.81*tufts.g + 0.19*tufts.a;
  let cap = updraft*(0.28 + 0.27*height);
  let rounded = 0.354*(lobe - 0.53) + 0.113*(tufts.r - 0.5) + 0.113*(wisps.a - 0.54);
  erosion = mix(erosion, rounded, cap);
  erosion *= mix(0.63, 0.889, cool) + mix(0.37, 0.111, cool)*height;
  erosion *= 1.0 - connected*(0.266-0.182*height);

  var optics = 1.0;
  if (cool > 0.01) {
    // Large thermal rolls entrain dry air, tearing small holes through
    // the lower droplets in a bank of intermittent condensation.
    let humidity = 0.72*tufts.g + 0.53*tufts.a + 0.42*wisps.g + 0.24*wisps.r;
    let damp = smoothstep(0.715, 1.178, humidity);
    optics = mix(1.0, 0.141 + 1.527*damp*damp, cool);
    erosion += cool*(0.068*(damp-0.655) - 0.036*(1.0-height));

    // Resolve strands of condensate along the updraft at short range.
    // Fade them out as the integration step grows.
    let wispy = cool * (1.0 - smoothstep(0.672, 2.139, lod));
    if (wispy > 0.104) {
      let thread = fine + vec3f(0.026, 0.032, 0.019)*(wisps.agr - vec3f(0.5));
      let address = thread*vec3f(11.214, 11.214, 3.01) + vec3f(0.361, 0.719, 0.27-evolution);
      let droplets = cells(address, lod-0.734 + 1.778*updraft);
      let liquid = dot(droplets.rga, vec3f(0.462, 0.263, 0.275));
      let curls = smoothstep(0.296, 0.752, liquid) - 0.5;
      erosion += (0.124 + 0.038*cumulus*fringe)*curls*wispy;
      optics *= 1.0 + 1.121*curls*wispy;
    }
  }
  return Droplets(erosion, optics);
}

fn vapour(p: vec3f, lod: f32, detailed: bool) -> f32 {
  var h = (p.y - baseHeight()) / depthKm();
  if (h <= -0.096 || h >= 1.105) { return 0.0; }

  let ground = p.xz - 0.001*scene.windOffset + climateOrigin();
  let shear = cells(vec3f(ground/16.84, 0.451), 0.0);
  let weather = cells(vec3f(ground/39.8, 0.574), 0.0);
  let cover = scene.cloudCover;
  let overcast = smoothstep(0.551, 0.972, cover);
  h += (0.104 + 0.268*overcast)*(weather.g-0.492);
  var curl = ground + 0.373*(weather.ga - vec2f(0.5)) + 0.585*(shear.ra - vec2f(0.5));
  curl += vec2f(0.257, -0.124)*(h-0.33);
  let q = vec3f(curl.x*0.69, p.y*1.039, curl.y);
  let evolution = scene.weatherTime*0.00027;

  // The ray footprint grows quickly near the horizon. Keep the large
  // cells and band-limit droplets smaller than a march step.
  let broadLod = select(lod, max(0.0, lod-3.16), detailed);
  let lift = smoothstep(0.066, 0.822, scene.sunVector.y)*broken();
  let rolls = q * vec3f(1.0-0.216*lift, 1.0, 1.0-0.165*lift);
  let billow = cells(rolls*0.137 + vec3f(0.446, 0.126-evolution-0.168*lift, 0.671), broadLod);
  var cool = max(coupling(), 0.491*broken());
  var layer = (0.541 - 0.25*cool - 0.073*lift)*(weather.r-0.5)
            + 0.144*(weather.a-0.54) + 0.136*(shear.g-0.512);
  layer += (0.319-0.041*cool)*(billow.r-0.5)
         + (0.278-0.035*cool+0.038*lift)*(billow.g-0.512) + 0.118*(billow.a-0.512);
  let connected = broken()*smoothstep(0.143, 0.37, cover);

  // The diurnal mixed layer supports more liquid water than a cool,
  // stable morning. The response is fitted to angular cloud cover.
  let mixing = (0.273-0.469*cover)*lift*smoothstep(0.115, 0.302, cover);
  layer += (cover + mixing - 0.5)*0.661 - 0.013 - 0.112*cool;
  layer += 0.078*smoothstep(0.62, 0.977, cover) - 0.31*(1.0 - smoothstep(0.0, 0.22, cover));
  let condensation = h;
  h += (overcast*0.184 + 0.158*lift)*(billow.r-0.5);

  // Weak low-sun convection leaves shallower, separated cells. Dry
  // channels stop long slant paths merging distant tufts into a sheet.
  if (cool > 0.001) {
    let drift = (yaw*ground)*vec2f(0.281, 0.068);
    let pockets = cells(vec3f(drift, 0.68-0.69*evolution), broadLod);
    layer += cool*(0.289*(pockets.r-0.519) + 0.287*(pockets.a-0.526) + 0.087*(billow.a-0.518));

    // Broad lifts support vigorous towers. Downdrafts sweep out the
    // space between them as humidity changes over several kilometres.
    let humidity = 0.511*shear.b + 0.159*pockets.b + 0.33*weather.g;
    let plume = smoothstep(0.317, 0.697, humidity);
    let converging = connected*(plume-0.504);
    layer += converging*(0.174+0.098*lift) - 0.029*connected*cool;
    h -= converging*(0.073+0.138*lift);
    h += cool*(0.248*(billow.a-0.5) + 0.235*(shear.g-0.5) + 0.073*(pockets.r-0.5) + 0.211*(pockets.a-0.5));
  }
  if (overcast > 0.01 && scene.stratusTable > 0.5) {
    // Bright gaps in the measured sheet indicate a higher, thinner base.
    let gap = textureSampleLevel(stratus, stratusSampler, deckUV(ground), 2.736).r - 0.502;
    h -= 0.116*gap*overcast;
    layer -= 0.088*gap*overcast;
  }
  h = mix(h, condensation, connected*(0.721 - 0.552*smoothstep(0.118, 0.447, condensation)));
  let bank = (0.329+0.048*cool-0.148*lift) * pow(max(0.0, (h-0.19)*1.242), 1.87);
  let foot = 0.54 * (1.0 - smoothstep(-0.01 + 0.024*cool + 0.04*connected, 0.143 + 0.044*cool - 0.021*connected, h));
  // Deep updrafts support taller domes than the surrounding cloud.
  let updraft = connected*convection();
  let tower = updraft*smoothstep(0.221, 0.672, h)*smoothstep(0.046, 0.22, layer);
  let structure = layer - bank*(1.0 - 0.398*tower) - foot;
  if (structure < -0.108) { return 0.0; }

  let cumulus = connected * (1.0 - coupling());
  var droplets = Droplets(0.0, 1.0);
  if (detailed) {
    cool = max(cool, 0.754*broken());
    droplets = smallDroplets(q, billow, lod, evolution, cool, h, structure, connected, cumulus, updraft);
  }
  var density = clamp((structure + droplets.erosion)*(5.81 + 1.94*connected) + 0.029, 0.0, 1.0);
  density *= mix(1.0, 0.748*droplets.optics*pow(density, 0.385), cool);
  density *= smoothstep(-0.108, -0.053, structure);
  density *= 1.0 + cumulus*(smoothstep(0.0, 0.358, density)*0.443 - 0.157);
  density *= 1.0 + 0.127*updraft*smoothstep(0.1, 0.61, density);
  density *= smoothstep(-0.044, 0.042, h) * (1.0 - smoothstep(0.896, 1.012, h));
  return density;
}
`
