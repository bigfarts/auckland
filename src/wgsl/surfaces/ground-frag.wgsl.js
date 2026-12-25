import * as Shading from './shading.wgsl.js'

export const road=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let dx = dpdx(fragmentIn.vMapUv);
    let dy = dpdy(fragmentIn.vMapUv);
    let groundBasis = mat2x2f(vec2f(dpdx(fragmentIn.site.xz)), vec2f(dpdy(fragmentIn.site.xz)));
    let eyeToRoad = fragmentIn.site - scene.cameraPosition;
    let scale = 1f - smoothstep(4.61f, 10.23f, length(eyeToRoad));
    var ray = vec2f(0f);
    if (scale > 0f && abs(determinant(groundBasis)) > 0.000000000001f) {
        let across = -eyeToRoad.xz * 0.0138f * scale / vec2(max(0.89f, -eyeToRoad.y));
        let akuInverse2Result = akuInverse2(groundBasis);
        ray = mat2x2f(vec2f(dx), vec2f(dy)) * (akuInverse2Result * across);
    }
    let aggregateUV = surfaceUV(fragmentIn.vMapUv, ray, dx, dy);
    let properties = textureSampleGrad(reliefMapTexture, reliefMapSampler, aggregateUV, dx, dy).xyz;
    diffuseColor *= textureSampleGrad(mapMap, mapSampler, aggregateUV, dx, dy);
    diffuseColor *= fragmentIn.vColor;
    let p = fragmentIn.site.xz;
    let grainResult = grain(p * 0.57f);
    let d = grainResult + 0.42f * grain(p * 1.38f) + 0.14f * grain(p * 5.2f);
    let binderGain_mapResult = binderGain_map(fragmentIn.vMapUv);
    diffuseColor = vec4f(diffuseColor.xyz * binderGain_mapResult, diffuseColor.w);
    let age = grain(p * 0.057f) + 0.296f * grain(p * 0.279f);
    let grainResult4 = grain(p * 0.141f);
    let distress = grainResult4 + 0.316f * grain(p * 0.791f) + 0.112f * grain(p * 6.155f);
    let chip = textureSample(stoneGrainMap, stoneGrainSampler, p * 0.563f).xyz;
    let crack = textureSample(fracturesMap, fracturesSampler, p * 0.177f).y;
    let split = 1f - smoothstep(0.028f, 0.061f, crack);
    diffuseColor = vec4f(diffuseColor.xyz * (vec3f(0.988f, 1.018f, 1.082f) * (0.861f + 0.089f * age + 0.067f * d
                + 0.052f * distress)), diffuseColor.w);
    let wornBinderResult = wornBinder(chip);
    diffuseColor = vec4f(diffuseColor.xyz * (0.913f + 0.137f * wornBinderResult), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.034f, 0.032f, 0.023f) * smoothstep(0.121f, 0.312f, chip.y),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.34f * split * smoothstep(0.63f, 0.86f, distress)),
        diffuseColor.w);
    let roughnessFactor = clamp(scene.roughness + 2.41f * (properties.z - 0.931f), 0.648f, 0.978f);
    diffuseColor = vec4f(diffuseColor.xyz * clamp(1f + 1.16f * (properties.x - 0.966f), 0.73f, 1.042f),
        diffuseColor.w);
    let metalnessFactor = scene.metalness;
