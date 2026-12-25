export const transformNormalByInverseViewMatrix=`
fn transformNormalByInverseViewMatrix(normal: vec3f, viewMatrix: mat4x4f) -> vec3f {
    return normalize((vec4f(normal, 0f) * viewMatrix).xyz);
}
`

export const viewToWorldRotation=`
fn viewToWorldRotation() -> mat3x3f {
    return transpose(mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz, scene.viewMatrix[2].xyz));
}
`

export const linearTransferOETF=`
fn LinearTransferOETF(value: vec4f) -> vec4f {
    return value;
}
`

export const linearToOutputTexel=`
fn linearToOutputTexel(value: vec4f) -> vec4f {
    return LinearTransferOETF(vec4f((mat3x3f(vec3f(1f, 0f, -0f), vec3f(-0f, 1f, -0f), vec3f(-0f, 0f, 1f))
                * value.xyz), value.w));
}
`

export const gatherBox=`
fn gatherBox(grid: vec4f, p: vec3f, normal: vec3f, cells: vec3f, base: f32, amount: ptr<function, f32>) -> vec4f {
    let u = (p - grid.xyz) * grid.w;
    let edge = min(u, cells - u);
    (*amount) = smoothstep(1f, 8.5f, min(edge.z, min(edge.x, edge.y)));
    if (*amount < 0.0001f) {
        return vec4f(0f);
    }
    let offset = normal * 0.836f;
    var uv = clamp(u + offset, vec3f(0.5f), cells - vec3(0.5f)) / cells;
    uv.z = base + uv.z * 0.25f;
    let incoming = textureSample(cityLightMap, cityLightSampler, uv);
    let harmonic = textureSample(cityLightMap, cityLightSampler, uv + vec3f(0f, 0f, 0.25f));
    let lobe = harmonic.xyz * 2.007874f - vec3(1f);
    let cosine = dot(lobe, normal);
    let rgb = incoming.xyz * incoming.xyz * (1.69f * max(0.154f, 1f + 2f * cosine));
    let strength = dot(rgb, vec3f(0.24f, 0.66f, 0.1f));
    let bounced = mix(vec3(strength), rgb, vec3(0.789f)) * 1.21f + vec3f(0.014f, 0.013f, 0.012f);
    return vec4f(bounced, harmonic.w);
}
`

export const surveyAxis=`
fn surveyAxis(v: vec3f) -> vec3f {
    return vec3f(v.x * 0.9240774f + v.z * 0.38220546f, v.z * 0.9240774f - v.x * 0.38220546f, v.y);
}
`

export const districtPosition=`
fn districtPosition() -> vec3f {
    return scene.cameraPosition - viewToWorldRotation() * fragmentIn.vViewPosition;
}
`

export const localIrradiance=`
fn localIrradiance(normal: vec3f, coverage: ptr<function, f32>) -> vec4f {
    let pos = surveyAxis(districtPosition()) + vec3f(-199.74371f, -67.51509f, 55.54f);
    let n = surveyAxis(viewToWorldRotation() * normal);
    let cells = vec3f(vec3i(textureDimensions(cityLightMap, 0i))) * vec3f(1f, 1f, 0.25f);
    var nearAmount: f32;
    var value = gatherBox(scene.fineGrid, pos, n, cells, 0f, &nearAmount);
    (*coverage) = nearAmount;
    if (nearAmount < 0.999f) {
        var farAmount: f32;
        let surrounding = gatherBox(scene.wideGrid, pos, n, cells, 0.5f, &farAmount);
        let k = (1f - nearAmount) * farAmount;
        (*coverage) += k;
        value = mix(value, surrounding, vec4(k / max(0.0001f, *coverage)));
    }
    return value;
}
`

export const brdfLambert=`
fn BRDF_Lambert(diffuseColor: vec3f) -> vec3f {
    return diffuseColor * 0.31830987f;
}
`

export const indirectDiffuseLambert=`
fn RE_IndirectDiffuse_Lambert(
    irradiance: vec3f,
    material: LambertMaterial,
    reflectedLight: ptr<function, ReflectedLight>,
) {
    (*reflectedLight).indirectDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
}
`

export const getIBLIrradiance=`
fn getIBLIrradiance(normal: vec3f) -> vec3f {
    let worldNormal = transformNormalByInverseViewMatrix(normal, scene.viewMatrix);
    let envMapColor = textureSampleLevel(envMapTexture, envMapSampler, scene.envMapRotation * worldNormal, 5f);
    return envMapColor.xyz * 3.1415927f * scene.envMapIntensity;
}
`

export const getHemisphereLightIrradiance=`
fn getHemisphereLightIrradiance(hemiLight: HemisphereLight, normal: vec3f) -> vec3f {
    let dotNL = dot(normal, hemiLight.direction);
    let hemiDiffuseWeight = 0.5f * dotNL + 0.5f;
    let irradiance = mix(hemiLight.groundColor, hemiLight.skyColor, vec3(hemiDiffuseWeight));
    return irradiance;
}
`

export const getAmbientLightIrradiance=`
fn getAmbientLightIrradiance(ambientLightColor: vec3f) -> vec3f {
    let irradiance = ambientLightColor;
    return irradiance;
}
`

export const directLambert=`
fn RE_Direct_Lambert(
    directLight: IncidentLight,
    geometryNormal: vec3f,
    material: LambertMaterial,
    reflectedLight: ptr<function, ReflectedLight>,
) {
    let dotNL = clamp(dot(geometryNormal, directLight.direction), 0f, 1f);
    let irradiance = directLight.color * dotNL;
    (*reflectedLight).directDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
}
`

export const vehicleShadow=`
fn vehicleShadow(beam: f32, pos: vec3f, N: vec3f) -> f32 {
    if (!(scene.onRoad != 0u) || beam < 0.004f || dot(fragmentIn.vViewPosition,
            fragmentIn.vViewPosition) > 15500f) {
        return beam;
    }
    let n = viewToWorldRotation() * N;
    var p = (scene.carClip * vec4f((pos + n * 0.042f), 1f)).xyz;
    let edge = max(max(abs(p.x - 0.5f), abs(p.y - 0.5f)), abs(p.z - 0.5f));
    if (edge >= 0.5f) {
        return beam;
    }
    p.z -= 0.000163f;
    let dx = vec2f(0.41f, 0.163f) / vec2f(vec2i(textureDimensions(carSunMap, 0i)));
    let pValue = p + vec3f(dx, 0f);
    let pValue2 = p - vec3f(dx, 0f);
    let visible = 0.5f * (textureSampleCompareLevel(carSunMap, carSunSampler, pValue.xy, pValue.z)
        + textureSampleCompareLevel(carSunMap, carSunSampler, pValue2.xy, pValue2.z));
    return min(beam, mix(visible, 1f, smoothstep(0.432f, 0.496f, edge)));
}
`

// Centre the blend on the moving eye. The cached light camera can lag
// the eye by 5.75 m, with another centimetre for texel snapping. Stop
// inside 24.8 m on either light axis of the 31 m half-width map. On a
// view along the sun, the same map resolves much more of the street.
export const sunRange=`
fn sunRange(offset: vec3f, light: vec3f) -> f32 {
    let r2 = dot(offset, offset);
    let h = cross(vec3f(0f, 0f, -1f), light);
    let hh = dot(h, h);
    let dx = dot(offset, h);
    let along = dot(offset, light);
    let plane2 = max(0f, r2 - along*along);
    let across2 = dx*dx / max(hh, 1e-7f);
    let edge2 = select(plane2, max(across2, plane2 - across2), hh > 1e-7f);
    return max(smoothstep(21.4f*21.4f, 24.8f*24.8f, edge2), smoothstep(28f*28f, 36f*36f, r2));
}
`

