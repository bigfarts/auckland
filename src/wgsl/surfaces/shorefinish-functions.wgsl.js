export const shoreFinish=`
fn shoreFinish(p: vec2f, label: f32, beach: f32, tint: vec3f, grass: vec3f, col: ptr<function, vec3f>) -> bool {
    (*col) = grass;
    let n = normalize(fragmentIn.terrainFrame.xyz);
    let y = fragmentIn.terrainFrame.w;
    let inBeach = 1f;
    let low = 1f - smoothstep(14f, 55f, y);
    let bank = 1f - smoothstep(0.411f + 0.117f * low, 0.591f + 0.175f * low, n.y);
    if (inBeach < 0.018f && bank < 0.002f && label < 0.41f) {
        return false;
    }
    let iron = tasmanSand(p);
    let volcanic = iron * smoothstep(-19600f, -14350f, p.y) * (1f - smoothstep(22000f, 27000f, p.y));
    let shadow = clamp((dot(tint, vec3f(0.23f, 0.69f, 0.08f)) - 0.089f) * 0.76f, -0.061f, 0.21f);
    let rot = mat2x2f(vec2f(0.807f, -0.59f), vec2f(0.59f, 0.807f)) * p;
    let fold = flecks(p * 0.087f);
    let ripple = flecks(rot * vec2f(0.146f, 0.913f));
    let flecksResult = flecks(p * 0.363f);
    let shelf = flecksResult + 0.281f * flecks(rot * 1.354f) + 0.137f * flecks(p * 5.2f);
    let grain = flecks(rot * 2.41f) + 0.57f * flecks(p * 13.12f);
    let edge = 0.216f * (grain - 0.746f) + 0.461f * (shelf - 0.721f) + 0.148f * (ripple - 0.513f);
    let mapped = smoothstep(0.231f, 0.712f, inBeach + 0.72f * edge) * smoothstep(0.017f, 0.21f, inBeach);
    let ledge = clamp(inBeach - 1f, 0f, 1f);
    let mixId = vec3f(1f, 0f, 0f) / vec3(max(0.018f, min(1f, inBeach)));
    let stone = smoothstep(0.336f, 0.846f, mixId.x + edge) * mapped;
    let silt = clamp(max(0f, mixId.y - ledge) + edge * 0.464f, 0f, 1f) * mapped;
    let pebbles = smoothstep(0.033f, 0.205f, mixId.x) * (1f - stone) * mapped;
    let dune = smoothstep(0.107f, 0.186f, beach) * (1f - smoothstep(0.216f, 0.314f, beach)) * mapped;
    let strand = y - 0.271f + 0.117f * (grain - 0.73f) + 0.254f * (shelf - 0.732f);
    let intertidal = 1f - smoothstep(0.021f, 0.647f, strand);
    let wet = 1f - smoothstep(0.107f, 1.578f + 0.46f * ripple, strand + 0.091f * grain);
    let steep = bank * 0.904f + 0.37f * fold + 0.43f * shelf + 0.114f * grain - 0.601f;
    var rock = max(stone, smoothstep(0.193f, 0.698f, steep) * smoothstep(0.016f, 0.39f, bank));
    rock = max(rock, mapped * smoothstep(0.067f, 0.384f, 1f - n.y) * smoothstep(1.04f, 4.28f, y));
    if (volcanic > 0.02f && n.y < 0.97f) {
        let face = 1f - smoothstep(0.697f, 0.951f, n.y + 0.169f * fold - 0.139f * shelf);
        let grassPatch = smoothstep(0.013f, 0.062f, tint.y - tint.x) * smoothstep(0.343f, 0.854f, n.y);
        rock = max(rock, face * volcanic * (1f - 0.873f * grassPatch));
    }
    shoreWeight = max(mapped, rock);
    if (shoreWeight < 0.007f) {
        return label >= 0.41f;
    }
    let viewer = viewToWorldRotation() * fragmentIn.vViewPosition;
    let eye = vec3f(viewer.x * 0.9240774f + viewer.z * 0.38220546f, viewer.y, viewer.z * 0.9240774f
        - viewer.x * 0.38220546f);
    let dist = length(viewer);
    let close = 1f - smoothstep(7f, 15.2f, dist);
    var albedo = vec3f(0.111f);
    var micro = vec3f(0f);
    var gloss = 0.92f;
    if (rock < 0.997f) {
        let spill = clamp(0.173f + 0.247f * shelf + 0.661f * pebbles - 0.214f * silt, 0f, 0.956f);
        let drift = rot / vec2(2.363f);
        let ray = mat2x2f(vec2f(0.807f, -0.59f), vec2f(0.59f, 0.807f)) * eye.xz * close * 0.0056f
            / vec2(max(0.69f, eye.y));
        let fine = scanGrain(drift, ray, 13f, vec3f(0f, 0f, 1f));
        let pValue = vec3f((p / vec2(1.492f)), 14f);
        let rough = textureSample(normalLayersMap, normalLayersSampler, vec2f(pValue.xy), i32(pValue.z)).xyz;
        let field = flecks(rot * 0.039f) + 0.392f * fold + 0.193f * ripple;
        let wash = smoothstep(0.32f, 1.122f, field + 0.223f * shelf - 0.141f * grain);
        var quartz = mix(vec3f(0.157f, 0.115f, 0.071f), vec3f(0.339f, 0.261f, 0.167f), vec3(wash));
        let pale = smoothstep(0.247f, 0.731f, tint.x);
        quartz *= mix(vec3f(0.796f, 0.761f, 0.709f), vec3f(1.141f, 1.17f, 1.219f), vec3(pale));
        var bands: f32;
        if (iron > 0.001f) {
            bands = flecks(vec2f(1.562f * y + 0.328f * fold, p.y * 0.018f));
        } else {
            bands = 0.5f;
        }
        let dry = smoothstep(0.06f, 2.476f, strand + 0.194f * fold - 0.319f * ripple);
        let tail = smoothstep(0.022f, 0.751f, dry + 0.153f * bands);
        let magnetite = mix(vec3f(0.021f, 0.019f, 0.018f), vec3f(0.076f, 0.062f, 0.042f),
            vec3(0.232f * wash + 0.321f * bands + 0.447f * tail));
        let mud = mix(vec3f(0.095f, 0.078f, 0.063f), vec3f(0.154f, 0.144f, 0.121f), vec3(wash));
        albedo = mix(quartz, magnetite, vec3(iron));
        albedo = mix(albedo, mud, vec3(silt));
        albedo = mix(albedo, vec3f(0.185f, 0.176f, 0.153f), vec3(pebbles * 0.823f));
        albedo *= 1f + 0.16f * dune + 0.174f * (grain - 0.757f) + shadow;
        let saltLightResult = saltLight(fine.z);
        let saltLightResult2 = saltLight(rough.z);
        albedo *= mix(saltLightResult, saltLightResult2, spill);
        let pool = intertidal * (1f - smoothstep(0.241f, 0.546f, shelf));
        let receding = 1f - smoothstep(0.062f, 0.453f + 0.168f * iron, strand);
        albedo *= 1f - 0.676f * wet - 0.062f * pool - 0.146f * receding - 0.057f * intertidal;
        gloss = 0.913f - 0.459f * wet - 0.181f * intertidal - 0.177f * receding - 0.057f * pool;
        let sheen = receding * smoothstep(0.824f, 0.973f, n.y);
        let grazing = 1f - clamp(abs(eye.y) / max(1f, dist), 0f, 1f);
        albedo += vec3f(0.023f, 0.039f, 0.067f) * sheen * pow(grazing, 3.58f - 0.463f * iron);
        let fineN = mat2x2f(vec2f(0.807f, 0.59f), vec2f(-0.59f, 0.807f)) * (fine.xy * 2f - vec2(1f));
        let fineNValue = mix(fineN, (rough.xy * 2f - vec2(1f)) * 1.23f, vec2(spill)) * (0.808f - 0.315f * wet
            - 0.095f * pool - 0.327f * receding);
        micro.x = fineNValue.x;
        micro.z = fineNValue.y;
        let mark = 1.438f + 0.511f * iron + 0.061f * sin(0.171f * p.x - 0.118f * p.y) + 0.044f * sin(0.307f * p.x
            + 0.491f * p.y);
        let curl = abs(y - mark + 0.053f * (grain - 0.714f) + 0.044f * (shelf - 0.706f));
        let line = 1f - smoothstep(0.029f, 0.171f, curl);
        let chips = smoothstep(0.011f, 0.694f, shelf + 0.388f * grain + 0.214f * fold - 0.732f);
        let density = (0.151f + 0.742f * line + 0.048f * intertidal) * (0.052f + 0.982f * chips * chips);
        albedo *= 1f - (0.224f + 0.202f * iron) * line * (0.146f + 0.856f * chips);
        if (close > 0.002f) {
            let fineSand = flecks(p * 116.24f) + 0.53f * flecks(rot * 47.46f) - 0.765f;
            let albedoChoice = 1f - smoothstep(0.649f, 2.163f, length(fwidth(p)) * 113f);
            albedo *= 1f + 0.425f * albedoChoice * fineSand;
            micro += vec3f(-0.135f, 0f, 0.089f) * fineSand * albedoChoice;
        }
        if (close > 0.01f && mixId.z > 0.227f && silt < 0.467f) {
            shellGrit(p, density, iron, wet, length(fwidth(p)) * 16f, &albedo, &micro);
        }
    }
    if (rock > 0.003f) {
        var h = y + 0.022f * p.x - 0.051f * p.y + 0.27f * fold + 0.042f * shelf;
        let cone = p - vec2f(5605f, -3114f);
        let radius = length(cone);
        let tuff = (1f - smoothstep(296f, 327f, radius)) * smoothstep(5503f, 5587f, p.x);
        if (tuff > 0.01f) {
            let dip = radius * 0.207f + 0.36f * fold + 0.096f * shelf + 0.025f * grain;
            h = mix(h, y + dip, tuff);
        }
        var fissure = 0f;
        var basin = 0f;
        if (volcanic > 0.014f) {
            let r = vec2f(0.719f * p.x + 0.829f * p.y, y);
            let f = r * vec2f(0.187f, 0.098f);
            let u = flecks(f + vec2(fold));
            let v = flecks(f * 0.461f + vec2(u * 0.197f));
            let t = flecks(vec2f(r.x * 0.624f, r.y * 0.348f + v));
            basin = 0.556f * v + 0.316f * u + 0.128f * t;
            h += volcanic * (basin * 5.6f + fold * 0.668f + 0.117f * shelf + grain * 0.13f + r.x * 0.079f);
            let fluting = flecks(vec2f(f.x * 1.91f + v * 0.626f, f.y * 0.51f + u * 0.29f));
            fissure = 1f - smoothstep(0f, 0.233f, 0.18f * fluting + 0.82f * abs(fluting - 0.463f));
        }
        var ux = vec2f(p.y + fold * 0.452f, h) * vec2f(0.115f, 0.216f);
        var uz = vec2f(p.x + fold * 0.412f, h) * vec2f(0.115f, 0.216f);
        ux = mix(ux, vec2f(ux.x * 1.372f + basin * 0.36f, ux.y * 0.506f), vec2(volcanic));
        uz = mix(uz, vec2f(uz.x * 1.479f + basin * 0.39f, uz.y * 0.479f), vec2(volcanic));
        let uy = rot * 0.367f;
        var weights = n * n;
        weights *= weights;
        weights /= vec3(max(0.01f, weights.x + weights.y + weights.z));
        let shift = eye * close * 0.076f / vec3(max(0.78f, dot(eye, n)));
        let wallX = scanGrain(ux, shift.zy * vec2f(0.115f, 0.216f), 11f, vec3f(1f, 0f, 0f));
        let wallZ = scanGrain(uz, shift.xy * vec2f(0.115f, 0.216f), 11f, vec3f(1f, 0f, 0f));
        let top = scanGrain(uy, mat2x2f(vec2f(0.807f, -0.59f), vec2f(0.59f, 0.807f)) * shift.xz * 0.284f, 12f,
            vec3f(0f, 1f, 0f));
        let pValue2 = vec3f((vec2f(p.x + p.y * 0.529f, h + rot.x * 0.434f) * 0.683f), 12f);
        let grit = textureSample(normalLayersMap, normalLayersSampler, vec2f(pValue2.xy), i32(pValue2.z)).xyz;
        let dx = vec3f(0f, wallX.y, wallX.x) * 2f - vec3f(0f, 1f, 1f);
        let dz = vec3f((wallZ.xy * 2f - vec2(1f)), 0f);
        let dy = mat2x2f(vec2f(0.807f, 0.59f), vec2f(-0.59f, 0.807f)) * (top.xy * 2f - vec2(1f));
        var ridges = dx * weights.x + dz * weights.z + vec3f(dy.x, 0f, dy.y) * weights.y;
        ridges += vec3f(grit.x * 2f - 1f, grit.y * 2f - 1f, grit.x * 2f - 1f) * 0.371f;
        ridges -= n * dot(n, ridges);
        var layer = dot(weights, vec3f(wallX.z, top.z, wallZ.z));
        let width = 0.165f + 0.172f * fold;
        let pocket = flecks(vec2f(rot.x * 0.82f, h * 0.93f)) + 0.392f * flecks(vec2f(rot.y * 0.923f, h * 4.13f));
        let reliefBand = smoothstep(0.34f, 0.42f + width, pocket + 0.275f * layer + 0.168f * shelf);
        let undercut = 1f - smoothstep(0.218f, 0.417f, pocket + 0.23f * layer);
        layer *= 0.813f + 0.214f * reliefBand - 0.113f * undercut;
        let lines = flecks(vec2f(rot.x * 0.051f, h * 1.746f)) + 0.23f * flecks(vec2f(p.y * 0.043f, h * 4.173f));
        let pale2 = smoothstep(0.136f, 0.997f, lines * 0.616f + fold * 0.292f + 0.24f * shelf);
        let sandstone = mix(vec3f(0.067f, 0.048f, 0.034f), vec3f(0.261f, 0.197f, 0.144f), vec3(pale2));
        let basalt = mix(vec3f(0.03f, 0.028f, 0.025f), vec3f(0.117f, 0.102f, 0.089f), vec3(pale2));
        var pigment = mix(sandstone, basalt, vec3(iron));
        let igneous = smoothstep(0.148f, 0.873f, basin * 0.79f + layer * 0.271f + 0.123f * (fold - 0.441f));
        var neck = mix(vec3f(0.031f, 0.027f, 0.023f), vec3f(0.212f, 0.166f, 0.107f), vec3(igneous));
        if (volcanic > 0.014f) {
            let vent = vec2f(0.819f * p.x - 0.621f * p.y, 0.732f * y + 0.149f * fold);
            let cut = flecks(vent * vec2f(0.673f, 0.536f) + vec2f(0.28f * shelf, 0.563f * basin));
            let vein = abs(cut + 0.102f * grain - 0.595f);
            let narrow = 1f - smoothstep(0.001f, 0.033f + 0.009f * fold, vein);
            let lichen = smoothstep(0.697f, 0.967f, cut + 0.18f * grain) * smoothstep(0.193f, 0.487f, n.y);
            neck *= 0.703f + 0.32f * cut + 0.233f * shelf + 0.141f * grain;
            neck *= 1f - narrow * 0.429f;
            neck += vec3f(0.056f, 0.051f, 0.017f) * lichen;
            neck += vec3f(0.041f, 0.026f, 0.008f) * smoothstep(0.537f, 0.806f, cut + 0.092f * shelf) * (0.317f
                + 0.747f * basin);
            neck *= vec3f(1f, 0.957f, 0.891f);
        }
        neck *= 1f - fissure * 0.522f;
        neck *= vec3f(0.821f, 0.814f, 0.828f);
        pigment = mix(pigment, neck, vec3(volcanic));
        if (tuff > 0.01f) {
            let stains = smoothstep(0.327f, 0.921f, grit.z * 0.36f + shelf * 0.46f + fold * 0.24f);
            var ash = mix(vec3f(0.027f, 0.022f, 0.021f), vec3f(0.139f, 0.109f, 0.083f), vec3(pale2));
            ash *= mix(vec3f(0.775f, 0.887f, 0.986f), vec3f(1.251f, 1.018f, 0.863f), vec3(stains));
            let bed = fract(h * 1.927f + 0.098f * layer + 0.037f * grain) - 0.5f;
            let rib = 1f - smoothstep(0.011f, 0.147f, abs(bed));
            let grained = smoothstep(0.214f, 0.816f, 0.57f * layer + 0.294f * grain + 0.419f * grit.z);
            ash *= 0.793f + 0.321f * grained - 0.237f * rib;
            ash *= 1f + wet * 0.352f;
            pigment = mix(pigment, ash, vec3(tuff));
            let edgeNormal = vec3f(0.211f * cone.x / max(1f, radius), 1f, 0.211f * cone.y / max(1f, radius));
            ridges += (edgeNormal - n * dot(n, edgeNormal)) * (0.294f * tuff * sign(bed) * rib);
        }
        let aChoice = p - vec2f(2558f, -8237f);
        let a = abs(aChoice) * vec2f(0.00697f, 0.00241f);
        let pupuke = stone * (1f - smoothstep(0.818f, 1f, max(a.x, a.y)));
        if (pupuke > 0.008f) {
            var flow = mix(vec3f(0.014f, 0.014f, 0.015f), vec3f(0.051f, 0.053f, 0.063f),
                vec3(smoothstep(0.181f, 1.22f, pale2 * 0.561f + fold * 0.42f + grit.z * 0.391f)));
            let curl2 = flecks(aChoice * 1.3f) + 0.53f * flecks(aChoice * 2.274f);
            let rope = fract(aChoice.x * 2.3f + aChoice.y * 5.04f + y * 4.62f + 2.28f * curl2) - 0.43f;
            let foldEdge = smoothstep(0.792f, 1.15f, curl2) * close * smoothstep(0.384f, 0.789f, strand);
            let ridge = 1f - smoothstep(0.003f, 0.141f, abs(rope));
            flow *= 1f - 0.438f * foldEdge * ridge;
            let holes = 1f - smoothstep(0.273f, 0.546f, 0.53f * grit.z + 0.271f * layer + 0.199f * grain);
            let rust = smoothstep(0.59f, 0.994f, shelf + 0.27f * fold);
            flow *= mix(vec3f(1f), vec3f(1.323f, 1.046f, 0.852f), vec3(rust));
            flow *= 0.964f - 0.516f * holes;
            ridges += vec3f(0.243f, 0.174f, 0.336f) * ridge * sign(rope) * foldEdge;
            pigment = mix(pigment, flow, vec3(pupuke));
        }
        layer = mix(layer, 0.37f * layer + 0.296f * grit.z + 0.24f * basin + 0.135f * fold, volcanic);
        pigment *= mix(1f, 0.696f, weights.y);
        let saltLightResult3 = saltLight(layer);
        let saltLightResult4 = saltLight(grit.z);
        pigment *= saltLightResult3 * (0.693f + 0.296f * saltLightResult4);
        pigment *= 0.583f + 0.36f * shelf + 0.104f * grain;
        pigment *= 0.917f + 0.153f * flecks(vec2f(h * 0.11f + rot.y * 0.13f, p.x * 0.414f - p.y * 0.268f));
        let algae = smoothstep(0.456f, 0.882f, shelf + 0.19f * fold) * (1f - smoothstep(0.24f, 2.319f, strand));
        pigment *= mix(vec3f(1f), vec3f(0.541f, 0.701f, 0.518f), vec3(algae));
        pigment *= 1f - 0.652f * wet - 0.091f * intertidal;
        pigment *= mix(vec3f(1f), vec3f(0.523f, 0.572f, 0.469f), vec3(silt * 0.341f));
        if (pupuke > 0.008f) {
            let band = smoothstep(0.023f, 0.267f, strand) * (1f - smoothstep(0.987f, 1.826f, strand));
            let dry2 = 1f - smoothstep(1.245f, 4.526f, strand);
            let density2 = 0.017f + 0.136f * dry2 + 0.626f * band;
            let patchy = clamp(2.673f * shelf + 0.573f * grain + 0.352f * grit.z - 1.973f, 0.017f, 0.989f);
            let cover = density2 * patchy;
            let unresolved = cover * 0.069f;
            let closeShell = 1f - smoothstep(4.5f, 17f, dist);
            var living = unresolved;
            if (closeShell > 0.002f) {
                let uv = mat3x3f(vec3f(0.36f, 0.8f, -0.48f), vec3f(-0.48f, 0.6f, 0.64f), vec3f(0.8f, 0f, 0.6f))
                    * vec3f(aChoice.x, y, aChoice.y) * 29.816f + grit * 0.314f;
                let cell = floor(uv);
                let seed = cell.xz + vec2f(0.719f, 0.277f) * cell.y;
                let r0_ = fleckHash(seed);
                let r1_ = fleckHash(seed + vec2(6.027f));
                let r2_ = fleckHash(seed - vec2(3.372f));
                let delta = fract(uv) - vec3(0.5f) - (vec3f(r0_, r1_, r2_) - vec3(0.5f)) * 0.423f;
                let d = length(delta) + 0.175f * (grit.x - 0.5f);
                let w = 0.163f + 0.209f * r0_;
                let shell = smoothstep(0.009f, 0.126f, d) * (1f - smoothstep(w - 0.096f, w, d));
                let high = shell * smoothstep(-0.073f, 0.049f, cover - fleckHash(seed + vec2(2.27f)));
                living = mix(living, high * (0.28f + 0.62f * r1_), closeShell);
                ridges += transpose(mat3x3f(vec3f(0.36f, 0.8f, -0.48f), vec3f(-0.48f, 0.6f, 0.64f),
                        vec3f(0.8f, 0f, 0.6f))) * delta * high * closeShell;
            }
            pigment = mix(pigment, vec3f(0.295f, 0.277f, 0.216f), vec3(living * pupuke));
            pigment *= 1f + 0.34f * wet * pupuke;
        }
        if (ledge > 0.002f) {
            let support = smoothstep(0.03f, 0.96f, ledge);
            let brightness = 0f;
            let seam = 1f;
            let waterline = mix(vec3f(0.624f, 0.694f, 0.747f), vec3f(1.095f, 1.269f, 1.447f), vec3(1f - wet));
            pigment *= mix(vec3f(1f), waterline * (0.409f + 1.108f * brightness), vec3(support));
            pigment *= 1f - 0.357f * support * seam;
            let show = support * (1f - smoothstep(21f, 63f, dist));
            if (show > 0.005f) {
                let st = mat2x2f(vec2f(0.676f, -0.737f), vec2f(0.737f, 0.676f)) * p;
                let flecksResult10 = flecks(st * 0.494f);
                let warp = 0.19f * flecksResult10 + 0.056f * flecks(st * 1.166f) + 0.029f * grain;
                let bed2 = 0.342f * y + 0.114f * st.y + warp + 0.021f * grit.z;
                let line2 = fract(bed2 + 0.147f) - 0.5f;
                let fault = flecks(st * vec2f(0.692f, 0.186f) + vec2(warp)) + 0.044f * grain - 0.511f;
                let weather = 1f - smoothstep(0.539f, 1f, shelf - 0.11f * layer);
                let reach = 1f - smoothstep(0.427f, 0.974f, abs(line2) * 4.019f);
                let lip = 1f - smoothstep(0.002f, 0.021f, abs(line2));
                let split = (1f - smoothstep(0.011f, 0.054f, abs(fault))) * weather;
                let narrow2 = (1f - smoothstep(0.006f, 0.031f, abs(fault))) * reach;
                let fractures = max(lip, split * 0.91f + narrow2 * 0.094f);
                let bandLip = 1f - smoothstep(0.002f, 0.061f, abs(line2));
                pigment *= 1f - show * (0.49f * fractures + 0.18f * bandLip);
                pigment *= 1f + show * (0.28f * (layer - 0.39f) + 0.145f * (grain - 0.74f));
                let ridge2 = vec3f(0.254f, -0.1f, -0.248f) * sign(line2) * bandLip + vec3f(0.151f, 0.173f, 0.197f)
                    * sign(fault) * split;
                ridges += (ridge2 - n * dot(n, ridge2)) * show;
            }
        }
        micro = mix(micro, ridges * 0.912f, vec3(rock));
        albedo = mix(albedo, pigment, vec3(rock));
        gloss = mix(gloss, 0.836f - 0.267f * wet - 0.19f * intertidal + 0.128f * pupuke * wet, rock);
    }
    let coverage = shoreWeight;
    shoreAlbedo = albedo;
    landSlope *= 1f - coverage;
    rockSlope = micro * coverage;
    landRoughness = mix(landRoughness, max(0.167f, gloss), coverage);
    (*col) = mix(grass, albedo, vec3(coverage));
    return true;
}
`

