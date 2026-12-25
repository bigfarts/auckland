import * as Shading from './shading.wgsl.js'
import {clayGrain,firedCourse,paintFinish} from './street-functions.wgsl.js'

export const glass=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
${Shading.surfaceColourGlass}
${Shading.surfaceProperties}
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.physicalSky}
${Shading.localIrradianceRoad}
${Shading.distanceFade}
    let totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    let totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    var outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
    let eye = normalize(fragmentIn.vViewPosition);
    let angle = 1f - min(1f, abs(dot(normal, eye)));
    let reflected = transformNormalByInverseViewMatrix(reflect(-eye, normal), scene.viewMatrix);
    let environment = min(vec3f(3f), textureSampleLevel(reflectedStreetMap, reflectedStreetSampler,
            streetRay(reflected, fragmentIn.vViewPosition, 0.55f), 0.55f).xyz);
    let footprint = fwidth(fragmentIn.paneUV);
    if (all(fragmentIn.paneUV < vec2f(-3.5))) {
        let modules = -fragmentIn.paneUV - vec2f(4.0);
        outgoingLight = photovoltaic(modules, footprint, totalDiffuse, totalSpecular, environment, angle);
    } else {
        outgoingLight = furnishedPane(outgoingLight, normal, eye, environment, angle);
    }
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, 1f);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}

// Integrate each narrow periodic line over its projected pixel width.
// Approach the mean coverage as the grid becomes too fine to resolve.
fn laminateGrid(uv: vec2f, span: vec2f, fill: vec2f) -> vec2f {
    let px = max(span, vec2f(0.00001));
    let gap = vec2f(0.5) - abs(fract(uv) - vec2f(0.5));
    let visible = clamp(0.5*(px+fill) - gap, vec2f(0.0), min(px, fill)) / px;
    return mix(visible, fill, smoothstep(vec2f(0.38), vec2f(0.91), px));
}

fn photovoltaic(uv: vec2f, px: vec2f, diffuse: vec3f, specular: vec3f,
                 environment: vec3f, angle: f32) -> vec3f {
    // Model the conductors beneath the antireflective cover. A typical
    // half-cell layout has six columns split into two banks of ten rows.
    let frame = laminateGrid(uv, px, vec2f(0.018, 0.011));
    let grid = vec2f(6.0, 20.0);
    let cells = laminateGrid(uv*grid, px*grid, vec2f(0.013, 0.018));
    let pitch = vec2f(30.0, 2.0);
    let bus = laminateGrid(uv*pitch, px*pitch, vec2f(0.019, 0.009));
    let conductors = max(cells.x, cells.y)*0.19 + bus.x*0.095 + bus.y*0.30;
    let resolve = 1.0 - smoothstep(0.038, 0.26, max(px.x, px.y));
    let join = min(0.92, max(frame.x, frame.y)*0.8 + conductors*resolve);
    let silicon = diffuse * vec3f(1.42, 1.05, 0.78);
    let silver = vec3f(8.35, 8.58, 8.75) * dot(diffuse, vec3f(0.21, 0.72, 0.07));
    let coat = 0.064 + 0.46*pow(angle, 4.4);
    return mix(silicon, silver, join) + 0.47*specular + coat*environment;
}

fn furnishedPane(outgoingLight: vec3f, normal: vec3f, eye: vec3f, environment: vec3f, angle: f32) -> vec3f {
    let worldN = viewToWorldRotation() * normal;
    let worldEye = viewToWorldRotation() * eye;
    let U = normalize(cross(vec3f(0.0001f, 1f, 0f), worldN));
    let facing = max(0.12f, abs(dot(worldEye, worldN)));
    let ray = -vec2f(dot(worldEye, U), worldEye.y) / vec2(facing);
    let curtainUV = fragmentIn.paneUV + ray * vec2f(0.128f, 0.073f);
    let seed = fract(9.41f * fragmentIn.vColor.x + 23.71f * fragmentIn.vColor.z);
    let a = curtainUV.x * (47f + 15f * seed) + seed * 43f;
    let fold = 0.65f + 0.233f * sin(a + 0.3f * sin(a * 1.87f)) + 0.094f * sin(a * 2f + seed);
    let gap = mix(0.12f, 0.47f, seed);
    let fabric = smoothstep(gap - 0.047f, gap + 0.037f, abs(curtainUV.x - 0.5f) + 0.04f * sin(curtainUV.y * 5f
            + seed));
    let cloth = mix(vec3f(0.098f, 0.092f, 0.081f), vec3f(0.215f, 0.18f, 0.141f), vec3(seed)) * fold;
    let channel = min(min(fragmentIn.paneUV.x, fragmentIn.paneUV.y), min(1f - fragmentIn.paneUV.x,
            1f - fragmentIn.paneUV.y));
    let inset = 0.26f + 0.74f * smoothstep(0f, 0.082f, channel);
    let mid = fragmentIn.paneUV - vec2(0.5f);
    var edgeChoice: f32;
    if (abs(ray.x) < 0.0001f) {
        edgeChoice = 0.0001f;
    } else {
        edgeChoice = ray.x;
    }
    var edgeChoice2: f32;
    if (abs(ray.y) < 0.0001f) {
        edgeChoice2 = 0.0001f;
    } else {
        edgeChoice2 = ray.y;
    }
    let edge = (sign(ray) * vec2f(1.58f, 0.78f) - mid) / vec2f(edgeChoice, edgeChoice2);
    let travel = min(3.41f, min(edge.x, edge.y));
    let farUV = mid + ray * travel;
    let horizontal = step(edge.y, edge.x);
    let ledge = 1f - smoothstep(0.021f, 0.04f, abs(farUV.y - 0.176f));
    var room = vec3f(0.021f, 0.019f, 0.017f) * (0.41f + 0.48f * horizontal + 0.43f * sin(3.7f * farUV.x + seed)
        + 0.175f * ledge);
    room += vec3f(0.028f, 0.035f, 0.042f) * smoothstep(0.41f, 0.54f, farUV.y);
    let curtainLight = 0.28f + 0.72f * smoothstep(0f, 0.26f, dot(outgoingLight, vec3f(0.31f, 0.6f, 0.09f))
        + 0.025f);
    let interior = mix(room, cloth * curtainLight, vec3(fabric)) * inset;
    let fresnel = 0.121f + 0.44f * pow(angle, 3.7f);
    return outgoingLight * 0.32f + interior + environment * fresnel;
}
`

export const rock=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColourRock}
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const archScreen=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    diffuseColor *= fragmentIn.vColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
${Shading.surfaceProperties}
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.physicalSky}
${Shading.localIrradianceRoad}
${Shading.distanceFade}
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const archBlock=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let metres = fragmentIn.vMapUv;
    var raw = metres * vec2f(2.5f, 5f);
    let pixel = clamp(fwidth(raw) * 0.545f, vec2f(0.0001f), vec2f(0.71f));
    let floorResult = floor(raw.y);
    raw.x += 0.5f * (floorResult - floor(floorResult / 2f) * 2f);
    let brickId = floor(raw);
    let grit = fract(dot(fract(brickId * vec2f(0.15661f, 0.29621f)), vec2f(19.817f, 38.931f)));
    let margin = vec2(0.5f) - abs(fract(raw) - vec2(0.5f));
    let joint = smoothstep(vec2f(0.0125f, 0.025f) - pixel, vec2f(0.0125f, 0.025f) + pixel, margin);
    let mask = mix(joint.x * joint.y, 1f, smoothstep(0.076f, 0.282f, max(pixel.x, pixel.y)));
    let lip = 1f - smoothstep(0.023f - pixel.y, 0.039f + pixel.y, abs(fract(raw.y) - 0.028f));
    let pores = textureSample(mapMap, mapSampler, metres * 0.662f).x;
    var blockColour = vec3(0.643f + 0.593f * pores + 0.173f * grit);
    blockColour *= 1f - 0.181f * lip * (1f - smoothstep(0.013f, 0.141f, pixel.y));
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.532f, 0.524f, 0.513f), blockColour, vec3(mask)),
        diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let dHdxy_fwdResult = dHdxy_fwd();
    normal = perturbNormalArb(-fragmentIn.vViewPosition, normal, dHdxy_fwdResult, faceDirection);
${Shading.surfaceProperties}
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.physicalSky}
${Shading.localIrradianceRoad}
${Shading.distanceFade}
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

const firedBond=`
${firedCourse}
${clayGrain}
// The full wall scan already contains rough joints and broken edges.
// Replace the centre of each stretcher only. Keep derivatives in the
// original, continuous wall coordinates through every cell boundary.
fn firedFace(tex: texture_2d<f32>, samp: sampler, uv: vec2f) -> vec3f {
    let scan = textureSample(tex, samp, uv).xyz;
    let dx = dpdx(uv);
    let dy = dpdy(uv);
    let footprint = 1024f * max(length(dx), length(dy));
    if (footprint >= 30f) { return scan; }
    let course = floor(uv.y * 14f + 0.178f);
    let tileY = floor(course / 14f);
    let origin = firedCourse(course - tileY * 14f);
    let column = floor((uv.x * 1024f - origin.x) / 204.8f + 0.5f);
    let local = uv * 1024f - origin - vec2f(column * 204.8f, tileY * 1024f);
    let interior = 1f - smoothstep(vec2f(55f, 15f), vec2f(81f, 26f), abs(local));
    let seed = clayGrain(vec2f(column, course) + vec2f(13.74f, 21.95f));
    let pick = seed.zy * vec2f(5f, 14f);
    let face = firedCourse(pick.y) + vec2f(floor(pick.x) * 204.8f, 0f);
    let scale = select(vec2f(-0.86f, -0.79f), vec2f(0.86f, 0.79f), fract(pick) > vec2f(0.5f));
    let chip = (face + local * scale) / 1024f;
    let tint = textureSampleGrad(tex, samp, chip, dx * scale, dy * scale).xyz;
    let strength = 0.92f * (1f - smoothstep(11f, 30f, footprint));
    return mix(scan, tint, vec3f(strength * interior.x * interior.y));
}
`

export const archBrick=`
${firedBond}
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let fired = firedFace(mapMap, mapSampler, fragmentIn.vMapUv);
    let clayTone = fired * vec3f(6.186f, 11.08f, 15.191f);
    let silica = dot(clayTone, vec3f(0.417f, 0.409f, 0.174f));
    diffuseColor = vec4f(diffuseColor.xyz * clamp(vec3(0.537f) + mix(vec3(silica), clayTone, vec3(0.58f))
            * 0.475f, vec3(0.53f), vec3(1.94f)), diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
    let dHdxy_fwdResult = dHdxy_fwd();
    normal = perturbNormalArb(-fragmentIn.vViewPosition, normal, dHdxy_fwdResult, faceDirection);
${Shading.surfaceProperties}
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.physicalSky}
${Shading.localIrradianceRoad}
${Shading.distanceFade}
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const ribSlope=`
// Nominal 25 mm flat, 65 mm foot and 29 mm rise. Integrate the two
// sloping webs over the pixel so subpixel ribs cancel in the distance.
fn ribWeb(phase: f32, span: f32) -> vec2f {
    let left = sheetJoin(phase + 32.5f/190f, 20f/190f, span);
    let right = sheetJoin(phase - 12.5f/190f, 20f/190f, span);
    return vec2f(left, right);
}

fn ribSlope(phase: f32, span: f32) -> f32 {
    let web = ribWeb(phase, span);
    return (29f / 20f) * (web.y - web.x);
}
`

export const corrugateAxis=`
// Recover transverse slope only on resolved standard corrugations.
// One 4.65 m scan has 61 waves. Integrating its native tangent slopes
// gives 18.83 mm of relief. A common NZ profile is 17.5 mm deep.
// getTangentFrame gives its two axes a shared scale, so the tile
// aspect and normalScale otherwise reduce this to about 8.9 mm.
// Integrating the mean slope of the 61-wave scan gives 9.039 mm at
// its first harmonic and -0.288 mm at the third, after normalising
// peak-to-trough depth to 17.5 mm. Use cos(3a) = 4c^3 - 3c to recover
// height from the phase relative to the measured crest.
fn ironHeight(c: f32) -> f32 {
    return c * (0.009902f - 0.001152f * c * c);
}
fn ironRay(phase: f32, look: vec2f, weight: f32) -> vec2f {
    if (weight <= 0f) { return vec2f(0f); }
    let pitch = 4.65f / 61f;
    let origin = fract(phase - 0.0217f);
    let ratio = weight * look.x / pitch;
    // Intersect the camera ray with the periodic sheet. The transverse
    // fade keeps the mapping monotone before one crest occludes another.
    var delta = 0f;
    for (var k = 0; k < 2; k++) {
        let angle = 6.2831853f * (origin + delta);
        let c = cos(angle);
        let slope = -6.2831853f * sin(angle) * (0.009902f - 0.003456f * c * c);
        delta -= (delta - ratio * ironHeight(c)) / (1f - ratio * slope);
    }
    // Near the skyline limit the displacement along the ridge valleys.
    let drift = clamp(look.y, -4f, 4f);
    let rise = ironHeight(cos(6.2831853f * (origin + delta)));
    return vec2f(look.x, drift) * (weight * rise);
}
// The nearest high point seen from the Sun bounds the shadow from
// every later wave. Find where the light is tangent to the rising face,
// then intersect that line with the actual surface under this pixel.
fn ironShade(phase: f32, sun: vec2f, span: f32) -> f32 {
    let pitch = 4.65f / 61f;
    let altitude = sun.y / max(0.00001f, abs(sun.x));
    if (altitude <= 0f) { return 0f; }
    if (altitude >= 0.8163f) { return 1f; }
    let rise = altitude * pitch;
    let slope = rise / 6.2831853f;
    // If s is minus sine of the angle, h' is proportional to
    // s*(0.006446 + 0.003456*s^2) on the face meeting the crest.
    var s = min(1f, slope / 0.006446f);
    for (var k = 0; k < 3; k++) {
        let u = s * s * 0.003456f;
        s -= (s * (0.006446f + u) - slope) / (0.006446f + 3f * u);
    }
    let origin = fract(phase * sign(sun.x));
    let reach = fract(-asin(min(1f, s)) / 6.2831853f - origin);
    let crest = ironHeight(sqrt(max(0f, 1f - s * s)));
    let blocker = crest - ironHeight(cos(6.2831853f * origin)) - reach * rise;
    // Smooth the edge over a pixel and the angular width of the Sun.
    let edge = 0.00021f + 0.025f * span;
    return 1f - smoothstep(0f, 2f * edge, blocker);
}
// Diffuse exchange across a trough. The first four harmonics of the
// measured section approximate the fraction of sky replaced by metal,
// and the fraction of sunlight returned by the opposite bank. Limit
// the low-angle component once the next crest shades that bank.
fn ironExchange(phase: f32, light: vec2f) -> vec2f {
    let angle = fract(phase) * 6.2831853f;
    let c = cos(angle);
    let s = sin(angle);
    let c2 = 2f * c * c - 1f;
    let t = 2f * c * s;
    let waves = vec4f(c, c2, 2f * c * c2 - c, 2f * c2 * c2 - 1f);
    let sideways = vec4f(s, t, 2f * c * t - s, 2f * c2 * t);
    let covered = 0.108837f + dot(waves, vec4f(-0.064245f, -0.054353f, 0.004789f, 0.004369f));
    let high = 0.0935f + dot(waves, vec4f(-0.0551f, -0.0478f, 0.0053f, 0.0039f));
    let side = dot(sideways, vec4f(-0.0656f, 0.0139f, 0.0060f, 0.0022f));
    let lift = max(0f, light.y);
    let across = clamp(light.x, -1.85f * lift, 1.85f * lift);
    let low = smoothstep(0f, 0.245f, lift / max(0.001f, abs(light.x)));
    return max(vec2f(0f), vec2f(covered, low * (lift * high + across * side)));
}
fn ironWeight(wave: vec2f, across: vec2f, span: f32, slope: f32) -> f32 {
    let pitch = abs(dot(across, wave)) / max(1e-10f, dot(wave, wave));
    let metric = 1f - smoothstep(0.002f, 0.006f, abs(pitch - 4.65f/61f));
    return metric * (1f - smoothstep(0.7f, 1.25f, abs(slope)))
        * (1f - smoothstep(0.09f, 0.32f, span));
}
fn corrugateAxis(tangent: vec3f, axis: vec3f, scale: f32, weight: f32) -> vec3f {
    let depth = 17.5f / 18.83f / max(scale, 0.01f);
    return mix(tangent, axis * depth, weight);
}
`