export const staticBeam=`
${sunRange}
fn staticBeam(nearShadow: f32, N: vec3f) -> f32 {
    let view = fragmentIn.vViewPosition;
    let radius2 = dot(view, view);
    if (radius2 <= 21.4f*21.4f) { return nearShadow; }
    var outer = 1f;
    if (radius2 < 36f*36f) {
        outer = sunRange(viewToWorldRotation() * view, scene.solarAxis);
        if (outer <= 0f) { return nearShadow; }
    }
    let n = viewToWorldRotation() * N;
    let ns = dot(n, scene.solarAxis);
    let pos = districtPosition() + n * 0.023f * sign(ns);
    let p = (scene.sunClip * vec4f(pos, 1f)).xyz;
    let bound = max(max(abs(p.x - 0.5f), abs(p.y - 0.5f)), abs(p.z - 0.5f));
    if (bound >= 0.5f) {
        return 1f;
    }
    let size = vec2f(vec2i(textureDimensions(worldSunMap, 0i)));
    let axes = transpose(mat3x3f(scene.sunClip[0].xyz, scene.sunClip[1].xyz, scene.sunClip[2].xyz));
    let scale2_ = vec3f(dot(axes[0], axes[0]), dot(axes[1], axes[1]), dot(axes[2], axes[2]));
    let inverse2_ = vec3(1f) / max(vec3f(0.000000000000001f), scale2_);
    let plane = mat3x3f(scene.sunClip[0].xyz, scene.sunClip[1].xyz, scene.sunClip[2].xyz) * n * inverse2_;
    let rangeM = sqrt(inverse2_.z);
    let rise = plane.xy * -sign(plane.z) / size;
    let h = abs(rise);
    let aperture = vec2f(0.147f, 0.114f) * (vec2(1f) - smoothstep(vec2f(0.022f), vec2f(0.043f), h));
    let margin = max(vec2f(0f), min(h, vec2(0.086f) - h));
    let cell = p.xy * size - vec2(0.5f);
    let base = floor(cell) + vec2(0.5f);
    let f = fract(cell);
    let g = vec2(1f) - f;
    let w = f + aperture * (vec2(1f) - f * 2f);
    let lo = (base - aperture * g * g / max(vec2(1f) - w, vec2f(0.00001f))) / size;
    let hi = (base + vec2(1f) + aperture * f * f / max(w, vec2f(0.00001f))) / size;
    let ray = max(abs(plane.z), rangeM * 0.16f);
    let start = -dot(rise, f) - margin.x - margin.y;
    let dz = (vec4(start) + vec4f(0f, rise.x, rise.y, rise.x + rise.y)) / vec4(ray);
    let z = vec4(p.z - 0.000024f) + clamp(dz, vec4(-1.8f / rangeM), vec4(0.58f / rangeM));
    let loValue = vec3f(lo, z.x);
    let hiValue = vec3f(hi.x, lo.y, z.y);
    let lower = mix(textureSampleCompareLevel(worldSunMap, worldSunSampler, loValue.xy, loValue.z),
        textureSampleCompareLevel(worldSunMap, worldSunSampler, hiValue.xy, hiValue.z), w.x);
    let loValue2 = vec3f(lo.x, hi.y, z.z);
    let hiValue2 = vec3f(hi, z.w);
    let upper = mix(textureSampleCompareLevel(worldSunMap, worldSunSampler, loValue2.xy, loValue2.z),
        textureSampleCompareLevel(worldSunMap, worldSunSampler, hiValue2.xy, hiValue2.z), w.x);
    var shaded = mix(lower, upper, w.y);
    shaded = mix(shaded, 1f, smoothstep(0.467f, 0.498f, bound));
    return mix(nearShadow, shaded, outer);
}
`

export const districtBeam=`
fn districtBeam(nearShadow: f32, N: vec3f, geometric: vec3f) -> f32 {
    let receiver = select(N, geometric, vec3(dot(geometric, geometric) > 0.01f));
    let staticVisibility = staticBeam(nearShadow, receiver);
    let receiverPosition = districtPosition();
    return vehicleShadow(staticVisibility, receiverPosition, N);
}
`

export const vogelDiskSample=`
fn vogelDiskSample(sampleIndex: i32, samplesCount: i32, phi: f32) -> vec2f {
    let r = sqrt((f32(sampleIndex) + 0.5f) / f32(samplesCount));
    let theta = f32(sampleIndex) * 2.3999631f + phi;
    return vec2f(cos(theta), sin(theta)) * r;
}
`

export const interleavedGradientNoise=`
fn interleavedGradientNoise(position: vec2f) -> f32 {
    return fract(52.982918f * fract(dot(position, vec2f(0.06711056f, 0.00583715f))));
}
`

export const contactSun=`
fn contactSun(lo: vec2f, hi: vec2f, w: vec2f, z: f32) -> f32 {
    let loValue = vec3f(lo, z);
    let hiValue = vec3f(hi.x, lo.y, z);
    let a = mix(textureSampleCompareLevel(directionalShadowMapTexture, directionalShadowMapSampler, loValue.xy,
            loValue.z), textureSampleCompareLevel(directionalShadowMapTexture, directionalShadowMapSampler,
            hiValue.xy, hiValue.z), w.x);
    let loValue2 = vec3f(lo.x, hi.y, z);
    let hiValue2 = vec3f(hi, z);
    let b = mix(textureSampleCompareLevel(directionalShadowMapTexture, directionalShadowMapSampler, loValue2.xy,
            loValue2.z), textureSampleCompareLevel(directionalShadowMapTexture, directionalShadowMapSampler,
            hiValue2.xy, hiValue2.z), w.x);
    return mix(a, b, w.y);
}
`

export const filteredSun=`
fn filteredSun(size: vec2f, strength: f32, bias: f32, proj: vec4f) -> f32 {
    // Orthographic shadow projection. Take derivatives before the early exits.
    let receiver = cross(dpdx(proj.xyz), dpdy(proj.xyz));
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) >= 36f*36f) {
        return 1f;
    }
    var q = proj.xyz / vec3(proj.w);
    if (max(abs(q.x - 0.5f), abs(q.y - 0.5f)) > 0.5f || q.z > 1f) {
        return 1f;
    }
    q.z += bias;
    let fast = scene.solarDisc.x == 0f;
    let cell = q.xy * size - vec2(0.5f);
    let f = fract(cell);
    let g = vec2(1f) - f;
    var left: vec2f;
    var right: vec2f;
    var w: vec2f;
    if (fast) {
        let shoulder = f * g * 0.8f * (f * g);
        left = g * 0.25f * g + shoulder;
        right = f * 0.25f * f + shoulder;
        w = vec2(0.25f) + f * 0.5f;
    } else {
        left = g * g * (vec2(0.22913334f) + f * -0.041733332f);
        right = f * f * (vec2(0.22913334f) + g * -0.041733332f);
        w = f + left - right;
    }
    let centre = floor(cell) + vec2(0.5f);
    let lo = (centre - left / (vec2(1f) - w)) / size;
    let hi = (centre + vec2(1f) + right / w) / size;
    let visible = contactSun(lo, hi, w, q.z);
    // Outside the original close field reuse four bilinear comparisons.
    // Fade the disc integration out while the penumbra is subpixel.
    let linear = smoothstep(20.75f*20.75f, 24f*24f, dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition));
    if (fast || linear >= 1f) { return mix(1f, visible, strength); }

    // Read the actual distance to the occluder along the light ray.
    // Near and high-rise projections have different depth ranges. The
    // apparent solar radius converts each metre of separation to shadow UV.
    let range = scene.solarDisc.y;
    let angle = scene.solarDisc.x;
    let phi = scene.solarDisc.z + (interleavedGradientNoise(fragmentIn.position.xy) - 0.5f) * 0.41f;
    let centreUV = q.xy * size;
    var sum = 0f;
    var count = 0f;
    for (var i = 0i; i < 7i; i++) {
        // The innermost two probes straddle contact. Outer probes can
        // find a distant blocker even on the lit side of its silhouette.
        let d = f32(i);
        let offset = vogelDiskSample(i, 7i, phi) * (angle * (1f + 0.91f * d * d));
        let pixel = clamp(vec2i(centreUV + offset * size), vec2i(0), vec2i(size) - vec2i(1));
        let depth = textureLoad(directionalShadowMapTexture, pixel, 0);
        let separation = (q.z - depth) * range;
        // Taper to half the probe distance, plus one texel. The search
        // must cover both sides of the edge of the lighting disc, even
        // when the closest point is on its illuminated side.
        let r = length(offset) / angle;
        let weight = smoothstep(1.55f, 3.4f, separation) * smoothstep(0.46f * r - 3f, r, separation);
        sum += weight * min(41f, separation);
        count += weight;
    }
    if (count < 0.001f) { return mix(1f, visible, strength); }

    // Resolve the close layer first to hold a fence foot sharp even
    // inside the penumbra of a tree.
    let farZ = q.z - 1.55f / range;
    let through = contactSun(lo, hi, w, farZ);
    let open = 1f - (through - visible);
    if (open < 0.001f) { return mix(1f, visible, strength); }
    let metres = sum / count;
    let radius = angle * metres;
    // At each disc sample compare against the projected receiver plane.
    // A second comparison at the 1.55 m cut would treat a nearer roof as
    // open sky where it crosses a tree shadow. Keep a bilinear footprint
    // of allowance on steep surfaces, bounded at grazing incidence.
    let slope = -receiver.xy * (sign(receiver.z) / max(abs(receiver.z), 1e-24f));
    let filterZ = q.z - min(0.31f / range, dot(abs(slope), vec2f(0.85f) / size));
    var light = 0.0f;
    for (var i = 0i; i < 7i; i++) {
        let offset = vogelDiskSample(i, 7i, phi + 1.311f) * radius;
        let z = filterZ + clamp(dot(offset, slope), -1.25f/range, 0.53f/range);
        light += textureSampleCompareLevel(directionalShadowMapTexture, directionalShadowMapSampler, q.xy + offset, z);
    }
    let soft = open * light * (1f / 7f);
    let resolved = mix(visible, soft, smoothstep(1.55f, 4.2f, metres));
    return mix(1f, mix(resolved, visible, linear), strength);
}
`

