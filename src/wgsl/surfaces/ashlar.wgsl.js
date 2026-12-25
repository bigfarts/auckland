import * as Shading from './shading.wgsl.js'

// Weathering of cut stone. Keep the tooling in the individual block's
// frame and the rain trails in a continuous gravity-aligned projection.
export const ashlar=`
@fragment
fn main(stageData: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
${Shading.clearcoat}
    var reflectedLight: ReflectedLight;
    let totalEmissiveRadiance = scene.emissive;
    let coursed = fragmentIn.vMapUv.x >= 512f && fragmentIn.vMapUv.x < 1024f;
    let st = fragmentIn.vMapUv - vec2f(select(0f, 768f, coursed), 0f);
    let p = scene.cameraPosition - (vec4f(fragmentIn.vViewPosition, 0f) * scene.viewMatrix).xyz;
    let face = vec2f((p.x + 0.842f * p.z), p.y);
    let grain = textureSample(mapMap, mapSampler, st * 1.08f).xyz;
    let rotated = mat2x2f(vec2f(0.652f, -0.758f), vec2f(0.758f, 0.652f)) * st;
    let cut = textureSample(vesiclesMap, vesiclesSampler, rotated * 1.37f).g;
    let pits = textureSample(mapMap, mapSampler, rotated * 3.628f).z;
    // Blend local and building coordinates to desynchronise stacked returns.
    let stoneUV = st * vec2f(1.183f, 1.276f) + p.xy * vec2f(0.344f, 0.442f) + p.zy * vec2f(0.231f, -0.073f);
    let spore = textureSample(lichenMap, lichenSampler, stoneUV).g;
    let streak = textureSample(vesiclesMap, vesiclesSampler, face * vec2f(0.331f, 0.072f)).g;
    let drip = textureSample(mapMap, mapSampler, face * vec2f(0.926f, 0.076f)).z;
    let film = clamp(1.082f - streak * 0.92f - drip * 0.323f, 0.57f, 1.01f);
    let dark = 1f - smoothstep(0.078f, 0.283f, fragmentIn.vColor.g);
    let microRelief = clamp(0.519f + grain.z * 0.43f + pits * 0.36f + cut * 0.85f, 0.49f, 1.52f);
    let speck = smoothstep(0.12f, 0.138f, spore * 0.681f + cut * 0.16f + pits * 0.041f + grain.z * 0.017f);
    let lichen = speck * (0.17f + 0.94f * dark);
    let shade = mix(1f, film, 0.62f + 0.32f * dark);
    let mineral = vec3f(1.008f, 1f, 0.98f) * mix(1f, microRelief, 0.55f + 0.43f * dark) * shade;
    let rain = clamp(1.01f - (1f - film) * 0.877f - (0.45f - pits) * 0.276f, 0.53f, 1.165f);
    let cleaned = mineral * (vec3f(1f) + vec3f(2.05f, 2.18f, 1.39f) * lichen);
    var pigment = fragmentIn.vColor.xyz * cleaned * mix(1f, rain, 0.3f + 0.7f * dark);
    // Oxidised bronze shares the dampness field but burnishes where the
    // finish wears away from high points. The branch is uniform by draw.
    if (scene.metalness > 0.5f) {
        let oxide = smoothstep(0.14f, 0.42f, cut + spore * 0.81f + 0.095f * grain.z - 0.13f * film);
        let verdigris = vec3f(0.091f, 0.209f, 0.17f) * (0.66f + 0.83f * grain.z);
        pigment = mix(fragmentIn.vColor.xyz * rain, verdigris, vec3(oxide * 0.82f));
    }
    // Metric ashlar band. Joints stay in register through buttress returns
    // and both halves of a gable. Filter in metres before selecting courses
    // so staggered vertical seams cannot inflate derivatives across a bed.
    let footprint = max(fwidth(st), vec2f(0.0008f));
    var bevel = vec2f(0f);
    if (coursed) {
        let row = floor(st.y / 0.227f);
        let size = vec2f(0.684f + 0.127f * fract(row * 0.731f), 0.227f);
        let offset = vec2f(fract(row * 0.5481f), 0f);
        let grid = st / size + offset;
        // Share each joint across its two neighbours. Avoid a ruler-straight
        // repetition of the same stretchers along the entire elevation.
        let edgeId = floor(grid.x + 0.5f);
        let noise = fract((edgeId * 0.527f + row * 0.197f) *
            (1.317f + edgeId * 0.127f + row * 0.321f));
        let shift = (noise - 0.5f) * 0.311f * (1f - 2f * abs(grid.x - edgeId));
        let block = grid + vec2f(shift, 0f);
        let cell = floor(block);
        let grainId = fract((cell.x * 0.173f + cell.y * 0.619f) *
            (3.872f + cell.x * 0.217f + cell.y * 0.739f));
        let gap = fract(block) - vec2f(0.5f);
        let edge = (vec2f(0.5f) - abs(gap)) * size;
        let radius = footprint * 0.57f;
        let chip = (pits - 0.4f) * 0.005f + (cut - 0.4f) * 0.004f;
        let lip = vec2f(0.0065f + chip);
        let band = vec2f(1f) - smoothstep(lip - radius, lip + radius, edge);
        let amount = min(vec2f(1f), 0.023f / footprint);
        let line = max(band.x * amount.x, band.y * amount.y);
        let fade = 1f - smoothstep(0.064f, 0.26f, max(footprint.x, footprint.y));
        let stoneTone = mix(0.787f, 1.182f, grainId) * mix(0.837f, 1.097f, cut);
        let lime = vec3f(0.939f, 0.921f, 0.883f);
        pigment = mix(pigment, fragmentIn.vColor.xyz * mineral, 0.72f)
            * mix(0.947f, stoneTone, fade) * mix(vec3f(1f), lime * 0.635f, line);
        let shoulder = vec2f(1f) - smoothstep(lip, lip + vec2f(0.015f) + radius, edge);
        bevel = sign(gap) * (shoulder - band * 0.67f) * amount * 0.347f;
    }
    var diffuseColor = vec4f(scene.diffuse * pigment, scene.opacity);
    let roughnessFactor = min(0.962f, scene.roughness + dark * 0.093f + 0.075f * (grain.z - 0.5f));
    let metalnessFactor = scene.metalness;
${Shading.basisLawn}
    let mapN = textureSample(normalMapTexture, normalMapSampler, fragmentIn.vNormalMapUv * 2.13f).xyz
        * 2f - vec3(1f);
    let relief = (grain.xy * 2f - vec2(1f)) * (0.266f + 0.422f * dark) * (1f - scene.metalness);
    normal = normalize(tbn * vec3f(mapN.xy * scene.normalScale + relief + bevel, mapN.z));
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
    fragmentColor = vec4f(outgoingLight, 0.375f);
    return linearToOutputTexel(fragmentColor);
}
`