${Shading.basisLawn}
    var mapN = textureSampleGrad(normalMapTexture, normalMapSampler, aggregateUV, dx, dy).xyz * 2f - vec3(1f);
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
    reflectedLight.indirectSpecular *= 0.318f;
    reflectedLight.indirectDiffuse *= vec3f(1.011f, 1.008f, 0.983f);
    reflectedLight.directSpecular *= 0.713f;
    reflectedLight.directDiffuse *= vec3f(0.957f, 0.983f, 1.013f);
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.3125f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const path=`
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
    fragmentColor.w = 0.375f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const basaltWall=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let st = fragmentIn.vMapUv;
    let grain = textureSample(mapMap, mapSampler, st * 0.683f).xyz;
    let scatter = mat2x2f(vec2f(0.831f, -0.556f), vec2f(0.556f, 0.831f)) * st;
    let fine = textureSample(mapMap, mapSampler, scatter * 2.154f).z;
    let pore = textureSample(vesiclesMap, vesiclesSampler, scatter * 0.859f).y;
    let colony = textureSample(lichenMap, lichenSampler, st * 0.761f).y;
    let lime = smoothstep(0.107f, 0.123f, colony * 0.681f + pore * 0.162f + fine * 0.041f + grain.z * 0.017f);
    let weather = smoothstep(0.084f, 0.134f, colony * 0.868f + pore * 0.173f);
    let relief = clamp(0.083f + grain.z * 0.676f + fine * 0.379f + pore * 1.13f, 0.216f, 1.679f);
    let stone = mix(vec3f(0.869f, 0.88f, 0.852f), vec3f(1.083f, 1.091f, 1.063f), vec3(weather));
    diffuseColor = vec4f(diffuseColor.xyz * (mix(stone, vec3f(2.435f, 2.426f, 2.189f), vec3(lime)) * relief),
        diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
${Shading.basisLawn}
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv * 1.51f).xyz * 2f
        - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale + (grain.xy * 2f - vec2(1f)) * 0.91f, mapN.z);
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

export const tidalConcrete=`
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
    let surface = fragmentIn.tideMark.xz;
    let scales = dockNoise(surface * 0.872f) + 0.533f * dockNoise(surface * 2.521f);
    let relief = dockNoise(surface * 4.337f + face * 2.1f) + 0.376f * dockNoise(face * 11.272f);
    let pores = dockNoise(surface * 20.611f + face * 16f);
    let bare = smoothstep(0.677f, 0.863f, scales + 0.297f * relief);
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.518f, 0.588f, 0.396f), vec3f(1.016f, 0.979f, 0.92f),
            vec3(bare)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (0.368f + 0.474f * relief + 0.525f * pores), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.095f, 0.084f, 0.061f) * smoothstep(0.661f, 0.888f, pores)
        * bare, diffuseColor.w);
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
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const motorway=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let chipsealResult = chipseal(fragmentIn.vMapUv * 4.65f, fragmentIn.vMapUv);
    diffuseColor = vec4f(diffuseColor.xyz * chipsealResult, diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let roughnessFactor = laneRoughness;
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

export const bridgeRoad=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let dx = dpdx(fragmentIn.vMapUv);
    let dy = dpdy(fragmentIn.vMapUv);
    let groundBasis = mat2x2f(vec2f(dpdx(fragmentIn.site.xz)), vec2f(dpdy(fragmentIn.site.xz)));
    let eyeToRoad = fragmentIn.site - scene.cameraPosition;
    let scale = 1f - smoothstep(4.61f, 10.23f, length(eyeToRoad));
    var ray = vec2f(0f);
    if (scale > 0f && abs(determinant(groundBasis)) > 0.000000000001f) {
        let across = -eyeToRoad.xz * 0.0138f * scale / vec2(max(0.89f, -eyeToRoad.y));
        let akuInverse2Result = akuInverse2(groundBasis);
        ray = mat2x2f(vec2f(dx), vec2f(dy)) * (akuInverse2Result * across);
    }
    let aggregateUV = surfaceUV(fragmentIn.vMapUv, ray, dx, dy);
    let properties = textureSampleGrad(reliefMapTexture, reliefMapSampler, aggregateUV, dx, dy).xyz;
    diffuseColor *= textureSampleGrad(mapMap, mapSampler, aggregateUV, dx, dy);
    diffuseColor *= fragmentIn.vColor;
    let p = fragmentIn.site.xz;
    let grainResult = grain(p * 0.57f);
    let d = grainResult + 0.42f * grain(p * 1.38f) + 0.14f * grain(p * 5.2f);
    let binderGain_mapResult = binderGain_map(fragmentIn.vMapUv);
    diffuseColor = vec4f(diffuseColor.xyz * binderGain_mapResult, diffuseColor.w);
    let age = grain(p * 0.057f) + 0.296f * grain(p * 0.279f);
    let grainResult4 = grain(p * 0.141f);
    let distress = grainResult4 + 0.316f * grain(p * 0.791f) + 0.112f * grain(p * 6.155f);
    let chip = textureSample(stoneGrainMap, stoneGrainSampler, p * 0.563f).xyz;
    let crack = textureSample(fracturesMap, fracturesSampler, p * 0.177f).y;
    let split = 1f - smoothstep(0.028f, 0.061f, crack);
    diffuseColor = vec4f(diffuseColor.xyz * (vec3f(0.988f, 1.018f, 1.082f) * (0.861f + 0.089f * age + 0.067f * d
                + 0.052f * distress)), diffuseColor.w);
    let wornBinderResult = wornBinder(chip);
    diffuseColor = vec4f(diffuseColor.xyz * (0.913f + 0.137f * wornBinderResult), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.034f, 0.032f, 0.023f) * smoothstep(0.121f, 0.312f, chip.y),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.34f * split * smoothstep(0.63f, 0.86f, distress)),
        diffuseColor.w);
    let pitch = fragmentIn.roadLanes.y;
    let edgeDistance = pitch * min(fragmentIn.roadLanes.x, fragmentIn.roadLanes.z - fragmentIn.roadLanes.x);
    let limit = fragmentIn.roadLanes.w;
    let px = fwidth(fragmentIn.roadLanes.x) * pitch;
    let shoulder = 1f - smoothstep(-0.05f, 0.72f, edgeDistance);
    let covered = smoothstep(0.007f, 0.51f, edgeDistance);
    let drift = (age - 0.61f) * 0.236f + (distress - 0.64f) * 0.082f;
    let across2 = (fract(fragmentIn.roadLanes.x) - 0.5f) * pitch + drift;
    let side = abs(across2);
    let rut = abs(side - 0.826f);
    var polish = (1f - smoothstep(0.054f, 0.568f + px * 0.36f, rut)) * covered * limit;
    polish *= 1f - smoothstep(0.204f, 1.211f, px);
    let residual = 1f - smoothstep(0.078f, 0.43f + px, side);
    let tar = smoothstep(0.344f, 0.921f, age + 0.215f * d);
    let preserved = limit * covered * residual * (1f - smoothstep(0.13f, 0.7f, px));
    diffuseColor = vec4f(diffuseColor.xyz * (1f - (0.095f + 0.147f * tar) * polish - (0.036f + 0.069f * tar)
            * preserved), diffuseColor.w);
    let resolved = 1f - smoothstep(0.018f, 0.124f, length(fwidth(fragmentIn.site.xz)));
    let pits = 1f - smoothstep(0.024f, 0.079f, chip.x);
    let sealChipsResult = sealChips(chip, pits, resolved);
    diffuseColor = vec4f(diffuseColor.xyz * sealChipsResult, diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.019f, 0.018f, 0.017f) * smoothstep(0.127f, 0.247f, chip.x),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.113f * shoulder * limit), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.008f, 0.0078f, 0.0073f) * shoulder * limit * distress,
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f + (distress - 0.68f) * (0.261f - 0.09f * polish)),
        diffuseColor.w);
    var roughnessFactor = clamp(scene.roughness + 2.41f * (properties.z - 0.931f), 0.648f, 0.978f);
    diffuseColor = vec4f(diffuseColor.xyz * clamp(1f + 1.16f * (properties.x - 0.966f), 0.73f, 1.042f),
        diffuseColor.w);
    roughnessFactor = clamp(roughnessFactor - 0.116f * polish + 0.021f * preserved, 0.577f, 0.985f);
    let metalnessFactor = scene.metalness;