export const getDirectionalLightInfo=`
fn getDirectionalLightInfo(directionalLight: DirectionalLight, light: ptr<function, IncidentLight>) {
    (*light).color = directionalLight.color;
    (*light).direction = directionalLight.direction;
    (*light).visible = true;
}
`

export const hash12=`
fn hash12(p: vec2f) -> f32 {
    var q = fract(p.xyx * 0.1031f);
    q += vec3(dot(q, q.yzx + vec3(33.33f)));
    return fract((q.x + q.y) * q.z);
}
`

export const grain=`
fn grain(p: vec2f) -> f32 {
    let i = floor(p);
    var u = fract(p);
    u = u * u * (vec2(3f) - u * 2f);
    let hash12Result = hash12(i);
    let hash12Result2 = hash12(i + vec2f(1f, 0f));
    let hash12Result3 = hash12(i + vec2f(0f, 1f));
    let hash12Result4 = hash12(i + vec2f(1f));
    return mix(mix(hash12Result, hash12Result2, u.x), mix(hash12Result3, hash12Result4, u.x), u.y);
}
`

export const computeMultiscattering=`
fn computeMultiscattering(
    fab: vec2f,
    specularColor: vec3f,
    specularF90: f32,
    singleScatter: ptr<function, vec3f>,
    multiScatter: ptr<function, vec3f>,
) {
    let Fr = specularColor;
    let FssEss = Fr * fab.x + vec3(specularF90 * fab.y);
    let Ess = fab.x + fab.y;
    let Ems = 1f - Ess;
    let Favg = Fr + (vec3(1f) - Fr) * 0.047619f;
    let Fms = FssEss * Favg / (vec3(1f) - Favg * Ems);
    (*singleScatter) += FssEss;
    (*multiScatter) += Fms * Ems;
}
`

export const indirectSpecularPhysical=`
fn RE_IndirectSpecular_Physical(
    radiance: vec3f,
    irradiance: vec3f,
    material: PhysicalMaterial,
    reflectedLight: ptr<function, ReflectedLight>,
) {
    var singleScatteringDielectric = vec3f(0f);
    var multiScatteringDielectric = vec3f(0f);
    var singleScatteringMetallic = vec3f(0f);
    var multiScatteringMetallic = vec3f(0f);
    computeMultiscattering(material.dfg, material.specularColor, material.specularF90_,
        &singleScatteringDielectric, &multiScatteringDielectric);
    computeMultiscattering(material.dfg, material.diffuseColor, material.specularF90_, &singleScatteringMetallic,
        &multiScatteringMetallic);
    let singleScattering = mix(singleScatteringDielectric, singleScatteringMetallic, vec3(material.metalness));
    let multiScattering = mix(multiScatteringDielectric, multiScatteringMetallic, vec3(material.metalness));
    let totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
    let diffuse = material.diffuseContribution * (vec3(1f) - totalScatteringDielectric);
    let cosineWeightedIrradiance = irradiance * 0.31830987f;
    var indirectSpecular = radiance * singleScattering;
    indirectSpecular += multiScattering * cosineWeightedIrradiance;
    let indirectDiffuse = diffuse * cosineWeightedIrradiance;
    (*reflectedLight).indirectSpecular += indirectSpecular;
    (*reflectedLight).indirectDiffuse += indirectDiffuse;
}
`

export const indirectDiffusePhysical=`
fn RE_IndirectDiffuse_Physical(
    irradiance: vec3f,
    material: PhysicalMaterial,
    reflectedLight: ptr<function, ReflectedLight>,
) {
    var singleScattering = vec3f(0f);
    var multiScattering = vec3f(0f);
    computeMultiscattering(material.dfg, material.specularColor, material.specularF90_, &singleScattering,
        &multiScattering);
    let diffuse = irradiance * BRDF_Lambert(material.diffuseContribution) * (vec3(1f) - singleScattering
        - multiScattering);
    (*reflectedLight).indirectDiffuse += diffuse;
}
`

export const roughnessToMip=`
fn roughnessToMip(roughness: f32) -> f32 {
    let r = clamp(roughness, 0f, 1f);
    return 5f * r * (2f - r);
}
`

export const transformDirectionByInverseViewMatrix=`
fn transformDirectionByInverseViewMatrix(dir: vec3f, viewMatrix: mat4x4f) -> vec3f {
    return normalize((vec4f(dir, 0f) * viewMatrix).xyz);
}
`

export const pow4=`
fn pow4(x: f32) -> f32 {
    let x2_ = x * x;
    return x2_ * x2_;
}
`

export const getIBLRadiance=`
fn getIBLRadiance(viewDir: vec3f, normal: vec3f, roughness: f32) -> vec3f {
    var reflectVec = reflect(-viewDir, normal);
    reflectVec = normalize(mix(reflectVec, normal, vec3(pow4(roughness))));
    reflectVec = transformDirectionByInverseViewMatrix(reflectVec, scene.viewMatrix);
    let envMapColor = textureSampleLevel(envMapTexture, envMapSampler, scene.envMapRotation * reflectVec,
        roughnessToMip(roughness));
    return envMapColor.xyz * scene.envMapIntensity;
}
`

export const fSchlick=`
fn F_Schlick(f0: vec3f, f90: f32, dotVH: f32) -> vec3f {
    let fresnel = exp2((-5.55473f * dotVH - 6.98316f) * dotVH);
    return f0 * (1f - fresnel) + vec3(f90 * fresnel);
}
`

export const pow2=`
fn pow2(x: f32) -> f32 {
    return x * x;
}
`

export const distributionGGX=`
fn D_GGX(alpha: f32, dotNH: f32) -> f32 {
    let a2_ = pow2(alpha);
    let denom = pow2(dotNH) * (a2_ - 1f) + 1f;
    return 0.31830987f * a2_ / pow2(denom);
}
`

