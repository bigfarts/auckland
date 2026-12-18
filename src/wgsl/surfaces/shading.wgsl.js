export const distanceFade=`
    let viewSpan = length(fragmentIn.vViewPosition);
    let aboveGround = (viewToWorldRotation() * fragmentIn.vViewPosition).y;
    let highAngle = smoothstep(11f, 86f, aboveGround);
    let scaleRange = smoothstep(66f - 47f * highAngle, 299f - 146f * highAngle, viewSpan);
    let zenith = max(0f, (viewToWorldRotation() * normal).y);
    reflectedLight.directDiffuse *= 1f - (0.215f + 0.232f * zenith) * scaleRange;
    reflectedLight.indirectDiffuse *= 1f - 0.273f * scaleRange;
    reflectedLight.indirectSpecular *= 1f - 0.42f * scaleRange;
`

export const directionalSun=`
    let directionalLight = scene.directionalLights[0];
    var directLight: IncidentLight;
    getDirectionalLightInfo(directionalLight, &directLight);
    let directionalLightShadow = scene.directionalLightShadows[0];
    var shadowFactor: f32;
    if (directLight.visible && scene.receiveShadow != 0u) {
        let sunVisibility = filteredSun(directionalLightShadow.shadowMapSize,
            directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias,
            fragmentIn.vDirectionalShadowCoord);
        shadowFactor = districtBeam(sunVisibility, geometryNormal, nonPerturbedNormal);
    } else {
        shadowFactor = 1f;
    }
    directLight.color *= shadowFactor;
`

export const safeNormal=`
    if (!(dot(normal, normal) > 0.01f)) {
        normal = scene.viewMatrix[1].xyz;
    }
    let geometryNormal = normal;
`

export const localIrradiance=`
    if (scene.fineGrid.w > 0f) {
        var gridWeight: f32;
        let beam = localIrradiance(normal, &gridWeight);
        let baseLayer = material.diffuseColor;
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, baseLayer * beam.xyz,
            vec3(gridWeight));
        let gloss = clamp(0.28f + beam.w * 1.04f + 0.41f * dot(beam.xyz, vec3f(0.24f, 0.66f, 0.1f)), 0.22f,
            1.08f);
        reflectedLight.indirectSpecular *= mix(1f, gloss, gridWeight);
    }
`

export const eyeDirection=`
    var geometryViewDir: vec3f;
    if (scene.isOrthographic != 0u) {
        geometryViewDir = vec3f(0f, 0f, 1f);
    } else {
        geometryViewDir = normalize(fragmentIn.vViewPosition);
    }
`

export const diffuseSky=`
    var iblIrradiance = vec3f(0f);
    var irradiance = getAmbientLightIrradiance(scene.ambientLightColor);
    let hemisphereLight = scene.hemisphereLights[0];
    irradiance += getHemisphereLightIrradiance(hemisphereLight, geometryNormal) * vec3f(0.911f, 0.962f, 1.043f);
    iblIrradiance += getIBLIrradiance(geometryNormal);
    irradiance += iblIrradiance;
    RE_IndirectDiffuse_Lambert(irradiance, material, &reflectedLight);
`

export const basis=`
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    let nonPerturbedNormal = normal;
`

export const clearcoat=`
    var clearcoatSpecularDirect: vec3f;
    var clearcoatSpecularIndirect: vec3f;
    var sheenSpecularDirect: vec3f;
    var sheenSpecularIndirect: vec3f;
    fragmentIn = stageData;
    clearcoatSpecularDirect = vec3f(0f);
    clearcoatSpecularIndirect = vec3f(0f);
    sheenSpecularDirect = vec3f(0f);
    sheenSpecularIndirect = vec3f(0f);
`

export const surfaceProperties=`
    var material: PhysicalMaterial;
    material.diffuseColor = diffuseColor.xyz;
    material.diffuseContribution = diffuseColor.xyz * (1f - metalnessFactor);
    material.metalness = metalnessFactor;
    let dxy = max(abs(dpdx(nonPerturbedNormal)), abs(dpdy(nonPerturbedNormal)));
    let geometryRoughness = max(max(dxy.x, dxy.y), dxy.z);
    material.roughness = max(roughnessFactor, 0.045f);
    material.roughness += geometryRoughness;
    material.roughness = min(material.roughness, 1f);
    material.specularColor = vec3f(0.04f);
    material.specularColorBlended = mix(material.specularColor, diffuseColor.xyz, vec3(metalnessFactor));
    material.specularF90_ = 1f;
`

export const localIrradianceRoad=`
    if (scene.fineGrid.w > 0f) {
        var gridWeight: f32;
        let beam = localIrradiance(normal, &gridWeight);
        let baseLayer = material.diffuseContribution;
        reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, baseLayer * beam.xyz,
            vec3(gridWeight));
        let gloss = clamp(0.28f + beam.w * 1.04f + 0.41f * dot(beam.xyz, vec3f(0.24f, 0.66f, 0.1f)), 0.22f,
            1.08f);
        reflectedLight.indirectSpecular *= mix(1f, gloss, gridWeight);
    }
`

