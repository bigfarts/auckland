import * as Shading from './shading.wgsl.js'
import {firedCourse,paintFinish,paintReflection,timberReflection,paintAxis} from './street-functions.wgsl.js'

export const paint=`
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
${paintReflection}
${Shading.localIrradiance}
${Shading.distanceFade}
    let outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * (1f - coating)
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
${Shading.lightCurvature}
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const detail=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColour}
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

// Coordinates run around the barrel in bays and upwards in metres.
// Average away the horizontal wave before its frequency can alias.
// Retain the unresolved range as a rougher specular lobe.
export const zincWave=`
fn zincWave(cycles: f32, footprint: f32) -> vec3f {
    let phase = cycles * 6.28318531f;
    let width = 3.14159265f * max(0.0001f, footprint);
    let keep = (1f - smoothstep(0.29f, 0.68f, footprint)) * sin(width) / width;
    // Nominal 76.2 mm pitch and 12.4 mm total depth.
    return vec3f(0.51124f * sin(phase) * keep, cos(phase) * keep, 1f - keep);
}
`

const zincFinish=`
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let uv = fragmentIn.profileUV;
    let course = uv.y / 0.9144f;
    let slit = fwidth(uv);
    let profile = zincWave(course * 12f, slit.y / 0.0762f);
    let axis = scene.viewMatrix[1].xyz;
    let nonPerturbedNormal = normalize(fragmentIn.vNormal);
    let tangent = axis - nonPerturbedNormal * dot(nonPerturbedNormal, axis);
    var normal = normalize(nonPerturbedNormal + tangent * profile.x);
    let lap = abs(fract(course + 0.5f) - 0.5f) * 0.9144f;
    let rim = 1f - smoothstep(0.002f, 0.007f + slit.y * 0.55f, lap);
    let edge = min(1f, 0.007f / max(0.00001f, slit.y)) * rim;
    let plate = hash12(vec2f(floor(uv.x * 0.5f), floor(course)));
    let cloud = grain(uv * vec2f(2.72f, 1.128f));
    let drip = grain(uv * vec2f(27.5f, 0.48f)) - 0.5f;
    let run = drip * (1f - smoothstep(0.012f, 0.057f, slit.x));
    let residue = (1f - smoothstep(0.28f, 1.47f, uv.y + 0.33f * run)) * (0.7f + 0.55f * cloud);
    let scale = 0.93f + 0.065f * plate + 0.075f * cloud + 0.087f * run
        + 0.047f * profile.y - 0.25f * edge;
    let tint = vec3f(scale) * (vec3f(1f) - vec3f(0.164f, 0.18f, 0.191f) * residue);
    let diffuseColor = vec4f(scene.diffuse * fragmentIn.vColor.xyz * tint, scene.opacity);
    let roughnessFactor = scene.roughness + 0.097f * (cloud - 0.5f)
        + 0.113f * profile.z + 0.061f * residue - 0.061f * run;
    let metalnessFactor = scene.metalness * (1f - 0.39f * residue);
`

const metalSurface=finish=>`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
${finish}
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
${Shading.lightCurvature}
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const metal=metalSurface(Shading.surfaceColourGlass)
export const binSheet=metalSurface(zincFinish)

export const iron=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColour}
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
${Shading.lightCurvature}
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const stripe=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let p = fragmentIn.site.xz;
    let coverageWidth = fwidth(p);
    let limit = 1f - smoothstep(0.004f, 0.025f, max(coverageWidth.x, coverageWidth.y));
    let m = grain(p * 27f) + 0.6f * grain(p * 83f);
    let chip = textureSample(gritMap, gritSampler, p * 0.498f).y;
    let abrasion = grain(p * 64f) + 0.244f * grain(p * 189f);
    let weather = grain(p * 1.33f) + 0.28f * grain(p * 14.3f);
    let wear = 1f - smoothstep(0.19f, 0.41f, abrasion);
    let scuff = (0.13f + 0.33f * limit) * smoothstep(0.27f, 1.05f, weather);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - wear * scuff), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (0.6f + 0.41f * smoothstep(0.36f, 1.17f, m)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f + (0.48f - smoothstep(0.019f, 0.097f, chip)) * 0.144f * limit),
        diffuseColor.w);
    if (m < 0.21f) {
        discard;
    }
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
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.3125f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const plasterRelief=`
// Estimated relief of the painted aggregate. Recover the surface
// gradient in metres from the filtered colour and screen derivatives.
// Limit isolated marks and never infer a steep ridge from a dark stain.
fn plasterRelief(n: vec3f, dx: vec3f, dy: vec3f, ramp: vec2f, amount: f32) -> vec3f {
    let a = cross(dy, n);
    let b = cross(n, dx);
    let det = dot(dx, a);
    let gradient = (ramp.x * a + ramp.y * b) * (0.0065f * sign(det) / max(abs(det), 1e-10f));
    let weight = amount * inverseSqrt(1f + 6.25f * dot(gradient, gradient));
    return normalize(n - weight * gradient);
}
`

export const plaster=`
${plasterRelief}
@fragment
fn main(incoming: FragmentInput) -> @location(0) vec4f {
    var stageData = incoming;
    let wall = 1f - smoothstep(0.15f, 0.65f, abs(dot(normalize(incoming.vNormal), scene.viewMatrix[1].xyz)));
    // Avoid repeating identical patches of float marks every two metres.
    // Two orthogonal waves keep local grain scale within ten percent.
    let q = incoming.vMapUv;
    let bend = vec2f(dot(q, vec2f(0.87f, -1.38f)), dot(q, vec2f(1.38f, 0.87f)));
    stageData.vMapUv += 0.061f * wall * sin(bend);
${Shading.surfaceColourRock}
    let scan = dot(sampledDiffuseColor.xyz, vec3f(0.2126f, 0.7152f, 0.0722f));
    normal = plasterRelief(normal, dpdx(-fragmentIn.vViewPosition), dpdy(-fragmentIn.vViewPosition),
        vec2f(dpdx(scan), dpdy(scan)), wall);
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    normal = nonPerturbedNormal;
${Shading.lightCurvature}
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const plane=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= textureSampleBias(mapMap, mapSampler, fragmentIn.vMapUv, -1.157f);
    diffuseColor *= fragmentIn.vColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    let lightEdge = smoothstep(0.103f, 0.41f, diffuseColor.y);
    outgoingLight += diffuseColor.xyz * (0.092f + 0.151f * lightEdge);
    let lower = 1f - smoothstep(26f, 45f, length(fragmentIn.vViewPosition));
    outgoingLight *= vec3f(1.668f, 1.145f, 0.297f) * mix(vec3f(1f), vec3f(1.27f, 1.243f, 1.364f), vec3(lower));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const boardHorizon=`
// A bevel-back board leans out into the light. At height t the next
// board projects t * lip over it, one remaining fraction of a course up.
// Integrate both cosine-weighted sky and sun visibility across the pixel.
fn boardHorizon(t: f32, span: f32, sine: f32, sunY: f32, facing: f32) -> vec2f {
    let cosine = sqrt(1f - sine * sine);
    let width = max(0.002f, span);
    let ends = vec2f(t) + vec2f(-0.5f, 0.5f) * width;
    let phase = fract(ends);
    let cycle = floor(ends);
    // Integral of the Lambert response up to the exposed bottom edge.
    let along = phase - cosine * cosine;
    let h = sine * cosine;
    let extent = cycle * (sine - cosine) + sqrt(along * along + h * h);
    let sky = 0.5f * (1f - (extent.y - extent.x) / width);
    // Height at which a ray first strikes the lower edge above.
    let lit = 1f - clamp(sine * sunY / max(0.0001f, facing), 0f, 1f);
    let area = cycle * lit + min(phase, vec2f(lit));
    return clamp(vec2f(sky, (area.y - area.x) / width), vec2f(0f), vec2f(1f));
}
`

export const siding=`
${boardHorizon}
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let raw = 21f * fragmentIn.vMapUv.x;
    let sampleWidth = 21f * fwidth(fragmentIn.vMapUv.x);
    let reduced = fragmentIn.vMapUv.x < -32f;
    // Reduced walls already model the joint. Sample the same clear
    // interval between scanned grooves as the individual timber faces.
    let shift = select(0f, (0.199f - 0.279f * fract(raw)) / 21f, reduced);
    let offset = vec2f(shift, 0f);
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv + offset);
    diffuseColor *= sampledDiffuseColor;
    diffuseColor *= fragmentIn.vColor;
${paintAxis}
    // The second scan axis follows the timber, independent of the wetting direction.
    let timber = vec2f(2.4f * fragmentIn.vMapUv.y, fragmentIn.site.y);
    let footprint = fwidth(surface);
    let fine = 1f - smoothstep(0.0026f, 0.012f, footprint.y);
    let narrow = 1f - smoothstep(0.012f, 0.059f, footprint.x);
    let stain = grain(surface * vec2f(0.745f, 0.61f));
    let wash = grain(surface * vec2f(11.4f, 0.729f)) - 0.5f;
    let brush = grain(timber * vec2f(1.37f, 21.3f) + vec2f(0f, 0.627f * stain)) - 0.5f;
    let bristle = (grain(timber * vec2f(4.46f, 112.7f) + vec2f(0f, 1.058f * brush)) - 0.5f) * fine;
    let fall = max(0f, wash + stain - 0.56f) * narrow;
    let marks = (0.106f * brush + 0.092f * bristle) * (1f - smoothstep(0.015f, 0.061f, footprint.y));
    let chalk = (stain - 0.5f) * 0.135f - 0.153f * fall;
    let coating = vec3f(1.008f + marks) + vec3f(0.844f, 1.017f, 1.176f) * chalk;
    diffuseColor = vec4f(diffuseColor.xyz * coating, diffuseColor.w);
    let roughnessFactor = scene.roughness + 0.16f * chalk + 0.039f * bristle;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    var tbn = getTangentFrame(-fragmentIn.vViewPosition, normal, fragmentIn.vNormalMapUv);
    tbn[0] *= faceDirection;
    tbn[1] *= faceDirection;
    let nonPerturbedNormal = normal;
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv + offset).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale + vec2f(bristle * 0.098f, 0f), mapN.z);
    normal = normalize(tbn * mapN);
    let course = 21f * (128f + fragmentIn.vMapUv.x);
    let vertical = scene.viewMatrix[1].xyz;
    let rise = dot(nonPerturbedNormal, vertical);
    let pitch = footprint.y / max(0.00001f, sampleWidth);
    let bevel = reduced && fragmentIn.vMapUv.x <= -65f;
    let paint = clamp(dot(diffuseColor.xyz, vec3f(0.2126f, 0.7152f, 0.0722f)), 0f, 0.9f);
    if (reduced) {
        let cove = fragmentIn.vMapUv.x > -65f;
        let aa = clamp(0.54f * sampleWidth, 0.002f, 0.489f);
        let detail = 1f - smoothstep(0.243f, 0.762f, sampleWidth);
        let lip = select(0.043f, 0.059f, cove);
        let joint = abs(fract(course + lip + 0.478f) - 0.5f);
        let recess = smoothstep(-aa, aa, lip - joint) - smoothstep(-aa, aa, -lip - joint);
        let lift = fract(course);
        let board = fract(floor(course) * 0.381966f);
        let roll = 0.968f + 0.065f * board;
        let slope = select(0.169f, 0.035f, cove);
        // The actual sky term now supplies most of the shading below
        // a bevel. Keep a narrow contact mark and the deeper cove.
        let pigment = roll * (1f - slope * lift) * (1f - recess * select(0.24f, 0.681f, cove));
        diffuseColor = vec4f(diffuseColor.xyz * mix(select(0.867f, 0.904f, cove), pigment, detail),
            diffuseColor.w);
        var normalChoice: f32;
        if (cove) {
            normalChoice = 0.326f * recess;
        } else {
            normalChoice = 0.098f - 0.321f * recess;
        }
        normal = normalize(normal + vertical * detail * normalChoice);
    }
${Shading.surfaceProperties}
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    // The street mesh uses 18–19 mm steps. Only recognise the slope
    // when the tangent scale and encoded clear face agree with that lip.
    let actual = 0.721f * pitch * rise * inverseSqrt(max(0.25f, 1f - rise * rise));
    let board = !reduced && actual > 0.014f && actual < 0.023f && rise < 0.30f;
    var exposed = 1f;
    var sun = 1f;
    var fill = 0f;
    if (board || bevel) {
        let span = select(sampleWidth / 0.721f, sampleWidth, bevel);
        let detail = 1f - smoothstep(0.11f, 0.48f, span);
        let t = select(clamp((fract(raw) - 0.199f) / 0.721f, 0f, 1f), fract(raw), bevel);
        let sine = select(rise, 0.0185f * inverseSqrt(max(0.0064f, pitch * pitch + 0.00034225f)), bevel);
        let sunY = dot(directLight.direction, vertical);
        let incident = dot(nonPerturbedNormal, directLight.direction);
        let facing = select(incident, incident * sqrt(1f - sine * sine) + sine * sunY, bevel);
        let visibility = boardHorizon(t, span, sine, sunY, facing);
        sun = mix(1f, visibility.y, detail);
        // The underside sees roughly half wall and half surroundings.
        // It returns diffuse light into the hidden part of the sky.
        // Sunlight reaching the underside via the wall bounces twice.
        fill = 0.5f * (1f - visibility.x) * paint * detail;
        // Replace the linear course gradient baked into the vertex
        // colours on the sky term. Preserve eave and skirt attenuation.
        let baked = 1f - select(0.194f, 0.169f, bevel) * t;
        exposed = mix(1f, visibility.x / baked, detail);
    }
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.physicalSky}
${Shading.localIrradianceRoad}
    reflectedLight.directDiffuse *= sun + (1f - sun) * fill * paint;
    reflectedLight.directSpecular *= sun;
    reflectedLight.indirectDiffuse *= exposed + fill;
    reflectedLight.indirectSpecular *= exposed;
${Shading.distanceFade}
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const roof=`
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
    let streak = grain(fragmentIn.vMapUv * vec2f(22f, 0.5f)) + 0.41f * grain(fragmentIn.vMapUv * vec2f(186f, 3f));
    diffuseColor = vec4f(diffuseColor.xyz * (0.875f + 0.16f * streak), diffuseColor.w);
    diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.23f, 0.122f, 0.043f),
            vec3(0.18f * smoothstep(1.02f, 1.35f, streak))), diffuseColor.w);
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    var tbn = getTangentFrame(-fragmentIn.vViewPosition, normal, fragmentIn.vNormalMapUv);
    tbn[0] *= faceDirection;
    tbn[1] *= faceDirection;
    let nonPerturbedNormal = normal;
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale, mapN.z);
    normal = normalize(tbn * mapN);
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
    fragmentColor.w = 0.4375f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const aggregate=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    diffuseColor *= fragmentIn.vColor;
    let p = fragmentIn.site.xz;
    let grainResult = grain(p * 0.57f);
    let d = grainResult + 0.42f * grain(p * 1.38f) + 0.14f * grain(p * 5.2f);
    let broken = p * 0.46f + vec2(0.026f);
    let crack = textureSample(fracturesMap, fracturesSampler, broken).y;
    let lichen = textureSample(mossMap, mossSampler, p * 0.38f).xyz;
    let stain = smoothstep(0.924f, 1.24f, d) * smoothstep(0.073f, 0.22f, lichen.y);
    diffuseColor = vec4f(diffuseColor.xyz * (0.778f + d * 0.211f), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (0.72f + 0.28f * smoothstep(0.04f, 0.087f, crack)), diffuseColor.w);
    diffuseColor = vec4f(mix(diffuseColor.xyz, lichen * vec3f(1f, 0.78f, 1.06f), vec3(0.63f * stain)),
        diffuseColor.w);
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
${Shading.lightCurvature}
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const earth=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    diffuseColor *= fragmentIn.vColor;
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
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const lawn=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    diffuseColor *= fragmentIn.vColor;
    let p = fragmentIn.site.xz;
    let grainResult = grain(p * 0.57f);
    let d = grainResult + 0.42f * grain(p * 1.38f) + 0.14f * grain(p * 5.2f);
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.94f, 0.78f, 0.71f), vec3f(1.2f, 1.18f, 1.1f),
            vec3(smoothstep(0.28f, 1.34f, d))), diffuseColor.w);
    let grainResult3 = grain(p * 0.93f);
    let thatch = grainResult3 + 0.46f * grain(p * 3.13f) + 0.19f * grain(p * 18.7f);
    let dry = smoothstep(0.944f, 1.33f, thatch);
    let height = grain(vec2f(p.x * 0.29f, p.y * 0.77f)) + 0.22f * grain(p * 5.27f);
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.675f, 0.742f, 0.923f), vec3f(1.14f, 1.14f, 1f),
            vec3(height)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), vec3f(1.26f, 0.896f, 0.789f), vec3(dry)),
        diffuseColor.w);
    let speck = grain(p * 41.17f) + 0.177f * grain(p * 109f);
    diffuseColor = vec4f(diffuseColor.xyz * (1f + 0.221f * (speck - 0.55f)), diffuseColor.w);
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
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const outcrop=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var clearcoatSpecularDirect: vec3f;
    var clearcoatSpecularIndirect: vec3f;
    var sheenSpecularDirect: vec3f;
    var sheenSpecularIndirect: vec3f;
    fragmentIn = stageData;
    landSlope = vec2f(0f);
    landRoughness = 0.89f;
    shoreWeight = 0f;
    shoreAlbedo = vec3f(0f);
    rockSlope = vec3f(0f);
    clearcoatSpecularDirect = vec3f(0f);
    clearcoatSpecularIndirect = vec3f(0f);
    sheenSpecularDirect = vec3f(0f);
    sheenSpecularIndirect = vec3f(0f);
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let groundTextureResult = groundTexture(fragmentIn.cellPosition);
    diffuseColor = vec4f(diffuseColor.xyz * groundTextureResult, diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let roughnessFactor = landRoughness;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
    var reliefAxis = vec3f(landSlope.x * 0.9240774f - landSlope.y * 0.38220546f, 0f, landSlope.y * 0.9240774f
        + landSlope.x * 0.38220546f);
    reliefAxis += vec3f(rockSlope.x * 0.9240774f - rockSlope.z * 0.38220546f, rockSlope.y,
        rockSlope.z * 0.9240774f + rockSlope.x * 0.38220546f);
    normal = normalize(normal + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz, scene.viewMatrix[2].xyz)
        * reliefAxis);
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

export const lookoutDeck=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let board = fragmentIn.planks.x / 0.142f;
    let cut = dockHash(vec2f(floor(board), 0.9f));
    let scarf = (fragmentIn.planks.y + cut * 4f) / 3.971f;
    let jointResult = joint(board, 0.026f);
    let gap = max(jointResult, joint(scarf, 0.00091f));
    let grain = dockNoise(fragmentIn.planks * vec2f(87f, 1.614f)) + 0.53f * dockNoise(fragmentIn.planks
        * vec2f(212f, 6.15f));
    let end = smoothstep(0.327f, 0.5f, abs(fract(scarf) - 0.5f));
    let sunBleach = dockNoise(fragmentIn.planks * 0.871f);
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.888f, 0.916f, 0.937f), vec3f(1.13f, 1.17f, 1.22f),
            vec3(sunBleach)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (0.621f + 0.201f * grain + 0.418f * cut - 0.132f * end),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.854f * gap), diffuseColor.w);
    let row = abs(fract(fragmentIn.planks.y / 0.697f + 0.5f) - 0.5f);
    let screw = vec2f(abs(fract(board) - 0.5f) - 0.313f, row * 4.908f);
    let f = 1f - smoothstep(0.012f, 0.031f + length(fwidth(screw)) * 0.45f, length(screw));
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.447f * f * (1f - smoothstep(0.02f, 0.161f, fwidth(board)))),
        diffuseColor.w);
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
    fragmentColor.w = 0.375f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const tihiDeck=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let plank = fragmentIn.planks.x / 0.1417f;
    let slab = floor(plank);
    let halfBoard = fract(plank) - 0.5f;
    let grain = dockHash(vec2f(slab, 3.285f));
    let fibre = dockNoise(fragmentIn.planks * vec2f(117f, 3.07f)) + 0.45f * dockNoise(fragmentIn.planks
        * vec2f(229f, 7.26f));
    let weatherPatch = dockNoise(fragmentIn.planks * vec2f(2.1f, 0.8f));
    let seam = joint(plank, 0.031f);
    let groove = joint(halfBoard * 10f, 0.071f);
    let saw = joint((fragmentIn.planks.y + floor(grain * 3f) * 0.712f) / 4.272f, 0.0016f);
    let pin = abs(fract(fragmentIn.planks.y / 0.713f + 0.5f) - 0.5f);
    let radius = length(vec2f(abs(halfBoard) - 0.267f, pin * 5.029f));
    let screw = 1f - smoothstep(0.026f, 0.034f + 0.491f * fwidth(radius), radius);
    let contrast = 1f - smoothstep(0.049f, 0.176f, fwidth(plank));
    let washed = smoothstep(0.052f, 0.931f, weatherPatch * 0.571f + 0.536f * grain);
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.927f, 0.842f, 0.773f), vec3f(1.11f, 1.146f, 1.18f),
            vec3(washed)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (0.64f + 0.261f * fibre + 0.344f * grain), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.804f * max(seam, saw)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - contrast * (0.461f * groove + 0.363f * screw)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.101f, 0.114f, 0.122f) * screw * contrast * smoothstep(0.003f,
            0.013f, radius), diffuseColor.w);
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
    fragmentColor.w = 0.375f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const tihiMesh=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let diamond = fragmentIn.planks / vec2f(0.028f, 0.058f);
    let axes = vec2f(diamond.x + diamond.y, diamond.x - diamond.y);
    let width = max(fwidth(axes), vec2f(0.00001f));
    let footprint = max(width.x, width.y);
    let foldedChoice = abs(fract(axes + vec2(0.5f)) - vec2(0.5f));
    let folded = min(foldedChoice.x, foldedChoice.y);
    let edge = 1f - smoothstep(0.109f, 0.146f + 0.34f * footprint, folded);
    let detail = 1f - smoothstep(0.241f, 0.889f, footprint);
    let facing = smoothstep(0.046f, 0.193f, foldedChoice.x) * (1f - smoothstep(0.117f, 0.172f, foldedChoice.y));
    let fine = dockNoise(fragmentIn.planks * 41.4f);
    let scale = dockNoise(fragmentIn.planks * 3.73f) * 0.74f + fine * 0.26f;
    let mill = dockNoise(fragmentIn.planks * vec2f(2.8f, 18.3f));
    let jointResult = joint(fragmentIn.planks.x / 1.519f, 0.0048f);
    let strap = max(jointResult, joint(fragmentIn.planks.y / 1.194f, 0.0067f));
    let seat = 1f - smoothstep(0.046f, 0.115f + max(0f, footprint - 0.38f),
        length(fract(fragmentIn.planks * vec2f(1.317f, 1.675f) + vec2(0.5f)) - vec2(0.5f)));
    let cover = max(strap, 0.68f * seat) * detail;
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.52f, 0.443f, 0.425f), vec3f(1.19f, 1.23f, 1.15f),
            vec3(scale + 0.148f * mill)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * mix(0.687f, 0.201f + 0.8f * edge + 0.397f * facing, detail),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.49f * cover), diffuseColor.w);
    if (folded > 0.153f + smoothstep(0.046f, 0.392f, footprint) * 0.35f && cover < 0.31f) {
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
    fragmentColor.w = 0.375f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const autumnLeaf=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let x = fragmentIn.fallenLeaf.x * 2f - 1f;
    let h = fragmentIn.fallenLeaf.y;
    if (fragmentIn.fallenLeaf.z > 0.5f) {
        let tissue = textureSampleBias(leafAtlasMap, leafAtlasSampler, (fragmentIn.leafCell + vec2(0.004f)
                + fragmentIn.fallenLeaf.xy * 0.992f) * 0.5f, -0.37f);
        if (tissue.w < 0.48f) {
            discard;
        }
        diffuseColor = vec4f(diffuseColor.xyz * clamp(0.512f + 2.94f * tissue.y, 0.53f, 1.54f), diffuseColor.w);
    } else {
        let span = 3.87f * h * (1f - h) * (1.23f - 0.52f * h);
        if (abs(x) > span) {
            discard;
        }
        let rib = abs(fract(7f * h - 1.57f * abs(x)) - 0.5f);
        diffuseColor = vec4f(diffuseColor.xyz * (0.914f + 0.191f * (1f - smoothstep(0.012f, 0.12f, rib))),
            diffuseColor.w);
    }
    diffuseColor = vec4f(diffuseColor.xyz * (1f + 0.327f * (1f - smoothstep(0.009f, 0.049f, abs(x) + 0.02f * h))),
        diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const resin=`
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
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    var tbn = getTangentFrame(-fragmentIn.vViewPosition, normal, fragmentIn.vNormalMapUv);
    tbn[0] *= faceDirection;
    tbn[1] *= faceDirection;
    let nonPerturbedNormal = normal;
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale, mapN.z);
    normal = normalize(tbn * mapN);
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
    fragmentColor.w = 0.3125f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const screenGlassBack=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    let diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let specularStrength = 1f;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let material = BlinnPhongMaterial(diffuseColor.xyz, scene.specular, scene.shininess, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSun}
    RE_Direct_BlinnPhong(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.blinnPhongSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const screenGlass=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let specularStrength = 1f;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let material = BlinnPhongMaterial(diffuseColor.xyz, scene.specular, scene.shininess, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSun}
    RE_Direct_BlinnPhong(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.blinnPhongSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, 1f);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const phong=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColourPaua}
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSun}
    RE_Direct_BlinnPhong(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.blinnPhongSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const basic=`
@fragment
fn main() -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    reflectedLight.indirectDiffuse += vec3f(1f);
    reflectedLight.indirectDiffuse *= diffuseColor.xyz;
    let outgoingLight = reflectedLight.indirectDiffuse;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const podGlass=`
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
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const pierFace=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    diffuseColor *= fragmentIn.vColor;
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

export const court=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let tiledUV = clamp(fragmentIn.courtUV, vec2(0f), vec2(1f));
    let pattern = textureSample(courtInkMap, courtInkSampler, tiledUV).xyz;
    let fleck = textureSample(mapMap, mapSampler, fragmentIn.vMapUv).x;
    if (fragmentIn.courtUV.x > 2f) {
        let z = (fragmentIn.courtUV - vec2f(3f, 0f)) * 78f;
        let detail = 1f - smoothstep(0.16f, 0.7f, length(fwidth(z)));
        let d = length(fract(z) - vec2(0.5f));
        if (detail > 0.62f && d < 0.282f) {
            discard;
        }
        diffuseColor = vec4f(diffuseColor.xyz * (0.69f + 0.2f * detail), diffuseColor.w);
    } else {
        if (any(fragmentIn.courtUV != tiledUV)) {
            discard;
        }
        diffuseColor = vec4f(diffuseColor.xyz * (pattern * (0.731f + 0.58f * fleck)), diffuseColor.w);
    }
    diffuseColor *= fragmentIn.vColor;
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    var tbn = getTangentFrame(-fragmentIn.vViewPosition, normal, fragmentIn.vNormalMapUv);
    tbn[0] *= faceDirection;
    tbn[1] *= faceDirection;
    let nonPerturbedNormal = normal;
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale, mapN.z);
    normal = normalize(tbn * mapN);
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
    fragmentColor.w = 0.375f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const twine=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let fence = fragmentIn.openNet.y > 30f;
    let fenceValue = !fence;
    let volley = fenceValue && fragmentIn.openNet.y > 14f;
    var mChoice: f32;
    if (fence) {
        mChoice = 32f;
    } else {
        mChoice = select(0f, 16f, volley);
    }
    let m = vec2f(fragmentIn.openNet.x, fragmentIn.openNet.y - mChoice);
    var lattice: vec2f;
    if (fence) {
        lattice = vec2f(m.x + m.y, m.x - m.y) / vec2(0.071f);
    } else {
        lattice = m / vec2(select(0.043f, 0.1f, volley));
    }
    let halfPixel = max(fwidth(lattice) * 0.522f, vec2f(0.0001f));
    var widthChoice: f32;
    if (fence) {
        widthChoice = 0.061f;
    } else {
        if (volley) {
            widthChoice = 0.032f;
        } else {
            widthChoice = select(0.068f, 0.091f, m.y > 0.69f);
        }
    }
    let width = widthChoice;
    let cordAreaResult = cordArea(lattice + halfPixel, width);
    let cordAreaResult2 = cordArea(lattice - halfPixel, width);
    let hits = (cordAreaResult - cordAreaResult2) / (halfPixel * 2f);
    let coverage = 1f - (1f - hits.x) * (1f - hits.y);
    if (coverage < 0.011f) {
        discard;
    }
    diffuseColor.w *= clamp(coverage, 0f, 1f);
    diffuseColor = vec4f(diffuseColor.xyz * (0.725f + 0.275f * clamp(coverage, 0f, 1f)), diffuseColor.w);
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
${Shading.finishColourTwine}
}
`

export const paling=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let nonPerturbedNormal = normalize(fragmentIn.vNormal);
    let timber = timberFinish(fragmentIn.profileUV, nonPerturbedNormal);
    diffuseColor = vec4f(diffuseColor.rgb * timber.colour, diffuseColor.a);
    let specularStrength = 1.0f;
    var normal = timber.normal;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${timberReflection}
${Shading.localIrradiance}
${Shading.distanceFade}
    let outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * (1f - coating)
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const tactile=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    var relief: f32;
    var tint: vec3f;
    var polish: f32;
    warningTile(fragmentIn.warningUV, &relief, &tint, &polish);
    diffuseColor = vec4f(diffuseColor.xyz * tint, diffuseColor.w);
    var roughnessFactor = scene.roughness;
    roughnessFactor -= 0.217f * polish;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let px = dpdx(-fragmentIn.vViewPosition);
    let py = dpdy(-fragmentIn.vViewPosition);
    let u = cross(py, normal);
    let v = cross(normal, px);
    let padDet = dot(px, u) * faceDirection;
    let slope = (u * dpdx(relief) + v * dpdy(relief)) * sign(padDet);
    let raised = normal * max(0.000000001f, abs(padDet)) - slope;
    if (dot(raised, raised) > 0.000000000000000001f) {
        normal = normalize(raised);
    }
    if (fragmentIn.warningUV.y < 0.3f || fragmentIn.warningUV.y > 0.9f) {
        discard;
    }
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

export const windows=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let edge = abs(fract(fragmentIn.paneCoord) - vec2(0.5f));
    let lit = fract(sin(dot(floor(fragmentIn.paneCoord), vec2f(23.962f, 78.841f))) * 34572.38f);
    let delta = min(vec2f(0.23f), fwidth(fragmentIn.paneCoord)) * 0.65f;
    let pane = vec2(1f) - smoothstep(vec2f(0.391f, 0.324f) - delta, vec2f(0.391f, 0.324f) + delta + vec2(0.001f),
        edge);
    let trim = vec2(1f) - smoothstep(vec2f(0.433f, 0.347f) - delta, vec2f(0.433f, 0.347f) + delta + vec2(0.001f),
        edge);
    let frame = trim.x * trim.y;
    let glass = pane.x * pane.y;
    let sky = vec3f(0.103f, 0.152f, 0.183f) * (0.45f + 0.52f * lit);
    diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.091f, 0.093f, 0.08f), vec3(frame)), diffuseColor.w);
    diffuseColor = vec4f(mix(diffuseColor.xyz, sky, vec3(glass)), diffuseColor.w);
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
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, glass);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const batten=`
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
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
${Shading.basisLawn}
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale, mapN.z);
    normal = normalize(tbn * mapN);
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

