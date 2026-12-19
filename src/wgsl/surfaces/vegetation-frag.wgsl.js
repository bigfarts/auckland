import * as Shading from './shading.wgsl.js'

export const garden=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= textureSampleBias(mapMap, mapSampler, fragmentIn.vMapUv, -0.79f);
    let leaf = diffuseColor.xyz;
    let green = smoothstep(-0.043f, 0.012f, leaf.y - max(leaf.x, leaf.z));
    var film = leaf * vec3f(0.86f, 0.886f, 0.983f);
    film.z += leaf.y * 0.068f;
    film.x += leaf.y * 0.036f;
    film *= 1f - 0.25f * smoothstep(0.134f, 0.83f, leaf.y);
    diffuseColor = vec4f(mix(leaf, film, vec3(green)), diffuseColor.w);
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
    outgoingLight += diffuseColor.xyz * 0.093f;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const bark=`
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
    let p = fragmentIn.vMapUv * 8f;
    let grainResult = grain(p);
    let grainResult2 = grain(p * 2.8f);
    let m = grainResult + 0.45f * grainResult2 + 0.17f * grain(p * 7f) + 0.085f * grain(p * 17f);
    let pale = smoothstep(0.91f, 0.96f, m);
    let olive = smoothstep(0.64f, 0.69f, m);
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.63f, 0.652f, 0.673f), vec3f(1.19f, 1.16f, 0.98f),
            vec3(olive)), diffuseColor.w);
    diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.37f, 0.317f, 0.188f) + diffuseColor.xyz * 0.32f,
            vec3(pale * (0.24f + 0.72f * smoothstep(0.41f, 1.78f, fragmentIn.vMapUv.y)))), diffuseColor.w);
    let specularStrength = 1f;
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

export const plantBed=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let chipAxis = mat2x2f(vec2f(0.868f, 0.496f), vec2f(-0.496f, 0.868f)) * fragmentIn.bedPosition;
    let earth = textureSample(mapMap, mapSampler, fragmentIn.bedPosition * 0.834f).xyz;
    let chips = textureSample(mulchMap, mulchSampler, chipAxis * 1.214f).xyz;
    let fine = textureSample(mulchMap, mulchSampler, vec2f(fragmentIn.bedPosition.y, -fragmentIn.bedPosition.x)
        * 2.481f).xyz;
    let turf = textureSample(bedTurfMap, bedTurfSampler, fragmentIn.bedPosition / vec2(2.1f)).xyz;
    let edge = length(fragmentIn.vMapUv);
    let rough = clamp(earth.y * 2.57f + chips.y * 1.16f + fine.y * 2.46f, 0.11f, 1f);
    let shallow = step(fragmentIn.vColor.x, fragmentIn.vColor.y);
    let scatter = clamp(rough * 0.729f + fine.y * 2.37f, 0f, 1f);
    let nearBed = 1f - smoothstep(6f, 13f, length(fragmentIn.vViewPosition));
    let ridges = 0.0112f * earth.y + 0.0213f * chips.y + 0.0093f * fine.y;
    let delta = vec2f(dpdx(ridges), dpdy(ridges));
    let dx = dpdx(-fragmentIn.vViewPosition);
    let dy = dpdy(-fragmentIn.vViewPosition);
    var rootShade = 0f;
    var slab = 0f;
    var contact = mix(0.397f + 0.142f * shallow, 0.982f, smoothstep(0.264f - 0.093f * shallow,
            0.901f - 0.201f * shallow, edge + 0.054f * rough));
    if (scene.focusPatch.z > 0f) {
        let uv = (fragmentIn.bedPosition - scene.focusPatch.xy) * scene.focusPatch.z;
        let reach = 1f - smoothstep(10.5f, 18.5f, length(fragmentIn.vViewPosition));
        let fade = reach * (1f - smoothstep(0.337f, 0.466f, max(abs(uv.x), abs(uv.y))));
        if (fade > 0.0001f) {
            let layer = textureSample(rootMaskMap, rootMaskSampler, uv + vec2(0.5f));
            slab = fade * smoothstep(0.217f, 0.614f, max(layer.x, layer.y));
            if (shallow < 0.5f && fragmentIn.vColor.y > 0.837f * fragmentIn.vColor.x) {
                rootShade = 2f * (1f - layer.w) * smoothstep(0.48f, 0.524f, layer.w) * fade;
                contact = mix(contact, 0.848f + 0.159f * smoothstep(0.179f, 0.879f, edge), fade);
            }
        }
    }
    var rim = mix(0.761f + 0.218f * rough, 0.629f + 0.353f * scatter, shallow);
    rim = mix(rim, 0.817f + 0.138f * scatter, slab);
    if (edge > rim) {
        discard;
    }
    let broken = clamp(0.401f + 2.21f * chips.y + 1.037f * fine.y, 0.361f, 1f);
    let close = 1f - smoothstep(0.342f, 0.815f, edge);
    let exposed = clamp(0.089f + 0.689f * close + 0.362f * shallow + 0.203f * slab, 0f, 1f);
    var soil = mix(earth * vec3f(0.812f, 0.812f, 0.774f), chips * vec3f(0.94f, 0.83f, 0.794f), vec3(exposed));
    soil *= clamp(0.764f + 2.531f * fine.y, 0.729f, 1.264f);
    let damp = 1f - smoothstep(0.046f, 0.174f, earth.y + 0.328f * chips.y);
    soil *= mix(vec3f(1.026f, 0.988f, 0.978f), vec3f(0.739f, 0.79f, 0.817f), vec3(damp));
    var pigment = mix(vec3f(0.078f, 0.243f, 0.063f), vec3f(0.157f, 0.264f, 0.069f), vec3(fragmentIn.bedSeason.x));
    pigment.x *= 1f + 0.338f * fragmentIn.bedSeason.y;
    let lawn = turf * pigment * (0.694f + 0.394f * broken);
    let bare = edge + (0.146f + 0.164f * shallow) * (0.557f - scatter);
    let blend = (1f - slab) * smoothstep(0.526f - 0.117f * shallow, 0.766f + 0.154f * rough - 0.147f * shallow,
        bare);
    diffuseColor = vec4f(diffuseColor.xyz * (mix(soil, lawn, vec3(blend)) * contact), diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    var normal = normalize(fragmentIn.vNormal);
    let nonPerturbedNormal = normal;
    let across = cross(dy, normal);
    let along = cross(normal, dx);
    let area = dot(dx, across);
    let slope = (across * delta.x + along * delta.y) * sign(area) / vec3(max(abs(area), 0.000000001f));
    let strength = nearBed * inverseSqrt(1f + 2.5f * dot(slope, slope));
    normal = normalize(normal - slope * strength);
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormalLawn}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    outgoingLight = max(vec3f(0f), outgoingLight - reflectedLight.indirectDiffuse * (0.763f * rootShade));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const plantLitter=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
${Shading.faceDirection}
${Shading.basis}
    if (!fragmentIn.frontFacing) {
        normal *= -1f;
    }
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormalLawn}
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

export const plantDuff=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let cell = fragmentIn.leafDetail.xy;
    let rib = abs(cell.x - 0.5f);
    let channel = abs(fract(cell.y * 9f - rib * 4f) - 0.5f);
    let fleck = sin(19f * cell.y + fragmentIn.leafDetail.z * 31f) * sin(32f * cell.x + cell.y * 5f);
    let close = 1f - smoothstep(0.062f, 0.268f, fwidth(cell.y) + fwidth(cell.x));
    let fibre = 1f - smoothstep(0.011f, 0.039f, rib);
    let veins = 1f - smoothstep(0.008f, 0.082f, channel);
    let scar = smoothstep(0.541f, 0.913f, fleck);
    if (cell.x >= 0f) {
        diffuseColor = vec4f(diffuseColor.xyz * (0.783f + 0.338f * fragmentIn.leafDetail.z + 0.152f * cell.y),
            diffuseColor.w);
        diffuseColor = vec4f(diffuseColor.xyz * (1f + close * (0.531f * fibre + 0.104f * veins - 0.469f * scar)),
            diffuseColor.w);
        let diffuseColorValue3 = diffuseColor.yz * (0.798f + fragmentIn.leafDetail.z * 0.417f);
        diffuseColor.y = diffuseColorValue3.x;
        diffuseColor.z = diffuseColorValue3.y;
    }
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
    if (!fragmentIn.frontFacing) {
        normal *= -1f;
    }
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

export const plantGrass=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let turf = textureSampleBias(lawnColourMap, lawnColourSampler, fragmentIn.vergeUV.xy, -0.216f).xyz;
    var u = fragmentIn.vergeUV.z;
    var v = fragmentIn.vergeUV.w;
    var fibreWidth = fwidth(u);
    if (u > 1.5f) {
        let fan = floor((u + 0.5f) * 0.5f);
        let across = u - 2f * fan;
        let phase = fract(fragmentIn.turfCover * 23.681f);
        let count = 11f + (fan - floor(fan / 4f) * 4f);
        let x = across * count + (0.964f - 1.842f * phase) * v * v + phase;
        let leaf = floor(x);
        var trait_ = fract(vec3f(leaf, fan, leaf + fan) * vec3f(0.1737f, 0.2594f, 0.1357f));
        trait_ += vec3(dot(trait_, trait_.yzx + vec3(29.83f)));
        trait_ = fract((trait_.xxy + trait_.yzz) * trait_.zyx);
        let rim = smoothstep(0f, 0.212f, min(across, 1f - across));
        fibreWidth *= count;
        let single = 1f - smoothstep(0.436f, 1.63f, fibreWidth);
        // As blades fall below pixel size retain a soft profile for
        // each group. Its shoulder follows the rooted fan coordinates
        // instead of snapping back to a uniform hedge at the mip limit.
        let mown = fragmentIn.turfCover < 0f;
        let part = fract(phase + fan * 0.381966f);
        let tuft = 1f - abs(across - (0.22f + 0.56f * part));
        let tuftHeight = 0.372f + 0.217f * tuft + 0.114f * part;
        let full = select(0.43f + 0.565f * trait_.x, 0.487f + 0.512f * trait_.x, mown);
        let height = mix(select(0.474f, tuftHeight, mown), full, single);
        v /= height * mix(select(0.511f, 0.632f, mown), 1f, rim);
        let width = mix(0.501f, (0.296f + 0.214f * trait_.y) * (1f - 0.976f * smoothstep(0.41f, 1f, v)), single);
        let bend = (trait_.z - 0.5f) * v * 0.51f * single;
        let rib = fract(x) - 0.5f + bend;
        if (v > 1f || abs(rib) > width) {
            discard;
        }
        u = clamp(0.5f + rib * 0.85f, 0f, 1f);
        diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.891f, 0.891f, 0.914f), vec3f(1.117f, 1.099f, 1.053f),
                vec3(mix(0.5f, trait_.z, single))), diffuseColor.w);
    }
    let tips = smoothstep(0.017f, 0.746f, v);
    let straw = smoothstep(1.076f, 1.613f, v);
    let roots = diffuseColor.xyz * mix(vec3f(0.869f, 0.909f, 0.938f), vec3f(1.083f, 1.047f, 1.039f), vec3(tips));
    let rib2 = 1f - smoothstep(0.016f, 0.114f, abs(u - 0.5f));
    let sheen = 1f - smoothstep(0.046f, 0.58f, fibreWidth);
    let strip = 0.279f * rib2 - 0.137f * u;
    if (fragmentIn.turfCover < 0f) {
        let tissue = mix(vec3f(0.326f, 0.242f, 0.134f), turf, vec3(0.279f));
        diffuseColor = vec4f(diffuseColor.xyz * (tissue * mix(vec3f(0.931f, 0.947f, 0.966f), vec3f(1.142f, 1.126f,
                    1.111f), vec3(tips))), diffuseColor.w);
        diffuseColor = vec4f(diffuseColor.xyz * (1f + strip * sheen), diffuseColor.w);
    } else {
        diffuseColor = vec4f(mix(roots, turf * vec3f(0.174f, 0.396f, 0.139f), vec3(0.421f - 0.201f * straw)),
            diffuseColor.w);
        diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(0.78f, 0.813f, 0.91f), vec3f(1.124f, 1.183f, 1.146f),
                vec3(tips)), diffuseColor.w);
        diffuseColor = vec4f(diffuseColor.xyz * (clamp(0.977f + 1.106f * turf.y, 0.951f, 1.411f)
                * (1f + strip * sheen)), diffuseColor.w);
        diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), vec3f(1.28f, 1.09f, 0.946f), vec3(straw)),
            diffuseColor.w);
    }
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
    if (!fragmentIn.frontFacing) {
        normal *= -1f;
    }
    if (fragmentIn.turfCover < 0f) {
        let up = scene.viewMatrix[1].xyz;
        normal = normalize(normal + up * (0.72f + 0.44f * (1f - dot(normal, up))));
    }
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormalLawn}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
    // Read the same obstruction as the soil below the blades. Use the
    // rooted survey UV, so wind and LOD motion cannot move the shadow.
    var skyAccess = 1f;
    if (scene.focusPatch.z > 0f) {
        let uv = (fragmentIn.vergeUV.xy * 2.1f - scene.focusPatch.xy) * scene.focusPatch.z;
        let reach = 1f - smoothstep(10.5f, 18.5f, length(fragmentIn.vViewPosition));
        let fade = reach * (1f - smoothstep(0.337f, 0.466f, max(abs(uv.x), abs(uv.y))));
        let a = textureSampleLevel(rootMaskMap, rootMaskSampler, uv + vec2(0.5f), 0f).w;
        let cover = 2f * (1f - a) * smoothstep(0.48f, 0.524f, a) * fade;
        skyAccess -= 0.763f * cover;
    }
    reflectedLight.indirectDiffuse *= skyAccess;
    let skyFill = scene.bladeFill * skyAccess;
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    let soft = smoothstep(0.017f, 0.547f, fragmentIn.vergeUV.w);
    let sunlit = smoothstep(0.017f, 0.143f, outgoingLight.y);
    outgoingLight *= mix(vec3f(1f), vec3f(1.054f, 1.065f, 1.016f), vec3(sunlit));
    outgoingLight += diffuseColor.xyz * vec3f(0.056f, 0.051f, 0.037f) * skyFill * soft;
    if (fragmentIn.turfCover < 0f) {
        let skim = 1f - clamp(dot(normal, normalize(fragmentIn.vViewPosition)), 0f, 1f);
        let lit = clamp(16f * reflectedLight.directDiffuse[1u], 0f, 1f);
        let through = reflectedLight.directDiffuse * vec3f(0.181f, 0.213f, 0.173f) * soft;
        let sky = skyFill * vec3f(0.011f, 0.013f, 0.012f) * (0.27f + 0.73f * lit);
        outgoingLight += through + sky * (0.27f + 0.73f * soft) * (1f + 1.18f * skim * skim);
    }
    outgoingLight *= abs(fragmentIn.turfCover);
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const winterGlass=`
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
    let cell = floor(fragmentIn.winterUV);
    let uv = fract(fragmentIn.winterUV);
    let pour = fract(sin(dot(cell, vec2f(12.283f, 71.914f))) * 8987.271f);
    let fw = max(fwidth(fragmentIn.winterUV), vec2f(0.00024f));
    let edge = (vec2(1f) - smoothstep(vec2f(0.006f), vec2(0.017f) + fw * 0.796f, min(uv, vec2(1f) - uv)))
        * min(vec2f(1f), vec2(0.035f) / fw);
    let grime = 1f - smoothstep(0.018f, 0.413f, min(uv.y, 1f - uv.y));
    let outward = normalize(viewToWorldRotation() * normal);
    let viewRay = normalize(viewToWorldRotation() * fragmentIn.vViewPosition);
    let fresnel = pow(1f - abs(dot(viewRay, outward)), 4f);
    var ray = reflect(-viewRay, outward);
    let wobble = 0.0046f * sin(12.34f * uv.x - 2.374f * uv.y) * min(1f, 0.082f / fw.x);
    ray = normalize(ray + vec3f(ray.z, 0.26f, -ray.x) * ((pour - 0.5f) * 0.026f + wobble));
    var reflection = textureSampleLevel(reflectedStreetMap, reflectedStreetSampler,
        streetRay(ray, fragmentIn.vViewPosition, 0.79f), 1.28f).xyz;
    if (scene.weatherMode > 0.5f) {
        let exteriorSkyResult = exteriorSky(ray, 0.87f);
        reflection = mix(reflection, exteriorSkyResult, vec3(0.89f * smoothstep(0.031f, 0.251f, ray.y)));
    }
    let bath = min(vec3f(3f), reflection) * vec3f(0.694f, 0.829f, 0.877f);
    let seal = max(edge.x, edge.y * 0.764f);
    let roof = smoothstep(0.36f, 0.893f, abs(outward.y));
    let bloom = 0.121f * grime + 0.083f * pour + 0.343f * seal;
    outgoingLight = mix(outgoingLight * (0.242f + bloom), bath, vec3(0.681f + 0.172f * fresnel));
    outgoingLight += diffuseColor.xyz * bloom * 0.072f;
    let glass = 0.271f + 0.237f * roof;
    diffuseColor.w = min(0.944f, select(0.173f, glass, fragmentIn.frontFacing) + 0.481f * fresnel
        + bloom * 0.651f);
    var opacityResult = diffuseColor.w;
    glassRain(&outgoingLight, &opacityResult, normal, fragmentIn.vViewPosition, 1f);
    diffuseColor.w = opacityResult;
    fragmentColor = vec4f(outgoingLight, diffuseColor.w);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const winterWater=`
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
    let ripple = sin(fragmentIn.basinUV * 36.1f + vec2(scene.weatherTime * 0.69f)) * 0.004f
        + sin(fragmentIn.basinUV.yx * 8.2f + vec2(scene.weatherTime)) * 0.007f;
    let ray = normalize(viewToWorldRotation() * fragmentIn.vViewPosition);
    let bounce = reflect(-ray, normalize(vec3f(ripple.x, 1f, ripple.y)));
    let image = textureSampleLevel(reflectedStreetMap, reflectedStreetSampler,
        streetRay(bounce, fragmentIn.vViewPosition, 0.86f), 1.02f).xyz;
    let sheen = 0.054f + 0.466f * pow(1f - abs(ray.y), 4.2f);
    outgoingLight = mix(outgoingLight, min(image, vec3f(1.6f)), vec3(sheen));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const winterPetal=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let radius = abs(fragmentIn.leafCoord.x);
    let crossvein = fragmentIn.leafCoord.y * 57f - radius * 2.79f;
    let line = 1f - smoothstep(0.011f, 0.083f, radius);
    let glint = (1f - smoothstep(0.13f, 0.78f, fwidth(crossvein))) * cos(crossvein * 6.28318f);
    diffuseColor = vec4f(diffuseColor.xyz * (0.864f + 0.15f * radius + 0.084f * glint + 0.524f * line),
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
    outgoingLight += diffuseColor.xyz * vec3f(0.17f, 0.292f, 0.11f) * scene.winterFill;
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const canopy=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    var atlas = fragmentIn.vMapUv;
    let du = dpdx(atlas);
    let dv = dpdy(atlas);
    let rangeM = length(fragmentIn.vViewPosition);
    let plated = scene.barkType.x + scene.barkType.y;
    let ridged = scene.barkType.z + scene.barkType.w;
    let grainStrength = 1f - 0.52f * plated + 0.19f * ridged;
    var cavity = 1f;
    var peelHeight = 0f;
    let planeWood = scene.barkType.x > 0.5f;
    let projected = scene.barkType.z < 0.5f;
    var planeBlend = vec3f(0f);
    var faceAxis = (vec4f(fragmentIn.vNormal, 0f) * scene.viewMatrix).xyz;
    faceAxis *= inverseSqrt(max(0.000001f, dot(faceAxis, faceAxis)));
    let fineWood = 1f - smoothstep(4.36f, 12.76f, rangeM);
    var pockets = 0f;
    var fibreNormal = vec3f(0f);
    let grainScale = select(vec3f(0.826f, 0.467f, 0.826f), vec3f(0.612f, 0.489f, 0.612f), vec3(planeWood));
    var grainPoint = fragmentIn.barkPoint.xyz * grainScale;
    grainPoint.y += 0.041f * sin(2.31f * grainPoint.x + 1.67f * grainPoint.z);
    let grainDx = dpdx(grainPoint);
    let grainDy = dpdy(grainPoint);
    var u = grainPoint.zy;
    var v = grainPoint.xz;
    var w = grainPoint.xy;
    if (projected) {
        let worldFace = faceAxis;
        planeBlend = worldFace * worldFace;
        planeBlend *= planeBlend;
        planeBlend /= vec3(max(0.00001f, dot(planeBlend, vec3f(1f))));
        let viewRay = normalize((vec4f(fragmentIn.vViewPosition, 0f) * scene.viewMatrix).xyz);
        let slope = dot(worldFace, viewRay);
        let weight = (1f - smoothstep(3.874f, 8.716f, rangeM)) * smoothstep(0.073f, 0.287f, slope);
        if (weight > 0.001f) {
            let ray = (viewRay - worldFace * slope) * grainScale * (0.0139f * weight / max(0.237f, slope));
            if (planeBlend.x > 0.031f) {
                u = surfaceUV(u, ray.zy, grainDx.zy, grainDy.zy);
            }
            if (planeBlend.y > 0.031f) {
                v = surfaceUV(v, ray.xz, grainDx.xz, grainDy.xz);
            }
            if (planeBlend.z > 0.031f) {
                w = surfaceUV(w, ray.xy, grainDx.xy, grainDy.xy);
            }
            let plate = textureSampleGrad(reliefMapTexture, reliefMapSampler, u, grainDx.zy, grainDy.zy).xy
                * planeBlend.x + textureSampleGrad(reliefMapTexture, reliefMapSampler, v, grainDx.xz,
                grainDy.xz).xy * planeBlend.y + textureSampleGrad(reliefMapTexture, reliefMapSampler, w,
                grainDx.xy, grainDy.xy).xy * planeBlend.z;
            pockets = weight * (1f - smoothstep(0.736f, 0.956f, plate.x)) * (1f - smoothstep(0.226f, 0.677f,
                    plate.y));
            cavity = mix(1f, clamp(1f + 1.96f * (plate.x - 0.948f), 0.27f, 1.082f), weight);
        }
    }
    if (!projected) {
        let tx = dpdx(-fragmentIn.vViewPosition);
        let ty = dpdy(-fragmentIn.vViewPosition);
        let area = cross(tx, ty);
        let weight2 = 1f - smoothstep(3.37f, 8.174f, rangeM);
        if (weight2 > 0.001f) {
            let areaSize = max(length(area), 0.000000000001f);
            let axis = area / vec3(areaSize);
            let sight = normalize(fragmentIn.vViewPosition);
            let slope2 = dot(sight, axis);
            let screenRay = vec2f(dot(cross(sight, ty), axis), dot(cross(tx, sight), axis)) / vec2(areaSize);
            let shift = 0.0138f * grainStrength * weight2 * smoothstep(0.078f, 0.236f, slope2) / max(0.24f,
                slope2);
            let ray2 = mat2x2f(vec2f(du), vec2f(dv)) * screenRay * shift;
            atlas = surfaceUV(atlas, clamp(ray2, vec2f(-0.045f), vec2f(0.045f)), du, dv);
            let sky = textureSampleGrad(reliefMapTexture, reliefMapSampler, atlas, du, dv).x;
            cavity = mix(1f, clamp(1f + 1.478f * (sky - 0.956f), 0.348f, 1.103f), weight2);
        }
    }
    var wood: vec3f;
    if (projected) {
        wood = textureSampleGrad(mapMap, mapSampler, u, grainDx.zy, grainDy.zy).xyz * planeBlend.x
            + textureSampleGrad(mapMap, mapSampler, v, grainDx.xz, grainDy.xz).xyz * planeBlend.y
            + textureSampleGrad(mapMap, mapSampler, w, grainDx.xy, grainDy.xy).xyz * planeBlend.z;
    } else {
        wood = textureSampleGrad(mapMap, mapSampler, atlas, du, dv).xyz;
    }
    let scaly = 1f - smoothstep(19f, 42f, rangeM);
    var flakes = 0.5f;
    if (projected && fineWood > 0.001f) {
        let scale = vec3f(4.79f, 3.58f, 4.79f);
        let pt = grainPoint * scale + vec3f(0.723f, 0.324f, 0.188f);
        let gx = grainDx * scale;
        let gy = grainDy * scale;
        let a = textureSampleGrad(normalMapTexture, normalMapSampler, pt.zy, gx.zy, gy.zy).xy * 2f - vec2(1f);
        let b = textureSampleGrad(normalMapTexture, normalMapSampler, pt.xz, gx.xz, gy.xz).xy * 2f - vec2(1f);
        let d = textureSampleGrad(normalMapTexture, normalMapSampler, pt.xy, gx.xy, gy.xy).xy * 2f - vec2(1f);
        fibreNormal = (vec3f(0f, a.y, a.x) * planeBlend.x + vec3f(b.x, 0f, b.y) * planeBlend.y + vec3f(d,
                0f) * planeBlend.z) * fineWood;
        flakes = clamp(0.526f + dot(fibreNormal, vec3f(0.38f, 0.87f, 0.25f)), 0f, 1f);
    }
    let fineScale = vec2f(2f, 0.89f);
    let grain = textureSampleGrad(mapMap, mapSampler, atlas * fineScale + vec2f(0.29f, 0.163f), du * fineScale,
        dv * fineScale).y;
    let fracture = smoothstep(0.014f, 0.092f, grain * 0.734f + wood.y * 0.517f);
    wood *= mix(0.679f, 1.163f, fracture);
    if (plated > 0.5f || scaly > 0.001f) {
        let p = fragmentIn.barkPoint.xyz * select(vec3f(4.181f, 3.311f, 4.181f), vec3f(5.713f, 5.176f, 5.713f),
            vec3(planeWood));
        let grainA = cellsAt(p);
        let grainB = cellsAt(p * 2.734f);
        let grainC = cellsAt(p * 6.311f);
        let cells = grainA * 0.563f + grainB * 0.246f + grainC * 0.118f + cellsAt(p * 15.73f) * 0.073f;
        let blur = select(0.024f, 0.015f, planeWood) + 0.083f * (1f - scaly);
        let threshold = 0.543f + 0.054f * scene.barkType.y;
        let newGrowth = smoothstep(threshold - blur, threshold + blur, cells);
        let oldGrowth = smoothstep(0.396f - blur, 0.396f + blur, cells);
        if (plated > 0.5f) {
            let outer = mix(vec3f(0.064f, 0.069f, 0.059f), vec3f(0.104f, 0.128f, 0.176f), vec3(scene.barkType.y));
            let middle = mix(vec3f(0.116f, 0.127f, 0.098f), vec3f(0.131f, 0.161f, 0.213f),
                vec3(scene.barkType.y));
            let inner = mix(vec3f(0.226f, 0.213f, 0.159f), vec3f(0.116f, 0.054f, 0.038f), vec3(scene.barkType.y));
            let plates = mix(mix(outer, middle, vec3(oldGrowth)), inner, vec3(newGrowth));
            let lip = 1f - smoothstep(0.001f, 0.027f, abs(cells - threshold + 0.007f));
            peelHeight = (0.000846f * lip - 0.00137f * newGrowth) * scaly;
            if (planeWood) {
                var intact = wood * mix(vec3f(0.632f, 0.843f, 0.819f), vec3f(1.106f, 1.244f, 1.172f),
                    vec3(oldGrowth));
                let lime = smoothstep(0.581f, 0.713f, grainB * 0.564f + grainC * 0.307f + grainA * 0.129f
                    + 0.03f * flakes);
                intact = mix(intact, vec3f(0.152f, 0.17f, 0.147f), vec3(0.49f * lime * scaly));
                wood = mix(intact, vec3f(0.239f, 0.223f, 0.157f) + intact * 0.316f, vec3(0.655f * newGrowth));
                wood *= mix(vec3f(0.948f, 0.959f, 0.893f), vec3f(1.061f, 1.043f, 0.957f), vec3(newGrowth));
                fibreNormal *= 1f - 0.625f * newGrowth;
            } else {
                wood = mix(wood, plates * (0.734f + 0.371f * fracture), vec3(0.739f));
            }
            wood *= 1f - 0.186f * lip * scaly;
        } else {
            let colony = smoothstep(0.608f, 0.699f, cells + 0.273f * grain) * scaly;
            wood *= mix(vec3f(0.747f, 0.83f, 0.776f), vec3f(1.164f, 1.174f, 1.131f), vec3(oldGrowth));
            wood = mix(wood, vec3f(0.163f, 0.179f, 0.167f), vec3(0.69f * colony));
        }
        let base = 1f - smoothstep(0.028f, 1.732f, fragmentIn.barkPoint.w);
        let patchy = cellsAt(p * 0.416f) + 0.338f * grainB + 0.184f * grainC + 0.201f * base;
        let velvet = smoothstep(0.973f, 1.279f, patchy) * scaly * (1f - 0.734f * scene.barkType.y);
        let mossScale = select(vec2f(0.761f), vec2f(1f, 0.761f), vec2(projected));
        let damp = textureSampleGrad(mossMapTexture, mossMapSampler, atlas * mossScale, du * mossScale,
            dv * mossScale).xyz;
        wood = mix(wood, damp * vec3f(0.486f, 0.708f, 0.489f), vec3(velvet * 0.622f));
        wood *= 1f - base * scaly * 0.241f;
    }
    if (ridged > 0.5f) {
        wood *= mix(vec3f(0.731f, 0.828f, 0.911f), vec3f(1.083f, 0.869f, 0.741f), vec3(scene.barkType.w));
        wood *= 0.733f + 0.357f * fracture;
    }
    if (planeWood) {
        wood *= vec3f(0.527f, 0.591f, 0.593f);
    }
    let oldBark = 1f - smoothstep(0.053f, 0.216f, wood.y);
    wood *= 1f + fineWood * (flakes - 0.526f) * (0.272f + 0.317f * oldBark);
    wood *= 1f - 0.294f * pockets;
    diffuseColor = vec4f(diffuseColor.xyz * (wood * cavity), diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    var tbn = getTangentFrame(-fragmentIn.vViewPosition, normal, fragmentIn.vNormalMapUv);
    tbn[0] *= faceDirection;
    tbn[1] *= faceDirection;
    let nonPerturbedNormal = normal;
    if (projected) {
        let nx = textureSampleGrad(normalMapTexture, normalMapSampler, u, grainDx.zy, grainDy.zy).xy * 2f
            - vec2(1f);
        let ny = textureSampleGrad(normalMapTexture, normalMapSampler, v, grainDx.xz, grainDy.xz).xy * 2f
            - vec2(1f);
        let nz = textureSampleGrad(normalMapTexture, normalMapSampler, w, grainDx.xy, grainDy.xy).xy * 2f
            - vec2(1f);
        var detail = vec3f(0f, nx.y, nx.x) * planeBlend.x + vec3f(ny.x, 0f, ny.y) * planeBlend.y + vec3f(nz,
            0f) * planeBlend.z;
        detail = detail * select(1.142f, 0.983f, planeWood) + fibreNormal * 0.552f;
        detail -= faceAxis * dot(detail, faceAxis);
        normal = normalize(normal + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
                scene.viewMatrix[2].xyz) * detail);
    } else {
        var mapN = textureSampleGrad(normalMapTexture, normalMapSampler, atlas, du, dv).xyz * 2f - vec3(1f);
        mapN = vec3f(mapN.xy * (scene.normalScale * grainStrength), mapN.z);
        normal = normalize(tbn * mapN);
    }
    if (plated > 0.5f) {
        normal = grainSlope(normal, -fragmentIn.vViewPosition, peelHeight, 2.251f);
    }
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormalLawn}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    if (scene.woodWet > 0.006f) {
        let eye = normalize(fragmentIn.vViewPosition);
        let ray3 = reflect(-eye, normal);
        let world = viewToWorldRotation() * ray3;
        let energy = vec3(1f) / max(vec3f(0.019f), diffuseColor.xyz);
        let sky2 = reflectedLight.indirectDiffuse * energy;
        let beam2 = reflectedLight.directDiffuse * energy;
        let pale = dot(diffuseColor.xyz, vec3f(0.28f, 0.59f, 0.13f));
        let soak = scene.woodWet * (0.83f + 0.17f * smoothstep(0.03f, 0.676f, scene.woodWet));
        let film = soak * smoothstep(0.05f, 0.58f, scene.woodWet + 0.24f * pale);
        let gloss2 = 1f - clamp(dot(eye, normal), 0f, 1f);
        let fresnel = 0.018f + 0.204f * gloss2 * gloss2 * gloss2 * gloss2;
        let cloud = smoothstep(-0.214f, 0.825f, world.y);
        let sun = pow(max(0f, dot(world, scene.woodAxis)), 21f);
        let relief = smoothstep(0.036f, 0.127f, pale);
        let reflected = sky2 * mix(0.173f, 1.617f, cloud) + beam2 * (6.614f * sun);
        outgoingLight *= 1f - soak * (0.281f - 0.107f * relief);
        outgoingLight += reflected * fresnel * film * (0.396f + 0.544f * relief);
    }
    let shelter = 1f - smoothstep(0.008f, 0.13f, outgoingLight.x);
    var scatter = vec3f(0.014f, 0.011f, 0.005f);
    if (scene.woodAxis.y > -0.061f && rangeM < 24f) {
        let luma = vec3f(0.24f, 0.66f, 0.1f);
        let sky3 = dot(reflectedLight.indirectDiffuse, luma) / max(0.02f, dot(diffuseColor.xyz, luma));
        let screened = 1f - smoothstep(0.038f, 0.265f, sky3);
        let low = 1f - smoothstep(0.284f, 4.27f, fragmentIn.barkPoint.w);
        let horizon = dot(normal, scene.viewMatrix[1].xyz);
        let facing = clamp(0.882f + 0.447f * horizon, 0.43f, 1.29f);
        let reflected2 = mix(vec3f(0.029f, 0.036f, 0.042f), vec3f(0.058f, 0.069f, 0.055f), vec3(low));
        let day = smoothstep(-0.061f, 0.137f, scene.woodAxis.y) / max(1.12f, dot(scene.woodBounce, luma));
        scatter += reflected2 * (facing * screened * day * (1f - smoothstep(8f, 24f, rangeM)));
    }
    let openSky = clamp(0.5f + 0.5f * dot(normal, scene.viewMatrix[1].xyz), 0f, 1f);
    let diffuseSky = smoothstep(-0.09f, 0.21f, scene.woodAxis.y) * fineWood;
    outgoingLight += diffuseColor.xyz * scatter * scene.woodBounce * shelter;
    outgoingLight += reflectedLight.indirectDiffuse * diffuseSky * (mix(vec3f(-0.176f, -0.164f, -0.149f),
            vec3f(0.223f, 0.286f, 0.354f), vec3(openSky)) - vec3(0.347f * pockets));
    fragmentColor = vec4f(outgoingLight, 1f);
    if (scene.curveNight > 0.001f) {
        let n = mix(nonPerturbedNormal, normal, vec3(0.381f));
        let axis2 = viewToWorldRotation() * n;
        let arc = axis2.x / max(0.0001f, abs(axis2.x) + abs(axis2.z));
        var phase: f32;
        if (axis2.z >= 0f) {
            phase = 1f + arc;
        } else {
            phase = 3f - arc;
        }
        fragmentColor.w = (1808f + 36f * phase) / 2048f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const treeWoodPalm0=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let habit = floor(fragmentIn.leafUV.x / 16f);
    var scar = 0f;
    let fibre = textureSample(mapMap, mapSampler, fragmentIn.vMapUv).xyz;
    if (habit < 0.5f) {
        diffuseColor = vec4f(diffuseColor.xyz * fibre, diffuseColor.w);
    } else {
        let u = fragmentIn.leafUV.x - 16f * habit - 1.723f;
        let v = (fragmentIn.leafUV.y - 0.60305f) / 0.526f;
        let scale = length(fwidth(fragmentIn.barkPoint.xyz));
        let fine = 1f - smoothstep(0.006f, 0.037f, scale);
        let fresh = smoothstep(0.49f, 7.14f, fragmentIn.barkPoint.w);
        let split = clamp(fibre.x * 7.36f + fibre.y * 3.19f, 0.328f, 1.87f);
        let growth = cellsAt(fragmentIn.barkPoint.xyz * 2.93f) - 0.5f;
        let moss = cellsAt(fragmentIn.barkPoint.xyz * 6.87f) - 0.5f;
        let cellsAtResult = cellsAt(fragmentIn.barkPoint.xyz * 35.37f);
        let tear = (cellsAtResult - 0.5f) * fine;
        let cellsAtResult2 = cellsAt(fragmentIn.barkPoint.xyz * 83.72f);
        let pits = (cellsAtResult2 - 0.5f) * fine;
        var splinter = 0f;
        if (scale < 0.014f) {
            let streak = select(vec3f(261.98f, 73.29f, 261.98f), vec3f(123.72f, 261.98f, 123.72f),
                vec3(habit == 5f));
            let cellsAtResult3 = cellsAt(fragmentIn.barkPoint.xyz * streak);
            splinter = (cellsAtResult3 - 0.5f) * (1f - smoothstep(0.0028f, 0.014f, scale));
        }
        let erosion = 0.48f * growth + 0.308f * moss + 0.174f * tear + 0.157f * pits + 0.104f * splinter;
        var paint: vec3f;
        if (habit == 5f) {
            var plate = vec2f(u + 0.251f * v, v * 9.81f + 0.25f * u);
            let detail = 1f - smoothstep(0.147f, 0.582f, fwidth(plate.y) + fwidth(plate.x));
            plate += vec2f(0.213f * growth + 0.157f * moss + 0.086f * tear, 0.225f * growth + 0.265f * moss
                + 0.177f * tear + 0.097f * pits);
            var a = fract(plate) - vec2(0.5f);
            var b = fract(plate + vec2(0.5f)) - vec2(0.5f);
            a.y += 0.443f * a.x * a.x;
            b.y += 0.443f * b.x * b.x;
            let metric = vec2f(0.639f, 1f);
            let left = dot(abs(a), metric);
            let right = dot(abs(b), metric);
            let edge = 0.328f - min(left, right) + 0.069f * tear + 0.062f * pits + 0.118f * splinter;
            let body = smoothstep(-0.076f, 0.055f, edge);
            let rim = 1f - smoothstep(0.013f, 0.102f, abs(edge - 0.042f));
            var bladeChoice: f32;
            if (left < right) {
                bladeChoice = a.y;
            } else {
                bladeChoice = b.y;
            }
            let blade = smoothstep(-0.017f, 0.19f, bladeChoice + 0.067f * tear);
            let cut = body * (1f - 0.43f * blade);
            let centre = mix(vec3f(0.268f, 0.188f, 0.129f), vec3f(0.491f, 0.472f, 0.437f),
                vec3(0.684f + 0.91f * erosion));
            let weave = vec3f(0.117f, 0.083f, 0.069f) * (0.48f + 0.55f * split + 0.63f * tear + 0.22f * pits);
            paint = mix(vec3f(0.283f, 0.237f, 0.209f), mix(weave, centre, vec3(cut)), vec3(detail));
            paint += vec3f(0.051f, 0.043f, 0.039f) * detail * rim;
            paint *= 1f + 0.663f * splinter + 0.199f * pits;
            paint *= mix(1f, 1.273f, smoothstep(0.021f, 0.118f, 0.24f * moss + edge + 0.389f * splinter))
                * mix(0.96f, 1.17f, fresh);
            scar = detail * (0.0119f * body + 0.00282f * rim + 0.0057f * blade * body + 0.0031f * tear
                + 0.00114f * splinter);
        } else {
            let nikau = habit == 1f;
            let tall = habit == 3f;
            var choice: f32;
            if (nikau) {
                choice = 3.96f;
            } else {
                choice = select(3.67f, 3.09f, tall);
            }
            var row = v * choice;
            let warp = sin(6.283185f * u + 0.714f * v);
            row += 0.049f * warp + 0.248f * growth + 0.093f * moss + 0.062f * tear + 0.033f * pits;
            let blur = clamp(fwidth(row), 0.011f, 0.414f);
            let detail2 = 1f - smoothstep(0.136f, 0.414f, blur);
            let gap = abs(fract(row) - 0.5f);
            let joint = (1f - smoothstep(0.022f, 0.086f + blur, gap)) * detail2;
            let ridge = (1f - smoothstep(0.021f, 0.087f + blur, abs(fract(row) - 0.394f))) * detail2;
            if (nikau) {
                let green = smoothstep(-0.02f, 0.939f, 0.221f + 0.728f * fresh + 0.674f * erosion);
                paint = mix(vec3f(0.263f, 0.24f, 0.191f), vec3f(0.121f, 0.253f, 0.076f), vec3(green));
                paint = mix(paint, vec3f(0.362f, 0.336f, 0.286f), vec3(0.826f * ridge));
                paint *= 1f + 0.213f * tear + 0.117f * pits - 0.379f * joint;
                scar = 0.0026f * ridge - 0.0031f * joint + 0.00038f * pits;
            } else {
                let w = sin(83.407f * v + 125.664f * u + 14.86f * erosion);
                let crossgrain = sin(117.947f * v - 201.062f * u + 16.03f * erosion);
                let husk = mix(w, crossgrain, 0.46f + 0.49f * growth) * fine + 0.619f * splinter;
                let matting = select(0.83f, 0.24f, tall) + 0.193f * fresh;
                let base = mix(vec3f(0.339f, 0.288f, 0.246f), vec3f(0.261f, 0.183f, 0.127f),
                    vec3(matting * 0.61f));
                let sheath = smoothstep(-0.17f, 0.43f, erosion + joint * 0.17f);
                paint = mix(base, vec3f(0.078f, 0.042f, 0.027f), vec3(matting * sheath * 0.759f));
                paint *= 1f + 0.192f * matting * husk - 0.211f * joint + 0.143f * ridge + 0.378f * tear
                    + 0.219f * pits + 0.437f * splinter;
                scar = 0.0021f * ridge - 0.0033f * joint + 0.0012f * husk + 0.0026f * tear;
            }
        }
        paint *= mix(1f, split, 0.169f + 0.213f * fine);
        paint *= 1f + 0.421f * erosion + 0.207f * pits;
        let patina = smoothstep(0.106f, 0.412f, moss - 0.496f * growth + 0.48f * tear);
        paint = mix(paint, paint * vec3f(0.684f, 0.793f, 0.631f), vec3(patina));
        diffuseColor = vec4f(paint, diffuseColor.w);
    }
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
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
    if (habit > 0.5f) {
        normal = grainSlope(normal, -fragmentIn.vViewPosition, scar, 1.523f);
    }
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormalLawn}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    if (scene.woodWet > 0.006f) {
        let eye = normalize(fragmentIn.vViewPosition);
        let ray = reflect(-eye, normal);
        let world = viewToWorldRotation() * ray;
        let energy = vec3(1f) / max(vec3f(0.019f), diffuseColor.xyz);
        let sky = reflectedLight.indirectDiffuse * energy;
        let beam2 = reflectedLight.directDiffuse * energy;
        let pale = dot(diffuseColor.xyz, vec3f(0.28f, 0.59f, 0.13f));
        let soak = scene.woodWet * (0.83f + 0.17f * smoothstep(0.03f, 0.676f, scene.woodWet));
        let film = soak * smoothstep(0.05f, 0.58f, scene.woodWet + 0.24f * pale);
        let gloss2 = 1f - clamp(dot(eye, normal), 0f, 1f);
        let fresnel = 0.018f + 0.204f * gloss2 * gloss2 * gloss2 * gloss2;
        let cloud = smoothstep(-0.214f, 0.825f, world.y);
        let sun = pow(max(0f, dot(world, scene.woodAxis)), 21f);
        let relief = smoothstep(0.036f, 0.127f, pale);
        let reflected = sky * mix(0.173f, 1.617f, cloud) + beam2 * (6.614f * sun);
        outgoingLight *= 1f - soak * (0.281f - 0.107f * relief);
        outgoingLight += reflected * fresnel * film * (0.396f + 0.544f * relief);
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (scene.curveNight > 0.001f) {
        let n = mix(nonPerturbedNormal, normal, vec3(0.381f));
        let axis = viewToWorldRotation() * n;
        let arc = axis.x / max(0.0001f, abs(axis.x) + abs(axis.z));
        var phase: f32;
        if (axis.z >= 0f) {
            phase = 1f + arc;
        } else {
            phase = 3f - arc;
        }
        fragmentColor.w = (1808f + 36f * phase) / 2048f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const treeWoodStone0=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let p = fragmentIn.stonePosition;
    let edge = cross(dpdx(p), dpdy(p));
    var weights = abs(edge);
    weights *= weights;
    weights /= vec3(max(0.0000000000000000001f, dot(weights, vec3f(1f))));
    let sx = p.zy * 1.824f;
    let sy = p.xz * 1.914f;
    let sz = p.xy * 1.953f;
    let grain = weights.x * textureSample(mapMap, mapSampler, sx).y + weights.y * textureSample(mapMap,
        mapSampler, sy).y + weights.z * textureSample(mapMap, mapSampler, sz).y;
    let rough = textureSample(mapMap, mapSampler, (p.zx + p.xy * 0.466f) * 0.621f).y;
    let fleck = textureSample(mapMap, mapSampler, (p.xy + p.yz * 0.752f) * 7.81f).x;
    let relief = smoothstep(0.039f, 0.157f, grain * 0.932f + rough * 0.386f);
    let dark = smoothstep(0.061f, 0.12f, fleck);
    let tone = (0.122f + relief * 1.026f) * (0.537f + 0.991f * dark);
    diffuseColor = vec4f(diffuseColor.xyz * (vec3f(0.886f, 0.901f, 0.837f) * tone), diffuseColor.w);
    diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), vec3f(1.13f, 1.21f, 0.76f),
            vec3(smoothstep(0.168f, 0.314f, rough))), diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
    let nx = textureSample(normalMapTexture, normalMapSampler, sx).xy * 2f - vec2(1f);
    let ny = textureSample(normalMapTexture, normalMapSampler, sy).xy * 2f - vec2(1f);
    let nz = textureSample(normalMapTexture, normalMapSampler, sz).xy * 2f - vec2(1f);
    let grit = vec3f(0f, nx.yx.x, nx.yx.y) * weights.x + vec3f(ny.x, 0f, ny.y) * weights.y + vec3f(nz,
        0f) * weights.z;
    normal = normalize(normal + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz, scene.viewMatrix[2].xyz)
        * grit * 1.619f);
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

export const treeBloom0=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.161f) {
        let reach = smoothstep(0.163f, 0.396f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let leaf = fragmentIn.leafUV;
    let rib = abs(leaf.x - 0.5f);
    let span = max(0.001f, fwidth(rib) + fwidth(leaf.y));
    let centre = 1f - smoothstep(0.003f, 0.017f + span, rib);
    let channel = abs(fract((leaf.y - rib * 0.32f - rib * rib * 0.22f) * 10f) - 0.5f);
    let secondary = 1f - smoothstep(0.009f, 0.073f + span, channel);
    let fine = (1f - smoothstep(0.057f, 0.226f, span)) * step(0f, leaf.x);
    diffuseColor = vec4f(diffuseColor.xyz * (1f + fine * (centre * 0.35f + secondary * 0.093f
                + 0.057f * cos(19f * leaf.y + rib * 7f))), diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.finishColour}
}
`