export const visibilityGGXSmithCorrelated=`
fn V_GGX_SmithCorrelated(alpha: f32, dotNL: f32, dotNV: f32) -> f32 {
    let a2 = pow2(alpha);
    let gv = dotNL * sqrt(a2 + (1f - a2) * pow2(dotNV));
    let gl = dotNV * sqrt(a2 + (1f - a2) * pow2(dotNL));
    return 0.5f / max(gv + gl, 0.000001f);
}
`

export const brdfGGX=`
fn BRDF_GGX(lightDir: vec3f, viewDir: vec3f, normal: vec3f, material: PhysicalMaterial) -> vec3f {
    let f0 = material.specularColorBlended;
    let f90 = material.specularF90_;
    let roughness = max(material.roughness, 0.045f);
    let alpha = pow2(roughness);
    let halfDir = normalize(lightDir + viewDir);
    let dotNL = clamp(dot(normal, lightDir), 0f, 1f);
    let dotNV = clamp(dot(normal, viewDir), 0f, 1f);
    let dotNH = clamp(dot(normal, halfDir), 0f, 1f);
    let dotVH = clamp(dot(viewDir, halfDir), 0f, 1f);
    let F = F_Schlick(f0, f90, dotVH);
    let V = V_GGX_SmithCorrelated(alpha, dotNL, dotNV);
    let D = D_GGX(alpha, dotNH);
    return F * (V * D);
}
`

export const directPhysical=`
fn RE_Direct_Physical(
    directLight: IncidentLight,
    geometryNormal: vec3f,
    geometryViewDir: vec3f,
    material: PhysicalMaterial,
    reflectedLight: ptr<function, ReflectedLight>,
) {
    let dotNL = clamp(dot(geometryNormal, directLight.direction), 0f, 1f);
    let irradiance = directLight.color * dotNL;
    let specularBRDF = BRDF_GGX(directLight.direction, geometryViewDir, geometryNormal, material);
    (*reflectedLight).directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
    let halfDir = normalize(directLight.direction + geometryViewDir);
    let dotVH = clamp(dot(geometryViewDir, halfDir), 0f, 1f);
    let F = F_Schlick(material.specularColor, material.specularF90_, dotVH);
    let diffuseBRDF = BRDF_Lambert(material.diffuseContribution);
    (*reflectedLight).directDiffuse += irradiance * diffuseBRDF * (vec3(1f) - F);
}
`

export const paneBead=`
fn paneBead(offset: vec2f, radius: f32, pixelM: f32) -> vec3f {
    let d = length(offset);
    let coverage = (1f - smoothstep(radius - pixelM, radius + pixelM, d)) * min(1f, radius / max(0.00006f,
            pixelM));
    return vec3f((offset / vec2(max(radius, 0.00008f))), coverage);
}
`

export const beadKey=`
fn beadKey(p: vec2f) -> vec3f {
    var q = fract(p.xyx * vec3f(0.1733f, 0.1231f, 0.1067f));
    q += vec3(dot(q, q.yzx + vec3(19.19f)));
    return fract((q.xxy + q.yzz) * q.zyx);
}
`

export const slidingDrop=`
fn slidingDrop(uv: vec2f, fill: f32, pixelM: f32, trail: ptr<function, f32>) -> vec3f {
    let column = floor(uv.x / 0.081f);
    let seed = beadKey(vec2f(column, 37.54f));
    let t = scene.beadClock * (0.417f + 0.801f * seed.x) + seed.z * 5.13f;
    let period = 0.443f + 0.281f * seed.y;
    let y = uv.y + period * seed.z + t * 0.113f + 0.027f * sin(3.863f * t);
    var d = vec2f((fract(uv.x / 0.081f) - 0.5f) * 0.081f + (seed.y - 0.5f) * 0.041f, (fract(y / period) - 0.5f)
        * period);
    d.x += sin(uv.y * 32f + seed.x * 15f) * 0.00284f + sin(uv.y * 74f + seed.z * 11f) * 0.00084f;
    let life = smoothstep(0.012f, 0.24f, fill - seed.x * 0.866f);
    let r = (0.00243f + 0.00186f * seed.z) * life;
    let bead = select(0.781f, 0.388f, d.y > 0f);
    let width = r * (0.264f + 0.123f * cos(uv.y * 191f));
    (*trail) = (1f - smoothstep(width - pixelM, width + pixelM, abs(d.x))) * min(1f, width / pixelM)
        * smoothstep(0.001f, 0.009f, d.y) * (1f - smoothstep(0.064f, 0.19f, d.y));
    return paneBead(vec2f(d.x, d.y * bead), r, pixelM);
}
`

export const pinnedDrop=`
fn pinnedDrop(uv: vec2f, pitch: f32, fill: f32, pixelM: f32) -> vec3f {
    let cell = uv / vec2(pitch);
    let seed = beadKey(floor(cell));
    var d = (fract(cell) - vec2(0.5f) - (seed.xy - vec2(0.5f)) * 0.646f) * pitch;
    d.y *= 0.75f + seed.y * 0.26f;
    var radius = pitch * (0.039f + 0.077f * seed.z * seed.z);
    let life = fract(3.714f * seed.z + seed.y * 0.692f);
    radius *= smoothstep(0f, 0.19f, fill - life);
    return paneBead(d, radius, pixelM);
}
`

export const glassRain=`
fn glassRain(
    light: ptr<function, vec3f>,
    opacity: ptr<function, f32>,
    normalEye: vec3f,
    toEye: vec3f,
    surface: f32,
) {
    if (scene.beadWet < 0.046f || surface < 0.013f || dot(toEye, toEye) > 81f) {
        return;
    }
    let glassMetres = fragmentIn.glassPoint.xy;
    let pixelM = max(0.000117f, 0.576f * length(fwidth(glassMetres)));
    if (pixelM > 0.0078f) {
        return;
    }
    let N = normalize(viewToWorldRotation() * normalEye);
    if (N.y < -0.178f) {
        return;
    }
    let rotation = viewToWorldRotation();
    let ray = mat3x3f(-rotation[0], -rotation[1], -rotation[2]) * toEye;
    let point = scene.cameraPosition + ray;
    let uvChoice = point.xz - scene.beadBox.xy + N.xz * 0.479f;
    let uv = vec2(0.5f) + uvChoice * vec2f(1f, -1f) * scene.beadBox.z;
    let survey = textureSampleLevel(beadMapTexture, beadMapSampler, uv, 0f);
    let top = scene.beadBox.w + dot(survey.xy, vec2f(255f, 1f));
    let roof = smoothstep(0.637f, 1.274f, top - point.y) * step(0.001f, scene.beadBox.z);
    let tree = smoothstep(0.042f, 0.204f, survey.z);
    let wind = clamp(-dot(N.xz, scene.beadWind) * 0.118f + max(0f, N.y), 0f, 1f);
    let exposed = (0.517f + 0.481f * wind) * (1f - 0.279f * tree) * (1f - 0.916f * roof);
    let motion = 1f;
    let fill = scene.beadWet * exposed;
    if (fill < 0.054f) {
        return;
    }
    var sphere = pinnedDrop(glassMetres, 0.0217f, fill, pixelM);
    if (pixelM < 0.0029f) {
        let fine = pinnedDrop(glassMetres + vec2(0.633f), 0.00837f, fill, pixelM);
        if (fine.z > sphere.z) {
            sphere = fine;
        }
    }
    var trail: f32;
    let falling = slidingDrop(glassMetres, fill * (0.256f + 0.921f * scene.beadRain) * motion, pixelM, &trail);
    if (falling.z > sphere.z) {
        sphere = falling;
    }
    let fade = surface * (1f - smoothstep(0.0037f, 0.0078f, pixelM));
    (*light) *= 1f + 0.064f * trail * fade;
    let coverage = sphere.z * fade;
    if (coverage < 0.004f) {
        return;
    }
    let T = normalize(cross(vec3f(0.00001f, 1f, 0f), N));
    let U = cross(N, T);
    let slope = sphere.xy / vec2(max(1f, length(sphere.xy)));
    let dome = normalize(N + (T * slope.x + U * slope.y) * 0.876f);
    let bounce = reflect(normalize(ray), dome);
    let localImage = min(vec3f(2.32f), textureSampleLevel(beadProbeMap, beadProbeSampler, bounce, 1.17f).xyz);
    let rim = smoothstep(0.413f, 1f, length(slope));
    let glint = smoothstep(0.191f, 0.871f, -slope.y) * (0.92f - 0.807f * abs(slope.x));
    var lens = *light * (0.861f - 0.361f * rim + 0.423f * glint) + localImage * (0.098f + 0.182f * rim);
    lens += vec3f(0.109f, 0.142f, 0.173f) * glint;
    (*light) = mix(*light, lens, vec3(coverage * 0.886f));
    (*opacity) += coverage * (1f - *opacity) * (0.148f + 0.172f * rim);
}
`