export const physicalSky=`
    var iblIrradiance = vec3f(0f);
    var irradiance = getAmbientLightIrradiance(scene.ambientLightColor);
    let hemisphereLight = scene.hemisphereLights[0];
    irradiance += getHemisphereLightIrradiance(hemisphereLight, geometryNormal) * vec3f(0.911f, 0.962f, 1.043f);
    var radiance = vec3f(0f);
    iblIrradiance += getIBLIrradiance(geometryNormal);
    let iblRadiance = getIBLRadiance(geometryViewDir, geometryNormal, material.roughness);
    radiance += iblRadiance;
    RE_IndirectDiffuse_Physical(irradiance, material, &reflectedLight);
    RE_IndirectSpecular_Physical(radiance, iblIrradiance, material, &reflectedLight);
`

export const safeNormalLawn=`
    if (!(dot(normal, normal) > 0.01f)) {
        if (dot(nonPerturbedNormal, nonPerturbedNormal) > 0.01f) {
            normal = nonPerturbedNormal;
        } else {
            normal = scene.viewMatrix[1].xyz;
        }
    }
    let geometryNormal = normal;
`

export const standardFinish=`
    let totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
    let totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
    let outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
`

export const basisLawn=`
    var normal = normalize(fragmentIn.vNormal);
    let tbn = getTangentFrame(-fragmentIn.vViewPosition, normal, fragmentIn.vNormalMapUv);
    let nonPerturbedNormal = normal;
`

export const blinnPhongSky=`
    var iblIrradiance = vec3f(0f);
    var irradiance = getAmbientLightIrradiance(scene.ambientLightColor);
    let hemisphereLight = scene.hemisphereLights[0];
    irradiance += getHemisphereLightIrradiance(hemisphereLight, geometryNormal) * vec3f(0.911f, 0.962f, 1.043f);
    iblIrradiance += getIBLIrradiance(geometryNormal);
    irradiance += iblIrradiance;
    RE_IndirectDiffuse_BlinnPhong(irradiance, material, &reflectedLight);
`

export const directionalSunTreeBush=`
    let directionalLight = scene.directionalLights[0];
    var directLight: IncidentLight;
    getDirectionalLightInfo(directionalLight, &directLight);
    let directionalLightShadow = scene.directionalLightShadows[0];
    var shadowFactor: f32;
    if (directLight.visible && scene.receiveShadow != 0u) {
        let sunVisibility = filteredSun(directionalLightShadow.shadowMapSize,
            directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias,
            fragmentIn.vDirectionalShadowCoord);
        shadowFactor = districtBeam(sunVisibility, geometryNormal);
    } else {
        shadowFactor = 1f;
    }
    directLight.color *= shadowFactor;
`

export const lightCurvature=`
    if (scene.curveNight > 0.001f) {
        if (dot(fwidth(fragmentIn.vNormal), vec3f(1f)) > 0.00012f && fragmentColor.w > 0.99f) {
            let n = mix(nonPerturbedNormal, normal, vec3(0.173f));
            let axis = viewToWorldRotation() * n;
            let arc = axis.x / max(0.0001f, abs(axis.x) + abs(axis.z));
            var phase: f32;
            if (axis.z >= 0f) {
                phase = 1f + arc;
            } else {
                phase = 3f - arc;
            }
            fragmentColor.w = (1712f + 20f * phase) / 2048f;
        }
    }
`

export const clearcoatMitFloor=`
    var clearcoatSpecularDirect: vec3f;
    var clearcoatSpecularIndirect: vec3f;
    var sheenSpecularDirect: vec3f;
    var sheenSpecularIndirect: vec3f;
    clearcoatSpecularDirect = vec3f(0f);
    clearcoatSpecularIndirect = vec3f(0f);
    sheenSpecularDirect = vec3f(0f);
    sheenSpecularIndirect = vec3f(0f);
`

export const physicalSkyStationStone=`
    var iblIrradiance = vec3f(0f);
    var radiance = vec3f(0f);
    iblIrradiance += getIBLIrradiance(geometryNormal);
    let iblRadiance = getIBLRadiance(geometryViewDir, geometryNormal, material.roughness);
    radiance += iblRadiance;
    RE_IndirectSpecular_Physical(radiance, iblIrradiance, material, &reflectedLight);
`

export const dotNVmsBlock=`
    let dotNVms = clamp(dot(geometryNormal, geometryViewDir), 0f, 1f);
    material.dfg = textureSample(dfgLUTMap, dfgLUTSampler, vec2f(material.roughness, dotNVms)).xy;
    let EssMs = material.dfg[0u] + material.dfg[1u];
    material.multiScatteringCompensation = vec3(1f) + material.specularColorBlended * (1f / EssMs - 1f);
`

export const faceDirection=`
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
`

export const surfaceColour=`
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
`

export const surfaceColourPaua=`
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let material = BlinnPhongMaterial(diffuseColor.xyz, scene.specular, scene.shininess, specularStrength);
`