export const joinery=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let jnKey = floor(fragmentIn.joineryUv / vec2f(16f, 8f));
    // Garage leaves carry a board count and a section count in the
    // upper bits of the same chart. Other joinery keeps its metric UV.
    let vehicleDoor = jnKey.x >= 8f && jnKey.y >= 64f;
    let counts = floor(jnKey / vec2f(8f, 64f));
    let jnType = select(jnKey, jnKey - counts * vec2f(8f, 64f), vehicleDoor);
    let jnP = fragmentIn.joineryUv - jnKey * vec2f(16f, 8f) - vec2f(select(0f, 0.25f, vehicleDoor));
    let jnSalt = jnType.y * 0.2161f;
    let jnWidth = fwidth(jnP);
    let jnPixel = max(0.0001f, length(jnWidth) * 0.707f);
    var jnSlope = vec2f(0f);
    let jnFine = 1f - smoothstep(0.0021f, 0.013f, jnPixel);
    var jnMetal = 0.012f;
    let jnAge = jnGrain(jnP * vec2f(4.87f, 2.65f) + vec2(jnSalt));
    var jnGloss: f32;
    var jnTint: f32;
    if (jnType.x == 5f) {
        let rim = min(min(jnP.x, 0.818f - jnP.x), min(jnP.y, 0.368f - jnP.y));
        let under = length((jnP - vec2f(0.405f, 0.174f)) * vec2f(2.48f, 4.87f));
        let pile = jnHash(floor(jnP * 276f)) - 0.5f;
        let weft = sin(jnP.y * 817.5f) * sin(jnP.x * 373.6f);
        let wear = (1f - smoothstep(0.086f, 0.792f, under)) * (0.536f + 0.402f * jnAge);
        let edge = smoothstep(0.009f - jnPixel, 0.013f + jnPixel, rim);
        jnTint = (0.328f + 0.713f * edge) * (0.863f + 0.337f * jnAge - 0.354f * wear + jnFine * (0.49f * pile
                + 0.129f * weft));
        jnGloss = 0.949f;
    } else {
        if (jnType.x == 1f || jnType.x == 3f) {
            var u = select(jnP.yx, jnP, jnType.x == 1f);
            let board = floor(u.x / 0.151f);
            let plank = jnHash(vec2f(board, jnSalt));
            var heart: f32;
            if (vehicleDoor) {
                // Saw each board at a different angle and turn some end for
                // end. The fibre width and direction persist along its length.
                let sawn = jnHash(vec2f(board + 5.77f, jnSalt + 9.17f));
                let cut = fract(sawn * vec3f(21.749f, 56.391f, 113.27f));
                let hand = select(-1f, 1f, cut.x < 0.5f);
                let face = fract(u.x / 0.151f) * 0.151f;
                let along = u.y;
                u.x = 9.155f * sawn + face * hand * (0.748f + 0.519f * cut.y);
                u.y = plank * 7.21f + along * select(-1f, 1f, cut.z < 0.5f);

                // A small fraction of boards cross a branch. Fibres run
                // around both sides of its skewed core. Allow the saw cut
                // to catch only an edge of a knot and leave most boards clear.
                let branch = jnHash(vec2f(board - 4.813f, jnSalt + 2.73f));
                heart = 0f;
                if (branch > 0.802f) {
                    let shape = fract(branch * vec4f(17.39f, 39.57f, 73.71f, 173.17f));
                    let lengthM = select(counts.x * 0.151f, counts.y * 0.453f, jnType.x == 1f);
                    let radius = 0.0055f + 0.01f * shape.z;
                    let dy = along - lengthM * (0.021f + 0.951f * shape.y);
                    let dx = face - 0.151f * shape.x + (shape.w - 0.5f) * clamp(dy, -0.024f, 0.024f);
                    let q = vec2f(dx, dy * (0.529f + 0.521f * cut.y)) / radius;
                    let radial = dot(q, q);
                    let flow = exp(-0.109f * radial);
                    u.x -= hand * dx * flow * 0.792f;
                    let core = 1f - smoothstep(0.183f, 1.12f, radial);
                    let bark = (1f - smoothstep(0.052f, 0.33f, abs(radial - 0.726f))) * step(0.72f, cut.z);
                    heart = (0.223f * flow + (0.44f + 0.472f * cut.x) * core + 0.367f * bark)
                        * (1f - smoothstep(radius, 4f * radius, jnPixel));
                }
            } else {
                u.y += 3.191f * plank;
                let knot = vec2f(fract(u.x / 0.151f) - 0.5f, fract(0.449f * u.y) - 0.5f) * vec2f(1f, 11.75f);
                heart = exp(-14f * dot(knot, knot)) * step(0.717f, plank);
            }
            let warp = jnGrain(u * vec2f(6.36f, 1.417f) + vec2(jnSalt));
            let v = u.x + warp * 0.018f + select(heart * 0.054f, 0f, vehicleDoor);
            let curl = jnGrain(vec2f(v * 54.16f, u.y * 0.979f) + vec2(jnSalt));
            let streak = jnGrain(vec2f(v * 275.29f, u.y * 4.53f));
            let band = sin(v * 363.81f + 4.671f * curl) * 0.084f;
            jnTint = 0.714f + 0.312f * curl + 0.261f * plank + 0.084f * (jnAge - 0.5f)
                + jnFine * (0.276f * (streak - 0.5f) + band) - heart * 0.389f;
            jnGloss = 0.319f + 0.16f * warp + jnFine * 0.064f * curl;
            diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.986f, 1.014f, 1.042f), vec3f(1.053f, 0.975f,
                        0.867f), vec3(plank)), diffuseColor.w);
        } else {
            if (jnType.x == 4f) {
                let t = jnP.y * 11.562f;
                let band2 = fract(t);
                let seam = 1f - smoothstep(0.017f, 0.083f, abs(band2 - 0.133f));
                let lip = 1f - smoothstep(0.041f, 0.188f, abs(band2 - 0.287f));
                let visible = select(1f, 1f - smoothstep(0.013f, 0.061f, jnWidth.y), vehicleDoor);
                jnTint = 0.978f + visible * (0.167f * lip - 0.436f * seam) + 0.084f * (jnAge - 0.5f);
                jnGloss = 0.473f + 0.101f * seam * visible;
                jnSlope.y = visible * (lip * (band2 - 0.287f) * 3.26f - seam * 0.17f);
                jnMetal = 0.117f;
            } else {
                let coated = jnType.x == 2f;
                let stroke = jnGrain(vec2f(161.3f * jnP.x, 3.83f * jnP.y) + vec2(jnSalt));
                let grit = jnHash(floor(jnP * 421.82f)) - 0.5f;
                let brush = select(0.111f, 0.017f, coated);
                jnTint = 0.968f + 0.064f * jnAge + jnFine * (brush * (stroke - 0.5f) + select(0.033f, 0.069f,
                        coated) * grit);
                jnGloss = select(0.353f, 0.482f, coated) + 0.153f * jnAge + jnFine * 0.119f * grit;
                jnMetal = select(0.021f, 0.16f, coated);
            }
        }
    }
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    if (vehicleDoor) {
        // Follow the reveals in local door space. A faint splash at
        // the foot dulls the coating and collects in the two corners.
        let span = counts * vec2f(0.151f, 0.453f);
        let side = min(jnP.x, span.x - jnP.x);
        let jamb = 1f - smoothstep(0f, 0.137f, side);
        let hood = 1f - smoothstep(0f, 0.184f, span.y - jnP.y);
        let base = 1f - smoothstep(0.062f, 0.432f, jnP.y);
        let run = jnGrain(jnP * vec2f(36.47f, 1.371f) + vec2(jnSalt));
        let dirt = base * (0.162f + 0.462f * jnAge + 0.263f * run + 0.168f * jamb);
        jnTint *= (1f - 0.318f * jamb) * (1f - 0.277f * hood) * (1f - 0.264f * dirt);
        jnGloss += 0.172f * dirt;
        if (jnType.x == 1f || jnType.x == 3f) {
            // One filtered V joint at the edge of the actual grain field.
            let upright = jnType.x == 1f;
            let across = select(jnP.y, jnP.x, upright);
            let radius = 0.5f * max(0.0006f, select(jnWidth.y, jnWidth.x, upright));
            let groove = (fract(across / 0.151f + 0.5f) - 0.5f) * 0.151f;
            let overlap = max(0f, min(0.0037f, groove + radius) - max(-0.0037f, groove - radius));
            let roll = 1f - smoothstep(0.002f, 0.01f, abs(groove));
            let sharp = 1f - smoothstep(0.003f, 0.018f, radius);
            jnTint *= 1f - 0.49f * overlap / (2f * radius);
            jnSlope = select(vec2f(0f, 1f), vec2f(1f, 0f), upright)
                * ((0.5f - jnAge) * 0.036f - sharp * sign(groove) * roll * 0.352f);
        } else {
            jnSlope += vec2f(run - 0.5f, jnAge - 0.5f) * 0.021f;
            jnGloss += 0.063f * (run - 0.5f);
        }
        let up = scene.viewMatrix[1].xyz;
        normal = normalize(normal + cross(up, normal) * jnSlope.x + up * jnSlope.y);
    }
    diffuseColor = vec4f(diffuseColor.xyz * jnTint, diffuseColor.w);
    let roughnessFactor = jnGloss;
    let metalnessFactor = jnMetal;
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

export const asbVeil=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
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

export const pointingCore=`
struct BondAxes {
    across: vec3f,
    up: vec3f,
    scale: f32,
}

fn bondAxes(du: vec2f, dv: vec2f, px: vec3f, py: vec3f) -> BondAxes {
    // Invert the screen-to-wall map. Only course height is rescaled
    // on a measured wall. Recover metres before fitting the joint.
    let det = du.x * dv.y - du.y * dv.x;
    let u = px * dv.y - py * du.y;
    let v = py * du.x - px * dv.x;
    let len = max(vec2f(1e-14f), vec2f(length(u), length(v)));
    let ratio = clamp(len.y / max(abs(det), 1e-14f), 0.8f, 2f);
    return BondAxes(u * (sign(det) / len.x), v * (sign(det) / len.y), ratio);
}

fn bondOffset(row: f32, recent: bool) -> f32 {
    let shifted = row - floor(row * 0.5f) * 2f;
    // Shift around a fixed gauge. The old 13 mm sawtooth could
    // displace nominally aligned cross joints by more than 7 mm.
    return 0.12f * shifted + 0.0065f + (fract(row * 0.781f) - 0.5f) * select(0.005f, 0.003f, recent);
}

struct Pointing {
    slope: vec2f,
    sun: f32,
    sky: f32,
}

fn ironedJoint(d: vec2f, centre: vec2f, aa: vec2f, width: f32, depth: f32,
        weight: vec2f, along: vec2f, outwards: f32) -> Pointing {
    // Roller leaves a shallow hollow. Integrate the slope of a
    // parabolic section over just the covered part of each pixel.
    let lo = max(vec2f(-1f), (d - aa) / width);
    let hi = min(vec2f(1f), (d + aa) / width);
    let middle = -sign(centre) * 0.5f * (min(lo, hi) + hi);
    let aspect = depth / width;
    let relief = vec2f(1f) - smoothstep(vec2f(0.83f), vec2f(1.96f), aa / width);
    let slope = weight * relief * (2f * aspect) * middle;
    // A ray from this interval has to clear the sunward lip. Fade
    // that test where light and shade already share a single pixel.
    let height = aspect * (abs(along) + middle * along);
    let penumbra = vec2f(0.012f) + aspect * abs(along) * 0.5f * max(vec2f(0f), hi - lo);
    let shadow = smoothstep(-penumbra, penumbra, height - vec2f(outwards));
    let resolved = vec2f(1f) - smoothstep(vec2f(0.44f), vec2f(1.18f), aa / width);
    let ambient = inverseSqrt(1f + aspect * aspect);
    return Pointing(slope, 1f - dot(weight * resolved, shadow), mix(1f, ambient, weight.x + weight.y));
}
`

export const homeBrick=`
${firedCourse}
${pointingCore}
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let clayKey = floor(fragmentIn.vMapUv.y / 128f);
    let y = fragmentIn.vMapUv.y - 128f * clayKey - 32f;
    let local = fragmentIn.vBumpMapUv.y;
    // Unpacked trim can span a phase boundary. Keep its ordinary UV.
    let q = vec2f(fragmentIn.vMapUv.x, select(y, local, abs(y - local) < 0.003f));
    let px = -dpdx(fragmentIn.vViewPosition);
    let py = -dpdy(fragmentIn.vViewPosition);
    let axes = bondAxes(dpdx(q), dpdy(q), px, py);
    let metres = vec2f(1f, axes.scale);
    let recent = clayKey >= 16f;
    let batch = clayKey - floor(clayKey / 16f) * 16f;
    let nominal = vec2f(0.24f, 0.086f);
    let cell = nominal * metres;
    let footprint = fwidth(q) * 0.5f;
    let aa = max(vec2f(0.00032f), footprint * metres);
    let detail = 1f - smoothstep(0.019f, 0.061f, footprint.y);
    let fine = 1f - smoothstep(0.003f, 0.019f, max(aa.x, aa.y));
    let wash = q + vec2f(0.0131f, 0.2809f) * batch;
    let coat = textureSample(mapMap, mapSampler, wash * vec2f(0.831f, 1.183f)).x - 0.4086f;
    let pores = textureSample(mapMap, mapSampler, wash.yx * vec2f(3.847f, 4.139f)).x - 0.4086f;
    var t = q + vec2f(0.009f * coat, 0.007f * pores + 0.004f * coat) * select(1f, 0.39f, recent) / metres;
    let row = floor(t.y / nominal.y);
    t.x += bondOffset(row, recent);
    let id = floor(t / nominal);
    let kiln = clayGrain(id + vec2f(47.71f, 11.63f) * batch);
    let centre = (fract(t / nominal) - vec2(0.5f)) * cell;
    let joint = 0.00489f + clamp(pores * 0.007f + coat * 0.006f, -0.0012f, 0.001f);
    // Eroded arrises on older brick. Round just the intersection of
    // two edges, retaining the metric courses and coverage filter.
    // Leave modern walls and footprints wider than 9 mm alone.
    let weather = select(1f - smoothstep(0.00092f, 0.0045f, max(aa.x, aa.y)), 0f, recent);
    let grain = clamp(0.014f * pores - 0.012f * coat, -0.00042f, 0.00103f);
    let edge = cell * 0.5f - abs(centre) - vec2f(grain * weather);
    let corner = max(vec2f(0f), vec2f(joint + 0.0036f) - edge);
    let worn = min(0.00153f, length(corner) - max(corner.x, corner.y));
    let d = max(vec2f(0f), edge - vec2f(weather * worn));
    var a = jointCoverage(d.x, joint, aa.x);
    var b = jointCoverage(d.y, joint, aa.y);
    a = mix(a, 0.04167f, smoothstep(0.042f, 0.113f, aa.x));
    b = mix(b, 0.01f / cell.y, smoothstep(0.016f, 0.041f, footprint.y));
    let lime = 1f - (1f - a) * (1f - b);
    let arris = min(d.x, d.y);
    let inset = 1f - smoothstep(0.0027f, 0.0078f, arris);
    let falloff = 0.001f + max(aa.x, aa.y) * 0.35f;
    let tooled = smoothstep(0.001f - falloff, 0.005f + falloff, arris);
    var spotLot: f32;
    if (recent) {
        spotLot = 0f;
    } else {
        spotLot = step(9.5f, batch);
    }
    let pickClay = kiln.zy * vec2f(5f, 14f);
    let start = firedCourse(pickClay.y) + vec2f(floor(pickClay.x) * 204.8f, 0f);
    // The unused fractions independently mirror and shift each face.
    // Only the pigment moves. Keep the metric joints, bond and antialiasing.
    let toss = fract(pickClay);
    let flip = select(vec2f(-1f), vec2f(1f), toss >= vec2f(0.5f));
    let shift = (fract(toss * 2f) - 0.5f) * vec2f(20f, 6f);
    let span = flip * mix(vec2f(112f, 33f), vec2f(132f, 37f), fract(13f * kiln.x)) / 1024f;
    let chip = (start + shift) / 1024f + centre / cell * span;
    let pigment = textureSampleGrad(claySampleMap, claySampleSampler, chip, dpdx(q) / nominal * span,
        dpdy(q) / nominal * span).xyz;
    let soot = clamp(0.2f - 1.5f * pigment.x, -0.39f, 0.169f);
    let scorch = (1f - smoothstep(0.031f, 0.098f, pigment.x)) * spotLot;
    let flash = step(0.915f, kiln.x) * select(0.284f, 0.117f, recent) * kiln.z;
    let raw = diffuseColor.xyz;
    let brightness = dot(raw, vec3f(0.273f, 0.64f, 0.087f));
    var spread: f32;
    if (recent) {
        spread = 0.227f;
    } else {
        spread = select(0.539f, 0.331f, batch < 5.5f);
    }
    let hue = mix(vec3f(1.058f, 0.97f, 0.91f), vec3f(0.923f, 1.049f, 1.144f), vec3(kiln.y));
    let proof = detail * (1f - smoothstep(0.042f, 0.161f, aa.x));
    var face = mix(vec3f(1f), hue * (1.012f + spread * (kiln.x - 0.5f) - flash), vec3(proof));
    face *= 1f + clamp(1.062f * coat + 1.223f * pores, -0.289f, 0.312f);
    face *= 1f - proof * (0.269f * scorch + 0.107f * inset + soot * select(1.123f, 0.462f, recent));
    let neutral = mix(vec3f(1.15f, 1f, 0.872f), vec3f(1.014f, 1f, 0.961f), vec3(fract(batch * 0.452f)));
    var toneChoice: f32;
    if (recent && batch > 9.5f) {
        toneChoice = 0.286f;
    } else {
        if (batch < 3.5f) {
            toneChoice = 0.398f;
        } else {
            toneChoice = select(0.575f, 0.687f, batch < 11.5f);
        }
    }
    let tone = toneChoice;
    var mortar = neutral * (0.16f * brightness + tone * sqrt(max(brightness, 0.0001f)));
    mortar *= (0.869f + 0.147f * tooled) * (1f + 1.102f * pores + 0.592f * coat);
    mortar *= 1f - 0.164f * weather * smoothstep(0.0015f, joint, arris);
    diffuseColor = vec4f(mix(raw * face, mortar, vec3(lime * (0.265f + 0.735f * proof))), diffuseColor.w);
    let relief = fine * (0.0029f * pores + 0.00196f * coat - 0.00103f * soot);
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let change = vec2f(dpdx(relief), dpdy(relief));
    let metric = max(vec2f(0.00031f), vec2f(length(px), length(py)));
    normal = perturbNormalArb(-fragmentIn.vViewPosition, normal, clamp(change / metric, vec2f(-0.714f),
            vec2f(0.714f)), faceDirection);
    let ray = scene.directionalLights[0].direction;
    let along = vec2f(dot(ray, axes.across), dot(ray, axes.up));
    // Run the bed continuously through each T intersection.
    let weight = vec2f(a * (1f - b), b) * proof;
    let pointing = ironedJoint(d, centre, aa, joint, select(0.00215f, 0.00139f, recent),
        weight, along, dot(ray, nonPerturbedNormal));
    normal = normalize(normal - axes.across * pointing.slope.x - axes.up * pointing.slope.y);
${Shading.surfaceProperties}
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    directLight.color *= pointing.sun;
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.physicalSky}
${Shading.localIrradianceRoad}
    reflectedLight.indirectDiffuse *= pointing.sky;
${Shading.distanceFade}
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const panProjection=`
// Project an overlapping tile into the pitch plane. One unit in the
// calculation is one course. The map has eight courses in each axis.
// Integrate the inverse projection over a pixel so a passing lip cannot
// suddenly take the whole sample.
fn panProjection(uv: vec2f, span: vec2f, down: f32, cosine: f32) -> f32 {
    // tbn[1] is scaled by 273 mm / local course length. Keep the
    // existing height even when the survey gives a different repeat.
    let range = (1f - smoothstep(0.21f, 0.62f, span.y))
        * (1f - smoothstep(0.12f, 0.43f, span.x));
    let advance = min(0.245f, (14.5f / 273f) * max(0f, down) / max(0.1f, cosine)) * range;
    if (advance <= 0f) { return 0f; }
    let xy = uv * 8f;
    // The original course offsets from tileRelief, in 1/64 steps.
    var seats = array<f32, 8>(1f, -2f, -1f, 1f, 2f, 1f, 0f, -1f);
    let column = u32(i32(floor(xy.x + 0.5f)) & 7);
    let joint = smoothstep(0.415f, 0.585f, fract(xy.x + 0.5f));
    let seat = mix(seats[(column + 7u) & 7u], seats[column], joint) / 64f;
    // The moulded roll lifts the leading edge at one side of the tile.
    // Regularise the crossover between adjacent tiles at a grazing angle.
    let roll = 1f - smoothstep(0f, 0.136f, abs(fract(xy.x) - 0.145f));
    let lip = (9.5f * roll - 1.292f) / 14.5f;
    let shift = advance * (0.5f - lip);
    // In projection the nose widens by advance, and the sloping top
    // shortens by exactly that much. Both endpoints remain locked.
    let width = 0.047f + advance;
    let footprint = max(0.001f, span.y);
    let ends = fract(xy.y) + seat + shift + vec2f(-0.5f, 0.5f) * footprint;
    let t = fract(ends);
    let rest = vec2f(1f) - t;
    let area = floor(ends) + select(vec2f(1f) - rest * rest / (1f - width), t * t / width, t < vec2f(width));
    let lift = 0.5f * (area.y - area.x) / footprint;
    return (shift - advance * lift) * 0.125f;
}
`

export const panTiles=`
${panProjection}
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    var tbn = getTangentFrame(-fragmentIn.vViewPosition, normal, fragmentIn.vNormalMapUv);
    tbn[0] *= faceDirection;
    tbn[1] *= faceDirection;
    let nonPerturbedNormal = normal;
    let eye = normalize(fragmentIn.vViewPosition);
    let parallax = panProjection(fragmentIn.vMapUv, 8f * fwidth(fragmentIn.vMapUv),
        -dot(eye, tbn[1]), dot(eye, normal));
    let offset = vec2f(0f, parallax);
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv + offset);
    diffuseColor *= sampledDiffuseColor;
    let heightM = scene.cameraPosition.y - (viewToWorldRotation() * fragmentIn.vViewPosition).y;
    let roofFinishResult = roofFinish(fragmentIn.vColor.xyz, heightM, fragmentIn.pitchCoords.xy, fragmentIn.pitchCoords.zw,
        true, false);
    diffuseColor = vec4f(diffuseColor.xyz * roofFinishResult.rgb, diffuseColor.w);
    // Rain on a mineral finish still catches the sun. Keep recessed
    // parts of each interlock rougher than the broad crown.
    let roughnessFactor = clamp(scene.roughness - 0.206f * scene.wetness
        + 0.07f * (0.82f - sampledDiffuseColor.x), 0.48f, 0.94f);
    let metalnessFactor = scene.metalness;
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv + offset).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale, mapN.z);
    normal = normalize(tbn * mapN);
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
    fragmentColor.w = 0.5f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const ventilation=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let pt = fract(fragmentIn.fanUv) - vec2(0.5f);
    let pixel = max(vec2f(0.001f), fwidth(fragmentIn.fanUv));
    let reach = max(pixel.x, pixel.y);
    if (fragmentIn.fanUv.y > 31f) {
        let y = fragmentIn.fanUv.y - 32f;
        let joint = 1f - smoothstep(0.42f, 0.46f + pixel.x, abs(pt.x));
        let frame = joint * smoothstep(0.056f, 0.133f, y) * smoothstep(0.047f, 0.108f, 1f - y);
        let dark = 0.237f + 0.137f * cos(y * 119f) * (1f - smoothstep(0.007f, 0.05f, pixel.y));
        diffuseColor = vec4f(diffuseColor.xyz * mix(0.896f, dark, frame), diffuseColor.w);
    } else {
        let detail = 1f - smoothstep(0.125f, 0.582f, reach);
        let r = length(pt);
        let hollow = 1f - smoothstep(0.37f - reach, 0.385f + reach, r);
        let ring = 1f - smoothstep(0.012f, 0.023f + reach, abs(r - 0.397f));
        let angle = atan2(pt.y, pt.x + 0.00001f);
        let blade = smoothstep(-0.25f, 0.19f, sin(angle * 7f + r * 8.1f));
        let spindle = 1f - smoothstep(0.061f, 0.091f + reach, r);
        let grille = 0.5f + 0.5f * cos(r * 186f);
        let dark2 = 0.109f + 0.117f * blade + 0.276f * spindle + 0.136f * grille * (1f - smoothstep(0.007f,
                0.041f, reach));
        let shade = mix(0.901f, dark2, hollow) - 0.261f * ring;
        diffuseColor = vec4f(diffuseColor.xyz * mix(0.542f, shade, detail), diffuseColor.w);
    }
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
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const balustradeBack=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColourPaua}
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSun}
    RE_Direct_BlinnPhong(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.blinnPhongSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    let eye = normalize(fragmentIn.vViewPosition);
    let guardFacing = clamp(abs(dot(eye, normal)), 0.044f, 1f);
    let R = viewToWorldRotation() * reflect(-eye, normal);
    let angle = pow(1f - guardFacing, 3.46f);
    if (fragmentIn.flatPlate > 0.5f) {
        let outward = viewToWorldRotation() * normal;
        let plate = min(vec3f(3.82f), windowView(R, outward, fragmentIn.vViewPosition, 0.0036f));
        let coating = paneReflectance(guardFacing, 1.962f);
        diffuseColor.w = 0.134f + 0.866f * coating;
        outgoingLight = outgoingLight * 0.334f + plate * vec3f(0.91f, 0.971f, 0.977f)
            * (coating / diffuseColor.w);
    } else {
        let capture = min(vec3f(3.4f), paneReflection(R, 0.0057f, fragmentIn.vViewPosition));
        diffuseColor.w = 0.296f + 0.51f * angle;
        outgoingLight = outgoingLight * 0.448f + capture * (0.287f + 0.374f * angle);
    }
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const balustrade=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColourPaua}
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSun}
    RE_Direct_BlinnPhong(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.blinnPhongSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    let eye = normalize(fragmentIn.vViewPosition);
    let guardFacing = clamp(abs(dot(eye, normal)), 0.044f, 1f);
    let R = viewToWorldRotation() * reflect(-eye, normal);
    let angle = pow(1f - guardFacing, 3.46f);
    if (fragmentIn.flatPlate > 0.5f) {
        let outward = viewToWorldRotation() * normal;
        let plate = min(vec3f(3.82f), windowView(R, outward, fragmentIn.vViewPosition, 0.0036f));
        let coating = paneReflectance(guardFacing, 1.962f);
        diffuseColor.w = 0.134f + 0.866f * coating;
        outgoingLight = outgoingLight * 0.334f + plate * vec3f(0.91f, 0.971f, 0.977f)
            * (coating / diffuseColor.w);
    } else {
        let capture = min(vec3f(3.4f), paneReflection(R, 0.0057f, fragmentIn.vViewPosition));
        diffuseColor.w = 0.296f + 0.51f * angle;
        outgoingLight = outgoingLight * 0.448f + capture * (0.287f + 0.374f * angle);
    }
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, 1f);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const cathedralGlass=`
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
    let N = normalize(viewToWorldRotation() * fragmentIn.vNormal);
    let eye = normalize(viewToWorldRotation() * fragmentIn.vViewPosition);
    var R = reflect(-eye, N);
    let angle = pow(1f - max(0.018f, abs(dot(N, eye))), 4.25f);
    // Neutral leaded lights read as dark glazing outside, especially at
    // dusk. The coloured and plain glazing bands retain their own optics.
    let neutral = fragmentIn.metric.x > 512f;
    let lead = fragmentIn.metric.x < 128f || neutral;
    var pChoice: f32;
    if (lead) {
        pChoice = fragmentIn.metric.x - select(0f, 768f, neutral);
    } else {
        pChoice = fragmentIn.metric.x - 256f;
    }
    let p = vec2f(pChoice, fragmentIn.metric.y);
    var q: vec2f;
    if (lead) {
        q = vec2f(p.x * 6.13f + p.y * 3.96f, p.x * 6.13f - p.y * 3.96f);
    } else {
        q = p * vec2f(0.662f, 0.293f);
    }
    let tile = floor(q);
    let tone = fract((tile.x * 0.113f + tile.y * 0.731f) * (21.571f + tile.x * 11.247f + tile.y * 9.621f));
    let warp = (fract(sin(tile + vec2f(3.73f, 28.813f)) * 271.47f) - vec2(0.5f)) * 0.0064f;
    let RValue = R.xz + warp;
    R.x = RValue.x;
    R.z = RValue.y;
    R.y += 0.002f * sin((p.x + p.y) * 2.53f) + 0.017f * (tone - 0.5f);
    var sky = textureSample(reflectedStreetMap, reflectedStreetSampler, R).xyz;
    sky = max(sky, vec3f(0.19f, 0.39f, 0.674f) * smoothstep(0.06f, 0.8f, R.y));
    let reflection = sky * select(vec3f(0.124f, 0.209f, 0.279f), vec3f(0.123f, 0.131f, 0.137f), vec3(lead));
    var radiance = outgoingLight * select(0.257f, 0.486f, lead) + reflection * (0.812f + 1.714f * angle);
    let aa = clamp(fwidth(q) * 0.58f, vec2f(0.001f), vec2f(0.317f));
    let edge = abs(fract(q + vec2(0.5f)) - vec2(0.5f));
    let rail = smoothstep(vec2(0.026f) - aa, vec2(0.026f) + aa, edge);
    if (lead) {
        let seed = fract(floor(p.y * 0.895f) * 0.487f);
        let red = step(0.794f, tone) * step(0.43f, seed);
        let blue = step(tone, 0.173f);
        var transmission = mix(vec3f(0.027f, 0.026f, 0.019f), vec3f(0.129f, 0.032f, 0.025f), vec3(red));
        transmission = mix(transmission, vec3f(0.014f, 0.041f, 0.092f), vec3(blue));
        radiance += transmission * (0.441f + 0.427f * tone);
        if (neutral) {
            radiance = outgoingLight * (0.329f + 0.158f * tone)
                + sky * vec3f(0.049f, 0.052f, 0.055f) * (0.71f + 1.634f * angle);
        }
        radiance = mix(vec3f(0.008f, 0.009f, 0.011f), radiance, vec3(rail.x * rail.y));
    } else {
        radiance += fragmentIn.vColor.xyz * (0.142f + 0.1f * tone);
        radiance *= 0.814f + 0.234f * tone;
    }
    outgoingLight = radiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const edenFilm=`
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
    let panel = fract(fragmentIn.stadiumUV);
    let pixel = clamp(fwidth(fragmentIn.stadiumUV), vec2f(0.0001f), vec2f(0.093f));
    let inset = vec2(0.5f) - abs(panel - vec2(0.5f));
    let inside = smoothstep(vec2f(0.005f, 0.015f) - pixel, vec2f(0.008f, 0.023f) + pixel, inset);
    let frame = 1f - inside.x * inside.y;
    let n = normalize(viewToWorldRotation() * normal);
    let eye = normalize(viewToWorldRotation() * fragmentIn.vViewPosition);
    let right = normalize(cross(vec3f(0.001f, 1f, 0.001f), n));
    let up = cross(n, right);
    let uv = panel * 3.1415927f;
    let curve = cos(uv) * sin(uv.yx);
    let inflated = normalize(n - right * (0.043f * curve.x) - up * (0.101f * curve.y));
    let incidence = abs(dot(eye, inflated));
    let reflection = reflect(-eye, inflated);
    var hdr = textureSampleBias(reflectedStreetMap, reflectedStreetSampler, reflection, 2.36f).xyz;
    hdr += textureSampleBias(reflectedStreetMap, reflectedStreetSampler, reflection + up * 0.046f, 2.36f).xyz;
    hdr += textureSampleBias(reflectedStreetMap, reflectedStreetSampler, reflection - up * 0.039f, 2.36f).xyz;
    let skylight = smoothstep(-0.07f, 0.76f, reflection.y);
    let haze = mix(vec3f(0.138f, 0.165f, 0.178f), vec3f(0.332f, 0.43f, 0.529f), vec3(skylight));
    let soft = mix(haze, min(hdr / vec3(3f), vec3f(1.832f)), vec3(0.387f));
    let fresnel = 0.177f + 0.462f * pow(1f - incidence, 3f);
    let lift = 0.033f + 0.154f * sqrt(inset.y);
    var film = outgoingLight * 0.354f + soft * fresnel;
    film += vec3f(0.114f, 0.184f, 0.238f) * lift * (1f + curve.y);
    let casing = vec3(0.016f) + outgoingLight * 0.069f;
    outgoingLight = mix(film, casing, vec3(frame));
    diffuseColor.w = mix(0.442f + 0.145f * incidence + 0.22f * frame, 1f, frame);
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const edenSeats=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let band = fract(fragmentIn.stadiumUV);
    let aa = clamp(fwidth(fragmentIn.stadiumUV), vec2f(0.001f), vec2f(0.7f));
    let delta = abs(band - vec2(0.5f));
    let padding = 0.438f - 0.121f * pow(clamp((band.y - 0.73f) * 3.71f, 0f, 1f), 2f);
    let edge = smoothstep(-aa * 0.5f, aa * 0.5f, vec2f(padding, 0.439f) - delta);
    let occupancy = edge.x * edge.y;
    let rib = 1f - smoothstep(0.287f, 0.374f, delta.x);
    let value = 0.54f + 0.286f * band.y + 0.137f * rib;
    let block = floor(fragmentIn.stadiumUV.x);
    let patina = fract(sin(block * 11.178f + floor(fragmentIn.stadiumUV.y) * 37.227f) * 841.139f);
    var plastic = diffuseColor.xyz * (value + 0.167f * patina);
    plastic += vec3f(0.073f) * smoothstep(0.767f, 0.943f, band.y);
    let fade = smoothstep(0.218f, 0.758f, aa.x);
    let aisle = step(block - floor(block / 28f) * 28f, 1f);
    let stepTone = vec3f(0.146f, 0.145f, 0.127f) * (0.608f + 0.454f * band.y);
    let rail = mix(vec3f(0.019f, 0.024f, 0.026f), plastic, vec3(occupancy));
    diffuseColor = vec4f(mix(mix(rail, diffuseColor.xyz * 0.689f, vec3(fade)), stepTone, vec3(aisle)),
        diffuseColor.w);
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