${Shading.basisLawn}
    var mapN = textureSampleGrad(normalMapTexture, normalMapSampler, aggregateUV, dx, dy).xyz * 2f - vec3(1f);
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
    reflectedLight.indirectSpecular *= 0.318f;
    reflectedLight.indirectDiffuse *= vec3f(1.011f, 1.008f, 0.983f);
    reflectedLight.directSpecular *= 0.713f;
    reflectedLight.directDiffuse *= vec3f(0.957f, 0.983f, 1.013f);
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.3125f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const kerb=`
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
    var kerbBevel = 0f;
    var reliefMix = 1f;
    let sampleSpan = fwidth(fragmentIn.kerbSection.x);
    if (fragmentIn.kerbSection.z < 0f) {
        // The existing path scan supplies the fine paste and a broader
        // wash. Wheel polish and exposed margins follow the actual cut,
        // including the 665 mm transition on each side of the opening.
        let halfWidth = -fragmentIn.kerbSection.z;
        let width = abs(fragmentIn.kerbSection.x);
        let depth = fragmentIn.kerbSection.y;
        let closeUp = 1f - smoothstep(0.032f, 0.168f, sampleSpan);
        let coarse = textureSample(mapMap, mapSampler, fragmentIn.vMapUv * 0.218f).y;
        let grain = clamp(6.4f * (sampledDiffuseColor.y - 0.136f), -0.7f, 0.8f);
        let age = clamp(0.51f + 5.27f * (0.135f - coarse) - 0.18f * grain, 0f, 1f);
        let lane = abs(width - select(0f, 0.5f * halfWidth, halfWidth > 2.53f));
        let tyre = (1f - smoothstep(0.041f, 0.371f, abs(lane - 0.755f))) * smoothstep(0.8f, 1.2f, halfWidth);
        let toe = 1f - smoothstep(0.012f, 0.214f, depth + grain * 0.053f);
        let heel = smoothstep(0.84f, 1.01f, depth + grain * 0.043f);
        let soil = smoothstep(0.294f, 0.675f, width - halfWidth + grain * 0.083f);
        let deposit = (0.181f * toe + 0.113f * heel + 0.175f * soil) * (0.45f + age);
        var body = vec3f(0.807f, 0.827f, 0.855f) * (0.969f - 0.241f * age - 0.064f * tyre);
        body *= vec3f(1f) - vec3f(0.822f, 0.942f, 1.119f) * deposit;
        // Score the flare where the cast slope changes. Only split
        // the middle on broad openings. Filter the cut below a pixel.
        let d = min(abs(width - halfWidth), select(9f, width, halfWidth > 2.15f));
        let aa = 0.54f * sampleSpan + 0.00047f;
        let joint = (1f - smoothstep(0.0039f - aa, 0.0039f + aa, abs(d + 0.002f * grain)))
            * min(1f, 0.0097f / aa) * closeUp;
        body *= 1f - joint * (0.348f + 0.135f * age);
        diffuseColor = vec4f(diffuseColor.xyz * body, diffuseColor.w);
        reliefMix = 0.614f + 0.199f * age;
    } else if (fragmentIn.kerbSection.z > 0.5f) {
        let stone = 1f - step(0.5f, abs(fragmentIn.kerbSection.z - 2f));
        let gutter = step(2.5f, fragmentIn.kerbSection.z);
        let pitch = mix(2.94f, 0.914f, stone);
        let along = fragmentIn.kerbSection.x;
        let around = fragmentIn.kerbSection.y;
        let span = max(0.0001f, sampleSpan * pitch);
        let closeUp = 1f - smoothstep(0.025f, 0.173f, span);
        let phase = fract(floor(along + 0.5f) * 0.387239f);
        let offset = 0.121f * (fract(phase * (1f + phase) * 11.79f) - 0.5f) * stone;
        let section = floor(along - offset / pitch);
        var h = fract(vec2(section) * vec2f(0.1031f, 0.1387f) + vec2f(0.17f, 0.91f));
        h = fract(vec2f(17.17f, 41.31f) * (h.x + h.y) * h.yx);
        let stoneWear = 0.684f + 0.612f * h.x;
        let poured = vec3f(0.875f, 0.883f, 0.891f) * (0.95f + 0.108f * h.y);
        let basalt = vec3f(0.294f, 0.327f, 0.353f) * stoneWear;
        var body = mix(poured, basalt, vec3(stone));
        let akuAverage = mix(vec3f(0.88f), vec3f(0.295f, 0.325f, 0.35f), vec3(stone));
        body = mix(body, akuAverage, vec3(smoothstep(0.18f, 0.74f, sampleSpan)));
        let toe = (1f - smoothstep(0.06f, 0.179f, around)) * (1f - gutter);
        let seam = 1f - smoothstep(0.006f, 0.057f, min(abs(around - 0.021f), abs(around - 0.224f)));
        let silt = gutter * (0.192f + 0.158f * seam + 0.032f * (0.5f - h.y) * closeUp);
        let damp = mix(vec3f(1f), vec3f(0.76f, 0.74f, 0.673f), vec3(silt));
        body *= damp * (1f - toe * 0.212f - silt);
        reliefMix = 1f - 0.572f * stone;
        if (closeUp > 0f) {
            let uv = vec2f(along * pitch, around);
            let grain = textureSample(kerbAggregateMap, kerbAggregateSampler, uv * vec2f(0.892f, 1.76f)).xyz;
            let chip = clamp(3.49f * grain.y - 0.693f, -0.486f, 0.781f);
            let stain = textureSample(mapMap, mapSampler, vec2f(0.194f, 0.785f) * uv).y;
            let aged = 1f - smoothstep(0.042f, 0.167f, stain + 0.027f * chip);
            let seep = smoothstep(0.473f, 0.965f, aged + 0.141f * seam + 0.089f * h.y);
            let moss = clamp(seep * (0.179f * stone + 0.161f + 0.345f * gutter + 0.19f * toe), 0f, 1f);
            let strip = textureSample(mapMap, mapSampler, vec2f(uv.x * 0.032f + 1.872f, uv.y * 0.21f + 0.574f)).y;
            let film = smoothstep(0.079f, 0.171f, strip + 0.036f * chip);
            let streak = gutter * (1f - smoothstep(0.012f, 0.096f, 0.224f - around + 0.013f * chip));
            let deposit = (0.49f + 0.54f * film) * (0.412f * streak + 0.351f * toe + 0.136f * gutter * seep);
            body *= mix(vec3f(1f), vec3f(0.428f, 0.377f, 0.318f), vec3(deposit * closeUp));
            body *= 1f + 0.166f * (film - 0.545f) * closeUp;
            // Only kind 3 carries the cast water table. The developed
            // profile runs from the asphalt seam at 21 mm to the low
            // point at 224 mm. Slab and driveway tops are untagged.
            if (gutter > 0f) {
                let retained = clamp(0.304f + 4.2f * (0.114f - stain) + 0.685f * (0.36f - film)
                    + 0.297f * seep - 0.421f * chip + 0.171f * (0.5f - h.y), 0f, 1f);
                let tar = 1f - smoothstep(0.006f, 0.043f, around - 0.021f
                    + 0.021f * chip - 0.028f * retained);
                let flow = 1f - smoothstep(0.014f, 0.159f, 0.224f - around
                    - 0.053f * retained + 0.044f * chip);
                let residue = min(1f, tar * 0.521f + retained * (0.427f + 0.426f * flow));
                body *= mix(vec3f(1f), vec3f(0.461f, 0.427f, 0.378f), vec3(residue * closeUp));
            }
            // Water polish softens the table. The top arris remains
            // exposed and the lawn side traps small patches of soil.
            let crown = (1f - stone) * (1f - gutter);
            let back = smoothstep(0.332f, 0.412f, around + 0.026f * chip);
            let nose = 1f - smoothstep(0.006f, 0.041f, abs(around - 0.208f + 0.008f * chip));
            body *= 1f + crown * closeUp * (0.115f * nose - back * (0.074f + 0.253f * aged));
            reliefMix -= gutter * closeUp * 0.298f;
            body *= 1f + chip * (0.199f + 0.368f * stone - 0.076f * gutter) * closeUp;
            body *= mix(vec3f(1f), vec3f(0.681f, 0.728f, 0.529f), vec3(moss * closeUp));
            var edge = (fract(along + 0.5f) - 0.5f) * pitch;
            edge -= offset;
            let rough = chip * mix(0.0017f, 0.0052f, stone);
            let d = abs(edge + rough);
            let radius = mix(0.0031f, 0.0101f, stone);
            let aa = span * 0.54f + 0.00047f;
            let coverage = (1f - smoothstep(radius - aa, radius + aa, d)) * min(1f, 2.3f * radius / aa);
            let bevel = 1f - smoothstep(0f, 0.0029f + aa, abs(d - radius));
            let wear = smoothstep(0f, 0.005f, 0.006f - abs(around - 0.194f) + 0.006f * chip);
            body *= 1f + wear * stone * 0.18f * closeUp;
            body *= 1f - 0.196f * bevel * closeUp * min(1f, 0.012f / aa);
            let join = mix(body * 0.317f, vec3f(0.579f, 0.559f, 0.513f), vec3(stone));
            body = mix(body, join, vec3(coverage * closeUp));
            kerbBevel = sign(edge) * bevel * closeUp * min(1f, 0.005f / aa) * mix(-0.254f, 0.223f, stone);
        }
        diffuseColor = vec4f(diffuseColor.xyz * body, diffuseColor.w);
    }
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    var tbn = getTangentFrame(-fragmentIn.vViewPosition, normal, fragmentIn.vNormalMapUv);
    tbn[0] *= faceDirection;
    tbn[1] *= faceDirection;
    let nonPerturbedNormal = normal;
    let kerbBaseNormal = normal;
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale, mapN.z);
    normal = normalize(tbn * mapN);
    normal = normalize(mix(kerbBaseNormal, normal, vec3(reliefMix)));
    let ramp = vec2f(dpdx(fragmentIn.kerbSection.x), dpdy(fragmentIn.kerbSection.x));
    let axis = -(dpdx(fragmentIn.vViewPosition) * ramp.x + dpdy(fragmentIn.vViewPosition) * ramp.y);
    normal = normalize(normal + axis * (kerbBevel * inverseSqrt(max(0.00000000000000001f, dot(axis, axis)))));
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormalLawn}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.375f;
    if (scene.curveNight > 0.001f) {
        let face = cross(dpdx(fragmentIn.vViewPosition), dpdy(fragmentIn.vViewPosition));
        let rise = dot(face, scene.viewMatrix[1].xyz);
        if (dot(fwidth(fragmentIn.vNormal), vec3f(1f)) > 0.00012f && rise * rise < 0.0289f * dot(face, face)) {
            let n = mix(nonPerturbedNormal, normal, vec3(0.173f));
            let axis2 = viewToWorldRotation() * n;
            let arc = axis2.x / max(0.0001f, abs(axis2.x) + abs(axis2.z));
            var phase2: f32;
            if (axis2.z >= 0f) {
                phase2 = 1f + arc;
            } else {
                phase2 = 3f - arc;
            }
            fragmentColor.w = (1712f + 20f * phase2) / 2048f;
        }
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const glennPavers=`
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
    let foyerFloor = fragmentIn.glennUV.y > 17.179f;
    let pitch = select(vec2f(1.231f, 0.6155f), vec2f(0.514f, 0.348f), vec2(foyerFloor));
    let pt = fragmentIn.glennUV / pitch;
    let w = clamp(fwidth(pt) * 0.544f, vec2(0.00023f), vec2(0.354f));
    let edge = abs(fract(pt) - vec2(0.5f));
    let join = smoothstep(vec2(0.499f) - w, vec2(0.499f) + w, edge + vec2(0.002f));
    let seam = max(join.x, join.y);
    let guide = glennBar(fract(pt.y * 0.25f) - 0.5f, select(0.023f, 0.117f, foyerFloor), w.y * 0.25f);
    let glennHashResult = glennHash(floor(pt));
    diffuseColor = vec4f(diffuseColor.xyz * (0.853f + 0.267f * glennHashResult), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f + guide * select(0.332f, 1.264f, foyerFloor)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f + seam * select(-0.362f, 0.382f, foyerFloor)), diffuseColor.w);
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
    fragmentColor.w = select(0.375f, 0.28125f, foyerFloor);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const airportPavers=`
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
    fragmentColor.w = 0.375f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const tunnelRoad=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    let chipsealResult = chipseal(fragmentIn.vMapUv * 4.65f, fragmentIn.vMapUv);
    diffuseColor = vec4f(diffuseColor.xyz * chipsealResult, diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let outgoingLight = tunnelAsphalt(diffuseColor.xyz, fragmentIn.vMapUv * 4.65f, fragmentIn.vViewPosition);
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.792f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const galleryRoad=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let chipsealResult = chipseal(fragmentIn.vMapUv * 4.65f, fragmentIn.vMapUv);
    diffuseColor = vec4f(diffuseColor.xyz * chipsealResult, diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let roughnessFactor = laneRoughness;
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
    let totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    let totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    var outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
    let coverSun = outgoingLight * scene.coverGrade;
    let coverTint = vec3f(1f, 0.821f, 0.606f);
    let span = abs(fragmentIn.vMapUv.x * 4.65f);
    let lobe = smoothstep(0.4f, 5.6f, span);
    let coverGlow = diffuseColor.xyz * coverTint * (0.49f + 0.18f * lobe);
    outgoingLight = coverSun + coverGlow * (0.654f + 0.173f * scene.coverNight);
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.792f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const groundEdge=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var clearcoatSpecularDirect: vec3f;
    var clearcoatSpecularIndirect: vec3f;
    var sheenSpecularDirect: vec3f;
    var sheenSpecularIndirect: vec3f;
    fragmentIn = stageData;
    hardstand = 0f;
    sealedTar = 0f;
    constructed = 0f;
    reserveWeight = 0f;
    stemShade = 0f;
    shelter = 0f;
    landSlope = vec2f(0f);
    landRoughness = 0.89f;
    shoreWeight = 0f;
    shoreAlbedo = vec3f(0f);
    rockSlope = vec3f(0f);
    lipShade = 0f;
    roadPits = 0f;
    sealAge = 0f;
    clearcoatSpecularDirect = vec3f(0f);
    clearcoatSpecularIndirect = vec3f(0f);
    sheenSpecularDirect = vec3f(0f);
    sheenSpecularIndirect = vec3f(0f);
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor = vec4f(groundTexture(fragmentIn.atlasUV, fragmentIn.ortho), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - lipShade), diffuseColor.w);
    let wells = max(stemShade, 0.667f * shelter) * fragmentIn.planeBand * (1f - constructed);
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), vec3f(0.683f, 0.594f, 0.487f), vec3(wells)),
        diffuseColor.w);
    let roughnessFactor = landRoughness;
    let metalnessFactor = scene.metalness;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    var reliefAxis = vec3f(landSlope.x * 0.9240774f - landSlope.y * 0.38220546f, 0f, landSlope.y * 0.9240774f
        + landSlope.x * 0.38220546f);
    reliefAxis += vec3f(rockSlope.x * 0.9240774f - rockSlope.z * 0.38220546f, rockSlope.y,
        rockSlope.z * 0.9240774f + rockSlope.x * 0.38220546f);
    normal = normalize(normal + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz, scene.viewMatrix[2].xyz)
        * reliefAxis);
${Shading.surfaceProperties}
    leafLustre(&material);
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    // A sports beam estimates the albedo from the existing scene.
    // Split off the directional occlusion when the cool moon is up,
    // preserving the actual moon shadow in the base RGB.
    let lunarTurf = syntheticTurf && scene.solarFlux.z > 1.08f * scene.solarFlux.x && shadowFactor < 1f;
    if (lunarTurf) { directLight.color = directionalLight.color; }
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.physicalSky}
${Shading.localIrradianceRoad}
${Shading.distanceFade}
    let totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    let totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    var outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
    var occlusion = 0f;
    if (lunarTurf) {
        let lost = (reflectedLight.directDiffuse + reflectedLight.directSpecular) * (1f - shadowFactor);
        let luma = vec3f(0.213f, 0.715f, 0.072f);
        occlusion = dot(lost, luma) / max(0.0001f, dot(outgoingLight, luma));
        outgoingLight -= lost;
    }
    outgoingLight = max(vec3f(0f), outgoingLight - reflectedLight.indirectDiffuse * max(0.763f * stemShade,
            0.928f * shelter));
    let range = length(fragmentIn.vViewPosition);
    let viewer = viewToWorldRotation() * fragmentIn.vViewPosition;
    let wideAngle = smoothstep(14f, 109f, viewer.y);
    var blend = smoothstep(84f - 32f * wideAngle, 252f - 31f * wideAngle, range);
    let horizontal = length(viewer.xz);
    let paint = (1f - fragmentIn.planeBand) * (1f - smoothstep(233f, 341f, horizontal));
    blend *= (1f - paint * 0.968f) * (1f - hardstand * 0.979f);
    blend *= 1f - constructed * 0.924f * (1f - smoothstep(187f, 290f, horizontal));
    blend *= 1f - reserveWeight * (1f - smoothstep(123f, 182f, range));
    let shore = shoreWeight;
    if (blend > 0.0001f) {
        var matchedSeal: f32;
        let sheet = flightSurface(fragmentIn.atlasUV, horizontal, &matchedSeal);
        let position = scene.cameraPosition - viewer;
        let n = viewToWorldRotation() * nonPerturbedNormal;
        var aerial = surveyLight(sheet.xyz, position, n, scene.solarAxis);
        let pad = smoothstep(0.87f, 0.99f, sealedTar) * matchedSeal;
        var alpha = sheet.w * max(blend, pad * smoothstep(166f, 283f, horizontal));
        if (shore > 0.002f) {
            let slope = viewToWorldRotation() * normal;
            let rock = surveyLight(shoreAlbedo, position, slope, scene.solarAxis);
            let coastMix = smoothstep(74f, 191f, range);
            aerial = mix(aerial, rock, vec3(shore));
            alpha = mix(alpha, coastMix, shore);
        }
        outgoingLight = mix(outgoingLight, aerial, vec3(alpha));
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.planeBand < 0.5f || sealedTar > 0.5f) {
        fragmentColor.w = 0.3125f;
    } else {
        if (max(hardstand, constructed) > 0.5f) {
            fragmentColor.w = 0.375f;
            // Stay in the existing slab class, including in RGBA8.
            if (lunarTurf) {
                fragmentColor.w = 96f / 255f + clamp(occlusion, 0f, 0.78f) / 68f;
            }
        }
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const groundFlat=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var clearcoatSpecularDirect: vec3f;
    var clearcoatSpecularIndirect: vec3f;
    var sheenSpecularDirect: vec3f;
    var sheenSpecularIndirect: vec3f;
    fragmentIn = stageData;
    hardstand = 0f;
    sealedTar = 0f;
    constructed = 0f;
    reserveWeight = 0f;
    stemShade = 0f;
    shelter = 0f;
    landSlope = vec2f(0f);
    landRoughness = 0.89f;
    shoreWeight = 0f;
    shoreAlbedo = vec3f(0f);
    rockSlope = vec3f(0f);
    lipShade = 0f;
    roadPits = 0f;
    sealAge = 0f;
    clearcoatSpecularDirect = vec3f(0f);
    clearcoatSpecularIndirect = vec3f(0f);
    sheenSpecularDirect = vec3f(0f);
    sheenSpecularIndirect = vec3f(0f);
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor = vec4f(groundTexture(fragmentIn.atlasUV, fragmentIn.ortho), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - lipShade), diffuseColor.w);
    let wells = max(stemShade, 0.667f * shelter) * fragmentIn.planeBand * (1f - constructed);
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), vec3f(0.683f, 0.594f, 0.487f), vec3(wells)),
        diffuseColor.w);
    let roughnessFactor = landRoughness;
    let metalnessFactor = scene.metalness;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    var reliefAxis = vec3f(landSlope.x * 0.9240774f - landSlope.y * 0.38220546f, 0f, landSlope.y * 0.9240774f
        + landSlope.x * 0.38220546f);
    reliefAxis += vec3f(rockSlope.x * 0.9240774f - rockSlope.z * 0.38220546f, rockSlope.y,
        rockSlope.z * 0.9240774f + rockSlope.x * 0.38220546f);
    normal = normalize(normal + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz, scene.viewMatrix[2].xyz)
        * reliefAxis);
${Shading.surfaceProperties}
    leafLustre(&material);
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.directionalSun}
    // A sports beam estimates the albedo from the existing scene.
    // Split off the directional occlusion when the cool moon is up,
    // preserving the actual moon shadow in the base RGB.
    let lunarTurf = syntheticTurf && scene.solarFlux.z > 1.08f * scene.solarFlux.x && shadowFactor < 1f;
    if (lunarTurf) { directLight.color = directionalLight.color; }
    RE_Direct_Physical(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.physicalSky}
${Shading.localIrradianceRoad}
${Shading.distanceFade}
    let totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    let totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    var outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
    var occlusion = 0f;
    if (lunarTurf) {
        let lost = (reflectedLight.directDiffuse + reflectedLight.directSpecular) * (1f - shadowFactor);
        let luma = vec3f(0.213f, 0.715f, 0.072f);
        occlusion = dot(lost, luma) / max(0.0001f, dot(outgoingLight, luma));
        outgoingLight -= lost;
    }
    outgoingLight = max(vec3f(0f), outgoingLight - reflectedLight.indirectDiffuse * max(0.763f * stemShade,
            0.928f * shelter));
    let range = length(fragmentIn.vViewPosition);
    let viewer = viewToWorldRotation() * fragmentIn.vViewPosition;
    let wideAngle = smoothstep(14f, 109f, viewer.y);
    var blend = smoothstep(84f - 32f * wideAngle, 252f - 31f * wideAngle, range);
    let horizontal = length(viewer.xz);
    let paint = (1f - fragmentIn.planeBand) * (1f - smoothstep(233f, 341f, horizontal));
    blend *= (1f - paint * 0.968f) * (1f - hardstand * 0.979f);
    blend *= 1f - constructed * 0.924f * (1f - smoothstep(187f, 290f, horizontal));
    blend *= 1f - reserveWeight * (1f - smoothstep(123f, 182f, range));
    var shore = shoreWeight;
    shore *= 1f - smoothstep(133f, 251f, range);
    if (blend > 0.0001f) {
        var matchedSeal: f32;
        let sheet = flightSurface(fragmentIn.atlasUV, horizontal, &matchedSeal);
        let position = scene.cameraPosition - viewer;
        let n = viewToWorldRotation() * nonPerturbedNormal;
        var aerial = surveyLight(sheet.xyz, position, n, scene.solarAxis);
        let pad = smoothstep(0.87f, 0.99f, sealedTar) * matchedSeal;
        var alpha = sheet.w * max(blend, pad * smoothstep(166f, 283f, horizontal));
        if (shore > 0.002f) {
            let slope = viewToWorldRotation() * normal;
            let rock = surveyLight(shoreAlbedo, position, slope, scene.solarAxis);
            let coastMix = smoothstep(74f, 191f, range);
            aerial = mix(aerial, rock, vec3(shore));
            alpha = mix(alpha, coastMix, shore);
        }
        outgoingLight = mix(outgoingLight, aerial, vec3(alpha));
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.planeBand < 0.5f || sealedTar > 0.5f) {
        fragmentColor.w = 0.3125f;
    } else {
        if (max(hardstand, constructed) > 0.5f) {
            fragmentColor.w = 0.375f;
            // Stay in the existing slab class, including in RGBA8.
            if (lunarTurf) {
                fragmentColor.w = 96f / 255f + clamp(occlusion, 0f, 0.78f) / 68f;
            }
        }
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const road2=`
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
    let p = fragmentIn.site.xz;
    let grainResult = grain(p * 0.57f);
    let d = grainResult + 0.42f * grain(p * 1.38f) + 0.14f * grain(p * 5.2f);
    let binderGain_mapResult = binderGain_map(fragmentIn.vMapUv);
    diffuseColor = vec4f(diffuseColor.xyz * binderGain_mapResult, diffuseColor.w);
    let age = grain(p * 0.057f) + 0.296f * grain(p * 0.279f);
    let grainResult4 = grain(p * 0.141f);
    let distress = grainResult4 + 0.316f * grain(p * 0.791f) + 0.112f * grain(p * 6.155f);
    let chip = textureSample(stoneGrainMap, stoneGrainSampler, p * 0.563f).xyz;
    let crack = textureSample(fracturesMap, fracturesSampler, p * 0.177f).y;
    let split = 1f - smoothstep(0.028f, 0.061f, crack);
    diffuseColor = vec4f(diffuseColor.xyz * (vec3f(0.988f, 1.018f, 1.082f) * (0.861f + 0.089f * age + 0.067f * d
                + 0.052f * distress)), diffuseColor.w);
    let wornBinderResult = wornBinder(chip);
    diffuseColor = vec4f(diffuseColor.xyz * (0.913f + 0.137f * wornBinderResult), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.034f, 0.032f, 0.023f) * smoothstep(0.121f, 0.312f, chip.y),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.34f * split * smoothstep(0.63f, 0.86f, distress)),
        diffuseColor.w);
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
    reflectedLight.indirectSpecular *= 0.318f;
    reflectedLight.indirectDiffuse *= vec3f(1.011f, 1.008f, 0.983f);
    reflectedLight.directSpecular *= 0.713f;
    reflectedLight.directDiffuse *= vec3f(0.957f, 0.983f, 1.013f);
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.3125f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const bridgeRoad2=`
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
    let p = fragmentIn.site.xz;
    let grainResult = grain(p * 0.57f);
    let d = grainResult + 0.42f * grain(p * 1.38f) + 0.14f * grain(p * 5.2f);
    let binderGain_mapResult = binderGain_map(fragmentIn.vMapUv);
    diffuseColor = vec4f(diffuseColor.xyz * binderGain_mapResult, diffuseColor.w);
    let age = grain(p * 0.057f) + 0.296f * grain(p * 0.279f);
    let grainResult4 = grain(p * 0.141f);
    let distress = grainResult4 + 0.316f * grain(p * 0.791f) + 0.112f * grain(p * 6.155f);
    let chip = textureSample(stoneGrainMap, stoneGrainSampler, p * 0.563f).xyz;
    let crack = textureSample(fracturesMap, fracturesSampler, p * 0.177f).y;
    let split = 1f - smoothstep(0.028f, 0.061f, crack);
    diffuseColor = vec4f(diffuseColor.xyz * (vec3f(0.988f, 1.018f, 1.082f) * (0.861f + 0.089f * age + 0.067f * d
                + 0.052f * distress)), diffuseColor.w);
    let wornBinderResult = wornBinder(chip);
    diffuseColor = vec4f(diffuseColor.xyz * (0.913f + 0.137f * wornBinderResult), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.034f, 0.032f, 0.023f) * smoothstep(0.121f, 0.312f, chip.y),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.34f * split * smoothstep(0.63f, 0.86f, distress)),
        diffuseColor.w);
    let pitch = fragmentIn.roadLanes.y;
    let edgeDistance = pitch * min(fragmentIn.roadLanes.x, fragmentIn.roadLanes.z - fragmentIn.roadLanes.x);
    let limit = fragmentIn.roadLanes.w;
    let px = fwidth(fragmentIn.roadLanes.x) * pitch;
    let shoulder = 1f - smoothstep(-0.05f, 0.72f, edgeDistance);
    let covered = smoothstep(0.007f, 0.51f, edgeDistance);
    let drift = (age - 0.61f) * 0.236f + (distress - 0.64f) * 0.082f;
    let across = (fract(fragmentIn.roadLanes.x) - 0.5f) * pitch + drift;
    let side = abs(across);
    let rut = abs(side - 0.826f);
    var polish = (1f - smoothstep(0.054f, 0.568f + px * 0.36f, rut)) * covered * limit;
    polish *= 1f - smoothstep(0.204f, 1.211f, px);
    let residual = 1f - smoothstep(0.078f, 0.43f + px, side);
    let tar = smoothstep(0.344f, 0.921f, age + 0.215f * d);
    let preserved = limit * covered * residual * (1f - smoothstep(0.13f, 0.7f, px));
    diffuseColor = vec4f(diffuseColor.xyz * (1f - (0.095f + 0.147f * tar) * polish - (0.036f + 0.069f * tar)
            * preserved), diffuseColor.w);
    let resolved = 1f - smoothstep(0.018f, 0.124f, length(fwidth(fragmentIn.site.xz)));
    let pits = 1f - smoothstep(0.024f, 0.079f, chip.x);
    let sealChipsResult = sealChips(chip, pits, resolved);
    diffuseColor = vec4f(diffuseColor.xyz * sealChipsResult, diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.019f, 0.018f, 0.017f) * smoothstep(0.127f, 0.247f, chip.x),
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.113f * shoulder * limit), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.008f, 0.0078f, 0.0073f) * shoulder * limit * distress,
        diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f + (distress - 0.68f) * (0.261f - 0.09f * polish)),
        diffuseColor.w);
    var roughnessFactor = scene.roughness;
    roughnessFactor = clamp(roughnessFactor - 0.116f * polish + 0.021f * preserved, 0.577f, 0.985f);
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
    reflectedLight.indirectSpecular *= 0.318f;
    reflectedLight.indirectDiffuse *= vec3f(1.011f, 1.008f, 0.983f);
    reflectedLight.directSpecular *= 0.713f;
    reflectedLight.directDiffuse *= vec3f(0.957f, 0.983f, 1.013f);
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.3125f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`
