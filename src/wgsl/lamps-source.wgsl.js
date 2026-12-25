import {streetSpectrum, fixtureInputs} from './lamps-common.wgsl.js'

// Numeric values are the fixture tags packed by night-lamps-data.js.
// The closing distance of the cranes follows the marina rather than roads.
export const lampKinds = /* wgsl */ `
const LOCAL = 0.0;
const ARTERIAL = 1.0;
const PATH = 2.0;
const MOTORWAY = 3.0;
const TUNNEL = 4.0;
const BRIDGE = 5.0;
const MAST = 6.0;
const LANTERN = 7.0;
const AVIATION = 8.0;
const MARINE = 9.0;
const DIAMOND = 10.0;
const FLOOD = 11.0;
const LINEAR = 12.0;
const TWIN = 13.0;
const CANOPY = 14.0;
const STATION = 15.0;
const RIBBON = 16.0;
const SODIUM = 17.0;
const PORCH = 18.0;
const SCONCE = 19.0;
const BOARDING = 20.0;
const CRANE = 21.0;
const SERVICE = 22.0;
const WARNING = 23.0;
const SHIP = 24.0;
const STRIP = 25.0;
const SALOON = 26.0;
const COVERED = 27.0;
const PORT_SIDE = 28.0;
const STARBOARD = 29.0;
const MASTHEAD = 30.0;
const STERN = 31.0;
const SHELTER = 32.0;
const WHITE_EDGE = 33.0;
const BLUE_EDGE = 34.0;
const APRON = 35.0;
const BRONZE = 36.0;
const OPAL = 37.0;
const RISER = 38.0;
const REFLECTOR = 39.0;
const RAIL_GUIDE = 40.0;
const LOW_RAIL = 41.0;
const REFLECTED_STRIP = 42.0;
const SPORT = 43.0;
const SPORT_LENS = 44.0;
const PAIRED_SPORT = 45.0;
const PORT_REACH = 4760.0;
`

const entryColours = /* wgsl */ `
  if kind == BRONZE { return vec3f(1, 0.738, 0.423)*salt; }
  if kind == OPAL { return vec3f(1, 0.794, 0.527); }
  if kind == RISER { return vec3f(0.663, 0.781, 1); }
  if kind == REFLECTOR { return vec3f(1, 0.932, 0.792)*salt; }
  if kind == SHELTER {
    // The solar shelter idles after dusk. Both lights come up gradually
    // as a visitor enters the passenger bay.
    let p = u.cameraPosition - in.fixture.xyz;
    let f = dot(p.xz, in.direction.xy);
    let side = abs(dot(p.xz, vec2f(in.direction.y, -in.direction.x)));
    var visitor = smoothstep(-0.683*salt - 0.45, -0.424*salt, f) * (1.0 - smoothstep(1.41, 4.68, f));
    visitor *= (1.0 - smoothstep(1.716, 3.883, side)) * (1.0 - smoothstep(0.814, 1.579, abs(p.y + 0.879)));
    return vec3f(0.942, 0.977, 1) * mix(0.416, 1.0, visitor);
  }
  if kind == PORCH || kind == SCONCE {
    let seed = fract(dot(floor(in.fixture.xz), vec2f(0.5079, 0.4371)));
    let warm = mix(vec3f(1, 0.465, 0.187), vec3f(1, 0.816, 0.579), seed);
    let h = (u.localHours + 12.0) % 24.0 - 12.0;
    let rest = smoothstep(-1.86 + 1.85*seed, 0.53 + 1.7*seed, h) * (1.0 - smoothstep(4.7, 6.55, h));
    return warm*salt*(0.779 + seed*0.458)*(1.0 - rest*select(0.284, 0.614, kind == PORCH));
  }
`