// A few pale texels on the spray stalks and outer leaves already
// contain highlights. Soften only that upper range of green reflectance
// before sunlight, wet sheen and transmission. Apply the same gain to
// all channels to retain the seasonal hue and leave alpha untouched.
const sprayReflectance=`
        let highlight = clamp(2.17f * (photo.y * fragmentIn.vColor.y - 0.117f), 0f, 0.226f);
        diffuseColor *= vec4f(photo.xyz * (1f - highlight), photo.w);`

export const treePlane1=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.161f) {
        let reach = smoothstep(0.163f, 0.396f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    if (fragmentIn.leafUV.x >= 0f) {
        var photo = textureSampleBias(mapMap, mapSampler, fragmentIn.vMapUv, -0.701f);
        let green = smoothstep(-0.093f, 0.051f, photo.y - photo.x + 0.042f);
        var pigment = vec3f(0.873f * photo.x + 0.113f * photo.y, 0.884f * photo.y, 0.89f * photo.z
            + 0.194f * photo.y);
        pigment *= 1f / (0.881f + 0.678f * photo.y);
        photo = vec4f(mix(photo.xyz, pigment, vec3(green)), photo.w);
${sprayReflectance}
    }
    diffuseColor *= fragmentIn.vColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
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
    if (fragmentIn.leafUV.x >= 0f) {
        var sunWindow = smoothstep(0.013f, 0.274f, scene.sunBearing.y);
        sunWindow *= smoothstep(0.017f, 0.138f, scene.transmittedSun.y);
        let distanceM = length(fragmentIn.vViewPosition);
        let fine = 1f - smoothstep(74f, 158f, distanceM);
        var roof = 0.738f;
        var thick = 1f;
        var nearby = 0f;
        if (fine > 0.001f && sunWindow > 0.001f) {
            let path = opticalPath();
            thick = mix(1f, path.x, fine);
            nearby = path.y;
            let carry = max(0f, fragmentIn.leafLayer.w - fragmentIn.leafLayer.y);
            let top = districtPosition() + scene.sunBearing * min(0.65f * fragmentIn.leafLayer.w,
                0.671f + carry / max(0.353f, scene.sunBearing.y));
            var test = (scene.sunClip * vec4f(top, 1f)).xyz;
            let bound = abs(test - vec3(0.5f));
            let cover = max(max(bound.x, bound.y), bound.z);
            if (cover < 0.5f) {
                test.z -= 0.000122f;
                let open = textureSampleCompareLevel(worldSunMap, worldSunSampler, test.xy, test.z);
                roof = mix(roof, open, (1f - smoothstep(0.461f, 0.5f, cover)) * fine);
            }
        }
        let openBeam = exp(-thick);
        let age = smoothstep(4.61f, 10.62f, fragmentIn.leafLayer.w);
        let through = exp(-0.423f * thick);
        var filtered = (through - openBeam) * (0.141f + 0.859f * roof);
        let forward = max(0f, -dot(geometryViewDir, mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
                    scene.viewMatrix[2].xyz) * scene.sunBearing));
        filtered *= 0.606f + 0.863f * forward * forward;
        let spectrum = vec3f(1.037f, 1.067f, 0.483f);
        let sunThrough = diffuseColor.xyz * spectrum * filtered * scene.transmittedSun * mix(0.572f, 1f, age);
        let highSun = smoothstep(0.142f, 0.595f, scene.sunBearing.y) * sunWindow * fine;
        let cluster = smoothstep(0.153f, 0.754f, nearby);
        let shelter = highSun * (0.305f - 0.422f * openBeam + 0.376f * cluster);
        let enclosure = (1f - through) * fine * sunWindow;
        outgoingLight -= reflectedLight.indirectDiffuse * vec3f(0.479f, 0.422f, 0.241f) * enclosure;
        outgoingLight -= reflectedLight.directDiffuse * shelter;
        outgoingLight += sunThrough * (sunWindow - 0.717f * shelter);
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
        var test2 = (scene.sunClip * vec4f(probe, 1f)).xyz;
        let bound2 = abs(test2 - vec3(0.5f));
        if (max(max(bound2.x, bound2.y), bound2.z) < 0.5f) {
            test2.z -= 0.000124f;
            let beam2 = textureSampleCompareLevel(worldSunMap, worldSunSampler, test2.xy, test2.z);
            gap = mix(beam2, gap, smoothstep(0.468f, 0.5f, max(max(bound2.x, bound2.y), bound2.z)));
        }
        let forward2 = leafForward(ray);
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
        var warm = indirect * skyWindow(forward2) * (access * vitality);
        let thin = (0.056f + 0.944f * gap) * rim * (0.123f + 0.877f * gloss2) * bright;
        warm += transmittedLeaf(forward2) * thin;
        outgoingLight += (warm * exposure - indirect) * amber;
    }
    if (fragmentIn.leafUV.x >= 0f) {
        outgoingLight = leafOvercast(outgoingLight, diffuseColor.xyz, scene.leafWetness);
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        fragmentColor.w = 0.6875f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const treeCrown1=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.161f) {
        let reach = smoothstep(0.163f, 0.396f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    if (fragmentIn.leafUV.x >= 0f) {
        var photo = textureSampleBias(mapMap, mapSampler, fragmentIn.vMapUv, -0.829f);
        photo = vec4f(photo.xyz * mix(1f, 1f / max(0.434f, photo.w), 0.63f), photo.w);
        photo = vec4f(vec3f(0.873f * photo.x + 0.079f * photo.y, 0.911f * photo.y, 0.886f * photo.z
                + 0.113f * photo.y), photo.w);
${sprayReflectance}
    }
    diffuseColor *= fragmentIn.vColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    let floorResult = floor(fragmentIn.tissueRay.w + 0.5f);
    let form = floorResult - floor(floorResult / 16f) * 16f;
    if (fragmentIn.leafUV.x >= 0f && (form == 9f || form == 10f || form == 11f)) {
        let back = smoothstep(-0.056f, 0.749f, -dot(scene.viewMatrix[1].xyz, normal));
        var upper = diffuseColor.xyz;
        let luma = dot(upper, vec3f(0.23f, 0.65f, 0.12f));
        if (form == 11f) {
            let tip = smoothstep(0.572f, 0.893f, fragmentIn.tissueBase.y);
            upper *= mix(vec3f(0.843f, 0.938f, 1.053f), vec3f(1.183f, 1.138f, 0.953f), vec3(tip));
            diffuseColor = vec4f(mix(upper, vec3f(1.113f, 1.369f, 1.106f) * luma, vec3(0.373f * back)),
                diffuseColor.w);
        } else {
            let leaf = smoothstep(-0.116f, 0.167f, (upper.y - upper.x) / (0.01f + luma));
            let felt = vec3f(1.73f, 1.798f, 1.697f) * luma;
            let lower = 0.067f + 0.479f * back;
            let tissue = mix(upper * vec3f(0.854f, 0.931f, 0.948f), felt, vec3(lower));
            diffuseColor = vec4f(mix(upper, tissue, vec3(leaf)), diffuseColor.w);
        }
    }
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        let n = viewToWorldRotation() * normal;
        let upper2 = clamp(fragmentIn.leafLayer.y / max(fragmentIn.leafLayer.w, 1f), 0f, 1f);
        let skylight = 0.748f + 0.344f * upper2 + 0.152f * n.y;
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
    if (fragmentIn.leafUV.x >= 0f) {
        var sunWindow = smoothstep(0.013f, 0.274f, scene.sunBearing.y);
        sunWindow *= smoothstep(0.017f, 0.138f, scene.transmittedSun.y);
        let distanceM = length(fragmentIn.vViewPosition);
        let fine = 1f - smoothstep(74f, 158f, distanceM);
        var roof = 0.738f;
        var thick = 1f;
        var nearby = 0f;
        if (fine > 0.001f && sunWindow > 0.001f) {
            let path = opticalPath();
            thick = mix(1f, path.x, fine);
            nearby = path.y;
            let carry = max(0f, fragmentIn.leafLayer.w - fragmentIn.leafLayer.y);
            let top = districtPosition() + scene.sunBearing * min(0.65f * fragmentIn.leafLayer.w,
                0.671f + carry / max(0.353f, scene.sunBearing.y));
            var test = (scene.sunClip * vec4f(top, 1f)).xyz;
            let bound = abs(test - vec3(0.5f));
            let cover = max(max(bound.x, bound.y), bound.z);
            if (cover < 0.5f) {
                test.z -= 0.000122f;
                let open = textureSampleCompareLevel(worldSunMap, worldSunSampler, test.xy, test.z);
                roof = mix(roof, open, (1f - smoothstep(0.461f, 0.5f, cover)) * fine);
            }
        }
        let openBeam = exp(-thick);
        let age = smoothstep(4.61f, 10.62f, fragmentIn.leafLayer.w);
        let through = exp(-0.423f * thick);
        var filtered = (through - openBeam) * (0.141f + 0.859f * roof);
        let forward = max(0f, -dot(geometryViewDir, mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
                    scene.viewMatrix[2].xyz) * scene.sunBearing));
        filtered *= 0.606f + 0.863f * forward * forward;
        let spectrum = vec3f(0.775f, 0.923f, 0.539f);
        let sunThrough = diffuseColor.xyz * spectrum * filtered * scene.transmittedSun * mix(0.572f, 1f, age);
        let highSun = smoothstep(0.142f, 0.595f, scene.sunBearing.y) * sunWindow * fine;
        let cluster = smoothstep(0.153f, 0.754f, nearby);
        let shelter = highSun * (0.305f - 0.422f * openBeam + 0.376f * cluster);
        let enclosure = (1f - through) * fine * sunWindow;
        outgoingLight -= reflectedLight.indirectDiffuse * vec3f(0.479f, 0.422f, 0.241f) * enclosure;
        outgoingLight -= reflectedLight.directDiffuse * shelter;
        outgoingLight += sunThrough * (sunWindow - 0.717f * shelter);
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
        var test2 = (scene.sunClip * vec4f(probe, 1f)).xyz;
        let bound2 = abs(test2 - vec3(0.5f));
        if (max(max(bound2.x, bound2.y), bound2.z) < 0.5f) {
            test2.z -= 0.000124f;
            let beam2 = textureSampleCompareLevel(worldSunMap, worldSunSampler, test2.xy, test2.z);
            gap = mix(beam2, gap, smoothstep(0.468f, 0.5f, max(max(bound2.x, bound2.y), bound2.z)));
        }
        let forward2 = leafForward(ray);
        let align = dot(branch, scene.sunVector);
        let upper3 = smoothstep(0.147f, 1.097f, offset.y);
        let clear = smoothstep(1.623f, 8.91f, height);
        let gloss2 = 0.53f + 0.47f * dot(face, scene.sunVector);
        let bright = clamp(dot(diffuseColor.xyz, vec3f(1.17f, 5.21f, 0.71f)), 0.163f, 1.26f);
        let sky2 = clamp(0.23f + 0.293f * upper3 + 0.146f * branch.y + 0.081f * face.y + 0.128f * bright
            + 0.087f * align, 0.18f, 0.841f);
        let vitality = 0.516f + 0.361f * sky2 + 0.153f * bright;
        let exposure = 0.672f + 0.328f * max(clear, gap);
        let rim = smoothstep(0.481f, 1.014f, 0.476f * upper3 + 0.297f * (0.5f + 0.5f * align) + 0.213f * gloss2
            + 0.081f * bright);
        let indirect = outgoingLight - reflectedLight.directDiffuse;
        let grazingSkyResult = grazingSky(sky2, gap);
        let access = mix(sky2 * sky2, grazingSkyResult, 0.76f * clear);
        var warm = indirect * skyWindow(forward2) * (access * vitality);
        let thin = (0.056f + 0.944f * gap) * rim * (0.123f + 0.877f * gloss2) * bright;
        warm += transmittedLeaf(forward2) * thin;
        outgoingLight += (warm * exposure - indirect) * amber;
    }
    if (fragmentIn.leafUV.x >= 0f) {
        outgoingLight = leafOvercast(outgoingLight, diffuseColor.xyz, scene.leafWetness);
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        fragmentColor.w = 0.6875f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const canopyTinted=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.161f) {
        let reach = smoothstep(0.163f, 0.396f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    if (fragmentIn.leafUV.x >= 0f) {
        var photo = textureSampleBias(mapMap, mapSampler, fragmentIn.vMapUv, -0.701f);
        let green = smoothstep(-0.062f, 0.057f, photo.y - max(photo.x, photo.z) + 0.021f);
        let pigment = vec3f(0.846f * photo.x + 0.091f * photo.y, 0.917f * photo.y, 0.907f * photo.z
            + 0.139f * photo.y);
        photo = vec4f(mix(photo.xyz, pigment / vec3(0.931f + 0.444f * photo.y), vec3(green)), photo.w);
        diffuseColor *= photo;
    }
    diffuseColor *= fragmentIn.vColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.finishColour}
}
`

export const treeManawa1=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.161f) {
        let reach = smoothstep(0.163f, 0.396f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    if (fragmentIn.leafUV.x >= 0f) {
        var photo = textureSampleBias(mapMap, mapSampler, fragmentIn.vMapUv, -0.829f);
        photo = vec4f(photo.xyz * mix(1f, 1f / max(0.434f, photo.w), 0.63f), photo.w);
        photo = vec4f(vec3f(0.873f * photo.x + 0.079f * photo.y, 0.911f * photo.y, 0.886f * photo.z
                + 0.113f * photo.y), photo.w);
        diffuseColor *= photo;
    }
    diffuseColor *= fragmentIn.vColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.finishColour}
}
`

const gardenTissue=`
    // The mapped patches lie inside the scanned blade. Use only local
    // luminance variation. The geometry supplies its own margin and hue.
    let pigment = fragmentIn.vColor.xyz;
    let tissueGreen = smoothstep(0.02f, 0.24f, (pigment.y - max(pigment.x, pigment.z)) / max(0.01f, pigment.y));
    let tissueGain = tissueGreen * fine * (1f - smoothstep(7.5f, 15f, length(fragmentIn.vViewPosition)));
    let uvTissue = vec2f(0.249f, 0.59f) + vec2f(leaf.x - 0.5f, leaf.y) * vec2f(0.175f, 0.287f);
    let gradU = dpdx(uvTissue);
    let gradV = dpdy(uvTissue);
    let tangent = getTangentFrame(-fragmentIn.vViewPosition, normalize(fragmentIn.vNormal), leaf);
    var relief = vec2f(0f);
    if (tissueGain > 0.001f && all(leaf >= vec2f(0f)) && all(leaf <= vec2f(1f))) {
        let cells = textureSampleGrad(leafTissueMap, leafTissueSampler, uvTissue, gradU, gradV);
        let fleck = clamp(2.8f * (cells.y - 0.182f), -0.26f, 0.39f) * cells.w;
        let stalk = centre * (1f - 0.57f * leaf.y);
        let luminance = 1f + tissueGain * (fleck + 0.167f * stalk - 0.045f * secondary);
        diffuseColor = vec4f(diffuseColor.xyz * luminance, diffuseColor.w);
        // Rounded midrib and shallow valleys between the side veins.
        let fall = (leaf.x - 0.5f) / (0.02f + span);
        let ripple = (leaf.y - rib * (0.32f + rib * 0.22f)) * 62.83185f;
        let crease = sin(ripple) * (1f - smoothstep(0.018f, 0.089f, span));
        relief = tissueGain * vec2f(
            0.37f * fall * centre + 0.037f * sign(fall) * crease - 0.16f * fleck,
            -0.079f * crease + 0.13f * fleck);
    }
`

function gardenLeaves(detail){
  return `
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.161f) {
        let reach = smoothstep(0.163f, 0.396f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    let pepperLeaf = fragmentIn.leafUV.y < -6f;
    let result3 = fragmentIn.leafUV.y + 0.25f;
    let pepperPoint = vec2f(fragmentIn.leafUV.x - 0.5f, result3 - floor(result3 / 2f) * 2f - 0.25f);
    var scars = 1f;
    if (pepperLeaf) {
        let leaflet = -4f - floor((fragmentIn.leafUV.y + 0.25f) * 0.5f);
        if (leaflet > 8.5f) {
            var p = pepperPoint;
            p.x *= select(1f, -1f, leaflet - floor(leaflet / 2f) * 2f > 0.5f);
            let a = p - vec2f(0.116f + 0.141f * fract(leaflet * 0.73f),
                0.222f + 0.378f * fract(leaflet * 0.319f));
            let b = p - vec2f(-0.148f, 0.552f) + sin(vec2f(4.15f, 3.6f) * leaflet) * 0.062f;
            let s = length(a * vec2f(1.063f, 0.811f));
            scars = s - 0.028f - 0.013f * sin(leaflet + 0.4f) - 0.005f * sin(a.x * 117f - a.y * 61f);
            if (leaflet > 11.5f) {
                scars = min(scars, length(b * vec2f(0.88f, 1.13f)) - 0.04f - 0.009f * sin(b.y * 82f));
            }
            if (leaflet > 13.5f) {
                scars = min(scars, length(a + vec2f(0.038f, 0.083f)) - 0.021f);
            }
            if (scars < 0f) {
                discard;
            }
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let leaf = fragmentIn.leafUV;
    let rib = abs(leaf.x - 0.5f);
    let span = max(0.001f, fwidth(rib) + fwidth(leaf.y));
    let centre = 1f - smoothstep(0.003f, 0.017f + span, rib);
    let channel = abs(fract((leaf.y - rib * 0.32f - rib * rib * 0.22f) * 10f) - 0.5f);
    let secondary = 1f - smoothstep(0.009f, 0.073f + span, channel);
    let fine = (1f - smoothstep(0.057f, 0.226f, span)) * step(0f, leaf.x);
    diffuseColor = vec4f(diffuseColor.xyz * (1f + fine * (centre * 0.35f + secondary * 0.093f
                + 0.057f * cos(19f * leaf.y + rib * 7f))), diffuseColor.w);
    if (fragmentIn.leafUV.x < -2.99f) {
        let x = fragmentIn.leafUV.x + 3.5f;
        let t = fragmentIn.leafUV.y;
        let line = x * 81.96f + 0.46f * sin(11.86f * x + 2.11f * t);
        let detail = 1f - smoothstep(0.035f, 0.294f, span);
        let keel = 1f - smoothstep(0.012f, 0.053f + span, abs(x));
        let edge = smoothstep(0.47f - span, 0.509f + span, abs(x));
        let glow = sin(line) + 0.531f * sin(2.217f * line) + 0.32f * sin(4.22f * line + 0.163f);
        let strands = (1f - smoothstep(0.013f, 0.051f, span)) * 0.057f * glow;
        diffuseColor = vec4f(diffuseColor.xyz * (1f + detail * (keel * 0.263f + strands)), diffuseColor.w);
        diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), vec3f(0.633f, 0.292f, 0.269f),
                vec3(detail * edge)), diffuseColor.w);
    }
    diffuseColor *= fragmentIn.vColor;
    if (fragmentIn.leafUV.y < -0.91f && fragmentIn.leafUV.y > -4.11f) {
        let u = abs(fragmentIn.leafUV.x - 0.5f);
        let aa = fwidth(fragmentIn.leafUV.x) + 0.031f * fwidth(fragmentIn.leafUV.y);
        if (fragmentIn.leafUV.y > -2.5f) {
            let t2 = 2f + fragmentIn.leafUV.y;
            let w = 0.048f - 0.027f * t2;
            let strand = 1f - smoothstep(0.26f * w, w + aa, u);
            let line2 = mix(strand, 0.973f * w, smoothstep(0.024f, 0.368f, aa));
            let shade = clamp(dot(diffuseColor.xyz, vec3f(0.497f, 3.19f, 0.519f)), 0.063f, 0.371f);
            let stripe = vec3f(1.413f, 1.182f, 0.462f) * shade;
            diffuseColor = vec4f(mix(diffuseColor.xyz, stripe, vec3(line2)), diffuseColor.w);
        } else {
            let t3 = fragmentIn.leafUV.y + 4f;
            let detail2 = 1f - smoothstep(0.027f, 0.161f, aa);
            let fibre = 85.6f * u + 0.516f * sin(12f * u + t3 * 3.19f);
            let veins = cos(fibre) + 0.68f * cos(2.17f * fibre);
            let crease = 1f - smoothstep(0.011f, 0.047f + aa, u);
            let scale = mix(diffuseColor.xyz, vec3f(0.141f, 0.151f, 0.13f), vec3(0.794f));
            let underside = select(0.497f, 0.08f, fragmentIn.frontFacing);
            diffuseColor = vec4f(mix(diffuseColor.xyz, scale,
                    vec3(underside + 0.263f * (1f - smoothstep(0.029f, 0.566f, t3)))), diffuseColor.w);
            diffuseColor = vec4f(diffuseColor.xyz * (1f + detail2 * (0.043f * veins - 0.136f * crease)),
                diffuseColor.w);
        }
    }
    if (pepperLeaf) {
        let p2 = pepperPoint;
        let aa2 = max(0.001f, length(fwidth(p2)));
        let radius = length(p2);
        let angle = atan2(abs(p2.x) + 0.0001f, p2.y + 0.024f) + 0.364f * p2.x * p2.x;
        let rib2 = abs(p2.x) + max(0f, -p2.y);
        let arc = abs(sin(angle * 6.3f)) * 0.142f * radius;
        let veins2 = 1f - smoothstep(0.003f, 0.009f + aa2, min(rib2 * 0.586f, arc));
        let network = sin(radius * 137f - 3.262f * cos(angle * 12.6f));
        var ridges = veins2 * 0.259f + 0.031f * network;
        ridges *= 1f - smoothstep(0.014f, 0.088f, aa2);
        let browned = 1f - smoothstep(0.006f, 0.019f + aa2, scars);
        diffuseColor = vec4f(diffuseColor.xyz * mix(vec3(1f + ridges), vec3f(1.394f, 0.699f, 0.447f),
                vec3(0.873f * browned)), diffuseColor.w);
    }
${detail?gardenTissue:''}
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal${detail?' + tangent[0] * relief.x + tangent[1] * relief.y':''});
    normal *= faceDirection;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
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
            let edge2 = incidence * incidence;
            outgoingLight += scene.canopyFill * vec3f(0.76f, 0.873f, 1f) * (0.004f + 0.022f * edge2 * edge2) * sky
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
}
`

}

export const canopyTreeFlax0=gardenLeaves(false)
export const gardenTissueFragment=gardenLeaves(true)

export const treeFlaxPalm0=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.161f) {
        let reach = smoothstep(0.163f, 0.396f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    if (fragmentIn.leafUV.x < -2f) {
        let spike = vec2f((-2.125f - fragmentIn.leafUV.x) / 0.75f, fragmentIn.leafUV.y);
        var seed = vec2f(5f, 28f) * spike;
        let detail = 1f - smoothstep(0.194f, 0.793f, fwidth(seed.y));
        seed.y += 0.112f * sin(18.84956f * spike.x + 0.771f * seed.y);
        seed.x += 0.68f * fract(floor(seed.y) * 0.61803f);
        let bud = fract(seed) * 2f - vec2(1f);
        let bead = smoothstep(0.412f, 1.074f, dot(bud, bud));
        let ripe = fract(dot(floor(seed), vec2f(0.398f, 0.687f)));
        if (detail * bead > 0.71f && abs(dot(normal, normalize(fragmentIn.vViewPosition))) < 0.887f) {
            discard;
        }
        let skin = (0.533f + 0.97f * ripe) * (0.683f - 0.394f * bud.y + 0.43f * (1f - bead));
        diffuseColor = vec4f(diffuseColor.xyz * mix(0.749f, mix(skin, 0.193f, bead), detail), diffuseColor.w);
        diffuseColor = vec4f(diffuseColor.xyz + vec3f(0.042f, 0.023f, 0.011f) * detail * (1f - bead)
            * smoothstep(0.114f, 0.552f, bud.x - bud.y), diffuseColor.w);
    } else {
        if (fragmentIn.leafUV.x < -1f) {
            let u = (-1.125f - fragmentIn.leafUV.x) / 0.75f;
            let t = fragmentIn.leafUV.y;
            let edge = 6.2831855f * (u + t * 0.241f);
            let seam = 1f - smoothstep(0.018f, 0.084f + fwidth(edge), abs(sin(0.5f * edge)));
            let side = 6.2831855f * (u + 0.052f * t * t);
            let broad = sin(13f * side + 2.781f * t) + 0.47f * sin(41f * side - 5.142f * t);
            let detail2 = 1f - smoothstep(0.002f, 0.041f, fwidth(side));
            let blade = sin(84f * side + 5.17f * t) * (0.061f + 0.057f * sin(43f * side + 0.363f * t));
            let mark = sin(9f * side - 19.47f * t) + sin(35f * side + 18.714f * t) + 0.423f * broad;
            let wear = smoothstep(1.471f, 2.383f, mark + 0.392f * blade);
            diffuseColor = vec4f(diffuseColor.xyz * (1f - 0.207f * seam + 0.068f * broad + detail2 * blade),
                diffuseColor.w);
            diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), vec3f(0.798f, 0.513f, 0.494f), vec3(wear)),
                diffuseColor.w);
        } else {
            if (fragmentIn.leafUV.x > 3f) {
                let kind = floor((fragmentIn.leafUV.x + 1f) * 0.25f);
                let uvPalm = fragmentIn.leafUV - vec2f(4f * kind + 0.5f, 0f);
                let x = uvPalm.x;
                let t2 = uvPalm.y;
                let px = fwidth(x) + 0.083f * fwidth(t2);
                let rib = 1f - smoothstep(0.006f, 0.052f + px, abs(x));
                let rim = smoothstep(0.428f - px, 0.526f + px, abs(x));
                let groove = x * 69.84f + 0.338f * sin(13.7f * x + 2.871f * t2);
                let fibre = sin(groove) + 0.48f * sin(2.61f * groove);
                let crisp = 1f - smoothstep(0.018f, 0.067f, px);
                let detail3 = 1f - smoothstep(0.063f, 0.337f, px);
                let back = smoothstep(0.02f, 0.763f, -dot(scene.viewMatrix[1].xyz, normal));
                var pale: f32;
                if (kind == 5f) {
                    pale = 0.04f;
                } else {
                    pale = 0.121f * back;
                }
                let yPalm = dot(diffuseColor.xyz, vec3f(0.213f, 0.715f, 0.072f));
                diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(1.197f, 1.242f, 0.917f) * yPalm, vec3(pale)),
                    diffuseColor.w);
                diffuseColor = vec4f(diffuseColor.xyz * (1f + detail3 * (0.31f * rib - 0.257f * rim)
                        + crisp * 0.079f * fibre), diffuseColor.w);
                let edge2 = smoothstep(0.759f, 0.998f, t2) * (0.264f + rim + 0.057f * fibre * crisp);
                diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), vec3f(1.648f, 0.96f, 0.632f),
                        vec3(detail3 * edge2)), diffuseColor.w);
            }
        }
    }
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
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
            let edge3 = incidence * incidence;
            outgoingLight += scene.canopyFill * vec3f(0.76f, 0.873f, 1f) * (0.004f + 0.022f * edge3 * edge3) * sky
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
        let rim2 = smoothstep(0.481f, 1.014f, 0.476f * upper2 + 0.297f * (0.5f + 0.5f * align) + 0.213f * gloss2
            + 0.081f * bright);
        let indirect = outgoingLight - reflectedLight.directDiffuse;
        let grazingSkyResult = grazingSky(sky2, gap);
        let access = mix(sky2 * sky2, grazingSkyResult, 0.76f * clear);
        var warm = indirect * skyWindow(forward) * (access * vitality);
        let thin = (0.056f + 0.944f * gap) * rim2 * (0.123f + 0.877f * gloss2) * bright;
        warm += transmittedLeaf(forward) * thin;
        outgoingLight += (warm * exposure - indirect) * amber;
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        fragmentColor.w = 0.6875f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const treeSilver0=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.161f) {
        let reach = smoothstep(0.163f, 0.396f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    let leaflet = fragmentIn.leafUV.x >= 0f && fragmentIn.leafUV.x < 3.5f;
    let uBlade = fragmentIn.leafUV.x - step(1.5f, fragmentIn.leafUV.x) * 2f;
    let tx = 2f * uBlade - 1f;
    let rx = abs(tx);
    let ty = fragmentIn.leafUV.y;
    let fineLeaf = 1f - smoothstep(0.133f, 0.961f, fwidth(tx) + 1.36f * fwidth(ty));
    let lobePhase = 6.57f * ty - 0.369f * rx - 0.169f * tx;
    let pairs = abs(fract(lobePhase) - 0.5f);
    if (leaflet) {
        var outside = (0.237f + 0.763f * smoothstep(0f, 0.169f, ty)) * (1f - 0.962f * smoothstep(0.451f, 1.037f,
                ty));
        let dent = smoothstep(0.221f, 0.49f, pairs);
        outside *= 0.983f - 0.351f * mix(0.327f, dent, fineLeaf);
        if (rx > outside) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    if (fragmentIn.leafUV.x < -1.5f) {
        let theta = 6.2831855f * (fragmentIn.leafUV.x + 2f);
        let lengthwise = fragmentIn.leafUV.y;
        let ridge = theta * 13f + 0.516f * sin(19f * lengthwise + theta * 2f);
        let line = 1f - smoothstep(0.73f, 2.92f, fwidth(ridge));
        let fleck = sin(37f * theta + lengthwise * 7f) * sin(81f * lengthwise + theta * 17f);
        var tissue = 0.839f + 0.083f * cos(theta * 4f + lengthwise * 1.83f);
        tissue += line * (0.133f * cos(ridge) - 0.271f * smoothstep(0.426f, 0.941f, fleck));
        let scales = mix(vec3f(0.649f, 0.421f, 0.369f), vec3f(1f), vec3(smoothstep(0.027f, 0.66f, lengthwise)));
        diffuseColor = vec4f(diffuseColor.xyz * (scales * tissue), diffuseColor.w);
    }
    if (fragmentIn.leafUV.x >= 0f) {
        let facing = dot(normal, scene.viewMatrix[1].xyz);
        var back: f32;
        if (leaflet) {
            back = select(1f, 0f, fragmentIn.frontFacing);
        } else {
            back = 1f - smoothstep(-0.257f, 0.091f, facing);
        }
        let result4 = fragmentIn.leafUV.x < 1.5f;
        var condition = result4;
        if (!result4) {
            condition = fragmentIn.leafUV.x > 3.5f && fragmentIn.leafUV.x < 5.5f;
        }
        if (condition) {
            let shade = clamp(0.387f + diffuseColor.y * 4.34f, 0.511f, 1.197f);
            let underside = mix(diffuseColor.xyz, vec3f(0.151f, 0.177f, 0.181f), vec3(0.693f)) * shade;
            diffuseColor = vec4f(mix(diffuseColor.xyz, underside, vec3(back)), diffuseColor.w);
        }
        if (leaflet) {
            let rib = 1f - smoothstep(0.018f, 0.093f, rx);
            let vein = 1f - smoothstep(0.022f, 0.107f, pairs);
            let speck = length(vec2f(rx - 0.569f, pairs * 1.96f));
            let sori = (1f - smoothstep(0.054f, 0.143f, speck)) * back * (1f - smoothstep(0.671f, 0.814f, ty));
            diffuseColor = vec4f(diffuseColor.xyz * (1f + fineLeaf * (0.23f * rib + 0.115f * vein - 0.127f * rx)),
                diffuseColor.w);
            diffuseColor = vec4f(mix(diffuseColor.xyz, vec3f(0.133f, 0.071f, 0.023f),
                    vec3(fineLeaf * sori * 0.731f)), diffuseColor.w);
        }
    }
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.finishColour}
}
`

export const treeNeedles1=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.161f) {
        let reach = smoothstep(0.163f, 0.396f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    if (fragmentIn.leafUV.x >= 0f) {
        var photo = textureSampleBias(mapMap, mapSampler, fragmentIn.vMapUv, -1.31f);
        photo = vec4f(photo.xyz * mix(1f, 1f / max(0.434f, photo.w), 0.63f), photo.w);
        photo = vec4f(vec3f(0.873f * photo.x + 0.079f * photo.y, 0.911f * photo.y, 0.886f * photo.z
                + 0.113f * photo.y), photo.w);
        diffuseColor *= photo;
    }
    diffuseColor *= fragmentIn.vColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.finishColour}
}
`

export const treeBushBlade=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.057f) {
        let reach = smoothstep(0.143f, 0.238f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    if (fragmentIn.leafUV.x >= 0f) {
        let p = fragmentIn.leafUV;
        let rib = abs(p.x - 0.5f);
        let footprint = max(0.001f, fwidth(p.x) + fwidth(p.y));
        let fine = 1f - smoothstep(0.041f, 0.213f, footprint);
        let tip = 1f - p.y;
        let shaft = 0.004f + 0.013f * tip;
        let centre = 1f - smoothstep(shaft * 0.43f, shaft + footprint, rib);
        let arch = p.y - rib * (0.393f - 0.147f * p.y + 0.143f * rib);
        let pair = arch * (7.28f + 1.51f * arch) + 0.216f * step(0.5f, p.x);
        let line = abs(fract(pair) - 0.5f);
        let crossrib = 1f - smoothstep(0.006f, 0.057f + footprint * 1.98f, line);
        let tissueUV = vec2f(0.078f, 0.59f) + p * vec2f(0.347f, 0.317f);
        let tissue = textureSample(leafTissueMap, leafTissueSampler, tissueUV);
        let fibres = clamp(tissue.y * 3.82f, 0.633f, 1.491f);
        var light = mix(1f, fibres, tissue.w * 0.736f);
        light *= 1f + centre * (0.226f + 0.191f * tip) + crossrib * 0.127f;
        let lip = smoothstep(0.461f - footprint, 0.509f + footprint, rib);
        let rim = mix(vec3f(1f), vec3f(1.073f, 0.912f, 0.627f), vec3(lip * tip));
        diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), rim * light, vec3(fine)), diffuseColor.w);
    }
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
${Shading.fade}
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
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
        let rim2 = smoothstep(0.481f, 1.014f, 0.476f * upper2 + 0.297f * (0.5f + 0.5f * align) + 0.213f * gloss2
            + 0.081f * bright);
        let indirect = outgoingLight - reflectedLight.directDiffuse;
        let grazingSkyResult = grazingSky(sky2, gap);
        let access = mix(sky2 * sky2, grazingSkyResult, 0.76f * clear);
        var warm = indirect * skyWindow(forward) * (access * vitality);
        let thin = (0.056f + 0.944f * gap) * rim2 * (0.123f + 0.877f * gloss2) * bright;
        warm += transmittedLeaf(forward) * thin;
        outgoingLight += (warm * exposure - indirect) * amber;
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        fragmentColor.w = 0.6875f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const treeBush=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.574f) {
        let reach = smoothstep(0.614f, 0.756f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    if (fragmentIn.leafUV.x >= 0f) {
        var photo = textureSampleBias(mapMap, mapSampler, fragmentIn.vMapUv, -0.701f);
        let green = smoothstep(-0.062f, 0.057f, photo.y - max(photo.x, photo.z) + 0.021f);
        let pigment = vec3f(0.846f * photo.x + 0.091f * photo.y, 0.917f * photo.y, 0.907f * photo.z
            + 0.139f * photo.y);
        photo = vec4f(mix(photo.xyz, pigment / vec3(0.931f + 0.444f * photo.y), vec3(green)), photo.w);
        diffuseColor *= photo;
    }
    diffuseColor *= fragmentIn.vColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.finishColour}
}
`

export const treeBlade=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.057f) {
        let reach = smoothstep(0.143f, 0.238f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    if (fragmentIn.leafUV.x >= 0f) {
        let p = fragmentIn.leafUV;
        let rib = abs(p.x - 0.5f);
        let footprint = max(0.001f, fwidth(p.x) + fwidth(p.y));
        let fine = 1f - smoothstep(0.041f, 0.213f, footprint);
        let tip = 1f - p.y;
        let shaft = 0.004f + 0.013f * tip;
        let centre = 1f - smoothstep(shaft * 0.43f, shaft + footprint, rib);
        let arch = p.y - rib * (0.393f - 0.147f * p.y + 0.143f * rib);
        let pair = arch * (7.28f + 1.51f * arch) + 0.216f * step(0.5f, p.x);
        let line = abs(fract(pair) - 0.5f);
        let crossrib = 1f - smoothstep(0.006f, 0.057f + footprint * 1.98f, line);
        let tissueUV = vec2f(0.078f, 0.59f) + p * vec2f(0.347f, 0.317f);
        let tissue = textureSample(leafTissueMap, leafTissueSampler, tissueUV);
        let fibres = clamp(tissue.y * 3.82f, 0.633f, 1.491f);
        var light = mix(1f, fibres, tissue.w * 0.736f);
        light *= 1f + centre * (0.226f + 0.191f * tip) + crossrib * 0.127f;
        let lip = smoothstep(0.461f - footprint, 0.509f + footprint, rib);
        let rim = mix(vec3f(1f), vec3f(1.073f, 0.912f, 0.627f), vec3(lip * tip));
        diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), rim * light, vec3(fine)), diffuseColor.w);
    }
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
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
    let floorResult = floor(fragmentIn.tissueRay.w + 0.5f);
    let form = floorResult - floor(floorResult / 16f) * 16f;
    if (fragmentIn.leafUV.x >= 0f && (form == 9f || form == 10f || form == 11f)) {
        let back = smoothstep(-0.056f, 0.749f, -dot(scene.viewMatrix[1].xyz, normal));
        var upper = diffuseColor.xyz;
        let luma = dot(upper, vec3f(0.23f, 0.65f, 0.12f));
        if (form == 11f) {
            let tip2 = smoothstep(0.572f, 0.893f, fragmentIn.tissueBase.y);
            upper *= mix(vec3f(0.843f, 0.938f, 1.053f), vec3f(1.183f, 1.138f, 0.953f), vec3(tip2));
            diffuseColor = vec4f(mix(upper, vec3f(1.113f, 1.369f, 1.106f) * luma, vec3(0.373f * back)),
                diffuseColor.w);
        } else {
            let leaf = smoothstep(-0.116f, 0.167f, (upper.y - upper.x) / (0.01f + luma));
            let felt = vec3f(1.73f, 1.798f, 1.697f) * luma;
            let lower = 0.763f * back;
            let tissue2 = mix(upper * vec3f(0.854f, 0.931f, 0.948f), felt, vec3(lower));
            diffuseColor = vec4f(mix(upper, tissue2, vec3(leaf)), diffuseColor.w);
        }
    }
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        let n = viewToWorldRotation() * normal;
        let upper2 = clamp(fragmentIn.leafLayer.y / max(fragmentIn.leafLayer.w, 1f), 0f, 1f);
        let skylight = 0.748f + 0.344f * upper2 + 0.152f * n.y;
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
    if (fragmentIn.leafUV.x >= 0f) {
        var sunWindow = smoothstep(0.013f, 0.274f, scene.sunBearing.y);
        sunWindow *= smoothstep(0.017f, 0.138f, scene.transmittedSun.y);
        let distanceM = length(fragmentIn.vViewPosition);
        let fine2 = 1f - smoothstep(74f, 158f, distanceM);
        var roof = 0.738f;
        var thick = 1f;
        var nearby = 0f;
        if (fine2 > 0.001f && sunWindow > 0.001f) {
            let path = opticalPath();
            thick = mix(1f, path.x, fine2);
            nearby = path.y;
            let carry = max(0f, fragmentIn.leafLayer.w - fragmentIn.leafLayer.y);
            let top = districtPosition() + scene.sunBearing * min(0.65f * fragmentIn.leafLayer.w,
                0.671f + carry / max(0.353f, scene.sunBearing.y));
            var test = (scene.sunClip * vec4f(top, 1f)).xyz;
            let bound = abs(test - vec3(0.5f));
            let cover = max(max(bound.x, bound.y), bound.z);
            if (cover < 0.5f) {
                test.z -= 0.000122f;
                let open = textureSampleCompareLevel(worldSunMap, worldSunSampler, test.xy, test.z);
                roof = mix(roof, open, (1f - smoothstep(0.461f, 0.5f, cover)) * fine2);
            }
        }
        let openBeam = exp(-thick);
        let age = smoothstep(4.61f, 10.62f, fragmentIn.leafLayer.w);
        let through = exp(-0.423f * thick);
        var filtered = (through - openBeam) * (0.141f + 0.859f * roof);
        let forward = max(0f, -dot(geometryViewDir, mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
                    scene.viewMatrix[2].xyz) * scene.sunBearing));
        filtered *= 0.606f + 0.863f * forward * forward;
        let spectrum = vec3f(0.775f, 0.923f, 0.539f);
        let sunThrough = diffuseColor.xyz * spectrum * filtered * scene.transmittedSun * mix(0.572f, 1f, age);
        let highSun = smoothstep(0.142f, 0.595f, scene.sunBearing.y) * sunWindow * fine2;
        let cluster = smoothstep(0.153f, 0.754f, nearby);
        let shelter = highSun * (0.305f - 0.422f * openBeam + 0.376f * cluster);
        let enclosure = (1f - through) * fine2 * sunWindow;
        outgoingLight -= reflectedLight.indirectDiffuse * vec3f(0.479f, 0.422f, 0.241f) * enclosure;
        outgoingLight -= reflectedLight.directDiffuse * shelter;
        outgoingLight += sunThrough * (sunWindow - 0.717f * shelter);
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
        var test2 = (scene.sunClip * vec4f(probe, 1f)).xyz;
        let bound2 = abs(test2 - vec3(0.5f));
        if (max(max(bound2.x, bound2.y), bound2.z) < 0.5f) {
            test2.z -= 0.000124f;
            let beam2 = textureSampleCompareLevel(worldSunMap, worldSunSampler, test2.xy, test2.z);
            gap = mix(beam2, gap, smoothstep(0.468f, 0.5f, max(max(bound2.x, bound2.y), bound2.z)));
        }
        let forward2 = leafForward(ray);
        let align = dot(branch, scene.sunVector);
        let upper3 = smoothstep(0.147f, 1.097f, offset.y);
        let clear = smoothstep(1.623f, 8.91f, height);
        let gloss2 = 0.53f + 0.47f * dot(face, scene.sunVector);
        let bright = clamp(dot(diffuseColor.xyz, vec3f(1.17f, 5.21f, 0.71f)), 0.163f, 1.26f);
        let sky2 = clamp(0.23f + 0.293f * upper3 + 0.146f * branch.y + 0.081f * face.y + 0.128f * bright
            + 0.087f * align, 0.18f, 0.841f);
        let vitality = 0.516f + 0.361f * sky2 + 0.153f * bright;
        let exposure = 0.672f + 0.328f * max(clear, gap);
        let rim2 = smoothstep(0.481f, 1.014f, 0.476f * upper3 + 0.297f * (0.5f + 0.5f * align) + 0.213f * gloss2
            + 0.081f * bright);
        let indirect = outgoingLight - reflectedLight.directDiffuse;
        let grazingSkyResult = grazingSky(sky2, gap);
        let access = mix(sky2 * sky2, grazingSkyResult, 0.76f * clear);
        var warm = indirect * skyWindow(forward2) * (access * vitality);
        let thin = (0.056f + 0.944f * gap) * rim2 * (0.123f + 0.877f * gloss2) * bright;
        warm += transmittedLeaf(forward2) * thin;
        outgoingLight += (warm * exposure - indirect) * amber;
    }
    if (fragmentIn.leafUV.x >= 0f) {
        outgoingLight = leafOvercast(outgoingLight, diffuseColor.xyz, scene.leafWetness);
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        fragmentColor.w = 0.6875f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const treeSpines=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.057f) {
        let reach = smoothstep(0.143f, 0.238f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormal}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.finishColour}
}
`