export const streetRay=`
fn streetRay(direction: vec3f, toEye: vec3f, lod: f32) -> vec3f {
    let r = normalize(direction);
    let delta = scene.cameraPosition - scene.probeOrigin - viewToWorldRotation() * toEye;
    let reach = length(delta);
    if (reach >= 39f || reach < 0.015f) {
        return r;
    }
    let along = dot(delta, r);
    let perp = delta - r * along;
    let side2_ = dot(perp, perp);
    let l = clamp(lod + 0.55f, 0.74f, 2.85f);
    var q = r;
    let confidence = 1f - smoothstep(14f, 39f, reach);
    var i = 0i;
    loop {
        if (i < 2i) {
            let invD = textureSampleLevel(reflectedStreetMap, reflectedStreetSampler, q, l).w;
            let d = 12f / max(0.0234f, invD) - 12f;
            let depth = sqrt(max(0.001f, d * d - side2_));
            let trust = smoothstep(0.08f, 1.75f, depth - along) * smoothstep(0.08f, 0.56f, depth / max(0.05f, d))
                * (1f - smoothstep(100f, 305f, d));
            let hit = normalize(r * depth + perp);
            let angle = smoothstep(0.38f, 0.92f, dot(hit, r));
            q = normalize(mix(q, hit, vec3(trust * angle * select(0.68f, 0.89f, i == 0i))));
            continue;
        } else {
            break;
        }
        continuing {
            i += 1i;
        }
    }
    return normalize(mix(r, q, vec3(confidence)));
}
`

export const getTangentFrame=`
fn getTangentFrame(eye_pos: vec3f, surf_norm: vec3f, uv: vec2f) -> mat3x3f {
    let q0_ = dpdx(eye_pos);
    let q1_ = dpdy(eye_pos);
    let st0_ = dpdx(uv);
    let st1_ = dpdy(uv);
    let N = surf_norm;
    let q1perp = cross(q1_, N);
    let q0perp = cross(N, q0_);
    let T = q1perp * st0_.x + q0perp * st1_.x;
    let B = q1perp * st0_.y + q0perp * st1_.y;
    let det = max(dot(T, T), dot(B, B));
    var scale: f32;
    if (det == 0f) {
        scale = 0f;
    } else {
        scale = inverseSqrt(det);
    }
    return mat3x3f(vec3f((T * scale)), vec3f((B * scale)), vec3f(N));
}
`

export const wornBinder=`
fn wornBinder(grit: vec3f) -> f32 {
    return smoothstep(0.047f, 0.136f, grit.y);
}
`

export const dockHash=`
fn dockHash(v: vec2f) -> f32 {
    var a = fract(v.xyx * vec3f(0.1031f, 0.103f, 0.0973f));
    a += vec3(dot(a, a.yzx + vec3(33.33f)));
    return fract((a.x + a.y) * a.z);
}
`

export const dockNoise=`
fn dockNoise(p: vec2f) -> f32 {
    let a = floor(p);
    var f = fract(p);
    f = f * f * (vec2(3f) - f * 2f);
    let dockHashResult = dockHash(a);
    let dockHashResult2 = dockHash(a + vec2f(1f, 0f));
    let dockHashResult3 = dockHash(a + vec2f(0f, 1f));
    let dockHashResult4 = dockHash(a + vec2(1f));
    return mix(mix(dockHashResult, dockHashResult2, f.x), mix(dockHashResult3, dockHashResult4, f.x), f.y);
}
`

export const gatherBoxTreeBush=`
fn gatherBox(grid: vec4f, p: vec3f, normal: vec3f, cells: vec3f, base: f32, amount: ptr<function, f32>) -> vec4f {
    let u = (p - grid.xyz) * grid.w;
    let edge = min(u, cells - u);
    (*amount) = smoothstep(1f, 8.5f, min(edge.z, min(edge.x, edge.y)));
    if (*amount < 0.0001f) {
        return vec4f(0f);
    }
    let offset = normal * 0.37f;
    var uv = clamp(u + offset, vec3f(0.5f), cells - vec3(0.5f)) / cells;
    uv.z = base + uv.z * 0.25f;
    let incoming = textureSample(cityLightMap, cityLightSampler, uv);
    let harmonic = textureSample(cityLightMap, cityLightSampler, uv + vec3f(0f, 0f, 0.25f));
    let lobe = harmonic.xyz * 2.007874f - vec3(1f);
    var cosine = dot(lobe, normal);
    cosine = cosine * 0.68f + 0.051f;
    let rgb = incoming.xyz * incoming.xyz * (1.69f * max(0.154f, 1f + 2f * cosine));
    let strength = dot(rgb, vec3f(0.24f, 0.66f, 0.1f));
    let bounced = mix(vec3(strength), rgb, vec3(0.789f)) * 1.21f + vec3f(0.014f, 0.013f, 0.012f);
    return vec4f(bounced, harmonic.w);
}
`

export const staticBeamTreeBush=`
${sunRange}
fn staticBeam(nearShadow: f32, N: vec3f) -> f32 {
    let view = fragmentIn.vViewPosition;
    let radius2 = dot(view, view);
    if (radius2 <= 21.4f*21.4f) { return nearShadow; }
    var outer = 1f;
    if (radius2 < 36f*36f) {
        outer = sunRange(viewToWorldRotation() * view, scene.solarAxis);
        if (outer <= 0f) { return nearShadow; }
    }
    let n = viewToWorldRotation() * N;
    let ns = dot(n, scene.solarAxis);
    let pos = districtPosition() + n * (0.148f - 0.061f * abs(ns)) * sign(ns);
    var p = (scene.sunClip * vec4f(pos, 1f)).xyz;
    let bound = max(max(abs(p.x - 0.5f), abs(p.y - 0.5f)), abs(p.z - 0.5f));
    if (bound >= 0.5f) {
        return 1f;
    }
    let size = vec2f(vec2i(textureDimensions(worldSunMap, 0i)));
    p.z -= 0.000131f;
    let r = vec2f(0.542f, 0.198f) / size;
    let q = vec2f(-r.y, r.x);
    let pValue = p + vec3f(r, 0f);
    let pValue2 = p - vec3f(r, 0f);
    let pValue3 = p + vec3f(q, 0f);
    let pValue4 = p - vec3f(q, 0f);
    var shaded = 0.25f * (textureSampleCompareLevel(worldSunMap, worldSunSampler, pValue.xy, pValue.z)
        + textureSampleCompareLevel(worldSunMap, worldSunSampler, pValue2.xy, pValue2.z)
        + textureSampleCompareLevel(worldSunMap, worldSunSampler, pValue3.xy, pValue3.z)
        + textureSampleCompareLevel(worldSunMap, worldSunSampler, pValue4.xy, pValue4.z));
    shaded = mix(shaded, 1f, smoothstep(0.467f, 0.498f, bound));
    return mix(nearShadow, shaded, outer);
}
`

