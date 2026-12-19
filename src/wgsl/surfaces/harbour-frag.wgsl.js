import * as Shading from './shading.wgsl.js'

export const lambert=`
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
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const ferryDial=`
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
    let iron = clockMask(fragmentIn.clockPoint);
    let glass = outgoingLight + luminous(vec3f(0.784f, 0.88f, 0.941f));
    outgoingLight = mix(glass, outgoingLight * vec3f(0.016f, 0.029f, 0.035f), vec3(iron));
    fragmentColor = vec4f(outgoingLight, 1f);
    if (scene.nightLevel > 0.024f && iron < 0.5f) {
        fragmentColor.w = 0.625f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const quayEnsign=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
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

export const airportAlloy=`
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
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const airportPane=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
${Shading.faceDirectionLookoutRail}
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
    let outward = normalize(viewToWorldRotation() * normal);
    let sight = normalize(viewToWorldRotation() * fragmentIn.vViewPosition);
    let fall = pow(1f - abs(dot(outward, sight)), 4f);
    var ray = reflect(-sight, outward);
    let scroll = sin(fragmentIn.terminalUV.x * 3.621f) * 0.0019f + cos(fragmentIn.terminalUV.y * 2.127f)
        * 0.0013f;
    ray = normalize(ray + vec3f(-ray.z, 0.172f, ray.x) * scroll);
    var reflected = min(vec3f(2.2f), textureSampleLevel(reflectedStreetMap, reflectedStreetSampler,
            streetRay(ray, fragmentIn.vViewPosition, 0.86f), 0.86f).xyz);
    if (scene.weatherMode > 0.5f) {
        let weight = smoothstep(0.076f, 0.243f, ray.y);
        let exteriorSkyResult = exteriorSky(ray, 0.854f);
        reflected = mix(reflected, exteriorSkyResult, vec3(0.766f * weight));
    }
    let tint = vec3f(0.749f, 0.921f, 0.981f);
    let derivative = max(vec2f(0.00022f), fwidth(fragmentIn.terminalUV));
    let frit = 1f - smoothstep(0.029f, 0.035f + derivative.y * 0.714f, abs(fragmentIn.terminalUV.y - 1.071f));
    let satin = 1f - smoothstep(0.018f, 0.024f + derivative.y * 0.714f, abs(fragmentIn.terminalUV.y - 1.137f));
    let enamel = min(1f, frit + 0.564f * satin) * min(1f, 0.061f / derivative.y);
    outgoingLight = outgoingLight * 0.233f + reflected * tint * (0.566f + 0.252f * fall);
    outgoingLight = mix(outgoingLight, vec3f(0.663f, 0.713f, 0.692f), vec3(enamel * 0.667f));
    diffuseColor.w = clamp(select(0.22f, 0.418f, fragmentIn.frontFacing) + fall * 0.524f + enamel * 0.339f,
        0.184f, 0.941f);
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, 1f);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const airportClad=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let q = fragmentIn.terminalUV / vec2f(1.556f, 0.859f);
    let gap = abs(fract(q + vec2(0.5f)) - vec2(0.5f));
    let delta = max(0.00013f, 0.647f * max(fwidth(q.x), fwidth(q.y)));
    let seam = (1f - smoothstep(0.003f, 0.005f + delta, min(gap.x, gap.y))) * min(1f, 0.009f / delta);
    let run = 1f - smoothstep(0.003f, 0.072f + delta, gap.y);
    let dirt = textureSample(claddingGrainMap, claddingGrainSampler, fragmentIn.terminalUV * vec2f(0.426f,
            0.081f)).x;
    let key = fract(sin(dot(floor(q), vec2f(1.724f, 7.163f))) * 617.383f);
    let stud = abs(gap - vec2f(0.044f, 0.079f));
    let bolt = (1f - smoothstep(0.004f, 0.006f + delta, length(stud))) * min(1f, 0.008f / delta);
    diffuseColor = vec4f(diffuseColor.xyz * ((0.943f + 0.057f * key) * (0.91f + 0.167f * dirt)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.461f * seam - (0.097f + 0.149f * dirt) * run - 0.559f * bolt),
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
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const airportFloor=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let tile = fragmentIn.terminalUV / vec2(0.614f);
    let gap = abs(fract(tile + vec2(0.5f)) - vec2(0.5f)) * 0.614f;
    let delta = max(0.0001f, max(fwidth(fragmentIn.terminalUV.x), fwidth(fragmentIn.terminalUV.y)));
    let joint = (1f - smoothstep(0.0012f, 0.0024f + 0.63f * delta, min(gap.x, gap.y))) * min(1f, 0.0041f / delta);
    let fleck = textureSample(chipsMap, chipsSampler, fragmentIn.terminalUV * 1.36f).xyz;
    let haze = textureSample(chipsMap, chipsSampler, fragmentIn.terminalUV * 0.173f).x;
    let key = fract(113.72f * sin(dot(floor(tile), vec2f(37.41f, 23.07f))));
    let bands = min(abs(fragmentIn.terminalUV.y - 3.684f), abs(fragmentIn.terminalUV.y - 9.824f));
    let inlay = 1f - smoothstep(0.28f, 0.307f + delta, bands);
    diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.135f, 0.197f, 0.226f), vec3(inlay * 0.628f)),
        diffuseColor.w);
    let arc = fragmentIn.terminalUV.y - 6.173f - 0.74f * sin(fragmentIn.terminalUV.x * 0.178f);
    let copper = 1f - smoothstep(0.842f, 0.853f + delta, abs(arc));
    let bronze = 1f - smoothstep(0.016f, 0.027f + delta, abs(abs(arc) - 0.923f));
    diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.517f, 0.259f, 0.153f),
            vec3(0.739f * copper + 0.862f * bronze)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * ((vec3(0.783f + 0.083f * key + 0.182f * haze) + fleck * 0.238f)
            * (1f - 0.329f * joint)), diffuseColor.w);
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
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
    let upright = viewToWorldRotation() * normal;
    let fill = vec3f(0.323f, 0.312f, 0.291f) * (0.934f + 0.243f * upright.y);
    outgoingLight = outgoingLight * 0.564f + diffuseColor.xyz * fill / max(scene.sceneGrade, vec3f(0.012f));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.27734375f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const airportInside=`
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
    let upright = viewToWorldRotation() * normal;
    let fill = vec3f(0.323f, 0.312f, 0.291f) * (0.934f + 0.243f * upright.y);
    outgoingLight = outgoingLight * 0.564f + diffuseColor.xyz * fill / max(scene.sceneGrade, vec3f(0.012f));
    let panel = fragmentIn.terminalUV / vec2(0.606f);
    let gap = abs(fract(panel + vec2(0.5f)) - vec2(0.5f));
    let fw = max(0.0001f, max(fwidth(panel.x), fwidth(panel.y)));
    let seam = (1f - smoothstep(0.0022f, 0.0052f + 0.633f * fw, min(gap.x, gap.y))) * min(1f, 0.0078f / fw);
    let shade = fract(909.03f * sin(dot(floor(panel), vec2f(5.23f, 23.77f))));
    let ceiling = step(upright.y, -0.993f);
    outgoingLight *= 1f + ceiling * (0.111f + shade * 0.043f - 0.372f * seam);
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.6171875f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const airportWalk=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let p = fragmentIn.terminalUV;
    let grid = p / vec2f(1.382f, 0.746f);
    let seam = abs(fract(grid + vec2(0.5f)) - vec2(0.5f)) * vec2f(1.382f, 0.746f);
    let aa = max(0.0001f, 0.58f * max(fwidth(p.x), fwidth(p.y)));
    let joint = (1f - smoothstep(0.0028f, 0.0051f + aa, min(seam.x, seam.y))) * min(1f, 0.0073f / aa);
    let chip = textureSample(pathAggregateMap, pathAggregateSampler, p * 0.41f).y;
    let stain = textureSample(pathAggregateMap, pathAggregateSampler, p * 0.148f).x;
    let base = fract(887.43f * sin(dot(floor(grid), vec2f(23.47f, 13.85f))));
    let run = 1f - smoothstep(0.036f, 0.041f + aa, abs(p.y + 0.457f));
    let slot = 1f - smoothstep(0.153f, 0.219f + aa * 22f, abs(fract(p.x * 26.38f) - 0.5f));
    let wear = smoothstep(0.273f, 0.713f, chip + 0.214f * stain);
    diffuseColor = vec4f(diffuseColor.xyz * (0.65f + 0.116f * base + 0.676f * chip + 0.119f * stain),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - joint * (0.634f - 0.307f * wear)), diffuseColor.w);
    diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.114f, 0.127f, 0.136f) * (1f - 0.81f * slot), vec3(run)),
        diffuseColor.w);
    var route = 1000f;
    route = min(route, segmentDistance(fragmentIn.terminalUV, vec2f(-21.7f, 62.3f), vec2f(15f, 63.2f)));
    route = min(route, segmentDistance(fragmentIn.terminalUV, vec2f(15f, 63.2f), vec2f(149f, 63.6f)));
    route = min(route, segmentDistance(fragmentIn.terminalUV, vec2f(149f, 63.6f), vec2f(149f, 83f)));
    let stripe = 1f - smoothstep(0.102f, 0.122f + aa, route);
    diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.022f, 0.318f, 0.153f) * (0.832f + 0.212f * wear),
            vec3(stripe)), diffuseColor.w);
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
    let totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    let totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    var outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
    outgoingLight = mix(outgoingLight, diffuseColor.xyz * 0.719f,
        vec3(smoothstep(0.264f, 0.851f, scene.nightLevel)));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.375f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const airportScreen=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let windowScreen = fragmentIn.screenMetres;
    var aperture = windowScreen * 13.43f;
    let floorResult = floor(aperture.y);
    aperture.x += 0.5f * (floorResult - floor(floorResult / 2f) * 2f);
    let span = max(vec2f(0.0001f), fwidth(windowScreen));
    let width = max(span.x, span.y);
    let hole = length(fract(aperture) - vec2(0.5f));
    let cut = 1f - smoothstep(0.261f - 0.2f * width, 0.314f + 0.2f * width, hole);
    let coverage = mix(cut, 0.268f, smoothstep(0.014f, 0.048f, width));
    let edge = abs(fract(windowScreen / vec2f(1.171f, 1.878f) + vec2(0.5f)) - vec2(0.5f));
    let joint = 1f - smoothstep(0.002f, 0.008f + min(0.042f, width * 0.24f), min(edge.x, edge.y));
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.71f * coverage - 0.163f * joint), diffuseColor.w);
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

