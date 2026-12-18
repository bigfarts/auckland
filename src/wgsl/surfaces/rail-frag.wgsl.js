import * as Shading from './shading.wgsl.js'

export const lookoutRail=`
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
    fragmentColor = vec4f(outgoingLight, 1f);
${Shading.lightCurvature}
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const conductor=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let pitch = max(0.000001f, length(vec2f(dpdx(fragmentIn.wire.x), dpdy(fragmentIn.wire.x))));
    let area = clamp(0.5f + (fragmentIn.wire.y - abs(fragmentIn.wire.x)) / pitch, 0f,
        min(1f, 2f * fragmentIn.wire.y / pitch));
    if (area < 0.01f) {
        discard;
    }
    diffuseColor.w = 1f - pow(1f - area, 1.65f);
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
${Shading.finishColourTwine}
}
`

export const stationCast=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let footStep = fragmentIn.castUV.y < 0f;
    let footRiser = footStep && fragmentIn.castUV.x < 0f;
    let lip = fragmentIn.castUV.x;
    let edge = abs(fragmentIn.castUV.y);
    let extent = max(fwidth(fragmentIn.castUV), vec2f(0.00021f));
    let wash = textureSample(footGrainMap, footGrainSampler, fragmentIn.castSite * 0.194f).y;
    let coarse = textureSample(mapMap, mapSampler, fragmentIn.castSite * 0.354f).xyz;
    let grit = textureSample(mapMap, mapSampler, fragmentIn.castSite * 1.369f).z;
    let castShade = textureSample(mapMap, mapSampler, fragmentIn.castSite * vec2f(0.107f, 0.078f)
        + vec2(0.318f)).y;
    let wetEdge = textureSample(mapMap, mapSampler, fragmentIn.castSite * vec2f(0.579f, 0.218f) + vec2(0.621f)).x;
    let cement = dot(coarse, vec3f(0.298f, 0.591f, 0.111f));
    let chips = smoothstep(0.102f, 0.628f, grit) - smoothstep(0.638f, 0.865f, grit);
    let chalk = clamp(0.423f + 0.916f * cement + 0.497f * castShade + 0.21f * chips + 0.517f * wash, 0.416f,
        1.49f);
    let footDust = 1f - smoothstep(0.032f, 0.241f + 0.222f * wetEdge, edge);
    let footDark = 1f - smoothstep(0.034f, 0.094f, edge);
    let trough = footDust * (0.201f + 0.383f * wetEdge) + 0.227f * footDark;
    let aaU = clamp(extent.x * 0.534f, 0.00018f, 0.026f);
    let joinDistance = abs(fract(lip / 3.45f + 0.5f) - 0.5f) * 3.45f;
    var joint = 1f - smoothstep(0.0036f - aaU, 0.0059f + aaU, joinDistance);
    let rubbed = 1f - smoothstep(0.0024f - aaU, 0.0151f + aaU, joinDistance);
    let bed = 1f - smoothstep(0.003f, 0.041f + 0.018f * castShade, joinDistance);
    joint *= 1f - smoothstep(0.008f, 0.065f, extent.x);
    let brush = (0.5f - abs(fract(lip * 96f + grit * 0.096f) - 0.5f)) * (1f - smoothstep(0.003f, 0.015f,
            extent.x));
    diffuseColor = vec4f(diffuseColor.xyz * (mix(vec3f(0.917f, 0.912f, 0.863f), vec3f(0.996f, 1.01f, 1.039f),
                vec3(castShade)) * chalk), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - trough + 0.103f * brush), diffuseColor.w);
    var castPolish = 0f;
    var castRelief = 0.0024f * cement + 0.00062f * brush + 0.00052f * grit + 0.0017f * wash;
    if (!footStep) {
        diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.746f * joint + 0.128f * rubbed - 0.144f * bed),
            diffuseColor.w);
        castRelief -= 0.0042f * joint + 0.0014f * rubbed;
    } else {
        if (footRiser) {
            let under = 1f - smoothstep(0.001f, 0.057f, -lip);
            diffuseColor = vec4f(diffuseColor.xyz * (0.978f - 0.327f * under), diffuseColor.w);
            diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.145f, 0.151f, 0.15f) * chalk,
                    vec3(1f - smoothstep(0.007f - aaU, 0.008f + aaU, -lip))), diffuseColor.w);
        } else {
            let channel = 1f - smoothstep(0.07f - aaU, 0.071f + aaU, lip);
            let strip = 1f - smoothstep(0.025f - aaU, 0.026f + aaU, abs(lip - 0.035f));
            let rib = abs(fract((lip - 0.009f) * 96f) - 0.5f);
            let note = (1f - smoothstep(0.078f, 0.206f, rib)) * (1f - smoothstep(0.001f, 0.011f, extent.x));
            let dark = 1f - smoothstep(0.001f - aaU, 0.002f + aaU, abs(lip - 0.071f));
            let wear = clamp(0.721f + 0.423f * grit + 0.398f * cement, 0.63f, 1.188f);
            let edging = vec3f(0.334f, 0.352f, 0.358f) * wear;
            let warning = vec3f(0.599f, 0.331f, 0.037f) * wear * (1f - 0.47f * note);
            diffuseColor = vec4f(mix(diffuseColor.xyz, edging, vec3(channel)), diffuseColor.w);
            diffuseColor = vec4f(mix(diffuseColor.xyz, warning, vec3(strip)), diffuseColor.w);
            diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.537f * dark), diffuseColor.w);
            castPolish = channel * (0.97f - 0.851f * strip);
            castRelief += 0.0015f * channel - 0.00068f * note * strip - 0.0015f * dark;
        }
    }
    var roughnessFactor = scene.roughness;
    roughnessFactor -= 0.426f * castPolish;
    let metalnessFactor = scene.metalness;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let castX = dpdx(-fragmentIn.vViewPosition);
    let castY = dpdy(-fragmentIn.vViewPosition);
    let castU = cross(castY, normal);
    let castV = cross(normal, castX);
    let castArea = dot(castX, castU);
    let slope = (castU * dpdx(castRelief) + castV * dpdy(castRelief)) * sign(castArea);
    let rampN = normal * max(abs(castArea), 0.00000000001f) - slope;
    if (dot(rampN, rampN) > 0.00000000000000000001f) {
        normal = normalize(rampN);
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
    if (!footRiser) {
        fragmentColor.w = 0.375f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const stationCopper=`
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
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const stationFrit=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    var pane = fragmentIn.panelDistance;
    let outline = step(0f, -pane.y);
    pane.y = abs(pane.y);
    let col = floor(pane.x / 0.152f);
    let phase = fract(sin((col + 1.82f) * 4.081f) * 748.07f);
    let tile = pane / vec2f(0.152f, 0.223f);
    let aa = clamp(length(fwidth(tile)) * 0.364f, 0.007f, 0.397f);
    let v = fract(tile.y + phase) - 0.5f;
    var x = fract(tile.x);
    x = mix(x, 1f - x, col - floor(col / 2f) * 2f);
    let side = abs(v) * 2f - x;
    let triangle = max(side, x - 0.954f);
    let enamel = 1f - smoothstep(-aa, aa, triangle);
    let accent = 1f - smoothstep(0.018f - aa, 0.046f + aa, abs(triangle));
    let column = 1f - smoothstep(0.438f - aa, 0.495f + aa, abs(x - 0.5f));
    let mass = mix(enamel, column, step(0.462f, phase));
    let high = 0.594f + phase * 1.477f;
    let top = 1f - smoothstep(high - 0.006f, high + 0.006f, pane.y + 0.134f * x);
    let strong = mass * top * step(0.167f, phase);
    var printFilm = mix(max(strong, accent * 0.597f), accent * 0.896f, outline);
    printFilm *= 1f - smoothstep(0.134f, 0.625f, aa);
    let blue = mix(vec3f(0.014f, 0.062f, 0.172f), vec3f(0.016f, 0.203f, 0.47f), vec3(phase));
    diffuseColor = vec4f(mix(diffuseColor.xyz, blue, vec3(printFilm)), diffuseColor.w);
    let glint = pow(1f - clamp(abs(dot(normalize(fragmentIn.vNormal), normalize(fragmentIn.vViewPosition))), 0f,
            1f), 3f);
    diffuseColor.w = mix(0.13f + 0.417f * glint, 0.913f, printFilm);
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
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const stationBasalt=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let p = fragmentIn.platformUV * vec2f(0.87f, 1.87f);
    let flag = vec2(p.x) + vec2f(p.y, -p.y);
    let tile = floor(flag);
    let join = fract(flag);
    let seam = min(min(join.x, 1f - join.x), min(join.y, 1f - join.y));
    let depth = 1f - 0.61f * stripe(seam, 0.0074f) + 0.214f * stripe(seam - 0.012f, 0.004f);
    let grain = textureSample(mapMap, mapSampler, fragmentIn.platformUV * 0.263f).x;
    let wear = textureSample(mapMap, mapSampler, fragmentIn.platformUV * 1.167f).y;
    let key = fract(sin(dot(tile, vec2f(178.12f, 173.13f))) * 1701.3f);
    diffuseColor = vec4f(diffuseColor.xyz * (depth * (0.861f + 0.312f * key) * (0.74f + 0.687f * grain
                + 0.169f * wear)), diffuseColor.w);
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

export const stationBrick=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    var p = (vec2(fragmentIn.platformUV.x) + vec2f(fragmentIn.platformUV.y, -fragmentIn.platformUV.y))
        * vec2f(6.31f, 3.16f);
    let floorResult = floor(p.x);
    p.y += 0.5f * (floorResult - floor(floorResult / 2f) * 2f);
    let tile = floor(p);
    let join = abs(fract(p) - vec2(0.5f));
    let tileValue = tile.x + 11f;
    let stepX = 0.5f + abs(tileValue - floor(tileValue / 22f) * 22f - 11f);
    let stepXValue = floor(0.5f * stepX) + tile.y;
    let band = stepXValue - floor(stepXValue / 11f) * 11f;
    let key = fract(sin(dot(tile, vec2f(51.214f, 67.112f))) * 1738.7f);
    let mortar = 1f - 0.78f * stripe(0.5f - join.x, 0.023f) - 0.3f * stripe(0.5f - join.y, 0.012f);
    let fade = smoothstep(0.1f, 1.7f, length(fwidth(p)));
    let grain = textureSample(mapMap, mapSampler, fragmentIn.platformUV * 0.847f).x;
    let mottled = fract(key * 17.53f);
    let buff = diffuseColor.xyz * vec3f(0.761f, 0.824f, 0.757f);
    var brick: vec3f;
    if (band < 3f) {
        brick = vec3f(0.037f, 0.038f, 0.044f);
    } else {
        brick = select(buff, vec3f(0.246f, 0.065f, 0.036f), vec3(key < 0.597f));
    }
    diffuseColor = vec4f(mix(brick, vec3f(0.217f, 0.101f, 0.057f), vec3(fade)) * mix(0.785f + 0.32f * mottled,
            0.946f, fade) * max(0.2f, mix(mortar, 0.913f, fade)) * (0.775f + 0.848f * grain), diffuseColor.w);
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

export const stationMesh=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    var pattern = fragmentIn.platformUV * vec2f(38f, 47f);
    let floorResult = floor(pattern.y);
    pattern.x += 0.5f * (floorResult - floor(floorResult / 2f) * 2f);
    let wave = 0.5f + 0.5f * sin(fragmentIn.platformUV.x * 3.17f - 5.411f * fragmentIn.platformUV.y);
    let rad = 0.241f + 0.188f * wave;
    let aa = max(0.01f, 0.423f * length(fwidth(pattern)));
    var open = 1f - smoothstep(rad - aa, rad + aa, length(fract(pattern) - vec2(0.5f)));
    open = mix(open, 3.14159f * rad * rad, smoothstep(0.181f, 0.691f, aa));
    let rail = stripe(fragmentIn.platformUV.y - 1.077f, 0.051f);
    diffuseColor = vec4f(diffuseColor.xyz * (0.91f - 0.417f * rail), diffuseColor.w);
    diffuseColor.w *= mix(1f - open, 1f, rail);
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
${Shading.finishColourTwine}
}
`

export const stationSail=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let cloth = fract(fragmentIn.platformUV + vec2(0.5f)) - vec2(0.5f);
    let stripeResult = stripe(cloth.x, 0.0062f);
    let seam = max(stripeResult, stripe(cloth.y, 0.005f));
    let weld = stripe(abs(cloth.x) - 0.0057f, 0.0011f);
    let rib = stripe(abs(cloth.y) - 0.131f, 0.0018f);
    let detail = 1f - smoothstep(0.001f, 0.006f, length(fwidth(fragmentIn.platformUV)));
    let weave = fragmentIn.platformUV * vec2f(2791f, 2413f);
    let threads = sin(weave.x) * sin(weave.y);
    let wear = 0.58f + 0.42f * sin(fragmentIn.platformUV.x * 18f + cos(fragmentIn.platformUV.y * 8f));
    diffuseColor = vec4f(diffuseColor.xyz * (1f - seam * 0.141f + weld * 0.109f - rib * 0.067f + threads * 0.072f
            * detail), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - wear * smoothstep(0.398f, 0.5f, abs(cloth.y)) * 0.062f),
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
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    if (!fragmentIn.frontFacing) {
        var sky = 0.088f;
        sky += 0.131f * max(0f, -dot(normal, scene.directionalLights[0].direction));
        let q = cloth * vec2f(4.371f, 1.35f) + vec2f(0f, 0.117f);
        let glow = exp(-dot(q, q));
        let spill = 0.5f + 0.5f * cos(6.283185f * cloth.x);
        let bow = 1f - smoothstep(0.007f, 0.055f, abs(cloth.x - 0.013f));
        let bar = 1f - smoothstep(0f, 0.021f, abs(cloth.y - 0.341f));
        let mask = (1f - 0.287f * bow) * (1f - 0.294f * bar);
        let energy = 0.042f + 0.063f * spill + 0.637f * glow * mask;
        let tube = vec3f(1f, 0.831f, 0.416f) * energy * smoothstep(0.184f, 0.695f, scene.nightLevel);
        outgoingLight += diffuseColor.xyz * (vec3(sky) + tube / max(scene.sceneGrade, vec3f(0.01f)));
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (!fragmentIn.frontFacing) {
        fragmentColor.w = 0.625f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const stationCascade=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let flowUv = fragmentIn.vMapUv * vec2f(1.576f, 0.114f);
    let grit = textureSample(mapMap, mapSampler, fragmentIn.vMapUv).xyz;
    let run = textureSample(mapMap, mapSampler, flowUv + vec2f(0f, scene.weatherTime * 0.239f)).xyz;
    let rill = textureSample(mapMap, mapSampler, flowUv * vec2f(2.349f, 0.814f) + vec2f(0.137f,
            scene.weatherTime * 0.397f)).xyz;
    diffuseColor = vec4f(diffuseColor.xyz * (vec3(0.793f) + grit * 0.761f + run * 0.272f), diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    var roughnessFactor = scene.roughness;
    roughnessFactor *= 0.431f + 0.887f * run.y;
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
    outgoingLight += vec3f(0.093f, 0.123f, 0.154f) * (0.31f + 0.951f * run.y + 0.362f * rill.x);
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const stationTimber=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let wood = fragmentIn.platformUV;
    let across = wood.y / 0.168f;
    let board = floor(across);
    let width = fract(across);
    let rand = fract(sin(board + 1.78f) * 1819.241f);
    let distanceToSeam = 0.168f * (width - 0.5f);
    let line = abs(distanceToSeam);
    let groove = stripe(0.084f - line, 0.0032f);
    let edge = stripe(line - 0.078f, 0.0019f);
    let factor = 1f - smoothstep(0.114f, 1.335f, fwidth(across));
    let boardTint = 0.857f + 0.277f * rand;
    let wave = sin(68f * width + rand * 91f + 0.53f * sin(wood.x * 1.47f + rand * 8f));
    let grain = sin(183f * width + 19f * rand + wave + 0.753f * sin(wood.x * 0.78f));
    let detail = (0.053f * wave + 0.047f * grain) * (1f - smoothstep(0.006f, 0.08f, fwidth(across)));
    let change = boardTint * (1f + detail) * (0.993f - 0.881f * groove + 0.155f * edge);
    diffuseColor = vec4f(diffuseColor.xyz * mix(0.971f, change, factor), diffuseColor.w);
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

export const stationDeck=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let P = fragmentIn.platformUV;
    let d = P.y;
    let along = P.x;
    let asphalt = textureSample(mapMap, mapSampler, P * vec2f(0.264f, 0.207f)).xyz;
    let grit = dot(asphalt, vec3f(0.284f, 0.569f, 0.147f));
    let weather = clamp(1.21f * (grit - 0.172f), -0.263f, 0.296f);
    let broad = vec2f(0.039f * along + 0.012f * d, 0.127f * d - 0.013f * along);
    let stains = textureSample(mapMap, mapSampler, broad).y;
    let crumbs = textureSample(mapMap, mapSampler, P * vec2f(1.087f, 0.81f)).z;
    let pool = textureSample(mapMap, mapSampler, broad * 0.59f + vec2(0.21f)).x;
    diffuseColor = vec4f(diffuseColor.xyz * (asphalt * mix(1.04f, 1.69f, stains) * clamp(0.834f + 0.553f * crumbs,
                0.805f, 1.41f)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * mix(0.844f, 1.125f, smoothstep(0.242f, 0.68f, pool)), diffuseColor.w);
    let join = stripe((fract((along + 0.11f) / 4.42f + 0.5f) - 0.5f) * 4.42f, 0.0047f);
    let kerb = 1f - smoothstep(0.167f, 0.173f, d);
    let white = stripe(d - 0.078f, 0.0635f);
    let paint = vec3f(0.792f, 0.794f, 0.746f) * clamp(0.846f + weather, 0.478f, 1.26f);
    diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.317f, 0.302f, 0.269f) * (0.821f + weather),
            vec3(kerb * 0.73f)), diffuseColor.w);
    diffuseColor = vec4f(mix(diffuseColor.xyz, paint, vec3(white)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - join * mix(0.147f, 0.66f, kerb)), diffuseColor.w);
    let pitch = 0.052f;
    let band = stripe(d - 0.648f, 0.208f);
    let tile = vec2f(along, d - 0.44f) / vec2(pitch);
    let pin = fract(tile) - vec2(0.5f);
    let fade = smoothstep(0.134f, 0.915f, length(fwidth(tile)));
    let aa = clamp(0.423f * length(fwidth(tile)), 0.016f, 0.491f);
    let radial = length(pin);
    let rim = 1f - smoothstep(0.361f - aa, 0.361f + aa, radial);
    let dotTop = 1f - smoothstep(0.276f - aa, 0.276f + aa, radial);
    let coverage = mix(0.594f * rim + 0.406f * dotTop, 0.318f, fade);
    let glint = (rim - dotTop) * dot(pin, vec2f(-0.24f, 1.29f)) * (1f - fade);
    let offset = pin - vec2f(0.042f, 0.077f);
    let shadow = 1f - smoothstep(0.373f - aa, 0.373f + aa, length(offset));
    diffuseColor = vec4f(diffuseColor.xyz * (1f - band * (0.08f + 0.29f * shadow * (1f - fade))), diffuseColor.w);
    let gold = vec3f(0.911f, 0.526f, 0.074f) * (0.859f + weather * 0.56f);
    diffuseColor = vec4f(mix(diffuseColor.xyz, gold * (1f + glint), vec3(coverage * band)), diffuseColor.w);
    let run = fract(along / 0.283f);
    let lanes = stripe(d - 1.934f, 0.121f);
    let bars = stripe((fract((d - 1.934f) / 0.06f) - 0.5f) * 0.06f, 0.0166f);
    let chain = stripe((run - 0.5f) * 0.283f, 0.125f);
    diffuseColor = vec4f(mix(diffuseColor.xyz, gold, vec3(lanes * bars * chain * 0.938f)), diffuseColor.w);
    let stripeResult = stripe(d - 0.168f, 0.0038f);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.55f * stripeResult), diffuseColor.w);
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
${Shading.basisLawn}
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale, mapN.z);
    normal = normalize(tbn * mapN);
    let uAxis = dpdx(-fragmentIn.vViewPosition) * dpdy(P).y - dpdy(-fragmentIn.vViewPosition) * dpdx(P).y;
    let vAxis = dpdy(-fragmentIn.vViewPosition) * dpdx(P).x - dpdx(-fragmentIn.vViewPosition) * dpdy(P).x;
    let areaSign = sign(dpdx(P).x * dpdy(P).y - dpdy(P).x * dpdx(P).y);
    let bevelWeight = (rim - dotTop) * band * (1f - fade) * 1.48f * areaSign;
    normal = normalize(normal + (uAxis * inverseSqrt(max(0.000000000000001f, dot(uAxis, uAxis))) * pin.x
            + vAxis * inverseSqrt(max(0.000000000000001f, dot(vAxis, vAxis))) * pin.y) * bevelWeight);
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
    outgoingLight += diffuseColor.xyz * vec3f(0.19f, 0.227f, 0.261f);
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.3125f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const stationPavers=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let P = fragmentIn.platformUV;
    let d = P.y;
    let along = P.x;
    let asphalt = textureSample(mapMap, mapSampler, P * vec2f(0.264f, 0.207f)).xyz;
    let grit = dot(asphalt, vec3f(0.284f, 0.569f, 0.147f));
    let weather = clamp(1.21f * (grit - 0.172f), -0.263f, 0.296f);
    let broad = vec2f(0.039f * along + 0.012f * d, 0.127f * d - 0.013f * along);
    let stains = textureSample(mapMap, mapSampler, broad).y;
    let crumbs = textureSample(mapMap, mapSampler, P * vec2f(1.087f, 0.81f)).z;
    let pool = textureSample(mapMap, mapSampler, broad * 0.59f + vec2(0.21f)).x;
    diffuseColor = vec4f(diffuseColor.xyz * (asphalt * mix(1.04f, 1.69f, stains) * clamp(0.834f + 0.553f * crumbs,
                0.805f, 1.41f)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * mix(0.844f, 1.125f, smoothstep(0.242f, 0.68f, pool)), diffuseColor.w);
    let seam = abs(fract(P / vec2f(0.81f, 0.604f) + vec2(0.5f)) - vec2(0.5f)) * vec2f(0.81f, 0.604f);
    let stripeResult = stripe(seam.x, 0.0036f);
    let join = max(stripeResult, stripe(seam.y, 0.0036f));
    diffuseColor = vec4f(vec3f(0.207f, 0.223f, 0.225f) * (0.634f + 0.58f * grit + 0.32f * stains + 0.11f * pool),
        diffuseColor.w);
    let kerb = 1f - smoothstep(0.167f, 0.173f, d);
    let white = stripe(d - 0.078f, 0.0635f);
    let paint = vec3f(0.792f, 0.794f, 0.746f) * clamp(0.846f + weather, 0.478f, 1.26f);
    diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.317f, 0.302f, 0.269f) * (0.821f + weather),
            vec3(kerb * 0.73f)), diffuseColor.w);
    diffuseColor = vec4f(mix(diffuseColor.xyz, paint, vec3(white)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - join * mix(0.147f, 0.66f, kerb)), diffuseColor.w);
    let pitch = 0.052f;
    let band = stripe(d - 0.648f, 0.208f);
    let tile = vec2f(along, d - 0.44f) / vec2(pitch);
    let pin = fract(tile) - vec2(0.5f);
    let fade = smoothstep(0.134f, 0.915f, length(fwidth(tile)));
    let aa = clamp(0.423f * length(fwidth(tile)), 0.016f, 0.491f);
    let radial = length(pin);
    let rim = 1f - smoothstep(0.361f - aa, 0.361f + aa, radial);
    let dotTop = 1f - smoothstep(0.276f - aa, 0.276f + aa, radial);
    let coverage = mix(0.594f * rim + 0.406f * dotTop, 0.318f, fade);
    let glint = (rim - dotTop) * dot(pin, vec2f(-0.24f, 1.29f)) * (1f - fade);
    let offset = pin - vec2f(0.042f, 0.077f);
    let shadow = 1f - smoothstep(0.373f - aa, 0.373f + aa, length(offset));
    diffuseColor = vec4f(diffuseColor.xyz * (1f - band * (0.08f + 0.29f * shadow * (1f - fade))), diffuseColor.w);
    let gold = vec3f(0.911f, 0.526f, 0.074f) * (0.859f + weather * 0.56f);
    diffuseColor = vec4f(mix(diffuseColor.xyz, gold * (1f + glint), vec3(coverage * band)), diffuseColor.w);
    let run = fract(along / 0.283f);
    let lanes = stripe(d - 1.934f, 0.121f);
    let bars = stripe((fract((d - 1.934f) / 0.06f) - 0.5f) * 0.06f, 0.0166f);
    let chain = stripe((run - 0.5f) * 0.283f, 0.125f);
    diffuseColor = vec4f(mix(diffuseColor.xyz, gold, vec3(lanes * bars * chain * 0.938f)), diffuseColor.w);
    let stripeResult2 = stripe(d - 0.168f, 0.0038f);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.55f * stripeResult2), diffuseColor.w);
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
${Shading.basisLawn}
    var mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv).xyz * 2f - vec3(1f);
    mapN = vec3f(mapN.xy * scene.normalScale, mapN.z);
    normal = normalize(tbn * mapN);
    let uAxis = dpdx(-fragmentIn.vViewPosition) * dpdy(P).y - dpdy(-fragmentIn.vViewPosition) * dpdx(P).y;
    let vAxis = dpdy(-fragmentIn.vViewPosition) * dpdx(P).x - dpdx(-fragmentIn.vViewPosition) * dpdy(P).x;
    let areaSign = sign(dpdx(P).x * dpdy(P).y - dpdy(P).x * dpdx(P).y);
    let bevelWeight = (rim - dotTop) * band * (1f - fade) * 1.48f * areaSign;
    normal = normalize(normal + (uAxis * inverseSqrt(max(0.000000000000001f, dot(uAxis, uAxis))) * pin.x
            + vAxis * inverseSqrt(max(0.000000000000001f, dot(vAxis, vAxis))) * pin.y) * bevelWeight);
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
    outgoingLight += diffuseColor.xyz * vec3f(0.19f, 0.227f, 0.261f);
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.3125f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const stationInside=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    diffuseColor *= fragmentIn.vColor;
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
${Shading.surfaceProperties}
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.physicalSkyStationStone}
${Shading.localIrradianceRoad}
${Shading.distanceFade}
    let railN = viewToWorldRotation() * normal;
    let railEye = viewToWorldRotation() * normalize(fragmentIn.vViewPosition);
    let pos = scene.cameraPosition - viewToWorldRotation() * fragmentIn.vViewPosition;
    var response = stationShade(pos, railN, railEye, diffuseColor.xyz);
    let ray = reflect(-railEye, railN);
    let spec = pow(max(0f, dot(ray, vec3f(0.13483372f, 0.953467f, -0.26966745f))), 32f);
    response += vec3f(0.033f, 0.031f, 0.026f) * spec;
    let outgoingLight = (response + reflectedLight.indirectSpecular * 0.034f) / max(scene.sceneGrade,
        vec3f(0.012f));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.6171875f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const stationStone=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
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
${Shading.physicalSkyStationStone}
${Shading.localIrradianceRoad}
${Shading.distanceFade}
    let railN = viewToWorldRotation() * normal;
    let railEye = viewToWorldRotation() * normalize(fragmentIn.vViewPosition);
    let pos = scene.cameraPosition - viewToWorldRotation() * fragmentIn.vViewPosition;
    var response = stationShade(pos, railN, railEye, diffuseColor.xyz);
    let ray = reflect(-railEye, railN);
    let spec = pow(max(0f, dot(ray, vec3f(0.13483372f, 0.953467f, -0.26966745f))), 32f);
    response += vec3f(0.033f, 0.031f, 0.026f) * spec;
    let outgoingLight = (response + reflectedLight.indirectSpecular * 0.034f) / max(scene.sceneGrade,
        vec3f(0.012f));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.6171875f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const stationLining=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    diffuseColor *= fragmentIn.vColor;
    let wood = fragmentIn.platformUV;
    let panel = wood / vec2f(0.654f, 1.158f);
    let q = abs(fract(panel) - vec2(0.5f));
    let k = q.x + q.y;
    let mask = step(0.5f, k);
    let joint = stripe(k - 0.5f, 0.029f);
    let stripeResult = stripe(q.x - 0.5f, 0.006f);
    let seam = max(stripeResult, stripe(q.y - 0.5f, 0.003f));
    let dotGrid = wood * vec2f(74f, 61f);
    let aa = min(0.384f, 0.446f * length(fwidth(dotGrid)));
    let fade = smoothstep(0.14f, 0.38f, aa);
    let hole = 1f - smoothstep(0.243f - aa, 0.277f + aa, length(fract(dotGrid) - vec2(0.5f)));
    let grain = 0.5f + 0.5f * sin(wood.x * 231f + wood.y * 7.21f + sin(wood.y * 0.653f) * 2.4f);
    let maple = vec3f(0.86f, 0.723f, 0.583f);
    let oak = vec3f(0.471f, 0.307f, 0.173f);
    diffuseColor = vec4f(mix(oak, maple, vec3(joint * 0.813f + 0.117f * mask)), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * (1f - seam * 0.396f - 0.467f * mix(hole, 0.219f, fade)
            - grain * 0.087f * (1f - fade)), diffuseColor.w);
    let roughnessFactor = scene.roughness;
    let metalnessFactor = scene.metalness;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