export const archIron=`
${ribSlope}
${corrugateAxis}
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    // Use a nominal NZ five-rib cross-section only when the optical
    // spacing agrees to within 5%. Four repeats make one sheet cover.
    let ribMM = fragmentIn.vColor.w;
    let folded = abs(ribMM - 190f) < 9.5f;
    // The scan contains 61 cycles. Its U includes the measured spacing
    // when available. Anchor sheet edges and fasteners to actual crests.
    let phase = fragmentIn.vNormalMapUv.x * 61f;
    let wave = vec2f(dpdx(phase), dpdy(phase));
    let span = max(0.0001f, abs(wave.x) + abs(wave.y));
    let wide = ribMM > 0f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    var tbn = getTangentFrame(-fragmentIn.vViewPosition, normal, fragmentIn.vNormalMapUv);
    tbn[0] *= faceDirection;
    tbn[1] *= faceDirection;
    let nonPerturbedNormal = normal;
    let viewDX = dpdx(fragmentIn.vViewPosition);
    let viewDY = dpdy(fragmentIn.vViewPosition);
    var weight = 0f;
    var shift = vec2f(0f);
    var axis = vec3f(0f);
    if (!wide && span < 0.32f) {
        let across = tbn[0] * inverseSqrt(max(1e-8f, dot(tbn[0], tbn[0])));
        let delta = vec2f(dot(viewDX, across), dot(viewDY, across));
        let along = tbn[1] * inverseSqrt(max(1e-8f, dot(tbn[1], tbn[1])));
        let eye = fragmentIn.vViewPosition;
        let look = vec2f(dot(eye, across), dot(eye, along)) / max(0.0001f, dot(eye, normal));
        weight = ironWeight(wave, delta, span, look.x);
        axis = across;
        shift = ironRay(phase, look, weight);
        tbn[0] = corrugateAxis(tbn[0], across, scene.normalScale.x, weight);
    }
    let offset = shift / vec2f(4.65f, 2.7f);
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv + offset);
    diffuseColor *= sampledDiffuseColor;
    // The scan normal crosses zero 0.0217 cycles after the nominal
    // crest. A folded profile has its own analytic crest at phase zero.
    let crestPhase = select(phase + shift.x * (61f / 4.65f) - 0.0217f, phase, folded);
    let panelX = crestPhase * select(0.762f / 10f, 0.762f / 4f, wide);
    if (folded) {
        // Reduce the corrugated scan's first colour harmonic on a flat
        // pan. Preserve its fine grain, wear and some crest weathering.
        let angle = 6.2831853f * phase;
        let ridgeTint = vec3f(0.1526f, 0.0717f, 0.0353f) * cos(angle) - vec3f(0.0322f * sin(angle));
        let resolved = 1f - smoothstep(0f, 1.08f, span);
        diffuseColor = vec4f(diffuseColor.xyz / (vec3f(1f) + 0.72f * resolved * ridgeTint), diffuseColor.w);
    }
    let atRoof = vec2f(panelX, fragmentIn.pitchCoords.w + shift.y);
    let heightM = scene.cameraPosition.y - (viewToWorldRotation() * fragmentIn.vViewPosition).y;
    let roofFinishResult = roofFinish(fragmentIn.vColor.xyz, heightM, fragmentIn.pitchCoords.xy, atRoof,
        false, wide);
    diffuseColor = vec4f(diffuseColor.xyz * roofFinishResult.rgb, diffuseColor.w);
    let roughnessFactor = mix(scene.roughness, 0.877, roofFinishResult.a);
    let metalnessFactor = scene.metalness * (1.0 - roofFinishResult.a);
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv + offset).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale, mapN.z);
    normal = normalize(tbn * mapN);
    if (folded) {
        let tangent = tbn[0] * inverseSqrt(max(1e-8f, dot(tbn[0], tbn[0])));
        let foldSlope = ribSlope(phase, span);
        // Average the flat and sloping unit normals over the footprint.
        // A resolved web keeps the full 29/20 slope. Its contribution to
        // an unresolved pixel is reduced by its normal's vertical cosine.
        let coverage = clamp(dot(ribWeb(phase, span), vec2f(1f)), 0f, 1f);
        let mixedSlope = foldSlope / mix(sqrt(1f + 1.45f * 1.45f), 1f, coverage);
        let textureWear = mapN.y * tbn[1] + 0.045f * mapN.x * tangent;
        normal = normalize(nonPerturbedNormal + tangent * mixedSlope + textureWear);
    }
${Shading.surfaceProperties}
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    let incoming = directLight.color;
    var exchange = vec2f(0f);
    if (weight > 0f) {
        let sun = vec2f(dot(directLight.direction, axis), dot(directLight.direction, nonPerturbedNormal));
        exchange = weight * ironExchange(crestPhase, sun);
        directLight.color *= mix(1f, ironShade(crestPhase, sun, span), weight);
    }
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.physicalSky}
${Shading.localIrradianceRoad}
    if (exchange.x > 0f) {
        // At this scale the adjacent paint sees most of the same sky
        // and the same district shadows. Bounce sunlight once, losing
        // the non-reflected portion at each encounter with the enamel.
        let rho = clamp(material.diffuseContribution * (vec3f(1f) - material.specularColor),
                        vec3f(0f), vec3f(0.93f));
        reflectedLight.indirectDiffuse *= vec3f(1f) - exchange.x * (vec3f(1f) - 0.85f * rho);
        reflectedLight.indirectDiffuse += incoming * exchange.y * rho * BRDF_Lambert(rho);
    }
${Shading.distanceFade}
    let totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    let totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    var outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
    let eyeRoof = normalize(viewToWorldRotation() * fragmentIn.vViewPosition);
    let nRoof = normalize(viewToWorldRotation() * normalize(mix(fragmentIn.vNormal, normal, vec3(0.29f))));
    let crest = sheetJoin(panelX / 0.762f + 0.032f, 0.064f, max(0.0003f, fwidth(panelX) / 0.762f));
    let crimp = sheetJoin(atRoof.y / 7.196f, 0.022f, max(0.0003f, fwidth(atRoof.y) / 7.196f));
    let inputLux = dot(reflectedLight.directDiffuse, vec3f(0.225f, 0.68f, 0.095f));
    let expected = dot(max(vec3f(0.001f), diffuseColor.xyz) * scene.solarFlux, vec3f(0.225f, 0.68f, 0.095f))
        * max(0.009f, dot(nRoof, scene.sunVector));
    let unblocked = smoothstep(0.031f, 0.812f, inputLux / max(0.000001f, expected));
    let enamelGlintResult = enamelGlint(nRoof, eyeRoof, fragmentIn.vColor.xyz, atRoof, max(crest, crimp), 1f,
        unblocked, 0.87f);
    outgoingLight += enamelGlintResult * (1.0 - 0.85*roofFinishResult.a) * (0.608f + 0.392f * scene.twilightResponse);
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.4375f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const roomDaylight=`
// All distances are in the opening's local coordinates, in metres. A
// narrow sash and a wide living-room window admit different amounts of
// light even with the same room behind them.
struct RoomAperture {
    size: vec2f,
    bays: f32,
    offset: f32,
    rail: f32,
}

fn apertureBeam(window: RoomAperture, xy: vec2f, radius: f32) -> f32 {
    let edge = window.size * 0.5f - abs(xy);
    let uv = xy / window.size + vec2f(0.5f);
    let post = abs(fract(uv.x * window.bays - window.offset + 0.5f) - 0.5f)
        * window.size.x / window.bays;
    let bar = abs(uv.y - window.rail) * window.size.y;
    // Blur a thin bar by integrating its two edges independently. The
    // shadow gets wider and lighter as it crosses the room.
    let gap = min(edge.x, edge.y);
    let width = 0.028f;
    let blocked = clamp((width + radius - min(post, bar)) / (2f * radius), 0f, min(1f, width / radius));
    return smoothstep(0.025f - radius, 0.025f + radius, gap) * (1f - blocked);
}

struct RoomLight {
    opening: RoomAperture,
    sky: vec3f,
    bounce: vec3f,
    beam: vec3f,
    slope: vec2f,
    cloth: vec4f,
    through: f32,
    pixel: f32,
}