export const growPane=`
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
    let cover = fragmentIn.growUV.y > -0.047f;
    let slider = fragmentIn.growUV.y < -20f;
    var p: vec2f;
    if (cover) {
        p = fragmentIn.growUV;
    } else {
        p = vec2f(fragmentIn.growUV.x * select(1.096f, 1.47f, slider),
            (-fragmentIn.growUV.y - select(9f, 24f, slider)) * 0.758f);
    }
    let seed = floor(p);
    let panel = fract(sin(dot(seed, vec2f(27.238f, 43.126f))) * 3716.8916f);
    let fw = max(vec2f(0.00017f), fwidth(p));
    let cent = fract(p) - vec2(0.5f);
    let inset = vec2(0.5f) - abs(cent);
    let barWidth = select(vec2f(0.016f, 0.018f), vec2f(0.011f, 0.007f), vec2(cover));
    let bars = (vec2(1f) - smoothstep(barWidth * 0.34f, barWidth + fw * 0.77f, inset)) * min(vec2f(1f),
        barWidth * 2.31f / fw);
    let seal = max(bars.x, bars.y);
    let detail = 1f - smoothstep(0.046f, 0.37f, max(fw.x, fw.y));
    let N = normalize(viewToWorldRotation() * normal);
    let V = normalize(viewToWorldRotation() * fragmentIn.vViewPosition);
    let cosine = clamp(abs(dot(N, V)), 0.001f, 1f);
    var ray = reflect(-V, N);
    let sideways = normalize(cross(N, vec3f(0.004f, 1f, 0.009f)));
    let bow = cent.x * (0.014f * cent.y - 0.0087f) + 0.0019f * sin(36.29f * p.x);
    ray = normalize(ray + sideways * (bow + 0.0053f * (panel - 0.5f)) * detail);
    let mirror = min(paneReflection(ray, 0.025f - 0.011f * scene.wetness, fragmentIn.vViewPosition), vec3f(3.2f));
    let skew = vec2f(dot(V, sideways), dot(V, cross(N, sideways))) / vec2(0.37f + cosine);
    let second = p + skew * 0.927f;
    let diagonal = abs(fract(second.x * 0.304f + second.y * 0.441f) - 0.5f);
    let support = (1f - smoothstep(0.006f, 0.043f, diagonal)) * detail;
    let screen = clamp(0.5f - 0.173f * cos(second.x * 2.41f) - 0.071f * sin(7.5f * second.y
            + sin(4.12f * second.x)), 0f, 1f);
    var leaf = (1f - smoothstep(0.366f, 1.611f, -fragmentIn.growUV.y - 9f - skew.y * 0.713f)) * screen;
    if (cover || slider) {
        leaf = 0f;
    }
    let age = (0.915f + 0.105f * panel) * mix(0.806f, 1f, smoothstep(0f, 0.051f, inset.x));
    let flute = sin(6.2831855f * (p.x * 29.8f + sin(0.433f * p.y) * 0.104f)) * (1f - smoothstep(0.004f, 0.025f,
            fw.x));
    var scatter = outgoingLight * (0.758f - 0.369f * leaf + 0.048f * flute) + diffuseColor.xyz * (0.143f
        + 0.151f * screen + 0.082f * leaf);
    scatter *= mix(vec3f(1f), vec3f(0.536f, 0.746f, 0.513f), vec3(leaf));
    scatter *= mix(1f, age - 0.144f * support, detail);
    let sheen = mirror * vec3f(0.855f, 0.954f, 1.013f);
    let fresnelPowerResult = fresnelPower(cosine);
    let passage = select(0.178f, 0.267f, cover) + (0.63f * fresnelPowerResult + scene.wetness * 0.036f);
    outgoingLight = mix(scatter, sheen, vec3(passage));
    outgoingLight += sunnyPane(ray, cosine, 0.776f, 1f - seal) * 0.206f;
    let joint = outgoingLight * 0.434f + diffuseColor.xyz * 0.156f;
    outgoingLight = mix(outgoingLight, joint, vec3(seal * 0.834f));
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, select(0.382f, 0.821f,
            fragmentIn.growUV.y < 0f));
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const oldArtsDial=`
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
    if (dot(fragmentIn.dialUV, fragmentIn.dialUV) > 1.013f) {
        discard;
    }
    outgoingLight = opalClock(fragmentIn.dialUV, outgoingLight);
    fragmentColor = vec4f(outgoingLight, 1f);
    if (scene.nightLevel > 0.021f) {
        fragmentColor.w = 0.625f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const oldArtsStone=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let stone = fragmentIn.vCourse.xy;
    let roughWall = fragmentIn.vCourse.z;
    let rowHeight = mix(0.407f, 0.274f, roughWall);
    let vertical = (stone.y - 47.44f) / rowHeight;
    let row = floor(vertical);
    let key = rockRandom(vec2f(row, 197.38f));
    let blockWidth = mix(0.859f, 0.463f + 0.307f * key, roughWall);
    let horizontal = stone.x / blockWidth + key * 4.275f;
    let id = vec2f(floor(horizontal), row);
    let gap = (vec2(0.5f) - abs(fract(vec2f(horizontal, vertical)) - vec2(0.5f))) * vec2f(blockWidth, rowHeight);
    let sizePx = max(0.0007f, max(fwidth(stone.x), fwidth(stone.y)) * 0.5f);
    let nearness = 1f - smoothstep(0.012f, 0.114f, sizePx);
    let tooth = stoneNoise(stone * vec2f(18.71f, 25.71f)) - 0.5f;
    let relief = stoneNoise(stone * vec2f(6.71f, 9.22f)) - 0.5f;
    let grain = textureSample(stoneGrainMap, stoneGrainSampler, stone * 0.748f).x;
    let course = rockRandom(id);
    let deepJoint = min(gap.x, gap.y) + roughWall * 0.0297f * tooth;
    let joint = 1f - smoothstep(-sizePx, 0.006f + sizePx, deepJoint);
    let margin = smoothstep(0.003f, 0.024f + sizePx, deepJoint);
    let lip = smoothstep(0.003f, 0.061f + sizePx, deepJoint);
    let grit = 0.824f + 0.363f * grain;
    let faceHeight = margin * 0.0027f + roughWall * lip * (0.0173f + 0.029f * relief + 0.0096f * tooth
        + 0.0017f * grain);
    let tone = 1f + (course - 0.5f) * mix(0.058f, 0.205f, roughWall) + roughWall * (0.136f * relief
        + 0.063f * tooth);
    let dampness = stoneNoise(stone * vec2f(1.46f, 0.782f));
    var ageing = 1f - (0.129f + 0.169f * dampness) * (1f - smoothstep(45.58f, 47.71f, stone.y));
    let pitting = (1f - smoothstep(0.009f, 0.031f, sizePx)) * roughWall;
    let brow = smoothstep(0.134f, 0.351f, relief + 0.472f * tooth);
    ageing *= 1f - pitting * 0.137f * brow;
    diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.008f, 0.002f, -0.007f) * (course - 0.5f), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (mix(1f, grit, 0.73f * nearness) * tone * ageing
            * (1f - nearness * (0.234f * joint + 0.096f * (1f - margin)))), diffuseColor.w);
    let specularStrength = 1f;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let ax = dpdx(-fragmentIn.vViewPosition);
    let ay = dpdy(-fragmentIn.vViewPosition);
    let tx = cross(ay, normal);
    let ty = cross(normal, ax);
    let area = dot(ax, tx);
    let bump = (tx * dpdx(faceHeight) + ty * dpdy(faceHeight)) * sign(area);
    let delta = bump / vec3(max(abs(area), 0.00001f));
    let tilt = length(delta);
    var rake = 0.26f + 0.74f * smoothstep(0.07f, 0.46f, abs(dot(normal, normalize(fragmentIn.vViewPosition))));
    let sunward = dot(normal, scene.directionalLights[0].direction);
    rake *= mix(0.191f, 1f, smoothstep(-0.063f, 0.376f, sunward));
    normal = normalize(normal - delta * (nearness * rake) / vec3(1f + 0.91f * tilt));
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormalLawn}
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

export const oldArtsPane=`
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
    let eye = normalize(fragmentIn.vViewPosition);
    let facing = clamp(abs(dot(eye, normal)), 0f, 1f);
    var ray = viewToWorldRotation() * reflect(-eye, normal);
    let key = floor(fragmentIn.opening.x * 0.5f);
    let screenBay = step(3.76f, fragmentIn.opening.y);
    let fanlight = step(1.17f, fragmentIn.opening.y) * (1f - screenBay);
    let pane = vec2f(fragmentIn.opening.x - key * 2f, fragmentIn.opening.y - fanlight * 2f - screenBay * 4f);
    let incident = outgoingLight;
    let seed = tenantRandom(vec2f(key, 96.57f));
    let bar = abs(pane - vec2(0.5f));
    let rim = pow(1f - facing, 4.271f);
    ray.y += 0.014f * (pane.y - 0.5f) + 0.008f * (seed - 0.5f);
    let env = min(vec3f(2.672f), paneReflection(ray, 0.007f, fragmentIn.vViewPosition));
    let width = clamp(length(fwidth(pane)), 0.001f, 0.26f);
    let edge = smoothstep(0f, 0.128f, min(0.5f - bar.x, 0.5f - bar.y));
    var height: f32;
    if (seed < 0.259f) {
        height = 0.062f + seed * 1.147f;
    } else {
        height = 0.56f + 0.573f * seed;
    }
    let blind = smoothstep(height - width, height + width, pane.y);
    let cord = 1f - smoothstep(0.003f, 0.008f + width, abs(bar.x - 0.321f));
    let cloth = 0.373f + 0.167f * sin(pane.y * 227f) * (1f - smoothstep(0.003f, 0.033f, width));
    let shade = mix(0.013f + 0.011f * seed, cloth * (0.124f + 0.263f * (1f - seed)) * (1f - 0.491f * cord),
        blind);
    var transmitted = vec3f(0.751f, 0.889f, 0.996f) * shade;
    let amber = vec3f(0.998f, 0.866f, 0.677f);
    transmitted += tenancy(4f, key, vec2f(0f), width) * amber * (0.181f + 0.146f * seed);
    var daylight = env * (0.146f + 0.474f * rim) * vec3f(0.916f, 0.952f, 0.997f);
    let scratch = sin(40.13f * pane.x) * sin(24.12f * pane.y);
    daylight *= 1f + scratch * 0.044f * (1f - smoothstep(0.009f, 0.029f, width));
    outgoingLight = daylight + transmitted * (1f - 0.76f * rim) + outgoingLight * 0.196f;
    outgoingLight *= 0.494f + 0.506f * edge;
    if (fanlight > 0.5f) {
        let lines = abs(fract((vec2(pane.x) + vec2f(-pane.y, pane.y) * 0.59f) * 8f) - vec2(0.5f));
        let leading = 1f - smoothstep(0.021f, 0.039f + width * 3f, min(lines.x, lines.y));
        outgoingLight *= 1f - 0.68f * leading * (1f - smoothstep(0.007f, 0.046f, width));
    }
    if (screenBay > 0.5f) {
        let wire = pane * vec2f(110f, 80f);
        let extent = max(vec2f(0.001f), fwidth(wire));
        let fine = vec2(1f) - smoothstep(vec2f(0.23f), vec2f(0.69f), extent);
        var strand = vec2(1f) - smoothstep(vec2f(0.041f), vec2f(0.123f) + extent * 0.29f,
            abs(fract(wire) - vec2(0.5f)));
        strand = mix(vec2f(0.151f, 0.092f), strand, fine);
        let band = 1f - smoothstep(0.164f, 0.189f, pane.y);
        let vertical = 1f - smoothstep(0.013f, 0.037f + width, abs(fract(pane.x * 5f) - 0.5f));
        let transmittance = (1f - strand.x) * (1f - strand.y) * (1f - 0.56f * vertical);
        let aluminium = incident * 0.691f + env * 0.067f;
        var room = outgoingLight * 0.494f + incident * 0.171f;
        room = mix(room, incident * 1.957f + env * 0.104f, vec3(band));
        outgoingLight = mix(aluminium, room, vec3(transmittance)) * (0.716f + 0.284f * edge);
        let neutral = dot(outgoingLight, vec3f(0.213f, 0.715f, 0.072f));
        outgoingLight = mix(outgoingLight, vec3(neutral), vec3(0.51f));
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const libraryMesh=`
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
    let pitch = fragmentIn.wireUV * vec2f(65.91f, 119.92f);
    let px = clamp(fwidth(pitch), vec2(0.0001f), vec2(1f));
    let width = vec2f(0.146f, 0.281f);
    let fillet = abs(fract(pitch + vec2(0.5f)) - vec2(0.5f));
    var strand = vec2(1f) - smoothstep(width - px * 0.5f, width + px * 0.5f, fillet);
    strand = mix(strand, width * 2f, smoothstep(vec2f(0.351f), vec2f(1f), px));
    let woven = 1f - (1f - strand.x) * (1f - strand.y);
    let angle = pow(1f - abs(dot(normal, normalize(fragmentIn.vViewPosition))), 1.73f);
    let dust = 0.043f * sin(fragmentIn.wireUV.x * 11f + sin(fragmentIn.wireUV.y * 1.291f))
        + 0.034f * sin(fragmentIn.wireUV.x * 31.46f + 0.594f * sin(fragmentIn.wireUV.y * 2.54f));
    let rib = abs(fract(fragmentIn.wireUV.x * 8.91f + 0.5f) - 0.5f);
    let cable = (1f - smoothstep(0.003f, 0.009f + min(0.2f, fwidth(fragmentIn.wireUV.x) * 5f), rib))
        * (1f - smoothstep(0.006f, 0.068f, fwidth(fragmentIn.wireUV.x)));
    let patina = 0.996f + dust - 0.083f * cable;
    let sparkle = 0.16f * angle + 0.053f * abs(normal.y);
    outgoingLight = outgoingLight * patina + diffuseColor.xyz * (sparkle + 0.018f);
    diffuseColor.w = clamp(0.124f + (0.907f - 0.351f * scene.nightLevel) * woven + 0.107f * cable
        + 0.167f * angle, 0.056f, 0.987f);
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const libraryAisle=`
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
    let up = (viewToWorldRotation() * normal).y;
    let result = scene.localHours + 22f;
    let h = result - floor(result / 24f) * 24f + 2f;
    let open = smoothstep(6.35f, 7.82f, h) * (1f - smoothstep(22.4f, 23.55f, h));
    let bounce = diffuseColor.xyz * vec3f(0.182f, 0.19f, 0.196f) * (0.931f + 0.137f * up);
    outgoingLight = outgoingLight * 0.641f + bounce + luminous(bounce * (0.22f + 0.885f * open));
    let carpet = step(384f, fragmentIn.aisleUV.x);
    let tile = fragmentIn.aisleUV * 2f;
    let k = fract(dot(floor(tile), vec2f(0.381f, 0.917f)));
    let seams = min(0.5f - abs(fract(tile.x) - 0.5f), 0.5f - abs(fract(tile.y) - 0.5f));
    let scale = length(fwidth(tile));
    let edge = 1f - smoothstep(0.002f, 0.004f + min(0.17f, scale * 0.324f), seams);
    let nap = 0.934f + 0.136f * fract(sin(dot(floor(fragmentIn.aisleUV * 274f), vec2f(17.78f, 73.68f)))
        * 819.64f);
    var stripeChoice: f32;
    if (k > 0.61f) {
        stripeChoice = tile.x;
    } else {
        stripeChoice = tile.y;
    }
    let stripe = sin(stripeChoice * 104.6f) * 0.026f * (1f - smoothstep(0.007f, 0.049f, scale));
    let tint = 0.942f + 0.126f * k + stripe - 0.16f * edge;
    outgoingLight *= mix(1f, tint * nap, carpet);
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const libraryPane=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.faceDirection}
${Shading.basis}
    let material = BlinnPhongMaterial(diffuseColor.xyz, scene.specular, scene.shininess, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSun}
    RE_Direct_BlinnPhong(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.blinnPhongSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    let eye = normalize(fragmentIn.vViewPosition);
    let guardFacing = clamp(abs(dot(eye, normal)), 0.044f, 1f);
    let R = viewToWorldRotation() * reflect(-eye, normal);
    let angle = pow(1f - guardFacing, 3.46f);
    var capture: vec3f;
    if (fragmentIn.flatPlate > 0.5f) {
        let outward = viewToWorldRotation() * normal;
        let plate = min(vec3f(3.82f), windowView(R, outward, fragmentIn.vViewPosition, 0.0036f));
        capture = plate;
        let coating = paneReflectance(guardFacing, 1.962f);
        diffuseColor.w = 0.134f + 0.866f * coating;
        outgoingLight = outgoingLight * 0.334f + plate * vec3f(0.91f, 0.971f, 0.977f)
            * (coating / diffuseColor.w);
    } else {
        capture = min(vec3f(3.4f), paneReflection(R, 0.0057f, fragmentIn.vViewPosition));
        diffuseColor.w = 0.296f + 0.51f * angle;
        outgoingLight = outgoingLight * 0.448f + capture * (0.287f + 0.374f * angle);
    }
    let N = normalize(viewToWorldRotation() * normal);
    let T = normalize(cross(vec3f(0.00001f, 1f, 0.00002f), N));
    let E = normalize(viewToWorldRotation() * eye);
    let facing = max(0.045f, abs(dot(N, E)));
    let slope = -vec2f(dot(T, E), E.y) / vec2(facing);
    let kind = floor(fragmentIn.readingBay.x / 256f);
    let green = kind >= 2f;
    let ribbon = kind == 1f;
    var H: f32;
    if (ribbon) {
        H = 3.538f;
    } else {
        H = select(3.365f, 3.773f, green);
    }
    let floorNo = floor(fragmentIn.readingBay.y);
    var P = vec2f(fragmentIn.readingBay.x - floor(fragmentIn.readingBay.x / 256f) * 256f,
        fract(fragmentIn.readingBay.y) * H);
    if (ribbon) {
        P.y = 0.626f + P.y * 0.639f;
    }
    let pixel = clamp(fwidth(fragmentIn.readingBay) * vec2f(0.571f, 1.728f), vec2f(0.0006f), vec2f(0.192f));
    let group = libHash(vec2f(floorNo, floor(P.x / 8.436f) + kind * 74f));
    let roomWidth = select(9.193f, 12.516f, green);
    let endX = roomWidth * (step(0f, slope.x) - fract((P.x + 0.042f) / roomWidth));
    let side = abs(endX) / max(0.0002f, abs(slope.x));
    let depth = select(4.791f, 6.181f, green);
    let endY = H * step(0f, slope.y) - P.y;
    let horizontal = abs(endY) / max(0.0002f, abs(slope.y));
    let distanceZ = max(0.01f, min(min(horizontal, depth), side));
    let hit = P + slope * distanceZ;
    let ceiling = step(horizontal, min(side, depth)) * step(0f, slope.y);
    let floorHit = step(horizontal, min(side, depth)) * step(slope.y, 0f);
    let sideHit = step(side, min(horizontal, depth));
    let position = vec2f(hit.x, distanceZ);
    let sx = max(vec2f(0.0016f), min(fwidth(position) * 0.56f, vec2f(0.237f)));
    let ceilingGrid = libLine(fract(position.x / 0.668f) - 0.5f, 0.009f, sx.x)
        + libLine(fract(position.y / 1.172f) - 0.5f, 0.008f, sx.y);
    let p = position - floor(position / vec2f(2.19f, 2.542f)) * vec2f(2.19f, 2.542f) - vec2f(1.095f, 1.271f);
    let libLineResult2 = libLine(p.x, 0.065f, sx.x);
    let light = libLineResult2 * libLine(p.y, 0.917f, sx.y) * ceiling;
    let rail = libLine(p.x, 0.098f, sx.x) * libLine(p.y, 0.964f, sx.y);
    var ceilingColour = vec3f(0.196f, 0.202f, 0.194f) * (1f - 0.35f * rail - 0.107f * ceilingGrid);
    let cove = smoothstep(0.62f, 3.579f, distanceZ);
    ceilingColour *= 0.49f + 0.58f * cove;
    let plane = vec2f(mix(hit.x, distanceZ, sideHit), hit.y);
    let shelf = plane * vec2f(19.46f, 2.983f);
    let px = clamp(fwidth(plane) * 0.556f, vec2(0.001f), vec2(0.361f));
    let edition = libHash(floor(shelf));
    let binder = smoothstep(0.031f, 0.117f, fract(shelf.x)) * step(fract(shelf.y), 0.628f + edition * 0.286f);
    let board = libLine(fract(shelf.y) - 0.939f, 0.049f, px.y * 2.9f);
    let cover = libHash(vec2f(floor(plane.x * 1.083f), floor(shelf.y) + floorNo));
    let bindingValue = mix(vec3f(0.09f, 0.191f, 0.211f), vec3f(0.394f, 0.189f, 0.131f), vec3(edition));
    var titles = mix(vec3f(0.029f, 0.021f, 0.019f), bindingValue * (0.4f + 0.6f * cover), vec3(binder));
    titles = mix(titles, vec3f(0.223f, 0.212f, 0.19f), vec3(board));
    titles = mix(titles, vec3f(0.117f, 0.103f, 0.089f), vec3(smoothstep(0.012f, 0.073f, px.x)));
    var back = mix(titles, vec3f(0.163f, 0.177f, 0.175f), vec3(smoothstep(2.66f, 2.72f, hit.y)));
    if (green) {
        back = mix(back, vec3f(0.089f, 0.14f, 0.151f), vec3(0.926f));
    } else {
        let section = libHash(vec2f(floor(plane.x * 0.199f) + floorNo, floorNo + 16f * sideHit));
        let wall = vec3f(0.133f, 0.157f, 0.16f) * (0.387f + 0.613f * smoothstep(0.36f, 3.62f, distanceZ));
        back = mix(back, wall, vec3(0.192f + 0.714f * step(0.65f, section)));
        let planeValue = plane.x + 0.11f;
        back *= 0.648f + 0.352f * smoothstep(0.07f, 0.692f, abs(planeValue - floor(planeValue / 5.024f) * 5.024f
                - 2.512f));
    }
    var interior = mix(back, ceilingColour, vec3(ceiling));
    interior = mix(interior, vec3f(0.044f, 0.054f, 0.058f), vec3(floorHit));
    interior *= 0.42f + 0.58f * smoothstep(0.62f, 3.25f, distanceZ);
    let result = scene.localHours + 22f;
    let hour = result - floor(result / 24f) * 24f + 2f;
    let opened = smoothstep(6.394f, 7.816f, hour) * (1f - smoothstep(21.597f, 23.23f, hour));
    let use_ = mix(0.046f + 0.271f * step(0.849f, group), 0.811f + 0.189f * group, opened);
    let tint = select(vec3f(0.917f, 0.96f, 0.981f), vec3f(0.604f, 0.919f, 0.853f), vec3(green));
    let lamp = mix(vec3f(1f, 0.791f, 0.625f), vec3f(0.818f, 0.927f, 1f), vec3(group));
    let emitted = lamp * use_ * (interior * 0.627f + vec3(light * 1.183f));
    var roomColour = interior * (0.271f + 0.313f * group) + emitted * 0.412f + luminous(emitted);
    if (ribbon) {
        let drop = 0.261f + 0.769f * libHash(vec2f(floor(P.x / 2.086f), floorNo));
        let shade = smoothstep(drop - 0.021f, drop + 0.021f, P.y / H) * step(0.621f, group);
        let fold = 1f - 0.137f * libLine(fract(P.y * 19f) - 0.5f, 0.154f, pixel.y * 16f);
        let luminousResult = luminous(lamp * 0.111f * use_);
        roomColour = mix(roomColour, (vec3f(0.102f, 0.096f, 0.083f) + luminousResult) * fold, vec3(shade));
    }
    let falloff = 0.61f + 0.39f * smoothstep(0.052f, 0.411f, facing);
    let glass = capture * (0.166f + 0.526f * angle) * tint;
    outgoingLight = outgoingLight * (0.089f - 0.027f * angle) + glass + roomColour * tint * falloff * (0.531f
        + 0.317f * scene.nightLevel) * (1f - 0.83f * angle);
    diffuseColor.w = 1f;
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, 1f);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const theatreNeon=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    diffuseColor *= fragmentIn.vColor;
    let p = fragmentIn.surfacePoint;
    let value = relief(p);
    let d = abs(value - 0.56f) / 7.32f;
    let pixel = max(0.0007f, length(fwidth(p)) * 0.49f);
    let gate = smoothstep(0.043f, 0.141f, min(p.y, 2.899f - p.y));
    let band = 1f - smoothstep(0.013f - pixel, 0.013f + pixel, d);
    let hot = 1f - smoothstep(0.005f - pixel, 0.005f + pixel, d);
    let glow = exp(-17f * d);
    let fade = 0.014f / max(0.014f, pixel);
    let spot = 0.326f * gate + 0.674f;
    let seam = smoothstep(0.005f, 0.025f, min(fract(p.x * 0.735f), 1f - fract(p.x * 0.735f)));
    let core = vec3f(0.966f, 0.224f, 0.032f) * hot + vec3f(1.32f, 0.009f, 0.003f) * band;
    let amber = vec3f(0.287f, 0.012f, 0.003f) * glow;
    let light = (amber + core * fade + vec3f(1f, 0.061f, 0.007f) * (0.108f * (1f - fade))) * gate;
    let outgoingLight = diffuseColor.xyz * 0.158f * seam * spot + light + luminous(light * 0.789f);
    fragmentColor = vec4f(outgoingLight, 1f);
    if (scene.nightLevel > 0.024f) {
        fragmentColor.w = 0.625f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const facultyInterior=`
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
    let bounce = diffuseColor.xyz * vec3f(0.252f, 0.229f, 0.201f);
    let hours = smoothstep(5.62f, 6.92f, scene.localHours) * (1f - smoothstep(21.17f, 22.36f, scene.localHours));
    let ceiling = clamp((viewToWorldRotation() * normal).y, 0f, 1f);
    let gain = 0.763f + 0.395f * ceiling;
    let luminousResult = luminous(bounce * (0.095f + 0.546f * hours));
    outgoingLight += (bounce * (1f - scene.nightLevel) + luminousResult) * gain;
    fragmentColor = vec4f(outgoingLight, 1f);
    if (scene.nightLevel > 0.024f) {
        fragmentColor.w = 0.625f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const hiwaSteel=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.faceDirection}