export const shoreFinishGroundFlat=`
fn shoreFinish(p: vec2f, label: f32, beach: f32, tint: vec3f, grass: vec3f, col: ptr<function, vec3f>) -> bool {
    (*col) = grass;
    let n = normalize(fragmentIn.terrainFrame.xyz);
    let y = fragmentIn.terrainFrame.w;
    let inBeach = dot(fragmentIn.beachSection, vec3f(1f));
    let low = 1f - smoothstep(14f, 55f, y);
    let bank = 1f - smoothstep(0.411f + 0.117f * low, 0.591f + 0.175f * low, n.y);
    if (inBeach < 0.018f && bank < 0.002f && label < 0.41f) {
        return false;
    }
    let iron = tasmanSand(p);
    let volcanic = iron * smoothstep(-19600f, -14350f, p.y) * (1f - smoothstep(22000f, 27000f, p.y));
    let shadow = clamp((dot(tint, vec3f(0.23f, 0.69f, 0.08f)) - 0.089f) * 0.76f, -0.061f, 0.21f);
    let rot = mat2x2f(vec2f(0.807f, -0.59f), vec2f(0.59f, 0.807f)) * p;
    let fold = flecks(p * 0.087f);
    let ripple = flecks(rot * vec2f(0.146f, 0.913f));
    let flecksResult = flecks(p * 0.363f);
    let shelf = flecksResult + 0.281f * flecks(rot * 1.354f) + 0.137f * flecks(p * 5.2f);
    let grain = flecks(rot * 2.41f) + 0.57f * flecks(p * 13.12f);
    let edge = 0.216f * (grain - 0.746f) + 0.461f * (shelf - 0.721f) + 0.148f * (ripple - 0.513f);
    let mapped = smoothstep(0.231f, 0.712f, inBeach + 0.72f * edge) * smoothstep(0.017f, 0.21f, inBeach);
    let ledge = clamp(inBeach - 1f, 0f, 1f);
    let mixId = fragmentIn.beachSection / vec3(max(0.018f, min(1f, inBeach)));
    let stone = smoothstep(0.336f, 0.846f, mixId.x + edge) * mapped;
    let silt = clamp(max(0f, mixId.y - ledge) + edge * 0.464f, 0f, 1f) * mapped;
    let pebbles = smoothstep(0.033f, 0.205f, mixId.x) * (1f - stone) * mapped;
    let dune = smoothstep(0.107f, 0.186f, beach) * (1f - smoothstep(0.216f, 0.314f, beach)) * mapped;
    let strand = y - 0.271f + 0.117f * (grain - 0.73f) + 0.254f * (shelf - 0.732f);
    let intertidal = 1f - smoothstep(0.021f, 0.647f, strand);
    let wet = 1f - smoothstep(0.107f, 1.578f + 0.46f * ripple, strand + 0.091f * grain);
    let steep = bank * 0.904f + 0.37f * fold + 0.43f * shelf + 0.114f * grain - 0.601f;
    var rock = max(stone, smoothstep(0.193f, 0.698f, steep) * smoothstep(0.016f, 0.39f, bank));
    rock = max(rock, mapped * smoothstep(0.067f, 0.384f, 1f - n.y) * smoothstep(1.04f, 4.28f, y));
    if (volcanic > 0.02f && n.y < 0.97f) {
        let face = 1f - smoothstep(0.697f, 0.951f, n.y + 0.169f * fold - 0.139f * shelf);
        let grassPatch = smoothstep(0.013f, 0.062f, tint.y - tint.x) * smoothstep(0.343f, 0.854f, n.y);
        rock = max(rock, face * volcanic * (1f - 0.873f * grassPatch));
    }
    shoreWeight = max(mapped, rock);
    if (shoreWeight < 0.007f) {
        return label >= 0.41f;
    }
    let viewer = viewToWorldRotation() * fragmentIn.vViewPosition;
    let eye = vec3f(viewer.x * 0.9240774f + viewer.z * 0.38220546f, viewer.y, viewer.z * 0.9240774f
        - viewer.x * 0.38220546f);
    let dist = length(viewer);
    let close = 1f - smoothstep(7f, 15.2f, dist);
    var albedo = vec3f(0.111f);
    var micro = vec3f(0f);
    var gloss = 0.92f;
    if (rock < 0.997f) {
        let spill = clamp(0.173f + 0.247f * shelf + 0.661f * pebbles - 0.214f * silt, 0f, 0.956f);
        let drift = rot / vec2(2.363f);
        let ray = mat2x2f(vec2f(0.807f, -0.59f), vec2f(0.59f, 0.807f)) * eye.xz * close * 0.0056f
            / vec2(max(0.69f, eye.y));
        let fine = scanGrain(drift, ray, 13f, vec3f(0f, 0f, 1f));
        let pValue = vec3f((p / vec2(1.492f)), 14f);
        let rough = textureSample(normalLayersMap, normalLayersSampler, vec2f(pValue.xy), i32(pValue.z)).xyz;
        let field = flecks(rot * 0.039f) + 0.392f * fold + 0.193f * ripple;
        let wash = smoothstep(0.32f, 1.122f, field + 0.223f * shelf - 0.141f * grain);
        var quartz = mix(vec3f(0.157f, 0.115f, 0.071f), vec3f(0.339f, 0.261f, 0.167f), vec3(wash));
        let pale = smoothstep(0.247f, 0.731f, tint.x);
        quartz *= mix(vec3f(0.796f, 0.761f, 0.709f), vec3f(1.141f, 1.17f, 1.219f), vec3(pale));
        var bands: f32;
        if (iron > 0.001f) {
            bands = flecks(vec2f(1.562f * y + 0.328f * fold, p.y * 0.018f));
        } else {
            bands = 0.5f;
        }
        let dry = smoothstep(0.06f, 2.476f, strand + 0.194f * fold - 0.319f * ripple);
        let tail = smoothstep(0.022f, 0.751f, dry + 0.153f * bands);
        let magnetite = mix(vec3f(0.021f, 0.019f, 0.018f), vec3f(0.076f, 0.062f, 0.042f),
            vec3(0.232f * wash + 0.321f * bands + 0.447f * tail));
        let mud = mix(vec3f(0.095f, 0.078f, 0.063f), vec3f(0.154f, 0.144f, 0.121f), vec3(wash));
        albedo = mix(quartz, magnetite, vec3(iron));
        albedo = mix(albedo, mud, vec3(silt));
        albedo = mix(albedo, vec3f(0.185f, 0.176f, 0.153f), vec3(pebbles * 0.823f));
        albedo *= 1f + 0.16f * dune + 0.174f * (grain - 0.757f) + shadow;
        let saltLightResult = saltLight(fine.z);
        let saltLightResult2 = saltLight(rough.z);
        albedo *= mix(saltLightResult, saltLightResult2, spill);
        let pool = intertidal * (1f - smoothstep(0.241f, 0.546f, shelf));
        let receding = 1f - smoothstep(0.062f, 0.453f + 0.168f * iron, strand);
        albedo *= 1f - 0.676f * wet - 0.062f * pool - 0.146f * receding - 0.057f * intertidal;
        gloss = 0.913f - 0.459f * wet - 0.181f * intertidal - 0.177f * receding - 0.057f * pool;
        let sheen = receding * smoothstep(0.824f, 0.973f, n.y);
        let grazing = 1f - clamp(abs(eye.y) / max(1f, dist), 0f, 1f);
        albedo += vec3f(0.023f, 0.039f, 0.067f) * sheen * pow(grazing, 3.58f - 0.463f * iron);
        let fineN = mat2x2f(vec2f(0.807f, 0.59f), vec2f(-0.59f, 0.807f)) * (fine.xy * 2f - vec2(1f));
        let fineNValue = mix(fineN, (rough.xy * 2f - vec2(1f)) * 1.23f, vec2(spill)) * (0.808f - 0.315f * wet
            - 0.095f * pool - 0.327f * receding);
        micro.x = fineNValue.x;
        micro.z = fineNValue.y;
        let mark = 1.438f + 0.511f * iron + 0.061f * sin(0.171f * p.x - 0.118f * p.y) + 0.044f * sin(0.307f * p.x
            + 0.491f * p.y);
        let curl = abs(y - mark + 0.053f * (grain - 0.714f) + 0.044f * (shelf - 0.706f));
        let line = 1f - smoothstep(0.029f, 0.171f, curl);
        let chips = smoothstep(0.011f, 0.694f, shelf + 0.388f * grain + 0.214f * fold - 0.732f);
        let density = (0.151f + 0.742f * line + 0.048f * intertidal) * (0.052f + 0.982f * chips * chips);
        albedo *= 1f - (0.224f + 0.202f * iron) * line * (0.146f + 0.856f * chips);
        if (close > 0.002f) {
            let fineSand = flecks(p * 116.24f) + 0.53f * flecks(rot * 47.46f) - 0.765f;
            let albedoChoice = 1f - smoothstep(0.649f, 2.163f, length(fwidth(p)) * 113f);
            albedo *= 1f + 0.425f * albedoChoice * fineSand;
            micro += vec3f(-0.135f, 0f, 0.089f) * fineSand * albedoChoice;
        }
        if (close > 0.01f && mixId.z > 0.227f && silt < 0.467f) {
            shellGrit(p, density, iron, wet, length(fwidth(p)) * 16f, &albedo, &micro);
        }
    }
    if (rock > 0.003f) {
        var h = y + 0.022f * p.x - 0.051f * p.y + 0.27f * fold + 0.042f * shelf;
        let cone = p - vec2f(5605f, -3114f);
        let radius = length(cone);
        let tuff = (1f - smoothstep(296f, 327f, radius)) * smoothstep(5503f, 5587f, p.x);
        if (tuff > 0.01f) {
            let dip = radius * 0.207f + 0.36f * fold + 0.096f * shelf + 0.025f * grain;
            h = mix(h, y + dip, tuff);
        }
        var fissure = 0f;
        var basin = 0f;
        if (volcanic > 0.014f) {
            let r = vec2f(0.719f * p.x + 0.829f * p.y, y);
            let f = r * vec2f(0.187f, 0.098f);
            let u = flecks(f + vec2(fold));
            let v = flecks(f * 0.461f + vec2(u * 0.197f));
            let t = flecks(vec2f(r.x * 0.624f, r.y * 0.348f + v));
            basin = 0.556f * v + 0.316f * u + 0.128f * t;
            h += volcanic * (basin * 5.6f + fold * 0.668f + 0.117f * shelf + grain * 0.13f + r.x * 0.079f);
            let fluting = flecks(vec2f(f.x * 1.91f + v * 0.626f, f.y * 0.51f + u * 0.29f));
            fissure = 1f - smoothstep(0f, 0.233f, 0.18f * fluting + 0.82f * abs(fluting - 0.463f));
        }
        var ux = vec2f(p.y + fold * 0.452f, h) * vec2f(0.115f, 0.216f);
        var uz = vec2f(p.x + fold * 0.412f, h) * vec2f(0.115f, 0.216f);
        ux = mix(ux, vec2f(ux.x * 1.372f + basin * 0.36f, ux.y * 0.506f), vec2(volcanic));
        uz = mix(uz, vec2f(uz.x * 1.479f + basin * 0.39f, uz.y * 0.479f), vec2(volcanic));
        let uy = rot * 0.367f;
        var weights = n * n;
        weights *= weights;
        weights /= vec3(max(0.01f, weights.x + weights.y + weights.z));
        let shift = eye * close * 0.076f / vec3(max(0.78f, dot(eye, n)));
        let wallX = scanGrain(ux, shift.zy * vec2f(0.115f, 0.216f), 11f, vec3f(1f, 0f, 0f));
        let wallZ = scanGrain(uz, shift.xy * vec2f(0.115f, 0.216f), 11f, vec3f(1f, 0f, 0f));
        let top = scanGrain(uy, mat2x2f(vec2f(0.807f, -0.59f), vec2f(0.59f, 0.807f)) * shift.xz * 0.284f, 12f,
            vec3f(0f, 1f, 0f));
        let pValue2 = vec3f((vec2f(p.x + p.y * 0.529f, h + rot.x * 0.434f) * 0.683f), 12f);
        let grit = textureSample(normalLayersMap, normalLayersSampler, vec2f(pValue2.xy), i32(pValue2.z)).xyz;
        let dx = vec3f(0f, wallX.y, wallX.x) * 2f - vec3f(0f, 1f, 1f);
        let dz = vec3f((wallZ.xy * 2f - vec2(1f)), 0f);
        let dy = mat2x2f(vec2f(0.807f, 0.59f), vec2f(-0.59f, 0.807f)) * (top.xy * 2f - vec2(1f));
        var ridges = dx * weights.x + dz * weights.z + vec3f(dy.x, 0f, dy.y) * weights.y;
        ridges += vec3f(grit.x * 2f - 1f, grit.y * 2f - 1f, grit.x * 2f - 1f) * 0.371f;
        ridges -= n * dot(n, ridges);
        var layer = dot(weights, vec3f(wallX.z, top.z, wallZ.z));
        let width = 0.165f + 0.172f * fold;
        let pocket = flecks(vec2f(rot.x * 0.82f, h * 0.93f)) + 0.392f * flecks(vec2f(rot.y * 0.923f, h * 4.13f));
        let reliefBand = smoothstep(0.34f, 0.42f + width, pocket + 0.275f * layer + 0.168f * shelf);
        let undercut = 1f - smoothstep(0.218f, 0.417f, pocket + 0.23f * layer);
        layer *= 0.813f + 0.214f * reliefBand - 0.113f * undercut;
        let lines = flecks(vec2f(rot.x * 0.051f, h * 1.746f)) + 0.23f * flecks(vec2f(p.y * 0.043f, h * 4.173f));
        let pale2 = smoothstep(0.136f, 0.997f, lines * 0.616f + fold * 0.292f + 0.24f * shelf);
        let sandstone = mix(vec3f(0.067f, 0.048f, 0.034f), vec3f(0.261f, 0.197f, 0.144f), vec3(pale2));
        let basalt = mix(vec3f(0.03f, 0.028f, 0.025f), vec3f(0.117f, 0.102f, 0.089f), vec3(pale2));
        var pigment = mix(sandstone, basalt, vec3(iron));
        let igneous = smoothstep(0.148f, 0.873f, basin * 0.79f + layer * 0.271f + 0.123f * (fold - 0.441f));
        var neck = mix(vec3f(0.031f, 0.027f, 0.023f), vec3f(0.212f, 0.166f, 0.107f), vec3(igneous));
        if (volcanic > 0.014f) {
            let vent = vec2f(0.819f * p.x - 0.621f * p.y, 0.732f * y + 0.149f * fold);
            let cut = flecks(vent * vec2f(0.673f, 0.536f) + vec2f(0.28f * shelf, 0.563f * basin));
            let vein = abs(cut + 0.102f * grain - 0.595f);
            let narrow = 1f - smoothstep(0.001f, 0.033f + 0.009f * fold, vein);
            let lichen = smoothstep(0.697f, 0.967f, cut + 0.18f * grain) * smoothstep(0.193f, 0.487f, n.y);
            neck *= 0.703f + 0.32f * cut + 0.233f * shelf + 0.141f * grain;
            neck *= 1f - narrow * 0.429f;
            neck += vec3f(0.056f, 0.051f, 0.017f) * lichen;
            neck += vec3f(0.041f, 0.026f, 0.008f) * smoothstep(0.537f, 0.806f, cut + 0.092f * shelf) * (0.317f
                + 0.747f * basin);
            neck *= vec3f(1f, 0.957f, 0.891f);
        }
        neck *= 1f - fissure * 0.522f;
        neck *= vec3f(0.821f, 0.814f, 0.828f);
        pigment = mix(pigment, neck, vec3(volcanic));
        if (tuff > 0.01f) {
            let stains = smoothstep(0.327f, 0.921f, grit.z * 0.36f + shelf * 0.46f + fold * 0.24f);
            var ash = mix(vec3f(0.027f, 0.022f, 0.021f), vec3f(0.139f, 0.109f, 0.083f), vec3(pale2));
            ash *= mix(vec3f(0.775f, 0.887f, 0.986f), vec3f(1.251f, 1.018f, 0.863f), vec3(stains));
            let bed = fract(h * 1.927f + 0.098f * layer + 0.037f * grain) - 0.5f;
            let rib = 1f - smoothstep(0.011f, 0.147f, abs(bed));
            let grained = smoothstep(0.214f, 0.816f, 0.57f * layer + 0.294f * grain + 0.419f * grit.z);
            ash *= 0.793f + 0.321f * grained - 0.237f * rib;
            ash *= 1f + wet * 0.352f;
            pigment = mix(pigment, ash, vec3(tuff));
            let edgeNormal = vec3f(0.211f * cone.x / max(1f, radius), 1f, 0.211f * cone.y / max(1f, radius));
            ridges += (edgeNormal - n * dot(n, edgeNormal)) * (0.294f * tuff * sign(bed) * rib);
        }
        let aChoice = p - vec2f(2558f, -8237f);
        let a = abs(aChoice) * vec2f(0.00697f, 0.00241f);
        let pupuke = stone * (1f - smoothstep(0.818f, 1f, max(a.x, a.y)));
        if (pupuke > 0.008f) {
            var flow = mix(vec3f(0.014f, 0.014f, 0.015f), vec3f(0.051f, 0.053f, 0.063f),
                vec3(smoothstep(0.181f, 1.22f, pale2 * 0.561f + fold * 0.42f + grit.z * 0.391f)));
            let curl2 = flecks(aChoice * 1.3f) + 0.53f * flecks(aChoice * 2.274f);
            let rope = fract(aChoice.x * 2.3f + aChoice.y * 5.04f + y * 4.62f + 2.28f * curl2) - 0.43f;
            let foldEdge = smoothstep(0.792f, 1.15f, curl2) * close * smoothstep(0.384f, 0.789f, strand);
            let ridge = 1f - smoothstep(0.003f, 0.141f, abs(rope));
            flow *= 1f - 0.438f * foldEdge * ridge;
            let holes = 1f - smoothstep(0.273f, 0.546f, 0.53f * grit.z + 0.271f * layer + 0.199f * grain);
            let rust = smoothstep(0.59f, 0.994f, shelf + 0.27f * fold);
            flow *= mix(vec3f(1f), vec3f(1.323f, 1.046f, 0.852f), vec3(rust));
            flow *= 0.964f - 0.516f * holes;
            ridges += vec3f(0.243f, 0.174f, 0.336f) * ridge * sign(rope) * foldEdge;
            pigment = mix(pigment, flow, vec3(pupuke));
        }
        layer = mix(layer, 0.37f * layer + 0.296f * grit.z + 0.24f * basin + 0.135f * fold, volcanic);
        pigment *= mix(1f, 0.696f, weights.y);
        let saltLightResult3 = saltLight(layer);
        let saltLightResult4 = saltLight(grit.z);
        pigment *= saltLightResult3 * (0.693f + 0.296f * saltLightResult4);
        pigment *= 0.583f + 0.36f * shelf + 0.104f * grain;
        pigment *= 0.917f + 0.153f * flecks(vec2f(h * 0.11f + rot.y * 0.13f, p.x * 0.414f - p.y * 0.268f));
        let algae = smoothstep(0.456f, 0.882f, shelf + 0.19f * fold) * (1f - smoothstep(0.24f, 2.319f, strand));
        pigment *= mix(vec3f(1f), vec3f(0.541f, 0.701f, 0.518f), vec3(algae));
        pigment *= 1f - 0.652f * wet - 0.091f * intertidal;
        pigment *= mix(vec3f(1f), vec3f(0.523f, 0.572f, 0.469f), vec3(silt * 0.341f));
        if (pupuke > 0.008f) {
            let band = smoothstep(0.023f, 0.267f, strand) * (1f - smoothstep(0.987f, 1.826f, strand));
            let dry2 = 1f - smoothstep(1.245f, 4.526f, strand);
            let density2 = 0.017f + 0.136f * dry2 + 0.626f * band;
            let patchy = clamp(2.673f * shelf + 0.573f * grain + 0.352f * grit.z - 1.973f, 0.017f, 0.989f);
            let cover = density2 * patchy;
            let unresolved = cover * 0.069f;
            let closeShell = 1f - smoothstep(4.5f, 17f, dist);
            var living = unresolved;
            if (closeShell > 0.002f) {
                let uv = mat3x3f(vec3f(0.36f, 0.8f, -0.48f), vec3f(-0.48f, 0.6f, 0.64f), vec3f(0.8f, 0f, 0.6f))
                    * vec3f(aChoice.x, y, aChoice.y) * 29.816f + grit * 0.314f;
                let cell = floor(uv);
                let seed = cell.xz + vec2f(0.719f, 0.277f) * cell.y;
                let r0_ = fleckHash(seed);
                let r1_ = fleckHash(seed + vec2(6.027f));
                let r2_ = fleckHash(seed - vec2(3.372f));
                let delta = fract(uv) - vec3(0.5f) - (vec3f(r0_, r1_, r2_) - vec3(0.5f)) * 0.423f;
                let d = length(delta) + 0.175f * (grit.x - 0.5f);
                let w = 0.163f + 0.209f * r0_;
                let shell = smoothstep(0.009f, 0.126f, d) * (1f - smoothstep(w - 0.096f, w, d));
                let high = shell * smoothstep(-0.073f, 0.049f, cover - fleckHash(seed + vec2(2.27f)));
                living = mix(living, high * (0.28f + 0.62f * r1_), closeShell);
                ridges += transpose(mat3x3f(vec3f(0.36f, 0.8f, -0.48f), vec3f(-0.48f, 0.6f, 0.64f),
                        vec3f(0.8f, 0f, 0.6f))) * delta * high * closeShell;
            }
            pigment = mix(pigment, vec3f(0.295f, 0.277f, 0.216f), vec3(living * pupuke));
            pigment *= 1f + 0.34f * wet * pupuke;
        }
        if (ledge > 0.002f) {
            let support = smoothstep(0.03f, 0.96f, ledge);
            let brightness = smoothstep(0.18f, 0.811f, fragmentIn.beachSection.y);
            let seam = 1f - smoothstep(0.127f, 0.413f, fragmentIn.beachSection.y);
            let waterline = mix(vec3f(0.624f, 0.694f, 0.747f), vec3f(1.095f, 1.269f, 1.447f), vec3(1f - wet));
            pigment *= mix(vec3f(1f), waterline * (0.409f + 1.108f * brightness), vec3(support));
            pigment *= 1f - 0.357f * support * seam;
            let show = support * (1f - smoothstep(21f, 63f, dist));
            if (show > 0.005f) {
                let st = mat2x2f(vec2f(0.676f, -0.737f), vec2f(0.737f, 0.676f)) * p;
                let flecksResult10 = flecks(st * 0.494f);
                let warp = 0.19f * flecksResult10 + 0.056f * flecks(st * 1.166f) + 0.029f * grain;
                let bed2 = 0.342f * y + 0.114f * st.y + warp + 0.021f * grit.z;
                let line2 = fract(bed2 + 0.147f) - 0.5f;
                let fault = flecks(st * vec2f(0.692f, 0.186f) + vec2(warp)) + 0.044f * grain - 0.511f;
                let weather = 1f - smoothstep(0.539f, 1f, shelf - 0.11f * layer);
                let reach = 1f - smoothstep(0.427f, 0.974f, abs(line2) * 4.019f);
                let lip = 1f - smoothstep(0.002f, 0.021f, abs(line2));
                let split = (1f - smoothstep(0.011f, 0.054f, abs(fault))) * weather;
                let narrow2 = (1f - smoothstep(0.006f, 0.031f, abs(fault))) * reach;
                let fractures = max(lip, split * 0.91f + narrow2 * 0.094f);
                let bandLip = 1f - smoothstep(0.002f, 0.061f, abs(line2));
                pigment *= 1f - show * (0.49f * fractures + 0.18f * bandLip);
                pigment *= 1f + show * (0.28f * (layer - 0.39f) + 0.145f * (grain - 0.74f));
                let ridge2 = vec3f(0.254f, -0.1f, -0.248f) * sign(line2) * bandLip + vec3f(0.151f, 0.173f, 0.197f)
                    * sign(fault) * split;
                ridges += (ridge2 - n * dot(n, ridge2)) * show;
            }
        }
        micro = mix(micro, ridges * 0.912f, vec3(rock));
        albedo = mix(albedo, pigment, vec3(rock));
        gloss = mix(gloss, 0.836f - 0.267f * wet - 0.19f * intertidal + 0.128f * pupuke * wet, rock);
    }
    let coverage = shoreWeight;
    shoreAlbedo = albedo;
    landSlope *= 1f - coverage;
    rockSlope = micro * coverage;
    landRoughness = mix(landRoughness, max(0.167f, gloss), coverage);
    (*col) = mix(grass, albedo, vec3(coverage));
    return true;
}
`