// Trace the point on the wall, cupboard or seat back towards the sun.
// The cloth bounds already include the gap between the curtain and the
// pane. Both the shadow and the object stay put when the eye moves.
fn roomIrradiance(light: RoomLight, point: vec2f, depth: f32) -> vec3f {
    // Approximate the projected solid angle / pi from the signed
    // distances to all four edges. The pi/4 factor matches area/(pi*d²)
    // at depth. The cross-axis term accounts for off-centre receivers.
    let halfSize = light.opening.size * 0.5f;
    let edges = vec4f(halfSize - point, halfSize + point);
    let spread = vec2f(0.785398f * depth * depth) + 0.125f * point.yx * point.yx;
    let extent = edges * inverseSqrt(edges * edges + spread.xyxy);
    let area = extent.xy + extent.zw;
    let sky = area.x * area.y * 0.25f;
    var flux = light.bounce + light.sky * sky;
    if (light.beam.x > 0.001f) {
        let atGlass = point + light.slope * depth;
        let radius = light.pixel + 0.007f * depth;
        let margin = min(atGlass - light.cloth.xy, light.cloth.zw - atGlass);
        let uncovered = smoothstep(-radius, radius, min(margin.x, margin.y));
        let clear = apertureBeam(light.opening, atGlass, radius);
        flux += light.beam * clear * mix(light.through, 1f, uncovered);
    }
    return flux;
}
`

export const housePane=`
${roomDaylight}
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColour}
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    let outM = normalize(viewToWorldRotation() * normal);
    let upM = vec3f(0f, 1f, 0f);
    let spanM = normalize(cross(upM + vec3f(0.00001f, 0f, 0f), outM));
    let toEye = normalize(viewToWorldRotation() * fragmentIn.vViewPosition);
    let facing = max(0.074f, abs(dot(toEye, outM)));
    let ray = -vec2f(dot(toEye, spanM), toEye.y) / vec2(facing);
    let st = fragmentIn.casement - vec2(0.5f);
    let measured = fragmentIn.roomData.z > 0.031f;
    var keyM: f32;
    if (measured) {
        keyM = floor(fragmentIn.roomData.x + 0.5f);
    } else {
        keyM = floor(1024f * fract(dot(fragmentIn.vColor.xyz, vec3f(53.474f, 147.592f, 69.557f))));
    }
    let roomBits = floor(fragmentIn.roomData.y + 0.5f);
    let rollerCode = floor(roomBits / 32f);
    let measuredSlats = rollerCode > 33f && rollerCode < 74f;
    let measuredShade = rollerCode > 0f && rollerCode <= 33f;
    let measuredDrape = rollerCode >= 74f;
    let floorResult = roomBits - rollerCode * 32f;
    let openSash = floorResult >= 16f;
    let typeM = floorResult - floor(floorResult / 16f) * 16f;
    let doorM = typeM - floor(typeM / 8f) * 8f >= 4f;
    let obscureM = typeM >= 8f;
    let sashM = typeM - floor(typeM / 4f) * 4f == 1f;
    let metalM = typeM - floor(typeM / 4f) * 4f == 3f;
    let seed = tenantRandom(vec2f(keyM + 0.37f, 0.731f));
    let dye = tenantRandom(vec2f(7.04f, keyM + 0.22f));
    let weave = tenantRandom(vec2f(keyM + 0.52f, 19.728f));
    var openingChoice: vec2f;
    if (measured) {
        let result = vec2(8f);
        openingChoice = fragmentIn.roomData.zw - floor(fragmentIn.roomData.zw / result) * result;
    } else {
        openingChoice = vec2f(1.771f, 1.518f);
    }
    let opening = openingChoice;
    let barsM = floor(fragmentIn.roomData.zw / vec2(8f));
    var baysM: f32;
    if (barsM.x < 4f) {
        baysM = 1f + barsM.x;
    } else {
        baysM = 1f;
    }
    var offsetM: f32;
    if (barsM.x < 4f) {
        offsetM = 0f;
    } else {
        offsetM = 0.5f + select(1f, -1f, barsM.x < 6f) * (2f + (barsM.x - floor(barsM.x / 2f) * 2f)) / 16f;
    }
    var railM: f32;
    if (sashM) {
        railM = 0.5f;
    } else {
        railM = barsM.y / 64f;
    }
    var originChoice: f32;
    if (doorM) {
        originChoice = -0.133f;
    } else {
        originChoice = 0.136f - 0.131f * weave;
    }
    let origin = vec2f((seed - 0.5f) * 0.473f, originChoice);
    let metric = st * opening + origin;
    let interiorHalf = max(opening * 0.5f + abs(origin) + vec2f(0.294f, 0.066f), vec2f(1.738f + 0.637f * dye,
            1.28f + select(0.084f, 0.217f, sashM)));
    let reach = (interiorHalf - metric * sign(ray)) / max(abs(ray), vec2f(0.00003f));
    let depthM = 3.194f + 1.096f * seed;
    let back = min(depthM, min(reach.x, reach.y));
    let hit = metric + ray * back;
    let aa = clamp(fwidth(fragmentIn.casement), vec2f(0.0001f), vec2f(0.077f));
    let pix = clamp(dot(aa, opening) * 0.51f, 0.002f, 0.091f);
    let daylight = reflectedLight.directDiffuse / max(vec3f(0.039f), fragmentIn.vColor.xyz);
    let sunlit = smoothstep(0.022f, 0.793f, dot(daylight, vec3f(0.26f, 0.663f, 0.077f)));
    let side = step(reach.x, min(reach.y, depthM));
    let ceiling = step(reach.y, min(depthM, reach.x)) * step(0f, hit.y);
    let floorHit = step(reach.y, min(depthM, reach.x)) * (1f - step(0f, hit.y));
    let wallHit = 1f - ceiling - floorHit;
    let along = mix(hit.x, back - depthM * 0.516f, side);
    let wallEdge = min(interiorHalf.y - abs(hit.y), mix(interiorHalf.x - abs(hit.x), depthM - back, side));
    let enclosure = 0.571f + 0.429f * smoothstep(0.015f, 0.524f, wallEdge);
    let roomAO = mix(1f, enclosure, wallHit) * (0.643f + 0.357f * smoothstep(0.024f, 0.671f, back));
    let paintLight = 0.784f + 0.329f * dye;
    let plaster = mix(vec3f(0.022f, 0.024f, 0.024f), vec3f(0.039f, 0.033f, 0.026f), vec3(seed));
    var colour = plaster * paintLight * (1f - 0.313f * side);
    colour = mix(colour, vec3f(0.057f, 0.054f, 0.049f) * (0.741f + 0.317f * weave), vec3(ceiling));
    colour = mix(colour, vec3f(0.016f, 0.011f, 0.008f), vec3(floorHit));
    let NdotL = dot(outM, scene.sunVector);
    let condition = (sashM || typeM == 2f) && !doorM && opening.x > 0.82f && opening.y > 0.83f;
    let oldNet = condition && !measuredDrape && dye > 0.893f;
    let vertical = rollerCode == 0f && metalM && doorM && dye > 0.663f && dye <= 0.904f;
    let dyeValue = dye < 0.271f;
    var condition2 = dyeValue;
    if (!dyeValue) {
        let oldNetValue = !oldNet;
        let condition3 = oldNetValue && (!doorM || metalM);
        condition2 = condition3 && dye > 0.904f;
    }
    let venetian = measuredSlats || (condition2 && rollerCode == 0f);
    let roller = measuredShade || (dye < 0.394f && !venetian && !measuredDrape);
    var choice: f32;
    if (venetian) {
        choice = 0.078f;
    } else {
        var choice2: f32;
        if (roller) {
            choice2 = 0.096f;
        } else {
            if (oldNet) {
                choice2 = 0.114f;
            } else {
                choice2 = 0.147f + 0.033f * weave;
            }
        }
        choice = choice2;
    }
    let depthC = choice;
    let cloth = st + ray * depthC / opening;
    let pane = RoomAperture(opening, baysM, offsetM, railM);
    let sunRay = vec2f(dot(spanM, scene.sunVector), scene.sunVector.y) / max(0.053f, NdotL);
    var beam2 = 0f;
    if (sunlit > 0f && NdotL > 0.001f) {
        let screenPos = cloth * opening + sunRay * (depthC + 0.025f);
        beam2 = apertureBeam(pane, screenPos, 0.012f + pix) * sunlit * smoothstep(0.001f, 0.19f, NdotL);
    }
    // Eaves and neighbouring trees affect the sky available to the room.
    // Remove the pane tint from the irradiance already in the light grid.
    let luma = vec3f(0.26f, 0.663f, 0.077f);
    let indirect = dot(reflectedLight.indirectDiffuse, luma) / max(0.039f, dot(fragmentIn.vColor.xyz, luma));
    let fine = 1f - smoothstep(0.006f, 0.054f, pix);
    let phase = (48f + 16f * seed) * opening.x;
    var translucency = 0.923f;
    var scrim = 0f;
    var foldSun = 1f;
    // The clear area between the curtains or below the blind is shared
    // by all the receiving surfaces in the room.
    var uncovered = vec4f(-0.5f, -0.5f, 0.5f, 0.5f);
    var through = 0.065f;
    var linen = mix(vec3f(0.087f, 0.085f, 0.077f), vec3f(0.223f, 0.211f, 0.198f), vec3(seed));
    if (weave < 0.133f) {
        linen *= vec3f(0.532f, 0.629f, 0.682f);
    }
    var fold: f32;
    var fabric: f32;
    if (venetian) {
        let height = cloth.y * opening.y;
        var pitchM: f32;
        if (weave < 0.326f) {
            pitchM = 0.0254f;
        } else {
            pitchM = select(0.0508f, 0.0381f, weave < 0.613f);
        }
        if (measuredSlats) {
            pitchM = (rollerCode - 10f) * 0.001f;
        }
        let edge = select(0.516f - seed * 0.963f, -0.5f, measuredSlats) * opening.y;
        let tilt = select(0.47f + 0.319f * weave, 0.952f, measuredSlats);
        let coverage = clamp(1.11f * abs(tilt - ray.y * sqrt(1f - tilt * tilt)), 0.113f, 1f);
        uncovered.w = edge / opening.y;
        through = clamp(1f - 1.11f * abs(tilt + sunRay.y * sqrt(1f - tilt * tilt)), 0.034f, 0.86f);
        // Integrate the visible slat and its brightness ramp over one
        // pixel, including the wrap to a neighbouring slat. The mean
        // stays fixed as the gap closes at an oblique viewing angle.
        let spanY = max(0.066f, aa.y * opening.y / pitchM);
        let centre = (height - 0.5f * opening.y) / pitchM;
        let ends = vec2f(centre) + vec2f(-0.5f, 0.5f) * spanY;
        let cycles = floor(ends);
        let stop = clamp(ends - cycles - vec2f((1f - coverage) * 0.5f), vec2f(0f), vec2f(coverage));
        let area = (cycles.y - cycles.x) * coverage + stop.y - stop.x;
        let ramp = stop * (stop - vec2f(coverage));
        let soft = smoothstep(0.65f, 1.17f, spanY);
        let slat = mix(clamp(area / spanY, 0f, 1f), coverage, soft);
        let blind = smoothstep(edge - pix, edge + pix, height);
        let foot = 1f - smoothstep(0.009f, 0.012f + pix, abs(height - edge));
        let slope = (ramp.y - ramp.x) / max(area, 0.004f);
        fold = 0.753f + select(0.242f, 0.419f, measuredSlats) * slope * (1f - soft);
        linen = mix(vec3f(0.131f, 0.115f, 0.091f), vec3f(0.204f, 0.209f, 0.201f), vec3(weave));
        if (measuredSlats) {
            linen = vec3f(0.443f, 0.457f, 0.449f);
        }
        // Ladder tape crosses the spaces between the slats. Its projected
        // width remains subpixel on the other side of a broad street.
        let halfTape = 0.004f + 0.009f * weave;
        let tapeFoot = max(0.001f, aa.x * opening.x);
        let tapeGap = abs(abs(cloth.x) - 0.322f) * opening.x;
        let tape = clamp((0.5f * tapeFoot + halfTape - tapeGap) / tapeFoot, 0f,
            min(1f, 2f * halfTape / tapeFoot));
        fabric = max(foot, blind * mix(slat, 1f, tape));
        fold = mix(fold, 0.588f, foot) * (1f - 0.462f * tape);
        translucency = select(0.872f, 0.968f, measuredSlats);
    } else {
        if (vertical) {
            var runChoice: f32;
            if (seed > 0.5f) {
                runChoice = cloth.x;
            } else {
                runChoice = -cloth.x;
            }
            let run = runChoice * opening.x;
            let q = fract(run / 0.1016f);
            let soft2 = smoothstep(0.018f, 0.073f, aa.x * opening.x);
            let edge2 = opening.x * (0.291f - 0.818f * weave);
            if (seed > 0.5f) {
                uncovered.z = edge2 / opening.x;
            } else {
                uncovered.x = -edge2 / opening.x;
            }
            through = 0.112f;
            let vane = mix(smoothstep(0.001f, 0.051f, q) * (1f - smoothstep(0.902f, 0.938f, q)), 0.89f, soft2);
            fabric = vane * smoothstep(edge2 - pix, edge2 + pix, run);
            fold = mix(0.566f + 0.49f * q, 0.788f, soft2);
            linen = mix(vec3f(0.121f, 0.104f, 0.091f), vec3f(0.192f, 0.179f, 0.169f), vec3(dye));
            translucency = 0.748f;
        } else {
            if (roller) {
                let edge = select(0.448f - 0.876f * seed, 0.5f - (rollerCode - 1f) / 32f, measuredShade);
                let draw = (cloth.y - edge) * opening.y;
                uncovered.w = edge;
                fabric = smoothstep(-pix, pix, draw);
                let hem = 1f - smoothstep(0.007f, 0.008f + pix, abs(draw - 0.012f));
                let stitch = 1f - smoothstep(0.001f, 0.002f + pix, abs(draw - 0.031f));
                fold = 0.896f - 0.352f * hem - 0.169f * stitch * fine;
                linen = select(linen * select(1.15f, 0.786f, weave < 0.27f),
                    vec3f(0.631f, 0.635f, 0.608f), measuredShade);
                translucency = 0.969f;
            } else {
                if (oldNet) {
                    let across = abs(cloth.x + 0.011f * (seed - 0.5f));
                    uncovered.x = -0.217f;
                    uncovered.z = 0.217f;
                    through = 0.34f;
                    let down = 0.5f - cloth.y;
                    let anchor = 0.423f + 0.039f * weave;
                    let drop = 0.52f + 0.18f * seed + 0.047f * (weave - 0.5f) * sign(cloth.x);
                    let t = clamp(down / drop, 0f, 1f);
                    let q2 = sqrt(max(0.00001f, 1f - t * t));
                    let arc = anchor - (anchor - 0.107f * weave) * q2;
                    let tail = anchor - 0.077f * smoothstep(0.013f, 0.345f, down - drop);
                    let edge3 = select(tail, arc, down < drop);
                    let dist = (across - edge3) * opening.x;
                    let hem2 = 1f - smoothstep(0.012f, 0.017f + pix, abs(dist - 0.011f));
                    let compression = max(0.171f, q2);
                    let seam = phase * (across - edge3) / compression;
                    let attenuation = 1f - smoothstep(0.012f, 0.063f, pix / compression);
                    let wave = sin(seam + 0.721f * sin(seam * 0.487f) + 0.237f * down);
                    let crease = attenuation * (0.247f * wave + 0.051f * sin(seam * 2.31f + 0.519f));
                    let weight = 0.72f + 0.262f * hem2;
                    let band = 1f - smoothstep(0.011f, 0.017f + pix, abs(down - drop) * opening.y);
                    fabric = smoothstep(-pix, pix, dist) * (weight + 0.139f * crease);
                    fold = 0.832f + crease - 0.152f * band;
                    linen = mix(vec3f(0.212f, 0.224f, 0.223f), vec3f(0.318f, 0.289f, 0.253f), vec3(seed));
                    translucency = 0.683f;
                } else {
                    let gather = smoothstep(-0.41f, 0.46f, cloth.y);
                    // Each panel hangs from its own gathers. The pull at
                    // the hem, broad folds and fine pleats should not be a
                    // mirrored copy of the cloth on the other rail.
                    var drawCentre = 0.123f * (dye - 0.616f) + 0.097f * (seed - 0.5f);
                    var centreM = -0.027f + 0.507f * weave;
                    if (measuredDrape) {
                        // Match both edges of the gap used by roomApertures.
                        // A continuous sheer has no direct opening.
                        let pair = select(rollerCode - 74f, 84f, rollerCode >= 243f);
                        let left = floor(pair / 13f);
                        let right = pair - 13f * left;
                        drawCentre = (left + right) / 24f - 0.5f;
                        centreM = (right - left) / 24f;
                    }
                    let hand = sign(cloth.x - drawCentre);
                    let pulled = abs(cloth.x - drawCentre) + (0.032f + 0.024f * hand * seed) * (1f - gather);
                    uncovered.x = drawCentre - centreM;
                    uncovered.z = drawCentre + centreM;
                    let seam2 = phase * (pulled - centreM) * (1f + 0.073f * cloth.y + 0.052f * hand);
                    let fall = sin(seam2 * 0.287f + 7.81f * seed - 0.668f * cloth.y + 1.45f * hand);
                    let pleat = seam2 + 1.12f * fall + 0.586f * sin(seam2 * 0.742f + weave);
                    let wave2 = sin(pleat);
                    let slope = 0.78f * hand * cos(pleat);
                    let cosine = (1f - slope * sunRay.x) * inverseSqrt(1f + slope * slope);
                    foldSun = mix(1f, clamp(cosine, 0.13f, 1.45f), fine);
                    let hem3 = 1f - smoothstep(0.016f, 0.018f + pix, abs((pulled - centreM) * opening.x
                            - 0.017f));
                    // The larger gathers survive well beyond individual pleats. Filter
                    // each across its width so a long vertical fold stays stable.
                    let pleats = 1f - smoothstep(0.046f, 0.113f, aa.x * opening.x);
                    fold = 0.783f + 0.163f * pleats * fall + fine * (0.223f * wave2 - 0.117f * wave2 * wave2)
                        - 0.16f * hem3;
                    fabric = smoothstep(centreM - aa.x, centreM + aa.x, pulled);
                    if (measuredDrape) {
                        linen = vec3f(0.506f, 0.491f, 0.447f);
                        // No phantom panel beyond an uncovered jamb at grazing angles.
                        if (centreM <= 0f) {
                            fabric = 1f;
                        } else if ((uncovered.x < -0.499f && hand <= 0f)
                                || (uncovered.z > 0.499f && hand >= 0f)) {
                            fabric = 0f;
                        }
                        if (rollerCode >= 243f) {
                            let draw = (cloth.y - 0.5f + (rollerCode - 242f) / 32f) * opening.y;
                            let band = smoothstep(-pix, pix, draw);
                            let hem = 1f - smoothstep(0.007f, 0.009f + pix, abs(draw - 0.016f));
                            through = 0.187f;
                            fabric = mix(0.742f, 1f, band);
                            fold = mix(fold, 0.939f - 0.292f * hem, band);
                            foldSun = mix(foldSun, 1f, band);
                            linen = mix(vec3f(0.347f, 0.343f, 0.321f), vec3f(0.639f, 0.631f, 0.603f), vec3(band));
                        }
                    } else if (dye < 0.627f) {
                        let sheer = st.x + ray.x * 0.062f / opening.x;
                        let gathers = sheer * opening.x * (24.7f + 6.3f * seed) + 1.14f * fall;
                        let thread = 1f - smoothstep(0.009f, 0.026f, aa.x * opening.x);
                        scrim = 0.236f + 0.099f * pleats * sin(gathers)
                            + 0.064f * thread * sin(sheer * 121.37f * opening.x);
                    }
                }
            }
        }
    }
    // A recessed blind sees less of the sky at the head and the returns.
    // Project this softness on the fabric, separately from direct sun.
    let gap = (vec2f(0.5f) - abs(cloth)) * opening;
    let jamb = smoothstep(-0.018f, 2.47f * depthC + pix, min(gap.x, gap.y));
    let head = smoothstep(0.006f, 3.17f * depthC + pix, (0.5f - cloth.y) * opening.y);
    let aperture = 0.429f + 0.304f * jamb + 0.267f * head;
    let skyLight = reflectedLight.indirectDiffuse / max(vec3f(0.039f), fragmentIn.vColor.xyz);
    let skyTint = clamp(mix(vec3f(indirect), skyLight, vec3f(0.68f)), vec3f(0f), vec3f(0.72f));
    let sunTint = clamp(daylight / max(0.027f, dot(daylight, luma)), vec3f(0f), vec3f(1.55f));
    let spill = (vec3f(0.132f + 0.109f * sunlit) + skyTint * 1.02f) * aperture;
    let clothLight = linen * fold * (spill + 0.697f * beam2 * sunTint * foldSun);

    // The shelf and furniture atlas is already mip filtered. Keep its
    // broad shapes at street scale without extending the sample radius.
    let roomDetail = 1f - smoothstep(0.046f, 0.065f, pix);
    let span = clamp(uncovered.zw - uncovered.xy, vec2f(0f), vec2f(1f));
    let areaOpen = mix(through, 1f, span.x * span.y);
    let daylightGain = 0.33f + 0.67f * areaOpen;
    let diffuseFlux = skyTint * (0.746f * daylightGain);
    let roomBounce = vec3f(0.009f + 0.007f * seed) + (skyTint * 0.067f + daylight * 0.014f) * daylightGain;
    let throughGlass = smoothstep(0.031f, 0.24f, NdotL) * smoothstep(0f, 0.051f, scene.sunVector.y);
    let direct = min(daylight, vec3f(1.49f)) * (0.596f * throughGlass);
    let projected = uncovered * opening.xyxy + sunRay.xyxy * depthC;
    let room = RoomLight(pane, diffuseFlux, roomBounce, direct, sunRay, projected, through, pix);
    // Illuminate the rear lining. The ceiling and floor are perpendicular
    // to it, so they get the bounce and a small fraction of the sky.
    var roomDay = roomBounce + 0.048f * diffuseFlux;
    if (wallHit > 0.5f && side < 0.5f && fabric < 1f) {
        roomDay = roomIrradiance(room, hit - origin, back);
    }
    colour *= roomDay / 0.081f;
    var furnishing = vec3f(1f);
    let roomDetailValue = roomDetail > 0.006f && !obscureM;
    var condition4 = roomDetailValue;
    if (roomDetailValue) {
        condition4 = fabric < 1f || scene.nightLevel > 0.002f;
    }
    if (condition4) {
        // The fourth arrangement looks across a living room. Keep its
        // shelving against a side wall and leave the rear plaster clear.
        var plan = floor(4f * fract(keyM * 0.754877666f));
        let acrossRoom = plan == 3f;
        let seatingM = select(59f, 58f, weave < 0.247f || plan == 1f || acrossRoom);
        let flipM = select(-1f, 1f, seed < 0.5f);
        let translation = (fract(keyM * 0.87635f) - 0.5f) * 0.813f;
        let anchor2 = vec2f(metric.x * flipM + translation, metric.y + interiorHalf.y);
        let slope = ray * vec2f(flipM, 1f);
        var fitM = vec4f(0f, 0f, back, 0f);
        if (!acrossRoom) {
            fitM = fitWall(plan, anchor2, slope, depthM, back);
        }
        let cabinetM = fitM.w > 0.5f;
        var rearM: f32;
        if (cabinetM) {
            rearM = 1f;
        } else {
            rearM = select(wallHit * (1f - side), 0f, acrossRoom);
        }
        var rearSpan = pix * (0.919f + 0.279f * length(ray));
        if (!cabinetM && side > 0.5f && wallHit > 0.5f && (dye > 0.331f || acrossRoom)) {
            let nearEnd = depthM - back;
            plan = select(2f, 1f, dye > 0.751f);
            var choice3: f32;
            if (plan == 1f) {
                choice3 = 2.334f - nearEnd;
            } else {
                choice3 = nearEnd - 2.477f;
            }
            fitM = vec4f(vec2f(choice3, hit.y + interiorHalf.y), fitM.zw);
            rearM = 1f - smoothstep(1.951f, 2.517f, nearEnd);
            rearSpan *= 1.27f;
        }
        if (rearM > 0.001f) {
            let panelM = homeLayer(55f + plan, fitM.xy, rearSpan);
            let warmthM = fract(keyM * 0.137499f);
            let warmM = mix(vec3f(0.926f, 1.02f, 1.092f), vec3f(1.091f, 0.987f, 0.843f), vec3(warmthM));
            var cheekM: f32;
            if (fitM.w == 2f) {
                cheekM = 0.634f;
            } else {
                cheekM = select(1f, 0.463f, fitM.w == 4f);
            }
            var albedoM = panelM.xyz * warmM * cheekM;
            if (fitM.w == 3f) {
                albedoM = select(vec3f(0.478f, 0.278f, 0.143f), vec3f(0.754f, 0.714f, 0.667f), vec3(plan == 0f));
            }
            if (fitM.w == 4f) {
                albedoM = vec3f(0.116f, 0.103f, 0.096f);
            }
            let edgeM = 1f - smoothstep(2.43f, 2.565f, abs(fitM.x));
            let blendM = roomDetail * rearM * edgeM;
            var receiver = roomDay;
            if (cabinetM) {
                receiver = roomIrradiance(room, st * opening + ray * fitM.z, fitM.z);
            }
            let wallsM = (vec3f(0.026f) + albedoM) * (1f - 0.249f * side) * paintLight;
            colour = mix(colour, wallsM * receiver, vec3(blendM));
            furnishing = mix(furnishing, vec3f(0.088f) + albedoM * 1.267f, vec3(blendM));
        }
        let frontD = 1.118f + 0.888f * dye;
        if (frontD < back - 0.016f) {
            var frontM = anchor2 + slope * frontD;
            frontM.x -= translation * 1.678f;
            frontM.x *= select(1f, -1f, weave < 0.537f);
            let piece = homeLayer(seatingM, frontM, pix * 1.077f);
            let overlap = 1f - smoothstep(2.34f, 2.541f, abs(frontM.x));
            let maskM = roomDetail * overlap * piece.w;
            let fabricTone = mix(vec3f(0.711f, 0.939f, 1.081f), vec3f(1.131f, 0.821f, 0.602f), vec3(seed));
            let frontFinish = piece.xyz * fabricTone + vec3f(0.017f);
            // The front layer receives more window light than the rear wall.
            let frontDay = roomIrradiance(room, st * opening + ray * frontD, frontD);
            colour = mix(colour, frontFinish * frontDay, vec3(maskM));
            furnishing = mix(furnishing, frontFinish * 1.147f, vec3(maskM));
        }
    }
    colour *= roomAO;
    var light = 0f;
    let dyeValue2 = dye > 0.718f;
    var condition5 = dyeValue2;
    if (dyeValue2) {
        condition5 = fabric < 1f || scene.nightLevel > 0.002f;
    }
    if (condition5) {
        let lampM = metric + ray * (1.604f + seed) - vec2f(0.682f - 1.773f * weave, 0.803f + 0.123f * dye);
        let radius = 0.138f - 0.227f * lampM.y;
        let shadeM = max(abs(lampM.y) - 0.094f, abs(lampM.x) - radius);
        let coverM = (1f - smoothstep(-pix, pix, shadeM)) * step(1.557f + seed, back);
        let cord = (1f - smoothstep(0.003f, 0.006f + pix, abs(lampM.x))) * step(0.091f, lampM.y) * step(1.607f
            + seed, back);
        colour = mix(colour, vec3f(0.071f, 0.055f, 0.035f) * (0.914f + 0.384f * lampM.y), vec3(coverM));
        colour *= 1f - 0.447f * cord;
        light = coverM * (0.56f + 0.674f * (1f - smoothstep(-0.101f, -0.022f, lampM.y)));
    }
    colour = mix(colour, clothLight, vec3(fabric));
    colour = mix(colour, vec3f(0.127f, 0.124f, 0.118f) * (1.28f * spill + 0.516f * beam2 * sunTint), vec3(scrim));
    var roomView = 1f;
    if (measured && !obscureM) {
        let atLining = st * opening + ray * min(0.098f, depthC - 0.008f);
        let clearance = opening * 0.5f - vec2(0.018f) - abs(atLining);
        let insideM = min(clearance.x, clearance.y);
        roomView = smoothstep(-pix * 0.61f, pix * 0.61f, insideM);
        var sillM: f32;
        if (clearance.y < clearance.x) {
            sillM = select(1.78f, 0.47f, atLining.y > 0f);
        } else {
            sillM = 1f;
        }
        let liningM = vec3f(0.043f, 0.041f, 0.038f) * sillM * (0.744f + 0.429f * sunlit);
        let occlusion = 0.532f + 0.468f * smoothstep(-0.01f, 0.128f, insideM);
        colour = mix(liningM, colour * occlusion, vec3(roomView));
    }
    let paneX = fract(fragmentIn.casement.x * baysM - offsetM) - 0.5f;
    // A small bow in each pane breaks up the reflection at real transoms
    // and posts. A millimetre of deflection across a metre spans a few mrad.
    let paneY = st.y + select(0f, 0.5f * (step(fragmentIn.casement.y, railM) - railM), railM > 0f);
    let bow = select(0.0074f, 0.0047f, metalM) + 0.0043f * seed;
    var reflection = reflect(-toEye, outM);
    reflection += (spanM * paneX + upM * (paneY + 0.219f * paneX)) * bow;
    var gloss2 = 0.00258f + 0.00247f * seed;
    var patterned = 1f;
    if (obscureM) {
        let detailGlass = 1f - smoothstep(0.002f, 0.013f, pix);
        let ripple = sin(metric * vec2f(483f, 518f) + sin(metric.yx * 91.3f) * 1.716f);
        let flutes = mix(ripple.x * ripple.y, sin(437f * metric.x), step(0.636f, seed));
        patterned = 1f + detailGlass * 0.17f * flutes;
        reflection += (spanM * flutes + upM * ripple.x * 0.41f) * detailGlass * 0.009f;
        colour = mix(colour, fragmentIn.vColor.xyz * (0.216f + 0.091f * sunlit), vec3(0.833f)) * patterned;
        gloss2 = 0.0031f + 0.0032f * dye;
    }
    // The angular width of a clear pane’s specular lobe is smaller than a
    // street probe texel. Filter its projected footprint, retaining extra
    // diffusion on privacy glass and around bright lamps after dark.
    let haze = select(scene.nightLevel, 1f, obscureM);
    // Fade the parallax correction at one distance for this whole opening.
    // A per-fragment fade across an oblique pane can stretch a roofline or
    // even reverse the sweep of the image. Keep the reflection ray local.
    let offset = (spanM * (st.x * opening.x) + upM * (st.y * opening.y))
        * select(0f, 1f - haze, measured);
    var glow = min(vec3f(4.1f), windowPlate(!obscureM && !openSash, reflection, outM, fragmentIn.vViewPosition,
        gloss2 * haze, 0.487f * haze, offset));
    if (scene.weatherMode < 0.5f) {
        glow = max(glow, vec3f(0.176f, 0.264f, 0.335f) * smoothstep(0.03f, 0.69f, reflection.y));
    }
    var layersChoice: f32;
    if (metalM) {
        layersChoice = 2.39f + 0.449f * dye;
    } else {
        if (sashM) {
            layersChoice = 1.947f;
        } else {
            layersChoice = 1.983f + 0.242f * seed;
        }
    }
    let layers = layersChoice;
    let openM = smoothstep(0.032f, 0.377f, reflection.y) * smoothstep(0.027f, 0.39f, glow.z - glow.x);
    let energyM = dot(glow, vec3f(0.221f, 0.695f, 0.084f));
    glow = mix(glow, vec3(energyM), vec3((0.293f + 0.217f * weave) * openM));
    var coat = paneReflectance(facing, layers);
    let glazing = mix(vec3f(0.817f, 0.953f, 0.967f), vec3f(1f, 0.992f, 0.941f), vec3(dye));
    // A clear dielectric has very little diffuse scatter. Keep the stronger
    // diffuse veil on privacy glass and the full angular Fresnel return.
    let scatter = select(0.027f, 0.105f, obscureM);
    outgoingLight = (outgoingLight * scatter + colour) * (1f - coat) + glazing * glow * coat;
    let litPane = smoothstep(0.002f, 0.184f, sunlit) * smoothstep(0.001f, 0.153f, NdotL);
    outgoingLight += sunnyPane(reflection, facing, 0.124f, litPane) * 0.684f;
    if (openSash) {
        coat = 0f;
        outgoingLight = colour * 1.181f;
    }
    if (scene.nightLevel > 0.002f && roomView > 0f) {
        let ceilingUV = vec2f(hit.x - (0.74f - 1.72f * weave), back - (1.53f + 0.58f * dye));
        let lampD = dot(ceilingUV, ceilingUV);
        if (dye <= 0.718f) {
            light = (1f - smoothstep(0.055f - pix, 0.078f + pix, sqrt(lampD))) * ceiling;
        }
        let source = tenancy(11f, keyM, vec2f(0f), 0f);
        let heightM = interiorHalf.y - hit.y;
        let bounce = 0.113f + 0.181f * weave;
        let pool = 0.951f / (1.24f + 0.391f * lampD + 0.443f * heightM * heightM);
        let wash = 0.63f / (0.794f + 0.16f * pow(abs(along + seed * 1.34f - 0.378f), 2f)
            + 0.961f * pow(abs(hit.y - 0.513f), 2f));
        let lampSide = 0.38f + 0.62f * (1f - side);
        let ceilingSpread = 0.936f / (1f + 2.14f * lampD) + 0.097f;
        var fill = bounce + pool + mix(wash * lampSide, ceilingSpread, ceiling);
        fill *= roomAO * (0.994f - 0.521f * floorHit - 0.181f * side);
        var finishM = mix(vec3f(1.07f, 0.99f, 0.907f), vec3f(0.79f, 0.931f, 1.062f), vec3(seed));
        finishM *= furnishing;
        var roomLight = finishM * fill * (0.81f + 0.17f * dye);
        let diffuser = (linen * 5.16f + vec3(0.396f)) * ((0.178f + pool * 0.336f) * fold);
        let transmitted = diffuser * select(1f, 0.236f, measuredSlats);
        roomLight = mix(roomLight, transmitted, vec3(fabric * translucency));
        roomLight = mix(roomLight, vec3f(0.262f, 0.253f, 0.227f), vec3(0.837f * scrim));
        let bulb = light * (1f - 0.937f * fabric) * (1f - 0.702f * scrim) * select(3.09f, 3.52f, dye > 0.718f);
        if (obscureM) {
            roomLight = mix(roomLight, vec3f(0.374f, 0.343f, 0.301f), vec3(0.886f)) * patterned;
        }
        outgoingLight += source * (roomLight + vec3(select(bulb, 0f, obscureM))) * (1f - 0.783f * coat)
            * roomView;
    }
    if (measured && !openSash && !doorM) {
        let edgeM2 = (vec2(0.5f) - abs(st)) * opening;
        var rebate = min(edgeM2.x, edgeM2.y);
        if (barsM.x + barsM.y > 0f) {
            let postM = (0.5f - abs(paneX)) * opening.x / baysM;
            let transomM = abs(fragmentIn.casement.y - railM) * opening.y;
            rebate = min(rebate, min(postM, transomM) - 0.018f);
        }
        let filterM = max(0.001f, pix * 0.52f);
        let sealM = smoothstep(0.006f - filterM, 0.012f + filterM, rebate);
        let occluded = smoothstep(0.003f, 0.091f + filterM, rebate);
        let headM = 0.767f + 0.233f * smoothstep(0f, 0.168f + filterM, (0.5f - st.y) * opening.y);
        outgoingLight *= (0.336f + 0.664f * sealM) * (0.689f + 0.311f * occluded) * headM;
    } else {
        outgoingLight *= 0.501f + 0.499f * smoothstep(-0.016f, 0.033f, 0.5f - max(abs(st.x), abs(st.y)));
    }
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, select(1f, 0f, openSash));
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const archDeck=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let p = fragmentIn.deckCoordinates;
    let cell = floor(p / vec2f(5.12f, 7.68f));
    let value = garageHash(cell.x + cell.y * 31.162f);
    let u = wire(p.x, 0.026f, 5.12f, max(0.001f, fwidth(p.x)));
    let v = wire(p.y, 0.022f, 7.68f, max(0.001f, fwidth(p.y)));
    let stain = sin(0.623f * p.x + 0.213f * p.y) + 0.31f * sin(0.239f * p.y + sin(0.682f * p.x));
    let tyre = wire(p.x + sin(p.y * 0.34f) * 0.12f, 1.26f, 6.847f, max(0.021f, fwidth(p.x)));
    let aggregate = garageHash(floor(p.x * 14.73f) + floor(p.y * 14.73f) * 33.43f);
    diffuseColor = vec4f(diffuseColor.xyz * (0.756f + 0.046f * value - 0.207f * max(u, v) - 0.052f * stain),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.059f * tyre + 0.162f * (aggregate - 0.5f)
            * (1f - smoothstep(0.016f, 0.146f, length(fwidth(p))))), diffuseColor.w);
    let specularStrength = 1f;