export function sources(entry = false) {
  return fixtureInputs + lampKinds + streetSpectrum + /* wgsl */ `
// The Lightpath wave follows the visitor. Bound it to the deck so cars
// on the interchange below cannot trigger the colour change.
fn pathLED(in: Fixture) -> vec3f {
  let d = u.cameraPosition - in.fixture.xyz;
  let across = dot(d.xz, in.direction.xy);
  let along = dot(d.xz, vec2f(in.direction.y, -in.direction.x));
  var deck = smoothstep(-0.42, 0.17, across) * (1.0 - smoothstep(5.82, 6.44, across));
  deck *= 1.0 - smoothstep(1.16, 2.79, abs(d.y + 0.904));
  let crest = deck * (1.0 - smoothstep(1.7, 10.8, abs(along)));
  let ripple = deck * (1.0 - smoothstep(1.0, 13.0, abs(abs(along) - 12.0)));
  let pulse = 0.5 + 0.5*cos(in.direction.w*0.074 + u.localHours*1.571);
  let pink = mix(vec3f(1, 0.221, 0.354), vec3f(0.694, 0.197, 0.938), pulse);
  let bloom = mix(pink, vec3f(0.519, 0.163, 1), 0.674*ripple);
  return mix(bloom, vec3f(1, 0.572, 0.898), 0.838*crest);
}

fn lampColour(in: Fixture) -> vec3f {
  let kind = in.direction.z;
  let salt = in.direction.w;
  if kind == RIBBON { return pathLED(in); }
  if kind == STRIP { return vec3f(0.951, 0.974, 1); }
  if kind == SALOON { return vec3f(1, 0.873, 0.697); }
  if kind == COVERED || kind == LOW_RAIL { return vec3f(0.912, 0.953, 1)*min(1.0, salt/4.887); }
  if kind == PORT_SIDE { return vec3f(1, 0.016, 0.003); }
  if kind == STARBOARD { return vec3f(0.018, 1, 0.223); }
  if kind == MASTHEAD || kind == STERN { return vec3f(1, 0.962, 0.864); }
  if kind == WHITE_EDGE { return vec3f(1, 0.913, 0.716); }
  if kind == BLUE_EDGE { return vec3f(0.041, 0.196, 1); }
  if kind == APRON { return vec3f(0.918, 0.968, 1); }
  if kind == REFLECTED_STRIP { return vec3f(1, 0.833, 0.491); }
  // An illustrative evening session. The normal dusk fade still
  // controls activation. No overnight sports lighting.
  if kind == SPORT || kind == PAIRED_SPORT || kind == SPORT_LENS {
    let session = smoothstep(15.5, 16.5, u.localHours)*(1.0 - smoothstep(21.5, 22.0, u.localHours));
    return vec3f(0.928, 0.965, 1)*salt*session;
  }
  ${entry ? entryColours.trim() : ''}
  if kind == CANOPY {
    let h = (u.localHours + 12.0) % 24.0 - 12.0;
    let quiet = smoothstep(-0.18, 1.27, h) * (1.0 - smoothstep(4.82, 6.84, h));
    return vec3f(1, 0.611, 0.321)*salt*(1.0 - 0.632*quiet);
  }
  // New road LEDs tend toward 4000 K. Residential roads and traditional
  // lanterns keep a warmer balance than wharves and industrial aprons.
  var white = roadColour(kind, salt);
  if kind == TUNNEL { white = vec3f(1, 0.955, 0.871); }
  if kind == MAST || kind == FLOOD { white = vec3f(0.901, 0.943, 1); }
  if kind == AVIATION { white = vec3f(1, 0.018, 0.004); }
  if kind == MARINE { white = vec3f(0.059, 1, 0.536); }
  if kind == DIAMOND { white = vec3f(0.075, 0.889, 1); }
  if kind == LINEAR || kind == STATION {
    white = mix(vec3f(0.94, 0.851, 0.706), vec3f(0.934, 0.927, 1), salt);
  }
  if kind == TWIN { white = vec3f(1, 0.714, 0.432); }
  if kind == SODIUM { white = vec3f(1, 0.564, 0.197); }
  if kind == BOARDING { white = vec3f(1, 0.691, 0.417); }
  if kind == CRANE { white = mix(vec3f(1, 0.853, 0.647), vec3f(0.944, 0.963, 1), salt); }
  if kind == SERVICE { white = vec3f(0.944, 0.964, 1); }
  if kind == WARNING { white = vec3f(1, 0.015, 0.004); }
  if kind == SHIP { white = mix(vec3f(1, 0.583, 0.279), vec3f(1, 0.832, 0.614), salt); }
  return white*nightDimmer(kind, salt, in.fixture.xz);
}
`
}