export const districtBeamTreeBush=`
fn districtBeam(nearShadow: f32, N: vec3f) -> f32 {
    let receiver = N;
    let staticVisibility = staticBeam(nearShadow, receiver);
    let receiverPosition = districtPosition();
    return vehicleShadow(staticVisibility, receiverPosition, N);
}
`

export const filteredSunTreeBush=`
fn filteredSun(size: vec2f, strength: f32, bias: f32, proj: vec4f) -> f32 {
    if (dot(fragmentIn.vViewPosition, fragmentIn.vViewPosition) >= 36f*36f) {
        return 1f;
    }
    var q = proj.xyz / vec3(proj.w);
    if (max(abs(q.x - 0.5f), abs(q.y - 0.5f)) > 0.5f || q.z > 1f) {
        return 1f;
    }
    q.z += bias;
    let cell = q.xy * size - vec2(0.5f);
    let f = fract(cell);
    let g = vec2(1f) - f;
    let shoulder = f * g * 0.8f * (f * g);
    let left = g * 0.25f * g + shoulder;
    let right = f * 0.25f * f + shoulder;
    let w = vec2(0.25f) + f * 0.5f;
    let centre = floor(cell) + vec2(0.5f);
    let lo = (centre - left / (vec2(1f) - w)) / size;
    let hi = (centre + vec2(1f) + right / w) / size;
    let visible = contactSun(lo, hi, w, q.z);
    return mix(1f, visible, strength);
}
`

export const gustPressure=`
fn gustPressure(p: vec2f) -> f32 {
    let front = p - scene.groveFetch;
    let longWave = sin(dot(front, vec2f(0.113f, 0.058f)) + 0.192f * scene.groveClock);
    let sideWave = sin(dot(front, vec2f(-0.245f, 0.301f)) - 0.206f * scene.groveClock);
    let burst = 0.528f + 0.298f * longWave + 0.174f * sideWave;
    return 0.346f + 0.804f * burst * burst;
}
`

export const exteriorSky=`
fn exteriorSky(ray: vec3f, mip: f32) -> vec3f {
    let v = normalize(ray);
    let skyUV = vec2f(0.5f + atan2(v.z, v.x) * 0.15915494f, 0.5f + asin(clamp(v.y, -1f, 1f)) * 0.31830987f);
    let skyRGB = textureSampleLevel(weatherSkyMap, weatherSkySampler, skyUV, mip).xyz;
    return skyRGB / max(scene.sceneGrade, vec3f(0.009f));
}
`

export const indirectDiffuseBlinnPhong=`
fn RE_IndirectDiffuse_BlinnPhong(
    irradiance: vec3f,
    material: BlinnPhongMaterial,
    reflectedLight: ptr<function, ReflectedLight>,
) {
    (*reflectedLight).indirectDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
}
`

export const dBlinnPhong=`
fn D_BlinnPhong(shininess: f32, dotNH: f32) -> f32 {
    return 0.31830987f * (shininess * 0.5f + 1f) * pow(dotNH, shininess);
}
`

export const gBlinnPhongImplicit=`
fn G_BlinnPhong_Implicit() -> f32 {
    return 0.25f;
}
`

export const brdfBlinnPhong=`
fn BRDF_BlinnPhong(
    lightDir: vec3f,
    viewDir: vec3f,
    normal: vec3f,
    specularColor: vec3f,
    shininess: f32,
) -> vec3f {
    let halfDir = normalize(lightDir + viewDir);
    let dotNH = clamp(dot(normal, halfDir), 0f, 1f);
    let dotVH = clamp(dot(viewDir, halfDir), 0f, 1f);
    let F = F_Schlick(specularColor, 1f, dotVH);
    let G = G_BlinnPhong_Implicit();
    let D = D_BlinnPhong(shininess, dotNH);
    return F * (G * D);
}
`

export const directBlinnPhong=`
fn RE_Direct_BlinnPhong(
    directLight: IncidentLight,
    geometryNormal: vec3f,
    geometryViewDir: vec3f,
    material: BlinnPhongMaterial,
    reflectedLight: ptr<function, ReflectedLight>,
) {
    let dotNL = clamp(dot(geometryNormal, directLight.direction), 0f, 1f);
    let irradiance = directLight.color * dotNL;
    (*reflectedLight).directDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
    let BRDF_BlinnPhongResult = BRDF_BlinnPhong(directLight.direction, geometryViewDir, geometryNormal,
        material.specularColor, material.specularShininess);
    (*reflectedLight).directSpecular += irradiance * BRDF_BlinnPhongResult * material.specularStrength;
}
`

export const bentShoot=`
fn bentShoot(root: vec3f, lengthM: f32, point: vec3f, freeEnd: f32) -> vec3f {
    let wind = scene.groveWind;
    let speed2_ = dot(wind, wind);
    let activeRange = 1f - smoothstep(107f, 248f, distance(scene.plantEye, root));
    let height = max(0f, point.y - root.y);
    if (activeRange < 0.0001f || height < 0.002f || speed2_ < 0.0001f) {
        return vec3f(0f);
    }
    let axis = wind * inverseSqrt(speed2_);
    let side = vec2f(-axis.y, axis.x);
    let pressure = gustPressure(root.xz);
    let compliance = speed2_ / (231f + speed2_);
    let herb = 1f - smoothstep(0.74f, 3.27f, lengthM);
    let level = min(1.08f, height / max(0.061f, lengthM));
    let top = 0.5f * height * level * (3f - level) * (0.093f + 0.123f * herb) * compliance;
    let branch = point.xz - root.xz;
    let reach = length(branch);
    let sway = sin(dot(root.xz, vec2f(0.517f, -0.872f)) + (1.433f + herb * 2.12f) * scene.groveClock
        - 1.734f * level);
    let across = 0.221f * sway + 0.142f * sin(0.592f * scene.groveClock + root.z * 0.816f);
    let flex = min(1f, height) * min(5f, reach) * 0.026f * compliance;
    var flutter = 0f;
    if (freeEnd > 0f && height > 0.011f) {
        let fine = 1f - smoothstep(21f, 79f, distance(scene.plantEye, point));
        let phase = dot(point, vec3f(1.976f, 1.27f, 0.852f));
        let ripple = sin(3.881f * scene.groveClock + phase + 0.512f * pressure);
        let tip = sin(8.626f * scene.groveClock + dot(point, vec3f(4.14f, -5.56f, 9.65f)));
        let light = speed2_ / (28f + speed2_);
        flutter = freeEnd * min(height, 0.757f) * (0.031f + 0.052f * herb) * light * (ripple + 0.714f * tip
            * fine);
    }
    let drift = pressure * (top + flex) + top * 0.143f * sway + flutter;
    let shift = (axis * drift + side * (across * top + 0.43f * flutter)) * activeRange;
    let drop = dot(shift, shift) / max(0.036f, 1.852f * height);
    return vec3f(shift.x, 0.47f * flutter * activeRange - drop, shift.y);
}
`

export const foliageCoverage=`
fn foliageCoverage(lighting: bool) {
    let root = (scene.modelMatrix * instanceMatrix[3]).xyz;
    let height = instanceMatrix[1][1u] * 10f;
    let scale = clamp(min(0.289f + 0.097f * height, 0.51f + 0.049f * height), 0.31f, 1.48f)
        * scene.foliageQuality;
    let range = distance(root + vec3f(0f, height * 0.36f, 0f), scene.plantEye);
    let d = range / scale;
    vertexOut.foliageLevel = vec2f(smoothstep(scene.foliageRange.z, scene.foliageRange.w, d),
        smoothstep(scene.foliageRange.x, scene.foliageRange.y, d));
    var limitChoice: f32;
    if (height < 1.455f) {
        limitChoice = 47f;
    } else {
        limitChoice = select(500f, 77f, height < 4.72875f);
    }
    let limit = max(scene.standRange, limitChoice);
    let condition = scene.standRange > 178f && scene.standRange < 300f;
    vertexOut.foliageLevel.x = max(vertexOut.foliageLevel.x, smoothstep(limit - select(14f, 32f, condition),
            limit, range));
    if (lighting) {
        vertexOut.foliageLevel.x = max(vertexOut.foliageLevel.x, smoothstep(273f, 310f, range));
    }
}
`