${Shading.basisLawn}
${Shading.mapNBlock}
${Shading.safeNormalLawn}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.375f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const archParking=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.faceDirection}
${Shading.basis}
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    let pitch = 1f + floor(fragmentIn.garage.w * 0.25f) * 0.0625f;
    let variant = fragmentIn.garage.w - floor(fragmentIn.garage.w / 4f) * 4f;
    let front = vec2f(fragmentIn.garage.x * 2.57f, fract(fragmentIn.garage.y) * pitch);
    let row = floor(fragmentIn.garage.y) + fragmentIn.garage.z * 91f;
    let entry = variant > 1.5f;
    let mesh = variant < 0.5f;
    let eye = normalize(viewToWorldRotation() * fragmentIn.vViewPosition);
    let exteriorNormal = normalize(viewToWorldRotation() * fragmentIn.vNormal);
    let along = normalize(cross(vec3f(0f, 1f, 0f), exteriorNormal));
    let facing = max(0.045f, abs(dot(eye, exteriorNormal)));
    let ray = -vec2f(dot(eye, along), eye.y) / vec2(facing);
    let aa = clamp(fwidth(fragmentIn.garage.xy) * vec2f(1.248f, 0.491f * pitch), vec2f(0.0007f), vec2f(0.417f));
    let height = pitch - select(0.246f, 0.061f, entry);
    var walk: f32;
    if (ray.y >= 0f) {
        walk = (height - front.y) / max(0.0001f, ray.y);
    } else {
        walk = (0.058f - front.y) / min(-0.0001f, ray.y);
    }
    let span = fragmentIn.garage.z * 2.57f;
    var flankChoice: f32;
    if (entry) {
        var choice: f32;
        if (ray.x > 0f) {
            choice = span - front.x;
        } else {
            choice = front.x;
        }
        flankChoice = max(0f, choice / max(0.001f, abs(ray.x)));
    } else {
        flankChoice = 16f;
    }
    let flank = flankChoice;
    let depth = clamp(min(walk, flank), 0.01f, 13f);
    let x = front.x + depth * ray.x;
    let soffit = ray.y > 0f && walk < 13f;
    let daylight = min(vec3f(0.432f), outgoingLight * 0.618f) + vec3f(0.057f, 0.061f, 0.063f);
    var colour = vec3f(0.012f, 0.013f, 0.015f);
    if (flank < min(walk, 13f)) {
        let y = front.y + flank * ray.y;
        let stripe = step(abs(y - 1.03f), 0.193f);
        let joint = wire(flank, 0.052f, 3.022f, aa.x + 0.012f);
        let paint = mix(vec3f(0.527f, 0.55f, 0.533f), vec3f(0.661f, 0.391f, 0.064f), vec3(stripe));
        colour = paint * daylight * (0.891f - 0.412f * joint) * (0.283f + 0.717f * exp(-depth * 0.507f));
        colour *= 0.326f + 0.674f * smoothstep(0f, 0.706f, y);
    } else {
        if (soffit) {
            let rib = wire(x, 0.132f, 0.738f, aa.x + 0.018f * depth);
            let joint2 = wire(depth, 0.21f, 4.731f, aa.y + 0.009f * depth);
            let dd = abs(fract((depth - 0.893f) * 0.214f + 0.5f) - 0.5f) / 0.214f;
            let dx = abs(fract((x - 0.476f) * 0.195f + 0.5f) - 0.5f) / 0.195f;
            let strip = (1f - smoothstep(0.059f - aa.y, 0.104f + aa.y, dd)) * (1f - smoothstep(0.747f - aa.x,
                    0.798f + aa.x, dx));
            let lamp = vec3f(1f, 0.944f, 0.746f);
            colour = daylight * (0.267f - 0.106f * rib - 0.111f * joint2) * (0.57f + 0.43f * exp(-depth * 0.42f));
            colour += lamp * (strip * 0.918f + 0.112f * exp(-1.74f * dd - 0.68f * dx));
        } else {
            if (walk < 13f) {
                var stripe2 = wire(x, 0.08f, 2.57f, aa.x + 0.027f * depth);
                if (entry) {
                    stripe2 = wire(x, 0.111f, span * 0.5f, aa.x + 0.013f * depth);
                }
                colour = daylight * (0.164f + 0.309f * stripe2) * (0.48f + 0.52f * exp(-depth * 0.42f));
            } else {
                if (entry) {
                    let y2 = front.y + depth * ray.y;
                    let slot = abs(0.5f - fract(x * 2f / span));
                    let post = smoothstep(0.363f, 0.485f, slot);
                    let marking = step(abs(y2 - 1.093f), 0.161f);
                    let lamp2 = step(abs(y2 - 2.557f), 0.067f) * step(slot, 0.128f);
                    colour = vec3f(0.009f, 0.012f, 0.014f) + vec3f(0.057f, 0.057f, 0.053f) * post;
                    colour = mix(colour, vec3f(0.184f, 0.097f, 0.024f), vec3(post * marking));
                    colour += vec3f(0.694f, 0.616f, 0.475f) * lamp2;
                    colour += vec3f(0.013f) * exp(-5f * abs(y2 - 0.667f));
                }
            }
        }
    }
    if (!entry && depth > 0.596f && facing > 0.149f) {
        let slot2 = floor((front.x + ray.x * 0.596f) / 2.57f);
        var reflected = vec3f(0f);
        var nearest = vehicle(&reflected, front, ray, slot2, row, depth, aa);
        var hitResult = reflected;
        let vehicleResult2 = vehicle(&hitResult, front, ray, slot2 + sign(ray.x), row, nearest, aa);
        reflected = hitResult;
        nearest = vehicleResult2;
        if (nearest < depth) {
            colour = reflected * (daylight + vec3(0.061f)) * (0.47f + 0.53f * exp(-nearest * 0.491f));
        }
    }
    if (!entry) {
        let rail = wire(front.x, 0.038f, 1.713f, aa.x);
        var baluster: f32;
        if (mesh) {
            baluster = wire(front.x, 0.012f, 0.124f, aa.x);
        } else {
            baluster = wire(front.y, 0.021f, 0.294f, aa.y);
        }
        let top = 1f - smoothstep(1.14f - aa.y, 1.146f + aa.y, front.y);
        let crossbar = 1f - smoothstep(0.023f - aa.y, 0.031f + aa.y, min(abs(front.y - 1.129f),
                abs(front.y - 0.236f)));
        let fence = max(crossbar, max(rail, baluster) * top);
        var steel: vec3f;
        if (mesh) {
            steel = outgoingLight * 0.571f;
        } else {
            steel = outgoingLight * 0.78f;
        }
        colour = mix(colour, steel + vec3f(0.014f, 0.021f, 0.023f), vec3(fence));
    }
    outgoingLight = colour;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const archSlate=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    var p = fragmentIn.metric * 0.615f;
    // Metric U carries a distinct negative offset on stamped steel
    // with scalloped laps. The rectangular and banded slates retain
    // their surveyed dimensions on the same material.
    let scalloped = p.x < -128f;
    if (scalloped) {
        p.x += 256f;
    }
    let banded = p.x > 128f;
    if (banded) {
        p.x -= 256f;
    }
    let row = floor(p.y / 0.289f);
    let uv = vec2f(p.x / 0.216f + (row - floor(row / 2f) * 2f) * 0.5f, p.y / 0.289f);
    let key = floor(uv);
    let grain = fract((key.x * 0.413f + key.y * 0.751f) * (21.236f + key.x * 8.314f + key.y * 6.377f));
    let aa = max(vec2f(0.001f), fwidth(p) * vec2f(2.42f, 1.83f));
    let edge = abs(fract(uv + vec2(0.5f)) - vec2(0.5f));
    let paint = smoothstep(vec2(0.029f) - aa, vec2(0.029f) + aa, edge);
    var tone = diffuseColor.xyz * (0.851f + 0.261f * grain);
    if (banded) {
        let keyValue = key + vec2f(3f, 2f);
        let motif = abs(keyValue - floor(keyValue / vec2f(7f, 6f)) * vec2f(7f, 6f) - vec2f(3f, 2f));
        let light = 1f - step(1.36f, motif.x + motif.y);
        tone = mix(tone, vec3f(0.437f, 0.408f, 0.328f), vec3(light));
    }
    let line = smoothstep(0.061f - aa.y, 0.061f + aa.y, fract(uv.y));
    diffuseColor = vec4f(tone * (0.693f + 0.307f * paint.x * paint.y) * (0.786f + 0.214f * line), diffuseColor.w);
    if (scalloped) {
        let courses = p / vec2f(0.174f, 0.119f);
        let course = floor(courses.y);
        let across = courses.x + fract(course * 0.5f);
        let side = abs(fract(across) - 0.5f);
        // Curved lower edge of this course over the preceding one.
        // Fold the narrow side lap into it without a rectangular grid.
        let roundLip = 0.614f * (1f - sqrt(max(0.002f, 1f - 3.992f * side * side)));
        let lap = fract(courses.y) - roundLip;
        let width = max(aa.x * 2.37f, aa.y * 4.59f);
        let reveal = 1f - smoothstep(0.23f, 0.85f, width);
        let join = min(abs(lap), length(vec2f(0.5f - side, min(0f, lap))));
        let groove = 1f - smoothstep(0.009f, 0.05f + width, join);
        let rim = 1f - smoothstep(0.017f, 0.066f + width, abs(lap - 0.083f));
        let fold = 0.084f * (1f - 4f * side * side);
        let press = 0.984f + reveal * (fold + 0.241f * rim - 0.461f * groove);
        diffuseColor = vec4f((scene.diffuse * fragmentIn.vColor.xyz) * press, diffuseColor.w);
    }
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const archLantern=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    diffuseColor *= fragmentIn.vColor;
    var reflectedLight: ReflectedLight;
    reflectedLight.indirectDiffuse += vec3f(1f);
    reflectedLight.indirectDiffuse *= diffuseColor.xyz;
    var outgoingLight = reflectedLight.indirectDiffuse;
    outgoingLight += luminous(fragmentIn.vColor.xyz * vec3f(1.316f, 1.216f, 1.071f));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.625f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const archBeacon=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.faceDirection}