export const portersScreen=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
${Shading.faceDirectionLookoutRail}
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
    var p = fragmentIn.guardPosition * vec2f(35.714f, 41.239f);
    let scale = max(0.006f, length(fwidth(p)));
    let floorResult = floor(p.y);
    p.x += 0.5f * (floorResult - floor(floorResult / 2f) * 2f);
    let distanceToRim = length((fract(p) - vec2(0.5f)) * vec2f(1f, 0.866025f)) - 0.338f;
    let feather = 0.359f * scale;
    let hole = 1f - smoothstep(-feather, feather, distanceToRim);
    let clear = mix(hole, 0.4144f, smoothstep(0.273f, 0.94f, scale));
    let facing = abs(dot(normal, normalize(fragmentIn.vViewPosition)));
    diffuseColor.w = 1f - clear * smoothstep(0f, 0.361f, facing);
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const bridgePaint=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let site = fragmentIn.spanPoint;
    let depth = abs(abs(site.x) - 16.45f);
    let runs = riverNoise(vec2f(site.z * 4.24f + site.x * 0.774f, site.y * 0.24f));
    let oxide = riverNoise(site.xz * 1.36f + vec2(site.y * 0.76f));
    let grime = smoothstep(0.49f, 0.932f, runs * 0.764f + oxide * 0.34f);
    let line = fract((-site.z + 2.4f) / 12.192f);
    let pixel = min(0.5f, fwidth(site.z) / 12.192f);
    let joint = (1f - smoothstep(0.002f, 0.005f + pixel, min(line, 1f - line))) * (1f - smoothstep(0f, 0.049f,
            pixel));
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.94f, 0.956f, 0.961f), vec3f(0.627f, 0.534f, 0.451f),
            vec3(grime * 0.627f)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.31f * joint * (1f - smoothstep(0.115f, 0.49f, depth))),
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
    let chain = -fragmentIn.spanPoint.z;
    let db = abs(chain - 792.1f);
    var road: f32;
    if (db < 122f) {
        road = 46.26f - 0.05f * db * db / 244f;
    } else {
        road = 43.21f - 0.05f * (db - 122f);
    }
    let below = road - fragmentIn.spanPoint.y;
    let rim = abs(fragmentIn.spanPoint.x);
    let centre = 1f - smoothstep(6f, 18f, rim);
    let shade = smoothstep(0.16f, 1.28f, below) * (1f - smoothstep(4f, 31f, below));
    let ambient = (1f - shade * (0.355f + 0.371f * centre)) * (0.975f - 0.23f * centre * smoothstep(-0.1f, 3f,
            below));
    let bounce = vec3f(0.016f, 0.048f, 0.051f) * smoothstep(0.4f, 3f, below) * (1f - smoothstep(2f, 34f,
            fragmentIn.spanPoint.y));
    reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * ambient * vec3f(0.85f, 0.95f, 1.012f)
        + diffuseColor.xyz * bounce;
    let viewRange = length(fragmentIn.vViewPosition);
    let distant = smoothstep(62f, 240f, viewRange);
    if (scene.spanReady != 0u) {
        let incoming = fragmentIn.spanIrradiance.xyz * 1.21f * fragmentIn.spanIrradiance.xyz;
        let access = mix(fragmentIn.spanIrradiance.w, 1f, scene.spanClimate);
        var indirect = incoming * mix(vec3f(1.09f, 1.126f, 1.189f), vec3f(0.907f, 0.991f, 1.062f), vec3(distant));
        indirect += mix(vec3f(0.037f, 0.045f, 0.057f), vec3f(0.008f, 0.011f, 0.015f), vec3(distant));
        reflectedLight.indirectDiffuse = diffuseColor.xyz * indirect;
        reflectedLight.indirectSpecular *= clamp(0.062f + 2.59f * incoming.y, 0.09f, 0.94f);
        reflectedLight.directDiffuse *= mix(0.914f + 0.086f * access, 0.592f + 0.356f * access, distant);
        reflectedLight.directSpecular *= 0.518f + 0.41f * access;
    }
    let spanNormal = viewToWorldRotation() * normal;
    let edgeLight = smoothstep(0.23f, 0.947f, spanNormal.y);
    let frontLight = smoothstep(0.075f, 0.57f, dot(spanNormal, scene.solarAxis));
    let elevation = max(edgeLight, frontLight * 0.79f);
    var web = mix(0.447f, 0.828f, elevation);
    var occlusion = mix(0.284f, 0.622f, elevation);
    if (scene.spanClimate > 0.5f) {
        let low = 1f - smoothstep(0.095f, 0.647f, scene.solarAxis.y);
        let openWater = smoothstep(3f, 23f, below);
        let side = 1f - 0.93f * abs(spanNormal.y);
        let skyAccess = 0.32f + 0.68f * sqrt(clamp(2.02f * dot(fragmentIn.spanIrradiance.xyz,
                    fragmentIn.spanIrradiance.xyz), 0f, 1f));
        web = mix(web, 1f, mix(0.475f, 0.926f, low));
        occlusion = mix(occlusion, 0.907f, 0.67f + low * 0.242f);
        let spill = vec3f(0.179f, 0.217f, 0.247f) * side * (0.342f + 0.658f * openWater);
        reflectedLight.indirectDiffuse += spill * diffuseColor.xyz * skyAccess;
        reflectedLight.directDiffuse *= 1f + low * 0.382f * side;
        var dawn = (1f - smoothstep(0.032f, 0.248f, scene.spanSource.y)) * smoothstep(-0.023f, 0.013f,
            scene.spanSource.y);
        dawn *= 1f - smoothstep(0.433f, 0.873f, scene.spanCloud);
        let exposed = pow(smoothstep(-0.823f, 0.632f, dot(spanNormal, scene.spanSource)), 1.38f);
        let bounceLow = vec3f(1f, 0.593f, 0.112f) * dawn * (0.069f + exposed * 0.931f);
        reflectedLight.indirectDiffuse += diffuseColor.xyz * (bounceLow * 0.435f + vec3(0.12f * dawn))
            * skyAccess;
        let polished = pow(max(0f,
                dot(spanNormal, normalize(scene.spanSource
                    + normalize(viewToWorldRotation() * fragmentIn.vViewPosition)))), 12f);
        reflectedLight.directSpecular += vec3f(0.854f, 0.647f, 0.316f) * polished * dawn * skyAccess;
    }
    reflectedLight.directDiffuse *= mix(1f, web, distant);
    reflectedLight.indirectDiffuse *= mix(vec3f(1f), vec3f(0.87f, 0.965f, 1f) * occlusion, vec3(distant));
    reflectedLight.indirectSpecular *= 1f - 0.542f * distant;
    reflectedLight.directSpecular *= 1f - 0.322f * distant;
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    var accent = 0f;
    let power = smoothstep(0.842f, 0.99f, scene.fixtureNight) * step(12f, scene.fixtureHours)
        * (1f - smoothstep(23.93f, 24f, scene.fixtureHours));
    if (power > 0f) {
        let beam2 = fixtureLight(fragmentIn.fixturePoint, fragmentIn.fixtureAxis, diffuseColor.xyz);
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

export const bridgePierFace=`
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
    let q = fragmentIn.spanPoint;
    let v = q.y;
    let u = q.x + 0.463f * q.z;
    let salt = riverNoise(q.xz * 1.74f + vec2(v * 0.186f));
    let wet = 1f - smoothstep(1.29f, 1.71f, v + 0.37f * (salt - 0.4f));
    let tidal = 1f - smoothstep(0.37f, 1.05f, v + 0.29f * salt);
    let seam = abs(fract((v + 0.34f) * 0.785f) - 0.5f);
    let joint = 1f - smoothstep(0.002f, 0.017f + fwidth(v) * 0.41f, seam);
    let fine = riverNoise(q.xz * vec2f(3.72f, 4.33f) + vec2f(1f, 0.2f) * v * 0.043f);
    let rain = 0.66f * riverNoise(vec2f(u * 3.22f, v * 0.134f)) + 0.34f * riverNoise(vec2f(u * 10f, v * 0.489f));
    let drip = smoothstep(0.612f, 0.854f, rain) * smoothstep(1.47f, 7.5f, v);
    diffuseColor = vec4f(diffuseColor.xyz * (mix(vec3f(0.757f, 0.732f, 0.687f), vec3f(0.289f, 0.202f, 0.127f),
                vec3(wet)) * (1f - 0.53f * tidal) * (0.867f + 0.173f * salt + 0.072f * fine)
            * (1f - 0.271f * drip)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.195f * joint * (1f - smoothstep(0.015f, 0.34f, fwidth(v)))),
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
    let chain = -fragmentIn.spanPoint.z;
    let db = abs(chain - 792.1f);
    var road: f32;
    if (db < 122f) {
        road = 46.26f - 0.05f * db * db / 244f;
    } else {
        road = 43.21f - 0.05f * (db - 122f);
    }
    let below = road - fragmentIn.spanPoint.y;
    let rim = abs(fragmentIn.spanPoint.x);
    let centre = 1f - smoothstep(6f, 18f, rim);
    let shade = smoothstep(0.16f, 1.28f, below) * (1f - smoothstep(4f, 31f, below));
    let ambient = (1f - shade * (0.355f + 0.371f * centre)) * (0.975f - 0.23f * centre * smoothstep(-0.1f, 3f,
            below));
    let bounce = vec3f(0.016f, 0.048f, 0.051f) * smoothstep(0.4f, 3f, below) * (1f - smoothstep(2f, 34f,
            fragmentIn.spanPoint.y));
    reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * ambient * vec3f(0.85f, 0.95f, 1.012f)
        + diffuseColor.xyz * bounce;
    let viewRange = length(fragmentIn.vViewPosition);
    let distant = smoothstep(62f, 240f, viewRange);
    if (scene.spanReady != 0u) {
        let incoming = fragmentIn.spanIrradiance.xyz * 1.21f * fragmentIn.spanIrradiance.xyz;
        let access = mix(fragmentIn.spanIrradiance.w, 1f, scene.spanClimate);
        var indirect = incoming * mix(vec3f(1.09f, 1.126f, 1.189f), vec3f(0.907f, 0.991f, 1.062f), vec3(distant));
        indirect += mix(vec3f(0.037f, 0.045f, 0.057f), vec3f(0.008f, 0.011f, 0.015f), vec3(distant));
        reflectedLight.indirectDiffuse = diffuseColor.xyz * indirect;
        reflectedLight.indirectSpecular *= clamp(0.062f + 2.59f * incoming.y, 0.09f, 0.94f);
        reflectedLight.directDiffuse *= mix(0.914f + 0.086f * access, 0.592f + 0.356f * access, distant);
        reflectedLight.directSpecular *= 0.518f + 0.41f * access;
    }
    let spanNormal = viewToWorldRotation() * normal;
    let edgeLight = smoothstep(0.23f, 0.947f, spanNormal.y);
    let frontLight = smoothstep(0.075f, 0.57f, dot(spanNormal, scene.solarAxis));
    let elevation = max(edgeLight, frontLight * 0.79f);
    let skirt = smoothstep(1f, 14f, fragmentIn.spanPoint.y);
    var web = mix(0.156f, 0.718f, elevation) * mix(0.681f, 1f, skirt);
    var occlusion = mix(0.148f, 0.555f, elevation) * mix(0.562f, 1f, skirt);
    reflectedLight.indirectDiffuse *= vec3f(0.782f, 0.936f, 0.997f);
    if (scene.spanClimate > 0.5f) {
        let low = 1f - smoothstep(0.095f, 0.647f, scene.solarAxis.y);
        let openWater = smoothstep(3f, 23f, below);
        let side = 1f - 0.93f * abs(spanNormal.y);
        let skyAccess = 0.32f + 0.68f * sqrt(clamp(2.02f * dot(fragmentIn.spanIrradiance.xyz,
                    fragmentIn.spanIrradiance.xyz), 0f, 1f));
        web = mix(web, 1f, mix(0.475f, 0.926f, low));
        occlusion = mix(occlusion, 0.907f, 0.67f + low * 0.242f);
        var spill = vec3f(0.179f, 0.217f, 0.247f) * side * (0.342f + 0.658f * openWater);
        spill *= 1.47f;
        spill += vec3f(0.163f, 0.131f, 0.077f) * low * (0.26f + 0.74f * frontLight);
        reflectedLight.indirectDiffuse += spill * diffuseColor.xyz * skyAccess;
        reflectedLight.directDiffuse *= 1f + low * 0.382f * side;
        var dawn = (1f - smoothstep(0.032f, 0.248f, scene.spanSource.y)) * smoothstep(-0.023f, 0.013f,
            scene.spanSource.y);
        dawn *= 1f - smoothstep(0.433f, 0.873f, scene.spanCloud);
        let exposed = pow(smoothstep(-0.823f, 0.632f, dot(spanNormal, scene.spanSource)), 1.38f);
        let tidal2 = smoothstep(0.27f, 3.44f, fragmentIn.spanPoint.y);
        let litChannel = smoothstep(4f, 26f, below);
        var bounceLow = vec3f(1f, 0.593f, 0.112f) * dawn * (0.069f + exposed * 0.931f);
        bounceLow *= mix(0.121f, 1.09f, tidal2) * mix(0.344f, 1.058f, litChannel) * side;
        reflectedLight.indirectDiffuse += bounceLow * sqrt(diffuseColor.xyz) * skyAccess;
        reflectedLight.indirectDiffuse += vec3f(0.074f, 0.082f, 0.101f) * skyAccess * tidal2 * diffuseColor.xyz;
    }
    reflectedLight.directDiffuse *= mix(1f, web, distant);
    reflectedLight.indirectDiffuse *= mix(vec3f(1f), vec3f(0.87f, 0.965f, 1f) * occlusion, vec3(distant));
    reflectedLight.indirectSpecular *= 1f - 0.812f * distant;
    reflectedLight.directSpecular *= 1f - 0.322f * distant;
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    var accent = 0f;
    let power = smoothstep(0.842f, 0.99f, scene.fixtureNight) * step(12f, scene.fixtureHours)
        * (1f - smoothstep(23.93f, 24f, scene.fixtureHours));
    if (power > 0f) {
        let beam2 = fixtureLight(fragmentIn.fixturePoint, fragmentIn.fixtureAxis, diffuseColor.xyz);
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

export const bridgeBridgeBox=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let site = fragmentIn.spanPoint;
    let depth = abs(abs(site.x) - 16.45f);
    let runs = riverNoise(vec2f(site.z * 4.24f + site.x * 0.774f, site.y * 0.24f));
    let oxide = riverNoise(site.xz * 1.36f + vec2(site.y * 0.76f));
    let grime = smoothstep(0.49f, 0.932f, runs * 0.764f + oxide * 0.34f);
    let line = fract((-site.z + 2.4f) / 12.192f);
    let pixel = min(0.5f, fwidth(site.z) / 12.192f);
    let joint = (1f - smoothstep(0.002f, 0.005f + pixel, min(line, 1f - line))) * (1f - smoothstep(0f, 0.049f,
            pixel));
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.94f, 0.956f, 0.961f), vec3f(0.627f, 0.534f, 0.451f),
            vec3(grime * 0.627f)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.31f * joint * (1f - smoothstep(0.115f, 0.49f, depth))),
        diffuseColor.w);
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.directionalSun}
    // The broad sun map resolves a deck lip only every 20–40 cm. On
    // the outer webs intersect the light ray with its projected edge
    // instead. Offsets to the same edge line interpolate across a panel.
    let offset = fragmentIn.lipOffset;
    let eye = -(viewToWorldRotation() * fragmentIn.vViewPosition);
    let dx = dpdx(eye);
    let dy = dpdy(eye);
    let edgeX = dx + dpdx(offset);
    let edgeY = dy + dpdy(offset);
    let range = length(eye);
    if (scene.receiveShadow != 0u && range > 17f && dot(offset, offset) > 0f) {
        let axis = select(edgeX, edgeY, dot(edgeX, edgeX) < dot(edgeY, edgeY));
        let tangent = axis * inverseSqrt(max(1e-14f, dot(axis, axis)));
        let ray = scene.solarAxis - tangent * dot(tangent, scene.solarAxis);
        let projected = cross(tangent, scene.solarAxis);
        let scale = max(0.0001f, length(projected));
        let upright = projected * (sign(projected.y) / scale);
        let gap = dot(offset, upright);
        let reach = dot(offset, ray) / (scale * scale);
        let clip = scene.sunClip * vec4f(scene.cameraPosition + eye, 1f);
        let bound = max(max(abs(clip.x - 0.5f), abs(clip.y - 0.5f)), abs(clip.z - 0.5f));
        let texels = vec2f(textureDimensions(worldSunMap, 0i));
        let footprint = (scene.sunClip * vec4f(upright, 0f)).xy * texels;
        let cell = 1f / max(1f, length(footprint));
        // The whole strip between that edge and the soffit is behind
        // solid decking. Fade to the depth map only on its sunlit side.
        let blend = smoothstep(17f, 23.87f, range) * (1f - smoothstep(0.415f, 0.488f, bound))
            * (1f - smoothstep(cell, 2f * cell, gap)) * smoothstep(0.11f, 0.28f, abs(projected.y));
        if (blend > 0f && reach > 0f) {
            // A finite solar disc, integrated over the receiver pixel.
            let pixel = 0.6f * (abs(dot(upright, dx)) + abs(dot(upright, dy)));
            let width = max(0.001f, length(vec2f(pixel, 0.00465f * reach)));
            let light = smoothstep(-width, width, gap);
            var clear = 0f;
            if (light > 0f) {
                // Retest from just beyond the lip so trees, other structures
                // and moving vehicles still cast shadows on the steel.
                let step = (scene.sunClip * vec4f(scene.solarAxis, 0f)).z;
                let limit = clip.z + step * (reach + 2f * cell / scale);
                let visible = textureSampleCompareLevel(worldSunMap, worldSunSampler, clip.xy, limit);
                clear = vehicleShadow(visible * light, scene.cameraPosition + eye, geometryNormal);
            }
            directLight.color = directionalLight.color * mix(shadowFactor, clear, blend);
        }
    }
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    let chain = -fragmentIn.spanPoint.z;
    let db = abs(chain - 792.1f);
    var road: f32;
    if (db < 122f) {
        road = 46.26f - 0.05f * db * db / 244f;
    } else {
        road = 43.21f - 0.05f * (db - 122f);
    }
    let below = road - fragmentIn.spanPoint.y;
    let rim = abs(fragmentIn.spanPoint.x);
    let centre = 1f - smoothstep(6f, 18f, rim);
    let shade = smoothstep(0.16f, 1.28f, below) * (1f - smoothstep(4f, 31f, below));
    let ambient = (1f - shade * (0.355f + 0.371f * centre)) * (0.975f - 0.23f * centre * smoothstep(-0.1f, 3f,
            below));
    let bounce = vec3f(0.016f, 0.048f, 0.051f) * smoothstep(0.4f, 3f, below) * (1f - smoothstep(2f, 34f,
            fragmentIn.spanPoint.y));
    reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * ambient * vec3f(0.85f, 0.95f, 1.012f)
        + diffuseColor.xyz * bounce;
    let viewRange = length(fragmentIn.vViewPosition);
    let distant = smoothstep(62f, 240f, viewRange);
    if (scene.spanReady != 0u) {
        let incoming = fragmentIn.spanIrradiance.xyz * 1.21f * fragmentIn.spanIrradiance.xyz;
        let access = mix(fragmentIn.spanIrradiance.w, 1f, scene.spanClimate);
        var indirect = incoming * mix(vec3f(1.09f, 1.126f, 1.189f), vec3f(0.907f, 0.991f, 1.062f), vec3(distant));
        indirect += mix(vec3f(0.037f, 0.045f, 0.057f), vec3f(0.008f, 0.011f, 0.015f), vec3(distant));
        reflectedLight.indirectDiffuse = diffuseColor.xyz * indirect;
        reflectedLight.indirectSpecular *= clamp(0.062f + 2.59f * incoming.y, 0.09f, 0.94f);
        reflectedLight.directDiffuse *= mix(0.914f + 0.086f * access, 0.592f + 0.356f * access, distant);
        reflectedLight.directSpecular *= 0.518f + 0.41f * access;
    }
    let spanNormal = viewToWorldRotation() * normal;
    let edgeLight = smoothstep(0.23f, 0.947f, spanNormal.y);
    let frontLight = smoothstep(0.075f, 0.57f, dot(spanNormal, scene.solarAxis));
    let elevation = max(edgeLight, frontLight * 0.79f);
    var web = mix(0.447f, 0.828f, elevation);
    var occlusion = mix(0.284f, 0.622f, elevation);
    if (scene.spanClimate > 0.5f) {
        let low = 1f - smoothstep(0.095f, 0.647f, scene.solarAxis.y);
        let openWater = smoothstep(3f, 23f, below);
        let side = 1f - 0.93f * abs(spanNormal.y);
        let skyAccess = 0.32f + 0.68f * sqrt(clamp(2.02f * dot(fragmentIn.spanIrradiance.xyz,
                    fragmentIn.spanIrradiance.xyz), 0f, 1f));
        web = mix(web, 1f, mix(0.475f, 0.926f, low));
        occlusion = mix(occlusion, 0.907f, 0.67f + low * 0.242f);
        let spill = vec3f(0.179f, 0.217f, 0.247f) * side * (0.342f + 0.658f * openWater);
        reflectedLight.indirectDiffuse += spill * diffuseColor.xyz * skyAccess;
        reflectedLight.directDiffuse *= 1f + low * 0.382f * side;
        var dawn = (1f - smoothstep(0.032f, 0.248f, scene.spanSource.y)) * smoothstep(-0.023f, 0.013f,
            scene.spanSource.y);
        dawn *= 1f - smoothstep(0.433f, 0.873f, scene.spanCloud);
        let exposed = pow(smoothstep(-0.823f, 0.632f, dot(spanNormal, scene.spanSource)), 1.38f);
        let bounceLow = vec3f(1f, 0.593f, 0.112f) * dawn * (0.069f + exposed * 0.931f);
        reflectedLight.indirectDiffuse += diffuseColor.xyz * (bounceLow * 0.435f + vec3(0.12f * dawn))
            * skyAccess;
        let polished = pow(max(0f,
                dot(spanNormal, normalize(scene.spanSource
                    + normalize(viewToWorldRotation() * fragmentIn.vViewPosition)))), 12f);
        reflectedLight.directSpecular += vec3f(0.854f, 0.647f, 0.316f) * polished * dawn * skyAccess;
    }
    reflectedLight.directDiffuse *= mix(1f, web, distant);
    reflectedLight.indirectDiffuse *= mix(vec3f(1f), vec3f(0.87f, 0.965f, 1f) * occlusion, vec3(distant));
    reflectedLight.indirectSpecular *= 1f - 0.542f * distant;
    reflectedLight.directSpecular *= 1f - 0.322f * distant;
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    var accent = 0f;
    let power = smoothstep(0.842f, 0.99f, scene.fixtureNight) * step(12f, scene.fixtureHours)
        * (1f - smoothstep(23.93f, 24f, scene.fixtureHours));
    if (power > 0f) {
        let beam2 = fixtureLight(fragmentIn.fixturePoint, fragmentIn.fixtureAxis, diffuseColor.xyz);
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

export const bridgeRedSignal=`
@fragment
fn main() -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    reflectedLight.indirectDiffuse += vec3f(1f);
    reflectedLight.indirectDiffuse *= diffuseColor.xyz;
    let outgoingLight = reflectedLight.indirectDiffuse;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = signalLight(fragmentColor.xyz, true);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const bridgePennant=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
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
    let chain = -fragmentIn.spanPoint.z;
    let db = abs(chain - 792.1f);
    var road: f32;
    if (db < 122f) {
        road = 46.26f - 0.05f * db * db / 244f;
    } else {
        road = 43.21f - 0.05f * (db - 122f);
    }
    let below = road - fragmentIn.spanPoint.y;
    let rim = abs(fragmentIn.spanPoint.x);
    let centre = 1f - smoothstep(6f, 18f, rim);
    let shade = smoothstep(0.16f, 1.28f, below) * (1f - smoothstep(4f, 31f, below));
    let ambient = (1f - shade * (0.355f + 0.371f * centre)) * (0.975f - 0.23f * centre * smoothstep(-0.1f, 3f,
            below));
    let bounce = vec3f(0.016f, 0.048f, 0.051f) * smoothstep(0.4f, 3f, below) * (1f - smoothstep(2f, 34f,
            fragmentIn.spanPoint.y));
    reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * ambient * vec3f(0.85f, 0.95f, 1.012f)
        + diffuseColor.xyz * bounce;
    let viewRange = length(fragmentIn.vViewPosition);
    let distant = smoothstep(62f, 240f, viewRange);
    if (scene.spanReady != 0u) {
        let incoming = fragmentIn.spanIrradiance.xyz * 1.21f * fragmentIn.spanIrradiance.xyz;
        let access = mix(fragmentIn.spanIrradiance.w, 1f, scene.spanClimate);
        var indirect = incoming * mix(vec3f(1.09f, 1.126f, 1.189f), vec3f(0.907f, 0.991f, 1.062f), vec3(distant));
        indirect += mix(vec3f(0.037f, 0.045f, 0.057f), vec3f(0.008f, 0.011f, 0.015f), vec3(distant));
        reflectedLight.indirectDiffuse = diffuseColor.xyz * indirect;
        reflectedLight.indirectSpecular *= clamp(0.062f + 2.59f * incoming.y, 0.09f, 0.94f);
        reflectedLight.directDiffuse *= mix(0.914f + 0.086f * access, 0.592f + 0.356f * access, distant);
        reflectedLight.directSpecular *= 0.518f + 0.41f * access;
    }
    let spanNormal = viewToWorldRotation() * normal;
    var web = 0.939f;
    var occlusion = 0.721f;
    reflectedLight.directDiffuse *= mix(vec3f(1f), vec3f(1.197f, 1.038f, 0.942f), vec3(distant));
    if (scene.spanClimate > 0.5f) {
        let low = 1f - smoothstep(0.095f, 0.647f, scene.solarAxis.y);
        let openWater = smoothstep(3f, 23f, below);
        let side = 1f - 0.93f * abs(spanNormal.y);
        let skyAccess = 0.32f + 0.68f * sqrt(clamp(2.02f * dot(fragmentIn.spanIrradiance.xyz,
                    fragmentIn.spanIrradiance.xyz), 0f, 1f));
        web = mix(web, 1f, mix(0.475f, 0.926f, low));
        occlusion = mix(occlusion, 0.907f, 0.67f + low * 0.242f);
        let spill = vec3f(0.179f, 0.217f, 0.247f) * side * (0.342f + 0.658f * openWater);
        reflectedLight.indirectDiffuse += spill * diffuseColor.xyz * skyAccess;
        reflectedLight.directDiffuse *= 1f + low * 0.382f * side;
        var dawn = (1f - smoothstep(0.032f, 0.248f, scene.spanSource.y)) * smoothstep(-0.023f, 0.013f,
            scene.spanSource.y);
        dawn *= 1f - smoothstep(0.433f, 0.873f, scene.spanCloud);
        let exposed = pow(smoothstep(-0.823f, 0.632f, dot(spanNormal, scene.spanSource)), 1.38f);
        let bounceLow = vec3f(1f, 0.593f, 0.112f) * dawn * (0.069f + exposed * 0.931f);
        reflectedLight.indirectDiffuse += diffuseColor.xyz * (bounceLow * 0.435f + vec3(0.12f * dawn))
            * skyAccess;
        let polished = pow(max(0f,
                dot(spanNormal, normalize(scene.spanSource
                    + normalize(viewToWorldRotation() * fragmentIn.vViewPosition)))), 12f);
        reflectedLight.directSpecular += vec3f(0.854f, 0.647f, 0.316f) * polished * dawn * skyAccess;
    }
    reflectedLight.directDiffuse *= mix(1f, web, distant);
    reflectedLight.indirectDiffuse *= mix(vec3f(1f), vec3f(0.87f, 0.965f, 1f) * occlusion, vec3(distant));
    reflectedLight.indirectSpecular *= 1f - 0.542f * distant;
    reflectedLight.directSpecular *= 1f - 0.322f * distant;
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const bridgeBridgeSurf=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let m = fragmentIn.vMapUv * 4.65f;
    let side = abs(m.x);
    let station = m.y;
    let outside = 16.934f + max(0f, 1f - station / select(182f, 88f, m.x > 0f)) * select(3.13f, 5.622f, m.x > 0f);
    let grain = textureSample(mapMap, mapSampler, fragmentIn.vMapUv).xyz;
    let low = textureSampleLevel(mapMap, mapSampler, fragmentIn.vMapUv, 5.7f).xyz;
    let chips = textureSample(stoneGrainMap, stoneGrainSampler, fragmentIn.vMapUv.yx * 2.361f).y;
    let aged = textureSample(stoneGrainMap, stoneGrainSampler, fragmentIn.vMapUv * vec2f(0.48f, 0.119f)
        + vec2(0.624f)).y;
    let px = fwidth(side);
    var c0_: f32;
    if (side < 7.4f) {
        c0_ = abs(side - 3.114f) - 1.535f;
    } else {
        c0_ = abs(side - 12.322f) - 1.907f;
    }
    let tyre = abs(abs(c0_) - 0.844f + (aged - 0.044f) * 0.79f);
    var rut = 1f - smoothstep(0.04f, 0.577f + px, tyre);
    rut *= 1f - smoothstep(0.334f, 1.15f, px);
    let deposit = 1f - smoothstep(0.166f, 0.938f, abs(c0_));
    var fade = 1f - 0.44f * exp2(-3.71f * max(0f, min(outside - side, side - 0.219f)));
    fade *= 1f - 0.34f * exp2(-3.21f * abs(side - 7.372f)) * smoothstep(573f, 612f, station)
        * (1f - smoothstep(971f, 1006f, station));
    let seam = min(min(abs(station - 71.12f), abs(station - 1090.9f)), min(abs(station - 493.3f),
            abs(station - 1389f)));
    fade *= 1f - 0.701f * (1f - smoothstep(0.042f, 0.089f + fwidth(station) * 0.51f, seam))
        * (1f - smoothstep(0.13f, 0.68f, fwidth(station)));
    let atlas = grain - low * 0.83f - vec3f(0.041f, 0.039f, 0.037f);
    let variation = clamp(1f + (aged - 0.043f) * 1.98f + (chips - 0.043f) * 3.71f - 0.119f * rut
        + 0.049f * deposit, 0.46f, 1.43f);
    var base = vec3f(0.0476f, 0.0484f, 0.0511f);
    if (abs(fragmentIn.vColor.x - fragmentIn.vColor.z) < 0.14f) {
        base = vec3f(0.0439f, 0.0472f, 0.0521f);
    }
    diffuseColor = vec4f(diffuseColor.xyz * (max(vec3f(0.006f), base * variation + atlas * 0.121f) * fade),
        diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    var roughnessFactor = scene.roughness;
    roughnessFactor = clamp(roughnessFactor - 0.127f * rut + 0.69f * (chips - 0.043f), 0.563f, 0.974f);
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
    let chain = -fragmentIn.spanPoint.z;
    let db = abs(chain - 792.1f);
    var road: f32;
    if (db < 122f) {
        road = 46.26f - 0.05f * db * db / 244f;
    } else {
        road = 43.21f - 0.05f * (db - 122f);
    }
    let below = road - fragmentIn.spanPoint.y;
    let rim = abs(fragmentIn.spanPoint.x);
    let centre = 1f - smoothstep(6f, 18f, rim);
    let shade = smoothstep(0.16f, 1.28f, below) * (1f - smoothstep(4f, 31f, below));
    let ambient = (1f - shade * (0.355f + 0.371f * centre)) * (0.975f - 0.23f * centre * smoothstep(-0.1f, 3f,
            below));
    let bounce = vec3f(0.016f, 0.048f, 0.051f) * smoothstep(0.4f, 3f, below) * (1f - smoothstep(2f, 34f,
            fragmentIn.spanPoint.y));
    reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * ambient * vec3f(0.85f, 0.95f, 1.012f)
        + diffuseColor.xyz * bounce;
    let viewRange = length(fragmentIn.vViewPosition);
    let distant = smoothstep(62f, 240f, viewRange);
    if (scene.spanReady != 0u) {
        let incoming = fragmentIn.spanIrradiance.xyz * 1.21f * fragmentIn.spanIrradiance.xyz;
        let access = mix(fragmentIn.spanIrradiance.w, 1f, scene.spanClimate);
        var indirect = incoming * mix(vec3f(1.09f, 1.126f, 1.189f), vec3f(0.907f, 0.991f, 1.062f), vec3(distant));
        indirect += mix(vec3f(0.037f, 0.045f, 0.057f), vec3f(0.008f, 0.011f, 0.015f), vec3(distant));
        reflectedLight.indirectDiffuse = diffuseColor.xyz * indirect;
        reflectedLight.indirectSpecular *= clamp(0.062f + 2.59f * incoming.y, 0.09f, 0.94f);
        reflectedLight.directDiffuse *= mix(0.914f + 0.086f * access, 0.592f + 0.356f * access, distant);
        reflectedLight.directSpecular *= 0.518f + 0.41f * access;
    }
    let spanNormal = viewToWorldRotation() * normal;
    var web = 0.939f;
    var occlusion = 0.721f;
    reflectedLight.directDiffuse *= mix(vec3f(1f), vec3f(1.197f, 1.038f, 0.942f), vec3(distant));
    if (scene.spanClimate > 0.5f) {
        let low2 = 1f - smoothstep(0.095f, 0.647f, scene.solarAxis.y);
        let openWater = smoothstep(3f, 23f, below);
        let side2 = 1f - 0.93f * abs(spanNormal.y);
        let skyAccess = 0.32f + 0.68f * sqrt(clamp(2.02f * dot(fragmentIn.spanIrradiance.xyz,
                    fragmentIn.spanIrradiance.xyz), 0f, 1f));
        web = mix(web, 1f, mix(0.475f, 0.926f, low2));
        occlusion = mix(occlusion, 0.907f, 0.67f + low2 * 0.242f);
        let spill = vec3f(0.179f, 0.217f, 0.247f) * side2 * (0.342f + 0.658f * openWater);
        reflectedLight.indirectDiffuse += spill * diffuseColor.xyz * skyAccess;
        reflectedLight.directDiffuse *= 1f + low2 * 0.382f * side2;
        var dawn = (1f - smoothstep(0.032f, 0.248f, scene.spanSource.y)) * smoothstep(-0.023f, 0.013f,
            scene.spanSource.y);
        dawn *= 1f - smoothstep(0.433f, 0.873f, scene.spanCloud);
        let exposed = pow(smoothstep(-0.823f, 0.632f, dot(spanNormal, scene.spanSource)), 1.38f);
        let bounceLow = vec3f(1f, 0.593f, 0.112f) * dawn * (0.069f + exposed * 0.931f);
        reflectedLight.indirectDiffuse += diffuseColor.xyz * (bounceLow * 0.435f + vec3(0.12f * dawn))
            * skyAccess;
        let polished = pow(max(0f,
                dot(spanNormal, normalize(scene.spanSource
                    + normalize(viewToWorldRotation() * fragmentIn.vViewPosition)))), 12f);
        reflectedLight.directSpecular += vec3f(0.854f, 0.647f, 0.316f) * polished * dawn * skyAccess;
    }
    reflectedLight.directDiffuse *= mix(1f, web, distant);
    reflectedLight.indirectDiffuse *= mix(vec3f(1f), vec3f(0.87f, 0.965f, 1f) * occlusion, vec3(distant));
    reflectedLight.indirectSpecular *= 1f - 0.542f * distant;
    reflectedLight.directSpecular *= 1f - 0.322f * distant;
    if (scene.spanNight > 0.174f) {
        let afterglow = smoothstep(0.174f, 0.871f, scene.spanNight);
        let cover = clamp(dot(fragmentIn.spanIrradiance.xyz, vec3f(0.462f, 1.47f, 0.207f)), 0f, 1f);
        let mineral = diffuseColor.xyz * vec3f(0.614f, 0.628f, 0.651f) * (0.873f + 0.127f * cover);
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, mineral, vec3(afterglow));
        reflectedLight.directDiffuse *= 1f - 0.961f * afterglow;
        reflectedLight.directSpecular *= 1f - 0.908f * afterglow;
        reflectedLight.indirectSpecular *= 1f - 0.874f * afterglow;
    }
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.3125f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const bridgeBridgeGuide=`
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
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
${Shading.surfaceProperties}
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.physicalSky}
${Shading.localIrradianceRoad}
${Shading.distanceFade}
    let chain = -fragmentIn.spanPoint.z;
    let db = abs(chain - 792.1f);
    var road: f32;
    if (db < 122f) {
        road = 46.26f - 0.05f * db * db / 244f;
    } else {
        road = 43.21f - 0.05f * (db - 122f);
    }
    let below = road - fragmentIn.spanPoint.y;
    let rim = abs(fragmentIn.spanPoint.x);
    let centre = 1f - smoothstep(6f, 18f, rim);
    let shade = smoothstep(0.16f, 1.28f, below) * (1f - smoothstep(4f, 31f, below));
    let ambient = (1f - shade * (0.355f + 0.371f * centre)) * (0.975f - 0.23f * centre * smoothstep(-0.1f, 3f,
            below));
    let bounce = vec3f(0.016f, 0.048f, 0.051f) * smoothstep(0.4f, 3f, below) * (1f - smoothstep(2f, 34f,
            fragmentIn.spanPoint.y));
    reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * ambient * vec3f(0.85f, 0.95f, 1.012f)
        + diffuseColor.xyz * bounce;
    let viewRange = length(fragmentIn.vViewPosition);
    let distant = smoothstep(62f, 240f, viewRange);
    if (scene.spanReady != 0u) {
        let incoming = fragmentIn.spanIrradiance.xyz * 1.21f * fragmentIn.spanIrradiance.xyz;
        let access = mix(fragmentIn.spanIrradiance.w, 1f, scene.spanClimate);
        var indirect = incoming * mix(vec3f(1.09f, 1.126f, 1.189f), vec3f(0.907f, 0.991f, 1.062f), vec3(distant));
        indirect += mix(vec3f(0.037f, 0.045f, 0.057f), vec3f(0.008f, 0.011f, 0.015f), vec3(distant));
        reflectedLight.indirectDiffuse = diffuseColor.xyz * indirect;
        reflectedLight.indirectSpecular *= clamp(0.062f + 2.59f * incoming.y, 0.09f, 0.94f);
        reflectedLight.directDiffuse *= mix(0.914f + 0.086f * access, 0.592f + 0.356f * access, distant);
        reflectedLight.directSpecular *= 0.518f + 0.41f * access;
    }
    let spanNormal = viewToWorldRotation() * normal;
    var web = 0.939f;
    var occlusion = 0.721f;
    reflectedLight.directDiffuse *= mix(vec3f(1f), vec3f(1.197f, 1.038f, 0.942f), vec3(distant));
    if (scene.spanClimate > 0.5f) {
        let low = 1f - smoothstep(0.095f, 0.647f, scene.solarAxis.y);
        let openWater = smoothstep(3f, 23f, below);
        let side = 1f - 0.93f * abs(spanNormal.y);
        let skyAccess = 0.32f + 0.68f * sqrt(clamp(2.02f * dot(fragmentIn.spanIrradiance.xyz,
                    fragmentIn.spanIrradiance.xyz), 0f, 1f));
        web = mix(web, 1f, mix(0.475f, 0.926f, low));
        occlusion = mix(occlusion, 0.907f, 0.67f + low * 0.242f);
        let spill = vec3f(0.179f, 0.217f, 0.247f) * side * (0.342f + 0.658f * openWater);
        reflectedLight.indirectDiffuse += spill * diffuseColor.xyz * skyAccess;
        reflectedLight.directDiffuse *= 1f + low * 0.382f * side;
        var dawn = (1f - smoothstep(0.032f, 0.248f, scene.spanSource.y)) * smoothstep(-0.023f, 0.013f,
            scene.spanSource.y);
        dawn *= 1f - smoothstep(0.433f, 0.873f, scene.spanCloud);
        let exposed = pow(smoothstep(-0.823f, 0.632f, dot(spanNormal, scene.spanSource)), 1.38f);
        let bounceLow = vec3f(1f, 0.593f, 0.112f) * dawn * (0.069f + exposed * 0.931f);
        reflectedLight.indirectDiffuse += diffuseColor.xyz * (bounceLow * 0.435f + vec3(0.12f * dawn))
            * skyAccess;
        let polished = pow(max(0f,
                dot(spanNormal, normalize(scene.spanSource
                    + normalize(viewToWorldRotation() * fragmentIn.vViewPosition)))), 12f);
        reflectedLight.directSpecular += vec3f(0.854f, 0.647f, 0.316f) * polished * dawn * skyAccess;
    }
    reflectedLight.directDiffuse *= mix(1f, web, distant);
    reflectedLight.indirectDiffuse *= mix(vec3f(1f), vec3f(0.87f, 0.965f, 1f) * occlusion, vec3(distant));
    reflectedLight.indirectSpecular *= 1f - 0.542f * distant;
    reflectedLight.directSpecular *= 1f - 0.322f * distant;
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const bridgeBridgeWire=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    diffuseColor.w = smoothstep(scene.alphaTest, scene.alphaTest + fwidth(diffuseColor.w), diffuseColor.w);
    if (diffuseColor.w == 0f) {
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
    let chain = -fragmentIn.spanPoint.z;
    let db = abs(chain - 792.1f);
    var road: f32;
    if (db < 122f) {
        road = 46.26f - 0.05f * db * db / 244f;
    } else {
        road = 43.21f - 0.05f * (db - 122f);
    }
    let below = road - fragmentIn.spanPoint.y;
    let rim = abs(fragmentIn.spanPoint.x);
    let centre = 1f - smoothstep(6f, 18f, rim);
    let shade = smoothstep(0.16f, 1.28f, below) * (1f - smoothstep(4f, 31f, below));
    let ambient = (1f - shade * (0.355f + 0.371f * centre)) * (0.975f - 0.23f * centre * smoothstep(-0.1f, 3f,
            below));
    let bounce = vec3f(0.016f, 0.048f, 0.051f) * smoothstep(0.4f, 3f, below) * (1f - smoothstep(2f, 34f,
            fragmentIn.spanPoint.y));
    reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * ambient * vec3f(0.85f, 0.95f, 1.012f)
        + diffuseColor.xyz * bounce;
    let viewRange = length(fragmentIn.vViewPosition);
    let distant = smoothstep(62f, 240f, viewRange);
    if (scene.spanReady != 0u) {
        let incoming = fragmentIn.spanIrradiance.xyz * 1.21f * fragmentIn.spanIrradiance.xyz;
        let access = mix(fragmentIn.spanIrradiance.w, 1f, scene.spanClimate);
        var indirect = incoming * mix(vec3f(1.09f, 1.126f, 1.189f), vec3f(0.907f, 0.991f, 1.062f), vec3(distant));
        indirect += mix(vec3f(0.037f, 0.045f, 0.057f), vec3f(0.008f, 0.011f, 0.015f), vec3(distant));
        reflectedLight.indirectDiffuse = diffuseColor.xyz * indirect;
        reflectedLight.indirectSpecular *= clamp(0.062f + 2.59f * incoming.y, 0.09f, 0.94f);
        reflectedLight.directDiffuse *= mix(0.914f + 0.086f * access, 0.592f + 0.356f * access, distant);
        reflectedLight.directSpecular *= 0.518f + 0.41f * access;
    }
    let spanNormal = viewToWorldRotation() * normal;
    var web = 0.939f;
    var occlusion = 0.721f;
    reflectedLight.directDiffuse *= mix(vec3f(1f), vec3f(1.197f, 1.038f, 0.942f), vec3(distant));
    if (scene.spanClimate > 0.5f) {
        let low = 1f - smoothstep(0.095f, 0.647f, scene.solarAxis.y);
        let openWater = smoothstep(3f, 23f, below);
        let side = 1f - 0.93f * abs(spanNormal.y);
        let skyAccess = 0.32f + 0.68f * sqrt(clamp(2.02f * dot(fragmentIn.spanIrradiance.xyz,
                    fragmentIn.spanIrradiance.xyz), 0f, 1f));
        web = mix(web, 1f, mix(0.475f, 0.926f, low));
        occlusion = mix(occlusion, 0.907f, 0.67f + low * 0.242f);
        let spill = vec3f(0.179f, 0.217f, 0.247f) * side * (0.342f + 0.658f * openWater);
        reflectedLight.indirectDiffuse += spill * diffuseColor.xyz * skyAccess;
        reflectedLight.directDiffuse *= 1f + low * 0.382f * side;
        var dawn = (1f - smoothstep(0.032f, 0.248f, scene.spanSource.y)) * smoothstep(-0.023f, 0.013f,
            scene.spanSource.y);
        dawn *= 1f - smoothstep(0.433f, 0.873f, scene.spanCloud);
        let exposed = pow(smoothstep(-0.823f, 0.632f, dot(spanNormal, scene.spanSource)), 1.38f);
        let bounceLow = vec3f(1f, 0.593f, 0.112f) * dawn * (0.069f + exposed * 0.931f);
        reflectedLight.indirectDiffuse += diffuseColor.xyz * (bounceLow * 0.435f + vec3(0.12f * dawn))
            * skyAccess;
        let polished = pow(max(0f,
                dot(spanNormal, normalize(scene.spanSource
                    + normalize(viewToWorldRotation() * fragmentIn.vViewPosition)))), 12f);
        reflectedLight.directSpecular += vec3f(0.854f, 0.647f, 0.316f) * polished * dawn * skyAccess;
    }
    reflectedLight.directDiffuse *= mix(1f, web, distant);
    reflectedLight.indirectDiffuse *= mix(vec3f(1f), vec3f(0.87f, 0.965f, 1f) * occlusion, vec3(distant));
    reflectedLight.indirectSpecular *= 1f - 0.542f * distant;
    reflectedLight.directSpecular *= 1f - 0.322f * distant;
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const marinaFerryGlassBeforeRain=`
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
    let R = viewToWorldRotation() * reflect(-eye, normal);
    let environment = min(vec3f(4.1f), paneReflection(R, 0.0086f, fragmentIn.vViewPosition));
    let facing = abs(dot(eye, normal));
    let fresnel = pow(clamp(1f - facing, 0f, 1f), 3.91f);
    let inside = 1f - smoothstep(3.8f, 7.1f, length(fragmentIn.vViewPosition));
    diffuseColor.w = mix(0.657f, 0.283f, inside) + 0.311f * fresnel;
    outgoingLight = outgoingLight * 0.391f + environment * vec3f(0.706f, 0.961f, 1f) * (0.143f + 0.66f * fresnel);
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const marinaFerryType=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    if (diffuseColor.w < scene.alphaTest) {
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
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const marinaFerryGlassBack=`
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
    let R = viewToWorldRotation() * reflect(-eye, normal);
    let environment = min(vec3f(4.1f), paneReflection(R, 0.0086f, fragmentIn.vViewPosition));
    let facing = abs(dot(eye, normal));
    let fresnel = pow(clamp(1f - facing, 0f, 1f), 3.91f);
    let inside = 1f - smoothstep(3.8f, 7.1f, length(fragmentIn.vViewPosition));
    diffuseColor.w = mix(0.657f, 0.283f, inside) + 0.311f * fresnel;
    outgoingLight = outgoingLight * 0.391f + environment * vec3f(0.706f, 0.961f, 1f) * (0.143f + 0.66f * fresnel);
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, -normal, fragmentIn.vViewPosition, 0.786f);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const marinaFerryGlass=`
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
    let R = viewToWorldRotation() * reflect(-eye, normal);
    let environment = min(vec3f(4.1f), paneReflection(R, 0.0086f, fragmentIn.vViewPosition));
    let facing = abs(dot(eye, normal));
    let fresnel = pow(clamp(1f - facing, 0f, 1f), 3.91f);
    let inside = 1f - smoothstep(3.8f, 7.1f, length(fragmentIn.vViewPosition));
    diffuseColor.w = mix(0.657f, 0.283f, inside) + 0.311f * fresnel;
    outgoingLight = outgoingLight * 0.391f + environment * vec3f(0.706f, 0.961f, 1f) * (0.143f + 0.66f * fresnel);
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, 1f);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const marinaCarrier=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    if (fragmentIn.tractorLabel.x >= 0f) {
        let ink = textureSample(equipmentMap, equipmentSampler, fragmentIn.tractorLabel).x;
        diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.762f, 0.751f, 0.692f), vec3(ink)), diffuseColor.w);
    }
    let close = 1f - smoothstep(29f, 91f, length(fragmentIn.vViewPosition));
    let st = fragmentIn.machineFrame;
    let p = vec2f(st.x + st.z, st.y);
    if (close > 0.002f && fragmentIn.tractorLabel.x < 0f) {
        let grain = fract(52.982f * fract(dot(floor(st * 163f), vec3f(0.06711f, 0.005837f, 0.0312f))));
        let chipDust = 0.5f + 0.5f * sin(dot(st, vec3f(2.976f, 4.772f, 5.412f)) + 1.96f * sin(p.x * 13.23f));
        let leak = pow(0.5f + 0.5f * sin(p.x * 14.21f + 1.72f * sin(p.x * 18.49f)), 8f);
        let frame = step(9f, st.y);
        let rub = 1f - smoothstep(0.018f, 0.134f, abs(st.y - 1.809f));
        let drip = exp(-abs(st.y - 2.586f) * 3.733f) + 0.457f * exp(-abs(st.y - 10.9f) * 1.112f);
        let scratch = step(0.926f, grain) * (0.3f + 0.7f * chipDust);
        let dust = 1f - smoothstep(0.12f, 3.438f, st.y + 0.477f * chipDust);
        let worn = 0.71f * leak * drip + 0.287f * rub + 0.178f * chipDust;
        diffuseColor = vec4f(diffuseColor.xyz * (1f - close * (worn + 0.212f * dust + (0.5f - grain) * 0.117f)),
            diffuseColor.w);
        diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.017f, 0.013f, 0.009f) * dust * close, diffuseColor.w);
        let spot = (rub + 0.072f * (1f - frame)) * scratch;
        diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.064f, 0.029f, 0.014f), vec3(spot * close)),
            diffuseColor.w);
    }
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
    if (fragmentIn.machineFrame.y > 9f && fragmentIn.machineFrame.z > 3f && diffuseColor.z > 0.044f
        && diffuseColor.x < diffuseColor.z * 0.51f) {
        let eye = normalize(fragmentIn.vViewPosition);
        let up = (viewToWorldRotation() * reflect(-eye, normal)).y;
        let rim = 1f - clamp(abs(dot(eye, normal)), 0f, 1f);
        outgoingLight += vec3f(0.076f, 0.132f, 0.187f) * smoothstep(-0.187f, 0.347f, up) * (0.278f + rim * rim);
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const marinaShipPlate=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let band = floor(fragmentIn.plateUV.x / 256f + 0.5f);
    let st = fragmentIn.plateUV - vec2f(256f * band, 0f);
    let width = max(0.0001f, length(fwidth(st)));
    let nearPlate = 1f - smoothstep(0.057f, 0.212f, width);
    let windowBand = band > 5.5f;
    if (!windowBand) {
        let deckNumber = band - floor(band / 3f) * 3f;
        var freeboard: f32;
        if (deckNumber < 0.5f) {
            freeboard = 9.84f;
        } else {
            freeboard = select(8.46f, 9.16f, deckNumber < 1.5f);
        }
        let x = st.x;
        let y = st.y;
        let lift = freeboard - y;
        var sheet = st / vec2f(10.628f, 2.367f);
        sheet.x += floor(sheet.y) * 0.377f;
        let seam = abs(fract(sheet + vec2(0.5f)) - vec2(0.5f)) * vec2f(10.628f, 2.367f);
        let weld = 1f - smoothstep(0.006f, 0.024f + width, min(seam.x, seam.y));
        let lot = hullRandom(floor(sheet));
        let scale = sin(x * 0.671f + 1.66f * sin(x * 0.327f + y * 0.146f) + 0.19f * y);
        let roll = 0.991f + 0.046f * scale + 0.119f * (lot - 0.5f);
        let leak = 0.5f + 0.5f * sin(x * 4.77f + 0.367f * sin(x * 12.834f) + 56.3f * band);
        let drip = pow(leak, 7f) + 0.366f * pow(0.5f + 0.5f * sin(34.3f * x), 6f);
        let streak = drip * exp(-abs(lift - 0.79f) * 0.596f);
        let run = 0.5f + 0.5f * sin(x * 1.52f + 0.679f * scale) * sin(x * 0.723f + 1.561f);
        let oxide = smoothstep(0.426f, 0.99f, streak + run * 0.274f + weld * 0.206f);
        let grit = hullRandom(floor(st * 183.37f));
        let salt = hullRandom(floor(st * 51.17f));
        var tint = diffuseColor.xyz * roll * (1f - 0.344f * weld * nearPlate);
        tint *= 0.951f + 0.137f * nearPlate * (grit - 0.43f) + 0.132f * run;
        tint = mix(tint, vec3f(0.119f, 0.041f, 0.018f), vec3(oxide * (0.499f + 0.403f * salt)));
        let wet = 1f - smoothstep(0.223f, 0.726f + 0.307f * leak, y);
        let boot = 1f - smoothstep(0.03f, 0.154f + width, abs(y - 1.207f - 0.057f * scale));
        tint *= 1f - 0.478f * wet - 0.276f * boot;
        if (band < 2.5f) {
            let centre = vec2f(x - 1.621f, y - 2.294f);
            let ring = 1f - smoothstep(0.015f, 0.027f + width, abs(length(centre) - 0.385f));
            let bar = step(abs(centre.x), 0.763f) * (1f - smoothstep(0.013f, 0.032f + width, abs(centre.y)));
            let draught = abs(x - select(62.377f, -67.215f, x < 0f));
            let tick = abs(fract(y * 5f) - 0.5f) * 0.2f;
            let major = abs(fract(y) - 0.5f);
            let mask = step(draught, 0.117f + 0.111f * step(major, 0.136f)) * step(0.36f, y) * step(y, 4.46f);
            let scaleMark = mask * (1f - smoothstep(0.015f, 0.023f + width, tick));
            let paintMark = clamp(max(max(ring, bar), scaleMark), 0f, 1f);
            tint = mix(tint, vec3f(0.584f, 0.588f, 0.543f), vec3(paintMark * (0.437f + 0.466f * nearPlate)));
        }
        diffuseColor = vec4f(tint, diffuseColor.w);
    }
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
    if (windowBand) {
        let eye = normalize(fragmentIn.vViewPosition);
        let rim = pow(clamp(1f - abs(dot(eye, normal)), 0f, 1f), 3.4f);
        let ray = viewToWorldRotation() * reflect(-eye, normal);
        let capture = min(vec3f(3f), paneReflection(ray, 0.011f, fragmentIn.vViewPosition));
        let id = floor(st.x * 0.5f);
        let p = vec2f(st.x - id * 2f, st.y);
        let inset = smoothstep(0.008f, 0.078f, min(min(p.x, 1f - p.x), min(p.y, 1f - p.y)));
        let lit = hullRandom(vec2f(id, 13.17f));
        let patrol = 1f - step(14f, id);
        let result = scene.localHours + 20f;
        let hour = result - floor(result / 24f) * 24f + 4f;
        let use_ = 1f - smoothstep(21.5f, 26.54f, hour);
        let cabin = step(lit, 0.174f + 0.471f * use_);
        let lights = mix(vec3f(0.141f, 0.082f, 0.039f) * cabin, vec3f(0.029f, 0.057f, 0.072f) * (0.6f
                + 0.46f * lit), vec3(patrol));
        outgoingLight = outgoingLight * 0.354f + capture * vec3f(0.77f, 0.936f, 1f) * (0.177f + 0.533f * rim);
        outgoingLight += luminous(lights * inset);
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const marinaShelf=`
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
    let grit = fragmentIn.planks * vec2f(1.043f, 1.068f);
    let veil = dockNoise(grit * 0.457f) + 0.48f * dockNoise(grit * 1.397f);
    let chip = fragmentIn.planks * 57f;
    let angle = dockHash(floor(chip));
    let shellChoice = fract(chip) - vec2(0.5f);
    let shell = 1f - smoothstep(0.212f, 0.275f, length(shellChoice * vec2f(1f, 1.68f)));
    let fleck = shell * smoothstep(0.772f, 0.839f, angle) * (1f - smoothstep(0.216f, 0.876f,
            length(fwidth(chip))));
    let jointResult = joint((fragmentIn.planks.x + fragmentIn.planks.y * 0.29f) / 5.138f, 0.00043f);
    let saw = max(jointResult, joint(fragmentIn.planks.y / 5.924f, 0.00046f));
    diffuseColor = vec4f(diffuseColor.xyz * (vec3f(1.002f, 1.154f, 1.316f) * (0.931f + 0.151f * veil
                - 0.441f * saw)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), select(vec3f(1.497f, 1.442f, 1.314f),
                vec3f(0.48f, 0.407f, 0.368f), vec3(angle > 0.94f)), vec3(fleck)), diffuseColor.w);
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

export const marinaCollar=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    diffuseColor.w *= textureSample(alphaMapTexture, alphaMapSampler, fragmentIn.vAlphaMapUv).y;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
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
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
        + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const marinaFreight=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let width = max(0.0001f, length(fwidth(fragmentIn.panel)));
    let fine = 1f - smoothstep(0.024f, 0.162f, width);
    let encoded = floor(fragmentIn.panel.y * 0.1f + 0.5f);
    let tag = floor(encoded * 0.0625f);
    var face = encoded - 16f * tag;
    let labelVariant = floor(tag * 0.0625f);
    let row = tag - 16f * labelVariant;
    let high = step(8f, face);
    face -= 8f * high;
    let roof = face >= 6f;
    let cold = face > 2.5f && face < 5.5f;
    let condenser = face == 5f;
    let end = face == 0f || condenser;
    let wide = face == 2f || face == 4f || face == 7f;
    var boundChoice: f32;
    if (end) {
        boundChoice = 1.219f;
    } else {
        boundChoice = select(3.029f, 6.096f, wide);
    }
    var boundChoice2: f32;
    if (roof) {
        boundChoice2 = 1.219f;
    } else {
        boundChoice2 = 1.295f + 0.153f * high;
    }
    let bound = vec2f(boundChoice, boundChoice2);
    let p = vec2f(fragmentIn.panel.x, fragmentIn.panel.y - 10f * encoded);
    let rim = bound - abs(p);
    let edge = min(rim.x, rim.y);
    let lips = 1f - smoothstep(0.069f, 0.087f + width, edge);
    let stain = 0.5f + 0.5f * sin(p.x * 6.64f + 0.721f * sin(p.x * 26.9f) + tag * 17.91f);
    var rib = p.x * select(22.152f, 12.387f, cold);
    var wear = clamp(sin(rib) * 1.82f, -1f, 1f);
    var slope = cos(rib) * (1f - smoothstep(0.55f, 1.04f, abs(sin(rib) * 1.821f)));
    var steel = 0f;
    var paint = diffuseColor.xyz;
    if (end) {
        let split = abs(p.x);
        let hinges = abs(fract(split * 1.803f - 0.088f) - 0.5f);
        let latch = (1f - smoothstep(0.022f, 0.055f + width, hinges)) * (1f - lips);
        let seal = 1f - smoothstep(0.023f, 0.034f + width, split);
        let handle_ = (1f - smoothstep(0.02f, 0.041f + width, abs(p.y + 0.44f))) * step(0.244f, split);
        if (condenser) {
            steel = 0f;
        } else {
            steel = max(latch, handle_);
        }
        paint *= 1f - 0.67f * seal * fine;
        rib = p.y * 18.41f;
        wear = clamp(sin(rib) * 2.3f, -1f, 1f);
        slope = 0f;
    } else {
        if (cold) {
            let joint = 1f - smoothstep(0.021f, 0.034f + width, abs(sin(rib * 0.5f)));
            paint *= 1f - 0.254f * fine * joint;
            wear *= 0.42f;
            slope *= 0.246f;
        }
    }
    if (condenser) {
        let grille = smoothstep(0f, 0.018f + width, min(0.942f - abs(p.x), 0.368f - abs(p.y - 0.735f)));
        let fin = 0.104f + 0.019f * cos(p.x * 176f) + 0.058f * clamp(0.5f + 1.29f * sin(p.y * 132f), 0f, 1f);
        let coil = vec3f(0.764f, 0.831f, 0.846f) * fin;
        let hatch = smoothstep(0f, 0.021f + width, min(0.926f - abs(p.x), 0.557f - abs(p.y + 0.394f)));
        var inset = vec3f(0.083f, 0.103f, 0.104f);
        let fan = length(p - vec2f(0.353f, -0.373f));
        let ring = smoothstep(0.429f, 0.45f + width, fan);
        let radial = 0.031f + 0.016f * cos(fan * 119f);
        inset = mix(vec3f(0.182f, 0.192f, 0.203f), inset, vec3(ring));
        inset = mix(inset, vec3(radial), vec3(1f - smoothstep(0.343f, 0.368f + width, fan)));
        let wiring = smoothstep(0f, 0.023f + width, min(0.188f - abs(p.x + 0.612f), 0.316f - abs(p.y + 0.325f)));
        inset = mix(inset, vec3f(0.235f, 0.246f, 0.256f), vec3(wiring));
        paint = mix(paint, coil, vec3(grille));
        paint = mix(paint, inset, vec3(hatch));
        wear *= 0.146f;
    }
    let raised = mix(1f + 0.104f * wear, 0.731f, lips);
    paint *= mix(1f, raised, fine);
    paint = mix(paint, vec3f(0.337f, 0.349f, 0.341f), vec3(steel * fine));
    let bleed = stain * exp(-max(0f, bound.y - p.y) * (2.662f + 2.77f * stain));
    let flake = 0.5f + 0.5f * sin((tag + p.x) * 28.073f + 3.186f * sin(p.x * 11.8f));
    let rust = smoothstep(0.296f, 0.857f, (0.173f + 0.827f * flake) * (lips * 0.712f + bleed));
    paint = mix(paint, vec3f(0.149f, 0.067f, 0.022f), vec3(rust * fine * select(0.681f, 0.254f, cold)));
    paint *= 1f - fine * (0.228f * bleed + 0.313f * (1f - smoothstep(0.002f, 0.021f + width,
                abs(edge - 0.074f))));
    let corner = step(rim.x, 0.157f) * step(rim.y, 0.159f);
    let hole = 1f - smoothstep(0.026f, 0.048f + width, length((rim - vec2(0.079f)) * vec2f(0.7f, 1.12f)));
    paint = mix(paint, vec3f(0.207f, 0.192f, 0.161f) * (1f - hole * 0.932f), vec3(corner * fine * 0.851f));
    if (!roof) {
        let plate = step(rim.x, 0.521f) * step(0.223f, rim.x) * step(0.21f, rim.y) * step(rim.y, 0.36f);
        let label = step(rim.x, 0.821f) * step(0.537f, rim.x) * step(0.264f, rim.y) * step(rim.y, 0.48f);
        paint = mix(paint, vec3f(0.624f, 0.46f, 0.061f), vec3(plate * fine * 0.739f));
        paint = mix(paint, vec3f(0.71f, 0.67f, 0.596f), vec3(label * fine * 0.69f * step(0.32f, p.y)));
        var marking = vec3f(0.734f, 0.699f, 0.633f);
        let bright = dot(paint, vec3f(0.223f, 0.684f, 0.093f));
        if (bright > 0.258f || cold) {
            marking = vec3f(0.048f, 0.061f, 0.069f);
        }
        if (row == 5f || row == 0f) {
            marking = vec3f(0.027f, 0.037f, 0.048f);
        }
        if (row == 7f || row == 10f) {
            marking = vec3f(0.489f, 0.036f, 0.025f);
        }
        if (!end) {
            let shortName = row == 3f || row == 4f;
            let leased = row >= 8f;
            let mass = mix(0.865f, 1f, labelVariant * 0.3333f) * select(1f, 0.824f, cold);
            var size = vec2f(select(3.78f, 6.674f, wide), select(1.03f, 1.289f, wide)) * mass;
            if (shortName) {
                size.x *= 0.474f;
            }
            var centre = vec2f(0f, 0.043f);
            if (leased) {
                size = vec2f(select(1.857f, 2.646f, row == 8f), 0.817f) * mass;
                centre = vec2f(-bound.x + 0.568f + size.x * 0.5f, 0.552f);
            }
            let t = (p - centre) / size + vec2(0.5f);
            let q = clamp(t, vec2(0f), vec2(1f));
            var ink = textureSample(freightCodesMap, freightCodesSampler,
                vec2f(q.x * 0.624f, 1f - (row + 1f - q.y) * 0.0625f)).x;
            let margin = min(min(t.x, t.y), min(1f - t.x, 1f - t.y));
            ink *= smoothstep(0f, 0.052f, margin) * (1f - smoothstep(0.121f, 0.534f, width));
            paint = mix(paint, marking * (0.741f + 0.178f * wear), vec3(ink * 0.923f));
        }
        var loc: vec2f;
        if (end) {
            loc = vec2f(0.49f, 0.669f);
        } else {
            loc = vec2f(bound.x - 1.374f, 0.936f);
        }
        let uv = (p - loc) / select(vec2f(1.211f, 0.25f), vec2f(0.866f, 0.208f), vec2(end)) + vec2(0.5f);
        let q2 = clamp(uv, vec2(0f), vec2(1f));
        let serial = vec2f(0.625f + (q2.x + (labelVariant - floor(labelVariant / 2f) * 2f)) * 0.1875f,
            1f - (row * 2f + floor(labelVariant * 0.5f) + 1f - q2.y) * 0.03125f);
        let word = textureSample(freightCodesMap, freightCodesSampler, serial).x;
        let inside = min(min(uv.x, uv.y), min(1f - uv.x, 1f - uv.y));
        if (!condenser) {
            paint = mix(paint, marking, vec3(word * fine * step(0.012f, inside) * (1f - steel)));
        }
    }
    diffuseColor = vec4f(paint, diffuseColor.w);
    let specularStrength = 1f;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let dx = dpdx(-fragmentIn.vViewPosition);
    let dy = dpdy(-fragmentIn.vViewPosition);
    let ridge = dy * dpdx(fragmentIn.panel.y) - dx * dpdy(fragmentIn.panel.y);
    let energy = dot(ridge, ridge);
    normal = normalize(normal + ridge * inverseSqrt(max(0.0000000000000001f, energy)) * (0.496f * fine * slope
            * (1f - lips)) * sign(dpdx(fragmentIn.panel.x) * dpdy(fragmentIn.panel.y) - dpdx(fragmentIn.panel.y)
            * dpdy(fragmentIn.panel.x)));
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

export const marinaPierPrint=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.surfaceColour}
${Shading.safeNormal}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
${Shading.finishColourTwine}
}
`

export const marinaPointStone=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    var cellUV = fragmentIn.planks * vec2f(1.718f, 2.14f);
    let dockNoiseResult = dockNoise(cellUV * 3.553f);
    let dockNoiseResult2 = dockNoise(cellUV.yx * 2.19f);
    cellUV += vec2f(0.195f * dockNoiseResult, 0.215f * dockNoiseResult2);
    var a = 9f;
    var b = 9f;
    var key = 0f;
    var i = -1i;
    loop {
        if (i <= 1i) {
            var j = -1i;
            loop {
                if (j <= 1i) {
                    let k = floor(cellUV) + vec2f(f32(i), f32(j));
                    let dockHashResult = dockHash(k);
                    let dockHashResult2 = dockHash(k + vec2(3.641f));
                    let d = k + vec2(0.136f) + vec2f(dockHashResult, dockHashResult2) * 0.728f - cellUV;
                    let q = dot(d, d);
                    if (q < a) {
                        b = a;
                        a = q;
                        key = dockHash(k + vec2(0.77f));
                    } else {
                        if (q < b) {
                            b = q;
                        }
                    }
                    continue;
                } else {
                    break;
                }
                continuing {
                    j += 1i;
                }
            }
            continue;
        } else {
            break;
        }
        continuing {
            i += 1i;
        }
    }
    let gap = sqrt(b) - sqrt(a);
    let pixel = min(0.19f, length(fwidth(fragmentIn.planks)));
    let faceCoverage = smoothstep(0.068f - pixel, 0.159f + pixel, gap);
    let mortar = vec3f(0.446f, 0.404f, 0.322f) * (0.614f + 0.317f * dockNoise(cellUV * 6.17f));
    let rock = vec3f(0.036f, 0.034f, 0.032f) * (0.627f + key * 1.241f);
    let shade = 0.62f + 0.424f * smoothstep(0.107f, 0.327f, gap);
    diffuseColor = vec4f(mix(mortar, rock * shade, vec3(faceCoverage)), diffuseColor.w);
    let dockNoiseResult3 = dockNoise(cellUV * 13.11f);
    diffuseColor = vec4f(diffuseColor.xyz * (0.597f + 0.652f * dockNoiseResult3), diffuseColor.w);
    let dockNoiseResult4 = dockNoise(cellUV);
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.424f, 0.44f, 0.234f), vec3f(1f),
            vec3(smoothstep(0.86f, 1.582f, fragmentIn.tideMark.y + 0.3f * dockNoiseResult4))), diffuseColor.w);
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