export const shoreFinishOutcrop=`
fn shoreFinish(p: vec2f, label: f32, beach: f32, tint: vec3f, grass: vec3f, col: ptr<function, vec3f>) -> bool {
    (*col) = grass;
    let n = normalize(fragmentIn.terrainFrame.xyz);
    let y = fragmentIn.terrainFrame.w;
    let inBeach = 1f;
    let low = 1f - smoothstep(14f, 55f, y);
    let bank = 1f - smoothstep(0.411f + 0.117f * low, 0.591f + 0.175f * low, n.y);
    if (inBeach < 0.018f && bank < 0.002f && label < 0.41f) {
        return false;
    }
    let iron = tasmanSand(p);
    let volcanic = iron * smoothstep(-19600f, -14350f, p.y) * (1f - smoothstep(22000f, 27000f, p.y));
    let shadow = clamp((dot(tint, vec3f(0.23f, 0.69f, 0.08f)) - 0.089f) * 0.76f, -0.061f, 0.21f);
    let rot = mat2x2f(vec2f(0.807f, -0.59f), vec2f(0.59f, 0.807f)) * p;
    let fold = flecks(p * 0.087f);
    let ripple = flecks(rot * vec2f(0.146f, 0.913f));
    let flecksResult = flecks(p * 0.363f);
    let shelf = flecksResult + 0.281f * flecks(rot * 1.354f) + 0.137f * flecks(p * 5.2f);
    let grain = flecks(rot * 2.41f) + 0.57f * flecks(p * 13.12f);
    let edge = 0.216f * (grain - 0.746f) + 0.461f * (shelf - 0.721f) + 0.148f * (ripple - 0.513f);
    let mapped = smoothstep(0.231f, 0.712f, inBeach + 0.72f * edge) * smoothstep(0.017f, 0.21f, inBeach);
    let ledge = clamp(inBeach - 1f, 0f, 1f);
    let mixId = vec3f(1f, 0f, 0f) / vec3(max(0.018f, min(1f, inBeach)));
    let stone = smoothstep(0.336f, 0.846f, mixId.x + edge) * mapped;
    let silt = clamp(max(0f, mixId.y - ledge) + edge * 0.464f, 0f, 1f) * mapped;
    let pebbles = smoothstep(0.033f, 0.205f, mixId.x) * (1f - stone) * mapped;
    let dune = smoothstep(0.107f, 0.186f, beach) * (1f - smoothstep(0.216f, 0.314f, beach)) * mapped;
    let strand = y - 0.271f + 0.117f * (grain - 0.73f) + 0.254f * (shelf - 0.732f);
    let intertidal = 1f - smoothstep(0.021f, 0.647f, strand);
    let wet = 1f - smoothstep(0.107f, 1.578f + 0.46f * ripple, strand + 0.091f * grain);
    let steep = bank * 0.904f + 0.37f * fold + 0.43f * shelf + 0.114f * grain - 0.601f;
    var rock = max(stone, smoothstep(0.193f, 0.698f, steep) * smoothstep(0.016f, 0.39f, bank));
    rock = max(rock, mapped * smoothstep(0.067f, 0.384f, 1f - n.y) * smoothstep(1.04f, 4.28f, y));
    if (volcanic > 0.02f && n.y < 0.97f) {
        let face = 1f - smoothstep(0.697f, 0.951f, n.y + 0.169f * fold - 0.139f * shelf);
        let grassPatch = smoothstep(0.013f, 0.062f, tint.y - tint.x) * smoothstep(0.343f, 0.854f, n.y);
        rock = max(rock, face * volcanic * (1f - 0.873f * grassPatch));
    }
    shoreWeight = max(mapped, rock);
    if (shoreWeight < 0.007f) {
        return label >= 0.41f;
    }
    let viewer = viewToWorldRotation() * fragmentIn.vViewPosition;
    let eye = vec3f(viewer.x * 0.9240774f + viewer.z * 0.38220546f, viewer.y, viewer.z * 0.9240774f
        - viewer.x * 0.38220546f);
    let dist = length(viewer);
    let close = 1f - smoothstep(7f, 15.2f, dist);
    var albedo = vec3f(0.111f);
    var micro = vec3f(0f);
    var gloss = 0.92f;
    if (rock < 0.997f) {
        let spill = clamp(0.173f + 0.247f * shelf + 0.661f * pebbles - 0.214f * silt, 0f, 0.956f);
        let drift = rot / vec2(2.363f);
        let fine = scanGrain(drift, 13f);
        let pValue = vec3f((p / vec2(1.492f)), 14f);
        let rough = textureSample(normalLayersMap, normalLayersSampler, vec2f(pValue.xy), i32(pValue.z)).xyz;
        let field = flecks(rot * 0.039f) + 0.392f * fold + 0.193f * ripple;
        let wash = smoothstep(0.32f, 1.122f, field + 0.223f * shelf - 0.141f * grain);
        var quartz = mix(vec3f(0.157f, 0.115f, 0.071f), vec3f(0.339f, 0.261f, 0.167f), vec3(wash));
        let pale = smoothstep(0.247f, 0.731f, tint.x);
        quartz *= mix(vec3f(0.796f, 0.761f, 0.709f), vec3f(1.141f, 1.17f, 1.219f), vec3(pale));
        var bands: f32;
        if (iron > 0.001f) {
            bands = flecks(vec2f(1.562f * y + 0.328f * fold, p.y * 0.018f));
        } else {
            bands = 0.5f;
        }
        let dry = smoothstep(0.06f, 2.476f, strand + 0.194f * fold - 0.319f * ripple);
        let tail = smoothstep(0.022f, 0.751f, dry + 0.153f * bands);
        let magnetite = mix(vec3f(0.021f, 0.019f, 0.018f), vec3f(0.076f, 0.062f, 0.042f),
            vec3(0.232f * wash + 0.321f * bands + 0.447f * tail));
        let mud = mix(vec3f(0.095f, 0.078f, 0.063f), vec3f(0.154f, 0.144f, 0.121f), vec3(wash));
        albedo = mix(quartz, magnetite, vec3(iron));
        albedo = mix(albedo, mud, vec3(silt));
        albedo = mix(albedo, vec3f(0.185f, 0.176f, 0.153f), vec3(pebbles * 0.823f));
        albedo *= 1f + 0.16f * dune + 0.174f * (grain - 0.757f) + shadow;
        let saltLightResult = saltLight(fine.z);
        let saltLightResult2 = saltLight(rough.z);
        albedo *= mix(saltLightResult, saltLightResult2, spill);
        let pool = intertidal * (1f - smoothstep(0.241f, 0.546f, shelf));
        let receding = 1f - smoothstep(0.062f, 0.453f + 0.168f * iron, strand);
        albedo *= 1f - 0.676f * wet - 0.062f * pool - 0.146f * receding - 0.057f * intertidal;
        gloss = 0.913f - 0.459f * wet - 0.181f * intertidal - 0.177f * receding - 0.057f * pool;
        let sheen = receding * smoothstep(0.824f, 0.973f, n.y);
        let grazing = 1f - clamp(abs(eye.y) / max(1f, dist), 0f, 1f);
        albedo += vec3f(0.023f, 0.039f, 0.067f) * sheen * pow(grazing, 3.58f - 0.463f * iron);
        let fineN = mat2x2f(vec2f(0.807f, 0.59f), vec2f(-0.59f, 0.807f)) * (fine.xy * 2f - vec2(1f));
        let fineNValue = mix(fineN, (rough.xy * 2f - vec2(1f)) * 1.23f, vec2(spill)) * (0.808f - 0.315f * wet
            - 0.095f * pool - 0.327f * receding);
        micro.x = fineNValue.x;
        micro.z = fineNValue.y;
        let mark = 1.438f + 0.511f * iron + 0.061f * sin(0.171f * p.x - 0.118f * p.y) + 0.044f * sin(0.307f * p.x
            + 0.491f * p.y);
        let curl = abs(y - mark + 0.053f * (grain - 0.714f) + 0.044f * (shelf - 0.706f));
        let line = 1f - smoothstep(0.029f, 0.171f, curl);
        let chips = smoothstep(0.011f, 0.694f, shelf + 0.388f * grain + 0.214f * fold - 0.732f);
        let density = (0.151f + 0.742f * line + 0.048f * intertidal) * (0.052f + 0.982f * chips * chips);
        albedo *= 1f - (0.224f + 0.202f * iron) * line * (0.146f + 0.856f * chips);
        if (close > 0.002f) {
            let fineSand = flecks(p * 116.24f) + 0.53f * flecks(rot * 47.46f) - 0.765f;
            let albedoChoice = 1f - smoothstep(0.649f, 2.163f, length(fwidth(p)) * 113f);
            albedo *= 1f + 0.425f * albedoChoice * fineSand;
            micro += vec3f(-0.135f, 0f, 0.089f) * fineSand * albedoChoice;
        }
        if (close > 0.01f && mixId.z > 0.227f && silt < 0.467f) {
            shellGrit(p, density, iron, wet, length(fwidth(p)) * 16f, &albedo, &micro);
        }
    }
    if (rock > 0.003f) {
        var h = y + 0.022f * p.x - 0.051f * p.y + 0.27f * fold + 0.042f * shelf;
        let cone = p - vec2f(5605f, -3114f);
        let radius = length(cone);
        let tuff = (1f - smoothstep(296f, 327f, radius)) * smoothstep(5503f, 5587f, p.x);
        if (tuff > 0.01f) {
            let dip = radius * 0.207f + 0.36f * fold + 0.096f * shelf + 0.025f * grain;
            h = mix(h, y + dip, tuff);
        }
        var fissure = 0f;
        var basin = 0f;
        if (volcanic > 0.014f) {
            let r = vec2f(0.719f * p.x + 0.829f * p.y, y);
            let f = r * vec2f(0.187f, 0.098f);
            let u = flecks(f + vec2(fold));
            let v = flecks(f * 0.461f + vec2(u * 0.197f));
            let t = flecks(vec2f(r.x * 0.624f, r.y * 0.348f + v));
            basin = 0.556f * v + 0.316f * u + 0.128f * t;
            h += volcanic * (basin * 5.6f + fold * 0.668f + 0.117f * shelf + grain * 0.13f + r.x * 0.079f);
            let fluting = flecks(vec2f(f.x * 1.91f + v * 0.626f, f.y * 0.51f + u * 0.29f));
            fissure = 1f - smoothstep(0f, 0.233f, 0.18f * fluting + 0.82f * abs(fluting - 0.463f));
        }
        var ux = vec2f(p.y + fold * 0.452f, h) * vec2f(0.115f, 0.216f);
        var uz = vec2f(p.x + fold * 0.412f, h) * vec2f(0.115f, 0.216f);
        ux = mix(ux, vec2f(ux.x * 1.372f + basin * 0.36f, ux.y * 0.506f), vec2(volcanic));
        uz = mix(uz, vec2f(uz.x * 1.479f + basin * 0.39f, uz.y * 0.479f), vec2(volcanic));
        let uy = rot * 0.367f;
        var weights = n * n;
        weights *= weights;
        weights /= vec3(max(0.01f, weights.x + weights.y + weights.z));
        let wallX = scanGrain(ux, 11f);
        let wallZ = scanGrain(uz, 11f);
        let top = scanGrain(uy, 12f);
        let pValue2 = vec3f((vec2f(p.x + p.y * 0.529f, h + rot.x * 0.434f) * 0.683f), 12f);
        let grit = textureSample(normalLayersMap, normalLayersSampler, vec2f(pValue2.xy), i32(pValue2.z)).xyz;
        let dx = vec3f(0f, wallX.y, wallX.x) * 2f - vec3f(0f, 1f, 1f);
        let dz = vec3f((wallZ.xy * 2f - vec2(1f)), 0f);
        let dy = mat2x2f(vec2f(0.807f, 0.59f), vec2f(-0.59f, 0.807f)) * (top.xy * 2f - vec2(1f));
        var ridges = dx * weights.x + dz * weights.z + vec3f(dy.x, 0f, dy.y) * weights.y;
        ridges += vec3f(grit.x * 2f - 1f, grit.y * 2f - 1f, grit.x * 2f - 1f) * 0.371f;
        ridges -= n * dot(n, ridges);
        var layer = dot(weights, vec3f(wallX.z, top.z, wallZ.z));
        let width = 0.165f + 0.172f * fold;
        let pocket = flecks(vec2f(rot.x * 0.82f, h * 0.93f)) + 0.392f * flecks(vec2f(rot.y * 0.923f, h * 4.13f));
        let reliefBand = smoothstep(0.34f, 0.42f + width, pocket + 0.275f * layer + 0.168f * shelf);
        let undercut = 1f - smoothstep(0.218f, 0.417f, pocket + 0.23f * layer);
        layer *= 0.813f + 0.214f * reliefBand - 0.113f * undercut;
        let lines = flecks(vec2f(rot.x * 0.051f, h * 1.746f)) + 0.23f * flecks(vec2f(p.y * 0.043f, h * 4.173f));
        let pale2 = smoothstep(0.136f, 0.997f, lines * 0.616f + fold * 0.292f + 0.24f * shelf);
        let sandstone = mix(vec3f(0.067f, 0.048f, 0.034f), vec3f(0.261f, 0.197f, 0.144f), vec3(pale2));
        let basalt = mix(vec3f(0.03f, 0.028f, 0.025f), vec3f(0.117f, 0.102f, 0.089f), vec3(pale2));
        var pigment = mix(sandstone, basalt, vec3(iron));
        let igneous = smoothstep(0.148f, 0.873f, basin * 0.79f + layer * 0.271f + 0.123f * (fold - 0.441f));
        var neck = mix(vec3f(0.031f, 0.027f, 0.023f), vec3f(0.212f, 0.166f, 0.107f), vec3(igneous));
        if (volcanic > 0.014f) {
            let vent = vec2f(0.819f * p.x - 0.621f * p.y, 0.732f * y + 0.149f * fold);
            let cut = flecks(vent * vec2f(0.673f, 0.536f) + vec2f(0.28f * shelf, 0.563f * basin));
            let vein = abs(cut + 0.102f * grain - 0.595f);
            let narrow = 1f - smoothstep(0.001f, 0.033f + 0.009f * fold, vein);
            let lichen = smoothstep(0.697f, 0.967f, cut + 0.18f * grain) * smoothstep(0.193f, 0.487f, n.y);
            neck *= 0.703f + 0.32f * cut + 0.233f * shelf + 0.141f * grain;
            neck *= 1f - narrow * 0.429f;
            neck += vec3f(0.056f, 0.051f, 0.017f) * lichen;
            neck += vec3f(0.041f, 0.026f, 0.008f) * smoothstep(0.537f, 0.806f, cut + 0.092f * shelf) * (0.317f
                + 0.747f * basin);
            neck *= vec3f(1f, 0.957f, 0.891f);
        }
        neck *= 1f - fissure * 0.522f;
        neck *= vec3f(0.821f, 0.814f, 0.828f);
        pigment = mix(pigment, neck, vec3(volcanic));
        if (tuff > 0.01f) {
            let stains = smoothstep(0.327f, 0.921f, grit.z * 0.36f + shelf * 0.46f + fold * 0.24f);
            var ash = mix(vec3f(0.027f, 0.022f, 0.021f), vec3f(0.139f, 0.109f, 0.083f), vec3(pale2));
            ash *= mix(vec3f(0.775f, 0.887f, 0.986f), vec3f(1.251f, 1.018f, 0.863f), vec3(stains));
            let bed = fract(h * 1.927f + 0.098f * layer + 0.037f * grain) - 0.5f;
            let rib = 1f - smoothstep(0.011f, 0.147f, abs(bed));
            let grained = smoothstep(0.214f, 0.816f, 0.57f * layer + 0.294f * grain + 0.419f * grit.z);
            ash *= 0.793f + 0.321f * grained - 0.237f * rib;
            ash *= 1f + wet * 0.352f;
            pigment = mix(pigment, ash, vec3(tuff));
            let edgeNormal = vec3f(0.211f * cone.x / max(1f, radius), 1f, 0.211f * cone.y / max(1f, radius));
            ridges += (edgeNormal - n * dot(n, edgeNormal)) * (0.294f * tuff * sign(bed) * rib);
        }
        let aChoice = p - vec2f(2558f, -8237f);
        let a = abs(aChoice) * vec2f(0.00697f, 0.00241f);
        let pupuke = stone * (1f - smoothstep(0.818f, 1f, max(a.x, a.y)));
        if (pupuke > 0.008f) {
            var flow = mix(vec3f(0.014f, 0.014f, 0.015f), vec3f(0.051f, 0.053f, 0.063f),
                vec3(smoothstep(0.181f, 1.22f, pale2 * 0.561f + fold * 0.42f + grit.z * 0.391f)));
            let curl2 = flecks(aChoice * 1.3f) + 0.53f * flecks(aChoice * 2.274f);
            let rope = fract(aChoice.x * 2.3f + aChoice.y * 5.04f + y * 4.62f + 2.28f * curl2) - 0.43f;
            let foldEdge = smoothstep(0.792f, 1.15f, curl2) * close * smoothstep(0.384f, 0.789f, strand);
            let ridge = 1f - smoothstep(0.003f, 0.141f, abs(rope));
            flow *= 1f - 0.438f * foldEdge * ridge;
            let holes = 1f - smoothstep(0.273f, 0.546f, 0.53f * grit.z + 0.271f * layer + 0.199f * grain);
            let rust = smoothstep(0.59f, 0.994f, shelf + 0.27f * fold);
            flow *= mix(vec3f(1f), vec3f(1.323f, 1.046f, 0.852f), vec3(rust));
            flow *= 0.964f - 0.516f * holes;
            ridges += vec3f(0.243f, 0.174f, 0.336f) * ridge * sign(rope) * foldEdge;
            pigment = mix(pigment, flow, vec3(pupuke));
        }
        layer = mix(layer, 0.37f * layer + 0.296f * grit.z + 0.24f * basin + 0.135f * fold, volcanic);
        pigment *= mix(1f, 0.696f, weights.y);
        let saltLightResult3 = saltLight(layer);
        let saltLightResult4 = saltLight(grit.z);
        pigment *= saltLightResult3 * (0.693f + 0.296f * saltLightResult4);
        pigment *= 0.583f + 0.36f * shelf + 0.104f * grain;
        pigment *= 0.917f + 0.153f * flecks(vec2f(h * 0.11f + rot.y * 0.13f, p.x * 0.414f - p.y * 0.268f));
        let algae = smoothstep(0.456f, 0.882f, shelf + 0.19f * fold) * (1f - smoothstep(0.24f, 2.319f, strand));
        pigment *= mix(vec3f(1f), vec3f(0.541f, 0.701f, 0.518f), vec3(algae));
        pigment *= 1f - 0.652f * wet - 0.091f * intertidal;
        pigment *= mix(vec3f(1f), vec3f(0.523f, 0.572f, 0.469f), vec3(silt * 0.341f));
        if (pupuke > 0.008f) {
            let band = smoothstep(0.023f, 0.267f, strand) * (1f - smoothstep(0.987f, 1.826f, strand));
            let dry2 = 1f - smoothstep(1.245f, 4.526f, strand);
            let density2 = 0.017f + 0.136f * dry2 + 0.626f * band;
            let patchy = clamp(2.673f * shelf + 0.573f * grain + 0.352f * grit.z - 1.973f, 0.017f, 0.989f);
            let cover = density2 * patchy;
            let unresolved = cover * 0.069f;
            let closeShell = 1f - smoothstep(4.5f, 17f, dist);
            var living = unresolved;
            if (closeShell > 0.002f) {
                let uv = mat3x3f(vec3f(0.36f, 0.8f, -0.48f), vec3f(-0.48f, 0.6f, 0.64f), vec3f(0.8f, 0f, 0.6f))
                    * vec3f(aChoice.x, y, aChoice.y) * 29.816f + grit * 0.314f;
                let cell = floor(uv);
                let seed = cell.xz + vec2f(0.719f, 0.277f) * cell.y;
                let r0_ = fleckHash(seed);
                let r1_ = fleckHash(seed + vec2(6.027f));
                let r2_ = fleckHash(seed - vec2(3.372f));
                let delta = fract(uv) - vec3(0.5f) - (vec3f(r0_, r1_, r2_) - vec3(0.5f)) * 0.423f;
                let d = length(delta) + 0.175f * (grit.x - 0.5f);
                let w = 0.163f + 0.209f * r0_;
                let shell = smoothstep(0.009f, 0.126f, d) * (1f - smoothstep(w - 0.096f, w, d));
                let high = shell * smoothstep(-0.073f, 0.049f, cover - fleckHash(seed + vec2(2.27f)));
                living = mix(living, high * (0.28f + 0.62f * r1_), closeShell);
                ridges += transpose(mat3x3f(vec3f(0.36f, 0.8f, -0.48f), vec3f(-0.48f, 0.6f, 0.64f),
                        vec3f(0.8f, 0f, 0.6f))) * delta * high * closeShell;
            }
            pigment = mix(pigment, vec3f(0.295f, 0.277f, 0.216f), vec3(living * pupuke));
            pigment *= 1f + 0.34f * wet * pupuke;
        }
        if (ledge > 0.002f) {
            let support = smoothstep(0.03f, 0.96f, ledge);
            let brightness = 0f;
            let seam = 1f;
            let waterline = mix(vec3f(0.624f, 0.694f, 0.747f), vec3f(1.095f, 1.269f, 1.447f), vec3(1f - wet));
            pigment *= mix(vec3f(1f), waterline * (0.409f + 1.108f * brightness), vec3(support));
            pigment *= 1f - 0.357f * support * seam;
            let show = support * (1f - smoothstep(21f, 63f, dist));
            if (show > 0.005f) {
                let st = mat2x2f(vec2f(0.676f, -0.737f), vec2f(0.737f, 0.676f)) * p;
                let flecksResult10 = flecks(st * 0.494f);
                let warp = 0.19f * flecksResult10 + 0.056f * flecks(st * 1.166f) + 0.029f * grain;
                let bed2 = 0.342f * y + 0.114f * st.y + warp + 0.021f * grit.z;
                let line2 = fract(bed2 + 0.147f) - 0.5f;
                let fault = flecks(st * vec2f(0.692f, 0.186f) + vec2(warp)) + 0.044f * grain - 0.511f;
                let weather = 1f - smoothstep(0.539f, 1f, shelf - 0.11f * layer);
                let reach = 1f - smoothstep(0.427f, 0.974f, abs(line2) * 4.019f);
                let lip = 1f - smoothstep(0.002f, 0.021f, abs(line2));
                let split = (1f - smoothstep(0.011f, 0.054f, abs(fault))) * weather;
                let narrow2 = (1f - smoothstep(0.006f, 0.031f, abs(fault))) * reach;
                let fractures = max(lip, split * 0.91f + narrow2 * 0.094f);
                let bandLip = 1f - smoothstep(0.002f, 0.061f, abs(line2));
                pigment *= 1f - show * (0.49f * fractures + 0.18f * bandLip);
                pigment *= 1f + show * (0.28f * (layer - 0.39f) + 0.145f * (grain - 0.74f));
                let ridge2 = vec3f(0.254f, -0.1f, -0.248f) * sign(line2) * bandLip + vec3f(0.151f, 0.173f, 0.197f)
                    * sign(fault) * split;
                ridges += (ridge2 - n * dot(n, ridge2)) * show;
            }
        }
        micro = mix(micro, ridges * 0.912f, vec3(rock));
        albedo = mix(albedo, pigment, vec3(rock));
        gloss = mix(gloss, 0.836f - 0.267f * wet - 0.19f * intertidal + 0.128f * pupuke * wet, rock);
    }
    let coverage = shoreWeight;
    shoreAlbedo = albedo;
    landSlope *= 1f - coverage;
    rockSlope = micro * coverage;
    landRoughness = mix(landRoughness, max(0.167f, gloss), coverage);
    (*col) = mix(grass, albedo, vec3(coverage));
    return true;
}
`