${Shading.basis}
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    outgoingLight += luminous(fragmentIn.vColor.xyz * 5.06f);
    fragmentColor = vec4f(outgoingLight, 1f);
    if (scene.nightLevel > 0.024f) {
        fragmentColor.w = 0.625f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const archSign=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.faceDirection}
${Shading.basis}
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    outgoingLight += luminous(fragmentIn.vColor.xyz * 0.963f);
    fragmentColor = vec4f(outgoingLight, 1f);
    if (scene.nightLevel > 0.024f) {
        fragmentColor.w = 0.625f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const archPrint=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColourRock}
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    let eye = normalize(viewToWorldRotation() * fragmentIn.vViewPosition);
    let paneNormal = normalize(viewToWorldRotation() * normal);
    let facing = clamp(abs(dot(paneNormal, eye)), 0f, 1f);
    let env = min(vec3f(2.5f), paneReflection(reflect(-eye, paneNormal), 0.008f, fragmentIn.vViewPosition));
    let rim = pow(1f - facing, 4f);
    let backlight = step(0.4285714f, fragmentIn.vMapUv.y);
    let result = scene.localHours + 20f;
    let h = result - floor(result / 24f) * 24f + 4f;
    let trade = smoothstep(5f, 7.17f, h) * (1f - smoothstep(21.46f, 23.77f, h));
    let light = 0.096f + 0.904f * trade;
    let paper = diffuseColor.xyz * vec3f(0.943f, 0.973f, 1f);
    outgoingLight = outgoingLight * 0.771f + paper * (0.018f + 0.083f * backlight);
    outgoingLight += luminous(paper * (0.047f + backlight * 0.268f) * light);
    outgoingLight += env * (0.059f + rim * 0.212f);
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const archAisle=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColour}
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    if (fragmentIn.hallUV.x <= -128f) {
        var aislePoint = vec2f(-fragmentIn.hallUV.x, fragmentIn.hallUV.y);
        let finish = floor(aislePoint.x / 128f);
        aislePoint.x -= 128f * finish;
        let imageA = (finish >= 8f && finish < 40f) || finish >= 64f;
        var tint = fragmentIn.vColor.xyz;
        let d = clamp(fwidth(aislePoint) * 0.53f, vec2f(0.0006f), vec2f(0.22f));
        let trading = smoothstep(6.42f, 8.38f, scene.localHours) - smoothstep(20.42f, 22.08f, scene.localHours);
        let activeAisle = 0.241f + 0.759f * max(trading, 0f);
        let imageAValue = !imageA;
        let condition = imageAValue && (finish >= 40f || finish == 7f);
        var upLight: f32;
        if (condition) {
            let normalA = viewToWorldRotation() * normal;
            let topA = max(0f, normalA.y);
            let wrapLight = 0.144f + 0.167f * topA + 0.043f * normalA.z - 0.029f * normalA.x;
            let edgeA = pow(1f - clamp(abs(dot(normal, normalize(fragmentIn.vViewPosition))), 0f, 1f), 2.3f);
            let weave = aislePoint * vec2f(617f, 659f);
            let detailA = 1f - smoothstep(0.0013f, 0.009f, max(d.x, d.y));
            let thread = sin(weave.x) * sin(weave.y) * 0.079f + 0.045f * cos(weave.x * 0.41f + weave.y * 0.51f);
            if (finish == 40f) {
                let woodline = aislePoint.x + 0.003f * cos(aislePoint.y * 13.7f);
                let grainA = 0.054f * sin(woodline * 252f) + 0.029f * sin(woodline * 411f);
                tint *= 1f + detailA * grainA;
                upLight = wrapLight + 0.028f;
            } else {
                let crease = cos(aislePoint.x * 44.71f + 1.3f * sin(aislePoint.y * 2.91f));
                let ripples = sin(aislePoint.x * 113.89f + sin(aislePoint.y * 13.91f));
                let smoothA = 1f - smoothstep(0.009f, 0.049f, d.x + d.y);
                var fabric = 1f + detailA * thread + smoothA * (0.068f * crease + 0.029f * ripples);
                if (finish == 41f) {
                    let quilt = mat2x2f(vec2f(0.7071f, -0.7071f), vec2f(0.7071f)) * aislePoint / vec2(0.123f);
                    let grooves = vec2(0.5f) - cos(quilt * 6.283f) * 0.5f;
                    fabric *= 1f - 0.193f * smoothA * pow(max(grooves.x, grooves.y), 5f);
                }
                if (finish == 43f) {
                    fabric += smoothA * 0.122f * crease;
                }
                tint *= max(0.54f, fabric);
                upLight = wrapLight + 0.063f + 0.079f * edgeA;
            }
        } else {
            if (finish >= 8f) {
                let origin = stockOrigin(finish - select(8f, 64f, finish >= 64f));
                let cell = vec2f(0.2f, 0.083333336f);
                var coords = clamp(aislePoint, vec2f(0.0039f, 0.0078f), vec2f(0.9961f, 0.9922f));
                let goodsA = finish == 9f || finish == 15f || finish == 28f || finish == 34f;
                if (goodsA) {
                    let extentA = vec2f(vec2i(textureDimensions(shopStockMap, 0i))) * cell;
                    let weightA = vec2(1f) - smoothstep(vec2f(0.472f), vec2f(1.31f), d * 2f * extentA);
                    let fractionA = fract((origin + coords) * extentA - vec2(0.5f));
                    coords += weightA * 0.84f * fractionA * (vec2(1f) - fractionA) * (fractionA * 2f - vec2(1f))
                        / extentA;
                }
                let art = textureSampleGrad(shopStockMap, shopStockSampler, (origin + coords) * cell,
                    dpdx(aislePoint) * cell, dpdy(aislePoint) * cell);
                tint *= mix(vec3f(0.091f, 0.086f, 0.078f), art.xyz, vec3(art.w));
                upLight = select(0.293f, 0.376f, goodsA);
            } else {
                if (finish >= 5f) {
                    let lens = select(0.49f, 1f, finish == 5f);
                    tint *= 1f - 0.094f * abs(2f * fract(aislePoint.y) - 1f);
                    upLight = lens;
                    outgoingLight *= 0.103f;
                } else {
                    let q = aislePoint / select(vec2f(0.601f), vec2f(0.503f), vec2(finish == 2f));
                    let f = abs(fract(q - vec2(0.5f)) - vec2(0.5f));
                    let a = smoothstep(vec2f(0.0012f), vec2f(0.004f) + d, min(f, vec2f(0.5f)));
                    let noiseA = fract(52.982f * fract(dot(floor(aislePoint * 162f), vec2f(0.06711f, 0.00584f))));
                    let fine = 1f - smoothstep(0.008f, 0.057f, d.x + d.y);
                    let grit = 1f + fine * (noiseA - 0.5f) * select(0.157f, 0.361f, finish == 2f);
                    let seam = 0.879f + 0.121f * a.x * a.y;
                    let lamp = abs(fract(aislePoint / vec2f(2.44f, 2.76f) + vec2(0.5f)) - vec2(0.5f))
                        * vec2f(2.44f, 2.76f);
                    let pool = 1f / (1f + 1.88f * dot(lamp, lamp));
                    if (finish == 1f || finish == 2f) {
                        var fibreChoice: f32;
                        if (finish == 2f) {
                            let dotResult = dot(floor(q), vec2f(1f));
                            fibreChoice = mix(0.924f, 1f, step(1f, dotResult - floor(dotResult / 2f) * 2f));
                        } else {
                            fibreChoice = 1f;
                        }
                        let fibre = fibreChoice;
                        tint *= grit * seam * fibre;
                        upLight = 0.157f + 0.124f * pool;
                    } else {
                        if (finish == 3f) {
                            tint *= grit * seam;
                            upLight = 0.083f + 0.124f * pool;
                        } else {
                            let marginA = vec2(0.5f) - abs(aislePoint - vec2(0.5f));
                            let contactA = smoothstep(0.004f, 0.202f, min(marginA.x, marginA.y));
                            tint *= grit * (1f - 0.864f * contactA);
                            upLight = 0.172f;
                            outgoingLight *= 1f - 0.914f * contactA;
                        }
                    }
                }
            }
        }
        let lampA = tint * vec3f(1f, 0.969f, 0.898f) * upLight;
        let directA = outgoingLight * select(0.328f, 0.045f, imageA);
        outgoingLight = directA + lampA + luminous(lampA * activeAisle);
    } else {
        let pavement = step(64f, fragmentIn.hallUV.x);
        let tile = fragmentIn.hallUV - vec2f(128f, 0f);
        let mm = fract(tile * vec2f(1.465f, 1.839f));
        let w = max(vec2f(0.002f), fwidth(tile) * vec2f(1.465f, 1.839f));
        let joint = smoothstep(vec2f(0.001f), vec2f(0.004f) + w, min(mm, vec2(1f) - mm));
        let grain = fract(dot(sin(floor(tile * 121f)), vec2f(541.174f, 237.491f)));
        let x = max(0f, abs(tile.x) - 1.279f);
        let y = 3.721f * (fract(tile.y / 3.721f + 0.5f) - 0.5f);
        let pool2 = 1f / (1f + 0.257f * (x * x + y * y));
        let side = 1f - smoothstep(1.194f, 2.18f, abs(tile.x));
        let shine = (0.925f + 0.113f * grain) * (0.81f + 0.19f * joint.x * joint.y);
        let fixtureChoice = mix(0.268f, 0.037f + 0.126f * pool2 * side, pavement);
        let fixture = fragmentIn.vColor.xyz * vec3f(1f, 0.895f, 0.772f) * fixtureChoice;
        outgoingLight += fixture + luminous(fixture * 0.697f);
        outgoingLight *= mix(1f, shine, pavement);
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const campbell=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColour}
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    let campRay = viewToWorldRotation() * fragmentIn.vViewPosition;
    let campP = scene.cameraPosition - campRay;
    let campN = viewToWorldRotation() * normal;
    let campV = normalize(campRay);
    let room = foyerLocal(campP);
    let axes = foyerAxes(campN);
    let fKind = floor(fragmentIn.foyerUV.x / 64f);
    let fUV = vec2f(fragmentIn.foyerUV.x - 64f * fKind, fragmentIn.foyerUV.y);
    var paperChoice: vec2f;
    if (abs(axes.y) > 0.66f) {
        paperChoice = room.xz;
    } else {
        var choice: f32;
        if (abs(axes.x) > 0.69f) {
            choice = room.z;
        } else {
            choice = room.x;
        }
        paperChoice = vec2f(choice, room.y);
    }
    let paper = paperChoice;
    let filtered = clamp(max(length(dpdx(paper)), length(dpdy(paper))), 0.0002f, 0.23f);
    let mineralResult = mineral(floor(paper * 248f));
    let tooth = (mineralResult - 0.5f) * (1f - smoothstep(0.0026f, 0.017f, filtered));
    var glazing = 0f;
    var contact = 1f;
    let mottling = sediment(paper * 17f);
    var wear = 0.981f + 0.04f * mottling + 0.038f * tooth;
    if (fKind == 3f) {
        var joint: f32;
        wear = ceramic(room.xz - vec2f(54.531f, 4.316f), filtered, vec2f(0.599f), &joint);
        contact = soles(room.xz);
        glazing = (1f - joint) * (0.063f + 0.031f * mottling);
    } else {
        if (fKind == 4f) {
            let grid = abs(fract((room.xz - vec2f(50.417f, 4.228f)) / vec2f(1.224f, 0.612f) + vec2(0.5f))
                - vec2(0.5f));
            let slot = min(grid.x * 1.224f, grid.y * 0.612f);
            wear -= 0.48f * (1f - smoothstep(0.001f, 0.003f + 0.45f * filtered, slot)) * min(1f,
                0.009f / filtered);
            let d = min(min(room.x - 50.417f, 63.669f - room.x), min(room.z - 4.24f, 12.804f - room.z));
            contact = 1f - 0.285f * exp(-6.4f * max(d, 0f));
        } else {
            if (fKind == 5f) {
                let sedimentResult = sediment(paper * vec2f(13f, 0.64f));
                let uv = vec2f(paper.x + sedimentResult * 0.012f, paper.y);
                let fibre = sediment(uv * vec2f(278f, 2.574f));
                wear = 0.854f + 0.107f * fibre + 0.121f * sediment(uv * vec2f(51f, 1.886f)) + 0.066f * tooth;
                contact *= 0.57f + 0.43f * smoothstep(-0.88f, 0.998f, -axes.z);
                glazing = 0.048f;
            } else {
                if (fKind == 6f) {
                    let w = paper * vec2f(187f, 216f);
                    let yarn = cos(w * 6.283f) * (vec2(1f) - smoothstep(vec2f(0.16f), vec2f(0.72f), fwidth(w)));
                    wear = 0.996f + 0.051f * (yarn.x + yarn.y) + 0.29f * tooth + 0.044f * (mottling - 0.5f);
                    glazing = 0.027f;
                } else {
                    if (fKind == 7f) {
                        let rib = room.z * 56f;
                        wear = 0.866f + 0.136f * tooth + 0.242f * (1f - smoothstep(0.21f, 0.47f, fwidth(rib)))
                            * cos(rib * 6.283f);
                        contact = 0.755f + 0.177f * sediment(room.xz * 4.6f);
                    } else {
                        if (fKind == 2f || fKind == 8f) {
                            let brush = mineral(floor(fUV * vec2f(183f, 1.17f))) - 0.5f;
                            wear += 0.141f * brush * (1f - smoothstep(0.003f, 0.02f, filtered));
                            glazing = select(0.237f, 0.157f, fKind == 2f);
                        } else {
                            if (fKind == 9f) {
                                var jointResult: f32;
                                wear = ceramic(room.xz - vec2f(50.414f, 1.269f), filtered,
                                    vec2f(0.8811f, 0.74775f), &jointResult);
                                let boxDistanceResult = boxDistance(room.xz, vec4f(50.418f, 1.272f, 51.934f,
                                        3.787f));
                                let barrier = min(boxDistanceResult,
                                    boxDistance(room.xz, vec4f(61.25f, 4.23f, 63.33f, 6.91f)));
                                let sill = min(abs(4.219f - room.z), abs(room.z - 1.355f));
                                contact = (1f - 0.426f * exp(-8.67f * sill))
                                    * (1f - 0.691f * exp(-6.641f * max(0f, barrier)));
                                glazing = 0.027f;
                            } else {
                                if (fKind == 10f) {
                                    let vein = abs(sin(128f * room.y + 5.2f * room.x + 17.6f * room.z));
                                    wear = 0.913f + 0.119f * vein + 0.138f * tooth + (0.145f - 0.147f * mottling);
                                    glazing = 0.015f;
                                } else {
                                    wear += 0.087f * tooth;
                                    contact *= 1f - 0.336f * exp(-8.9f * abs(room.y - 26.992f));
                                    contact *= 1f - 0.256f * exp(-6.2f * abs(room.y - 33.568f));
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    if (fKind == 1f || fKind == 0f) {
        if (room.x < 50.581f && room.y < 30.008f) {
            let lower = abs(room.y - 27.869f);
            let insideA = smoothstep(5.18f, 5.611f, room.z) * (1f - smoothstep(9.42f, 9.821f, room.z));
            contact *= 1f - insideA * 0.303f * exp(-15.38f * lower);
        }
        let height = max(0f, room.y - 26.986f);
        contact *= 1f - 0.157f * exp(-2.787f * height);
        let dirt = (0.785f - mottling) * smoothstep(0.517f, 0.687f, sediment(paper * 6.3f));
        wear -= 0.117f * dirt * (1f - smoothstep(0.018f, 0.44f, height));
    } else {
        if (fKind == 3f || fKind == 9f) {
            var matLane = 1f - smoothstep(0.016f, 1.86f, abs(room.x - 55.774f));
            matLane *= 1f - smoothstep(0.13f, 3.727f, abs(room.z - 4.31f));
            let scuff = sediment(paper * vec2f(47f, 11f) + vec2(mottling * 0.378f));
            wear *= 1f - matLane * (0.017f + 0.046f * scuff + 0.158f * smoothstep(0.681f, 0.997f, scuff));
            glazing *= 1f - 0.74f * matLane;
        }
    }
    let albedoC = diffuseColor.xyz * wear;
    let lumens = foyerLight(campP, campN, campV, albedoC);
    let fixture = lumens / max(scene.sceneGrade, vec3f(0.012f));
    outgoingLight = (outgoingLight * wear + fixture) * contact;
    let grazing = pow(1f - clamp(dot(campN, campV), 0f, 1f), 4f);
    if (glazing > 0.003f) {
        let rayC = reflect(-campV, campN);
        let blurC = select(4.06f, 3.31f, fKind == 2f || fKind == 8f);
        let probeC = streetRay(rayC, fragmentIn.vViewPosition, blurC);
        let glowC = textureSampleLevel(reflectedStreetMap, reflectedStreetSampler, probeC, blurC).xyz;
        let sheenC = min(glowC, vec3f(1.76f) / max(scene.sceneGrade, vec3f(0.035f)));
        let polish = 0.316f + 0.969f * grazing;
        outgoingLight += (sheenC + fixture * 0.316f) * (glazing * contact * polish);
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.6171875f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const urbanGlass=`
${firedBond}
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let pane = fragmentIn.elevation.xy;
    // These two components are integral tags, interpolated alongside
    // the continuous UV. Keep divisions at bay boundaries deterministic.
    let form = round(fragmentIn.elevation.z);
    var salt = round(fragmentIn.elevation.w);
    // A dark solar-control curtain wall. Recover the same office and
    // tenancy key before computing daylight, blinds and night lighting.
    let solarGlass = form == 1f && salt < 0f;
    if (solarGlass) {
        salt = -salt - 1f;
    }
    // These two window forms are cut into measured walls. Decode
    // their room use before deriving light and blind variation.
    let institution = (form == 2f || form == 3f) && salt < 0f;
    let hall = institution && salt < -512f;
    let classroom = institution && !hall;
    if (institution) {
        salt = -salt - select(1f, 513f, hall);
    }
    var suiteSkin = 0f;
    if ((form == 5f || form == 6f) && salt < 0f) {
        suiteSkin = floor((-salt - 1f) / 236f) + 1f;
        let saltValue = -salt - 1f;
        salt = saltValue - floor(saltValue / 236f) * 236f;
    }
    let key = fract(salt * 0.618034f);
    let bay = floor(pane);
    let point = fract(pane);
    let delta = abs(point - vec2(0.5f));
    let gradPane = fwidth(pane);
    let footprint = fwidth(fragmentIn.glassPoint.xy);
    let aa = clamp(gradPane * 0.572f, vec2f(0.00017f), vec2f(0.23f));
    let tenant = roomKey(vec2f(floor((bay.x + (salt - floor(salt / 2f) * 2f)) * 0.5f), bay.y) + vec2(salt));
    let panel = roomKey(bay + vec2(salt));
    let row = roomKey(vec2f(bay.y, salt));
    let curtain = form < 2f;
    let heritage = form == 4f || form == 8f;
    let retail = form >= 16f;
    let backed = fragmentIn.shopEntry.x < 0f;
    let deck = form == 9f;
    let apartment = form == 5f || form == 6f;
    let furnished = form <= 6f || form == 8f;
    let plate = furnished || retail;
    let house = form >= 11f && form < 16f;
    let timber = form == 11f || form == 13f;
    let metal = form == 7f || form == 14f || suiteSkin == 2f;
    let solid = form == 10f || form == 14f;
    let brickwork = form == 8f || form == 15f || suiteSkin == 1f;
    var halfPane = vec2f(0.469f, 0.31f);
    var sill = 0.54f;
    var frame = vec3f(0.052f, 0.056f, 0.057f);
    var bar = vec2f(0.021f, 0.014f);
    if (curtain) {
        halfPane = vec2f(0.487f, select(0.311f, 0.367f, form == 0f));
        sill = select(0.521f, 0.578f, form == 0f);
        frame = select(vec3f(0.027f, 0.029f, 0.03f), vec3f(0.19f, 0.215f, 0.211f), vec3(form == 0f));
        bar = vec2f(0.013f, 0.008f);
    } else {
        if (form == 2f) {
            halfPane = vec2f(0.486f, 0.272f);
            sill = 0.535f;
        } else {
            if (form == 3f) {
                halfPane = vec2f(0.367f, 0.406f);
                sill = 0.515f;
            } else {
                if (heritage) {
                    halfPane = vec2f(0.299f, 0.304f);
                    sill = 0.514f;
                    frame = select(vec3f(0.109f, 0.093f, 0.077f), vec3f(0.68f, 0.629f, 0.53f), vec3(key > 0.54f));
                } else {
                    if (apartment) {
                        halfPane = select(vec2f(0.371f, 0.274f), vec2f(0.462f, 0.3875f), vec2(form == 5f));
                        sill = select(0.538f, 0.4545f, form == 5f);
                        frame = select(vec3f(0.031f, 0.036f, 0.039f), vec3f(0.418f, 0.426f, 0.401f),
                            vec3(key > 0.71f));
                        bar = vec2f(0.017f, 0.019f);
                    } else {
                        if (form == 7f) {
                            halfPane = vec2f(0.46f, 0.119f);
                            sill = 0.731f;
                        } else {
                            if (deck) {
                                halfPane = vec2f(0.464f, 0.275f);
                                sill = 0.572f;
                            } else {
                                if (house) {
                                    halfPane = select(vec2f(0.317f, 0.239f), vec2f(0.216f, 0.244f), vec2(timber));
                                    sill = select(0.489f, 0.472f, timber);
                                    frame = select(vec3f(0.038f, 0.043f, 0.045f), vec3f(0.742f, 0.746f, 0.701f),
                                        vec3(timber || key > 0.69f));
                                } else {
                                    if (retail) {
                                        halfPane = vec2f(0.5f);
                                        bar = vec2f(0f);
                                        sill = 0.5f;
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    let axis = vec2f(point.x - 0.5f, point.y - sill);
    let opening = halfPane - abs(axis);
    var choice: f32;
    if (solid) {
        choice = 0f;
    } else {
        if (backed) {
            choice = 1f;
        } else {
            choice = reveal(opening, aa);
        }
    }
    var glaze = choice;
    var leaf = axis;
    var jamb: f32;
    if (solid || retail) {
        jamb = 0f;
    } else {
        jamb = reveal(opening + bar, aa);
    }
    if (!retail && !solid && !deck) {
        let condition = apartment || heritage || (house && !timber);
        let doubleLeaf = condition || form == 7f;
        var seamChoice: f32;
        if (form == 6f) {
            seamChoice = 0.083f;
        } else {
            seamChoice = select(0f, 0.053f, form == 12f);
        }
        let seam = axis.x + seamChoice;
        var vert: f32;
        if (doubleLeaf) {
            vert = band(abs(seam) - select(0.009f, 0.012f, heritage), aa.x);
            leaf.x -= 0.5f * (sign(seam) * halfPane.x - seamChoice);
        } else {
            vert = 1f;
        }
        if (apartment && key > 0.573f) {
            let wing = select(0.176f, 0.243f, form == 5f);
            vert = band(abs(abs(axis.x) - wing) - 0.008f, aa.x);
            leaf.x = axis.x - 0.5f * (halfPane.x + wing) * sign(axis.x) * step(wing, abs(axis.x));
        }
        var railChoice: f32;
        if (heritage || timber) {
            railChoice = 0.014f;
        } else {
            if (apartment) {
                railChoice = 0.138f;
            } else {
                railChoice = select(0.18f, 0.112f, house);
            }
        }
        let rail = railChoice;
        let transom = heritage || house || form == 6f || (form == 1f && key < 0.24f);
        var horiz: f32;
        if (transom) {
            horiz = band(abs(axis.y - rail) - 0.008f, aa.y);
            leaf.y -= 0.5f * (sign(axis.y - rail) * halfPane.y + rail);
        } else {
            horiz = 1f;
        }
        glaze *= vert * horiz;
    }
    let Nworld = viewToWorldRotation() * normalize(fragmentIn.vNormal);
    let Uworld = normalize(cross(vec3f(0.00001f, 1f, 0f), Nworld));
    let positionM = scene.cameraPosition - viewToWorldRotation() * fragmentIn.vViewPosition;
    let metres = vec2f(dot(Uworld, positionM), positionM.y);
    let finishUV = metres + vec2(salt * 0.376f);
    var tone = diffuseColor.xyz;
    let grain = textureSample(castStoneMap, castStoneSampler, finishUV * 0.433f).x;
    tone *= 0.78f + 0.417f * grain;
    if (brickwork) {
        let brick = firedFace(clayMap, claySampler, finishUV / vec2f(1.211f, 1.154f));
        if (form == 15f || suiteSkin == 1f) {
            let fired = brick * vec3f(6.186f, 11.08f, 15.191f);
            let silica = dot(fired, vec3f(0.417f, 0.409f, 0.174f));
            tone *= clamp(vec3(0.537f) + mix(vec3(silica), fired, vec3(0.58f)) * 0.475f, vec3(0.53f),
                vec3(1.94f));
        } else {
            tone *= brick * 1.82f;
        }
    }
    var condition2 = metal;
    if (!metal) {
        condition2 = timber && fragmentIn.shopEntry.x <= 0f;
    }
    if (condition2) {
        var joint: f32;
        if (metal) {
            joint = metres.x * 5.9f;
        } else {
            joint = metres.y * 6.21f;
        }
        let width = max(0.001f, fwidth(joint));
        let lip = 1f - band(abs(fract(joint) - 0.17f) - 0.061f, width * 0.49f);
        tone *= 1f + (0.069f * sin(6.2832f * joint) - 0.35f * lip) * (1f - smoothstep(0.09f, 0.74f, width));
    }
    if (suiteSkin == 3f) {
        let u = metres.y * 2.833f;
        let fw = max(0.0001f, fwidth(u));
        let lap = 1f - band(abs(fract(u) - 0.817f) - 0.027f, fw * 0.57f);
        tone *= 1f - (0.392f * lap + 0.056f * fract(u)) * (1f - smoothstep(0.12f, 1.1f, fw));
    }
    let border = vec2(0.5f) - delta;
    let score = 1f - reveal(border - vec2f(0.005f, 0.003f), aa);
    let ridge = 1f - reveal(border - vec2f(0.026f, 0.011f), aa);
    let drip = band(opening.x + 0.015f, aa.x) * (1f - band(abs(opening.y + 0.042f) - 0.015f, aa.y));
    let arris = 1f - band(abs(border.x - 0.052f) - 0.017f, aa.x);
    if (curtain) {
        var spandrel = mix(vec3f(0.051f, 0.073f, 0.081f), vec3f(0.113f, 0.138f, 0.136f), vec3(key));
        if (form == 1f) {
            spandrel *= vec3f(0.52f, 0.507f, 0.56f);
            if (solarGlass) {
                spandrel *= 0.321f;
            }
        }
        tone = mix(spandrel * (0.893f + 0.182f * row), frame, vec3(ridge));
        tone *= 1f - 0.46f * score;
    } else {
        if (heritage) {
            let stone = vec3f(0.712f, 0.659f, 0.556f);
            let lintel = reveal(vec2f(opening.x + 0.075f, 0.024f - abs(opening.y + 0.053f)), aa);
            let trims = reveal(opening + vec2f(0.052f, 0.049f), aa) - jamb;
            tone = mix(tone, stone * (1f - 0.69f * score), vec3(max(lintel, trims)));
            tone *= 1f - 0.147f * ridge - 0.18f * drip;
        } else {
            if (house && !solid) {
                let top = fragmentIn.shopEntry.y;
                let rows = max(1f, pane.y / max(0.0001f, top));
                let shadow = smoothstep(0.013f, 0.231f, (1f - top) * rows);
                let edge = max(-opening.x - bar.x, -opening.y - bar.y);
                let penumbra = smoothstep(-0.008f, 0.057f + aa.y, edge);
                tone *= (0.648f + 0.352f * shadow) * mix(select(0.752f, 0.596f, axis.y < -0.184f), 1f, penumbra);
                if (fragmentIn.shopEntry.x > 0f) {
                    let pitch = fragmentIn.shopEntry.x;
                    let width2 = clamp(0.54f * fwidth(pitch), 0.001f, 0.484f);
                    let lip2 = abs(fract(pitch + 0.521f) - 0.5f);
                    let gap = band(0.044f - lip2, width2) - band(-0.044f - lip2, width2);
                    let grainM = (1f - 0.157f * fract(pitch)) * (1f - 0.635f * gap);
                    tone *= mix(0.87f, grainM, 1f - smoothstep(0.136f, 0.415f, width2));
                }
            } else {
                if (!metal) {
                    tone *= 1f - 0.371f * score - 0.142f * ridge - 0.196f * drip;
                    if (form == 3f) {
                        tone *= 1f - 0.34f * arris;
                    }
                    if (form == 2f || deck) {
                        tone *= 0.53f + 0.47f * smoothstep(0f, 0.215f, abs(axis.y) - halfPane.y + 0.032f);
                    }
                    if (solid) {
                        tone *= 0.62f + 0.38f * smoothstep(0f, 0.055f, border.x);
                    }
                }
            }
        }
    }
    let occlusion = smoothstep(-0.004f, 0.083f, min(opening.x, opening.y));
    let revealTone = frame * (0.67f + 0.33f * occlusion);
    tone = mix(tone, revealTone, vec3(jamb));
    diffuseColor = vec4f(mix(tone, vec3f(0.018f, 0.028f, 0.031f), vec3(glaze)), diffuseColor.w);
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    if (glaze > 0.001f || curtain) {
        let eyeM = normalize(viewToWorldRotation() * fragmentIn.vViewPosition);
        let facing = max(0.053f, abs(dot(Nworld, eyeM)));
        let travel = -vec2f(dot(eyeM, Uworld), eyeM.y) / vec2(facing);
        var reflected = reflect(-eyeM, Nworld);
        // Deflection changes across a pane, and starts again at each
        // mullion. Use the same divisions as the actual sash.
        let bow = select(axis * 0.37f, leaf * (1.17f + 0.87f * key), vec2(plate));
        let ripple = vec2f(panel - 0.52f, row - 0.5f) + bow;
        reflected += Uworld * 0.009f * ripple.x + vec3f(0f, 0.008f * ripple.y, 0f);
        if (curtain) {
            reflected.y += 0.13f * smoothstep(14f, 75f, positionM.y - scene.cameraPosition.y);
        }
        var environment = vec3f(0f);
        if (!backed) {
            // One stable projection for all facade glass. Curtain walls
            // have a slightly broader lobe than small shopfront panes.
            let fine = select(0.00169f + 0.00052f * key, 0.00218f, curtain);
            let detail = select(0.083f, 0.317f, curtain);
            environment = windowPlate(house || apartment, reflected, Nworld, fragmentIn.vViewPosition,
                select(0.00493f, fine, plate), select(0.487f, detail, plate));
        }
        environment = min(vec3f(4.6f), environment);
        let skyTint = vec3f(0.34f, 0.504f, 0.713f) * smoothstep(0.028f, 0.817f, reflected.y);
        if (scene.weatherMode < 0.5f) {
            environment = max(environment, skyTint);
        }
        let angle = pow(clamp(1f - facing, 0f, 1f), 4.2f);
        var strength: f32;
        if (curtain) {
            strength = select(0.249f, 0.193f, form == 1f) + 0.063f * key;
            if (solarGlass) {
                strength = 0.069f + 0.023f * key;
            }
        } else {
            strength = 0.134f;
        }
        var tint: vec3f;
        if (curtain) {
            tint = normalize(pow(max(fragmentIn.vColor.xyz, vec3f(0.031f)), vec3f(0.43f))) * 1.417f;
        } else {
            tint = vec3f(0.878f, 0.967f, 1f);
        }
        var interfacesChoice: f32;
        if (retail) {
            interfacesChoice = 1.716f + 0.227f * key;
        } else {
            if (house || heritage) {
                interfacesChoice = 2.06f;
            } else {
                interfacesChoice = 2.29f + 0.586f * key;
            }
        }
        let interfaces = interfacesChoice;
        var layer: f32;
        if (curtain) {
            layer = strength + 0.53f * angle;
        } else {
            layer = paneReflectance(facing, interfaces);
        }
        if (!curtain && !retail) {
            let veil = smoothstep(0.032f, 0.41f, reflected.y) * smoothstep(0.03f, 0.38f, environment.z
                - environment.x);
            let luma = vec3(dot(environment, vec3f(0.221f, 0.695f, 0.084f)));
            environment = mix(environment, luma, vec3((0.441f + 0.127f * row) * veil));
            tint = mix(vec3f(0.851f, 0.944f, 0.975f), vec3f(0.991f, 0.995f, 0.94f), vec3(key));
        }
        var mirror = environment * tint * layer * (0.797f + 0.314f * panel);
        let incidence = smoothstep(0.001f, 0.116f, dot(Nworld, scene.sunVector));
        let sunlitBay = smoothstep(0.0002f, 0.0077f, length(reflectedLight.directDiffuse));
        let sunnyPaneResult = sunnyPane(reflected, facing, select(0.09f, 0.23f, retail), incidence * sunlitBay);
        mirror += sunnyPaneResult * select(0.734f, 1.053f, curtain);
        var pitch2 = select(vec2f(0.464f, 0.318f), vec2f(0.438f, 0.343f), vec2(house));
        // The same facade can have a four metre slider beside a narrow
        // bedroom. Both varyings follow the wall, one in bays, one in
        // local metres. Their gradient ratio cancels perspective.
        if (furnished) {
            let minPitch = select(0.138f, 0.052f, institution);
            pitch2 = clamp(gradPane / max(vec2f(0.00001f), footprint),
                vec2f(minPitch, 0.167f), vec2f(1.536f, 0.548f));
        }
        var ray = travel * pitch2;
        var back = 1f;
        // Side elevations reuse shopEntry.x for siding courses. Only
        // shopfronts encode a recess in metres. Subtracting a course
        // number here can place the ray origin beyond the back wall.
        let inset = select(0f, abs(fragmentIn.shopEntry.x), retail);
        let realFront = fragmentIn.shopEntry.y > 63f;
        let entrance = fragmentIn.shopEntry.y - select(0f, 64f, realFront);
        if (retail) {
            let dx = viewToWorldRotation() * dpdx(fragmentIn.vViewPosition);
            let dy = viewToWorldRotation() * dpdy(fragmentIn.vViewPosition);
            let du = -vec2f(dot(dx, Uworld), dot(dy, Uworld));
            let dv = vec2f(dx.y, dy.y);
            let width3 = max(vec2f(0.000001f), vec2f(length(du), length(dv)));
            let grad = vec2f(length(vec2f(dpdx(pane.x), dpdy(pane.x))),
                length(vec2f(dpdx(pane.y), dpdy(pane.y))));
            var slope = dot(du, vec2f(dpdx(inset), dpdy(inset))) / max(0.00000001f, dot(du, du));
            slope = clamp(slope, -0.992f, 0.992f);
            let normalRun = sqrt(1f - slope * slope);
            pitch2 = clamp(grad / (width3 * vec2f(normalRun, 1f)), vec2f(0.311f, 0.242f), vec2f(1.439f, 0.627f));
            let axisU = Uworld * normalRun + Nworld * slope;
            let axisN = Nworld * normalRun - Uworld * slope;
            let along = dot(axisN, eyeM);
            let divisor = max(0.041f, abs(along));
            back = along / divisor;
            ray = -vec2f(dot(eyeM, axisU), eyeM.y) * pitch2 / vec2(divisor);
        }
        var frontage: f32;
        if (retail) {
            frontage = max(salt - floor(salt / 64f) * 64f, 1f);
        } else {
            frontage = 2f;
        }
        if (apartment) {
            // One wide apartment bay opens into its own room. Leave room
            // on both sides even for a half-width light on a return wall.
            frontage = max(1.08f, 3.17f * pitch2.x);
        }
        if (institution) {
            // Long school ribbons reach across most of one room. A
            // narrow classroom window may look into either half of it.
            frontage = max(1.08f, select(6.86f, 9.5f, hall) * pitch2.x);
        }
        let halfWidth = frontage * 0.5f;
        var depth: f32;
        if (retail) {
            depth = 3.897f + 2.493f * key;
        } else {
            depth = select(4.24f, 3.27f + 1.11f * tenant, apartment);
        }
        if (hall) {
            depth = 8.6f + 4.3f * tenant;
        } else if (classroom) {
            depth = 5.23f + 1.19f * tenant;
        }
        var roomChoice: f32;
        if (retail) {
            roomChoice = pane.x - halfWidth;
        } else if (apartment) {
            roomChoice = point.x - 0.5f;
        } else if (institution) {
            let side = select(-0.5f, 0.5f, salt - 2f * floor(salt * 0.5f) > 0.5f);
            roomChoice = point.x - 0.5f + side * (frontage - 1f);
        } else {
            let paneValue = pane.x + (salt - floor(salt / 2f) * 2f);
            roomChoice = paneValue - floor(paneValue / 2f) * 2f - 1f;
        }
        let room = vec2f(roomChoice, point.y - 0.5f);
        let reach = (vec2f(halfWidth, 0.478f) - room * sign(ray)) / max(abs(ray), vec2f(0.00018f));
        var stopChoice: f32;
        if (back >= 0f) {
            stopChoice = depth - inset;
        } else {
            stopChoice = inset;
        }
        let stop = stopChoice / max(0.0001f, abs(back));
        let path = clamp(min(reach.x, reach.y), 0f, stop);
        let wall = room + ray * path;
        let journey = inset + path * back;
        let ceiling = step(reach.y, reach.x) * step(0.472f, wall.y);
        let floorHit = step(reach.y, reach.x) * step(wall.y, -0.47f);
        let illum = 0.322f + 0.513f * tenant + 0.121f * row;
        let amber = vec3f(1f, 0.817f, 0.604f);
        let white = vec3f(0.856f, 0.959f, 0.991f);
        let palette = mix(amber, white, vec3(tenant));
        var roomLight = vec3f(0.023f, 0.022f, 0.021f) * illum;
        roomLight *= 0.53f + 0.47f * smoothstep(0f, 0.29f, halfWidth - abs(wall.x));
        roomLight *= 1f - 0.68f * floorHit;
        let lightUV = abs(fract(vec2f(wall.x * 1.25f, journey * 0.448f) + vec2(0.5f)) - vec2(0.5f));
        var lamp = reveal(vec2f(0.183f, 0.072f) - lightUV, aa * 2f);
        let grid = 1f - reveal(vec2f(0.49f) - lightUV, aa * 2f);
        let on = smoothstep(0.732f, 0.813f, tenant);
        roomLight += palette * ceiling * (0.014f * (1f - 0.36f * grid) + lamp * on * select(0.241f, 0.76f,
                retail));
        let blind = axis + ray * 0.129f;
        var shutter = vec3f(0f);
        var coverM = 0f;
        var nightFinish = vec3f(1f);
        var lining = 1f;
        var shelfReturn = 0f;
        var shopFill = 1f;
        var pleatM = 1f;
        if (retail) {
            let warmRoom = form == 18f || form == 19f || form == 30f || form == 22f
                || (form >= 41f && form < 44f);
            let downlights = warmRoom || key < 0.354f;
            let period = select(vec2f(1.812f, 2.416f), vec2f(1.931f, 1.894f), vec2(downlights));
            let lampWorld = vec2f(wall.x / pitch2.x, journey);
            let offsetM = lampWorld / period + vec2f(0.371f * key, 0f);
            let sourceM = abs(fract(offsetM) - vec2(0.5f)) * period;
            let aaM = clamp(length(fwidth(lampWorld)) * 0.353f, 0.004f, 0.287f);
            var halfLight: vec2f;
            if (downlights) {
                halfLight = vec2f(0.071f);
            } else {
                halfLight = select(vec2f(0.243f, 0.216f), vec2f(0.519f, 0.087f), vec2(key > 0.691f));
            }
            let deltaM = sourceM - halfLight;
            var lampDist: f32;
            if (downlights) {
                lampDist = length(sourceM) - 0.087f;
            } else {
                lampDist = max(deltaM.x, deltaM.y);
            }
            let bezel = band(0.027f - lampDist, aaM);
            let activeLamp = roomKey(floor(offsetM) + vec2(salt));
            lamp = band(-lampDist, aaM) * smoothstep(0.033f, 0.104f, activeLamp);
            let glow = 1f / (1f + dot(sourceM, sourceM) * select(4.92f, 8.56f, downlights));
            let gridM = abs(fract(lampWorld / vec2(0.604f)) - vec2(0.5f)) * 0.604f;
            var groove: f32;
            if (downlights) {
                groove = 0f;
            } else {
                groove = band(0.007f - min(gridM.x, gridM.y), aaM);
            }
            groove *= 1f - smoothstep(0.019f, 0.074f, aaM);
            let corner = smoothstep(0.009f, 0.429f, min((halfWidth - abs(wall.x)) / pitch2.x, depth - journey));
            let bulb = select(vec3f(0.92f, 0.942f, 0.914f), vec3f(1f, 0.755f, 0.467f), vec3(warmRoom));
            let soffit = mix(0.011f, 0.044f, corner) * select(1f, 0.542f, warmRoom);
            let bulbLining = bulb * (soffit * (1f - 0.38f * groove) + glow * 0.019f - bezel * 0.016f + lamp * 0.617f);
            roomLight = mix(roomLight, max(vec3f(0.002f), bulbLining), vec3(ceiling));
            let widthM = frontage / pitch2.x;
            let segments = max(1f, floor(widthM / 5.814f + 0.5f));
            var aisle = segments / frontage;
            if (form == 24f) {
                aisle = 1f / max(4.96f, frontage);
            }
            let flank = step(reach.x, min(stop, reach.y));
            // Wrap to the side wall at the same physical scale. Scaling
            // the depth as if a bay were one metre stretches the displays.
            let backU = mix(wall.x, sign(wall.x) * (halfWidth + (depth - journey) * pitch2.x), flank);
            let offset = 0.5f + 0.28f * (key - 0.5f);
            var rearV: f32;
            if (form >= 24f && form < 26f) {
                rearV = wall.y + 0.5f;
            } else {
                rearV = 0.191f + 0.793f * (wall.y + 0.478f);
            }
            var backUV = vec2f(backU * aisle + offset, rearV);
            let nearZ = 1.031f + 0.723f * key;
            let toShelf = nearZ - inset;
            var showcase: f32;
            if (entrance < 0f) {
                showcase = offset;
            } else {
                showcase = 0.5f - (entrance - halfWidth) * aisle;
            }
            var frontUV = vec2f((room.x + ray.x * toShelf) * aisle + showcase, room.y + 0.5f + ray.y * toShelf);
            let section = floor(backUV.x);
            let parts = roomKey(vec2f(section, salt + 23f));
            var index = form - 16f;
            if (index == 6f && abs(section) > 0.4f && parts > 0.29f) {
                index = 0f;
            }
            if ((index == 7f || index == 1f) && abs(section) > 0.4f && parts > 0.714f) {
                index = 5f;
            }
            let aisleNumber = floor(frontUV.x);
            let frontPart = roomKey(vec2f(aisleNumber, salt + 23f));
            if (frontPart > 0.56f) {
                frontUV.x = -frontUV.x;
            }
            let layers = 16f + (form - 24f) * 2f;
            var stock = select(index, layers, form >= 24f);
            let wing2 = flank > 0.5f || abs(section) > 0.4f;
            if (form == 16f) {
                if (wing2) {
                    stock = select(34f, 32f, parts > 0.47f);
                } else {
                    if (key > 0.357f) {
                        stock = select(34f, 32f, key > 0.627f);
                    }
                }
            }
            if ((form == 32f || form == 33f) && wing2) {
                stock = select(32f, 0f, parts > 0.64f);
            }
            if (form == 17f && wing2 && parts > 0.649f) {
                stock = select(48f, 26f, parts > 0.794f);
            }
            if (form == 20f && wing2 && parts > 0.614f) {
                stock = select(46f, 44f, parts > 0.751f);
            }
            if (form == 23f && wing2 && parts > 0.389f) {
                stock = 5f;
            }
            if (form == 30f && wing2) {
                stock = 2f;
            }
            if (form == 36f && wing2) {
                stock = 32f;
            }
            if (form == 38f && wing2) {
                stock = 4f;
            }
            if (form >= 41f) {
                if (wing2) {
                    stock = select(3f, 2f, form == 41f || form == 44f);
                } else {
                    stock = 50f + form - 41f;
                }
            }
            if (parts > 0.56f) {
                if (stock == 1f || stock == 7f || stock == 20f) {
                    backUV.x += 0.4f;
                } else {
                    if (stock == 26f) {
                        backUV.x += 0.2857143f;
                    } else {
                        backUV.x = -backUV.x;
                    }
                }
            }
            if (stock == 1f) {
                // Five 104 px shelf bays share the grocery tile. Pick a
                // stable order per store, preserving upright lettering and
                // continuity over the door and both recessed returns.
                let rack = 5f * backUV.x;
                let stride = 1f + floor(4f * fract(salt * 0.317839f));
                let position = floor(rack) * stride + floor(key * 5f);
                let sourceBay = position - 5f * floor(position * 0.2f);
                let extent = select(104f, 96f, sourceBay > 3.5f);
                backUV.x = (104f * sourceBay + 1.9f + (extent - 3.8f) * fract(rack)) / 512f;
            }
            var rear = fittings(stock, backUV);
            if (form == 24f && flank > 0.5f) {
                // The board is at the end of the classroom. Its side
                // returns are painted, never a retail inventory.
                rear = vec4f(vec3f(0.354f, 0.359f, 0.333f) *
                    (0.73f + 0.42f * smoothstep(-0.42f, 0.31f, wall.y)), 1f);
            }
            var frontTile: f32;
            if (form >= 24f) {
                frontTile = layers + 1f;
            } else {
                frontTile = form - 8f;
            }
            if (form >= 41f) {
                frontTile = 11f;
            }
            if (form == 16f) {
                if (key > 0.357f) {
                    frontTile = select(35f, 33f, key > 0.627f);
                } else {
                    frontTile = 8f;
                }
            }
            if ((form == 16f || form == 32f || form == 33f) && abs(aisleNumber) > 0.4f) {
                frontTile = select(33f, 35f, frontPart > 0.344f);
            }
            if (form == 17f && frontPart > 0.841f) {
                frontTile = 27f;
            }
            if (form == 20f && frontPart > 0.738f) {
                frontTile = 45f;
            }
            if (form == 18f && frontage > 5.5f && abs(aisleNumber) > 0.5f) {
                frontTile = 11f;
            }
            var display = fittings(frontTile, frontUV);
            if (display.w < 0.85f && nearZ < journey && max(aa.x, aa.y) < 0.043f) {
                var slopeChoice: f32;
                if (frontPart > 0.56f) {
                    slopeChoice = -aisle;
                } else {
                    slopeChoice = aisle;
                }
                let slope2 = ray * vec2f(slopeChoice, 1f);
                var kind: f32;
                if (frontTile == 11f) {
                    kind = 3f;
                } else {
                    kind = form - 16f;
                }
                let silhouette = cabinetEnd(frontUV, slope2, journey - nearZ, kind, frontTile, max(aa.x, aa.y));
                display = mix(display, silhouette, vec4(silhouette.w * (1f - display.w)));
            }
            let cover = step(0f, frontUV.y) * step(frontUV.y, 1f) * step(nearZ, journey);
            var show = display.w * cover * select(1f, 0f, frontPart > 0.816f && form < 26f);
            if (realFront && form < 41f && form != 18f && form != 19f && form != 27f) {
                show = 0f;
            }
            if (realFront && form >= 41f && frontUV.y > 0.648f) {
                show = 0f;
            }
            if (realFront && form == 18f && fract(frontUV.x) < 0.49f && frontUV.y < 0.61f) {
                show = 0f;
            }
            if (entrance >= 0f && frontUV.y < 0.743f) {
                let lateral = abs((room.x + ray.x * toShelf + halfWidth - entrance) / pitch2.x);
                let margin = clamp(0.467f / pitch2.x, 0.465f, 0.745f);
                show *= smoothstep(margin - 0.019f - aaM, margin + 0.019f + aaM, lateral);
            }
            // Shelving near the entrance sees more of the window. It
            // also receives the same local lamp pools as the floor.
            let fromFront = 1f - smoothstep(0.1f, depth, journey);
            let wash = smoothstep(-0.452f, 0.132f, wall.y);
            let shelfLight = 0.793f + 0.247f * wash + 0.47f * glow + 0.311f * fromFront * flank;
            let ambient = (0.192f + 0.134f * key) * (0.733f + 0.385f * parts) * shelfLight;
            let shelf = (1f - ceiling) * (1f - floorHit);
            shelfReturn = mix(flank * shelf, 0.231f, show);
            if (scene.nightLevel > 0.002f && !backed && form != 25f) {
                // A diffuse pool from the ceiling grid spreads with the
                // drop. Locate the counter at its own depth, so the light
                // stays fixed on the stock as we pass. Keep the ceiling
                // and the emitting strips at their original radiance.
                let counter = vec2f((room.x + ray.x * toShelf) / pitch2.x, nearZ);
                let cell = counter / period + vec2f(0.371f * key, 0f);
                let local = (fract(cell) - vec2(0.5f)) * period;
                let r2 = mix(dot(sourceM, sourceM), dot(local, local), show);
                let drop = (0.478f - mix(wall.y, frontUV.y - 0.5f, show)) / pitch2.y;
                let width2 = 0.297f + 0.326f * drop * drop;
                let pool = width2 / (width2 + r2);
                shopFill += mix(1f - ceiling, 1f, show) * (0.617f + 0.781f * pool);
            }
            let floorM = vec2f(wall.x / pitch2.x, journey);
            let boards = (warmRoom && form != 30f) || form == 27f || form == 20f;
            var tiles = floorM / select(vec2f(0.553f), vec2f(0.178f, 1.448f), vec2(boards));
            if (boards) {
                tiles.y += floor(tiles.x) * 0.617f;
            }
            let joints = abs(fract(tiles + vec2(0.5f)) - vec2(0.5f));
            let seam2 = select(vec2f(0.0056f), vec2f(0.008f, 0.0017f), vec2(boards));
            let smoothness = clamp(fwidth(tiles) * 0.35f, vec2f(0.002f), vec2f(0.25f));
            let mortar = reveal(joints - seam2, smoothness);
            let pattern = roomKey(floor(tiles + vec2(0.5f)) + vec2(salt));
            let tileTone = select(0.937f, 0.871f, boards) + (pattern - 0.5f) * select(0.094f, 0.236f, boards);
            let tiling = mix(tileTone * (0.658f + 0.342f * mortar), 0.872f, smoothstep(0.021f, 0.122f,
                    max(aa.x, aa.y)));
            let counterShade = 0.454f + 0.546f * smoothstep(0.081f, 0.914f, abs(journey - nearZ));
            let wallContact = 0.367f + 0.633f * smoothstep(0.009f, 0.497f,
                min((halfWidth - abs(wall.x)) / pitch2.x, depth - journey));
            var floorTile: vec3f;
            if (boards) {
                floorTile = vec3f(0.091f, 0.06f, 0.039f);
            } else {
                floorTile = mix(vec3f(0.041f, 0.038f, 0.031f), vec3f(0.063f, 0.063f, 0.061f), vec3(key));
            }
            var floorLight = floorTile * (0.873f + 0.283f * glow) * wallContact * counterShade * tiling;
            let bounce = 0.951f / max(0.001f, abs(ray.y));
            let hit = floorM + vec2f(ray.x / pitch2.x, back) * bounce;
            let reflectM = abs(fract(hit / period + vec2f(0.371f * key, 0f)) - vec2(0.5f)) * period;
            let radial = max(vec2f(0f), reflectM - halfLight * 0.892f);
            let spec = 1f / (1f + dot(radial, radial) * 14f);
            let roomBounds = min(halfWidth / pitch2.x - abs(hit.x), depth - hit.y);
            floorLight += bulb * spec * smoothstep(-0.246f, 0.422f, roomBounds) * select(0.029f, 0.019f, boards);
            if (entrance >= 0f) {
                let matX = abs((wall.x + halfWidth - entrance) / pitch2.x);
                let matY = abs(journey - 0.893f);
                let runner = reveal(vec2f(0.624f - matX, 0.471f - matY), vec2(aaM));
                floorLight = mix(floorLight, vec3f(0.011f, 0.01f, 0.009f), vec3(runner));
            }
            roomLight = mix(roomLight, floorLight, vec3(floorHit));
            var fitted = mix(roomLight, rear.xyz * ambient, vec3(shelf));
            let plinth = 0.539f + 0.461f * smoothstep(0.017f, 0.194f, frontUV.y);
            fitted = mix(fitted, display.xyz * (0.304f + 0.133f * key) * plinth, vec3(show));
            if (form >= 26f) {
                fitted *= mix(vec3f(0.91f, 0.931f, 1.064f), vec3f(1.131f, 0.966f, 0.862f), vec3(key));
            }
            if ((form == 16f || form == 21f || form == 24f) && tenant < 0.386f) {
                let roll = band(point.y - (0.761f + 0.463f * tenant), aa.y);
                let rib = 0.975f + 0.025f * sin(pane.y * 222f);
                fitted = mix(fitted, palette * (0.028f + key * 0.063f) * rib, vec3(roll * 0.836f));
            }
            if (form == 24f) {
                fitted *= 0.584f + 0.217f * key;
            }
            if (form == 25f) {
                let frosted = 0.93f + 0.07f * sin(pane.x * 125f) * (1f - smoothstep(0.003f, 0.031f, aa.x));
                fitted = mix(fitted, vec3f(0.079f, 0.104f, 0.107f), vec3(0.41f)) * frosted;
            }
            // Fresnel handles the falloff at grazing angles. Do not
            // suppress the return wall a second time on the way out.
            roomLight = fitted;
        } else {
            if (house || apartment) {
                let treatment = fract(panel + 0.392f * row + 0.148f * key);
                let draw = fract(tenant + 0.327f * row);
                let fine = 1f - smoothstep(0.004f, 0.019f, aa.x);
                if (treatment < 0.419f) {
                    let edge2 = blind.y + halfPane.y * (2.216f * draw - 1.115f);
                    coverM = band(edge2, aa.y);
                    let hem = 1f - smoothstep(0.002f, 0.006f + aa.y, abs(edge2 - 0.004f));
                    pleatM = 0.81f - 0.31f * hem;
                    if (treatment < 0.186f) {
                        let line = sin(edge2 * 371f);
                        let slat = 1f - smoothstep(0.001f, 0.01f, aa.y);
                        pleatM = 0.69f - 0.29f * hem + slat * (0.127f * line - 0.046f * line * line);
                        coverM *= 0.713f + 0.265f * row;
                    }
                } else {
                    let gap2 = clamp((draw - 0.186f) * 1.392f, 0f, 0.948f);
                    let offset2 = (treatment - 0.711f) * 1.908f * min(gap2, 1f - gap2);
                    let arc = blind.y * 0.005f + 0.008f * blind.y * blind.y;
                    let seam3 = abs(blind.x - halfPane.x * offset2 + arc);
                    let fold = seam3 * (163f + 93f * row) - blind.y * 0.487f;
                    // Match the broader folds visible in recessed house
                    // windows even when fine pleats no longer resolve.
                    let frequency = select(1.722f * fold, 0.261f * fold + 4.16f * panel, house);
                    let wave = sin(frequency);
                    pleatM = 0.716f + fine * (0.121f * sin(fold) + 0.054f * wave);
                    if (house) {
                        let coarse = 1f - smoothstep(0.011f, 0.031f, aa.x);
                        pleatM += (0.158f * coarse - 0.054f * fine) * wave;
                    } else {
                        let scale = aa.x / pitch2.x;
                        let gathers = 1f - smoothstep(0.047f, 0.142f, scale);
                        let pleats = 1f - smoothstep(0.012f, 0.046f, scale);
                        let distanceM = (seam3 - halfPane.x * gap2) / pitch2.x;
                        let waveM = sin(distanceM * (11.9f + 4.17f * panel) - blind.y * 0.824f + 3.22f * row);
                        let foldM = sin(44.61f * distanceM + 1.62f * waveM);
                        pleatM = 0.713f + 0.204f * gathers * waveM + 0.198f * pleats * foldM;
                    }
                    coverM = band(seam3 - halfPane.x * gap2, aa.x);
                }
                let shade = 0.748f + 0.252f * smoothstep(-0.021f, 0.087f, halfPane.y - blind.y);
                let fabric = mix(vec3f(0.056f, 0.052f, 0.046f), vec3f(0.199f, 0.201f, 0.186f),
                    vec3(0.334f * row + 0.666f * panel));
                var spill = shade;
                if (house) {
                    let rim = halfPane - abs(blind);
                    let invTint = 1f / max(0.022f, diffuseColor.y);
                    let fill = smoothstep(0.033f, 0.376f, reflectedLight.indirectDiffuse.y * invTint);
                    let beam = smoothstep(0.022f, 0.793f, reflectedLight.directDiffuse.y * invTint);
                    let revealLight = 0.62f + 0.38f * smoothstep(-0.012f, 0.091f, min(rim.x, rim.y));
                    roomLight *= 0.916f + 0.282f * fill + 0.71f * beam;
                    spill *= revealLight * (0.694f + 0.338f * fill + 0.658f * beam);
                }
                shutter = fabric * (pleatM * spill);
            } else if (!hall) {
                let roll2 = mix(0.31f * panel + 0.54f * tenant, 0.1f + 0.86f * row, 0.46f) * smoothstep(0.29f,
                    0.619f, tenant);
                let cloth = band(blind.y - (0.468f - roll2 * 0.84f), aa.y);
                let stripe = 0.89f + 0.11f * sin(blind.y * 405f) * (1f - smoothstep(0.001f, 0.014f, aa.y));
                coverM = cloth * select(0.863f, 0.747f, curtain);
                shutter = palette * (0.028f + 0.068f * row) * stripe;
            }
        }
        if (furnished) {
            // Reuse the direct and indirect irradiance already measured
            // at the opening, including eaves, trees and neighbours.
            let invTint = 1f / max(0.022f, diffuseColor.y);
            let fill = smoothstep(0.031f, 0.367f, reflectedLight.indirectDiffuse.y * invTint);
            let beam = smoothstep(0.018f, 0.893f, reflectedLight.directDiffuse.y * invTint);
            let pix = max(footprint.x, footprint.y);
            let depthM = vec3f(halfWidth / pitch2.x, 0.956f / pitch2.y, depth);
            let anchor = (room + vec2f(0f, 0.478f)) / pitch2;

            // A single ceiling rose replaces the office grid in a flat.
            // The lit pool and silhouette refer to the same light.
            if (apartment) {
                let emitter = vec2f((tenant - 0.5f) * 1.19f, depth * (0.412f + 0.211f * row));
                let radius = distance(vec2f(wall.x / pitch2.x, journey), emitter);
                let circle = 1f - smoothstep(0.119f - pix, 0.119f + pix, radius);
                lamp = circle * min(1f, 0.031f / max(0.0001f, pix * pix));
                if (ceiling > 0.5f) {
                    let pool = 1f / (1f + radius * radius);
                    roomLight = palette * (0.027f + 0.014f * pool + 0.086f * lamp);
                    nightFinish = vec3(0.712f + 0.881f * pool);
                }
            }

            let detail = 1f - smoothstep(0.081f, 0.177f, pix);
            if (hall) {
                // Light spill into a deep, open room. Leave the glazing
                // reflection intact and omit small-office fixtures.
                lamp = 0f;
                roomLight = vec3f(0.024f, 0.022f, 0.019f) *
                    (0.22f + 0.54f * fill + 0.36f * beam) *
                    (0.97f - 0.45f * floorHit - 0.32f * ceiling);
                nightFinish = vec3f(0.357f, 0.313f, 0.254f);
            } else if (detail > 0f && coverM < 0.998f) {
                let vertical = ceiling + floorHit < 0.5f;
                let plan = fract(tenant + row * 0.667f + bay.y * 0.379f + key * 0.412f);
                let surfaces = roomSurfaces(anchor, travel, depthM, journey, vertical, apartment, classroom, plan, pix);
                let weight = vec3(surfaces.w * detail);
                let indirect = vec3f(0.002f) + surfaces.xyz * select(0.146f, 0.106f, apartment);
                roomLight = mix(roomLight, indirect, weight);
                let fabricLight = min(vec3f(1.618f), vec3(0.213f) + surfaces.xyz * 2.238f);
                nightFinish = mix(nightFinish, fabricLight, weight);
            }
            roomLight *= 0.712f + 0.427f * fill + 0.373f * beam;

            // Offset the blind and inner seal from the outside glass.
            // At an angle we see the painted return, not the next room.
            let frameM = (halfPane - abs(axis + ray * 0.077f)) / pitch2;
            let clearance = min(frameM.x, frameM.y);
            let edge = min(0.131f, 0.58f * pix);
            lining = smoothstep(0.008f - edge, 0.016f + edge, clearance);
            let shade = smoothstep(0.008f, 0.326f, clearance);
            var incident = 0f;
            if (beam > 0f) {
                let sun = vec2f(dot(Uworld, scene.sunVector), scene.sunVector.y);
                let source = sun * (0.129f / max(0.04f, dot(Nworld, scene.sunVector)));
                let gap = halfPane - abs(blind + source * pitch2);
                incident = beam * reveal(gap, aa);
            }
            shutter *= (0.397f + 0.367f * fill + 0.586f * incident) * (0.516f + 0.484f * shade);
            roomLight = mix(roomLight, shutter, vec3(coverM));
            roomLight = mix(vec3(0.017f + 0.026f * fill), roomLight, vec3(lining));
        } else if (!retail) {
            roomLight = mix(roomLight, shutter, vec3(coverM));
        }
        // A dielectric returns the specular fraction once. Sum the
        // transmitted interior and the small diffuse veil with that
        // reflection, retaining opaque and translucent privacy finishes.
        let scatter = select(0.34f, 0.119f, house);
        var paneColour = outgoingLight * scatter + mirror + roomLight * (1f - angle);
        if (plate) {
            let haze = select(0.047f, 0.214f, form == 25f);
            // External daylight enters and leaves through the filter.
            // Keep grazing reflections, spectrum and the direct glint.
            let through = select(1f, 0.206f, solarGlass);
            paneColour = mirror + (roomLight + outgoingLight * haze) * (1f - layer) * through;
        }
        if (backed) {
            paneColour = roomLight * 1.174f;
        }
        if (curtain) {
            paneColour += fragmentIn.vColor.xyz * vec3f(0.064f, 0.089f, 0.124f);
        }
        paneColour *= 0.55f + 0.45f * occlusion;
        if (deck) {
            paneColour = roomLight * 0.82f + vec3f(0.007f, 0.009f, 0.01f) + mirror * 0.027f;
        }
        if (scene.nightLevel > 0.002f) {
            let source = tenancy(min(form, 31f), salt - floor(salt / 59f) * 59f, pane, max(aa.x, aa.y));
            var direct = ceiling * lamp * select(4.34f, 1.719f, retail);
            var reflectance = vec3f(0.651f, 0.641f, 0.628f) * (0.482f + 0.321f * tenant + 0.184f * row);
            reflectance *= 1f - 0.793f * floorHit;
            reflectance *= 0.73f + 0.27f * smoothstep(0.02f, 0.265f, halfWidth - abs(wall.x));
            if (retail) {
                reflectance = vec3f(0.0063f) + min(vec3f(1.389f),
                    roomLight * mix(2.629f, 2.123f, (1f - ceiling) * (1f - floorHit)));
                // The daylight gain near the window does not apply to
                // lamps facing away from the side racks. Limit only
                // reflected stock light, keeping direct emitters intact.
                let flux = source * scene.sceneGrade * reflectance;
                let peak = max(flux.x, max(flux.y, flux.z));
                reflectance *= shopFill / (1f + shelfReturn * (0.241f + 1.253f * peak));
            } else {
                if (house || apartment) {
                    reflectance = mix(reflectance, vec3(0.477f * pleatM), vec3(coverM));
                    direct *= 0.847f - 0.691f * coverM;
                } else {
                    let shade2 = smoothstep(0.353f, 0.864f, tenant) * smoothstep(-0.09f, 0.476f, blind.y);
                    reflectance = mix(reflectance, vec3f(0.594f), vec3(shade2));
                    direct *= 1f - 0.907f * shade2;
                }
            }
            let roomFinish = mix(nightFinish, vec3f(1f), vec3(coverM));
            reflectance *= roomFinish;
            let cover2 = select(1f - 0.683f * angle, (1f - 0.743f * layer) * lining, plate && !backed);
            // Electric room light passes through the glass only once.
            paneColour += source * (reflectance + vec3(select(0.292f, 0.017f, retail) * ceiling) + vec3(direct))
                * cover2 * (0.516f + 0.484f * occlusion) * select(1f, 0.454f, solarGlass);
        }
        if (curtain) {
            outgoingLight += mirror * 0.239f * (1f - jamb);
        }
        outgoingLight = mix(outgoingLight, paneColour, vec3(glaze));
        if (backed) {
            glaze = 0f;
        }
    }
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, glaze);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    // The colour of a shop pane includes the illuminated room beyond.
    // Treating that radiance as wall albedo would apply the lamps under
    // the awning again. Tag only the glass; the frames still catch light.
    if (retail && form != 25f && glaze > 0.42f) {
        fragmentColor.w = 0.625f;
    }
    return fragmentColor;
}
`

export const towerPaint=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
${paintFinish}
    let specularStrength = 1f;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    var accent = 0f;
    let power = smoothstep(0.312f, 0.951f, scene.fixtureNight);
    if (power > 0f) {
        let beam2 = fixtureLight(fragmentIn.fixturePoint, fragmentIn.fixtureAxis, diffuseColor.xyz);
        accent = power * max(max(beam2.x, beam2.y), beam2.z);
        outgoingLight += beam2 * power / max(scene.fixtureGrade, vec3f(0.009f));
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (accent > 0.013f) {
        fragmentColor.w = 0.625f;
    }
${Shading.lightCurvature}
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const towerPlaster=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColourRock}
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    var accent = 0f;
    let power = smoothstep(0.312f, 0.951f, scene.fixtureNight);
    if (power > 0f) {
        let beam2 = fixtureLight(fragmentIn.fixturePoint, fragmentIn.fixtureAxis, diffuseColor.xyz);
        accent = power * max(max(beam2.x, beam2.y), beam2.z);
        outgoingLight += beam2 * power / max(scene.fixtureGrade, vec3f(0.009f));
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (accent > 0.013f) {
        fragmentColor.w = 0.625f;
    }
${Shading.lightCurvature}
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const towerMetal=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
${Shading.surfaceColourGlass}
${Shading.surfaceProperties}
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.physicalSky}
${Shading.localIrradianceRoad}
${Shading.distanceFade}
    let totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    let totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    var outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
    var accent = 0f;
    let power = smoothstep(0.312f, 0.951f, scene.fixtureNight);
    if (power > 0f) {
        let beam2 = fixtureLight(fragmentIn.fixturePoint, fragmentIn.fixtureAxis, diffuseColor.xyz);
        accent = power * max(max(beam2.x, beam2.y), beam2.z);
        outgoingLight += beam2 * power / max(scene.fixtureGrade, vec3f(0.009f));
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (accent > 0.013f) {
        fragmentColor.w = 0.625f;
    }
${Shading.lightCurvature}
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const towerPodGlass=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
${Shading.surfaceColourGlass}
${Shading.surfaceProperties}
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.physicalSky}
${Shading.localIrradianceRoad}
${Shading.distanceFade}
    let totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    let totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    var outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, 1f);
    diffuseColor.w = opacityResult;
    var accent = 0f;
    let power = smoothstep(0.312f, 0.951f, scene.fixtureNight);
    if (power > 0f) {
        let beam2 = fixtureLight(fragmentIn.fixturePoint);
        accent = power * max(max(beam2.x, beam2.y), beam2.z);
        outgoingLight += beam2 * power / max(scene.fixtureGrade, vec3f(0.009f));
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (accent > 0.013f) {
        fragmentColor.w = 0.625f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`