export const canopyRank=`
fn canopyRank() -> f32 {
    let p = vec2u(fragmentIn.position.xy);
    var h = (p.x >> bitcast<u32>(2u)) + ((p.y >> bitcast<u32>(2u)) << bitcast<u32>(16u));
    h = (h ^ (h >> bitcast<u32>(16u))) * 2146121005u;
    h = (h ^ (h >> bitcast<u32>(15u))) * 2221713035u;
    h = h ^ (h >> bitcast<u32>(16u));
    var pair = vec2f(p & vec2u(1u));
    if ((h & 1u) == 1u) {
        pair = pair.yx;
    }
    var group = vec2f((p >> bitcast<vec2u>(vec2(1u))) & vec2u(1u));
    if ((h & 2u) == 2u) {
        group = group.yx;
    }
    let delta = vec2f(f32((h >> bitcast<u32>(1u)) & 255u), f32((h >> bitcast<u32>(9u)) & 255u)) * 0.00025882354f
        - vec2(0.033f);
    let rank = f32(h >> bitcast<u32>(17u)) * 0.000030517578f + dot(pair, vec2f(0.5f, 0.25f) + delta) + dot(group,
        vec2f(0.125f, 0.0625f));
    return fract(rank + scene.canopySample.z * 0.15915494f);
}
`

export const transmittedLeaf=`
fn transmittedLeaf(forward: f32) -> vec3f {
    return vec3f(0.629f, 0.489f, 0.063f) * (0.047f + 2.187f * forward);
}
`

export const skyWindow=`
fn skyWindow(forward: f32) -> vec3f {
    return mix(vec3f(6.44f, 6.11f, 5.93f), vec3f(15.31f, 9.39f, 3.42f), vec3(forward));
}
`

export const grazingSky=`
fn grazingSky(sky: f32, gap: f32) -> f32 {
    let opening = 0.079f + 0.957f * smoothstep(0.258f, 0.507f, sky + 0.061f * gap);
    let wrap = 1.92f - 1.147f * smoothstep(0.288f, 0.773f, sky);
    return sky * sky * opening * wrap;
}
`

export const leafForward=`
fn leafForward(ray: vec3f) -> f32 {
    let c = max(0f, dot(ray, scene.sunVector));
    let t = c * c * c;
    return t * t;
}
`

export const grazingDaylight=`
fn grazingDaylight() -> f32 {
    let low = smoothstep(-0.004f, 0.011f, scene.sunVector.y) * (1f - smoothstep(0.018f, 0.204f,
            scene.sunVector.y));
    return scene.weatherMode * low * (1f - smoothstep(0.518f, 0.873f, scene.cloudCover));
}
`

export const directLambertTreeBlade=`
fn RE_Direct_Lambert(
    directLight: IncidentLight,
    geometryNormal: vec3f,
    geometryViewDir: vec3f,
    material: LambertMaterial,
    reflectedLight: ptr<function, ReflectedLight>,
) {
    let nl = dot(geometryNormal, directLight.direction);
    let front = max(nl, 0f);
    var dotNL = front;
    if (fragmentIn.leafUV.x >= 0f || fragmentIn.leafUV.x < -2.99f) {
        let dye = material.diffuseColor;
        let path = dot(geometryViewDir, directLight.direction);
        var forward = max(0f, -path);
        forward *= forward;
        forward *= forward;
        var H = geometryViewDir + directLight.direction;
        H *= inverseSqrt(max(0.001f, dot(H, H)));
        let nh = max(0f, dot(geometryNormal, H));
        let wet = scene.leafWetness;
        let film = pow(nh, 36f + 39f * wet);
        var fresnel = 1f - max(0f, dot(H, geometryViewDir));
        fresnel *= fresnel;
        var gloss = film * (1f + 3.57f * fresnel * fresnel) * front;
        gloss *= 0.036f + 0.057f * wet;
        let back = max(0f, -nl);
        let thin = 0.028f + 0.626f * back;
        let diffuse = 0.064f + 0.864f * front;
        dotNL = diffuse * (1f - 0.119f * wet);
        let transmitted = dye * vec3f(0.821f, 1.018f, 0.554f) * thin * (0.731f + 0.849f * forward);
        (*reflectedLight).directDiffuse += directLight.color * (BRDF_Lambert(transmitted) + vec3(gloss));
    }
    let irradiance = directLight.color * dotNL;
    (*reflectedLight).directDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
}
`

export const luminous=`
fn luminous(source: vec3f) -> vec3f {
    return source * smoothstep(0.052f, 0.836f, scene.nightLevel) / max(scene.sceneGrade, vec3f(0.009f));
}
`

export const paneReflectance=`
fn paneReflectance(incident: f32, layers: f32) -> f32 {
    let k = sqrt(1.31f + incident * incident);
    let c = vec2f(1f, 2.31f) * incident;
    let ratio = (c - vec2(k)) / (c + vec2(k));
    let f = dot(ratio, ratio) * 0.5f;
    return layers * f / (1f + (layers - 1f) * f);
}
`

export const paneContour=`
// A close pane can spread one texel of the street cube across many
// display pixels. Estimate the silhouette direction from a coarser mip
// and integrate *along* the edge in the sharp mip. The glass, room and
// slats are composed later. A planar capture still replaces this sample.
fn paneContour(q: vec3f, side: f32, mip: f32, centre: vec4f) -> vec4f {
    // Keep the coordinate continuous across cube faces. Either tangent
    // to a face spans one texel per unit, including at oblique windows.
    let a = abs(q);
    let at = q * (0.5f * side / max(a.x, max(a.y, a.z)));
    let dx = dpdx(at);
    let dy = dpdy(at);
    let footprint = max(dot(dx, dx), dot(dy, dy));
    let strength = (1f - smoothstep(0.109f, 0.779f, footprint))
        * (1f - smoothstep(0.01f, 0.53f, scene.nightLevel));
    let rgb = vec3f(0.213f, 0.715f, 0.072f);
    let local = dot(rgb, centre.xyz);
    var luma = local;
    if (strength > 0f) {
        luma = dot(rgb, textureSampleLevel(reflectedStreetMap, reflectedStreetSampler, q, 1.61f).xyz);
    }
    // Map the tangent to a line of constant brightness into cube texels.
    // Use the area scale to reject noise and nearly flat regions.
    let direction = dx * dpdy(luma) - dy * dpdx(luma);
    let length2 = dot(direction, direction);
    let area = cross(dx, dy);
    let threshold = max(luma, 0.115f);
    let norm = max(0.000000001f, dot(area, area) * threshold * threshold);
    // A slender rail can be entirely absent from the coarser level.
    // Only follow its tangent when the two levels still agree. Allow
    // darker features more latitude as sky light spreads into them.
    let contrast = abs(local - luma) / max(0.115f, max(local, luma * 1.75f));
    let trust = 1f - smoothstep(0.36f, 0.54f, contrast);
    let amount = strength * trust * smoothstep(0.0009f, 0.0169f, length2 / norm);
    if (amount < 0.01f) {
        return centre;
    }
    let shift = direction * (1.126f * inverseSqrt(length2));
    let left = textureSampleLevel(reflectedStreetMap, reflectedStreetSampler, at - shift, mip);
    let right = textureSampleLevel(reflectedStreetMap, reflectedStreetSampler, at + shift, mip);
    return mix(centre, (left + right) * 0.5f, 0.634f * amount);
}
`