export const treeLamina=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.057f) {
        let reach = smoothstep(0.143f, 0.238f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    if (fragmentIn.leafUV.x >= 0f) {
        var photo = textureSampleBias(mapMap, mapSampler, fragmentIn.vMapUv, -0.323f);
        let green = smoothstep(-0.093f, 0.051f, photo.y - photo.x + 0.042f);
        var pigment = vec3f(0.873f * photo.x + 0.113f * photo.y, 0.884f * photo.y, 0.89f * photo.z
            + 0.194f * photo.y);
        pigment *= 1f / (0.881f + 0.678f * photo.y);
        photo = vec4f(mix(photo.xyz, pigment, vec3(green)), photo.w);
        diffuseColor *= photo;
    }
    diffuseColor *= fragmentIn.vColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
${Shading.fade}
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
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
    if (fragmentIn.leafUV.x >= 0f) {
        var sunWindow = smoothstep(0.013f, 0.274f, scene.sunBearing.y);
        sunWindow *= smoothstep(0.017f, 0.138f, scene.transmittedSun.y);
        let distanceM = length(fragmentIn.vViewPosition);
        let fine = 1f - smoothstep(74f, 158f, distanceM);
        var roof = 0.738f;
        var thick = 1f;
        var nearby = 0f;
        if (fine > 0.001f && sunWindow > 0.001f) {
            let path = opticalPath();
            thick = mix(1f, path.x, fine);
            nearby = path.y;
            let carry = max(0f, fragmentIn.leafLayer.w - fragmentIn.leafLayer.y);
            let top = districtPosition() + scene.sunBearing * min(0.65f * fragmentIn.leafLayer.w,
                0.671f + carry / max(0.353f, scene.sunBearing.y));
            var test = (scene.sunClip * vec4f(top, 1f)).xyz;
            let bound = abs(test - vec3(0.5f));
            let cover = max(max(bound.x, bound.y), bound.z);
            if (cover < 0.5f) {
                test.z -= 0.000122f;
                let open = textureSampleCompareLevel(worldSunMap, worldSunSampler, test.xy, test.z);
                roof = mix(roof, open, (1f - smoothstep(0.461f, 0.5f, cover)) * fine);
            }
        }
        let openBeam = exp(-thick);
        let age = smoothstep(4.61f, 10.62f, fragmentIn.leafLayer.w);
        let through = exp(-0.423f * thick);
        var filtered = (through - openBeam) * (0.141f + 0.859f * roof);
        let forward = max(0f, -dot(geometryViewDir, mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
                    scene.viewMatrix[2].xyz) * scene.sunBearing));
        filtered *= 0.606f + 0.863f * forward * forward;
        let spectrum = vec3f(1.037f, 1.067f, 0.483f);
        let sunThrough = diffuseColor.xyz * spectrum * filtered * scene.transmittedSun * mix(0.572f, 1f, age);
        let highSun = smoothstep(0.142f, 0.595f, scene.sunBearing.y) * sunWindow * fine;
        let cluster = smoothstep(0.153f, 0.754f, nearby);
        let shelter = highSun * (0.305f - 0.422f * openBeam + 0.376f * cluster);
        let enclosure = (1f - through) * fine * sunWindow;
        outgoingLight -= reflectedLight.indirectDiffuse * vec3f(0.479f, 0.422f, 0.241f) * enclosure;
        outgoingLight -= reflectedLight.directDiffuse * shelter;
        outgoingLight += sunThrough * (sunWindow - 0.717f * shelter);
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
        var test2 = (scene.sunClip * vec4f(probe, 1f)).xyz;
        let bound2 = abs(test2 - vec3(0.5f));
        if (max(max(bound2.x, bound2.y), bound2.z) < 0.5f) {
            test2.z -= 0.000124f;
            let beam2 = textureSampleCompareLevel(worldSunMap, worldSunSampler, test2.xy, test2.z);
            gap = mix(beam2, gap, smoothstep(0.468f, 0.5f, max(max(bound2.x, bound2.y), bound2.z)));
        }
        let forward2 = leafForward(ray);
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
        var warm = indirect * skyWindow(forward2) * (access * vitality);
        let thin = (0.056f + 0.944f * gap) * rim * (0.123f + 0.877f * gloss2) * bright;
        warm += transmittedLeaf(forward2) * thin;
        outgoingLight += (warm * exposure - indirect) * amber;
    }
    if (fragmentIn.leafUV.x >= 0f) {
        outgoingLight = leafOvercast(outgoingLight, diffuseColor.xyz, scene.leafWetness);
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        fragmentColor.w = 0.6875f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const plantBedNoRelief=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let chipAxis = mat2x2f(vec2f(0.868f, 0.496f), vec2f(-0.496f, 0.868f)) * fragmentIn.bedPosition;
    let earth = textureSample(mapMap, mapSampler, fragmentIn.bedPosition * 0.834f).xyz;
    let chips = textureSample(mulchMap, mulchSampler, chipAxis * 1.214f).xyz;
    let fine = textureSample(mulchMap, mulchSampler, vec2f(fragmentIn.bedPosition.y, -fragmentIn.bedPosition.x)
        * 2.481f).xyz;
    let turf = textureSample(bedTurfMap, bedTurfSampler, fragmentIn.bedPosition / vec2(2.1f)).xyz;
    let edge = length(fragmentIn.vMapUv);
    let rough = clamp(earth.y * 2.57f + chips.y * 1.16f + fine.y * 2.46f, 0.11f, 1f);
    let shallow = step(fragmentIn.vColor.x, fragmentIn.vColor.y);
    let scatter = clamp(rough * 0.729f + fine.y * 2.37f, 0f, 1f);
    var rootShade = 0f;
    var slab = 0f;
    var contact = mix(0.397f + 0.142f * shallow, 0.982f, smoothstep(0.264f - 0.093f * shallow,
            0.901f - 0.201f * shallow, edge + 0.054f * rough));
    if (scene.focusPatch.z > 0f) {
        let uv = (fragmentIn.bedPosition - scene.focusPatch.xy) * scene.focusPatch.z;
        let reach = 1f - smoothstep(10.5f, 18.5f, length(fragmentIn.vViewPosition));
        let fade = reach * (1f - smoothstep(0.337f, 0.466f, max(abs(uv.x), abs(uv.y))));
        if (fade > 0.0001f) {
            let layer = textureSample(rootMaskMap, rootMaskSampler, uv + vec2(0.5f));
            slab = fade * smoothstep(0.217f, 0.614f, max(layer.x, layer.y));
            if (shallow < 0.5f && fragmentIn.vColor.y > 0.837f * fragmentIn.vColor.x) {
                rootShade = 2f * (1f - layer.w) * smoothstep(0.48f, 0.524f, layer.w) * fade;
                contact = mix(contact, 0.848f + 0.159f * smoothstep(0.179f, 0.879f, edge), fade);
            }
        }
    }
    var rim = mix(0.761f + 0.218f * rough, 0.629f + 0.353f * scatter, shallow);
    rim = mix(rim, 0.817f + 0.138f * scatter, slab);
    if (edge > rim) {
        discard;
    }
    let broken = clamp(0.401f + 2.21f * chips.y + 1.037f * fine.y, 0.361f, 1f);
    let close = 1f - smoothstep(0.342f, 0.815f, edge);
    let exposed = clamp(0.089f + 0.689f * close + 0.362f * shallow + 0.203f * slab, 0f, 1f);
    var soil = mix(earth * vec3f(0.812f, 0.812f, 0.774f), chips * vec3f(0.94f, 0.83f, 0.794f), vec3(exposed));
    soil *= clamp(0.764f + 2.531f * fine.y, 0.729f, 1.264f);
    let damp = 1f - smoothstep(0.046f, 0.174f, earth.y + 0.328f * chips.y);
    soil *= mix(vec3f(1.026f, 0.988f, 0.978f), vec3f(0.739f, 0.79f, 0.817f), vec3(damp));
    var pigment = mix(vec3f(0.078f, 0.243f, 0.063f), vec3f(0.157f, 0.264f, 0.069f), vec3(fragmentIn.bedSeason.x));
    pigment.x *= 1f + 0.338f * fragmentIn.bedSeason.y;
    let lawn = turf * pigment * (0.694f + 0.394f * broken);
    let bare = edge + (0.146f + 0.164f * shallow) * (0.557f - scatter);
    let blend = (1f - slab) * smoothstep(0.526f - 0.117f * shallow, 0.766f + 0.154f * rough - 0.147f * shallow,
        bare);
    diffuseColor = vec4f(diffuseColor.xyz * (mix(soil, lawn, vec3(blend)) * contact), diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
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
    outgoingLight = max(vec3f(0f), outgoingLight - reflectedLight.indirectDiffuse * (0.763f * rootShade));
    fragmentColor = vec4f(outgoingLight, 1f);
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const canopyTreeWood0=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let atlas = fragmentIn.vMapUv;
    let du = dpdx(atlas);
    let dv = dpdy(atlas);
    let rangeM = length(fragmentIn.vViewPosition);
    let plated = scene.barkType.x + scene.barkType.y;
    let ridged = scene.barkType.z + scene.barkType.w;
    let grainStrength = 1f - 0.52f * plated + 0.19f * ridged;
    let cavity = 1f;
    var peelHeight = 0f;
    let planeWood = scene.barkType.x > 0.5f;
    let projected = scene.barkType.z < 0.5f;
    var planeBlend = vec3f(0f);
    var faceAxis = (vec4f(fragmentIn.vNormal, 0f) * scene.viewMatrix).xyz;
    faceAxis *= inverseSqrt(max(0.000001f, dot(faceAxis, faceAxis)));
    let fineWood = 1f - smoothstep(4.36f, 12.76f, rangeM);
    let pockets = 0f;
    var fibreNormal = vec3f(0f);
    let grainScale = select(vec3f(0.826f, 0.467f, 0.826f), vec3f(0.612f, 0.489f, 0.612f), vec3(planeWood));
    var grainPoint = fragmentIn.barkPoint.xyz * grainScale;
    grainPoint.y += 0.041f * sin(2.31f * grainPoint.x + 1.67f * grainPoint.z);
    let grainDx = dpdx(grainPoint);
    let grainDy = dpdy(grainPoint);
    let u = grainPoint.zy;
    let v = grainPoint.xz;
    let w = grainPoint.xy;
    if (projected) {
        let worldFace = faceAxis;
        planeBlend = worldFace * worldFace;
        planeBlend *= planeBlend;
        planeBlend /= vec3(max(0.00001f, dot(planeBlend, vec3f(1f))));
    }
    var wood: vec3f;
    if (projected) {
        wood = textureSampleGrad(mapMap, mapSampler, u, grainDx.zy, grainDy.zy).xyz * planeBlend.x
            + textureSampleGrad(mapMap, mapSampler, v, grainDx.xz, grainDy.xz).xyz * planeBlend.y
            + textureSampleGrad(mapMap, mapSampler, w, grainDx.xy, grainDy.xy).xyz * planeBlend.z;
    } else {
        wood = textureSampleGrad(mapMap, mapSampler, atlas, du, dv).xyz;
    }
    let scaly = 1f - smoothstep(19f, 42f, rangeM);
    var flakes = 0.5f;
    if (projected && fineWood > 0.001f) {
        let scale = vec3f(4.79f, 3.58f, 4.79f);
        let pt = grainPoint * scale + vec3f(0.723f, 0.324f, 0.188f);
        let gx = grainDx * scale;
        let gy = grainDy * scale;
        let a = textureSampleGrad(normalMapTexture, normalMapSampler, pt.zy, gx.zy, gy.zy).xy * 2f - vec2(1f);
        let b = textureSampleGrad(normalMapTexture, normalMapSampler, pt.xz, gx.xz, gy.xz).xy * 2f - vec2(1f);
        let d = textureSampleGrad(normalMapTexture, normalMapSampler, pt.xy, gx.xy, gy.xy).xy * 2f - vec2(1f);
        fibreNormal = (vec3f(0f, a.y, a.x) * planeBlend.x + vec3f(b.x, 0f, b.y) * planeBlend.y + vec3f(d,
                0f) * planeBlend.z) * fineWood;
        flakes = clamp(0.526f + dot(fibreNormal, vec3f(0.38f, 0.87f, 0.25f)), 0f, 1f);
    }
    let fineScale = vec2f(2f, 0.89f);
    let grain = textureSampleGrad(mapMap, mapSampler, atlas * fineScale + vec2f(0.29f, 0.163f), du * fineScale,
        dv * fineScale).y;
    let fracture = smoothstep(0.014f, 0.092f, grain * 0.734f + wood.y * 0.517f);
    wood *= mix(0.679f, 1.163f, fracture);
    if (plated > 0.5f || scaly > 0.001f) {
        let p = fragmentIn.barkPoint.xyz * select(vec3f(4.181f, 3.311f, 4.181f), vec3f(5.713f, 5.176f, 5.713f),
            vec3(planeWood));
        let grainA = cellsAt(p);
        let grainB = cellsAt(p * 2.734f);
        let grainC = cellsAt(p * 6.311f);
        let cells = grainA * 0.563f + grainB * 0.246f + grainC * 0.118f + cellsAt(p * 15.73f) * 0.073f;
        let blur = select(0.024f, 0.015f, planeWood) + 0.083f * (1f - scaly);
        let threshold = 0.543f + 0.054f * scene.barkType.y;
        let newGrowth = smoothstep(threshold - blur, threshold + blur, cells);
        let oldGrowth = smoothstep(0.396f - blur, 0.396f + blur, cells);
        if (plated > 0.5f) {
            let outer = mix(vec3f(0.064f, 0.069f, 0.059f), vec3f(0.104f, 0.128f, 0.176f), vec3(scene.barkType.y));
            let middle = mix(vec3f(0.116f, 0.127f, 0.098f), vec3f(0.131f, 0.161f, 0.213f),
                vec3(scene.barkType.y));
            let inner = mix(vec3f(0.226f, 0.213f, 0.159f), vec3f(0.116f, 0.054f, 0.038f), vec3(scene.barkType.y));
            let plates = mix(mix(outer, middle, vec3(oldGrowth)), inner, vec3(newGrowth));
            let lip = 1f - smoothstep(0.001f, 0.027f, abs(cells - threshold + 0.007f));
            peelHeight = (0.000846f * lip - 0.00137f * newGrowth) * scaly;
            if (planeWood) {
                var intact = wood * mix(vec3f(0.632f, 0.843f, 0.819f), vec3f(1.106f, 1.244f, 1.172f),
                    vec3(oldGrowth));
                let lime = smoothstep(0.581f, 0.713f, grainB * 0.564f + grainC * 0.307f + grainA * 0.129f
                    + 0.03f * flakes);
                intact = mix(intact, vec3f(0.152f, 0.17f, 0.147f), vec3(0.49f * lime * scaly));
                wood = mix(intact, vec3f(0.239f, 0.223f, 0.157f) + intact * 0.316f, vec3(0.655f * newGrowth));
                wood *= mix(vec3f(0.948f, 0.959f, 0.893f), vec3f(1.061f, 1.043f, 0.957f), vec3(newGrowth));
                fibreNormal *= 1f - 0.625f * newGrowth;
            } else {
                wood = mix(wood, plates * (0.734f + 0.371f * fracture), vec3(0.739f));
            }
            wood *= 1f - 0.186f * lip * scaly;
        } else {
            let colony = smoothstep(0.608f, 0.699f, cells + 0.273f * grain) * scaly;
            wood *= mix(vec3f(0.747f, 0.83f, 0.776f), vec3f(1.164f, 1.174f, 1.131f), vec3(oldGrowth));
            wood = mix(wood, vec3f(0.163f, 0.179f, 0.167f), vec3(0.69f * colony));
        }
        let base = 1f - smoothstep(0.028f, 1.732f, fragmentIn.barkPoint.w);
        let patchy = cellsAt(p * 0.416f) + 0.338f * grainB + 0.184f * grainC + 0.201f * base;
        let velvet = smoothstep(0.973f, 1.279f, patchy) * scaly * (1f - 0.734f * scene.barkType.y);
        let mossScale = select(vec2f(0.761f), vec2f(1f, 0.761f), vec2(projected));
        let damp = textureSampleGrad(mossMapTexture, mossMapSampler, atlas * mossScale, du * mossScale,
            dv * mossScale).xyz;
        wood = mix(wood, damp * vec3f(0.486f, 0.708f, 0.489f), vec3(velvet * 0.622f));
        wood *= 1f - base * scaly * 0.241f;
    }
    if (ridged > 0.5f) {
        wood *= mix(vec3f(0.731f, 0.828f, 0.911f), vec3f(1.083f, 0.869f, 0.741f), vec3(scene.barkType.w));
        wood *= 0.733f + 0.357f * fracture;
    }
    if (planeWood) {
        wood *= vec3f(0.527f, 0.591f, 0.593f);
    }
    let oldBark = 1f - smoothstep(0.053f, 0.216f, wood.y);
    wood *= 1f + fineWood * (flakes - 0.526f) * (0.272f + 0.317f * oldBark);
    wood *= 1f - 0.294f * pockets;
    diffuseColor = vec4f(diffuseColor.xyz * (wood * cavity), diffuseColor.w);
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
    var normal = normalize(fragmentIn.vNormal);
    normal *= faceDirection;
    var tbn = getTangentFrame(-fragmentIn.vViewPosition, normal, fragmentIn.vNormalMapUv);
    tbn[0] *= faceDirection;
    tbn[1] *= faceDirection;
    let nonPerturbedNormal = normal;
    if (projected) {
        let nx = textureSampleGrad(normalMapTexture, normalMapSampler, u, grainDx.zy, grainDy.zy).xy * 2f
            - vec2(1f);
        let ny = textureSampleGrad(normalMapTexture, normalMapSampler, v, grainDx.xz, grainDy.xz).xy * 2f
            - vec2(1f);
        let nz = textureSampleGrad(normalMapTexture, normalMapSampler, w, grainDx.xy, grainDy.xy).xy * 2f
            - vec2(1f);
        var detail = vec3f(0f, nx.y, nx.x) * planeBlend.x + vec3f(ny.x, 0f, ny.y) * planeBlend.y + vec3f(nz,
            0f) * planeBlend.z;
        detail = detail * select(1.142f, 0.983f, planeWood) + fibreNormal * 0.552f;
        detail -= faceAxis * dot(detail, faceAxis);
        normal = normalize(normal + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
                scene.viewMatrix[2].xyz) * detail);
    } else {
        var mapN = textureSampleGrad(normalMapTexture, normalMapSampler, atlas, du, dv).xyz * 2f - vec3(1f);
        mapN = vec3f(mapN.xy * (scene.normalScale * grainStrength), mapN.z);
        normal = normalize(tbn * mapN);
    }
    if (plated > 0.5f) {
        normal = grainSlope(normal, -fragmentIn.vViewPosition, peelHeight, 2.251f);
    }
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormalLawn}
${Shading.directionalSun}
    RE_Direct_Lambert(directLight, geometryNormal, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
${Shading.distanceFade}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    if (scene.woodWet > 0.006f) {
        let eye = normalize(fragmentIn.vViewPosition);
        let ray = reflect(-eye, normal);
        let world = viewToWorldRotation() * ray;
        let energy = vec3(1f) / max(vec3f(0.019f), diffuseColor.xyz);
        let sky = reflectedLight.indirectDiffuse * energy;
        let beam2 = reflectedLight.directDiffuse * energy;
        let pale = dot(diffuseColor.xyz, vec3f(0.28f, 0.59f, 0.13f));
        let soak = scene.woodWet * (0.83f + 0.17f * smoothstep(0.03f, 0.676f, scene.woodWet));
        let film = soak * smoothstep(0.05f, 0.58f, scene.woodWet + 0.24f * pale);
        let gloss2 = 1f - clamp(dot(eye, normal), 0f, 1f);
        let fresnel = 0.018f + 0.204f * gloss2 * gloss2 * gloss2 * gloss2;
        let cloud = smoothstep(-0.214f, 0.825f, world.y);
        let sun = pow(max(0f, dot(world, scene.woodAxis)), 21f);
        let relief = smoothstep(0.036f, 0.127f, pale);
        let reflected = sky * mix(0.173f, 1.617f, cloud) + beam2 * (6.614f * sun);
        outgoingLight *= 1f - soak * (0.281f - 0.107f * relief);
        outgoingLight += reflected * fresnel * film * (0.396f + 0.544f * relief);
    }
    let shelter = 1f - smoothstep(0.008f, 0.13f, outgoingLight.x);
    var scatter = vec3f(0.014f, 0.011f, 0.005f);
    if (scene.woodAxis.y > -0.061f && rangeM < 24f) {
        let luma = vec3f(0.24f, 0.66f, 0.1f);
        let sky2 = dot(reflectedLight.indirectDiffuse, luma) / max(0.02f, dot(diffuseColor.xyz, luma));
        let screened = 1f - smoothstep(0.038f, 0.265f, sky2);
        let low = 1f - smoothstep(0.284f, 4.27f, fragmentIn.barkPoint.w);
        let horizon = dot(normal, scene.viewMatrix[1].xyz);
        let facing = clamp(0.882f + 0.447f * horizon, 0.43f, 1.29f);
        let reflected2 = mix(vec3f(0.029f, 0.036f, 0.042f), vec3f(0.058f, 0.069f, 0.055f), vec3(low));
        let day = smoothstep(-0.061f, 0.137f, scene.woodAxis.y) / max(1.12f, dot(scene.woodBounce, luma));
        scatter += reflected2 * (facing * screened * day * (1f - smoothstep(8f, 24f, rangeM)));
    }
    let openSky = clamp(0.5f + 0.5f * dot(normal, scene.viewMatrix[1].xyz), 0f, 1f);
    let diffuseSky = smoothstep(-0.09f, 0.21f, scene.woodAxis.y) * fineWood;
    outgoingLight += diffuseColor.xyz * scatter * scene.woodBounce * shelter;
    outgoingLight += reflectedLight.indirectDiffuse * diffuseSky * (mix(vec3f(-0.176f, -0.164f, -0.149f),
            vec3f(0.223f, 0.286f, 0.354f), vec3(openSky)) - vec3(0.347f * pockets));
    fragmentColor = vec4f(outgoingLight, 1f);
    if (scene.curveNight > 0.001f) {
        let n = mix(nonPerturbedNormal, normal, vec3(0.381f));
        let axis = viewToWorldRotation() * n;
        let arc = axis.x / max(0.0001f, abs(axis.x) + abs(axis.z));
        var phase: f32;
        if (axis.z >= 0f) {
            phase = 1f + arc;
        } else {
            phase = 3f - arc;
        }
        fragmentColor.w = (1808f + 36f * phase) / 2048f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const treeBushBladeNoRelief=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.057f) {
        let reach = smoothstep(0.143f, 0.238f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    if (fragmentIn.leafUV.x >= 0f) {
        let p = fragmentIn.leafUV;
        let rib = abs(p.x - 0.5f);
        let footprint = max(0.001f, fwidth(p.x) + fwidth(p.y));
        let fine = 1f - smoothstep(0.041f, 0.213f, footprint);
        let tip = 1f - p.y;
        let shaft = 0.004f + 0.013f * tip;
        let centre = 1f - smoothstep(shaft * 0.43f, shaft + footprint, rib);
        let arch = p.y - rib * (0.393f - 0.147f * p.y + 0.143f * rib);
        let pair = arch * (7.28f + 1.51f * arch) + 0.216f * step(0.5f, p.x);
        let line = abs(fract(pair) - 0.5f);
        let crossrib = 1f - smoothstep(0.006f, 0.057f + footprint * 1.98f, line);
        let tissueUV = vec2f(0.667f, 0.21f) + vec2f(0.082f, -0.043f) * p.y + vec2f(0.021f, 0.07f) * (p.x - 0.5f);
        let tissue = textureSample(leafTissueMap, leafTissueSampler, tissueUV);
        let fibres = clamp(tissue.y * 7.31f, 0.633f, 1.491f);
        var light = mix(1f, fibres, tissue.w * 0.736f);
        light *= 1f + centre * (0.226f + 0.191f * tip) + crossrib * 0.127f;
        let lip = smoothstep(0.461f - footprint, 0.509f + footprint, rib);
        let rim = mix(vec3f(1f), vec3f(1.073f, 0.912f, 0.627f), vec3(lip * tip));
        diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), rim * light, vec3(fine)), diffuseColor.w);
    }
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
${Shading.fade}
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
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
        let rim2 = smoothstep(0.481f, 1.014f, 0.476f * upper2 + 0.297f * (0.5f + 0.5f * align) + 0.213f * gloss2
            + 0.081f * bright);
        let indirect = outgoingLight - reflectedLight.directDiffuse;
        let grazingSkyResult = grazingSky(sky2, gap);
        let access = mix(sky2 * sky2, grazingSkyResult, 0.76f * clear);
        var warm = indirect * skyWindow(forward) * (access * vitality);
        let thin = (0.056f + 0.944f * gap) * rim2 * (0.123f + 0.877f * gloss2) * bright;
        warm += transmittedLeaf(forward) * thin;
        outgoingLight += (warm * exposure - indirect) * amber;
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        fragmentColor.w = 0.6875f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const treeBladeNoRelief=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.057f) {
        let reach = smoothstep(0.143f, 0.238f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    if (fragmentIn.leafUV.x >= 0f) {
        let p = fragmentIn.leafUV;
        let rib = abs(p.x - 0.5f);
        let footprint = max(0.001f, fwidth(p.x) + fwidth(p.y));
        let fine = 1f - smoothstep(0.041f, 0.213f, footprint);
        let tip = 1f - p.y;
        let shaft = 0.004f + 0.013f * tip;
        let centre = 1f - smoothstep(shaft * 0.43f, shaft + footprint, rib);
        let arch = p.y - rib * (0.393f - 0.147f * p.y + 0.143f * rib);
        let pair = arch * (7.28f + 1.51f * arch) + 0.216f * step(0.5f, p.x);
        let line = abs(fract(pair) - 0.5f);
        let crossrib = 1f - smoothstep(0.006f, 0.057f + footprint * 1.98f, line);
        let tissueUV = vec2f(0.667f, 0.21f) + vec2f(0.082f, -0.043f) * p.y + vec2f(0.021f, 0.07f) * (p.x - 0.5f);
        let tissue = textureSample(leafTissueMap, leafTissueSampler, tissueUV);
        let fibres = clamp(tissue.y * 7.31f, 0.633f, 1.491f);
        var light = mix(1f, fibres, tissue.w * 0.736f);
        light *= 1f + centre * (0.226f + 0.191f * tip) + crossrib * 0.127f;
        let lip = smoothstep(0.461f - footprint, 0.509f + footprint, rib);
        let rim = mix(vec3f(1f), vec3f(1.073f, 0.912f, 0.627f), vec3(lip * tip));
        diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), rim * light, vec3(fine)), diffuseColor.w);
    }
    diffuseColor *= fragmentIn.vColor;
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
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
    let floorResult = floor(fragmentIn.tissueRay.w + 0.5f);
    let form = floorResult - floor(floorResult / 16f) * 16f;
    if (fragmentIn.leafUV.x >= 0f && (form == 9f || form == 10f || form == 11f)) {
        let back = smoothstep(-0.056f, 0.749f, -dot(scene.viewMatrix[1].xyz, normal));
        var upper = diffuseColor.xyz;
        let luma = dot(upper, vec3f(0.23f, 0.65f, 0.12f));
        if (form == 11f) {
            let tip2 = smoothstep(0.572f, 0.893f, fragmentIn.tissueBase.y);
            upper *= mix(vec3f(0.843f, 0.938f, 1.053f), vec3f(1.183f, 1.138f, 0.953f), vec3(tip2));
            diffuseColor = vec4f(mix(upper, vec3f(1.113f, 1.369f, 1.106f) * luma, vec3(0.373f * back)),
                diffuseColor.w);
        } else {
            let leaf = smoothstep(-0.116f, 0.167f, (upper.y - upper.x) / (0.01f + luma));
            let felt = vec3f(1.73f, 1.798f, 1.697f) * luma;
            let lower = 0.763f * back;
            let tissue2 = mix(upper * vec3f(0.854f, 0.931f, 0.948f), felt, vec3(lower));
            diffuseColor = vec4f(mix(upper, tissue2, vec3(leaf)), diffuseColor.w);
        }
    }
    let material = LambertMaterial(diffuseColor.xyz, specularStrength);
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
    var outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        let n = viewToWorldRotation() * normal;
        let upper2 = clamp(fragmentIn.leafLayer.y / max(fragmentIn.leafLayer.w, 1f), 0f, 1f);
        let skylight = 0.748f + 0.344f * upper2 + 0.152f * n.y;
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
    if (fragmentIn.leafUV.x >= 0f) {
        var sunWindow = smoothstep(0.013f, 0.274f, scene.sunBearing.y);
        sunWindow *= smoothstep(0.017f, 0.138f, scene.transmittedSun.y);
        let distanceM = length(fragmentIn.vViewPosition);
        let fine2 = 1f - smoothstep(74f, 158f, distanceM);
        var roof = 0.738f;
        var thick = 1f;
        var nearby = 0f;
        if (fine2 > 0.001f && sunWindow > 0.001f) {
            let path = opticalPath();
            thick = mix(1f, path.x, fine2);
            nearby = path.y;
            let carry = max(0f, fragmentIn.leafLayer.w - fragmentIn.leafLayer.y);
            let top = districtPosition() + scene.sunBearing * min(0.65f * fragmentIn.leafLayer.w,
                0.671f + carry / max(0.353f, scene.sunBearing.y));
            var test = (scene.sunClip * vec4f(top, 1f)).xyz;
            let bound = abs(test - vec3(0.5f));
            let cover = max(max(bound.x, bound.y), bound.z);
            if (cover < 0.5f) {
                test.z -= 0.000122f;
                let open = textureSampleCompareLevel(worldSunMap, worldSunSampler, test.xy, test.z);
                roof = mix(roof, open, (1f - smoothstep(0.461f, 0.5f, cover)) * fine2);
            }
        }
        let openBeam = exp(-thick);
        let age = smoothstep(4.61f, 10.62f, fragmentIn.leafLayer.w);
        let through = exp(-0.423f * thick);
        var filtered = (through - openBeam) * (0.141f + 0.859f * roof);
        let forward = max(0f, -dot(geometryViewDir, mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
                    scene.viewMatrix[2].xyz) * scene.sunBearing));
        filtered *= 0.606f + 0.863f * forward * forward;
        let spectrum = vec3f(0.775f, 0.923f, 0.539f);
        let sunThrough = diffuseColor.xyz * spectrum * filtered * scene.transmittedSun * mix(0.572f, 1f, age);
        let highSun = smoothstep(0.142f, 0.595f, scene.sunBearing.y) * sunWindow * fine2;
        let cluster = smoothstep(0.153f, 0.754f, nearby);
        let shelter = highSun * (0.305f - 0.422f * openBeam + 0.376f * cluster);
        let enclosure = (1f - through) * fine2 * sunWindow;
        outgoingLight -= reflectedLight.indirectDiffuse * vec3f(0.479f, 0.422f, 0.241f) * enclosure;
        outgoingLight -= reflectedLight.directDiffuse * shelter;
        outgoingLight += sunThrough * (sunWindow - 0.717f * shelter);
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
        var test2 = (scene.sunClip * vec4f(probe, 1f)).xyz;
        let bound2 = abs(test2 - vec3(0.5f));
        if (max(max(bound2.x, bound2.y), bound2.z) < 0.5f) {
            test2.z -= 0.000124f;
            let beam2 = textureSampleCompareLevel(worldSunMap, worldSunSampler, test2.xy, test2.z);
            gap = mix(beam2, gap, smoothstep(0.468f, 0.5f, max(max(bound2.x, bound2.y), bound2.z)));
        }
        let forward2 = leafForward(ray);
        let align = dot(branch, scene.sunVector);
        let upper3 = smoothstep(0.147f, 1.097f, offset.y);
        let clear = smoothstep(1.623f, 8.91f, height);
        let gloss2 = 0.53f + 0.47f * dot(face, scene.sunVector);
        let bright = clamp(dot(diffuseColor.xyz, vec3f(1.17f, 5.21f, 0.71f)), 0.163f, 1.26f);
        let sky2 = clamp(0.23f + 0.293f * upper3 + 0.146f * branch.y + 0.081f * face.y + 0.128f * bright
            + 0.087f * align, 0.18f, 0.841f);
        let vitality = 0.516f + 0.361f * sky2 + 0.153f * bright;
        let exposure = 0.672f + 0.328f * max(clear, gap);
        let rim2 = smoothstep(0.481f, 1.014f, 0.476f * upper3 + 0.297f * (0.5f + 0.5f * align) + 0.213f * gloss2
            + 0.081f * bright);
        let indirect = outgoingLight - reflectedLight.directDiffuse;
        let grazingSkyResult = grazingSky(sky2, gap);
        let access = mix(sky2 * sky2, grazingSkyResult, 0.76f * clear);
        var warm = indirect * skyWindow(forward2) * (access * vitality);
        let thin = (0.056f + 0.944f * gap) * rim2 * (0.123f + 0.877f * gloss2) * bright;
        warm += transmittedLeaf(forward2) * thin;
        outgoingLight += (warm * exposure - indirect) * amber;
    }
    if (fragmentIn.leafUV.x >= 0f) {
        outgoingLight = leafOvercast(outgoingLight, diffuseColor.xyz, scene.leafWetness);
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        fragmentColor.w = 0.6875f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`

export const treeLaminaNoRelief=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    fragmentIn = stageData;
    var diffuseColor = vec4f(scene.diffuse, scene.opacity);
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) < 0.057f) {
        let reach = smoothstep(0.143f, 0.238f, length(fragmentIn.vViewPosition));
        let noise = fract(52.982918f * fract(dot(floor(fragmentIn.position.xy), vec2f(0.06711056f, 0.00583715f)))
            + fragmentIn.foliagePhase);
        if (reach < noise) {
            discard;
        }
    }
    if (fragmentIn.foliageLevel.x >= 0.9999f || fragmentIn.foliageLevel.y <= 0.0001f) {
        discard;
    }
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        let transition = canopyRank();
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    if (fragmentIn.leafUV.x >= 0f) {
        let p = fragmentIn.leafUV;
        let rib = abs(p.x - 0.5f);
        let footprint = max(0.001f, fwidth(p.x) + fwidth(p.y));
        let fine = 1f - smoothstep(0.041f, 0.213f, footprint);
        let tip = 1f - p.y;
        let shaft = 0.004f + 0.013f * tip;
        let centre = 1f - smoothstep(shaft * 0.43f, shaft + footprint, rib);
        let arch = p.y - rib * (0.393f - 0.147f * p.y + 0.143f * rib);
        let pair = arch * (7.28f + 1.51f * arch) + 0.216f * step(0.5f, p.x);
        let line = abs(fract(pair) - 0.5f);
        let crossrib = 1f - smoothstep(0.006f, 0.057f + footprint * 1.98f, line);
        let tissueUV = vec2f(0.667f, 0.21f) + vec2f(0.082f, -0.043f) * p.y + vec2f(0.021f, 0.07f) * (p.x - 0.5f);
        let tissue = textureSample(leafTissueMap, leafTissueSampler, tissueUV);
        let fibres = clamp(tissue.y * 7.31f, 0.633f, 1.491f);
        var light = mix(1f, fibres, tissue.w * 0.736f);
        light *= 1f + centre * (0.226f + 0.191f * tip) + crossrib * 0.127f;
        let lip = smoothstep(0.461f - footprint, 0.509f + footprint, rib);
        let rim = mix(vec3f(1f), vec3f(1.073f, 0.912f, 0.627f), vec3(lip * tip));
        diffuseColor = vec4f(diffuseColor.xyz * mix(vec3f(1f), rim * light, vec3(fine)), diffuseColor.w);
    }
    diffuseColor *= fragmentIn.vColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let specularStrength = 1f;
    let faceDirection = select(-1f, 1f, fragmentIn.frontFacing);
${Shading.basis}
${Shading.fade}
${Shading.safeNormalLawn}
${Shading.eyeDirection}
${Shading.directionalSunTreeBush}
    RE_Direct_Lambert(directLight, geometryNormal, geometryViewDir, material, &reflectedLight);
${Shading.diffuseSky}
${Shading.localIrradiance}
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
    if (fragmentIn.leafUV.x >= 0f) {
        var sunWindow = smoothstep(0.013f, 0.274f, scene.sunBearing.y);
        sunWindow *= smoothstep(0.017f, 0.138f, scene.transmittedSun.y);
        let distanceM = length(fragmentIn.vViewPosition);
        let fine2 = 1f - smoothstep(74f, 158f, distanceM);
        var roof = 0.738f;
        var thick = 1f;
        var nearby = 0f;
        if (fine2 > 0.001f && sunWindow > 0.001f) {
            let path = opticalPath();
            thick = mix(1f, path.x, fine2);
            nearby = path.y;
            let carry = max(0f, fragmentIn.leafLayer.w - fragmentIn.leafLayer.y);
            let top = districtPosition() + scene.sunBearing * min(0.65f * fragmentIn.leafLayer.w,
                0.671f + carry / max(0.353f, scene.sunBearing.y));
            var test = (scene.sunClip * vec4f(top, 1f)).xyz;
            let bound = abs(test - vec3(0.5f));
            let cover = max(max(bound.x, bound.y), bound.z);
            if (cover < 0.5f) {
                test.z -= 0.000122f;
                let open = textureSampleCompareLevel(worldSunMap, worldSunSampler, test.xy, test.z);
                roof = mix(roof, open, (1f - smoothstep(0.461f, 0.5f, cover)) * fine2);
            }
        }
        let openBeam = exp(-thick);
        let age = smoothstep(4.61f, 10.62f, fragmentIn.leafLayer.w);
        let through = exp(-0.423f * thick);
        var filtered = (through - openBeam) * (0.141f + 0.859f * roof);
        let forward = max(0f, -dot(geometryViewDir, mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
                    scene.viewMatrix[2].xyz) * scene.sunBearing));
        filtered *= 0.606f + 0.863f * forward * forward;
        let spectrum = vec3f(1.037f, 1.067f, 0.483f);
        let sunThrough = diffuseColor.xyz * spectrum * filtered * scene.transmittedSun * mix(0.572f, 1f, age);
        let highSun = smoothstep(0.142f, 0.595f, scene.sunBearing.y) * sunWindow * fine2;
        let cluster = smoothstep(0.153f, 0.754f, nearby);
        let shelter = highSun * (0.305f - 0.422f * openBeam + 0.376f * cluster);
        let enclosure = (1f - through) * fine2 * sunWindow;
        outgoingLight -= reflectedLight.indirectDiffuse * vec3f(0.479f, 0.422f, 0.241f) * enclosure;
        outgoingLight -= reflectedLight.directDiffuse * shelter;
        outgoingLight += sunThrough * (sunWindow - 0.717f * shelter);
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
        var test2 = (scene.sunClip * vec4f(probe, 1f)).xyz;
        let bound2 = abs(test2 - vec3(0.5f));
        if (max(max(bound2.x, bound2.y), bound2.z) < 0.5f) {
            test2.z -= 0.000124f;
            let beam2 = textureSampleCompareLevel(worldSunMap, worldSunSampler, test2.xy, test2.z);
            gap = mix(beam2, gap, smoothstep(0.468f, 0.5f, max(max(bound2.x, bound2.y), bound2.z)));
        }
        let forward2 = leafForward(ray);
        let align = dot(branch, scene.sunVector);
        let upper2 = smoothstep(0.147f, 1.097f, offset.y);
        let clear = smoothstep(1.623f, 8.91f, height);
        let gloss2 = 0.53f + 0.47f * dot(face, scene.sunVector);
        let bright = clamp(dot(diffuseColor.xyz, vec3f(1.17f, 5.21f, 0.71f)), 0.163f, 1.26f);
        let sky2 = clamp(0.23f + 0.293f * upper2 + 0.146f * branch.y + 0.081f * face.y + 0.128f * bright
            + 0.087f * align, 0.18f, 0.841f);
        let vitality = 0.516f + 0.361f * sky2 + 0.153f * bright;
        let exposure = 0.672f + 0.328f * max(clear, gap);
        let rim2 = smoothstep(0.481f, 1.014f, 0.476f * upper2 + 0.297f * (0.5f + 0.5f * align) + 0.213f * gloss2
            + 0.081f * bright);
        let indirect = outgoingLight - reflectedLight.directDiffuse;
        let grazingSkyResult = grazingSky(sky2, gap);
        let access = mix(sky2 * sky2, grazingSkyResult, 0.76f * clear);
        var warm = indirect * skyWindow(forward2) * (access * vitality);
        let thin = (0.056f + 0.944f * gap) * rim2 * (0.123f + 0.877f * gloss2) * bright;
        warm += transmittedLeaf(forward2) * thin;
        outgoingLight += (warm * exposure - indirect) * amber;
    }
    if (fragmentIn.leafUV.x >= 0f) {
        outgoingLight = leafOvercast(outgoingLight, diffuseColor.xyz, scene.leafWetness);
    }
    fragmentColor = vec4f(outgoingLight, 1f);
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        fragmentColor.w = 0.6875f;
    }
    fragmentColor = linearToOutputTexel(fragmentColor);
    return fragmentColor;
}
`