export const marinaPierGlass=`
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
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, 1f);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const marinaBasalt=`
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
    let face = vec2f(fragmentIn.tideMark.x + fragmentIn.tideMark.z * 0.716f, fragmentIn.tideMark.y);
    let stain = dockNoise(face * vec2f(3.7f, 0.86f)) + 0.56f * dockNoise(face * vec2f(1.714f, 0.422f));
    let spray = dockNoise(face * 26.714f);
    let line = face.y + stain * 0.215f + spray * 0.123f;
    let crust = smoothstep(0.657f, 0.865f, line) * (1f - smoothstep(0.957f, 1.204f, line));
    let salt = smoothstep(1.204f, 1.51f, line);
    let wet = vec3f(0.342f, 0.379f, 0.311f) + vec3(0.338f * smoothstep(0.46f, 0.973f, line));
    diffuseColor = vec4f(diffuseColor.xyz * mix(wet, vec3f(0.906f, 0.925f, 0.935f), vec3(salt)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (0.679f + 0.279f * stain + 0.173f * spray), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.069f, 0.065f, 0.047f) * (crust * smoothstep(0.461f, 0.793f,
                spray)), diffuseColor.w);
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

export const marinaBoards=`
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

export const marinaLanding=`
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
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const marinaMarine=`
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

export const marinaLinkPaint=`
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
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`