// The home and apartment variants share the contour filter. Only the
// domestic casements have measured offsets and a planar capture.
function plate(casement,residential=casement){
  const extra=casement?', offset: vec3f':''
  const filter=residential?`
    if (clearPane && side > 2f && scene.nightLevel < 0.53f) {
        capture = paneContour(q, side, mip, capture);
    }`:''
  const anchor=casement?`let centre = delta - offset;
    let distance2_ = dot(centre, centre);`:'let distance2_ = dot(delta, delta);'
  return (residential?paneContour:'')+`
// A clear, large shop window resolves a finer reflection than old float
// glass. Even there, always filter the projected footprint of the probe.
fn windowPlate(${residential?'clearPane: bool, ':''}ray: vec3f, outward: vec3f, toEye: vec3f, gloss: f32, minLevel: f32${extra}) -> vec3f {
    let side = f32(vec2i(textureDimensions(reflectedStreetMap, 0i)).x);
    let delta = scene.cameraPosition - scene.probeOrigin - viewToWorldRotation() * toEye;
    ${anchor}
    let r = normalize(ray);
    var q = r;
    if (distance2_ < 1521f) {
        let axis = normalize(vec3f(outward.x, 0.0001f, outward.z));
        let horizon = max(1f, log2(max(side, 2f)) - 3.36f);
        let invD = textureSampleLevel(reflectedStreetMap, reflectedStreetSampler, axis + vec3f(0f, 0.028f, 0f),
            horizon).w;
        let d = 12f / max(invD, 0.027f) - 12f;
        let range = mix(18.75f, clamp(d, 7.54f, 42f), 0.657f * smoothstep(0f, 0.058f, invD));
        let behind = max(3f, range - dot(delta, axis));
        let valid = 1f - smoothstep(16f, 39f, sqrt(distance2_));
        let gain = max(0f, dot(r, axis)) * valid / behind;
        q = normalize(r + delta * gain);
    }
    let dx = dpdx(q);
    let dy = dpdy(q);
    let spread = sqrt(max(dot(dx, dx), dot(dy, dy)));
    let mip = clamp(log2(max(1f, side * max(0.57f * spread, gloss))), minLevel, 4.16f);
    ${residential?'var':'let'} capture = textureSampleLevel(reflectedStreetMap, reflectedStreetSampler, q, mip);${filter}
    var environment = capture.xyz;
    if (scene.weatherMode > 0.5f && r.y > -0.082f) {
        let openSky = 1f - smoothstep(0.028f, 0.094f, capture.w);
        let fade = smoothstep(-0.082f, 0.057f, r.y);
        let sky = min(exteriorSky(r, mip + 0.767f), vec3f(5.11f));
        environment = mix(environment, sky, vec3(openSky * fade * 0.895f));
    }
    ${casement?windowMirror:''}
    return environment;
}
`
}

const windowMirror=`
    // Match the plane in eye-relative metres. Undo normal quantization
    // without undoing the optical distortion of the individual glass.
    let eye = viewToWorldRotation() * toEye;
    let other = dot(scene.sidePlane.xyz, outward) > 0.9998f &&
        abs(dot(scene.sidePlane.xyz, eye) - scene.sidePlane.w) < 0.071f;
    let plane = select(scene.panePlane, scene.sidePlane, other);
    let projection = select(scene.paneScale, scene.sideScale, other);
    let motion = select(scene.paneShift, scene.sideShift, other);
    let n = plane.xyz;
    let incident = normalize(eye);
    let exactRay = normalize(ray + (reflect(-incident, n) - reflect(-incident, outward)));
    let d = max(0.13f, dot(exactRay, n));
    let right = vec3f(-n.z, 0f, n.x);
    let scale = projection.xy / d;
    let slope = vec2f(dot(exactRay, right), exactRay.y) / d;
    var uv = slope * projection.xy + projection.zw;
    let extent = vec2f(select(textureDimensions(paneCaptureMap, 0i), textureDimensions(sideCaptureMap, 0i), other));
    let pixels = uv * extent;
    let du = dpdx(pixels);
    let dv = dpdy(pixels);
    let separation = abs(dot(eye, n) - plane.w);
    let edge = 0.5f - max(abs(uv.x - 0.5f), abs(uv.y - 0.5f));
    if (dot(n, outward) > 0.9998f && separation < 0.071f && edge > 0f) {
        let lens = max(scale.x * extent.x, scale.y * extent.y) * max(0.00042f, gloss);
        let level = log2(max(lens, 0.73f * sqrt(max(dot(du, du), dot(dv, dv)))));
        // Between captures the virtual eye moves with the walker.
        // Reproject by the axial distance of each hit. Sky points have
        // zero disparity. Keep derivatives on the undistorted footprint
        // so depth discontinuities do not blur the entire reflected edge.
        let moved = motion.xyz;
        if (dot(moved, moved) > 0.0000001f) {
            var z: f32;
            if (other) { z = textureLoad(sideDepth, vec2i(uv * extent), 0i); }
            else { z = textureLoad(paneDepth, vec2i(uv * extent), 0i); }
            let parallax = (moved.xy - slope * moved.z) * projection.xy;
            uv += parallax * ((1f - z) / motion.w);
        }
        var sharp: vec3f;
        if (other) { sharp = textureSampleLevel(sideCaptureMap, sideCaptureSampler, uv, max(level, minLevel)).xyz; }
        else { sharp = textureSampleLevel(paneCaptureMap, paneCaptureSampler, uv, max(level, minLevel)).xyz; }
        let border = 0.5f - max(abs(uv.x - 0.5f), abs(uv.y - 0.5f));
        let coverage = smoothstep(0f, 0.049f, border) * (1f - smoothstep(0.052f, 0.071f, separation));
        environment = mix(environment, sharp, vec3(coverage));
    }
`

export const casementView=plate(true)
export const elevationView=plate(false,true)
export const windowView=`
fn windowView(ray: vec3f, outward: vec3f, toEye: vec3f, gloss: f32) -> vec3f {
    return windowPlate(ray, outward, toEye, gloss, 0.487f);
}
`+plate(false)

export const paneReflection=`
fn paneReflection(ray: vec3f, roughness: f32, toEye: vec3f) -> vec3f {
    let size = f32(vec2i(textureDimensions(reflectedStreetMap, 0i)).x);
    let v = normalize(ray);
    let x = dpdx(v);
    let y = dpdy(v);
    let radius = max(roughness, 0.56f * sqrt(max(dot(x, x), dot(y, y))));
    let mip = clamp(log2(max(1f, radius * size)), 0.317f, 3.772f);
    let streetRayResult = streetRay(v, toEye, mip);
    var energyChoice = textureSampleLevel(reflectedStreetMap, reflectedStreetSampler, streetRayResult, mip).xyz;
    if (scene.weatherMode > 0.5f && v.y > -0.04f) {
        let energy = dot(energyChoice, vec3f(0.212f, 0.693f, 0.095f));
        let clear = smoothstep(0.038f, 0.816f, energy) * smoothstep(-0.04f, 0.212f, v.y);
        let sky = min(exteriorSky(v, mip + 1.216f), vec3f(5.6f));
        energyChoice = mix(energyChoice, sky, vec3(clear * 0.846f));
    }
    return energyChoice;
}
`

export const stripe=`
fn stripe(d: f32, width: f32) -> f32 {
    let aa = max(0.00045f, 0.61f * fwidth(d));
    return 1f - smoothstep(width - aa, width + aa, abs(d));
}
`

export const getIBLIrradianceFar=`
fn getIBLIrradiance(normal: vec3f) -> vec3f {
    let worldNormal = transformNormalByInverseViewMatrix(normal, scene.viewMatrix);
    let envMapColor = textureSampleLevel(envMapTexture, envMapSampler, scene.envMapRotation * worldNormal, 6f);
    return envMapColor.xyz * 3.1415927f * scene.envMapIntensity;
}
`

export const roughnessToMipRoad=`
fn roughnessToMip(roughness: f32) -> f32 {
    let r = clamp(roughness, 0f, 1f);
    return 6f * r * (2f - r);
}
`