export const shoreFinish2=`
fn shoreFinish(p: vec2f, label: f32, beach: f32, tint: vec3f, grass: vec3f, col: ptr<function, vec3f>) -> bool {
    (*col) = grass;
    let n = normalize(fragmentIn.terrainFrame.xyz);
    let y = fragmentIn.terrainFrame.w;
    let inBeach = dot(fragmentIn.beachSection, vec3f(1f));
    let low = 1f - smoothstep(14f, 55f, y);
    let bank = 1f - smoothstep(0.411f + 0.117f * low, 0.591f + 0.175f * low, n.y);
    if (inBeach < 0.018f && bank < 0.002f && label < 0.41f) {
        return false;
    }
    let iron = tasmanSand(p);
    let volcanic = iron * smoothstep(-19600f, -14350f, p.y) * (1f - smoothstep(22000f, 27000f, p.y));
    let shadow = clamp((dot(tint, vec3f(0.23f, 0.69f, 0.08f)) - 0.089f) * 0.76f, -0.061f, 0.21f);
    let rot = mat2x2f(vec2f(0.807f, -0.59f), vec2f(0.59f, 0.807f)) * p;
    let fold = flecks(p * 0.087f);
    let ripple = flecks(rot * vec2f(0.146f, 0.913f));
    let flecksResult = flecks(p * 0.363f);
    let shelf = flecksResult + 0.281f * flecks(rot * 1.354f) + 0.137f * flecks(p * 5.2f);
    let grain = flecks(rot * 2.41f) + 0.57f * flecks(p * 13.12f);
    let edge = 0.216f * (grain - 0.746f) + 0.461f * (shelf - 0.721f) + 0.148f * (ripple - 0.513f);
    let mapped = smoothstep(0.231f, 0.712f, inBeach + 0.72f * edge) * smoothstep(0.017f, 0.21f, inBeach);
    let ledge = clamp(inBeach - 1f, 0f, 1f);
    let mixId = fragmentIn.beachSection / vec3(max(0.018f, min(1f, inBeach)));
    let stone = smoothstep(0.336f, 0.846f, mixId.x + edge) * mapped;
    let silt = clamp(max(0f, mixId.y - ledge) + edge * 0.464f, 0f, 1f) * mapped;
    let pebbles = smoothstep(0.033f, 0.205f, mixId.x) * (1f - stone) * mapped;
    let dune = smoothstep(0.107f, 0.186f, beach) * (1f - smoothstep(0.216f, 0.314f, beach)) * mapped;
    let strand = y - 0.271f + 0.117f * (grain - 0.73f) + 0.254f * (shelf - 0.732f);
    let intertidal = 1f - smoothstep(0.021f, 0.647f, strand);
    let wet = 1f - smoothstep(0.107f, 1.578f + 0.46f * ripple, strand + 0.091f * grain);
    let steep = bank * 0.904f + 0.37f * fold + 0.43f * shelf + 0.114f * grain - 0.601f;
    var rock = max(stone, smoothstep(0.193f, 0.698f, steep) * smoothstep(0.016f, 0.39f, bank));
    rock = max(rock, mapped * smoothstep(0.067f, 0.384f, 1f - n.y) * smoothstep(1.04f, 4.28f, y));
    if (volcanic > 0.02f && n.y < 0.97f) {
        let face = 1f - smoothstep(0.697f, 0.951f, n.y + 0.169f * fold - 0.139f * shelf);
        let grassPatch = smoothstep(0.013f, 0.062f, tint.y - tint.x) * smoothstep(0.343f, 0.854f, n.y);
        rock = max(rock, face * volcanic * (1f - 0.873f * grassPatch));
    }
    shoreWeight = max(mapped, rock);
    if (shoreWeight < 0.007f) {
        return label >= 0.41f;
    }
    let viewer = viewToWorldRotation() * fragmentIn.vViewPosition;
    let eye = vec3f(viewer.x * 0.9240774f + viewer.z * 0.38220546f, viewer.y, viewer.z * 0.9240774f
        - viewer.x * 0.38220546f);
    let dist = length(viewer);
    let close = 1f - smoothstep(7f, 15.2f, dist);
    var albedo = vec3f(0.111f);
    var micro = vec3f(0f);
    var gloss = 0.92f;
    if (rock < 0.997f) {
        let spill = clamp(0.173f + 0.247f * shelf + 0.661f * pebbles - 0.214f * silt, 0f, 0.956f);
        let drift = rot / vec2(2.363f);
        let fine = scanGrain(drift, 13f);
        let pValue = vec3f((p / vec2(1.492f)), 14f);
        let rough = textureSample(normalLayersMap, normalLayersSampler, vec2f(pValue.xy), i32(pValue.z)).xyz;
        let field = flecks(rot * 0.039f) + 0.392f * fold + 0.193f * ripple;
        let wash = smoothstep(0.32f, 1.122f, field + 0.223f * shelf - 0.141f * grain);
        var quartz = mix(vec3f(0.157f, 0.115f, 0.071f), vec3f(0.339f, 0.261f, 0.167f), vec3(wash));
        let pale = smoothstep(0.247f, 0.731f, tint.x);
        quartz *= mix(vec3f(0.796f, 0.761f, 0.709f), vec3f(1.141f, 1.17f, 1.219f), vec3(pale));
        var bands: f32;
        if (iron > 0.001f) {
            bands = flecks(vec2f(1.562f * y + 0.328f * fold, p.y * 0.018f));
        } else {
            bands = 0.5f;
        }
        let dry = smoothstep(0.06f, 2.476f, strand + 0.194f * fold - 0.319f * ripple);
        let tail = smoothstep(0.022f, 0.751f, dry + 0.153f * bands);
        let magnetite = mix(vec3f(0.021f, 0.019f, 0.018f), vec3f(0.076f, 0.062f, 0.042f),
            vec3(0.232f * wash + 0.321f * bands + 0.447f * tail));
        let mud = mix(vec3f(0.095f, 0.078f, 0.063f), vec3f(0.154f, 0.144f, 0.121f), vec3(wash));
        albedo = mix(quartz, magnetite, vec3(iron));
        albedo = mix(albedo, mud, vec3(silt));
        albedo = mix(albedo, vec3f(0.185f, 0.176f, 0.153f), vec3(pebbles * 0.823f));
        albedo *= 1f + 0.16f * dune + 0.174f * (grain - 0.757f) + shadow;
        let saltLightResult = saltLight(fine.z);
        let saltLightResult2 = saltLight(rough.z);
        albedo *= mix(saltLightResult, saltLightResult2, spill);
        let pool = intertidal * (1f - smoothstep(0.241f, 0.546f, shelf));
        let receding = 1f - smoothstep(0.062f, 0.453f + 0.168f * iron, strand);
        albedo *= 1f - 0.676f * wet - 0.062f * pool - 0.146f * receding - 0.057f * intertidal;
        gloss = 0.913f - 0.459f * wet - 0.181f * intertidal - 0.177f * receding - 0.057f * pool;
        let sheen = receding * smoothstep(0.824f, 0.973f, n.y);
        let grazing = 1f - clamp(abs(eye.y) / max(1f, dist), 0f, 1f);
        albedo += vec3f(0.023f, 0.039f, 0.067f) * sheen * pow(grazing, 3.58f - 0.463f * iron);
        let fineN = mat2x2f(vec2f(0.807f, 0.59f), vec2f(-0.59f, 0.807f)) * (fine.xy * 2f - vec2(1f));
        let fineNValue = mix(fineN, (rough.xy * 2f - vec2(1f)) * 1.23f, vec2(spill)) * (0.808f - 0.315f * wet
            - 0.095f * pool - 0.327f * receding);
        micro.x = fineNValue.x;
        micro.z = fineNValue.y;
        let mark = 1.438f + 0.511f * iron + 0.061f * sin(0.171f * p.x - 0.118f * p.y) + 0.044f * sin(0.307f * p.x
            + 0.491f * p.y);
        let curl = abs(y - mark + 0.053f * (grain - 0.714f) + 0.044f * (shelf - 0.706f));
        let line = 1f - smoothstep(0.029f, 0.171f, curl);
        let chips = smoothstep(0.011f, 0.694f, shelf + 0.388f * grain + 0.214f * fold - 0.732f);
        let density = (0.151f + 0.742f * line + 0.048f * intertidal) * (0.052f + 0.982f * chips * chips);
        albedo *= 1f - (0.224f + 0.202f * iron) * line * (0.146f + 0.856f * chips);
        if (close > 0.002f) {
            let fineSand = flecks(p * 116.24f) + 0.53f * flecks(rot * 47.46f) - 0.765f;
            let albedoChoice = 1f - smoothstep(0.649f, 2.163f, length(fwidth(p)) * 113f);
            albedo *= 1f + 0.425f * albedoChoice * fineSand;
            micro += vec3f(-0.135f, 0f, 0.089f) * fineSand * albedoChoice;
        }
        if (close > 0.01f && mixId.z > 0.227f && silt < 0.467f) {
            shellGrit(p, density, iron, wet, length(fwidth(p)) * 16f, &albedo, &micro);
        }
    }
    if (rock > 0.003f) {
        var h = y + 0.022f * p.x - 0.051f * p.y + 0.27f * fold + 0.042f * shelf;
        let cone = p - vec2f(5605f, -3114f);
        let radius = length(cone);
        let tuff = (1f - smoothstep(296f, 327f, radius)) * smoothstep(5503f, 5587f, p.x);
        if (tuff > 0.01f) {
            let dip = radius * 0.207f + 0.36f * fold + 0.096f * shelf + 0.025f * grain;
            h = mix(h, y + dip, tuff);
        }
        var fissure = 0f;
        var basin = 0f;
        if (volcanic > 0.014f) {
            let r = vec2f(0.719f * p.x + 0.829f * p.y, y);
            let f = r * vec2f(0.187f, 0.098f);
            let u = flecks(f + vec2(fold));
            let v = flecks(f * 0.461f + vec2(u * 0.197f));
            let t = flecks(vec2f(r.x * 0.624f, r.y * 0.348f + v));
            basin = 0.556f * v + 0.316f * u + 0.128f * t;
            h += volcanic * (basin * 5.6f + fold * 0.668f + 0.117f * shelf + grain * 0.13f + r.x * 0.079f);
            let fluting = flecks(vec2f(f.x * 1.91f + v * 0.626f, f.y * 0.51f + u * 0.29f));
            fissure = 1f - smoothstep(0f, 0.233f, 0.18f * fluting + 0.82f * abs(fluting - 0.463f));
        }
        var ux = vec2f(p.y + fold * 0.452f, h) * vec2f(0.115f, 0.216f);
        var uz = vec2f(p.x + fold * 0.412f, h) * vec2f(0.115f, 0.216f);
        ux = mix(ux, vec2f(ux.x * 1.372f + basin * 0.36f, ux.y * 0.506f), vec2(volcanic));
        uz = mix(uz, vec2f(uz.x * 1.479f + basin * 0.39f, uz.y * 0.479f), vec2(volcanic));
        let uy = rot * 0.367f;
        var weights = n * n;
        weights *= weights;
        weights /= vec3(max(0.01f, weights.x + weights.y + weights.z));
        let wallX = scanGrain(ux, 11f);
        let wallZ = scanGrain(uz, 11f);
        let top = scanGrain(uy, 12f);
        let pValue2 = vec3f((vec2f(p.x + p.y * 0.529f, h + rot.x * 0.434f) * 0.683f), 12f);
        let grit = textureSample(normalLayersMap, normalLayersSampler, vec2f(pValue2.xy), i32(pValue2.z)).xyz;
        let dx = vec3f(0f, wallX.y, wallX.x) * 2f - vec3f(0f, 1f, 1f);
        let dz = vec3f((wallZ.xy * 2f - vec2(1f)), 0f);
        let dy = mat2x2f(vec2f(0.807f, 0.59f), vec2f(-0.59f, 0.807f)) * (top.xy * 2f - vec2(1f));
        var ridges = dx * weights.x + dz * weights.z + vec3f(dy.x, 0f, dy.y) * weights.y;
        ridges += vec3f(grit.x * 2f - 1f, grit.y * 2f - 1f, grit.x * 2f - 1f) * 0.371f;
        ridges -= n * dot(n, ridges);
        var layer = dot(weights, vec3f(wallX.z, top.z, wallZ.z));
        let width = 0.165f + 0.172f * fold;
        let pocket = flecks(vec2f(rot.x * 0.82f, h * 0.93f)) + 0.392f * flecks(vec2f(rot.y * 0.923f, h * 4.13f));
        let reliefBand = smoothstep(0.34f, 0.42f + width, pocket + 0.275f * layer + 0.168f * shelf);
        let undercut = 1f - smoothstep(0.218f, 0.417f, pocket + 0.23f * layer);
        layer *= 0.813f + 0.214f * reliefBand - 0.113f * undercut;
        let lines = flecks(vec2f(rot.x * 0.051f, h * 1.746f)) + 0.23f * flecks(vec2f(p.y * 0.043f, h * 4.173f));
        let pale2 = smoothstep(0.136f, 0.997f, lines * 0.616f + fold * 0.292f + 0.24f * shelf);
        let sandstone = mix(vec3f(0.067f, 0.048f, 0.034f), vec3f(0.261f, 0.197f, 0.144f), vec3(pale2));
        let basalt = mix(vec3f(0.03f, 0.028f, 0.025f), vec3f(0.117f, 0.102f, 0.089f), vec3(pale2));
        var pigment = mix(sandstone, basalt, vec3(iron));
        let igneous = smoothstep(0.148f, 0.873f, basin * 0.79f + layer * 0.271f + 0.123f * (fold - 0.441f));
        var neck = mix(vec3f(0.031f, 0.027f, 0.023f), vec3f(0.212f, 0.166f, 0.107f), vec3(igneous));
        if (volcanic > 0.014f) {
            let vent = vec2f(0.819f * p.x - 0.621f * p.y, 0.732f * y + 0.149f * fold);
            let cut = flecks(vent * vec2f(0.673f, 0.536f) + vec2f(0.28f * shelf, 0.563f * basin));
            let vein = abs(cut + 0.102f * grain - 0.595f);
            let narrow = 1f - smoothstep(0.001f, 0.033f + 0.009f * fold, vein);
            let lichen = smoothstep(0.697f, 0.967f, cut + 0.18f * grain) * smoothstep(0.193f, 0.487f, n.y);
            neck *= 0.703f + 0.32f * cut + 0.233f * shelf + 0.141f * grain;
            neck *= 1f - narrow * 0.429f;
            neck += vec3f(0.056f, 0.051f, 0.017f) * lichen;
            neck += vec3f(0.041f, 0.026f, 0.008f) * smoothstep(0.537f, 0.806f, cut + 0.092f * shelf) * (0.317f
                + 0.747f * basin);
            neck *= vec3f(1f, 0.957f, 0.891f);
        }
        neck *= 1f - fissure * 0.522f;
        neck *= vec3f(0.821f, 0.814f, 0.828f);
        pigment = mix(pigment, neck, vec3(volcanic));
        if (tuff > 0.01f) {
            let stains = smoothstep(0.327f, 0.921f, grit.z * 0.36f + shelf * 0.46f + fold * 0.24f);
            var ash = mix(vec3f(0.027f, 0.022f, 0.021f), vec3f(0.139f, 0.109f, 0.083f), vec3(pale2));
            ash *= mix(vec3f(0.775f, 0.887f, 0.986f), vec3f(1.251f, 1.018f, 0.863f), vec3(stains));
            let bed = fract(h * 1.927f + 0.098f * layer + 0.037f * grain) - 0.5f;
            let rib = 1f - smoothstep(0.011f, 0.147f, abs(bed));
            let grained = smoothstep(0.214f, 0.816f, 0.57f * layer + 0.294f * grain + 0.419f * grit.z);
            ash *= 0.793f + 0.321f * grained - 0.237f * rib;
            ash *= 1f + wet * 0.352f;
            pigment = mix(pigment, ash, vec3(tuff));
            let edgeNormal = vec3f(0.211f * cone.x / max(1f, radius), 1f, 0.211f * cone.y / max(1f, radius));
            ridges += (edgeNormal - n * dot(n, edgeNormal)) * (0.294f * tuff * sign(bed) * rib);
        }
        let aChoice = p - vec2f(2558f, -8237f);
        let a = abs(aChoice) * vec2f(0.00697f, 0.00241f);
        let pupuke = stone * (1f - smoothstep(0.818f, 1f, max(a.x, a.y)));
        if (pupuke > 0.008f) {
            var flow = mix(vec3f(0.014f, 0.014f, 0.015f), vec3f(0.051f, 0.053f, 0.063f),
                vec3(smoothstep(0.181f, 1.22f, pale2 * 0.561f + fold * 0.42f + grit.z * 0.391f)));
            let curl2 = flecks(aChoice * 1.3f) + 0.53f * flecks(aChoice * 2.274f);
            let rope = fract(aChoice.x * 2.3f + aChoice.y * 5.04f + y * 4.62f + 2.28f * curl2) - 0.43f;
            let foldEdge = smoothstep(0.792f, 1.15f, curl2) * close * smoothstep(0.384f, 0.789f, strand);
            let ridge = 1f - smoothstep(0.003f, 0.141f, abs(rope));
            flow *= 1f - 0.438f * foldEdge * ridge;
            let holes = 1f - smoothstep(0.273f, 0.546f, 0.53f * grit.z + 0.271f * layer + 0.199f * grain);
            let rust = smoothstep(0.59f, 0.994f, shelf + 0.27f * fold);
            flow *= mix(vec3f(1f), vec3f(1.323f, 1.046f, 0.852f), vec3(rust));
            flow *= 0.964f - 0.516f * holes;
            ridges += vec3f(0.243f, 0.174f, 0.336f) * ridge * sign(rope) * foldEdge;
            pigment = mix(pigment, flow, vec3(pupuke));
        }
        layer = mix(layer, 0.37f * layer + 0.296f * grit.z + 0.24f * basin + 0.135f * fold, volcanic);
        pigment *= mix(1f, 0.696f, weights.y);
        let saltLightResult3 = saltLight(layer);
        let saltLightResult4 = saltLight(grit.z);
        pigment *= saltLightResult3 * (0.693f + 0.296f * saltLightResult4);
        pigment *= 0.583f + 0.36f * shelf + 0.104f * grain;
        pigment *= 0.917f + 0.153f * flecks(vec2f(h * 0.11f + rot.y * 0.13f, p.x * 0.414f - p.y * 0.268f));
        let algae = smoothstep(0.456f, 0.882f, shelf + 0.19f * fold) * (1f - smoothstep(0.24f, 2.319f, strand));
        pigment *= mix(vec3f(1f), vec3f(0.541f, 0.701f, 0.518f), vec3(algae));
        pigment *= 1f - 0.652f * wet - 0.091f * intertidal;
        pigment *= mix(vec3f(1f), vec3f(0.523f, 0.572f, 0.469f), vec3(silt * 0.341f));
        if (pupuke > 0.008f) {
            let band = smoothstep(0.023f, 0.267f, strand) * (1f - smoothstep(0.987f, 1.826f, strand));
            let dry2 = 1f - smoothstep(1.245f, 4.526f, strand);
            let density2 = 0.017f + 0.136f * dry2 + 0.626f * band;
            let patchy = clamp(2.673f * shelf + 0.573f * grain + 0.352f * grit.z - 1.973f, 0.017f, 0.989f);
            let cover = density2 * patchy;
            let unresolved = cover * 0.069f;
            let closeShell = 1f - smoothstep(4.5f, 17f, dist);
            var living = unresolved;
            if (closeShell > 0.002f) {
                let uv = mat3x3f(vec3f(0.36f, 0.8f, -0.48f), vec3f(-0.48f, 0.6f, 0.64f), vec3f(0.8f, 0f, 0.6f))
                    * vec3f(aChoice.x, y, aChoice.y) * 29.816f + grit * 0.314f;
                let cell = floor(uv);
                let seed = cell.xz + vec2f(0.719f, 0.277f) * cell.y;
                let r0_ = fleckHash(seed);
                let r1_ = fleckHash(seed + vec2(6.027f));
                let r2_ = fleckHash(seed - vec2(3.372f));
                let delta = fract(uv) - vec3(0.5f) - (vec3f(r0_, r1_, r2_) - vec3(0.5f)) * 0.423f;
                let d = length(delta) + 0.175f * (grit.x - 0.5f);
                let w = 0.163f + 0.209f * r0_;
                let shell = smoothstep(0.009f, 0.126f, d) * (1f - smoothstep(w - 0.096f, w, d));
                let high = shell * smoothstep(-0.073f, 0.049f, cover - fleckHash(seed + vec2(2.27f)));
                living = mix(living, high * (0.28f + 0.62f * r1_), closeShell);
                ridges += transpose(mat3x3f(vec3f(0.36f, 0.8f, -0.48f), vec3f(-0.48f, 0.6f, 0.64f),
                        vec3f(0.8f, 0f, 0.6f))) * delta * high * closeShell;
            }
            pigment = mix(pigment, vec3f(0.295f, 0.277f, 0.216f), vec3(living * pupuke));
            pigment *= 1f + 0.34f * wet * pupuke;
        }
        if (ledge > 0.002f) {
            let support = smoothstep(0.03f, 0.96f, ledge);
            let brightness = smoothstep(0.18f, 0.811f, fragmentIn.beachSection.y);
            let seam = 1f - smoothstep(0.127f, 0.413f, fragmentIn.beachSection.y);
            let waterline = mix(vec3f(0.624f, 0.694f, 0.747f), vec3f(1.095f, 1.269f, 1.447f), vec3(1f - wet));
            pigment *= mix(vec3f(1f), waterline * (0.409f + 1.108f * brightness), vec3(support));
            pigment *= 1f - 0.357f * support * seam;
            let show = support * (1f - smoothstep(21f, 63f, dist));
            if (show > 0.005f) {
                let st = mat2x2f(vec2f(0.676f, -0.737f), vec2f(0.737f, 0.676f)) * p;
                let flecksResult10 = flecks(st * 0.494f);
                let warp = 0.19f * flecksResult10 + 0.056f * flecks(st * 1.166f) + 0.029f * grain;
                let bed2 = 0.342f * y + 0.114f * st.y + warp + 0.021f * grit.z;
                let line2 = fract(bed2 + 0.147f) - 0.5f;
                let fault = flecks(st * vec2f(0.692f, 0.186f) + vec2(warp)) + 0.044f * grain - 0.511f;
                let weather = 1f - smoothstep(0.539f, 1f, shelf - 0.11f * layer);
                let reach = 1f - smoothstep(0.427f, 0.974f, abs(line2) * 4.019f);
                let lip = 1f - smoothstep(0.002f, 0.021f, abs(line2));
                let split = (1f - smoothstep(0.011f, 0.054f, abs(fault))) * weather;
                let narrow2 = (1f - smoothstep(0.006f, 0.031f, abs(fault))) * reach;
                let fractures = max(lip, split * 0.91f + narrow2 * 0.094f);
                let bandLip = 1f - smoothstep(0.002f, 0.061f, abs(line2));
                pigment *= 1f - show * (0.49f * fractures + 0.18f * bandLip);
                pigment *= 1f + show * (0.28f * (layer - 0.39f) + 0.145f * (grain - 0.74f));
                let ridge2 = vec3f(0.254f, -0.1f, -0.248f) * sign(line2) * bandLip + vec3f(0.151f, 0.173f, 0.197f)
                    * sign(fault) * split;
                ridges += (ridge2 - n * dot(n, ridge2)) * show;
            }
        }
        micro = mix(micro, ridges * 0.912f, vec3(rock));
        albedo = mix(albedo, pigment, vec3(rock));
        gloss = mix(gloss, 0.836f - 0.267f * wet - 0.19f * intertidal + 0.128f * pupuke * wet, rock);
    }
    let coverage = shoreWeight;
    shoreAlbedo = albedo;
    landSlope *= 1f - coverage;
    rockSlope = micro * coverage;
    landRoughness = mix(landRoughness, max(0.167f, gloss), coverage);
    (*col) = mix(grass, albedo, vec3(coverage));
    return true;
}
`