${Shading.basis}
    let material = BlinnPhongMaterial(diffuseColor.xyz, scene.specular, scene.shininess, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSun}
    RE_Direct_BlinnPhong(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.blinnPhongSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    let eye = normalize(fragmentIn.vViewPosition);
    let guardFacing = clamp(abs(dot(eye, normal)), 0.044f, 1f);
    let R = viewToWorldRotation() * reflect(-eye, normal);
    let angle = pow(1f - guardFacing, 3.46f);
    var capture: vec3f;
    if (fragmentIn.flatPlate > 0.5f) {
        let outward = viewToWorldRotation() * normal;
        let plate = min(vec3f(3.82f), windowView(R, outward, fragmentIn.vViewPosition, 0.0036f));
        capture = plate;
        let coating = paneReflectance(guardFacing, 1.962f);
        diffuseColor.w = 0.134f + 0.866f * coating;
        outgoingLight = outgoingLight * 0.334f + plate * vec3f(0.91f, 0.971f, 0.977f)
            * (coating / diffuseColor.w);
    } else {
        capture = min(vec3f(3.4f), paneReflection(R, 0.0057f, fragmentIn.vViewPosition));
        diffuseColor.w = 0.296f + 0.51f * angle;
        outgoingLight = outgoingLight * 0.448f + capture * (0.287f + 0.374f * angle);
    }
    let p = fragmentIn.sheetUV;
    let d = max(0.001f, length(fwidth(p)));
    let roller = brushed(p * vec2f(6.37f, 0.684f));
    let fold = brushed(p * vec2f(29.443f, 1.23f));
    let satin = brushed(p * vec2f(277.39f, 0.939f)) * (1f - smoothstep(0.001f, 0.092f, d));
    let streak = roller * 0.073f + fold * 0.064f + satin * 0.198f;
    let panel = vec2f(1.296f, 2.003f);
    let joint = min(fract(p / panel), vec2(1f) - fract(p / panel)) * panel;
    let join = smoothstep(0.006f - min(0.097f, d * 0.63f), 0.006f + min(0.097f, d * 0.63f),
        min(joint.x, joint.y));
    let hairline = mix(0.596f + 0.404f * join, 0.992f, smoothstep(0.066f, 0.412f, d));
    let milled = 0.987f + streak + 0.07f * metalGrain(floor(p / panel));
    let eyeWorld = normalize(viewToWorldRotation() * eye);
    let faceWorld = normalize(viewToWorldRotation() * normal);
    let up = vec3f(0f, 1f, 0f);
    let warped = normalize(faceWorld + up * (0.084f * roller + 0.021f * fold) + cross(faceWorld,
            up) * (0.074f * fold));
    let direction = reflect(-eyeWorld, warped);
    let diffuseMirror = min(vec3f(1.531f), paneReflection(direction, 0.35f, fragmentIn.vViewPosition));
    let coat = mix(diffuseMirror, capture, vec3(0.127f + 0.249f * angle));
    let patina = mix(vec3f(1f), vec3f(0.972f, 0.988f, 1.026f), vec3(0.74f + 0.07f * roller));
    let base = diffuseColor.xyz;
    let mask = mix(vec3f(0.448f), base, vec3(0.642f));
    outgoingLight = (outgoingLight * 0.876f + mask * (coat * 0.316f + base * 0.024f)) * milled * hairline
        * patina;
    diffuseColor.w = 1f;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const governmentBoards=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let wall = vec2f(fragmentIn.housePlank.x - floor(fragmentIn.housePlank.x / 128f) * 128f - 64f,
        fragmentIn.housePlank.y);
    let typeValue = floor(fragmentIn.housePlank.x / 128f);
    let lap = step(0.5f, typeValue);
    let dressed = 1f - step(1.5f, typeValue);
    let pitch = mix(0.3981f, 0.1724f, lap);
    let side = wall.y / pitch + 0.027f;
    let board = floor(side);
    let crossGrain = fract(side) * pitch;
    let seam = min(crossGrain, pitch - crossGrain);
    let pixel = max(vec2f(0.0001f), fwidth(wall));
    let aa = pixel.y * 0.63f;
    let seed = paintKey(vec2f(board, 23.5f));
    let bevel = 1f - smoothstep(0.002f - aa, 0.012f + aa, seam);
    let lip = 1f - smoothstep(0.003f - aa, 0.011f + aa, abs(crossGrain - 0.015f));
    let low = 1f - smoothstep(0.038f, 0.17f, pixel.y);
    let broad = paintStain(wall * vec2f(0.31f, 0.67f));
    let swirls = paintStain(wall * vec2f(0.854f, 18.4f));
    let pores = paintStain(wall * vec2f(7.71f, 117.2f));
    let grain = (0.028f * swirls + 0.023f * pores - 0.026f) * (1f - smoothstep(0.006f, 0.067f, pixel.y));
    let cut = 1f + low * dressed * (0.027f * (seed - 0.5f) - bevel * 0.343f + lip * 0.082f);
    let grime = paintStain(wall * vec2f(22f, 1.811f)) * (1f - smoothstep(-0.112f, 0.512f, wall.y));
    diffuseColor = vec4f(diffuseColor.xyz * (cut * (0.967f + 0.055f * broad + grain - 0.077f * grime)),
        diffuseColor.w);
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
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const glennPane=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.faceDirection}
${Shading.basis}
    let material = BlinnPhongMaterial(diffuseColor.xyz, scene.specular, scene.shininess, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSun}
    RE_Direct_BlinnPhong(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.blinnPhongSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    let eye = normalize(fragmentIn.vViewPosition);
    let guardFacing = clamp(abs(dot(eye, normal)), 0.044f, 1f);
    let R = viewToWorldRotation() * reflect(-eye, normal);
    let angle = pow(1f - guardFacing, 3.46f);
    var capture: vec3f;
    if (fragmentIn.flatPlate > 0.5f) {
        let outward = viewToWorldRotation() * normal;
        let plate = min(vec3f(3.82f), windowView(R, outward, fragmentIn.vViewPosition, 0.0036f));
        capture = plate;
        let coating = paneReflectance(guardFacing, 1.962f);
        diffuseColor.w = 0.134f + 0.866f * coating;
        outgoingLight = outgoingLight * 0.334f + plate * vec3f(0.91f, 0.971f, 0.977f)
            * (coating / diffuseColor.w);
    } else {
        capture = min(vec3f(3.4f), paneReflection(R, 0.0057f, fragmentIn.vViewPosition));
        diffuseColor.w = 0.296f + 0.51f * angle;
        outgoingLight = outgoingLight * 0.448f + capture * (0.287f + 0.374f * angle);
    }
    let bay = vec2f(fragmentIn.glennUV.x, fragmentIn.glennUV.y);
    let px = clamp(fwidth(bay) * 0.54f, vec2(0.00041f), vec2(0.23f));
    let floorId = floor(bay.y);
    let indoor = floorId >= 140f;
    let lowLevel = (floorId >= 110f && floorId < 112f) || indoor;
    var reflected: vec3f;
    if (indoor) {
        reflected = capture * 0.081f + vec3f(0.163f, 0.14f, 0.115f);
    } else {
        reflected = capture;
    }
    let group = glennHash(vec2f(floor(bay.x * 0.25f), floorId));
    let block = glennHash(vec2f(floor(bay.x * 0.125f), floorId + 3.37f));
    let point = fract(bay * vec2f(0.25f, 1f)) * vec2f(6.06f, 3.87f);
    let N = normalize(viewToWorldRotation() * normal);
    let S = normalize(cross(vec3f(0f, 1f, 0f), N));
    let E = normalize(viewToWorldRotation() * eye);
    let slope = -vec2f(dot(E, S), E.y) / vec2(max(0.068f, abs(dot(E, N))));
    let limit = mix(vec2f(0f), vec2f(6.06f, 3.23f), step(vec2f(0f), slope));
    let range = (limit - point) / (slope + mix(vec2f(-0.0001f), vec2f(0.0001f), step(vec2f(0f), slope)));
    let depth = max(0f, min(6.8f, min(range.x, range.y)));
    let hit = point + slope * depth;
    let ceiling = step(range.y, depth) * step(0f, slope.y);
    let floorHit = step(range.y, depth) * (1f - ceiling);
    let uv = vec2f(hit.x, depth);
    let footprint = clamp(fwidth(uv) * 0.583f, vec2(0.001f), vec2(0.35f));
    let grid = uv - floor(uv / vec2f(1.212f, 1.147f)) * vec2f(1.212f, 1.147f);
    let glennBarResult = glennBar(grid.x - 0.606f, 0.012f, footprint.x);
    let seams = max(glennBarResult, glennBar(grid.y - 0.574f, 0.01f, footprint.y));
    let small = glennBar(hit.x - floor(hit.x / 3.03f) * 3.03f - 1.515f, 0.142f, footprint.x);
    let strip = glennBar(depth - floor(depth / 2.294f) * 2.294f - 1.147f, 0.73f, footprint.y);
    var lamp = ceiling * small * strip;
    let shade = (0.56f + 0.44f * group) * (0.43f + 0.57f * smoothstep(0.42f, 3.76f, depth));
    var tint = mix(vec3f(0.965f, 0.866f, 0.693f), vec3f(0.782f, 0.895f, 1f), vec3(0.35f + 0.65f * group));
    let panels = mix(0.24f, 0.82f, step(0.28f, block));
    var walls = mix(vec3f(0.092f, 0.119f, 0.133f), vec3f(0.265f, 0.259f, 0.229f), vec3(panels));
    let glassDoor = step(0.19f, abs(hit.x - 3.03f)) * step(hit.y, 2.22f);
    walls *= mix(1f, 0.27f, glassDoor * step(6.76f, depth));
    var room = mix(walls, vec3f(0.342f, 0.338f, 0.319f) * (1f - 0.29f * seams), vec3(ceiling));
    room = mix(room, vec3f(0.067f, 0.073f, 0.071f), vec3(floorHit));
    let down = select(1f, 0.173f, lowLevel) * step(0.69f, group) * smoothstep(0.217f + 0.64f * block,
        0.232f + 0.64f * block, fract(bay.y));
    let slat = glennBar(fract(bay.y * 36f) - 0.5f, 0.146f, clamp(px.y * 36f, 0.02f, 0.41f));
    room = mix(room, vec3f(0.277f, 0.27f, 0.258f) * (1f - 0.137f * slat), vec3(down)) * shade;
    lamp *= 1f - down;
    let result = scene.localHours + 22f;
    let hour = result - floor(result / 24f) * 24f + 2f;
    let used = smoothstep(6.38f, 8.7f, hour) * (1f - smoothstep(20.07f, 23.53f, hour));
    var on = mix(0.021f + 0.182f * step(0.89f, group), 0.072f + 1.089f * step(0.257f, group), used);
    if (lowLevel) {
        let opened = smoothstep(5.92f, 7.68f, hour) * (1f - smoothstep(21.46f, 23.54f, hour));
        on = max(on, 0.124f + (1.817f + 1.135f * group) * opened);
        tint = mix(tint, vec3f(0.992f, 0.987f, 0.876f), vec3(0.575f));
    }
    if (indoor) {
        tint = vec3f(1f, 0.86f, 0.72f);
        on = max(on, 0.187f + 1.52f * used);
    }
    let lum = tint * on * (room * 0.742f + vec3(lamp * 1.362f));
    let inside = room * 0.41f + lum * 0.189f + luminous(lum);
    let flatGlass = vec3f(0.827f, 0.948f, 1f) * reflected * (0.183f + 0.43f * angle);
    let rail = glennBar(fract(bay.y) - 0.895f, 0.098f, px.y);
    let spandrel = outgoingLight * 0.116f + reflected * vec3f(0.138f, 0.179f, 0.187f);
    let vertical = glennBar(min(fract(bay.x), 1f - fract(bay.x)), 0.008f, px.x);
    let gasket = glennBar(fract(bay.y) - 0.79f, 0.009f, px.y);
    let glazed = outgoingLight * 0.051f + flatGlass + inside * select(0.702f, 1.201f, lowLevel) * (1f - angle);
    outgoingLight = mix(glazed, spandrel, vec3(rail));
    outgoingLight = mix(outgoingLight, outgoingLight * 0.117f + reflected * 0.083f, vec3(max(vertical, gasket)));
    diffuseColor.w = 1f;
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition,
        select(0f, 1f, fragmentIn.glennUV.y < 140f));
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const glennScreenBack=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColourPaua}
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSun}
    RE_Direct_BlinnPhong(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.blinnPhongSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    let eye = normalize(fragmentIn.vViewPosition);
    let guardFacing = clamp(abs(dot(eye, normal)), 0.044f, 1f);
    let R = viewToWorldRotation() * reflect(-eye, normal);
    let angle = pow(1f - guardFacing, 3.46f);
    var capture: vec3f;
    if (fragmentIn.flatPlate > 0.5f) {
        let outward = viewToWorldRotation() * normal;
        let plate = min(vec3f(3.82f), windowView(R, outward, fragmentIn.vViewPosition, 0.0036f));
        capture = plate;
        let coating = paneReflectance(guardFacing, 1.962f);
        diffuseColor.w = 0.134f + 0.866f * coating;
        outgoingLight = outgoingLight * 0.334f + plate * vec3f(0.91f, 0.971f, 0.977f)
            * (coating / diffuseColor.w);
    } else {
        capture = min(vec3f(3.4f), paneReflection(R, 0.0057f, fragmentIn.vViewPosition));
        diffuseColor.w = 0.296f + 0.51f * angle;
        outgoingLight = outgoingLight * 0.448f + capture * (0.287f + 0.374f * angle);
    }
    let px = clamp(fwidth(fragmentIn.glennUV) * 0.54f, vec2(0.00067f), vec2(0.32f));
    let p = fract(fragmentIn.glennUV);
    let clampRail = glennBar(min(p.x, 1f - p.x), 0.012f, px.x);
    let lip = glennBar(min(p.y, 1f - p.y), 0.024f, px.y);
    let foil = 0.56f + 0.44f * cos(p.y * 546.637f) * (1f - smoothstep(0.0004f, 0.0058f, px.y));
    let frame = max(clampRail, lip);
    let metalBand = fragmentIn.glennUV.y >= 4f;
    let clearFin = fragmentIn.glennUV.y >= 2f && !metalBand;
    let tint = vec3f(0.811f, 0.942f, 0.994f);
    let reflectance = capture * tint * (0.498f + 0.481f * angle);
    var scatter = outgoingLight * 0.33f + reflectance + tint * (0.076f * foil);
    if (metalBand) {
        scatter += outgoingLight * 0.126f + vec3f(0.051f, 0.054f, 0.057f) * foil;
    }
    outgoingLight = mix(scatter, outgoingLight * 0.43f + capture * 0.146f, vec3(frame));
    var pigment: f32;
    if (metalBand) {
        pigment = 0.572f;
    } else {
        pigment = select(0.288f, 0.105f, clearFin);
    }
    diffuseColor.w = clamp(pigment + 0.136f * foil + 0.282f * angle + 0.451f * frame, 0.141f, 0.981f);
    let E = viewToWorldRotation() * eye;
    let dv = dot(E.xz, vec2f(-0.718053f, 0.696016f));
    let pitch = select(0f, 0.481f, fragmentIn.glennUV.y < 59.61f);
    let crossfall = E.y - pitch * dv;
    let denom = 0.476f * select(1f, -1f, crossfall < 0f) * max(abs(crossfall), 0.002f);
    let phase = fragmentIn.glennUV.y + 0.088f * dv / denom;
    let width = min(1f, (0.196f * abs(E.y) + 0.085f * abs(dv)) / abs(denom));
    let footprint = clamp(fwidth(phase), 0.00032f, 6f);
    let lo = phase + 0.5f * (width - footprint);
    let glennAreaResult = glennArea(lo + footprint, width);
    let glennAreaResult2 = glennArea(lo, width);
    let fraction = (glennAreaResult - glennAreaResult2) / footprint;
    if (fragmentIn.glennUV.y >= 24f) {
        let louvre = outgoingLight * 0.542f + capture * 0.161f;
        let roofGlass = outgoingLight * 0.216f + capture * 0.362f;
        let a = mix(0.241f + 0.41f * angle, 1f, fraction);
        outgoingLight = mix(roofGlass, louvre, vec3(fraction / a));
        diffuseColor.w = a;
    }
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const glennScreen=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColourPaua}
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSun}
    RE_Direct_BlinnPhong(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.blinnPhongSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    let eye = normalize(fragmentIn.vViewPosition);
    let guardFacing = clamp(abs(dot(eye, normal)), 0.044f, 1f);
    let R = viewToWorldRotation() * reflect(-eye, normal);
    let angle = pow(1f - guardFacing, 3.46f);
    var capture: vec3f;
    if (fragmentIn.flatPlate > 0.5f) {
        let outward = viewToWorldRotation() * normal;
        let plate = min(vec3f(3.82f), windowView(R, outward, fragmentIn.vViewPosition, 0.0036f));
        capture = plate;
        let coating = paneReflectance(guardFacing, 1.962f);
        diffuseColor.w = 0.134f + 0.866f * coating;
        outgoingLight = outgoingLight * 0.334f + plate * vec3f(0.91f, 0.971f, 0.977f)
            * (coating / diffuseColor.w);
    } else {
        capture = min(vec3f(3.4f), paneReflection(R, 0.0057f, fragmentIn.vViewPosition));
        diffuseColor.w = 0.296f + 0.51f * angle;
        outgoingLight = outgoingLight * 0.448f + capture * (0.287f + 0.374f * angle);
    }
    let px = clamp(fwidth(fragmentIn.glennUV) * 0.54f, vec2(0.00067f), vec2(0.32f));
    let p = fract(fragmentIn.glennUV);
    let clampRail = glennBar(min(p.x, 1f - p.x), 0.012f, px.x);
    let lip = glennBar(min(p.y, 1f - p.y), 0.024f, px.y);
    let foil = 0.56f + 0.44f * cos(p.y * 546.637f) * (1f - smoothstep(0.0004f, 0.0058f, px.y));
    let frame = max(clampRail, lip);
    let metalBand = fragmentIn.glennUV.y >= 4f;
    let clearFin = fragmentIn.glennUV.y >= 2f && !metalBand;
    let tint = vec3f(0.811f, 0.942f, 0.994f);
    let reflectance = capture * tint * (0.498f + 0.481f * angle);
    var scatter = outgoingLight * 0.33f + reflectance + tint * (0.076f * foil);
    if (metalBand) {
        scatter += outgoingLight * 0.126f + vec3f(0.051f, 0.054f, 0.057f) * foil;
    }
    outgoingLight = mix(scatter, outgoingLight * 0.43f + capture * 0.146f, vec3(frame));
    var pigment: f32;
    if (metalBand) {
        pigment = 0.572f;
    } else {
        pigment = select(0.288f, 0.105f, clearFin);
    }
    diffuseColor.w = clamp(pigment + 0.136f * foil + 0.282f * angle + 0.451f * frame, 0.141f, 0.981f);
    let E = viewToWorldRotation() * eye;
    let dv = dot(E.xz, vec2f(-0.718053f, 0.696016f));
    let pitch = select(0f, 0.481f, fragmentIn.glennUV.y < 59.61f);
    let crossfall = E.y - pitch * dv;
    let denom = 0.476f * select(1f, -1f, crossfall < 0f) * max(abs(crossfall), 0.002f);
    let phase = fragmentIn.glennUV.y + 0.088f * dv / denom;
    let width = min(1f, (0.196f * abs(E.y) + 0.085f * abs(dv)) / abs(denom));
    let footprint = clamp(fwidth(phase), 0.00032f, 6f);
    let lo = phase + 0.5f * (width - footprint);
    let glennAreaResult = glennArea(lo + footprint, width);
    let glennAreaResult2 = glennArea(lo, width);
    let fraction = (glennAreaResult - glennAreaResult2) / footprint;
    if (fragmentIn.glennUV.y >= 24f) {
        let louvre = outgoingLight * 0.542f + capture * 0.161f;
        let roofGlass = outgoingLight * 0.216f + capture * 0.362f;
        let a = mix(0.241f + 0.41f * angle, 1f, fraction);
        outgoingLight = mix(roofGlass, louvre, vec3(fraction / a));
        diffuseColor.w = a;
    }
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, 1f);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const melville=`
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
    let sight = viewToWorldRotation() * fragmentIn.vViewPosition;
    let anchor = vec3f(1959.7509f, -55.54f, -164.35579f);
    let p = roomAxis(scene.cameraPosition - sight - anchor);
    let n = roomAxis(viewToWorldRotation() * normal);
    let ray = roomAxis(-normalize(sight));
    var paperChoice: vec2f;
    if (abs(n.y) > 0.67f) {
        paperChoice = p.xz;
    } else {
        var choice: f32;
        if (abs(n.z) > 0.71f) {
            choice = p.x;
        } else {
            choice = p.z;
        }
        paperChoice = vec2f(choice, p.y);
    }
    let paper = paperChoice;
    let px = max(length(dpdx(paper)), length(dpdy(paper)));
    let hallHashResult = hallHash(floor(paper * 232f));
    let grit = (hallHashResult - 0.5f) * (1f - smoothstep(0.0028f, 0.013f, px));
    var wear = 0.987f + 0.055f * grit;
    var contact = 1f;
    if (fragmentIn.hallFinish == 4f) {
        let t = paper.x;
        let piece = floor(t / 0.037f);
        let edge = hallBand(t, 0.037f, 0.0024f);
        let grain = 0.031f * hallHash(floor(paper * vec2f(375f, 6f)));
        wear = 0.928f + 0.117f * hallHash(vec2f(piece, 0.261f)) + grain - 0.649f * edge;
        wear = mix(wear, 0.931f, smoothstep(0.014f, 0.073f, px));
        contact = 1f - 0.288f * exp(-9.2f * max(0f, p.y - 12.842f));
    } else {
        if (abs(p.y - 12.844f) < 0.017f && n.y > 0.714f) {
            contact = floorContact(p.xz);
            if (fragmentIn.hallFinish == 5f) {
                let q = p.xz + vec2f(17.094f, 0.03f);
                let hallBandResult = hallBand(q.x, 0.764f, 0.00191f);
                let grout = max(hallBandResult, hallBand(q.y, 0.764f, 0.00191f));
                wear *= 0.939f + 0.082f * hallHash(floor(q / vec2(0.764f))) - 0.43f * grout;
            } else {
                wear += 0.128f * grit;
            }
        } else {
            if (fragmentIn.hallFinish == 3f) {
                let height = min(abs(p.y - 12.844f), abs(p.y - 16.218f));
                contact *= 1f - 0.179f * exp(-11f * height);
            }
        }
    }
    let light = melvilleLight(p, n, ray);
    let incident = light * diffuseColor.xyz / max(scene.sceneGrade, vec3f(0.012f));
    outgoingLight = (outgoingLight + incident * 1.317f) * contact * wear;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.6171875f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const subwayDeck=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoatMitFloor}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    diffuseColor *= fragmentIn.vColor;
    let P = fragmentIn.platformUV;
    let d = P.y;
    let u = P.x;
    let chip = textureSample(mapMap, mapSampler, vec2f(u * 0.93f, d * 1.27f)).xyz;
    let tint = textureSample(mapMap, mapSampler, vec2f(u * 0.096f, d * 0.27f)).xyz;
    let baseGrain = dot(chip, vec3f(0.16f, 0.58f, 0.26f));
    let fleck = smoothstep(0.39f, 0.68f, baseGrain) - smoothstep(0.73f, 0.821f, baseGrain);
    let seams = abs(fract(P / vec2f(1.226f, 0.613f) + vec2(0.5f)) - vec2(0.5f)) * vec2f(1.226f, 0.613f);
    let stripeResult = stripe(seams.x, 0.0023f);
    let grout = max(stripeResult, stripe(seams.y, 0.0023f));
    var stone = vec3f(0.635f, 0.612f, 0.566f) * (0.737f + 0.291f * baseGrain + 0.23f * tint.y);
    stone = mix(stone, vec3f(0.124f, 0.133f, 0.141f) * (0.917f + 0.26f * baseGrain),
        vec3(stripe(d - 0.196f, 0.202f)));
    stone = mix(stone, vec3f(0.977f, 0.634f, 0.026f), vec3(stripe(d - 0.463f, 0.073f)));
    let grid = vec2f(u, d - 0.549f) / vec2(0.048f);
    let lens = length(fract(grid) - vec2(0.5f));
    let fade = smoothstep(0.093f, 0.89f, length(fwidth(grid)));
    let pin = mix(1f - smoothstep(0.24f, 0.337f, lens), 0.286f, fade) * stripe(d - 0.746f, 0.192f);
    stone = mix(stone, vec3f(0.217f, 0.237f, 0.243f), vec3(pin * 0.805f));
    diffuseColor = vec4f(stone * (1f - grout * 0.378f + 0.081f * fleck), diffuseColor.w);
${Shading.basisLawn}
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale, mapN.z);
    normal = normalize(tbn * mapN);
    if (!(dot(normal, normal) > 0.01f)) {
        if (dot(nonPerturbedNormal, nonPerturbedNormal) > 0.01f) {
            normal = nonPerturbedNormal;
        } else {
            normal = scene.viewMatrix[1].xyz;
        }
    }
    let railN = viewToWorldRotation() * normal;
    let railEye = viewToWorldRotation() * normalize(fragmentIn.vViewPosition);
    let pos = scene.cameraPosition - viewToWorldRotation() * fragmentIn.vViewPosition;
    var response = stationShade(pos, railN, railEye, diffuseColor.xyz);
    let ray = reflect(-railEye, railN);
    let spec = pow(max(0f, dot(ray, vec3f(0.13483372f, 0.953467f, -0.26966745f))), 32f);
    response += vec3f(0.033f, 0.031f, 0.026f) * spec;
    let grad = dpdx(-fragmentIn.vViewPosition) * dpdy(P).y - dpdy(-fragmentIn.vViewPosition) * dpdx(P).y;
    let U = grad * inverseSqrt(max(0.000000000000001f, dot(grad, grad))) * sign(dpdx(P).x * dpdy(P).y
        - dpdx(P).y * dpdy(P).x);
    let R = reflect(-normalize(fragmentIn.vViewPosition), normal);
    let reflected = P.x + dot(U, R) * 5.12f / max(0.073f, ray.y);
    let glare = pow(max(0f, 0.5f + 0.5f * cos(reflected * 1.01345f)), 6f);
    let distanceFade = 1f - smoothstep(11f, 42f, length(fragmentIn.vViewPosition));
    let wash = vec3f(0.222f, 0.219f, 0.216f) * (0.36f + 0.64f * glare);
    response *= 0.983f + 0.076f * cos(P.x * 1.053f);
    response += wash * distanceFade * (0.034f + 0.038f * pow(1f - railEye.y, 2f));
    let outgoingLight = response / max(scene.sceneGrade, vec3f(0.012f));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = select(0.6171875f, 0.27734375f, d > 0.972f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const mitFloor=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoatMitFloor}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    diffuseColor *= fragmentIn.vColor;
    let P = fragmentIn.platformUV;
    let d = P.y;
    let u = P.x;
    let chip = textureSample(mapMap, mapSampler, vec2f(u * 0.93f, d * 1.27f)).xyz;
    let tint = textureSample(mapMap, mapSampler, vec2f(u * 0.096f, d * 0.27f)).xyz;
    let baseGrain = dot(chip, vec3f(0.16f, 0.58f, 0.26f));
    let fleck = smoothstep(0.39f, 0.68f, baseGrain) - smoothstep(0.73f, 0.821f, baseGrain);
    let seams = abs(fract(P / vec2f(1.226f, 0.613f) + vec2(0.5f)) - vec2(0.5f)) * vec2f(1.226f, 0.613f);
    let stripeResult = stripe(seams.x, 0.0023f);
    let grout = max(stripeResult, stripe(seams.y, 0.0023f));
    var stone = vec3f(0.194f, 0.211f, 0.221f) * (0.791f + 0.393f * baseGrain + 0.248f * tint.z);
    stone = mix(stone, vec3f(0.736f, 0.747f, 0.739f) * (0.88f + 0.192f * baseGrain),
        vec3(stripe(d - 0.174f, 0.181f)));
    let grid = vec2f(u, d - 0.373f) / vec2(0.05f);
    let lens = length(fract(grid) - vec2(0.5f));
    let fade = smoothstep(0.071f, 0.831f, length(fwidth(grid)));
    let aa = clamp(length(fwidth(grid)) * 0.384f, 0.027f, 0.431f);
    let rim = 1f - smoothstep(0.319f - aa, 0.342f + aa, lens);
    let pin = 1f - smoothstep(0.248f - aa, 0.281f + aa, lens);
    let studs = mix(0.6f * rim + 0.4f * pin, 0.318f, fade);
    var gold = vec3f(0.927f, 0.565f, 0.056f) * (0.895f + 0.14f * baseGrain);
    gold *= 0.771f + 0.263f * studs - 0.231f * (rim - pin) * (1f - fade);
    stone = mix(stone, gold, vec3(stripe(d - 0.674f, 0.3f)));
    diffuseColor = vec4f(stone * (1f - grout * 0.378f + 0.081f * fleck), diffuseColor.w);
${Shading.basisLawn}
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale, mapN.z);
    normal = normalize(tbn * mapN);
    if (!(dot(normal, normal) > 0.01f)) {
        if (dot(nonPerturbedNormal, nonPerturbedNormal) > 0.01f) {
            normal = nonPerturbedNormal;
        } else {
            normal = scene.viewMatrix[1].xyz;
        }
    }
    let railN = viewToWorldRotation() * normal;
    let railEye = viewToWorldRotation() * normalize(fragmentIn.vViewPosition);
    let pos = scene.cameraPosition - viewToWorldRotation() * fragmentIn.vViewPosition;
    var response = stationShade(pos, railN, railEye, diffuseColor.xyz);
    let ray = reflect(-railEye, railN);
    let spec = pow(max(0f, dot(ray, vec3f(0.13483372f, 0.953467f, -0.26966745f))), 32f);
    response += vec3f(0.033f, 0.031f, 0.026f) * spec;
    let grad = dpdx(-fragmentIn.vViewPosition) * dpdy(P).y - dpdy(-fragmentIn.vViewPosition) * dpdx(P).y;
    let U = grad * inverseSqrt(max(0.000000000000001f, dot(grad, grad))) * sign(dpdx(P).x * dpdy(P).y
        - dpdx(P).y * dpdy(P).x);
    let R = reflect(-normalize(fragmentIn.vViewPosition), normal);
    let reflected = P.x + dot(U, R) * 5.12f / max(0.073f, ray.y);
    let glare = pow(max(0f, 0.5f + 0.5f * cos(reflected * 1.01345f)), 6f);
    let distanceFade = 1f - smoothstep(11f, 42f, length(fragmentIn.vViewPosition));
    let wash = vec3f(0.222f, 0.219f, 0.216f) * (0.36f + 0.64f * glare);
    response *= 0.983f + 0.076f * cos(P.x * 1.053f);
    response += wash * distanceFade * (0.034f + 0.038f * pow(1f - railEye.y, 2f));
    let outgoingLight = response / max(scene.sceneGrade, vec3f(0.012f));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = select(0.6171875f, 0.27734375f, d > 0.972f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const britomartDeck=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoatMitFloor}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    diffuseColor *= fragmentIn.vColor;
    let P = fragmentIn.platformUV;
    let d = P.y;
    let u = P.x;
    let chip = textureSample(mapMap, mapSampler, vec2f(u * 0.93f, d * 1.27f)).xyz;
    let tint = textureSample(mapMap, mapSampler, vec2f(u * 0.096f, d * 0.27f)).xyz;
    let baseGrain = dot(chip, vec3f(0.16f, 0.58f, 0.26f));
    let fleck = smoothstep(0.39f, 0.68f, baseGrain) - smoothstep(0.73f, 0.821f, baseGrain);
    let seams = abs(fract(P / vec2f(1.226f, 0.613f) + vec2(0.5f)) - vec2(0.5f)) * vec2f(1.226f, 0.613f);
    let stripeResult = stripe(seams.x, 0.0023f);
    let grout = max(stripeResult, stripe(seams.y, 0.0023f));
    var stone = vec3f(0.264f, 0.234f, 0.217f) * (0.61f + 0.74f * baseGrain + 0.21f * tint.z);
    let border = stripe(d - 0.304f, 0.298f);
    stone = mix(stone, vec3f(0.056f, 0.058f, 0.062f) * (0.87f + 0.26f * tint.y), vec3(border));
    stone = mix(stone, vec3f(0.907f, 0.456f, 0.021f), vec3(stripe(d - 0.41f, 0.132f)));
    let grid = vec2f(u, d - 0.552f) / vec2(0.047f);
    let lens = length(fract(grid) - vec2(0.5f));
    let fade = smoothstep(0.09f, 0.72f, length(fwidth(grid)));
    let pin = mix(1f - smoothstep(0.27f, 0.358f, lens), 0.319f, fade) * stripe(d - 0.767f, 0.19f);
    stone = mix(stone, vec3f(0.671f, 0.663f, 0.593f), vec3(pin * 0.895f));
    diffuseColor = vec4f(stone * (1f - grout * 0.378f + 0.081f * fleck), diffuseColor.w);
${Shading.basisLawn}
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale, mapN.z);
    normal = normalize(tbn * mapN);
    if (!(dot(normal, normal) > 0.01f)) {
        if (dot(nonPerturbedNormal, nonPerturbedNormal) > 0.01f) {
            normal = nonPerturbedNormal;
        } else {
            normal = scene.viewMatrix[1].xyz;
        }
    }
    let railN = viewToWorldRotation() * normal;
    let railEye = viewToWorldRotation() * normalize(fragmentIn.vViewPosition);
    let pos = scene.cameraPosition - viewToWorldRotation() * fragmentIn.vViewPosition;
    var response = stationShade(pos, railN, railEye, diffuseColor.xyz);
    let ray = reflect(-railEye, railN);
    let spec = pow(max(0f, dot(ray, vec3f(0.13483372f, 0.953467f, -0.26966745f))), 32f);
    response += vec3f(0.033f, 0.031f, 0.026f) * spec;
    let grad = dpdx(-fragmentIn.vViewPosition) * dpdy(P).y - dpdy(-fragmentIn.vViewPosition) * dpdx(P).y;
    let U = grad * inverseSqrt(max(0.000000000000001f, dot(grad, grad))) * sign(dpdx(P).x * dpdy(P).y
        - dpdx(P).y * dpdy(P).x);
    let R = reflect(-normalize(fragmentIn.vViewPosition), normal);
    let reflected = P.x + dot(U, R) * 5.12f / max(0.073f, ray.y);
    let glare = pow(max(0f, 0.5f + 0.5f * cos(reflected * 1.01345f)), 6f);
    let distanceFade = 1f - smoothstep(11f, 42f, length(fragmentIn.vViewPosition));
    var wash = vec3f(0.222f, 0.219f, 0.216f) * (0.36f + 0.64f * glare);
    wash += vec3f(0.016f, 0.032f, 0.285f) * pow(max(0f, sin(reflected * 0.419f + 0.1f)), 3f);
    response *= 0.932f + 0.129f * cos(P.x * 0.515f);
    response += wash * distanceFade * (0.034f + 0.038f * pow(1f - railEye.y, 2f));
    let outgoingLight = response / max(scene.sceneGrade, vec3f(0.012f));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = select(0.6171875f, 0.27734375f, d > 0.972f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const cityRill=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let fall = fragmentIn.vMapUv.x < -0.5f;
    var lateral: f32;
    if (fall) {
        lateral = -1f - fragmentIn.vMapUv.x;
    } else {
        lateral = fragmentIn.vMapUv.x;
    }
    let phase = 2f * fract(fragmentIn.vMapUv.y * 0.5f);
    var height: f32;
    if (fall) {
        height = phase * 0.158f;
    } else {
        height = fragmentIn.vMapUv.y;
    }
    let wetUV = vec2f(lateral, height);
    let now = scene.weatherTime - floor(scene.weatherTime / 312f) * 312f;
    let flow = now * select(0.162f, 0.72f, fall);
    let axis = select(vec2f(2.31f, 2.491f), vec2f(5.31f, 0.835f), vec2(fall));
    let uvA = wetUV * axis + vec2f(0.017f * now, flow);
    let uvB = wetUV.yx * axis.yx * 1.77f + vec2f(flow * 1.42f, 0.086f * now);
    let waveA = textureSample(mapMap, mapSampler, uvA).y;
    let waveB = textureSample(mapMap, mapSampler, uvB + vec2(0.053f * waveA)).x;
    let pulse = waveA + 0.573f * waveB;
    let impact = 1f - smoothstep(0.018f, 0.139f, abs(height));
    let froth = smoothstep(0.34f, 0.58f, pulse) * (0.175f + 0.711f * impact);
    let bed = textureSample(mapMap, mapSampler, wetUV * 0.693f).xyz;
    diffuseColor = vec4f(diffuseColor.xyz * (vec3(0.578f) + bed * 0.67f), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.196f, 0.227f, 0.213f) * froth, diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
    let wave = 0.0037f * sin(height * 23.377f + now * 7.171f + 6.211f * pulse) + 0.0028f * sin(lateral * 14.367f
        + height * 32.641f + now * 9.27f + 3.91f * pulse);
    let filterWave = 1f - smoothstep(0.064f, 0.286f, length(fwidth(wetUV)));
    let bump = (wave + pulse * (0.038f + 0.022f * impact + 0.009f * scene.rainLevel)) * filterWave;
    let ds = dpdx(-fragmentIn.vViewPosition);
    let dt = dpdy(-fragmentIn.vViewPosition);
    let g = cross(dt, normal);
    let h = cross(normal, ds);
    let det = dot(ds, g);
    let grad = g * dpdx(bump) + h * dpdy(bump);
    normal = normalize(normal - clamp(grad * sign(det) / vec3(max(0.0000001f, abs(det))), vec3f(-0.461f),
            vec3f(0.461f)));
${Shading.surfaceProperties}
${Shading.safeNormalLawn}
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
    let n = normalize(viewToWorldRotation() * normal);
    let eye = normalize(viewToWorldRotation() * fragmentIn.vViewPosition);
    let fresnel = 0.028f + 0.371f * pow(max(0f, 1f - abs(dot(n, eye))), 4.81f);
    let ray = reflect(-eye, n);
    let reflected = textureSampleLevel(reflectedStreetMap, reflectedStreetSampler,
        streetRay(ray, fragmentIn.vViewPosition, 0.697f), 0.697f).xyz;
    let splash = (0.019f + 0.071f * impact) * smoothstep(0.282f, 0.523f, pulse);
    outgoingLight = outgoingLight * (1f - fresnel * 0.54f) + min(reflected, vec3f(3f)) * fresnel;
    outgoingLight += vec3f(0.78f, 0.925f, 1f) * splash;
    let dusk = smoothstep(0.264f, 0.851f, scene.nightLevel);
    let first = fall && fragmentIn.vMapUv.y - floor(fragmentIn.vMapUv.y / 8f) * 8f < 1.01f;
    let drop = 0.11685f * phase * (2f - phase);
    let blur = clamp(fwidth(drop), 0.002f, 0.067f);
    if (first && dusk > 0f) {
        let spread = 0.014f + 0.017f * froth + blur;
        let h2 = abs(drop - 0.017f + wave * 1.41f);
        let strip = 1f - smoothstep(0.006f, 0.006f + spread, h2);
        let trim = smoothstep(0.012f, 0.057f, min(lateral, 2.734f - lateral));
        let flux = (0.728f * strip * 0.017f / spread + 0.132f * impact) * (0.793f + 0.364f * froth);
        outgoingLight += vec3f(0.752f, 0.968f, 1f) * (trim * dusk * flux) / max(scene.sceneGrade, vec3f(0.012f));
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (first && dusk > 0f) {
        fragmentColor.w = 0.6171875f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const cityPool=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let surveyed = fragmentIn.vMapUv.x < -200f;
    let laps = fragmentIn.vMapUv.x > 0f;
    var p: vec2f;
    if (surveyed) {
        p = fragmentIn.poolField.xy;
    } else {
        p = fragmentIn.vMapUv + vec2f(select(96f, 0f, laps), 0f);
    }
    var shore: f32;
    if (surveyed) {
        shore = max(0f, -256f - fragmentIn.vMapUv.x);
    } else {
        shore = 3f;
    }
    let footprint = fwidth(p);
    let areaWidth = max(footprint.x, footprint.y);
    let detail = 1f - smoothstep(0.071f, 0.549f, areaWidth);
    let time = scene.weatherTime - floor(scene.weatherTime / 600f) * 600f;
    let wind = clamp(0.071f * length(scene.windVector), 0f, 1f);
    let uvA = p * vec2f(0.396f, 0.712f) + vec2f(0.053f, 0.166f) * time;
    let uvB = p.yx * vec2f(0.42f, 0.252f) + vec2f(-0.115f, 0.063f) * time;
    let nA = textureSample(mapMap, mapSampler, uvA).xy;
    let nB = textureSample(mapMap, mapSampler, uvB + nA * 0.021f).yx;
    let a = dot(vec2f(3.227f, 9.74f), p) + time * 2.419f + 1.6f * nA.x;
    let b = dot(vec2f(7.106f, -4.55f), p) - time * 3.041f + 1.4f * nB.y;
    let c = dot(vec2f(-13.13f, 17.77f), p) + time * 4.654f;
    var ripple = vec2f(0.014f * sin(a) + 0.009f * sin(b), 0.012f * cos(a) + 0.019f * cos(b));
    ripple += (vec2f(sin(c), cos(c)) * 0.009f + (nA - nB) * (0.119f + 0.132f * scene.rainLevel)) * detail;
    ripple *= (0.83f + 0.59f * wind) * (0.13f + 0.87f * detail);
    let dp = dpdx(-fragmentIn.vViewPosition);
    let dq = dpdy(-fragmentIn.vViewPosition);
    let du = dpdx(p);
    let dv = dpdy(p);
    let jac = du.x * dv.y - du.y * dv.x;
    let orientation = sign(jac);
    let axisA = normalize(dp * dv.y - dq * du.y) * orientation;
    let axisB = normalize(dq * du.x - dp * dv.x) * orientation;
    let baseNormal = normalize(cross(axisB, axisA));
    let poolNormal = normalize(baseNormal + axisA * ripple.x + axisB * ripple.y);
    let rayIn = refract(-normalize(fragmentIn.vViewPosition), poolNormal, 0.7504f);
    let through = max(0.527f, -dot(rayIn, baseNormal));
    var depthChoice: f32;
    if (surveyed) {
        depthChoice = mix(0.92f, 1.27f, step(0.5f, fragmentIn.poolField.w));
    } else {
        if (laps) {
            depthChoice = mix(1.397f, 2.267f, smoothstep(14f, 58f, p.x));
        } else {
            depthChoice = 0.673f;
        }
    }
    let depth = depthChoice;
    let travel = vec2f(dot(rayIn, axisA), dot(rayIn, axisB)) * depth / vec2(through);
    let gradient = mat2x2f(vec2f(dv.y, -dv.x), vec2f(-du.y, du.x)) * (orientation / max(0.000000001f, abs(jac)));
    var inward = gradient * vec2f(dpdx(shore), dpdy(shore));
    inward /= vec2(max(1f, length(inward)));
    let toward = max(0f, -dot(inward, travel));
    let blur = clamp(0.58f * areaWidth, 0.012f, 0.22f);
    let wall = smoothstep(-blur, blur, toward - shore) * smoothstep(0f, blur, toward);
    let reach = clamp(shore / max(0.001f, toward), 0f, 1f);
    let hit = p + travel * reach;
    let lining = mix(hit, vec2f(dot(hit, vec2f(inward.y, -inward.x)), depth * reach), vec2(wall));
    let grout = abs(fract(lining * 3.333f) - vec2(0.5f));
    let poolStrokeResult = poolStroke(grout.x, 0.014f, 3.333f * footprint.x);
    let seam = max(poolStrokeResult, poolStroke(grout.y, 0.014f, 3.333f * footprint.y));
    var mark = 0f;
    let stripes = gradient * vec2f(dpdx(fragmentIn.poolField.z), dpdy(fragmentIn.poolField.z));
    if (laps) {
        mark = lanes(hit - vec2f(34.542f, 27.065f), footprint, 2.621f, 7f, 26.713f);
        mark = max(mark, lanes(hit - vec2f(50.905f, 19.29f), footprint, 2.219f, 2f, 10.44f));
    } else {
        if (fragmentIn.poolField.w > 0.5f) {
            let phase = fragmentIn.poolField.z + dot(stripes, travel);
            let line = floor(phase + 0.5f);
            let floorResult = floor((fragmentIn.poolField.w + 0.5f) * exp2(-clamp(line, 0f, 12f)));
            let bit = floorResult - floor(floorResult / 2f) * 2f;
            if (line >= 0f && line <= 12f) {
                mark = bit * (1f - wall) * smoothstep(0.19f, 0.69f, shore) * poolStroke((phase - line)
                    / max(0.24f, length(stripes)), 0.112f, areaWidth);
            }
        }
    }
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), select(vec3f(0.089f, 0.153f, 0.213f),
                vec3f(0.197f, 0.318f, 0.405f), vec3(surveyed)), vec3(mark)), diffuseColor.w);
    let transmission = exp(vec3f(-0.433f, -0.258f, -0.207f) * (depth * reach / through));
    diffuseColor = vec4f(diffuseColor.xyz * (transmission * 0.864f + vec3f(0.077f, 0.094f, 0.106f)),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), vec3f(0.28f, 0.46f, 0.59f), vec3(wall)),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (0.71f + 0.29f * smoothstep(0f, 0.48f + blur, shore)),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (0.972f + 0.035f * seam + 0.047f * (nA.x + nB.y)), diffuseColor.w);
    let result = mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz, scene.viewMatrix[2].xyz);
    let beam = refract(mat3x3f(-result[0], -result[1], -result[2]) * scene.sunVector, baseNormal, 0.7504f);
    let entry = vec2f(dot(beam, axisA), dot(beam, axisB)) * (depth * reach) / vec2(max(0.527f,
            -dot(beam, baseNormal)));
    let openSun = smoothstep(-blur, 0.18f + blur, shore + dot(inward, hit - p - entry));
    let wave = hit - entry + vec2f(sin(b * 0.287f), cos(a * 0.287f)) * 0.079f;
    let lens = abs(0.57f * sin(dot(wave, vec2f(9.441f, 5.681f)) + time * 1.84f)
        + 0.43f * cos(dot(wave, vec2f(4.671f, -10.591f)) - time * 2.18f) + 0.11f * sin(c));
    let focus = 1f - smoothstep(0.033f, 0.151f + depth * 0.028f, lens);
    let solar = smoothstep(0.045f, 0.26f, scene.sunVector.y) * (1f - scene.nightLevel);
    let glint = (focus - 0.2f) * 0.58f * detail * (1f - 0.88f * scene.rainLevel);
    diffuseColor *= fragmentIn.vColor;
    let roughnessFactor = 0.142f + 0.043f * wind + 0.081f * scene.rainLevel + 0.066f * (1f - detail);
    let metalnessFactor = scene.metalness;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    normal = poolNormal;
${Shading.surfaceProperties}
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.physicalSky}
    if (scene.fineGrid.w > 0f) {
        var gridWeight: f32;
        let beam2 = localIrradiance(normal, &gridWeight);
        let baseLayer = material.diffuseContribution;
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, baseLayer * beam2.xyz,
            vec3(gridWeight));
        let gloss = clamp(0.28f + beam2.w * 1.04f + 0.41f * dot(beam2.xyz, vec3f(0.24f, 0.66f, 0.1f)), 0.22f,
            1.08f);
        reflectedLight.indirectSpecular *= mix(1f, gloss, gridWeight);
    }
${Shading.distanceFade}
    let totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    let totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    var outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
    outgoingLight += reflectedLight.directDiffuse * solar * (openSun * glint - 0.78f * (1f - openSun));
    let viewRay = normalize(fragmentIn.vViewPosition);
    let reflected = normalize(viewToWorldRotation() * reflect(-viewRay, normal));
    let poolMip = 0.53f + 0.78f * wind + 1.19f * scene.rainLevel + 0.86f * (1f - detail);
    let streetRayResult = streetRay(reflected, fragmentIn.vViewPosition, poolMip);
    let env = textureSampleLevel(reflectedStreetMap, reflectedStreetSampler, streetRayResult, poolMip).xyz;
    let cosI = clamp(dot(normal, viewRay), 0f, 1f);
    let cosT = sqrt(0.437f + 0.563f * cosI * cosI);
    let parallel = (1.333f * cosI - cosT) / (1.333f * cosI + cosT);
    let perpendicular = (cosI - 1.333f * cosT) / (cosI + 1.333f * cosT);
    let f = 0.5f * (parallel * parallel + perpendicular * perpendicular);
    outgoingLight = outgoingLight * (1f - f * 0.953f) + min(env, vec3f(3.798f)) * f;
    let peak = max(outgoingLight.x, max(outgoingLight.y, outgoingLight.z));
    if (peak > 2.681f) {
        outgoingLight *= (2.681f + 1.35f * (1f - exp(-0.74f * (peak - 2.681f)))) / peak;
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const civicMosaic=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let pTile = fragmentIn.vMapUv * 41.67f;
    let widthTile = max(vec2f(0.001f), fwidth(pTile));
    let amount = 1f - smoothstep(0.33f, 1.317f, max(widthTile.x, widthTile.y));
    let joint = abs(fract(pTile) - vec2(0.5f));
    let side = smoothstep(vec2(0.451f) - widthTile * 0.47f, vec2(0.451f) + widthTile * 0.47f, joint);
    let key = floor(pTile);
    let value = fract(dot(fract(key * vec2f(0.22621f, 0.15647f)), vec2f(27.313f, 53.112f)));
    let mineral = textureSample(mapMap, mapSampler, fragmentIn.vMapUv * 0.717f).xyz;
    diffuseColor = vec4f(diffuseColor.xyz * clamp(vec3(0.833f) + mineral * 0.431f, vec3(0.711f), vec3(1.103f)),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f + amount * 0.353f * (value - 0.5f)), diffuseColor.w);
    diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.251f, 0.256f, 0.231f),
            vec3(amount * 0.388f * max(side.x, side.y))), diffuseColor.w);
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

export const streetMirror=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
${Shading.faceDirectionLookoutRail}
${Shading.basis}
    let patina = 1f - step(0.31f, fragmentIn.vColor.z);
    let brass = max(patina, smoothstep(1.168f, 1.181f, length(fragmentIn.vDisc)));
    let ripple = sin(fragmentIn.vDisc * vec2f(7.91f, 9.48f) + fragmentIn.vDisc.yx * 5.37f);
    let relief = fragmentIn.vDisc * 0.086f + ripple * 0.016f;
    let across = cross(scene.viewMatrix[1].xyz, normal);
    normal = normalize(normal + (across * relief.x + cross(normal, across) * relief.y) * patina);
${Shading.surfaceProperties}
${Shading.safeNormalLawn}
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
    let reflected = transformNormalByInverseViewMatrix(reflect(-eye, normal), scene.viewMatrix);
    let environment = min(vec3f(3f), textureSampleLevel(reflectedStreetMap, reflectedStreetSampler,
            streetRay(reflected, fragmentIn.vViewPosition, 0.55f), 0.55f).xyz);
    outgoingLight = environment * 0.714f + outgoingLight * 0.144f;
    let joint = abs(abs(fragmentIn.vDisc.x) - abs(fragmentIn.vDisc.y));
    let feather = max(0.001f, fwidth(joint) * 0.76f);
    let seam = 1f - smoothstep(0.003f, 0.004f + feather, joint);
    let bronze = vec3f(0.992f, 0.719f, 0.343f) * (1f - 0.167f * seam);
    outgoingLight *= mix(vec3f(1f), bronze, vec3(brass));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const tunnelLiner=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    diffuseColor *= fragmentIn.vColor;
    let outgoingLight = bore(fragmentIn.vColor.xyz);
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.775f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const galleryWall=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    diffuseColor *= fragmentIn.vColor;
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
    let coverSun = outgoingLight * scene.coverGrade;
    let coverTint = vec3f(1f, 0.821f, 0.606f);
    let wall = fragmentIn.vMapUv * 2.74f;
    let wallValue = wall.x - 0.74f + 2f;
    let along = abs(wallValue - floor(wallValue / 4f) * 4f - 2f);
    let below = 4.97f - wall.y;
    let spread = 0.31f + 0.34f * max(0f, below);
    let wash = spread * spread / (spread * spread + along * along);
    let direct = wash / (0.41f + below * below);
    let height = smoothstep(0.17f, 2.6f, wall.y);
    let coverGlow = diffuseColor.xyz * coverTint * (0.139f + 0.071f * height + 0.644f * direct);
    outgoingLight = coverSun + coverGlow * (0.654f + 0.173f * scene.coverNight);
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.775f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const galleryLamp=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    diffuseColor *= fragmentIn.vColor;
    var reflectedLight: ReflectedLight;
    reflectedLight.indirectDiffuse += vec3f(1f);
    reflectedLight.indirectDiffuse *= diffuseColor.xyz;
    var outgoingLight = reflectedLight.indirectDiffuse;
    outgoingLight *= 2.72f;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.775f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const signVinyl=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    var totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let emissiveColor = textureSample(emissiveMapTexture, emissiveMapSampler, fragmentIn.vEmissiveMapUv);
    totalEmissiveRadiance *= emissiveColor.xyz;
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

export const signShop=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    var totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let emissiveColor = textureSample(emissiveMapTexture, emissiveMapSampler, fragmentIn.vEmissiveMapUv);
    totalEmissiveRadiance *= emissiveColor.xyz;
    if (fragmentIn.signFlux > 0.001f && scene.nightLevel > 0.001f) {
        let result2 = scene.localHours + 20f;
        let h = result2 - floor(result2 / 24f) * 24f + 4f;
        let condition = fragmentIn.signFlux > 0.994f && fragmentIn.signFlux < 0.998f;
        let flux = select(fragmentIn.signFlux, 0.7411765f, condition);
        let end = 19.6f + flux * 5.89f;
        let elapsed = smoothstep(4.76f, 7.24f, h) * (1f - smoothstep(end - 0.47f, end + 0.551f, h));
        let stock = diffuseColor.xyz * vec3f(1.041f, 0.992f, 0.914f);
        totalEmissiveRadiance += luminous(stock * (0.084f + 0.954f * elapsed) * flux);
    }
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

export const signBacklit=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    var totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let emissiveColor = textureSample(emissiveMapTexture, emissiveMapSampler, fragmentIn.vEmissiveMapUv);
    totalEmissiveRadiance *= emissiveColor.xyz;
    if (fragmentIn.signFlux > 0.001f && scene.nightLevel > 0.001f) {
        let result2 = scene.localHours + 20f;
        let h = result2 - floor(result2 / 24f) * 24f + 4f;
        let condition = fragmentIn.signFlux > 0.994f && fragmentIn.signFlux < 0.998f;
        let flux = select(fragmentIn.signFlux, 0.7411765f, condition);
        let end = 19.6f + flux * 5.89f;
        let elapsed = smoothstep(4.76f, 7.24f, h) * (1f - smoothstep(end - 0.47f, end + 0.551f, h));
        let stock = diffuseColor.xyz * vec3f(1.041f, 0.992f, 0.914f);
        totalEmissiveRadiance += luminous(stock * (0.084f + 0.954f * elapsed) * flux);
    }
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
    if (fragmentIn.signFlux > 0.998f) {
        outgoingLight = diffuseColor.xyz * vec3f(0.79f, 0.819f, 0.84f) / max(scene.sceneGrade, vec3f(0.012f));
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.signFlux > 0.994f) {
        fragmentColor.w = 0.625f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const coachPaneBack=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    let code = floor(fragmentIn.vCoating.x + 0.5f);
    let exposureInside = clamp(fragmentIn.vDetails.y, 0f, 1f);
    let darkness = max(exposureInside, scene.nightLevel);
    let interiorLamps = vec3f(0.96f, 0.989f, 1f) / max(scene.sceneGrade, vec3f(0.009f));
    var colour = pow(fragmentIn.vColor.xyz, vec3f(2.2f));
    var emission = vec3f(0f);
    let steel = code == 1f;
    let routeMap = code == 7f && fragmentIn.vDecal.x > 1.5f;
    let seat = code == 4f || code == 36f;
    let person = fragmentIn.vCoating.w == 13f || fragmentIn.vCoating.w == 14f;
    var uvRail = vec2f(fragmentIn.vDecal.x, 1f - fragmentIn.vDecal.y);
    if (code == 10f && !fragmentIn.frontFacing) {
        uvRail.x = 1f - uvRail.x;
    }
    if (code == 7f) {
        var sticker = abs(fragmentIn.vDecal);
        if (fragmentIn.vDecal.y < 0f && abs(fragmentIn.vDuty.w) == 9757f) {
            sticker.x += 0.09863281f;
        }
        var printed: vec4f;
        if (routeMap) {
            printed = textureSampleBias(trainNetworkMap, trainNetworkSampler, fragmentIn.vDecal - vec2f(2f, 0f),
                -0.53f);
        } else {
            printed = textureSample(trainSheetMap, trainSheetSampler, sticker);
        }
        if (printed.w < 0.355f) {
            discard;
        }
        colour = printed.xyz;
    } else {
        if (code == 8f) {
            let id = floor(fragmentIn.vDuty.w + 0.5f);
            let label = vec2f(102f * (id - floor(id / 20f) * 20f), 846f + 28f * floor(id / 20f));
            let printNumber = textureSample(trainSheetMap, trainSheetSampler, (label + uvRail * vec2f(102f, 28f))
                / vec2(2048f));
            if (printNumber.w < 0.32f) {
                discard;
            }
            colour = vec3f(0.891f, 0.907f, 0.888f);
        } else {
            if (code == 9f || code == 21f || code == 10f) {
                colour = vec3f(0.006f, 0.011f, 0.013f);
                var row: f32;
                if (code == 10f) {
                    row = fragmentIn.vDetails.x;
                } else {
                    row = fragmentIn.vDuty.z;
                }
                let codeValue3 = code != 9f;
                if (codeValue3 || fragmentIn.vDuty.y != 0f) {
                    emission = amberDots(floor(row + 0.5f), uvRail) * mix(1.123f, 0.641f, darkness);
                }
            } else {
                if (code == 11f || code == 12f || code == 13f) {
                    let red = code == 13f;
                    let diesel = fragmentIn.vDuty.w < -0.5f;
                    var endMarker: f32;
                    if (diesel) {
                        endMarker = sign(fragmentIn.vLocal.z) * fragmentIn.vDuty.y;
                    } else {
                        endMarker = fragmentIn.vDuty.y;
                    }
                    var activeLamp: bool;
                    if (red) {
                        activeLamp = endMarker < select(-0.5f, -1.5f, diesel);
                    } else {
                        activeLamp = endMarker > 0.5f;
                    }
                    if (activeLamp) {
                        let white = vec3f(1f, 0.874f, 0.708f);
                        if (red) {
                            emission = vec3f(4.215f, 0.019f, 0.005f);
                        } else {
                            emission = white * select(5.16f, 9.367f, code == 11f);
                        }
                    } else {
                        colour *= select(0.321f, 0.691f, red);
                    }
                } else {
                    if (code == 31f) {
                        if (fragmentIn.vLocal.x * fragmentIn.vDuty.x > 0.154f) {
                            emission = colour * 2.387f;
                        } else {
                            colour *= 0.133f;
                        }
                    } else {
                        if (code == 6f || code == 22f) {
                            emission = colour * select(1.84f, 1.5f, code == 6f) * mix(1f, 0.64f, darkness);
                        } else {
                            if (code == 30f) {
                                let u = fragmentIn.vLocal.z * sign(fragmentIn.vLocal.x);
                                let h = fragmentIn.vLocal.y;
                                let face = sign(u);
                                let p = vec2f(8.56f - abs(u), h - 1.975f);
                                let head = p * vec2f(1f, face);
                                let neck = length((head - vec2f(-0.322f, -0.019f)) / vec2f(0.416f, 0.404f));
                                let wings = length((head - vec2f(-0.674f, -0.813f)) / vec2f(1.151f, 0.812f));
                                let bridge = length((head - vec2f(-0.426f, -0.392f)) / vec2f(0.48f, 0.643f));
                                let bird = 1f - smoothstep(0.967f, 1.014f, min(min(neck, wings), bridge));
                                let feather = vec3f(0.013f, 0.017f, 0.032f)
                                    + vec3(0.008f * cos(floor((p.y + sin(p.x * 0.863f)) * 0.62f)));
                                colour = mix(colour, feather, vec3(bird));
                                let beak = 0.071f + 0.019f * p.x - 0.167f * p.x * p.x;
                                let bill = (1f - smoothstep(0.038f, 0.075f, abs(p.y - beak) + 0.019f * p.x))
                                    * smoothstep(-0.082f, 0.063f, p.x) * (1f - smoothstep(1.423f, 1.588f, p.x));
                                colour = mix(colour, feather, vec3(bill));
                                colour = mix(colour, vec3f(0.791f, 0.771f, 0.687f),
                                    vec3(bill * smoothstep(beak - 0.008f, beak + 0.026f, p.y)));
                                let wattles = length((p - vec2f(0.015f, -0.117f)) / vec2f(0.083f, 0.119f));
                                colour = mix(colour, vec3f(1f, 0.411f, 0.024f),
                                    vec3(1f - smoothstep(0.9f, 1.04f, wattles)));
                                let eye = length(p - vec2f(-0.098f, 0.125f));
                                colour = mix(colour, vec3f(0.236f, 0.214f, 0.207f),
                                    vec3(1f - smoothstep(0.021f, 0.039f, eye)));
                                colour = mix(colour, vec3f(0.052f, 0.189f, 0.501f),
                                    vec3(smoothstep(2.874f, 3.31f, h) * 0.856f));
                                colour *= 0.648f + 0.352f * smoothstep(0.69f, 1.389f, h);
                            } else {
                                if (code == 32f) {
                                    let fold = sin(71f * fragmentIn.vLocal.y + 4f * sin(fragmentIn.vLocal.x * 18f
                                            + 16f * fragmentIn.vLocal.y));
                                    let weave = trainGrain(floor(fragmentIn.vLocal.xy * vec2f(588f, 624f)));
                                    colour *= fragmentIn.vDuty.xyz * (1.207f + 0.116f * fold + 0.102f * weave);
                                    colour += vec3f(0.004f, 0.005f, 0.006f);
                                } else {
                                    if (code == 33f && person) {
                                        let angle = atan2(fragmentIn.vLocal.x, fragmentIn.vLocal.z - 0.007f)
                                            + sin(22f * fragmentIn.vLocal.y) * 0.076f;
                                        let strands = trainGrain(vec2f(floor(angle * 97f), fragmentIn.vDuty.w));
                                        colour *= mix(vec3f(0.297f, 0.268f, 0.242f), vec3f(6.14f, 4.7f, 3.42f),
                                            vec3(pow(fragmentIn.vDetails.x, 2.47f)));
                                        colour *= 1f + 0.32f * (strands - 0.5f) * (1f - smoothstep(0.001f, 0.022f,
                                                fwidth(angle)));
                                    } else {
                                        if (code == 34f) {
                                            emission = vec3f(0.083f, 0.132f, 0.189f);
                                        } else {
                                            if (code == 29f) {
                                                let trainGrainResult = trainGrain(vec2f(fragmentIn.vDuty.w,
                                                        53.41f));
                                                colour *= mix(vec3f(0.353f, 0.298f, 0.261f), vec3f(1.456f, 1.453f,
                                                        1.416f), vec3(trainGrainResult));
                                                if (person && fragmentIn.vLocal.y > 0.546f) {
                                                    let chin = smoothstep(0.594f, 0.687f, fragmentIn.vLocal.y);
                                                    let fringe = smoothstep(0.725f, 0.813f, fragmentIn.vLocal.y);
                                                    let cheeks
                                                        = exp(-82f * length(vec2f(abs(fragmentIn.vLocal.x)
                                                                - 0.051f, fragmentIn.vLocal.y - 0.688f)));
                                                    let socket
                                                        = exp(-88f * length(vec2f(abs(fragmentIn.vLocal.x)
                                                                - 0.031f, fragmentIn.vLocal.y - 0.705f)));
                                                    colour *= 0.63f + 0.37f * chin - 0.154f * fringe
                                                        - 0.37f * socket;
                                                    colour += vec3f(0.062f, 0.016f, 0.014f) * cheeks;
                                                    let screen = smoothstep(0.318f, 0.532f, fragmentIn.vDetails.w)
                                                        * smoothstep(0.031f, 0.089f, fragmentIn.vLocal.z);
                                                    emission += colour * vec3f(0.012f, 0.016f, 0.028f) * screen;
                                                }
                                            } else {
                                                if (code == 36f) {
                                                    let weave2 = vec2f(fragmentIn.vLocal.x + fragmentIn.vLocal.z,
                                                        fragmentIn.vLocal.y + fragmentIn.vLocal.z * 0.374f);
                                                    let focus = 1f - smoothstep(0.002f, 0.008f,
                                                        length(fwidth(weave2)));
                                                    let fleck = trainGrain(floor(weave2 * vec2f(223f, 146f)));
                                                    let yarn = trainGrain(floor(weave2 * vec2f(103f, 73f)));
                                                    colour *= 1f + focus * ((fleck - 0.5f) * 0.51f + (yarn - 0.5f)
                                                        * 0.33f);
                                                } else {
                                                    if (seat) {
                                                        let cloth
                                                            = vec2f((fragmentIn.vLocal.x + fragmentIn.vLocal.z)
                                                            * 25f, fragmentIn.vLocal.y * 29f
                                                            + (fragmentIn.vLocal.z - fragmentIn.vLocal.x) * 14f);
                                                        let diamond = loomed(cloth) * loomed(vec2f(cloth.x,
                                                                -cloth.y + 0.075f));
                                                        colour *= mix(vec3f(0.265f, 0.329f, 0.38f),
                                                            vec3f(1.739f, 1.816f, 1.94f), vec3(diamond));
                                                    } else {
                                                        if (code == 17f) {
                                                            let louvres = sin(fragmentIn.vLocal.y * 282f
                                                                + fragmentIn.vLocal.z * 188f);
                                                            colour *= 1.03f + 0.65f * louvres
                                                                * (1f - smoothstep(0.04f, 0.62f,
                                                                    fwidth(fragmentIn.vLocal.z) * 25f));
                                                        } else {
                                                            if (code == 37f) {
                                                                let plate = vec2f(fragmentIn.vLocal.x,
                                                                    fragmentIn.vLocal.y + fragmentIn.vLocal.z)
                                                                    * 45f;
                                                                let d = fract(plate) - vec2(0.5f);
                                                                let dotResult = dot(floor(plate), vec2f(1f));
                                                                let k = (dotResult - floor(dotResult / 2f) * 2f)
                                                                    * 2f - 1f;
                                                                let len
                                                                    = length(vec2f(d.x + d.y * k,
                                                                        (d.x - d.y * k) * 3.61f));
                                                                let facet = smoothstep(0.62f, 0.77f, len) - 0.54f;
                                                                let visibility = 1f - smoothstep(0.168f, 0.844f,
                                                                    length(fwidth(plate)));
                                                                colour *= 1f + visibility * (0.5f * facet
                                                                    + 0.4f * d.y);
                                                            } else {
                                                                if (code == 18f || code == 19f) {
                                                                    let ridge = select(533f, 1544f, code == 18f);
                                                                    let fibre
                                                                        = trainGrain(floor(fragmentIn.vLocal.xz
                                                                            * vec2f(327f, 571f)));
                                                                    colour *= 1f + (fibre - 0.5f) * 0.24f
                                                                        * (1f - smoothstep(0.005f, 0.018f,
                                                                            fwidth(fragmentIn.vLocal.z)));
                                                                    let weave3 = cos(ridge * fragmentIn.vLocal.x)
                                                                        * 0.162f;
                                                                    colour *= 1f + weave3 * (1f - smoothstep(0.3f,
                                                                            1.75f, fwidth(fragmentIn.vLocal.x)
                                                                            * ridge));
                                                                } else {
                                                                    if (code == 14f || steel) {
                                                                        let blemish
                                                                            = trainGrain(floor(vec2f(fragmentIn.vLocal.z * 9f, fragmentIn.vLocal.y * 197f)));
                                                                        let dust
                                                                            = trainGrain(floor(vec2f(fragmentIn.vLocal.z + fragmentIn.vDuty.w, fragmentIn.vLocal.y) * 48f));
                                                                        let patina = mix(0.043f, 0.216f,
                                                                            select(0f, 1f, code == 14f));
                                                                        colour *= 1f - patina * (0.88f - blemish
                                                                            + 0.71f * dust) * (1f - smoothstep(0.04f, 0.306f, fwidth(fragmentIn.vLocal.y)));
                                                                        colour *= mix(vec3f(0.716f, 0.647f,
                                                                                0.589f), vec3f(1f), vec3(smoothstep(0.189f, 1.64f, fragmentIn.vLocal.y)));
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    if (fragmentIn.vDuty.w < -0.5f && (steel || code == 0f || code == 7f || code == 17f || code == 14f)) {
        let bodyUV = vec2f(fragmentIn.vLocal.x + fragmentIn.vLocal.z, fragmentIn.vLocal.y);
        let rubbed = trainMottle(bodyUV * vec2f(4.3f, 7.4f));
        let drips = trainMottle(bodyUV * vec2f(44f, 2.67f) + vec2(3f));
        let sharp = 1f - smoothstep(0.006f, 0.038f, length(fwidth(bodyUV)));
        let fleck2 = trainGrain(floor(bodyUV * 187f));
        let splash = 1f - smoothstep(0.136f, 1.13f, fragmentIn.vLocal.y - 0.241f * (rubbed - 0.5f));
        let soot = smoothstep(3.37f, 3.75f, fragmentIn.vLocal.y) * (1f - smoothstep(0.23f, 3.71f,
                abs(fragmentIn.vLocal.z + 1.34f + 0.27f * rubbed)));
        var stain = 0.014f + 0.073f * rubbed + 0.08f * drips * sharp + 0.096f * (fleck2 - 0.5f) * sharp;
        stain += splash * (0.211f + 0.34f * drips) + soot * (0.242f + 0.351f * rubbed);
        colour = mix(colour, vec3f(0.046f, 0.029f, 0.018f), vec3(clamp(stain, 0f, 0.848f)));
    }
    diffuseColor = vec4f(colour, diffuseColor.w);
    var normal = normalize(fragmentIn.vNormal);
    if (!(dot(normal, normal) > 0.01f)) {
        normal = scene.viewMatrix[1].xyz;
    }
    let trainEye = normalize(fragmentIn.vViewPosition);
    let ci = clamp(abs(dot(normal, trainEye)), 0f, 1f);
    let nt = 1.519f;
    let ct = sqrt(1f - (1f - ci * ci) / (nt * nt));
    let rs = (ci - nt * ct) / (ci + nt * ct);
    let rp = (nt * ci - ct) / (nt * ci + ct);
    let reflectance = 0.5f * (rs * rs + rp * rp);
    let F = 2f * reflectance / (1f + reflectance);
    var reflectedTrain = trainSpecular(normal, 0.092f);
    let transmittance = select(0.878f, 0.952f, code == 16f);
    reflectedTrain = mix(vec3f(0.041f, 0.052f, 0.065f) * interiorLamps, min(vec3f(1.036f), reflectedTrain),
        vec3(scene.cabinView * 0.416f));
    diffuseColor.w = 1f - pow(transmittance, 1f / ct) * (1f - F);
    var outgoingLight = vec3f(0.008f, 0.014f, 0.017f) + reflectedTrain * vec3f(0.88f, 0.968f, 0.905f) * F
        / vec3(diffuseColor.w);
    if (routeMap) {
        outgoingLight = colour * interiorLamps * 0.395f + outgoingLight * 0.193f;
    }
    var screenWet = 1f;
    if (code == 15f && fragmentIn.vLocal.z > 11f && fragmentIn.vDuty.y > 0.5f && scene.railRain > 0.025f) {
        let sinA = clamp((fragmentIn.vLocal.x - 0.031f) / 1.002f, -1f, 1f);
        let mid = 2.438f + 0.912f * (sqrt(1f - sinA * sinA) - 0.71721417f);
        let swept = (1f - smoothstep(0.402f, 0.425f, abs(fragmentIn.vLocal.y - mid))) * (1f - smoothstep(0.686f,
                0.71f, abs(sinA)));
        let sweepAngleResult = sweepAngle(fragmentIn.vDuty.w);
        let travel = abs(sin(sweepAngleResult) - sinA);
        screenWet = mix(1f, 0.08f + 0.165f * travel * scene.railRain, swept);
    } else {
        if (code == 15f && fragmentIn.vDuty.w < -0.5f && abs(fragmentIn.vLocal.z) > 8.64f && fragmentIn.vDuty.y
            * sign(fragmentIn.vLocal.z) > 0.5f && scene.railRain > 0.025f) {
            let q = vec2f(abs(fragmentIn.vLocal.x) - 0.216f, fragmentIn.vLocal.y - 2.413f);
            let r = length(q);
            let a = atan2(q.y, q.x) - asin(clamp((0.151f + 0.013f * r) / max(r, 0.01f), 0f, 1f));
            let swept2 = smoothstep(0.203f, 0.229f, r) * (1f - smoothstep(0.837f, 0.866f, r))
                * smoothstep(-0.025f, 0.015f, a) * (1f - smoothstep(1.171f, 1.213f, a));
            let dieselArcResult = dieselArc(fragmentIn.vDuty.w);
            screenWet = mix(1f, 0.075f + 0.158f * abs(dieselArcResult - a) * scene.railRain, swept2);
        }
    }
    outgoingLight += emission / max(scene.sceneGrade, vec3f(0.009f));
    var choice: f32;
    if (code == 2f) {
        choice = 1f;
    } else {
        choice = select(0f, screenWet, code == 15f);
    }
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, -normal, fragmentIn.vViewPosition, 0.786f * choice);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const coachPane=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    let code = floor(fragmentIn.vCoating.x + 0.5f);
    let exposureInside = clamp(fragmentIn.vDetails.y, 0f, 1f);
    let darkness = max(exposureInside, scene.nightLevel);
    let interiorLamps = vec3f(0.96f, 0.989f, 1f) / max(scene.sceneGrade, vec3f(0.009f));
    var colour = pow(fragmentIn.vColor.xyz, vec3f(2.2f));
    var emission = vec3f(0f);
    let steel = code == 1f;
    let routeMap = code == 7f && fragmentIn.vDecal.x > 1.5f;
    let seat = code == 4f || code == 36f;
    let person = fragmentIn.vCoating.w == 13f || fragmentIn.vCoating.w == 14f;
    var uvRail = vec2f(fragmentIn.vDecal.x, 1f - fragmentIn.vDecal.y);
    if (code == 10f && !fragmentIn.frontFacing) {
        uvRail.x = 1f - uvRail.x;
    }
    if (code == 7f) {
        var sticker = abs(fragmentIn.vDecal);
        if (fragmentIn.vDecal.y < 0f && abs(fragmentIn.vDuty.w) == 9757f) {
            sticker.x += 0.09863281f;
        }
        var printed: vec4f;
        if (routeMap) {
            printed = textureSampleBias(trainNetworkMap, trainNetworkSampler, fragmentIn.vDecal - vec2f(2f, 0f),
                -0.53f);
        } else {
            printed = textureSample(trainSheetMap, trainSheetSampler, sticker);
        }
        if (printed.w < 0.355f) {
            discard;
        }
        colour = printed.xyz;
    } else {
        if (code == 8f) {
            let id = floor(fragmentIn.vDuty.w + 0.5f);
            let label = vec2f(102f * (id - floor(id / 20f) * 20f), 846f + 28f * floor(id / 20f));
            let printNumber = textureSample(trainSheetMap, trainSheetSampler, (label + uvRail * vec2f(102f, 28f))
                / vec2(2048f));
            if (printNumber.w < 0.32f) {
                discard;
            }
            colour = vec3f(0.891f, 0.907f, 0.888f);
        } else {
            if (code == 9f || code == 21f || code == 10f) {
                colour = vec3f(0.006f, 0.011f, 0.013f);
                var row: f32;
                if (code == 10f) {
                    row = fragmentIn.vDetails.x;
                } else {
                    row = fragmentIn.vDuty.z;
                }
                let codeValue3 = code != 9f;
                if (codeValue3 || fragmentIn.vDuty.y != 0f) {
                    emission = amberDots(floor(row + 0.5f), uvRail) * mix(1.123f, 0.641f, darkness);
                }
            } else {
                if (code == 11f || code == 12f || code == 13f) {
                    let red = code == 13f;
                    let diesel = fragmentIn.vDuty.w < -0.5f;
                    var endMarker: f32;
                    if (diesel) {
                        endMarker = sign(fragmentIn.vLocal.z) * fragmentIn.vDuty.y;
                    } else {
                        endMarker = fragmentIn.vDuty.y;
                    }
                    var activeLamp: bool;
                    if (red) {
                        activeLamp = endMarker < select(-0.5f, -1.5f, diesel);
                    } else {
                        activeLamp = endMarker > 0.5f;
                    }
                    if (activeLamp) {
                        let white = vec3f(1f, 0.874f, 0.708f);
                        if (red) {
                            emission = vec3f(4.215f, 0.019f, 0.005f);
                        } else {
                            emission = white * select(5.16f, 9.367f, code == 11f);
                        }
                    } else {
                        colour *= select(0.321f, 0.691f, red);
                    }
                } else {
                    if (code == 31f) {
                        if (fragmentIn.vLocal.x * fragmentIn.vDuty.x > 0.154f) {
                            emission = colour * 2.387f;
                        } else {
                            colour *= 0.133f;
                        }
                    } else {
                        if (code == 6f || code == 22f) {
                            emission = colour * select(1.84f, 1.5f, code == 6f) * mix(1f, 0.64f, darkness);
                        } else {
                            if (code == 30f) {
                                let u = fragmentIn.vLocal.z * sign(fragmentIn.vLocal.x);
                                let h = fragmentIn.vLocal.y;
                                let face = sign(u);
                                let p = vec2f(8.56f - abs(u), h - 1.975f);
                                let head = p * vec2f(1f, face);
                                let neck = length((head - vec2f(-0.322f, -0.019f)) / vec2f(0.416f, 0.404f));
                                let wings = length((head - vec2f(-0.674f, -0.813f)) / vec2f(1.151f, 0.812f));
                                let bridge = length((head - vec2f(-0.426f, -0.392f)) / vec2f(0.48f, 0.643f));
                                let bird = 1f - smoothstep(0.967f, 1.014f, min(min(neck, wings), bridge));
                                let feather = vec3f(0.013f, 0.017f, 0.032f)
                                    + vec3(0.008f * cos(floor((p.y + sin(p.x * 0.863f)) * 0.62f)));
                                colour = mix(colour, feather, vec3(bird));
                                let beak = 0.071f + 0.019f * p.x - 0.167f * p.x * p.x;
                                let bill = (1f - smoothstep(0.038f, 0.075f, abs(p.y - beak) + 0.019f * p.x))
                                    * smoothstep(-0.082f, 0.063f, p.x) * (1f - smoothstep(1.423f, 1.588f, p.x));
                                colour = mix(colour, feather, vec3(bill));
                                colour = mix(colour, vec3f(0.791f, 0.771f, 0.687f),
                                    vec3(bill * smoothstep(beak - 0.008f, beak + 0.026f, p.y)));
                                let wattles = length((p - vec2f(0.015f, -0.117f)) / vec2f(0.083f, 0.119f));
                                colour = mix(colour, vec3f(1f, 0.411f, 0.024f),
                                    vec3(1f - smoothstep(0.9f, 1.04f, wattles)));
                                let eye = length(p - vec2f(-0.098f, 0.125f));
                                colour = mix(colour, vec3f(0.236f, 0.214f, 0.207f),
                                    vec3(1f - smoothstep(0.021f, 0.039f, eye)));
                                colour = mix(colour, vec3f(0.052f, 0.189f, 0.501f),
                                    vec3(smoothstep(2.874f, 3.31f, h) * 0.856f));
                                colour *= 0.648f + 0.352f * smoothstep(0.69f, 1.389f, h);
                            } else {
                                if (code == 32f) {
                                    let fold = sin(71f * fragmentIn.vLocal.y + 4f * sin(fragmentIn.vLocal.x * 18f
                                            + 16f * fragmentIn.vLocal.y));
                                    let weave = trainGrain(floor(fragmentIn.vLocal.xy * vec2f(588f, 624f)));
                                    colour *= fragmentIn.vDuty.xyz * (1.207f + 0.116f * fold + 0.102f * weave);
                                    colour += vec3f(0.004f, 0.005f, 0.006f);
                                } else {
                                    if (code == 33f && person) {
                                        let angle = atan2(fragmentIn.vLocal.x, fragmentIn.vLocal.z - 0.007f)
                                            + sin(22f * fragmentIn.vLocal.y) * 0.076f;
                                        let strands = trainGrain(vec2f(floor(angle * 97f), fragmentIn.vDuty.w));
                                        colour *= mix(vec3f(0.297f, 0.268f, 0.242f), vec3f(6.14f, 4.7f, 3.42f),
                                            vec3(pow(fragmentIn.vDetails.x, 2.47f)));
                                        colour *= 1f + 0.32f * (strands - 0.5f) * (1f - smoothstep(0.001f, 0.022f,
                                                fwidth(angle)));
                                    } else {
                                        if (code == 34f) {
                                            emission = vec3f(0.083f, 0.132f, 0.189f);
                                        } else {
                                            if (code == 29f) {
                                                let trainGrainResult = trainGrain(vec2f(fragmentIn.vDuty.w,
                                                        53.41f));
                                                colour *= mix(vec3f(0.353f, 0.298f, 0.261f), vec3f(1.456f, 1.453f,
                                                        1.416f), vec3(trainGrainResult));
                                                if (person && fragmentIn.vLocal.y > 0.546f) {
                                                    let chin = smoothstep(0.594f, 0.687f, fragmentIn.vLocal.y);
                                                    let fringe = smoothstep(0.725f, 0.813f, fragmentIn.vLocal.y);
                                                    let cheeks
                                                        = exp(-82f * length(vec2f(abs(fragmentIn.vLocal.x)
                                                                - 0.051f, fragmentIn.vLocal.y - 0.688f)));
                                                    let socket
                                                        = exp(-88f * length(vec2f(abs(fragmentIn.vLocal.x)
                                                                - 0.031f, fragmentIn.vLocal.y - 0.705f)));
                                                    colour *= 0.63f + 0.37f * chin - 0.154f * fringe
                                                        - 0.37f * socket;
                                                    colour += vec3f(0.062f, 0.016f, 0.014f) * cheeks;
                                                    let screen = smoothstep(0.318f, 0.532f, fragmentIn.vDetails.w)
                                                        * smoothstep(0.031f, 0.089f, fragmentIn.vLocal.z);
                                                    emission += colour * vec3f(0.012f, 0.016f, 0.028f) * screen;
                                                }
                                            } else {
                                                if (code == 36f) {
                                                    let weave2 = vec2f(fragmentIn.vLocal.x + fragmentIn.vLocal.z,
                                                        fragmentIn.vLocal.y + fragmentIn.vLocal.z * 0.374f);
                                                    let focus = 1f - smoothstep(0.002f, 0.008f,
                                                        length(fwidth(weave2)));
                                                    let fleck = trainGrain(floor(weave2 * vec2f(223f, 146f)));
                                                    let yarn = trainGrain(floor(weave2 * vec2f(103f, 73f)));
                                                    colour *= 1f + focus * ((fleck - 0.5f) * 0.51f + (yarn - 0.5f)
                                                        * 0.33f);
                                                } else {
                                                    if (seat) {
                                                        let cloth
                                                            = vec2f((fragmentIn.vLocal.x + fragmentIn.vLocal.z)
                                                            * 25f, fragmentIn.vLocal.y * 29f
                                                            + (fragmentIn.vLocal.z - fragmentIn.vLocal.x) * 14f);
                                                        let diamond = loomed(cloth) * loomed(vec2f(cloth.x,
                                                                -cloth.y + 0.075f));
                                                        colour *= mix(vec3f(0.265f, 0.329f, 0.38f),
                                                            vec3f(1.739f, 1.816f, 1.94f), vec3(diamond));
                                                    } else {
                                                        if (code == 17f) {
                                                            let louvres = sin(fragmentIn.vLocal.y * 282f
                                                                + fragmentIn.vLocal.z * 188f);
                                                            colour *= 1.03f + 0.65f * louvres
                                                                * (1f - smoothstep(0.04f, 0.62f,
                                                                    fwidth(fragmentIn.vLocal.z) * 25f));
                                                        } else {
                                                            if (code == 37f) {
                                                                let plate = vec2f(fragmentIn.vLocal.x,
                                                                    fragmentIn.vLocal.y + fragmentIn.vLocal.z)
                                                                    * 45f;
                                                                let d = fract(plate) - vec2(0.5f);
                                                                let dotResult = dot(floor(plate), vec2f(1f));
                                                                let k = (dotResult - floor(dotResult / 2f) * 2f)
                                                                    * 2f - 1f;
                                                                let len
                                                                    = length(vec2f(d.x + d.y * k,
                                                                        (d.x - d.y * k) * 3.61f));
                                                                let facet = smoothstep(0.62f, 0.77f, len) - 0.54f;
                                                                let visibility = 1f - smoothstep(0.168f, 0.844f,
                                                                    length(fwidth(plate)));
                                                                colour *= 1f + visibility * (0.5f * facet
                                                                    + 0.4f * d.y);
                                                            } else {
                                                                if (code == 18f || code == 19f) {
                                                                    let ridge = select(533f, 1544f, code == 18f);
                                                                    let fibre
                                                                        = trainGrain(floor(fragmentIn.vLocal.xz
                                                                            * vec2f(327f, 571f)));
                                                                    colour *= 1f + (fibre - 0.5f) * 0.24f
                                                                        * (1f - smoothstep(0.005f, 0.018f,
                                                                            fwidth(fragmentIn.vLocal.z)));
                                                                    let weave3 = cos(ridge * fragmentIn.vLocal.x)
                                                                        * 0.162f;
                                                                    colour *= 1f + weave3 * (1f - smoothstep(0.3f,
                                                                            1.75f, fwidth(fragmentIn.vLocal.x)
                                                                            * ridge));
                                                                } else {
                                                                    if (code == 14f || steel) {
                                                                        let blemish
                                                                            = trainGrain(floor(vec2f(fragmentIn.vLocal.z * 9f, fragmentIn.vLocal.y * 197f)));
                                                                        let dust
                                                                            = trainGrain(floor(vec2f(fragmentIn.vLocal.z + fragmentIn.vDuty.w, fragmentIn.vLocal.y) * 48f));
                                                                        let patina = mix(0.043f, 0.216f,
                                                                            select(0f, 1f, code == 14f));
                                                                        colour *= 1f - patina * (0.88f - blemish
                                                                            + 0.71f * dust) * (1f - smoothstep(0.04f, 0.306f, fwidth(fragmentIn.vLocal.y)));
                                                                        colour *= mix(vec3f(0.716f, 0.647f,
                                                                                0.589f), vec3f(1f), vec3(smoothstep(0.189f, 1.64f, fragmentIn.vLocal.y)));
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    if (fragmentIn.vDuty.w < -0.5f && (steel || code == 0f || code == 7f || code == 17f || code == 14f)) {
        let bodyUV = vec2f(fragmentIn.vLocal.x + fragmentIn.vLocal.z, fragmentIn.vLocal.y);
        let rubbed = trainMottle(bodyUV * vec2f(4.3f, 7.4f));
        let drips = trainMottle(bodyUV * vec2f(44f, 2.67f) + vec2(3f));
        let sharp = 1f - smoothstep(0.006f, 0.038f, length(fwidth(bodyUV)));
        let fleck2 = trainGrain(floor(bodyUV * 187f));
        let splash = 1f - smoothstep(0.136f, 1.13f, fragmentIn.vLocal.y - 0.241f * (rubbed - 0.5f));
        let soot = smoothstep(3.37f, 3.75f, fragmentIn.vLocal.y) * (1f - smoothstep(0.23f, 3.71f,
                abs(fragmentIn.vLocal.z + 1.34f + 0.27f * rubbed)));
        var stain = 0.014f + 0.073f * rubbed + 0.08f * drips * sharp + 0.096f * (fleck2 - 0.5f) * sharp;
        stain += splash * (0.211f + 0.34f * drips) + soot * (0.242f + 0.351f * rubbed);
        colour = mix(colour, vec3f(0.046f, 0.029f, 0.018f), vec3(clamp(stain, 0f, 0.848f)));
    }
    diffuseColor = vec4f(colour, diffuseColor.w);
    var normal = normalize(fragmentIn.vNormal);
    if (!(dot(normal, normal) > 0.01f)) {
        normal = scene.viewMatrix[1].xyz;
    }
    let trainEye = normalize(fragmentIn.vViewPosition);
    let ci = clamp(abs(dot(normal, trainEye)), 0f, 1f);
    let nt = 1.519f;
    let ct = sqrt(1f - (1f - ci * ci) / (nt * nt));
    let rs = (ci - nt * ct) / (ci + nt * ct);
    let rp = (nt * ci - ct) / (nt * ci + ct);
    let reflectance = 0.5f * (rs * rs + rp * rp);
    let F = 2f * reflectance / (1f + reflectance);
    var transmittance: f32;
    if (code == 16f) {
        transmittance = 0.934f;
    } else {
        transmittance = select(0.607f, 0.646f, code == 15f);
    }
    var reflectedTrain = trainSpecular(normal, 0.092f);
    reflectedTrain *= 1f - 0.962f * exposureInside;
    diffuseColor.w = 1f - pow(transmittance, 1f / ct) * (1f - F);
    var outgoingLight = vec3f(0.008f, 0.014f, 0.017f) + reflectedTrain * vec3f(0.88f, 0.968f, 0.905f) * F
        / vec3(diffuseColor.w);
    if (routeMap) {
        outgoingLight = colour * interiorLamps * 0.395f + outgoingLight * 0.193f;
    }
    var screenWet = 1f;
    if (code == 15f && fragmentIn.vLocal.z > 11f && fragmentIn.vDuty.y > 0.5f && scene.railRain > 0.025f) {
        let sinA = clamp((fragmentIn.vLocal.x - 0.031f) / 1.002f, -1f, 1f);
        let mid = 2.438f + 0.912f * (sqrt(1f - sinA * sinA) - 0.71721417f);
        let swept = (1f - smoothstep(0.402f, 0.425f, abs(fragmentIn.vLocal.y - mid))) * (1f - smoothstep(0.686f,
                0.71f, abs(sinA)));
        let sweepAngleResult = sweepAngle(fragmentIn.vDuty.w);
        let travel = abs(sin(sweepAngleResult) - sinA);
        screenWet = mix(1f, 0.08f + 0.165f * travel * scene.railRain, swept);
    } else {
        if (code == 15f && fragmentIn.vDuty.w < -0.5f && abs(fragmentIn.vLocal.z) > 8.64f && fragmentIn.vDuty.y
            * sign(fragmentIn.vLocal.z) > 0.5f && scene.railRain > 0.025f) {
            let q = vec2f(abs(fragmentIn.vLocal.x) - 0.216f, fragmentIn.vLocal.y - 2.413f);
            let r = length(q);
            let a = atan2(q.y, q.x) - asin(clamp((0.151f + 0.013f * r) / max(r, 0.01f), 0f, 1f));
            let swept2 = smoothstep(0.203f, 0.229f, r) * (1f - smoothstep(0.837f, 0.866f, r))
                * smoothstep(-0.025f, 0.015f, a) * (1f - smoothstep(1.171f, 1.213f, a));
            let dieselArcResult = dieselArc(fragmentIn.vDuty.w);
            screenWet = mix(1f, 0.075f + 0.158f * abs(dieselArcResult - a) * scene.railRain, swept2);
        }
    }
    outgoingLight += emission / max(scene.sceneGrade, vec3f(0.009f));
    var choice: f32;
    if (code == 2f) {
        choice = 1f;
    } else {
        choice = select(0f, screenWet, code == 15f);
    }
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, choice);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const departures=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    var reflectedLight: ReflectedLight;
    reflectedLight.indirectDiffuse += vec3f(1f);
    reflectedLight.indirectDiffuse *= diffuseColor.xyz;
    var outgoingLight = reflectedLight.indirectDiffuse;
    outgoingLight *= vec3f(1.431f, 1.476f, 1.609f) / max(scene.sceneGrade, vec3f(0.012f));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.625f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const deckWet=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    diffuseColor *= fragmentIn.vColor;
    let deck = joint(fragmentIn.planks.x / 2.462f, 0.00182f);
    let tack = dockNoise(fragmentIn.planks * 0.728f) + 0.217f * dockNoise(fragmentIn.planks * 2.54f);
    let grit = dockHash(floor(fragmentIn.planks * 113.1f));
    diffuseColor = vec4f(diffuseColor.xyz * (0.768f + 0.278f * tack + 0.167f * grit - 0.615f * deck),
        diffuseColor.w);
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
    if (scene.deckMoisture > 0.001f && (viewToWorldRotation() * normal).y > 0.858f) {
        let rotation = viewToWorldRotation();
        let deckPoint = mat3x3f(-rotation[0], -rotation[1], -rotation[2]) * fragmentIn.vViewPosition;
        let deckHeight = vesselRoof(deckPoint.xz, 0f).y;
        if (deckHeight < deckPoint.y + 0.176f) {
            fragmentColor.w = 0.375f;
        }
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const ropaxWet=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let u = fragmentIn.seaLocal.x;
    let y = fragmentIn.seaLocal.y;
    let d = fragmentIn.seaLocal.z;
    let st = vec2f(d + u * 0.321f, y);
    let pixel = max(0.0003f, length(fwidth(st)));
    let upClose = 1f - smoothstep(0.042f, 0.169f, pixel);
    let grain = saltGrain(floor(st * 137.394f));
    let weld = abs(fract(st.x / 3.612f + 0.5f) - 0.5f) * 3.612f;
    let roll = 0.5f + 0.5f * sin(st.x * 4.413f + 0.551f * sin(st.y * 3.371f));
    let join = (1f - smoothstep(0.003f, 0.012f + pixel, weld)) * upClose;
    let lot = saltGrain(floor(st / vec2f(3.612f, 1.429f)));
    let curtain = pow(0.5f + 0.5f * sin(d * 16.364f + 0.361f * sin(d * 4.764f)), 7f);
    let salt = (1f - smoothstep(-1.34f, -0.145f, y)) * (0.141f + 0.243f * grain + 0.214f * curtain);
    let paint = 0.994f + 0.025f * roll + 0.034f * (lot - 0.5f) - 0.174f * join + 0.109f * (grain - 0.49f)
        * upClose;
    var coats = diffuseColor.xyz;
    if (u < -6.855f && y < 5.562f && d < 14.521f) {
        let seaBandResult = seaBand(vec2f(d - 5.413f, y - 3.964f), 1.171f);
        let seaBandResult2 = seaBand(vec2f(d - 8.582f, y - 1.682f), 0.217f);
        let bands = max(seaBandResult, max(seaBandResult2, seaBand(vec2f(d - 2.388f, y - 1.484f), 2.39f)));
        let vinyl = mix(vec3f(0.023f, 0.188f, 0.32f), vec3f(0.882f, 0.885f, 0.871f),
            vec3(smoothstep(-0.46f, 3.4f, y)));
        coats = mix(coats, vinyl, vec3(0.878f * bands));
    }
    diffuseColor = vec4f(mix(coats * paint, vec3f(0.301f, 0.287f, 0.221f), vec3(salt * 0.42f)), diffuseColor.w);
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
    let material = BlinnPhongMaterial(diffuseColor.xyz, scene.specular, scene.shininess, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSun}
    RE_Direct_BlinnPhong(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.blinnPhongSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    let viewRay = normalize(fragmentIn.vViewPosition);
    let seaReflect = viewToWorldRotation() * reflect(-viewRay, normal);
    let gloss2 = pow(1f - clamp(abs(dot(normal, viewRay)), 0f, 1f), 3.312f);
    let colour = min(vec3f(2.82f), paneReflection(seaReflect, 0.036f, fragmentIn.vViewPosition));
    outgoingLight += colour * (0.018f + 0.124f * gloss2) * (0.931f + 0.133f * roll);
    fragmentColor = vec4f(outgoingLight, 1f);
    if (scene.deckMoisture > 0.001f && (viewToWorldRotation() * normal).y > 0.858f) {
        let rotation = viewToWorldRotation();
        let deckPoint = mat3x3f(-rotation[0], -rotation[1], -rotation[2]) * fragmentIn.vViewPosition;
        let deckHeight = vesselRoof(deckPoint.xz, 0f).y;
        if (deckHeight < deckPoint.y + 0.176f) {
            fragmentColor.w = 0.375f;
        }
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const windscreenBack=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoatMitFloor}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    let groundShade = mix(0.36f, 1f, smoothstep(0.066f, 0.644f, fragmentIn.vMotion.y));
    let seed = fract(fragmentIn.vMetal.z * 0.618033f);
    let light = vec3f(0f);
    diffuseColor.x = vec3f(0.016f, 0.026f, 0.029f).x;
    diffuseColor.y = vec3f(0.016f, 0.026f, 0.029f).y;
    diffuseColor.z = vec3f(0.016f, 0.026f, 0.029f).z;
    diffuseColor = vec4f(diffuseColor.xyz * groundShade, diffuseColor.w);
    var normal = normalize(fragmentIn.vNormal);
    if (!(dot(normal, normal) > 0.01f)) {
        normal = scene.viewMatrix[1].xyz;
    }
    let eye = normalize(fragmentIn.vViewPosition);
    let ci = clamp(abs(dot(normal, eye)), 0f, 1f);
    let nt = 1.521f;
    let ct = sqrt(1f - (1f - ci * ci) / (nt * nt));
    let a = (ci - nt * ct) / (ci + nt * ct);
    let b = (nt * ci - ct) / (nt * ci + ct);
    let f = 0.5f * (a * a + b * b);
    let specular = 2f * f / (1f + f);
    let transmission = mix(0.486f + 0.13f * seed, 0.797f, smoothstep(-0.37f, 0.25f, fragmentIn.vMotion.z));
    diffuseColor.w = 1f - pow(transmission, 1f / ct) * (1f - specular);
    var outgoingLight = vec3f(0.005f, 0.008f, 0.007f);
    outgoingLight *= abs(fragmentIn.vMetal.w);
    outgoingLight += light;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const windscreen=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    let groundShade = mix(0.36f, 1f, smoothstep(0.066f, 0.644f, fragmentIn.vMotion.y));
    let seed = fract(fragmentIn.vMetal.z * 0.618033f);
    let light = vec3f(0f);
    diffuseColor.x = vec3f(0.016f, 0.026f, 0.029f).x;
    diffuseColor.y = vec3f(0.016f, 0.026f, 0.029f).y;
    diffuseColor.z = vec3f(0.016f, 0.026f, 0.029f).z;
    diffuseColor = vec4f(diffuseColor.xyz * groundShade, diffuseColor.w);
    var normal = normalize(fragmentIn.vNormal);
    if (!(dot(normal, normal) > 0.01f)) {
        normal = scene.viewMatrix[1].xyz;
    }
    let eye = normalize(fragmentIn.vViewPosition);
    let ci = clamp(abs(dot(normal, eye)), 0f, 1f);
    let vector = transformNormalByInverseViewMatrix(reflect(-eye, normal), scene.viewMatrix);
    let footprint = 0.47f;
    let horizonRay = streetRay(vector, fragmentIn.vViewPosition, footprint);
    let environment = min(vec3f(5.2f), textureSampleLevel(reflectedStreetMap, reflectedStreetSampler, horizonRay,
            footprint).xyz);
    let glazing = environment * vec3f(0.831f, 0.904f, 0.675f);
    let nt = 1.521f;
    let ct = sqrt(1f - (1f - ci * ci) / (nt * nt));
    let a = (ci - nt * ct) / (ci + nt * ct);
    let b = (nt * ci - ct) / (nt * ci + ct);
    let f = 0.5f * (a * a + b * b);
    let specular = 2f * f / (1f + f);
    let transmission = mix(0.486f + 0.13f * seed, 0.797f, smoothstep(-0.37f, 0.25f, fragmentIn.vMotion.z));
    diffuseColor.w = 1f - pow(transmission, 1f / ct) * (1f - specular);
    var outgoingLight = vec3f(0.006f, 0.01f, 0.009f) + glazing * specular / vec3(diffuseColor.w);
    outgoingLight *= abs(fragmentIn.vMetal.w);
    outgoingLight += light;
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, 1f);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const vehicle=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let finish = textureSample(mapMap, mapSampler, fragmentIn.vMapUv).xyz;
    let tint = fragmentIn.vColor.xyz;
    let kind = floor(fragmentIn.vMetal.x + 0.5f);
    let body = kind == 0f || kind == 5f;
    let glass = kind == 1f;
    var paint: f32;
    if (kind == 5f) {
        paint = 1f;
    } else {
        paint = smoothstep(0.167f, 0.874f, finish.y);
    }
    var chrome: f32;
    if (kind == 0f) {
        chrome = smoothstep(0.917f, 1f, finish.z) * (1f - paint);
    } else {
        chrome = 0f;
    }
    let groundShade = mix(0.36f, 1f, smoothstep(0.066f, 0.644f, fragmentIn.vMotion.y));
    let seed = fract(fragmentIn.vMetal.z * 0.618033f);
    let cabin = kind == 8f || kind == 10f || kind == 13f || kind == 14f || kind == 15f;
    var light = vec3f(0f);
    if (body) {
        let bound = vec3(0.006f + pow(finish.x, 2.14f) * (0.47f + 0.47f * smoothstep(0.18f, 0.49f, finish.z)));
        let pearl = smoothstep(0.33f, 0.91f, dot(tint, vec3f(0.213f, 0.715f, 0.072f)));
        let dust = (0.017f + 0.061f * seed) * (1f - smoothstep(0.156f, 0.688f, fragmentIn.vMotion.y));
        let coatColour = mix(tint * (1f - 0.168f * pearl), vec3f(0.158f, 0.143f, 0.127f), vec3(dust));
        var diffuseColorChoice: vec3f;
        if (kind == 5f) {
            diffuseColorChoice = coatColour;
        } else {
            diffuseColorChoice = mix(bound, coatColour * pow(max(0.003f, finish.x), 1.236f), vec3(paint));
        }
        diffuseColor = vec4f(diffuseColorChoice, diffuseColor.w);
    } else {
        if (glass) {
            diffuseColor.x = vec3f(0.016f, 0.026f, 0.029f).x;
            diffuseColor.y = vec3f(0.016f, 0.026f, 0.029f).y;
            diffuseColor.z = vec3f(0.016f, 0.026f, 0.029f).z;
        } else {
            if (kind == 2f) {
                let plastic = textureSample(headlightsMap, headlightsSampler, fragmentIn.vMapUv).xyz;
                diffuseColor = vec4f(plastic, diffuseColor.w);
                light = plastic * select(0.119f, 0.044f, fragmentIn.vMotion.z > 0f);
                if (fragmentIn.vMotion.z < 0f && fragmentIn.vMetal.w < 0f) {
                    light += vec3f(3.43f, 0.044f, 0.016f) * smoothstep(0.08f, 0.481f, plastic.x - plastic.y);
                }
                light += vehicleLens(plastic, fragmentIn.vMotion.z, fragmentIn.vMetal);
            } else {
                if (kind == 4f) {
                    diffuseColor = vec4f(vec3f(0.673f, 0.676f, 0.669f) * fragmentIn.vMetal.y, diffuseColor.w);
                } else {
                    if (kind == 6f) {
                        let floorResult = floor(fragmentIn.vMetal.z * 0.125f);
                        let place = vec2f(fragmentIn.vMetal.z - floor(fragmentIn.vMetal.z / 8f) * 8f, floorResult
                            - floor(floorResult / 8f) * 8f);
                        diffuseColor = vec4f(textureSample(numbersMap, numbersSampler, (fragmentIn.vMapUv + place)
                                * 0.125f).xyz, diffuseColor.w);
                    } else {
                        if (kind == 7f) {
                            let ring = 1f - smoothstep(0.537f, 0.624f, length(fragmentIn.vMapUv));
                            diffuseColor = vec4f(mix(vec3f(0.021f, 0.02f, 0.0195f), vec3f(0.237f, 0.221f, 0.21f),
                                    vec3(ring)), diffuseColor.w);
                        } else {
                            if (kind == 11f) {
                                var axle: f32;
                                if (fragmentIn.vMotion.z < 0.5f * (scene.axles.x + scene.axles.y)) {
                                    axle = scene.axles.x;
                                } else {
                                    axle = scene.axles.y;
                                }
                                let radius = length(fragmentIn.vMotion.yz - vec2f(scene.axles.z, axle))
                                    / scene.axles.z;
                                let wear = smoothstep(0.682f, 0.891f, radius) * (1f - smoothstep(0.925f, 0.986f,
                                        radius));
                                diffuseColor = vec4f(mix(vec3f(0.94f, 0.97f, 1f), vec3f(1.48f, 1.391f, 1.282f),
                                        vec3(wear)) * (fragmentIn.vMetal.y * fragmentIn.vMetal.y),
                                    diffuseColor.w);
                            } else {
                                if (kind == 8f || kind == 9f || kind == 12f || kind == 16f) {
                                    diffuseColor
                                        = vec4f(vec3f(0.98f, 1f, 1.035f) * (fragmentIn.vMetal.y
                                            * fragmentIn.vMetal.y), diffuseColor.w);
                                } else {
                                    if (kind == 10f) {
                                        diffuseColor = vec4f(mix(vec3f(0.112f, 0.058f, 0.033f),
                                                vec3f(0.595f, 0.334f, 0.225f), vec3(seed)) * fragmentIn.vMetal.y,
                                            diffuseColor.w);
                                    } else {
                                        if (kind == 13f) {
                                            diffuseColor = vec4f(mix(vec3f(0.018f, 0.035f, 0.06f),
                                                    vec3f(0.091f, 0.074f, 0.064f), vec3(fract(seed * 8.63f)))
                                                * fragmentIn.vMetal.y, diffuseColor.w);
                                        } else {
                                            if (kind == 14f) {
                                                diffuseColor = vec4f(vec3f(0.046f, 0.033f, 0.022f)
                                                    * fragmentIn.vMetal.y * (0.15f + 1.4f * fract(seed * 3.97f)),
                                                    diffuseColor.w);
                                            } else {
                                                if (kind == 15f) {
                                                    diffuseColor.x = vec3f(0.006f, 0.006f, 0.005f).x;
                                                    diffuseColor.y = vec3f(0.006f, 0.006f, 0.005f).y;
                                                    diffuseColor.z = vec3f(0.006f, 0.006f, 0.005f).z;
                                                } else {
                                                    diffuseColor.x = vec3f(0.012f, 0.013f, 0.014f).x;
                                                    diffuseColor.y = vec3f(0.012f, 0.013f, 0.014f).y;
                                                    diffuseColor.z = vec3f(0.012f, 0.013f, 0.014f).z;
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    diffuseColor = vec4f(diffuseColor.xyz * groundShade, diffuseColor.w);
    var choice: f32;
    if (glass) {
        choice = 0.136f;
    } else {
        var choice2: f32;
        if (body) {
            choice2 = mix(0.519f - 0.207f * chrome, 0.254f, paint);
        } else {
            var choice3: f32;
            if (kind == 2f) {
                choice3 = 0.212f;
            } else {
                var choice4: f32;
                if (kind == 4f || kind == 12f) {
                    choice4 = 0.322f;
                } else {
                    if (kind == 9f) {
                        choice4 = 0.284f;
                    } else {
                        choice4 = select(0.642f, 0.813f, kind == 7f || kind == 11f);
                    }
                }
                choice3 = choice4;
            }
            choice2 = choice3;
        }
        choice = choice2;
    }
    let roughnessFactor = choice;
    var metalnessFactorChoice: f32;
    if (body) {
        metalnessFactorChoice = 0.024f + 0.696f * chrome;
    } else {
        if (kind == 4f || kind == 12f) {
            metalnessFactorChoice = 0.624f;
        } else {
            metalnessFactorChoice = select(0.024f, 0.224f, kind == 9f);
        }
    }
    let metalnessFactor = metalnessFactorChoice;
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
    let totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    let totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    var outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
    if (cabin) {
        outgoingLight *= 0.191f + 0.181f * smoothstep(0.61f, 1.57f, fragmentIn.vMotion.y);
    }
    if (body && !fragmentIn.frontFacing) {
        outgoingLight = mix(vec3f(0.0024f, 0.0033f, 0.0038f), vec3f(0.016f, 0.017f, 0.016f),
            vec3(smoothstep(0.91f, 1.62f, fragmentIn.vMotion.y)));
    } else {
        if (glass || kind == 16f || (body && paint > 0.001f)) {
            let eye = normalize(fragmentIn.vViewPosition);
            let ci = clamp(abs(dot(normal, eye)), 0f, 1f);
            let fresnel = pow(1f - ci, 5f);
            let vector = transformNormalByInverseViewMatrix(reflect(-eye, normal), scene.viewMatrix);
            var footprintChoice: f32;
            if (glass) {
                footprintChoice = 0.47f;
            } else {
                if (kind == 16f) {
                    footprintChoice = 0.6f;
                } else {
                    footprintChoice = mix(1.89f, 1.16f, paint);
                }
            }
            let footprint = footprintChoice;
            let horizonRay = streetRay(vector, fragmentIn.vViewPosition, footprint);
            let environment = min(vec3f(5.2f), textureSampleLevel(reflectedStreetMap, reflectedStreetSampler,
                    horizonRay, footprint).xyz);
            if (kind == 16f) {
                outgoingLight = outgoingLight * 0.06f + environment * 0.723f;
            } else {
                if (body) {
                    let peak = max(tint.x, max(tint.y, tint.z));
                    let flake = (tint + vec3(0.024f)) / vec3(peak + 0.024f);
                    let sheen = environment * mix(flake, vec3f(1f), vec3(0.165f + 0.835f * fresnel * fresnel));
                    let film = (0.041f + 0.415f * fresnel) * groundShade;
                    let base = max(outgoingLight - reflectedLight.indirectSpecular, vec3f(0f));
                    outgoingLight = mix(outgoingLight, mix(base, sheen, vec3(film)), vec3(paint));
                } else {
                    let glazing = environment * vec3f(0.831f, 0.904f, 0.675f);
                    outgoingLight = mix(vec3f(0.007f, 0.012f, 0.011f), glazing, vec3(0.081f + 0.607f * fresnel));
                }
            }
        }
    }
    outgoingLight *= abs(fragmentIn.vMetal.w);
    outgoingLight += light;
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.vMetal.z >= 64f) {
        fragmentColor.w = 0.125f;
    } else {
        if (body) {
            fragmentColor.w = 0.5625f;
        }
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const coachPaneBeforeRainBack=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    let code = floor(fragmentIn.vCoating.x + 0.5f);
    let exposureInside = clamp(fragmentIn.vDetails.y, 0f, 1f);
    let darkness = max(exposureInside, scene.nightLevel);
    let interiorLamps = vec3f(0.96f, 0.989f, 1f) / max(scene.sceneGrade, vec3f(0.009f));
    var colour = pow(fragmentIn.vColor.xyz, vec3f(2.2f));
    var emission = vec3f(0f);
    let steel = code == 1f;
    let routeMap = code == 7f && fragmentIn.vDecal.x > 1.5f;
    let seat = code == 4f || code == 36f;
    let person = fragmentIn.vCoating.w == 13f || fragmentIn.vCoating.w == 14f;
    var uvRail = vec2f(fragmentIn.vDecal.x, 1f - fragmentIn.vDecal.y);
    if (code == 10f && !fragmentIn.frontFacing) {
        uvRail.x = 1f - uvRail.x;
    }
    if (code == 7f) {
        var sticker = abs(fragmentIn.vDecal);
        if (fragmentIn.vDecal.y < 0f && abs(fragmentIn.vDuty.w) == 9757f) {
            sticker.x += 0.09863281f;
        }
        var printed: vec4f;
        if (routeMap) {
            printed = textureSampleBias(trainNetworkMap, trainNetworkSampler, fragmentIn.vDecal - vec2f(2f, 0f),
                -0.53f);
        } else {
            printed = textureSample(trainSheetMap, trainSheetSampler, sticker);
        }
        if (printed.w < 0.355f) {
            discard;
        }
        colour = printed.xyz;
    } else {
        if (code == 8f) {
            let id = floor(fragmentIn.vDuty.w + 0.5f);
            let label = vec2f(102f * (id - floor(id / 20f) * 20f), 846f + 28f * floor(id / 20f));
            let printNumber = textureSample(trainSheetMap, trainSheetSampler, (label + uvRail * vec2f(102f, 28f))
                / vec2(2048f));
            if (printNumber.w < 0.32f) {
                discard;
            }
            colour = vec3f(0.891f, 0.907f, 0.888f);
        } else {
            if (code == 9f || code == 21f || code == 10f) {
                colour = vec3f(0.006f, 0.011f, 0.013f);
                var row: f32;
                if (code == 10f) {
                    row = fragmentIn.vDetails.x;
                } else {
                    row = fragmentIn.vDuty.z;
                }
                let codeValue3 = code != 9f;
                if (codeValue3 || fragmentIn.vDuty.y != 0f) {
                    emission = amberDots(floor(row + 0.5f), uvRail) * mix(1.123f, 0.641f, darkness);
                }
            } else {
                if (code == 11f || code == 12f || code == 13f) {
                    let red = code == 13f;
                    let diesel = fragmentIn.vDuty.w < -0.5f;
                    var endMarker: f32;
                    if (diesel) {
                        endMarker = sign(fragmentIn.vLocal.z) * fragmentIn.vDuty.y;
                    } else {
                        endMarker = fragmentIn.vDuty.y;
                    }
                    var activeLamp: bool;
                    if (red) {
                        activeLamp = endMarker < select(-0.5f, -1.5f, diesel);
                    } else {
                        activeLamp = endMarker > 0.5f;
                    }
                    if (activeLamp) {
                        let white = vec3f(1f, 0.874f, 0.708f);
                        if (red) {
                            emission = vec3f(4.215f, 0.019f, 0.005f);
                        } else {
                            emission = white * select(5.16f, 9.367f, code == 11f);
                        }
                    } else {
                        colour *= select(0.321f, 0.691f, red);
                    }
                } else {
                    if (code == 31f) {
                        if (fragmentIn.vLocal.x * fragmentIn.vDuty.x > 0.154f) {
                            emission = colour * 2.387f;
                        } else {
                            colour *= 0.133f;
                        }
                    } else {
                        if (code == 6f || code == 22f) {
                            emission = colour * select(1.84f, 1.5f, code == 6f) * mix(1f, 0.64f, darkness);
                        } else {
                            if (code == 30f) {
                                let u = fragmentIn.vLocal.z * sign(fragmentIn.vLocal.x);
                                let h = fragmentIn.vLocal.y;
                                let face = sign(u);
                                let p = vec2f(8.56f - abs(u), h - 1.975f);
                                let head = p * vec2f(1f, face);
                                let neck = length((head - vec2f(-0.322f, -0.019f)) / vec2f(0.416f, 0.404f));
                                let wings = length((head - vec2f(-0.674f, -0.813f)) / vec2f(1.151f, 0.812f));
                                let bridge = length((head - vec2f(-0.426f, -0.392f)) / vec2f(0.48f, 0.643f));
                                let bird = 1f - smoothstep(0.967f, 1.014f, min(min(neck, wings), bridge));
                                let feather = vec3f(0.013f, 0.017f, 0.032f)
                                    + vec3(0.008f * cos(floor((p.y + sin(p.x * 0.863f)) * 0.62f)));
                                colour = mix(colour, feather, vec3(bird));
                                let beak = 0.071f + 0.019f * p.x - 0.167f * p.x * p.x;
                                let bill = (1f - smoothstep(0.038f, 0.075f, abs(p.y - beak) + 0.019f * p.x))
                                    * smoothstep(-0.082f, 0.063f, p.x) * (1f - smoothstep(1.423f, 1.588f, p.x));
                                colour = mix(colour, feather, vec3(bill));
                                colour = mix(colour, vec3f(0.791f, 0.771f, 0.687f),
                                    vec3(bill * smoothstep(beak - 0.008f, beak + 0.026f, p.y)));
                                let wattles = length((p - vec2f(0.015f, -0.117f)) / vec2f(0.083f, 0.119f));
                                colour = mix(colour, vec3f(1f, 0.411f, 0.024f),
                                    vec3(1f - smoothstep(0.9f, 1.04f, wattles)));
                                let eye = length(p - vec2f(-0.098f, 0.125f));
                                colour = mix(colour, vec3f(0.236f, 0.214f, 0.207f),
                                    vec3(1f - smoothstep(0.021f, 0.039f, eye)));
                                colour = mix(colour, vec3f(0.052f, 0.189f, 0.501f),
                                    vec3(smoothstep(2.874f, 3.31f, h) * 0.856f));
                                colour *= 0.648f + 0.352f * smoothstep(0.69f, 1.389f, h);
                            } else {
                                if (code == 32f) {
                                    let fold = sin(71f * fragmentIn.vLocal.y + 4f * sin(fragmentIn.vLocal.x * 18f
                                            + 16f * fragmentIn.vLocal.y));
                                    let weave = trainGrain(floor(fragmentIn.vLocal.xy * vec2f(588f, 624f)));
                                    colour *= fragmentIn.vDuty.xyz * (1.207f + 0.116f * fold + 0.102f * weave);
                                    colour += vec3f(0.004f, 0.005f, 0.006f);
                                } else {
                                    if (code == 33f && person) {
                                        let angle = atan2(fragmentIn.vLocal.x, fragmentIn.vLocal.z - 0.007f)
                                            + sin(22f * fragmentIn.vLocal.y) * 0.076f;
                                        let strands = trainGrain(vec2f(floor(angle * 97f), fragmentIn.vDuty.w));
                                        colour *= mix(vec3f(0.297f, 0.268f, 0.242f), vec3f(6.14f, 4.7f, 3.42f),
                                            vec3(pow(fragmentIn.vDetails.x, 2.47f)));
                                        colour *= 1f + 0.32f * (strands - 0.5f) * (1f - smoothstep(0.001f, 0.022f,
                                                fwidth(angle)));
                                    } else {
                                        if (code == 34f) {
                                            emission = vec3f(0.083f, 0.132f, 0.189f);
                                        } else {
                                            if (code == 29f) {
                                                let trainGrainResult = trainGrain(vec2f(fragmentIn.vDuty.w,
                                                        53.41f));
                                                colour *= mix(vec3f(0.353f, 0.298f, 0.261f), vec3f(1.456f, 1.453f,
                                                        1.416f), vec3(trainGrainResult));
                                                if (person && fragmentIn.vLocal.y > 0.546f) {
                                                    let chin = smoothstep(0.594f, 0.687f, fragmentIn.vLocal.y);
                                                    let fringe = smoothstep(0.725f, 0.813f, fragmentIn.vLocal.y);
                                                    let cheeks
                                                        = exp(-82f * length(vec2f(abs(fragmentIn.vLocal.x)
                                                                - 0.051f, fragmentIn.vLocal.y - 0.688f)));
                                                    let socket
                                                        = exp(-88f * length(vec2f(abs(fragmentIn.vLocal.x)
                                                                - 0.031f, fragmentIn.vLocal.y - 0.705f)));
                                                    colour *= 0.63f + 0.37f * chin - 0.154f * fringe
                                                        - 0.37f * socket;
                                                    colour += vec3f(0.062f, 0.016f, 0.014f) * cheeks;
                                                    let screen = smoothstep(0.318f, 0.532f, fragmentIn.vDetails.w)
                                                        * smoothstep(0.031f, 0.089f, fragmentIn.vLocal.z);
                                                    emission += colour * vec3f(0.012f, 0.016f, 0.028f) * screen;
                                                }
                                            } else {
                                                if (code == 36f) {
                                                    let weave2 = vec2f(fragmentIn.vLocal.x + fragmentIn.vLocal.z,
                                                        fragmentIn.vLocal.y + fragmentIn.vLocal.z * 0.374f);
                                                    let focus = 1f - smoothstep(0.002f, 0.008f,
                                                        length(fwidth(weave2)));
                                                    let fleck = trainGrain(floor(weave2 * vec2f(223f, 146f)));
                                                    let yarn = trainGrain(floor(weave2 * vec2f(103f, 73f)));
                                                    colour *= 1f + focus * ((fleck - 0.5f) * 0.51f + (yarn - 0.5f)
                                                        * 0.33f);
                                                } else {
                                                    if (seat) {
                                                        let cloth
                                                            = vec2f((fragmentIn.vLocal.x + fragmentIn.vLocal.z)
                                                            * 25f, fragmentIn.vLocal.y * 29f
                                                            + (fragmentIn.vLocal.z - fragmentIn.vLocal.x) * 14f);
                                                        let diamond = loomed(cloth) * loomed(vec2f(cloth.x,
                                                                -cloth.y + 0.075f));
                                                        colour *= mix(vec3f(0.265f, 0.329f, 0.38f),
                                                            vec3f(1.739f, 1.816f, 1.94f), vec3(diamond));
                                                    } else {
                                                        if (code == 17f) {
                                                            let louvres = sin(fragmentIn.vLocal.y * 282f
                                                                + fragmentIn.vLocal.z * 188f);
                                                            colour *= 1.03f + 0.65f * louvres
                                                                * (1f - smoothstep(0.04f, 0.62f,
                                                                    fwidth(fragmentIn.vLocal.z) * 25f));
                                                        } else {
                                                            if (code == 37f) {
                                                                let plate = vec2f(fragmentIn.vLocal.x,
                                                                    fragmentIn.vLocal.y + fragmentIn.vLocal.z)
                                                                    * 45f;
                                                                let d = fract(plate) - vec2(0.5f);
                                                                let dotResult = dot(floor(plate), vec2f(1f));
                                                                let k = (dotResult - floor(dotResult / 2f) * 2f)
                                                                    * 2f - 1f;
                                                                let len
                                                                    = length(vec2f(d.x + d.y * k,
                                                                        (d.x - d.y * k) * 3.61f));
                                                                let facet = smoothstep(0.62f, 0.77f, len) - 0.54f;
                                                                let visibility = 1f - smoothstep(0.168f, 0.844f,
                                                                    length(fwidth(plate)));
                                                                colour *= 1f + visibility * (0.5f * facet
                                                                    + 0.4f * d.y);
                                                            } else {
                                                                if (code == 18f || code == 19f) {
                                                                    let ridge = select(533f, 1544f, code == 18f);
                                                                    let fibre
                                                                        = trainGrain(floor(fragmentIn.vLocal.xz
                                                                            * vec2f(327f, 571f)));
                                                                    colour *= 1f + (fibre - 0.5f) * 0.24f
                                                                        * (1f - smoothstep(0.005f, 0.018f,
                                                                            fwidth(fragmentIn.vLocal.z)));
                                                                    let weave3 = cos(ridge * fragmentIn.vLocal.x)
                                                                        * 0.162f;
                                                                    colour *= 1f + weave3 * (1f - smoothstep(0.3f,
                                                                            1.75f, fwidth(fragmentIn.vLocal.x)
                                                                            * ridge));
                                                                } else {
                                                                    if (code == 14f || steel) {
                                                                        let blemish
                                                                            = trainGrain(floor(vec2f(fragmentIn.vLocal.z * 9f, fragmentIn.vLocal.y * 197f)));
                                                                        let dust
                                                                            = trainGrain(floor(vec2f(fragmentIn.vLocal.z + fragmentIn.vDuty.w, fragmentIn.vLocal.y) * 48f));
                                                                        let patina = mix(0.043f, 0.216f,
                                                                            select(0f, 1f, code == 14f));
                                                                        colour *= 1f - patina * (0.88f - blemish
                                                                            + 0.71f * dust) * (1f - smoothstep(0.04f, 0.306f, fwidth(fragmentIn.vLocal.y)));
                                                                        colour *= mix(vec3f(0.716f, 0.647f,
                                                                                0.589f), vec3f(1f), vec3(smoothstep(0.189f, 1.64f, fragmentIn.vLocal.y)));
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    if (fragmentIn.vDuty.w < -0.5f && (steel || code == 0f || code == 7f || code == 17f || code == 14f)) {
        let bodyUV = vec2f(fragmentIn.vLocal.x + fragmentIn.vLocal.z, fragmentIn.vLocal.y);
        let rubbed = trainMottle(bodyUV * vec2f(4.3f, 7.4f));
        let drips = trainMottle(bodyUV * vec2f(44f, 2.67f) + vec2(3f));
        let sharp = 1f - smoothstep(0.006f, 0.038f, length(fwidth(bodyUV)));
        let fleck2 = trainGrain(floor(bodyUV * 187f));
        let splash = 1f - smoothstep(0.136f, 1.13f, fragmentIn.vLocal.y - 0.241f * (rubbed - 0.5f));
        let soot = smoothstep(3.37f, 3.75f, fragmentIn.vLocal.y) * (1f - smoothstep(0.23f, 3.71f,
                abs(fragmentIn.vLocal.z + 1.34f + 0.27f * rubbed)));
        var stain = 0.014f + 0.073f * rubbed + 0.08f * drips * sharp + 0.096f * (fleck2 - 0.5f) * sharp;
        stain += splash * (0.211f + 0.34f * drips) + soot * (0.242f + 0.351f * rubbed);
        colour = mix(colour, vec3f(0.046f, 0.029f, 0.018f), vec3(clamp(stain, 0f, 0.848f)));
    }
    diffuseColor = vec4f(colour, diffuseColor.w);
    var normal = normalize(fragmentIn.vNormal);
    if (!(dot(normal, normal) > 0.01f)) {
        normal = scene.viewMatrix[1].xyz;
    }
    let trainEye = normalize(fragmentIn.vViewPosition);
    let ci = clamp(abs(dot(normal, trainEye)), 0f, 1f);
    let nt = 1.519f;
    let ct = sqrt(1f - (1f - ci * ci) / (nt * nt));
    let rs = (ci - nt * ct) / (ci + nt * ct);
    let rp = (nt * ci - ct) / (nt * ci + ct);
    let reflectance = 0.5f * (rs * rs + rp * rp);
    let F = 2f * reflectance / (1f + reflectance);
    var reflectedTrain = trainSpecular(normal, 0.092f);
    let transmittance = select(0.878f, 0.952f, code == 16f);
    reflectedTrain = mix(vec3f(0.041f, 0.052f, 0.065f) * interiorLamps, min(vec3f(1.036f), reflectedTrain),
        vec3(scene.cabinView * 0.416f));
    diffuseColor.w = 1f - pow(transmittance, 1f / ct) * (1f - F);
    var outgoingLight = vec3f(0.008f, 0.014f, 0.017f) + reflectedTrain * vec3f(0.88f, 0.968f, 0.905f) * F
        / vec3(diffuseColor.w);
    if (routeMap) {
        outgoingLight = colour * interiorLamps * 0.395f + outgoingLight * 0.193f;
    }
    outgoingLight += emission / max(scene.sceneGrade, vec3f(0.009f));
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const coachPaneBeforeRain=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    let code = floor(fragmentIn.vCoating.x + 0.5f);
    let exposureInside = clamp(fragmentIn.vDetails.y, 0f, 1f);
    let darkness = max(exposureInside, scene.nightLevel);
    let interiorLamps = vec3f(0.96f, 0.989f, 1f) / max(scene.sceneGrade, vec3f(0.009f));
    var colour = pow(fragmentIn.vColor.xyz, vec3f(2.2f));
    var emission = vec3f(0f);
    let steel = code == 1f;
    let routeMap = code == 7f && fragmentIn.vDecal.x > 1.5f;
    let seat = code == 4f || code == 36f;
    let person = fragmentIn.vCoating.w == 13f || fragmentIn.vCoating.w == 14f;
    var uvRail = vec2f(fragmentIn.vDecal.x, 1f - fragmentIn.vDecal.y);
    if (code == 10f && !fragmentIn.frontFacing) {
        uvRail.x = 1f - uvRail.x;
    }
    if (code == 7f) {
        var sticker = abs(fragmentIn.vDecal);
        if (fragmentIn.vDecal.y < 0f && abs(fragmentIn.vDuty.w) == 9757f) {
            sticker.x += 0.09863281f;
        }
        var printed: vec4f;
        if (routeMap) {
            printed = textureSampleBias(trainNetworkMap, trainNetworkSampler, fragmentIn.vDecal - vec2f(2f, 0f),
                -0.53f);
        } else {
            printed = textureSample(trainSheetMap, trainSheetSampler, sticker);
        }
        if (printed.w < 0.355f) {
            discard;
        }
        colour = printed.xyz;
    } else {
        if (code == 8f) {
            let id = floor(fragmentIn.vDuty.w + 0.5f);
            let label = vec2f(102f * (id - floor(id / 20f) * 20f), 846f + 28f * floor(id / 20f));
            let printNumber = textureSample(trainSheetMap, trainSheetSampler, (label + uvRail * vec2f(102f, 28f))
                / vec2(2048f));
            if (printNumber.w < 0.32f) {
                discard;
            }
            colour = vec3f(0.891f, 0.907f, 0.888f);
        } else {
            if (code == 9f || code == 21f || code == 10f) {
                colour = vec3f(0.006f, 0.011f, 0.013f);
                var row: f32;
                if (code == 10f) {
                    row = fragmentIn.vDetails.x;
                } else {
                    row = fragmentIn.vDuty.z;
                }
                let codeValue3 = code != 9f;
                if (codeValue3 || fragmentIn.vDuty.y != 0f) {
                    emission = amberDots(floor(row + 0.5f), uvRail) * mix(1.123f, 0.641f, darkness);
                }
            } else {
                if (code == 11f || code == 12f || code == 13f) {
                    let red = code == 13f;
                    let diesel = fragmentIn.vDuty.w < -0.5f;
                    var endMarker: f32;
                    if (diesel) {
                        endMarker = sign(fragmentIn.vLocal.z) * fragmentIn.vDuty.y;
                    } else {
                        endMarker = fragmentIn.vDuty.y;
                    }
                    var activeLamp: bool;
                    if (red) {
                        activeLamp = endMarker < select(-0.5f, -1.5f, diesel);
                    } else {
                        activeLamp = endMarker > 0.5f;
                    }
                    if (activeLamp) {
                        let white = vec3f(1f, 0.874f, 0.708f);
                        if (red) {
                            emission = vec3f(4.215f, 0.019f, 0.005f);
                        } else {
                            emission = white * select(5.16f, 9.367f, code == 11f);
                        }
                    } else {
                        colour *= select(0.321f, 0.691f, red);
                    }
                } else {
                    if (code == 31f) {
                        if (fragmentIn.vLocal.x * fragmentIn.vDuty.x > 0.154f) {
                            emission = colour * 2.387f;
                        } else {
                            colour *= 0.133f;
                        }
                    } else {
                        if (code == 6f || code == 22f) {
                            emission = colour * select(1.84f, 1.5f, code == 6f) * mix(1f, 0.64f, darkness);
                        } else {
                            if (code == 30f) {
                                let u = fragmentIn.vLocal.z * sign(fragmentIn.vLocal.x);
                                let h = fragmentIn.vLocal.y;
                                let face = sign(u);
                                let p = vec2f(8.56f - abs(u), h - 1.975f);
                                let head = p * vec2f(1f, face);
                                let neck = length((head - vec2f(-0.322f, -0.019f)) / vec2f(0.416f, 0.404f));
                                let wings = length((head - vec2f(-0.674f, -0.813f)) / vec2f(1.151f, 0.812f));
                                let bridge = length((head - vec2f(-0.426f, -0.392f)) / vec2f(0.48f, 0.643f));
                                let bird = 1f - smoothstep(0.967f, 1.014f, min(min(neck, wings), bridge));
                                let feather = vec3f(0.013f, 0.017f, 0.032f)
                                    + vec3(0.008f * cos(floor((p.y + sin(p.x * 0.863f)) * 0.62f)));
                                colour = mix(colour, feather, vec3(bird));
                                let beak = 0.071f + 0.019f * p.x - 0.167f * p.x * p.x;
                                let bill = (1f - smoothstep(0.038f, 0.075f, abs(p.y - beak) + 0.019f * p.x))
                                    * smoothstep(-0.082f, 0.063f, p.x) * (1f - smoothstep(1.423f, 1.588f, p.x));
                                colour = mix(colour, feather, vec3(bill));
                                colour = mix(colour, vec3f(0.791f, 0.771f, 0.687f),
                                    vec3(bill * smoothstep(beak - 0.008f, beak + 0.026f, p.y)));
                                let wattles = length((p - vec2f(0.015f, -0.117f)) / vec2f(0.083f, 0.119f));
                                colour = mix(colour, vec3f(1f, 0.411f, 0.024f),
                                    vec3(1f - smoothstep(0.9f, 1.04f, wattles)));
                                let eye = length(p - vec2f(-0.098f, 0.125f));
                                colour = mix(colour, vec3f(0.236f, 0.214f, 0.207f),
                                    vec3(1f - smoothstep(0.021f, 0.039f, eye)));
                                colour = mix(colour, vec3f(0.052f, 0.189f, 0.501f),
                                    vec3(smoothstep(2.874f, 3.31f, h) * 0.856f));
                                colour *= 0.648f + 0.352f * smoothstep(0.69f, 1.389f, h);
                            } else {
                                if (code == 32f) {
                                    let fold = sin(71f * fragmentIn.vLocal.y + 4f * sin(fragmentIn.vLocal.x * 18f
                                            + 16f * fragmentIn.vLocal.y));
                                    let weave = trainGrain(floor(fragmentIn.vLocal.xy * vec2f(588f, 624f)));
                                    colour *= fragmentIn.vDuty.xyz * (1.207f + 0.116f * fold + 0.102f * weave);
                                    colour += vec3f(0.004f, 0.005f, 0.006f);
                                } else {
                                    if (code == 33f && person) {
                                        let angle = atan2(fragmentIn.vLocal.x, fragmentIn.vLocal.z - 0.007f)
                                            + sin(22f * fragmentIn.vLocal.y) * 0.076f;
                                        let strands = trainGrain(vec2f(floor(angle * 97f), fragmentIn.vDuty.w));
                                        colour *= mix(vec3f(0.297f, 0.268f, 0.242f), vec3f(6.14f, 4.7f, 3.42f),
                                            vec3(pow(fragmentIn.vDetails.x, 2.47f)));
                                        colour *= 1f + 0.32f * (strands - 0.5f) * (1f - smoothstep(0.001f, 0.022f,
                                                fwidth(angle)));
                                    } else {
                                        if (code == 34f) {
                                            emission = vec3f(0.083f, 0.132f, 0.189f);
                                        } else {
                                            if (code == 29f) {
                                                let trainGrainResult = trainGrain(vec2f(fragmentIn.vDuty.w,
                                                        53.41f));
                                                colour *= mix(vec3f(0.353f, 0.298f, 0.261f), vec3f(1.456f, 1.453f,
                                                        1.416f), vec3(trainGrainResult));
                                                if (person && fragmentIn.vLocal.y > 0.546f) {
                                                    let chin = smoothstep(0.594f, 0.687f, fragmentIn.vLocal.y);
                                                    let fringe = smoothstep(0.725f, 0.813f, fragmentIn.vLocal.y);
                                                    let cheeks
                                                        = exp(-82f * length(vec2f(abs(fragmentIn.vLocal.x)
                                                                - 0.051f, fragmentIn.vLocal.y - 0.688f)));
                                                    let socket
                                                        = exp(-88f * length(vec2f(abs(fragmentIn.vLocal.x)
                                                                - 0.031f, fragmentIn.vLocal.y - 0.705f)));
                                                    colour *= 0.63f + 0.37f * chin - 0.154f * fringe
                                                        - 0.37f * socket;
                                                    colour += vec3f(0.062f, 0.016f, 0.014f) * cheeks;
                                                    let screen = smoothstep(0.318f, 0.532f, fragmentIn.vDetails.w)
                                                        * smoothstep(0.031f, 0.089f, fragmentIn.vLocal.z);
                                                    emission += colour * vec3f(0.012f, 0.016f, 0.028f) * screen;
                                                }
                                            } else {
                                                if (code == 36f) {
                                                    let weave2 = vec2f(fragmentIn.vLocal.x + fragmentIn.vLocal.z,
                                                        fragmentIn.vLocal.y + fragmentIn.vLocal.z * 0.374f);
                                                    let focus = 1f - smoothstep(0.002f, 0.008f,
                                                        length(fwidth(weave2)));
                                                    let fleck = trainGrain(floor(weave2 * vec2f(223f, 146f)));
                                                    let yarn = trainGrain(floor(weave2 * vec2f(103f, 73f)));
                                                    colour *= 1f + focus * ((fleck - 0.5f) * 0.51f + (yarn - 0.5f)
                                                        * 0.33f);
                                                } else {
                                                    if (seat) {
                                                        let cloth
                                                            = vec2f((fragmentIn.vLocal.x + fragmentIn.vLocal.z)
                                                            * 25f, fragmentIn.vLocal.y * 29f
                                                            + (fragmentIn.vLocal.z - fragmentIn.vLocal.x) * 14f);
                                                        let diamond = loomed(cloth) * loomed(vec2f(cloth.x,
                                                                -cloth.y + 0.075f));
                                                        colour *= mix(vec3f(0.265f, 0.329f, 0.38f),
                                                            vec3f(1.739f, 1.816f, 1.94f), vec3(diamond));
                                                    } else {
                                                        if (code == 17f) {
                                                            let louvres = sin(fragmentIn.vLocal.y * 282f
                                                                + fragmentIn.vLocal.z * 188f);
                                                            colour *= 1.03f + 0.65f * louvres
                                                                * (1f - smoothstep(0.04f, 0.62f,
                                                                    fwidth(fragmentIn.vLocal.z) * 25f));
                                                        } else {
                                                            if (code == 37f) {
                                                                let plate = vec2f(fragmentIn.vLocal.x,
                                                                    fragmentIn.vLocal.y + fragmentIn.vLocal.z)
                                                                    * 45f;
                                                                let d = fract(plate) - vec2(0.5f);
                                                                let dotResult = dot(floor(plate), vec2f(1f));
                                                                let k = (dotResult - floor(dotResult / 2f) * 2f)
                                                                    * 2f - 1f;
                                                                let len
                                                                    = length(vec2f(d.x + d.y * k,
                                                                        (d.x - d.y * k) * 3.61f));
                                                                let facet = smoothstep(0.62f, 0.77f, len) - 0.54f;
                                                                let visibility = 1f - smoothstep(0.168f, 0.844f,
                                                                    length(fwidth(plate)));
                                                                colour *= 1f + visibility * (0.5f * facet
                                                                    + 0.4f * d.y);
                                                            } else {
                                                                if (code == 18f || code == 19f) {
                                                                    let ridge = select(533f, 1544f, code == 18f);
                                                                    let fibre
                                                                        = trainGrain(floor(fragmentIn.vLocal.xz
                                                                            * vec2f(327f, 571f)));
                                                                    colour *= 1f + (fibre - 0.5f) * 0.24f
                                                                        * (1f - smoothstep(0.005f, 0.018f,
                                                                            fwidth(fragmentIn.vLocal.z)));
                                                                    let weave3 = cos(ridge * fragmentIn.vLocal.x)
                                                                        * 0.162f;
                                                                    colour *= 1f + weave3 * (1f - smoothstep(0.3f,
                                                                            1.75f, fwidth(fragmentIn.vLocal.x)
                                                                            * ridge));
                                                                } else {
                                                                    if (code == 14f || steel) {
                                                                        let blemish
                                                                            = trainGrain(floor(vec2f(fragmentIn.vLocal.z * 9f, fragmentIn.vLocal.y * 197f)));
                                                                        let dust
                                                                            = trainGrain(floor(vec2f(fragmentIn.vLocal.z + fragmentIn.vDuty.w, fragmentIn.vLocal.y) * 48f));
                                                                        let patina = mix(0.043f, 0.216f,
                                                                            select(0f, 1f, code == 14f));
                                                                        colour *= 1f - patina * (0.88f - blemish
                                                                            + 0.71f * dust) * (1f - smoothstep(0.04f, 0.306f, fwidth(fragmentIn.vLocal.y)));
                                                                        colour *= mix(vec3f(0.716f, 0.647f,
                                                                                0.589f), vec3f(1f), vec3(smoothstep(0.189f, 1.64f, fragmentIn.vLocal.y)));
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    if (fragmentIn.vDuty.w < -0.5f && (steel || code == 0f || code == 7f || code == 17f || code == 14f)) {
        let bodyUV = vec2f(fragmentIn.vLocal.x + fragmentIn.vLocal.z, fragmentIn.vLocal.y);
        let rubbed = trainMottle(bodyUV * vec2f(4.3f, 7.4f));
        let drips = trainMottle(bodyUV * vec2f(44f, 2.67f) + vec2(3f));
        let sharp = 1f - smoothstep(0.006f, 0.038f, length(fwidth(bodyUV)));
        let fleck2 = trainGrain(floor(bodyUV * 187f));
        let splash = 1f - smoothstep(0.136f, 1.13f, fragmentIn.vLocal.y - 0.241f * (rubbed - 0.5f));
        let soot = smoothstep(3.37f, 3.75f, fragmentIn.vLocal.y) * (1f - smoothstep(0.23f, 3.71f,
                abs(fragmentIn.vLocal.z + 1.34f + 0.27f * rubbed)));
        var stain = 0.014f + 0.073f * rubbed + 0.08f * drips * sharp + 0.096f * (fleck2 - 0.5f) * sharp;
        stain += splash * (0.211f + 0.34f * drips) + soot * (0.242f + 0.351f * rubbed);
        colour = mix(colour, vec3f(0.046f, 0.029f, 0.018f), vec3(clamp(stain, 0f, 0.848f)));
    }
    diffuseColor = vec4f(colour, diffuseColor.w);
    var normal = normalize(fragmentIn.vNormal);
    if (!(dot(normal, normal) > 0.01f)) {
        normal = scene.viewMatrix[1].xyz;
    }
    let trainEye = normalize(fragmentIn.vViewPosition);
    let ci = clamp(abs(dot(normal, trainEye)), 0f, 1f);
    let nt = 1.519f;
    let ct = sqrt(1f - (1f - ci * ci) / (nt * nt));
    let rs = (ci - nt * ct) / (ci + nt * ct);
    let rp = (nt * ci - ct) / (nt * ci + ct);
    let reflectance = 0.5f * (rs * rs + rp * rp);
    let F = 2f * reflectance / (1f + reflectance);
    var transmittance: f32;
    if (code == 16f) {
        transmittance = 0.934f;
    } else {
        transmittance = select(0.607f, 0.646f, code == 15f);
    }
    var reflectedTrain = trainSpecular(normal, 0.092f);
    reflectedTrain *= 1f - 0.962f * exposureInside;
    diffuseColor.w = 1f - pow(transmittance, 1f / ct) * (1f - F);
    var outgoingLight = vec3f(0.008f, 0.014f, 0.017f) + reflectedTrain * vec3f(0.88f, 0.968f, 0.905f) * F
        / vec3(diffuseColor.w);
    if (routeMap) {
        outgoingLight = colour * interiorLamps * 0.395f + outgoingLight * 0.193f;
    }
    outgoingLight += emission / max(scene.sceneGrade, vec3f(0.009f));
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const windscreenBeforeRain=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoatMitFloor}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    let groundShade = mix(0.36f, 1f, smoothstep(0.066f, 0.644f, fragmentIn.vMotion.y));
    let seed = fract(fragmentIn.vMetal.z * 0.618033f);
    let light = vec3f(0f);
    diffuseColor.x = vec3f(0.016f, 0.026f, 0.029f).x;
    diffuseColor.y = vec3f(0.016f, 0.026f, 0.029f).y;
    diffuseColor.z = vec3f(0.016f, 0.026f, 0.029f).z;
    diffuseColor = vec4f(diffuseColor.xyz * groundShade, diffuseColor.w);
    var normal = normalize(fragmentIn.vNormal);
    if (!(dot(normal, normal) > 0.01f)) {
        normal = scene.viewMatrix[1].xyz;
    }
    let eye = normalize(fragmentIn.vViewPosition);
    let ci = clamp(abs(dot(normal, eye)), 0f, 1f);
    let vector = transformNormalByInverseViewMatrix(reflect(-eye, normal), scene.viewMatrix);
    let footprint = 0.47f;
    let horizonRay = streetRay(vector, fragmentIn.vViewPosition, footprint);
    let environment = min(vec3f(5.2f), textureSampleLevel(reflectedStreetMap, reflectedStreetSampler, horizonRay,
            footprint).xyz);
    let glazing = environment * vec3f(0.831f, 0.904f, 0.675f);
    let nt = 1.521f;
    let ct = sqrt(1f - (1f - ci * ci) / (nt * nt));
    let a = (ci - nt * ct) / (ci + nt * ct);
    let b = (nt * ci - ct) / (nt * ci + ct);
    let f = 0.5f * (a * a + b * b);
    let specular = 2f * f / (1f + f);
    let transmission = mix(0.486f + 0.13f * seed, 0.797f, smoothstep(-0.37f, 0.25f, fragmentIn.vMotion.z));
    diffuseColor.w = 1f - pow(transmission, 1f / ct) * (1f - specular);
    var outgoingLight = vec3f(0.006f, 0.01f, 0.009f) + glazing * specular / vec3(diffuseColor.w);
    outgoingLight *= abs(fragmentIn.vMetal.w);
    outgoingLight += light;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const vehicleStartup=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let finish = textureSample(mapMap, mapSampler, fragmentIn.vMapUv).xyz;
    let tint = fragmentIn.vColor.xyz;
    let kind = floor(fragmentIn.vMetal.x + 0.5f);
    let body = kind == 0f || kind == 5f;
    let glass = kind == 1f;
    var paint: f32;
    if (kind == 5f) {
        paint = 1f;
    } else {
        paint = smoothstep(0.167f, 0.874f, finish.y);
    }
    var chrome: f32;
    if (kind == 0f) {
        chrome = smoothstep(0.917f, 1f, finish.z) * (1f - paint);
    } else {
        chrome = 0f;
    }
    let groundShade = mix(0.36f, 1f, smoothstep(0.066f, 0.644f, fragmentIn.vMotion.y));
    let seed = fract(fragmentIn.vMetal.z * 0.618033f);
    let cabin = kind == 8f || kind == 10f || kind == 13f || kind == 14f || kind == 15f;
    var light = vec3f(0f);
    if (body) {
        let bound = vec3(0.006f + pow(finish.x, 2.14f) * (0.47f + 0.47f * smoothstep(0.18f, 0.49f, finish.z)));
        let pearl = smoothstep(0.33f, 0.91f, dot(tint, vec3f(0.213f, 0.715f, 0.072f)));
        let dust = (0.017f + 0.061f * seed) * (1f - smoothstep(0.156f, 0.688f, fragmentIn.vMotion.y));
        let coatColour = mix(tint * (1f - 0.168f * pearl), vec3f(0.158f, 0.143f, 0.127f), vec3(dust));
        var diffuseColorChoice: vec3f;
        if (kind == 5f) {
            diffuseColorChoice = coatColour;
        } else {
            diffuseColorChoice = mix(bound, coatColour * pow(max(0.003f, finish.x), 1.236f), vec3(paint));
        }
        diffuseColor = vec4f(diffuseColorChoice, diffuseColor.w);
    } else {
        if (glass) {
            diffuseColor.x = vec3f(0.016f, 0.026f, 0.029f).x;
            diffuseColor.y = vec3f(0.016f, 0.026f, 0.029f).y;
            diffuseColor.z = vec3f(0.016f, 0.026f, 0.029f).z;
        } else {
            if (kind == 2f) {
                let plastic = textureSample(headlightsMap, headlightsSampler, fragmentIn.vMapUv).xyz;
                diffuseColor = vec4f(plastic, diffuseColor.w);
                light = plastic * select(0.119f, 0.044f, fragmentIn.vMotion.z > 0f);
                if (fragmentIn.vMotion.z < 0f && fragmentIn.vMetal.w < 0f) {
                    light += vec3f(3.43f, 0.044f, 0.016f) * smoothstep(0.08f, 0.481f, plastic.x - plastic.y);
                }
                light += vehicleLens(plastic, fragmentIn.vMotion.z, fragmentIn.vMetal);
            } else {
                if (kind == 4f) {
                    diffuseColor = vec4f(vec3f(0.673f, 0.676f, 0.669f) * fragmentIn.vMetal.y, diffuseColor.w);
                } else {
                    if (kind == 6f) {
                        let floorResult = floor(fragmentIn.vMetal.z * 0.125f);
                        let place = vec2f(fragmentIn.vMetal.z - floor(fragmentIn.vMetal.z / 8f) * 8f, floorResult
                            - floor(floorResult / 8f) * 8f);
                        diffuseColor = vec4f(textureSample(numbersMap, numbersSampler, (fragmentIn.vMapUv + place)
                                * 0.125f).xyz, diffuseColor.w);
                    } else {
                        if (kind == 7f) {
                            let ring = 1f - smoothstep(0.537f, 0.624f, length(fragmentIn.vMapUv));
                            diffuseColor = vec4f(mix(vec3f(0.021f, 0.02f, 0.0195f), vec3f(0.237f, 0.221f, 0.21f),
                                    vec3(ring)), diffuseColor.w);
                        } else {
                            if (kind == 11f) {
                                var axle: f32;
                                if (fragmentIn.vMotion.z < 0.5f * (scene.axles.x + scene.axles.y)) {
                                    axle = scene.axles.x;
                                } else {
                                    axle = scene.axles.y;
                                }
                                let radius = length(fragmentIn.vMotion.yz - vec2f(scene.axles.z, axle))
                                    / scene.axles.z;
                                let wear = smoothstep(0.682f, 0.891f, radius) * (1f - smoothstep(0.925f, 0.986f,
                                        radius));
                                diffuseColor = vec4f(mix(vec3f(0.94f, 0.97f, 1f), vec3f(1.48f, 1.391f, 1.282f),
                                        vec3(wear)) * (fragmentIn.vMetal.y * fragmentIn.vMetal.y),
                                    diffuseColor.w);
                            } else {
                                if (kind == 8f || kind == 9f || kind == 12f || kind == 16f) {
                                    diffuseColor
                                        = vec4f(vec3f(0.98f, 1f, 1.035f) * (fragmentIn.vMetal.y
                                            * fragmentIn.vMetal.y), diffuseColor.w);
                                } else {
                                    if (kind == 10f) {
                                        diffuseColor = vec4f(mix(vec3f(0.112f, 0.058f, 0.033f),
                                                vec3f(0.595f, 0.334f, 0.225f), vec3(seed)) * fragmentIn.vMetal.y,
                                            diffuseColor.w);
                                    } else {
                                        if (kind == 13f) {
                                            diffuseColor = vec4f(mix(vec3f(0.018f, 0.035f, 0.06f),
                                                    vec3f(0.091f, 0.074f, 0.064f), vec3(fract(seed * 8.63f)))
                                                * fragmentIn.vMetal.y, diffuseColor.w);
                                        } else {
                                            if (kind == 14f) {
                                                diffuseColor = vec4f(vec3f(0.046f, 0.033f, 0.022f)
                                                    * fragmentIn.vMetal.y * (0.15f + 1.4f * fract(seed * 3.97f)),
                                                    diffuseColor.w);
                                            } else {
                                                if (kind == 15f) {
                                                    diffuseColor.x = vec3f(0.006f, 0.006f, 0.005f).x;
                                                    diffuseColor.y = vec3f(0.006f, 0.006f, 0.005f).y;
                                                    diffuseColor.z = vec3f(0.006f, 0.006f, 0.005f).z;
                                                } else {
                                                    diffuseColor.x = vec3f(0.012f, 0.013f, 0.014f).x;
                                                    diffuseColor.y = vec3f(0.012f, 0.013f, 0.014f).y;
                                                    diffuseColor.z = vec3f(0.012f, 0.013f, 0.014f).z;
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    diffuseColor = vec4f(diffuseColor.xyz * groundShade, diffuseColor.w);
    var choice: f32;
    if (glass) {
        choice = 0.136f;
    } else {
        var choice2: f32;
        if (body) {
            choice2 = mix(0.519f - 0.207f * chrome, 0.254f, paint);
        } else {
            var choice3: f32;
            if (kind == 2f) {
                choice3 = 0.212f;
            } else {
                var choice4: f32;
                if (kind == 4f || kind == 12f) {
                    choice4 = 0.322f;
                } else {
                    if (kind == 9f) {
                        choice4 = 0.284f;
                    } else {
                        choice4 = select(0.642f, 0.813f, kind == 7f || kind == 11f);
                    }
                }
                choice3 = choice4;
            }
            choice2 = choice3;
        }
        choice = choice2;
    }
    let roughnessFactor = choice;
    var metalnessFactorChoice: f32;
    if (body) {
        metalnessFactorChoice = 0.024f + 0.696f * chrome;
    } else {
        if (kind == 4f || kind == 12f) {
            metalnessFactorChoice = 0.624f;
        } else {
            metalnessFactorChoice = select(0.024f, 0.224f, kind == 9f);
        }
    }
    let metalnessFactor = metalnessFactorChoice;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
${Shading.surfaceProperties}
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
    let iblIrradiance = vec3f(0f);
    var irradiance = getAmbientLightIrradiance(scene.ambientLightColor);
    let hemisphereLight = scene.hemisphereLights[0];
    irradiance += getHemisphereLightIrradiance(hemisphereLight, geometryNormal) * vec3f(0.911f, 0.962f, 1.043f);
    let radiance = vec3f(0f);
    RE_IndirectDiffuse_Physical(irradiance, material, &reflectedLight);
    RE_IndirectSpecular_Physical(radiance, iblIrradiance, material, &reflectedLight);
${Shading.localIrradianceRoad}
${Shading.distanceFade}
    let totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    let totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    var outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
    if (cabin) {
        outgoingLight *= 0.191f + 0.181f * smoothstep(0.61f, 1.57f, fragmentIn.vMotion.y);
    }
    if (body && !fragmentIn.frontFacing) {
        outgoingLight = mix(vec3f(0.0024f, 0.0033f, 0.0038f), vec3f(0.016f, 0.017f, 0.016f),
            vec3(smoothstep(0.91f, 1.62f, fragmentIn.vMotion.y)));
    } else {
        if (glass || kind == 16f || (body && paint > 0.001f)) {
            let eye = normalize(fragmentIn.vViewPosition);
            let ci = clamp(abs(dot(normal, eye)), 0f, 1f);
            let fresnel = pow(1f - ci, 5f);
            let vector = transformNormalByInverseViewMatrix(reflect(-eye, normal), scene.viewMatrix);
            var footprintChoice: f32;
            if (glass) {
                footprintChoice = 0.47f;
            } else {
                if (kind == 16f) {
                    footprintChoice = 0.6f;
                } else {
                    footprintChoice = mix(1.89f, 1.16f, paint);
                }
            }
            let footprint = footprintChoice;
            let horizonRay = streetRay(vector, fragmentIn.vViewPosition, footprint);
            let environment = min(vec3f(5.2f), textureSampleLevel(reflectedStreetMap, reflectedStreetSampler,
                    horizonRay, footprint).xyz);
            if (kind == 16f) {
                outgoingLight = outgoingLight * 0.06f + environment * 0.723f;
            } else {
                if (body) {
                    let peak = max(tint.x, max(tint.y, tint.z));
                    let flake = (tint + vec3(0.024f)) / vec3(peak + 0.024f);
                    let sheen = environment * mix(flake, vec3f(1f), vec3(0.165f + 0.835f * fresnel * fresnel));
                    let film = (0.041f + 0.415f * fresnel) * groundShade;
                    let base = max(outgoingLight - reflectedLight.indirectSpecular, vec3f(0f));
                    outgoingLight = mix(outgoingLight, mix(base, sheen, vec3(film)), vec3(paint));
                } else {
                    let glazing = environment * vec3f(0.831f, 0.904f, 0.675f);
                    outgoingLight = mix(vec3f(0.007f, 0.012f, 0.011f), glazing, vec3(0.081f + 0.607f * fresnel));
                }
            }
        }
    }
    outgoingLight *= abs(fragmentIn.vMetal.w);
    outgoingLight += light;
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.vMetal.z >= 64f) {
        fragmentColor.w = 0.125f;
    } else {
        if (body) {
            fragmentColor.w = 0.5625f;
        }
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const mooringStartup=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.faceDirection}
${Shading.basis}
    let material = BlinnPhongMaterial(diffuseColor.xyz, scene.specular, scene.shininess, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSun}
    RE_Direct_BlinnPhong(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
    let iblIrradiance = vec3f(0f);
    var irradiance = getAmbientLightIrradiance(scene.ambientLightColor);
    let hemisphereLight = scene.hemisphereLights[0];
    irradiance += getHemisphereLightIrradiance(hemisphereLight, geometryNormal) * vec3f(0.911f, 0.962f, 1.043f);
    irradiance += iblIrradiance;
    RE_IndirectDiffuse_BlinnPhong(irradiance, material, &reflectedLight);
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    let viewer = normalize(fragmentIn.vViewPosition);
    let glance = 1f - clamp(abs(dot(viewer, normal)), 0f, 1f);
    let g = viewToWorldRotation() * reflect(-viewer, normal);
    let pane = 1f - smoothstep(0.052f, 0.126f, diffuseColor.y);
    let skyRay = smoothstep(-0.17f, 0.44f, g.y);
    outgoingLight *= 1f - pane * 0.573f;
    if (scene.moorMode > 0.5f) {
        let vesselNormal = viewToWorldRotation() * normal;
        let up = max(0f, vesselNormal.y);
        let lightEdge = (1f - smoothstep(0.11f, 0.352f, scene.moorSun.y)) * smoothstep(-0.061f, 0.023f,
            scene.moorSun.y);
        let extent = smoothstep(0.12f, 0.64f, diffuseColor.y) * lightEdge;
        let bevel = smoothstep(-0.266f, 0.836f, dot(vesselNormal, scene.moorSun));
        let sparkle = vec3f(1f, 0.732f, 0.347f) * (0.6f * bevel + 0.046f) * (1f - smoothstep(0.357f, 0.942f,
                scene.moorCloud));
        outgoingLight += (vec3f(0.287f, 0.317f, 0.372f) * (0.45f + 0.76f * up) + sparkle) * extent;
    }
    outgoingLight += vec3f(0.067f, 0.112f, 0.141f) * skyRay * pane * (0.197f + 0.583f * glance);
    outgoingLight += vec3f(0.076f, 0.083f, 0.087f) * glance * glance * glance * skyRay;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const vehicleShadow=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    diffuseColor *= fragmentIn.vColor;
    var reflectedLight: ReflectedLight;
    reflectedLight.indirectDiffuse += vec3f(1f);
    reflectedLight.indirectDiffuse *= diffuseColor.xyz;
    let outgoingLight = reflectedLight.indirectDiffuse;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const autumnLeafNoRelief=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let x = fragmentIn.fallenLeaf.x * 2f - 1f;
    let h = fragmentIn.fallenLeaf.y;
    if (fragmentIn.fallenLeaf.z > 0.5f) {
        let a = atan2(x, h - 0.43f);
        let lobes = 0.791f + 0.169f * cos(5f * a) + 0.061f * cos(13f * a);
        if (x * x + 4f * (h - 0.5f) * (h - 0.5f) > lobes) {
            discard;
        }
    } else {
        let span = 3.87f * h * (1f - h) * (1.23f - 0.52f * h);
        if (abs(x) > span) {
            discard;
        }
        let rib = abs(fract(7f * h - 1.57f * abs(x)) - 0.5f);
        diffuseColor = vec4f(diffuseColor.xyz * (0.914f + 0.191f * (1f - smoothstep(0.012f, 0.12f, rib))),
            diffuseColor.w);
    }
    diffuseColor = vec4f(diffuseColor.xyz * (1f + 0.327f * (1f - smoothstep(0.009f, 0.049f, abs(x) + 0.02f * h))),
        diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`