export const surfaceColourGlass=`
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
`

export const finishColour=`
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        let n = viewToWorldRotation() * normal;
        let upper = clamp(fragmentIn.leafLayer.y / max(fragmentIn.leafLayer.w, 1f), 0f, 1f);
        let skylight = 0.748f + 0.344f * upper + 0.152f * n.y;
        let fill = diffuseColor.xyz * vec3f(0.143f, 0.158f, 0.156f) * scene.canopyFill;
        outgoingLight += fill * skylight;
        if (scene.leafWetness > 0.001f) {
            let V = normalize(fragmentIn.vViewPosition);
            let mirror = dot(scene.viewMatrix[1].xyz, reflect(-V, normal));
            let incidence = 1f - clamp(dot(normal, V), 0f, 1f);
            let sky = smoothstep(0.05f, 0.84f, mirror) * skylight;
            let edge = incidence * incidence;
            outgoingLight += scene.canopyFill * vec3f(0.76f, 0.873f, 1f) * (0.004f + 0.022f * edge * edge) * sky
                * scene.leafWetness;
        }
    }
    let amber = grazingDaylight();
    if (amber > 0.001f) {
        let rotation = viewToWorldRotation();
        let ray = mat3x3f(-rotation[0], -rotation[1], -rotation[2]) * normalize(fragmentIn.vViewPosition);
        let face = viewToWorldRotation() * normal;
        let height = max(0.15f, fragmentIn.leafLayer.w);
        let offset = fragmentIn.leafLayer.xyz / vec3(height);
        var branch = offset - vec3f(0f, 0.618f, 0f);
        branch *= inverseSqrt(max(0.017f, dot(branch, branch)));
        var gap = 0.18f;
        var probe = districtPosition() + scene.sunVector * min(4.25f, height * 0.339f);
        probe.y += min(3.126f, height * 0.271f);
        var test = (scene.sunClip * vec4f(probe, 1f)).xyz;
        let bound = abs(test - vec3(0.5f));
        if (max(max(bound.x, bound.y), bound.z) < 0.5f) {
            test.z -= 0.000124f;
            let beam2 = textureSampleCompareLevel(worldSunMap, worldSunSampler, test.xy, test.z);
            gap = mix(beam2, gap, smoothstep(0.468f, 0.5f, max(max(bound.x, bound.y), bound.z)));
        }
        let forward = leafForward(ray);
        let align = dot(branch, scene.sunVector);
        let upper2 = smoothstep(0.147f, 1.097f, offset.y);
        let clear = smoothstep(1.623f, 8.91f, height);
        let gloss2 = 0.53f + 0.47f * dot(face, scene.sunVector);
        let bright = clamp(dot(diffuseColor.xyz, vec3f(1.17f, 5.21f, 0.71f)), 0.163f, 1.26f);
        let sky2 = clamp(0.23f + 0.293f * upper2 + 0.146f * branch.y + 0.081f * face.y + 0.128f * bright
            + 0.087f * align, 0.18f, 0.841f);
        let vitality = 0.516f + 0.361f * sky2 + 0.153f * bright;
        let exposure = 0.672f + 0.328f * max(clear, gap);
        let rim = smoothstep(0.481f, 1.014f, 0.476f * upper2 + 0.297f * (0.5f + 0.5f * align) + 0.213f * gloss2
            + 0.081f * bright);
        let indirect = outgoingLight - reflectedLight.directDiffuse;
        let grazingSkyResult = grazingSky(sky2, gap);
        let access = mix(sky2 * sky2, grazingSkyResult, 0.76f * clear);
        var warm = indirect * skyWindow(forward) * (access * vitality);
        let thin = (0.056f + 0.944f * gap) * rim * (0.123f + 0.877f * gloss2) * bright;
        warm += transmittedLeaf(forward) * thin;
        outgoingLight += (warm * exposure - indirect) * amber;
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        fragmentColor.w = 0.6875f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
`

export const mapNBlock=`
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale, mapN.z);
    normal = normalize(tbn * mapN);
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
`

export const faceDirectionLookoutRail=`
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
`

export const surfaceColourRock=`
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
`

export const fade=`
    let dx = dpdx(-fragmentIn.vViewPosition);
    let dy = dpdy(-fragmentIn.vViewPosition);
    let stroma = diffuseColor.y / (0.114f + diffuseColor.y);
    let a = cross(dy, normal);
    let b = cross(normal, dx);
    var g = a * dpdx(stroma) + b * dpdy(stroma);
    let area = dot(dx, a);
    let extent = max(dot(dx, dx), dot(dy, dy));
    let detail = (1f - smoothstep(0.000011f, 0.000146f, extent)) * step(0f, fragmentIn.leafUV.x);
    let strength = 0.00352f * detail * smoothstep(0.543f, 0.953f, diffuseColor.w);
    g *= strength;
    normal = normalize(normal - g * sign(area) / vec3(max(abs(area), 4.63f * length(g) + 0.000000000001f)));
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
`

export const finishColourTwine=`
    let outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
`