${Shading.surfaceProperties}
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.dotNVmsBlock}
${Shading.physicalSkyStationStone}
${Shading.localIrradianceRoad}
${Shading.distanceFade}
    let railN = viewToWorldRotation() * normal;
    let railEye = viewToWorldRotation() * normalize(fragmentIn.vViewPosition);
    let pos = scene.cameraPosition - viewToWorldRotation() * fragmentIn.vViewPosition;
    var response = stationShade(pos, railN, railEye, diffuseColor.xyz);
    let ray = reflect(-railEye, railN);
    let spec = pow(max(0f, dot(ray, vec3f(0.13483372f, 0.953467f, -0.26966745f))), 32f);
    response += vec3f(0.033f, 0.031f, 0.026f) * spec;
    let outgoingLight = (response + reflectedLight.indirectSpecular * 0.034f) / max(scene.sceneGrade,
        vec3f(0.012f));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.6171875f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const stationGlass=`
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
    let P = fragmentIn.platformUV;
    let floorResult = floor(P.x / 0.556f);
    let panel = floorResult - floor(floorResult / 2f) * 2f;
    let PValue = P.y + panel * 0.388f;
    var uv = vec2f(P.x - floor(P.x / 0.556f) * 0.556f, PValue - floor(PValue / 0.864f) * 0.864f);
    uv.x = mix(uv.x, 0.556f - uv.x, panel);
    let arc = length(uv - vec2f(0f, 0.037f));
    let dist = abs((fract(arc / 0.087f + 0.5f) - 0.5f) * 0.087f);
    let aa = max(0.00072f, 0.63f * length(fwidth(uv)));
    let etch = (1f - smoothstep(0.0048f - aa, 0.0048f + aa, dist)) * (1f - smoothstep(0.616f, 0.619f, arc));
    let coat = 1f - smoothstep(0.265f, 0.347f, P.y);
    let pt = fract(P * 64f) - vec2(0.5f);
    let frit = coat * mix(1f - smoothstep(0.31f, 0.42f, length(pt)), 0.421f, smoothstep(0.12f, 0.71f, 64f * aa));
    let ink = clamp(etch * (1f - smoothstep(0.015f, 0.082f, aa)) + frit, 0f, 1f);
    let n = normalize(normal);
    let eye = normalize(fragmentIn.vViewPosition);
    let fresnel = pow(1f - abs(dot(n, eye)), 3f);
    outgoingLight = mix(outgoingLight * 1.19f, vec3f(0.877f, 0.909f, 0.858f), vec3(0.571f * ink));
    diffuseColor.w = 0.154f + 0.33f * fresnel + ink * 0.532f;
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, 1f);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const stationLight=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    diffuseColor *= fragmentIn.vColor;
    var reflectedLight: ReflectedLight;
    reflectedLight.indirectDiffuse += vec3f(1f);
    reflectedLight.indirectDiffuse *= diffuseColor.xyz;
    var outgoingLight = reflectedLight.indirectDiffuse;
    outgoingLight = outgoingLight * vec3f(2.84f, 2.894f, 2.77f) / max(scene.sceneGrade, vec3f(0.01f));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.625f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const stationMark=`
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
${Shading.standardFinish}
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const trainBody=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let code = floor(fragmentIn.vCoating.x + 0.5f);
    var finish = fragmentIn.vCoating.y / 255f;
    let metallic = fragmentIn.vCoating.z / 255f;
    let exposureInside = clamp(fragmentIn.vDetails.y, 0f, 1f);
    let darkness = max(exposureInside, scene.nightLevel);
    let interiorLamps = vec3f(0.96f, 0.989f, 1f) / max(scene.sceneGrade, vec3f(0.009f));
    var colour = pow(fragmentIn.vColor.xyz, vec3f(2.2f));
    var emission = vec3f(0f);
    let steel = code == 1f;
    let routeMap = code == 7f && fragmentIn.vDecal.x > 1.5f;
    let seat = code == 4f || code == 36f;
    let person = fragmentIn.vCoating.w == 13f || fragmentIn.vCoating.w == 14f;
    let saloon = seat || person || code == 35f || code == 33f || code == 3f || code == 5f || code == 18f || code
        == 19f || code == 37f || code == 27f || code == 29f || code == 28f;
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
                                                                finish += visibility * 0.113f * facet;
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
                                                                        finish += 0.061f * (dust - 0.5f);
                                                                        if (steel) {
                                                                            finish *= 1f - 0.247f * scene.wetness;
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
        finish = min(0.942f, finish + 0.288f * stain);
    }
    diffuseColor = vec4f(colour, diffuseColor.w);
    let roughnessFactor = finish;
    let metalnessFactor = metallic;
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
    let trainEye = normalize(fragmentIn.vViewPosition);
    let ci = clamp(abs(dot(normal, trainEye)), 0f, 1f);
    let fresnel = pow(1f - ci, 4f);
    let lightFloor = smoothstep(0.054f, 1.046f, fragmentIn.vLocal.y);
    var access = 1f;
    var flux = 0f;
    var traced = 0f;
    if (fragmentIn.vRailLight.w > 0.001f) {
        if (fragmentIn.frontFacing) {
            access = fragmentIn.vRailLight.x;
        } else {
            access = fragmentIn.vRailLight.y;
        }
        if (fragmentIn.frontFacing) {
            flux = fragmentIn.vRailLight.z;
        } else {
            flux = max(0f, (fragmentIn.vRailLight.w * 255f - 1f) / 254f);
        }
        traced = 1f;
    }
    if (saloon) {
        var height: f32;
        if (person) {
            height = fragmentIn.vLocal.y + 1.545f;
        } else {
            height = fragmentIn.vLocal.y;
        }
        let sideShading = 1f - 0.22f * smoothstep(0.95f, 1.32f, abs(fragmentIn.vLocal.x));
        let aisleLight = smoothstep(0.896f, 3.07f, height);
        var occlusion = sideShading * (0.61f + 0.39f * aisleLight);
        let upDot = dot(normal, scene.viewMatrix[1].xyz);
        let underSeat = smoothstep(0.313f, 0.883f, abs(fragmentIn.vLocal.x));
        if (code == 18f) {
            occlusion *= 1f - 0.63f * underSeat;
        }
        if (seat) {
            occlusion *= 0.854f + 0.201f * upDot;
        }
        if (person) {
            occlusion *= 0.88f + 0.19f * smoothstep(0.289f, 0.736f, fragmentIn.vLocal.y);
        }
        let lampHeight = max(0.114f, 3.167f - height);
        let nearest = abs(fragmentIn.vLocal.x) - 0.943f;
        let distance2_ = lampHeight * lampHeight + nearest * nearest;
        let incidence = clamp(0.62f + 0.34f * upDot, 0.18f, 0.97f);
        let spill = lampHeight / (distance2_ + 0.216f);
        var lit = 0.198f + 0.297f * incidence * spill;
        let bounce = 0.063f + 0.176f * access;
        if (person || code == 27f || code == 29f || code == 28f) {
            lit *= 0.46f + 0.54f * access;
        } else {
            lit = mix(lit, bounce + 0.363f * flux * flux, traced);
        }
        let lamps = colour * interiorLamps * lit;
        let skyAccess = 0.267f + 0.733f * access;
        outgoingLight = (outgoingLight * (0.468f - 0.424f * exposureInside) * skyAccess + lamps) * occlusion;
        if (code == 35f) {
            let reflection = trainSpecular(normal, 0.217f);
            let silver = (0.197f + 0.392f * fresnel) * scene.cabinView;
            outgoingLight = mix(outgoingLight, reflection, vec3(silver));
            outgoingLight += interiorLamps * colour * (0.024f + 0.046f * fresnel);
        }
        if (code == 5f) {
            let poleReflection = trainSpecular(normal, 0.269f);
            outgoingLight = mix(outgoingLight, poleReflection,
                vec3((0.067f + 0.26f * fresnel) * scene.cabinView));
            outgoingLight *= vec3f(1.013f, 0.898f, 0.815f);
        }
        if (person) {
            let wN = viewToWorldRotation() * normal;
            let key = max(0f, dot(wN, vec3f(0.547f, 0.759f, 0.354f)));
            let rim = pow(1f - ci, 2.5f);
            let reflected = clamp(dot(wN, vec3f(-0.612f, 0.532f, -0.583f)), 0f, 1f);
            outgoingLight *= 0.671f + 0.721f * key + 0.238f * reflected;
            outgoingLight += colour * interiorLamps * rim * 0.121f;
            if (code == 29f) {
                outgoingLight += colour * vec3f(0.037f, 0.024f, 0.018f) * interiorLamps;
            }
            if (code == 33f) {
                outgoingLight += vec3f(0.017f, 0.013f, 0.01f) * key * rim;
            }
        }
        if (fragmentIn.vCoating.w == 8f) {
            outgoingLight *= mix(select(0.69f, 0.356f, fragmentIn.vDuty.w < -0.5f), 0.264f, darkness);
        }
    } else {
        outgoingLight *= mix(0.454f, 1f, lightFloor) * (1f - 0.927f * exposureInside);
        outgoingLight += colour * exposureInside * 0.106f * interiorLamps;
        if (steel || code == 0f) {
            let strength = select(0.038f, 0.159f, steel);
            outgoingLight += trainSpecular(normal, finish) * (strength + 0.321f * fresnel)
                * (1f - 0.914f * exposureInside);
        }
        if (code == 20f || code == 25f) {
            outgoingLight *= 0.48f;
        }
        outgoingLight *= 0.329f + 0.671f * access;
    }
    if (routeMap) {
        outgoingLight = colour * interiorLamps * 0.395f + outgoingLight * 0.193f;
    }
    outgoingLight += emission / max(scene.sceneGrade, vec3f(0.009f));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor.w = 0.125f;
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`
