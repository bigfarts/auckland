export const surfaceImprint=`
// The roof survey is already in memory around the settled camera.
// Sample it at terrain height, without the parallax applied to a roof.
// Transfer small differences within a finish. Keep the base palette,
// seasonal change, normal relief and all shadows in the live renderer.
fn surfaceImprint(p: vec2f, dx: vec2f, dy: vec2f, lawn: bool, mask: f32) -> vec3f {
    let edge = scene.flightArea.zw;
    let uv = (p - scene.flightArea.xy) * edge;
    let rim = min(uv, vec2f(1f) - uv);
    let valid = min(rim.x, rim.y);
    let footprint = sqrt(abs(dx.x * dy.y - dy.x * dx.y));
    if (mask <= 0.005f || valid <= 0.0f || footprint >= 0.34f) { return vec3f(1f); }

    let point = textureSampleGrad(flightPhoto, flightPhotoSampler, uv, dx * edge, dy * edge);
    let local = textureSampleLevel(flightPhoto, flightPhotoSampler, uv, 3.17f);
    let field = textureSampleLevel(flightPhoto, flightPhotoSampler, uv, 4.53f);
    let alpha = min(point.a, min(local.a, field.a));
    let coverage = mask * smoothstep(0.0f, 0.086f, valid) * smoothstep(0.964f, 1f, alpha)
        * (1f - smoothstep(0.073f, 0.34f, footprint));

    // Reject shadows, clipped highlights, and edges between materials.
    // A driveway can carry a parked car. Keep a neutral low-contrast
    // neighbourhood around a sample, not an isolated grey car pixel.
    let w = vec3f(0.22f, 0.69f, 0.09f);
    let y = vec3f(dot(point.rgb,w), dot(local.rgb,w), dot(field.rgb,w));
    let lo = min(y.x, min(y.y, y.z));
    let hi = max(y.x, max(y.y, y.z));
    let ratio = (y.xy + 0.028f) / (y.yz + 0.028f);
    let spread = max(1f, max(ratio.x, ratio.y)) / min(1f, min(ratio.x, ratio.y));
    let agreement = 1f - smoothstep(1.39f, 2.22f, spread);
    let lit = smoothstep(0.033f, 0.093f, lo) * (1f - smoothstep(0.47f, 0.69f, hi));

    let red = vec3f(point.r,local.r,field.r);
    let green = vec3f(point.g,local.g,field.g);
    let blue = vec3f(point.b,local.b,field.b);
    let tint = (max(red,green) - blue) / (y + 0.04f);
    let warm = (red - green) / (y + 0.04f);
    var support: f32;
    var variation = vec3f(0f);
    if (lawn) {
        // Turf and cuttings have a blue deficit. Allow summer straw
        // while keeping roof metal, red tile and blue shade off the grass.
        let growth = smoothstep(vec3f(0.109f), vec3f(0.376f), tint)
            * (1f - smoothstep(vec3f(0.21f), vec3f(0.46f), warm));
        support = growth.x * growth.y * mix(0.36f, 1f, growth.z);
        let bleaching = clamp((warm.x - warm.z) * 1.72f, -0.32f, 0.32f);
        let dry = lawnCycle(scene.turfCalendar).x;
        variation = vec3f(0.87f, -0.29f, -0.16f) * bleaching * (0.39f + 0.61f * dry);
    } else {
        let off = max(abs(tint), abs(warm));
        support = 1f - smoothstep(0.092f, 0.263f, max(off.x, max(off.y, off.z)));
    }
    let amount = coverage * agreement * lit * support;
    let detail = clamp(ratio.x - 1f, -0.355f, 0.345f);
    let smudge = clamp(ratio.y - 1f, -0.286f, 0.282f);
    let gain = detail * select(0.71f, 0.88f, lawn) + smudge * select(0.49f, 0.636f, lawn);
    return vec3f(1f) + amount * (variation + vec3f(gain));
}
`

export const groundTexture=`
${surfaceImprint}
var<private> mownCover: f32;

fn leafLustre(surface: ptr<function, PhysicalMaterial>) {
    // A ray skimming a stand of upright blades usually meets another
    // leaf first. Only the exposed tips retain the full grazing glint.
    // In bare chipseal, neighbouring stone also screens the sky in
    // the gaps and cracks. Paint and green lane surfaces cover the pores.
    let specular = 1f - 0.307f * mownCover - 0.657f * sealOcclusion;
    (*surface).specularColor *= specular;
    (*surface).specularColorBlended *= specular;
    (*surface).specularF90_ *= 1f - 0.716f * mownCover - 0.924f * sealOcclusion;
}

// Road blue is area coverage, not opacity. A lane stripe can be narrower
// than one texel. Fit its centre and direction in the native tile, then
// integrate that strip across the screen pixel. Keep the filtered sample
// for ends, intersections and distant grazing views.
fn roadInk(blue: f32, softness: f32) -> f32 {
    return mix(smoothstep(0.158f, 0.714f, blue), min(blue * 1.163f, 1f), softness);
}

// Recover changes of seal narrower than the 2.5 m colour footprint.
// Compare the four 60 cm samples with their own local mean in linear
// green. Reject deep shade, paint and outliers *before* interpolation.
// A white car and its shadow can average to road grey at their edge.
fn sealContrast(uv: vec2f, size: vec2f, broad: f32) -> f32 {
    let grid = uv * size - 0.5f;
    let f = fract(grid);
    let cell = (floor(grid) + 1f) / size;
    let taps = textureGather(1, aerialImageMap, aerialImageSampler, cell);
    let delta = taps - broad;
    let weights = vec4f(1f - f.x, f.x, f.x, 1f - f.x) * vec4f(f.y, f.y, 1f - f.y, 1f - f.y);
    let neutral = smoothstep(vec4f(0.054f), vec4f(0.083f), taps)
        * (1f - smoothstep(vec4f(0.21f), vec4f(0.278f), taps));
    let valid = weights * neutral * (1f - smoothstep(vec4f(0.028f), vec4f(0.068f), abs(delta)));
    // Keep the missing weight at zero contrast. Renormalising it
    // would stretch the last plausible sample into masked areas.
    let support = smoothstep(0.32f, 0.94f, dot(valid, vec4f(1f)));
    // The adjacent sheet may still have only the coarse aerial map.
    let margin = size * (0.5f - abs(uv - 0.5f));
    let interior = smoothstep(1f, 3.5f, min(margin.x, margin.y));
    return interior * support * dot(valid, clamp(5.14f * delta, vec4f(-0.153f), vec4f(0.153f)));
}

fn stripeCorrection(uv: vec2f, du: vec2f, dv: vec2f, blue: f32, softness: f32) -> f32 {
    let size = vec2f(textureDimensions(mapMap, 0));
    let dx = du * size;
    let dy = dv * size;
    let reach = max(dot(dx, dx), dot(dy, dy));
    if (reach >= 16f) {
        return 0f;
    }

    // The four gathers bracket the bilinear cell. Fade the outer texels
    // as we cross a cell boundary so the fit moves continuously.
    // Ask for the middle of that cell, never its threshold. Fractional
    // sampler coordinates can have less precision than the shader.
    let grid = uv * size - 0.5f;
    let f = fract(grid);
    let cell = (floor(grid) + 1f) / size;
    let a = textureGather(2, mapMap, mapSampler, cell, vec2i(-1, -1));
    let b = textureGather(2, mapMap, mapSampler, cell, vec2i(1, -1));
    let c = textureGather(2, mapMap, mapSampler, cell, vec2i(-1, 1));
    let d = textureGather(2, mapMap, mapSampler, cell, vec2i(1, 1));
    let wx = vec4f(1f - f.x, 1f, 1f, f.x);
    let top = vec4f(a.wz, b.wz) * wx * (1f - f.y);
    let bottom = vec4f(c.xy, d.xy) * wx * f.y;
    let middle = vec4f(a.xy, b.xy) * wx;
    let lower = vec4f(c.wz, d.wz) * wx;
    let cols = top + middle + lower + bottom;
    let one = vec4f(1f);
    let rows = vec4f(dot(top, one), dot(middle, one), dot(lower, one), dot(bottom, one));
    let weight = max(dot(cols, one), 0.001f);

    // Central moments of painted area. The minor principal axis is the
    // stripe normal. Choose the longer eigenvector form near either axis.
    let p = vec4f(-1f, 0f, 1f, 2f);
    let first = vec2f(dot(cols, p), dot(rows, p));
    let centre = first / weight;
    let xx = dot(cols, p * p) - first.x * centre.x;
    let yy = dot(rows, p * p) - first.y * centre.y;
    let xy = dot(lower - top + 2f * bottom, p) - first.x * centre.y;
    let axis = vec2f(yy - xx, -2f * xy);
    let gap = length(axis);
    let v = select(axis.yx * vec2f(1f, -1f) + vec2f(0f, gap),
        axis + vec2f(gap, 0f), axis.x > 0f);
    let n = v * inverseSqrt(max(dot(v, v), 1e-10f));
    let offset = centre - f;
    let across = abs(dot(offset, n));
    let along = abs(dot(offset, vec2f(n.y, -n.x)));

    // Three texels of support along the dominant tangent. A small
    // reconstruction footprint absorbs 8-bit coverage and fit error.
    let width = weight * max(abs(n.x), abs(n.y)) * (1.043f / 3f);
    let pixel = vec2f(dot(dx, n), dot(dy, n));
    let footprint = sqrt(dot(pixel, pixel) + 0.1024f);
    let filled = clamp(0.5f * (width + footprint) - across, 0f, min(width, footprint)) / footprint;

    let variance = max(xx + yy, 0.001f);
    var trust = smoothstep(0.09f, 0.345f, gap / variance);
    trust *= smoothstep(0.5f, 1.24f, (variance + gap) / weight);
    trust *= 1f - smoothstep(0.45f, 0.93f, along);
    trust *= 1f - smoothstep(1.12f, 1.91f, footprint);
    trust *= 1f - smoothstep(4f, 16f, reach);
    trust *= smoothstep(0.012f, 0.072f, blue) * (1f - smoothstep(0.91f, 0.998f, blue));
    return trust * (filled - roadInk(blue, softness));
}

var<private> syntheticTurf: bool;

fn groundTexture(xz: vec2f, tint: vec3f) -> vec3f {
    let groundDx = dpdx(xz);
    let groundDy = dpdy(xz);
    let du = dpdx(fragmentIn.vMapUv);
    let dv = dpdy(fragmentIn.vMapUv);
    let sampleLayer = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    if (sampleLayer.w < 0.405f) {
        discard;
    }
    var ids = sampleLayer.xyz;
    let groundRange = length(fragmentIn.vViewPosition);
    if (fragmentIn.planeBand > 0.5f && sampleLayer.w > 0.74f && groundRange < 99f) {
        let cover = smoothstep(0.753f, 0.787f, sampleLayer.w) * (1f - smoothstep(63f, 99f, groundRange));
        shelter = clamp((1f - sampleLayer.w) * 2.361f, 0f, 0.5f) * cover;
    }
    let fineUV = (xz - scene.focusPatch.xy) * scene.focusPatch.z;
    let rim = max(abs(fineUV.x), abs(fineUV.y));
    let sharp = 1f - smoothstep(0.337f, 0.466f, rim);
    if (sharp > 0.0001f && scene.focusPatch.z > 0f) {
        let fine = textureSample(finePaintMap, finePaintSampler, fineUV + vec2(0.5f));
        ids = mix(ids, fine.xyz, vec3(sharp));
        let reach = 1f - smoothstep(10.5f, 18.5f, groundRange);
        stemShade = 2f * (1f - fine.w) * smoothstep(0.48f, 0.524f, fine.w) * sharp * reach;
    }
    if (fragmentIn.planeBand < 0.5f && ids.x < 0.195f) {
        discard;
    }
    if (fragmentIn.planeBand > 0.5f && ids.x > 0.536f) {
        discard;
    }
    let wide = xz / vec2(12.173f);
    let d = vec2f(wide.y, -wide.x);
    let fracture = stoneLayer(wide, 8f);
    let old = clamp(fracture.x * 1.7f, 0f, 1f);
    let exposed = smoothstep(0.024f, 0.093f, dot(tint, vec3f(0.28f, 0.61f, 0.11f)));
    if (fragmentIn.planeBand < 0.5f) {
        let uv = binderUV(xz);
        let tar = textureSample(roadbedMap, roadbedSampler, uv).xyz;
        let wearLayer = textureSample(roadbedMap, roadbedSampler, d * 0.758f).xyz;
        let textureColour = mix(tar, wearLayer, vec3(0.185f)) * vec3f(0.299f, 0.314f, 0.307f);
        let lanePaint = ids.z;
        // Matte binder trades red for green in the survey mask. The
        // signed excess above their neutral sum identifies coloured
        // paint, while a deficit identifies traffic over the stone.
        let excess = ids.y - (1f - ids.x);
        let tyre = clamp(-excess, 0f, 0.064f);
        let white = 1f - smoothstep(0.24f, 0.74f, excess / max(lanePaint, 0.002f));
        let footprint = length(fwidth(xz));
        let softness = clamp(footprint * 7.123f, 0f, 1f);
        var stroke = roadInk(lanePaint, softness);
        let coarse = select(1f, 1f - sharp, scene.focusPatch.z > 0f) * smoothstep(0.57f, 0.67f, sampleLayer.x);
        if (coarse > 0.001f && sampleLayer.z > 0.012f && sampleLayer.z < 0.998f) {
            stroke = clamp(stroke + coarse * stripeCorrection(fragmentIn.vMapUv, du, dv, sampleLayer.z, softness), 0f, 1f);
        }
        // Paint spans pits in the aggregate. Let the chip mask below
        // expose worn binder without erasing stripes over dark patches.
        var wear = mix(0.64f, 1f, smoothstep(0.027f, 0.118f, tar.x)) * (0.627f + 0.305f * old);
        var mark = mix(vec3f(0.678f, 0.428f, 0.042f), vec3f(0.732f, 0.725f, 0.642f), vec3(white));
        var chipseal = textureColour * (0.81f + 0.225f * old);
        let busZone = smoothstep(0.12f, 0.91f, excess - lanePaint);
        let bareRoad = (1f - stroke) * (1f - busZone);
        // Most tyre wear polishes the exposed faces. Very little
        // fresh binder is laid down in comparison with a tar repair.
        let coating = ids.x + 0.739f * tyre;
        chipseal = weatheredChip(xz, uv, chipseal, fracture, coating, tyre, stroke, bareRoad);
        var sealTone = 0.776f;
        var contrast = 0f;
        if (scene.photoArea.z > 0f) {
            let photoUV = ((xz - scene.photoArea.xy) / vec2(1200f) - vec2(0.5f)) * scene.photoArea.z + vec2(0.5f);
            let size = vec2f(textureDimensions(aerialImageMap, 0));
            let lod = log2(max(1f, (size.x - 2f) / 480f));
            let road = textureSampleLevel(aerialImageMap, aerialImageSampler, photoUV, lod).xyz;
            let level = dot(road, vec3f(0.229f, 0.692f, 0.079f));
            let spread = max(abs(road.y - road.x), abs(road.y - road.z));
            var clean = smoothstep(0.045f, 0.094f, level) * (1f - smoothstep(0.229f, 0.332f, level));
            clean *= 1f - smoothstep(0.023f, 0.067f, spread);
            sealTone = mix(sealTone, mix(0.568f, 0.924f, smoothstep(0.088f, 0.196f, level)), clean);
            if (size.x > 1202f && footprint < 0.77f && clean > 0f) {
                let visible = 1f - smoothstep(0.23f, 0.77f, footprint);
                contrast = sealContrast(photoUV, size, road.y) * clean * bareRoad * visible;
            }
        }
        let bind = clamp((0.961f - coating) * 4.83f, 0f, 1f);
        let shoulder = 1f - smoothstep(0.788f, 0.936f, coating);
        let oldSeal = smoothstep(0.571f, 0.935f, sealTone);
        let sunBleach = 0.52f * oldSeal + 0.48f * sealAge;
        let film = smoothstep(0.107f, 0.166f, fracture.y + 0.035f * roadPits);
        let dampSilt = shoulder * (0.147f + 0.211f * film + 0.284f * roadPits);
        let freshSeal = mix(vec3f(0.676f, 0.782f, 0.896f), vec3f(0.837f, 0.901f, 0.964f), vec3(sunBleach));
        chipseal *= freshSeal * sealTone;
        // Let darker repairs cover the aggregate, with less relief
        // and a cooler, smoother return than the exposed stone.
        chipseal *= 1f + contrast * vec3f(1.19f, 1f, 0.81f);
        landSlope *= 1f + 1.37f * contrast;
        chipseal *= mix(vec3f(1f), vec3f(0.738f, 0.642f, 0.511f), vec3(dampSilt));
        chipseal *= 1f - (0.059f + 0.196f * film) * bind;
        landRoughness = clamp(landRoughness - 0.051f * bind - 0.063f * (1f - sunBleach)
            + 0.118f * dampSilt + 0.433f * contrast, 0.631f, 0.987f);
        let close = 1f - smoothstep(0.032f, 0.181f, footprint);
        if (stroke > 0.001f || busZone > 0.001f) {
            let margin = 1f - smoothstep(0.382f, 0.96f, lanePaint);
            let chips = 0.657f * flecks(xz * 7.14f) + 0.343f * flecks(xz * 34.3f);
            let abrasion = chips + 0.318f * roadPits + 0.354f * sealAge + 0.222f * margin;
            let bare = smoothstep(1.055f, 1.331f, abrasion) * close;
            let speckle = (0.399f - roadPits) * 0.209f * close;
            wear *= clamp(0.906f + speckle - 0.773f * bare, 0.094f, 1f);
            mark *= mix(vec3f(0.979f, 0.97f, 0.978f), vec3f(0.874f, 0.874f, 0.879f), vec3(sealAge));
            chipseal *= mix(vec3f(1f), vec3f(0.323f, 1.27f, 0.776f), vec3(busZone * (1f - 0.63f * bare)));
            landRoughness = mix(landRoughness, 0.773f + 0.115f * bare, stroke * wear);
        }
        return mix(chipseal, mark, vec3(wear * stroke));
    }
    if (sharp > 0.99f && scene.focusPatch.z > 0f) {
        let vergeEyeResult = vergeEye();
        cutEdge(&ids, xz, fineUV + vec2(0.5f), vergeEyeResult, length(fragmentIn.vViewPosition));
    }
    let label = ids.y;
    constructed = smoothstep(0.72f, 0.877f, label);
    var choice: vec3f;
    if (label < 0.691f) {
        let condition = label < 0.141f && ids.x < 0.026f && ids.z < 0.151f;
        choice = turfSurface(xz, tint, exposed, condition);
    } else {
        choice = vec3f(0f);
    }
    var grass = choice;
    if (label < 0.712f && ids.x < 0.132f) {
        var coast: vec3f;
        let shoreFinishResult = shoreFinish(xz, label, ids.z, tint, grass, &coast);
        if (shoreFinishResult) {
            return coast;
        }
    }
    if (label > 0.713f && ids.x < 0.009f && ids.z > 0.273f && abs(xz.x - 8495f) < 89f
        && abs(xz.y - 4336f) < 56f) {
        let uv2 = binderUV(xz);
        let edge = flecks(xz * 0.354f) + 0.33f * flecks(xz * 3.867f);
        let grain = flecks(xz * 1.367f) + 0.27f * flecks(xz * 15.73f);
        let base = textureSample(roadbedMap, roadbedSampler, uv2).xyz * vec3f(0.421f, 0.454f, 0.412f);
        let mixin = stoneLayer(xz * 0.627f, 5f) * vec3f(0.428f, 0.349f, 0.256f);
        let yard = smoothstep(0.366f, 0.651f, ids.z + 0.146f * (edge - 0.637f) + 0.193f * (grain - 0.627f));
        let reliefResult = relief(xz * 0.627f, 4f);
        let reliefResult2 = relief(uv2, 0f);
        landSlope = mix(reliefResult, reliefResult2 * 0.62f, vec2(yard));
        landRoughness = 0.876f;
        return mix(mixin, base, vec3(yard)) * (0.611f + 0.316f * edge + 0.32f * grain);
    }
    if (label > 0.713f && label < 0.829f && ids.x < 0.011f && ids.z > 0.038f && ids.z < 0.213f) {
        let lane = xz - vec2f(1617.15f, -642.8f);
        let band = xz - vec2f(1571.339f, -526.504f);
        if (dot(lane, lane) < 573f || dot(band, band) < 155f) {
            let uv3 = binderUV(xz);
            let asphalt = textureSample(roadbedMap, roadbedSampler, uv3).xyz;
            let foot = length(lane);
            let worn = flecks(xz * 0.249f) + 0.421f * flecks(xz * 1.837f);
            let sweep = 1f - smoothstep(0.033f, 0.161f, abs(foot - 5.12f));
            var red = weatheredChip(xz, uv3, asphalt * vec3f(0.369f, 0.226f, 0.212f), fracture, 1f, 0f, 0f, 0f);
            red *= 0.796f + 0.281f * worn - 0.165f * sweep;
            landSlope = relief(uv3, 0f) * 0.713f;
            landRoughness = 0.858f;
            return red;
        }
        let court = xz - vec2f(2146.9f, 437.6f);
        if (dot(court, court) < 1742f) {
            let uv4 = mat2x2f(vec2f(0.894273f, 0.447525f), vec2f(-0.447525f, 0.894273f)) * court;
            let slabs = uv4 / vec2f(0.761f, 0.743f);
            let joint = abs(fract(slabs + vec2(0.5f)) - vec2(0.5f));
            let width = max(0.0007f, max(fwidth(slabs.x), fwidth(slabs.y)));
            let vein = (1f - smoothstep(0.003f, 0.012f + width, min(joint.x, joint.y))) * min(1f, 0.032f / width);
            let chip = fleckHash(floor(slabs));
            var base2 = stoneLayer(xz * 0.418f + vec2(chip * 0.041f), 9f) * vec3f(0.574f, 0.762f, 1.002f);
            base2 *= 0.761f + 0.212f * chip + 0.251f * flecks(xz * 0.285f);
            landSlope = relief(xz * 0.418f, 2f) * 0.617f;
            landRoughness = 0.799f + 0.071f * chip;
            return mix(base2, vec3f(0.293f, 0.299f, 0.253f), vec3(0.691f * vein));
        }
    }
    if (ids.x < 0.006f && label > 0.134f && label < 0.218f && ids.z > 0.009f && ids.z < 0.173f) {
        let luma = clamp((label * 255f - 39f) / 14f, 0f, 1f);
        let age = clamp((ids.z * 255f - 7f) / 30f, 0f, 1f);
        let rot = mat2x2f(vec2f(0.848f, -0.53f), vec2f(0.53f, 0.848f));
        let p = rot * xz;
        let patchUV = p * 0.477f;
        let rise = flecks(p * 0.238f);
        let crumb = flecks(xz * 1.74f) - 0.5f;
        let blade = flecks(p * vec2f(5.39f, 11.76f)) - 0.5f;
        let crust = flecks(xz * 17.03f) - 0.5f;
        let hoof = age + 0.217f * crumb + 0.17f * blade + 0.118f * crust;
        let straw = smoothstep(0.153f, 1.08f, hoof);
        let scuff = smoothstep(0.862f, 1.087f, hoof + crumb * 0.03f);
        let cloth = textureSample(turfMap, turfSampler, patchUV + vec2f(0.143f * rise, -0.109f * rise)).xyz;
        let cover2 = textureSample(turfMap, turfSampler, vec2f(-xz.y, xz.x) * 0.681f).xyz;
        let pigment = mix(vec3f(0.151f, 0.347f, 0.236f), vec3f(0.353f, 0.416f, 0.36f), vec3(straw));
        var sward = mix(cloth, cover2, vec3(0.372f)) * pigment;
        let value = 0.489f + 0.843f * luma + 0.143f * rise + 0.169f * crumb + 0.327f * blade + 0.237f * crust;
        let soilUV = xz * 0.793f;
        let soil = stoneLayer(soilUV, 6f) * vec3f(0.919f, 1.054f, 1.236f);
        sward = mix(sward, soil, vec3(0.711f * scuff)) * clamp(value, 0.372f, 1.592f);
        let fieldSlope = transpose(rot) * relief(patchUV, 1f);
        let reliefResult3 = relief(soilUV, 3f);
        landSlope = mix(fieldSlope * 0.958f, reliefResult3 * 0.81f, vec2(scuff));
        landRoughness = 0.948f - 0.043f * scuff;
        reserveWeight = smoothstep(0.134f, 0.153f, label) * (1f - smoothstep(0.21f, 0.218f, label));
        return mix(grass, sward, vec3(reserveWeight));
    }
    if (ids.x < 0.079f && label < 0.651f) {
        let cone = (xz - vec2f(9794f, -7555f)) / vec2f(2424f, 2297f);
        let lava = 1f - smoothstep(0.934f, 1f, dot(cone, cone));
        let labelValue5 = label > 0.153f && label < 0.383f;
        var condition2 = labelValue5;
        if (labelValue5) {
            condition2 = label > 0.299f || ids.z > 0.186f;
        }
        let margin2 = condition2;
        var condition3 = margin2;
        if (!margin2) {
            condition3 = lava > 0.464f && ids.z < 0.386f;
        }
        if (condition3) {
            let scale = xz * 0.643f;
            let gravel = stoneLayer(scale, 5f);
            let dark = stoneLayer(xz * 0.718f, 7f);
            let wear2 = flecks(xz * 0.816f) + 0.29f * flecks(xz * 7.14f);
            let aggregate = smoothstep(0.385f, 0.841f, wear2);
            var grit = mix(gravel * vec3f(0.343f, 0.293f, 0.276f), dark * vec3f(0.191f, 0.17f, 0.156f),
                vec3(aggregate * 0.496f));
            let gritSize = stoneLayer(xz * 0.469f, 5f).y;
            grit *= 0.518f + 0.83f * smoothstep(0.113f, 0.274f, gritSize);
            let edge2 = clamp((0.336f - label) * 6.771f, 0f, 1f);
            let chips2 = flecks(xz * 5.21f) + 0.39f * flecks(xz * 22.39f);
            let coverage = smoothstep(0.189f, 0.327f, label + 0.133f * edge2 * (chips2 - 0.526f))
                * (1f - smoothstep(0.345f, 0.422f, label));
            let rock = mix(gravel * 0.066f, dark * vec3f(0.087f, 0.091f, 0.114f), vec3(aggregate * 0.47f));
            let base3 = mix(grass * 0.644f, rock, vec3(lava));
            landRoughness = 0.956f;
            landSlope = relief(scale, 4f) * (0.973f + 0.467f * edge2);
            return mix(base3, grit, vec3(coverage)) * (0.621f + 0.262f * wear2 + 0.219f * chips2);
        }
    }
    if (label < 0.143f && (ids.z > 0.044f || label < 0.121f) && ids.x < 0.081f) {
        let margin3 = clamp((0.12549f - label) * 12.14286f, 0f, 1f) * (1f - smoothstep(0.002f, 0.028f, ids.x));
        let dry = abs(xz.x + 118f) < 24f && abs(xz.y + 3281f) < 24f;
        let coverId = clamp((ids.z - margin3 * select(0.811765f, 0.015686f, dry)) / max(0.109f, 1f - margin3), 0f,
            1f);
        let forestEdge = smoothstep(0.044f, 0.229f, coverId) * (1f - smoothstep(0.01f, 0.081f, ids.x));
        let wetland = smoothstep(0.378f, 0.542f, coverId);
        let basalt = smoothstep(0.278f, 0.337f, coverId) * (1f - wetland);
        let tidal = smoothstep(0.662f, 0.862f, coverId);
        let soilUV2 = xz * 0.5f;
        let soilUVValue = vec3f(soilUV2, 6f);
        let soilSample = textureSample(normalLayersMap, normalLayersSampler, vec2f(soilUVValue.xy),
            i32(soilUVValue.z));
        let earth = sRGBTransferEOTF(soilSample).xyz;
        let gravel2 = stoneLayer(vec2f(xz.y, -xz.x) * 0.791f, 5f);
        let mulchUV = mat2x2f(vec2f(0.891f, 0.454f), vec2f(-0.454f, 0.891f)) * xz;
        let leafBreaks = flecks(mulchUV * 1.681f) + 0.23f * flecks(xz * 9.35f);
        let humus = 0.61f * flecks(mulchUV * 0.377f) + 0.43f * leafBreaks + 0.333f * flecks(xz * 6.829f);
        let low = 1f - smoothstep(0.293f, 1.18f, humus);
        let padUV = vec2f(0.437f * xz.x - 0.216f * xz.y, 0.216f * xz.x + 0.437f * xz.y);
        let padUVValue = vec3f(padUV, 10f);
        let mossSample = textureSample(normalLayersMap, normalLayersSampler, vec2f(padUVValue.xy),
            i32(padUVValue.z));
        let matting = sRGBTransferEOTF(mossSample).xyz;
        let veil = smoothstep(0.597f, 1.016f, humus + 0.688f * matting.y + 0.269f * earth.y);
        let moss = mix(matting * vec3f(0.471f, 0.924f, 1.039f), grass * vec3f(0.627f, 0.744f, 0.559f),
            vec3(0.291f));
        let litter = earth * vec3f(0.628f, 0.69f, 0.741f);
        var organic = mix(litter, moss, vec3(0.266f + 0.517f * veil));
        organic *= 0.671f + 0.308f * flecks(xz * 0.251f + vec2(humus * 0.165f)) + 0.212f * leafBreaks
            + 0.154f * matting.y;
        let soilUVValue2 = vec3f(soilUV2, 3f);
        let earthNormal = textureSample(normalLayersMap, normalLayersSampler, vec2f(soilUVValue2.xy),
            i32(soilUVValue2.z));
        let net = earthNormal.xyz * 2f - vec3(1f);
        let reliefResult5 = relief(padUV, 1f);
        var earthSlope = mix(net.xy / vec2(max(0.42f, net.z)), reliefResult5 * 0.781f,
            vec2(veil * (1f - basalt) * (1f - wetland)));
        if (basalt < 1f && wetland < 1f) {
            let dry2 = sRGBTransferEOTF(vec4f(mossSample.www, 1f)).xyz;
            let scrub = sRGBTransferEOTF(vec4f(soilSample.w, earthNormal.w, 0.391f * soilSample.w
                    + 0.361f * earthNormal.w, 1f)).xyz;
            let straw2 = dry2 * vec3f(0.913f, 0.681f, 0.413f);
            let matter = scrub * vec3f(0.814f, 0.674f, 0.467f);
            let dampness = smoothstep(0.391f, 1.037f, humus + 0.133f * matting.y - 0.132f * earth.y);
            let flecksResult11 = flecks(xz * 0.167f + vec2(humus * 0.071f));
            let mulch = smoothstep(0.271f, 0.733f, flecksResult11 + 0.258f * low - 0.119f * matting.y);
            var patchwork = mix(matter, straw2, vec3(mulch));
            let raw = dot(patchwork, vec3f(0.26f, 0.64f, 0.1f));
            let opening = smoothstep(0.077f, 0.239f, raw + 0.054f * leafBreaks - 0.117f * dampness);
            let fraction = (0.694f + 0.229f * opening - 0.311f * dampness) * (1f - wetland) * (1f - basalt);
            patchwork *= mix(vec3f(0.993f, 0.874f, 0.846f), vec3f(0.448f, 0.612f, 0.541f), vec3(dampness));
            patchwork *= 0.851f + 0.331f * leafBreaks + 0.237f * earth.y;
            organic = mix(organic, patchwork, vec3(fraction));
            let sx = dpdx(xz);
            let sz = dpdy(xz);
            let det = sx.x * sz.y - sx.y * sz.x;
            let rise2 = vec2f(sz.y, -sz.x) * dpdx(raw) + vec2f(-sx.y, sx.x) * dpdy(raw);
            let reliefDelta = rise2 * sign(det) / vec2(max(0.00000031f, abs(det)));
            let soften = 1f - smoothstep(0.007f, 0.031f, length(sx) + length(sz));
            earthSlope -= clamp(reliefDelta * 0.00417f, vec2(-0.41f), vec2(0.41f)) * fraction * soften;
        }
        let scoria = mix(gravel2 * 0.122f, earth * vec3f(0.262f, 0.351f, 0.529f), vec3(low));
        organic = mix(organic, scoria, vec3(basalt));
        organic *= 0.91f + 0.173f * exposed;
        let silt = mix(earth * vec3f(0.339f, 0.413f, 0.655f), gravel2 * vec3f(0.087f, 0.107f, 0.144f),
            vec3(0.216f + 0.403f * low));
        let flecksResult12 = flecks(xz * 0.209f + vec2(humus * 0.141f));
        let channel = flecksResult12 + 0.493f * flecks(xz * 0.631f) + 0.136f * humus;
        let sheen = wetland * smoothstep(0.737f, 1.03f, channel);
        let pool = tidal * smoothstep(1.038f, 1.136f, channel + 0.123f * low);
        var shore = mix(moss, silt, vec3(0.331f + 0.589f * tidal));
        shore *= mix(vec3f(1.117f, 1.093f, 1.056f), vec3f(0.427f, 0.473f, 0.534f), vec3(sheen));
        shore = mix(shore, vec3f(0.016f, 0.026f, 0.034f), vec3(pool * 0.691f));
        grass = mix(grass, mix(organic, shore, vec3(wetland)), vec3(forestEdge));
        landSlope = mix(landSlope, earthSlope * (0.911f - 0.496f * sheen - 0.387f * pool), vec2(forestEdge));
        landRoughness = mix(landRoughness, 0.967f - 0.504f * sheen - 0.297f * pool, forestEdge);
        if (margin3 > 0.02f) {
            let veins = flecks(xz * 2.172f) + 0.263f * flecks(xz * 15.37f);
            let pattern = clamp(0.36f * veins + 0.491f * humus + 0.273f * flecks(xz * 0.266f), 0f, 1f);
            var wetEdge = smoothstep(0.13f, 0.984f, margin3 + 0.568f * (pattern - 0.651f));
            let rimSoil = mix(earth * vec3f(0.646f, 0.709f, 0.818f), gravel2 * vec3f(0.149f, 0.177f, 0.164f),
                vec3(0.321f + 0.361f * low));
            var rush = mix(rimSoil, grass * vec3f(0.842f, 0.841f, 0.763f), vec3(0.229f + 0.574f * pattern));
            if (dry) {
                let sunburnt = mix(grass * vec3f(2.53f, 1.379f, 0.836f), earth * vec3f(1.416f, 1.313f, 0.912f),
                    vec3(0.371f + 0.269f * low));
                rush = max(grass, sunburnt * (0.863f + 0.587f * pattern));
                wetEdge = smoothstep(0.173f, 0.94f, margin3 + 0.849f * (pattern - 0.618f));
            } else {
                let soaked = smoothstep(0.213f, 0.94f, margin3 + 0.327f * (pattern - 0.594f));
                let siltBed = mix(earth * vec3f(0.536f, 0.758f, 0.831f), gravel2 * vec3f(0.144f, 0.176f, 0.152f),
                    vec3(0.46f + 0.287f * low));
                rush = mix(rush, siltBed, vec3(0.493f * soaked));
                rush *= mix(vec3f(0.906f, 0.964f, 0.943f), vec3f(0.471f, 0.579f, 0.518f), vec3(soaked));
            }
            grass = mix(grass, rush, vec3(wetEdge));
            landRoughness = mix(landRoughness, select(0.691f, 0.941f, dry), wetEdge);
        }
    }
    if (label < 0.143f) {
        // Opaque G32 lawn. Exclude tidal mud, understorey, path seams
        // and alternative finishes which returned above.
        let turf = smoothstep(0.12f, 0.125f, label) * (1f - smoothstep(0.13f, 0.141f, label));
        mownCover = turf * (1f - smoothstep(0.045f, 0.151f, ids.z)) * (1f - smoothstep(0.003f, 0.026f, ids.x));
        // Coverage of chalk on short grass. The mask keeps G32 and
        // adds R4 B10. Check both channels through antialiased edges.
        // Skia can round the two blended G32 contributions to G31.
        // Account for one level of rounding per channel and mip level.
        if (ids.x > 0f && ids.z > 0.0001f && ids.x < 0.016f && abs(label - 0.12549f) < 0.0044f
            && abs(ids.z - 2.5f * ids.x) < 0.011f && ids.z < 0.041f) {
            let cover = ids.z * 25.5f;
            let tips = min(0.34f, 0.055f + dot(grass, vec3f(0.44f, 0.8f, 0.36f)));
            grass += vec3f(0.988f, 1f, 0.953f) * (tips * cover);
            mownCover = turf;
        }
        return grass * surfaceImprint(xz, groundDx, groundDy, true, mownCover);
    }
    let grit2 = stoneLayer(xz / vec2(1.74f), 6f) * vec3f(0.76f, 0.77f, 0.69f);
    let sand = stoneLayer(xz / vec2(2.48f), 5f) * vec3f(1.57f, 1.61f, 1.28f);
    var path = stoneLayer(xz / vec2(2.812f), 9f) * vec3f(1.15f, 1.458f, 1.86f);
    let soil2 = flecks(xz * 0.674f) + 0.32f * flecks(xz * 2.716f);
    let crack = 1f - smoothstep(0.018f, 0.077f, fracture.y);
    path *= 0.693f + 0.21f * old + 0.116f * soil2;
    path *= 1f - 0.47f * crack * smoothstep(0.531f, 0.933f, soil2);
    path *= mix(0.727f, 1f, smoothstep(0.029f, 0.483f, soil2));
    if (label < 0.397f) {
        let reliefResult6 = relief(xz / vec2(1.74f), 3f);
        landSlope = mix(landSlope, reliefResult6 * 0.724f, vec2(smoothstep(0.145f, 0.31f, label)));
    } else {
        if (label < 0.697f) {
            landSlope = relief(xz / vec2(2.48f), 4f) * 0.568f;
        } else {
            landSlope = relief(xz / vec2(2.812f), 2f) * 0.486f;
        }
    }
    landRoughness = 0.941f - 0.064f * old;
    if (ids.x > 0.028f && ids.x < 0.184f && label > 0.739f && label < 0.835f && ids.z > 0.258f) {
        constructed = 1f;
        hardstand = 1f;
        let family = (ids.z * 255f - 72f) / 16f;
        // The final court slot stores a surveyed green. The channels
        // encode green brightness and the red and blue differences.
        // World-space grain and a mottled nap continue across sheets.
        let field = family > 10.15f && family < 10.54f;
        if (field || (family > 10.58f && family < 11.32f)) {
            let mask = ids * 255f;
            var mottled = 0f;
            var paving = 0f;
            var rgb: vec3f;
            if (field) {
                syntheticTurf = true;
                // B235–240. Encode luma and two opponent colours.
                // The transform is affine so filtered blue, red, green
                // and white all interpolate without crossing a palette.
                let y = 70f + 4.5f * (mask.x - 10f);
                let co = 5.5f * (202f - mask.y);
                let cg = 8f * (mask.z - 238f);
                rgb = vec3f(y + cg - co, y - cg, y + cg + co);
            } else {
                let g = 100f + 5.25f * (mask.y - 190f);
                mottled = step(27.5f, mask.x);
                let lawnRGB = vec3f(g + 22f - 2f * (mask.x - 18f * mottled), g, g - 8f - 4.6f * (mask.z - 242f));
                // Turf begins at R10. R8 carries the adjoining paving in
                // this same slot so filtering cannot decode court lines.
                paving = 1f - smoothstep(8f, 10f, mask.x);
                let lightness = 100f + 6f * (mask.y - 190f);
                let warmth = 3.5f * (mask.z - 242f);
                let pavedRGB = vec3f(lightness + warmth, lightness, lightness - warmth - 3f);
                rgb = mix(lawnRGB, pavedRGB, vec3(paving));
            }
            let pigment = pow(max(rgb + vec3(14.025f), vec3(0f)) / 269.025f, vec3(2.4f));
            let p = mat2x2f(vec2f(0.847998f, -0.529999f), vec2f(0.529999f, 0.847998f)) * xz;
            let tuft = flecks(p * 0.423f) - 0.5f;
            let spread = flecks(xz * 0.094f) - 0.5f;
            let close = 1f - smoothstep(0.008f, 0.062f, max(length(dpdx(xz)), length(dpdy(xz))));
            let pile = flecks(p * vec2f(29.43f, 46.21f)) - 0.5f;
            let grain = flecks(xz * 5.04f) - 0.5f;
            let wear = 0.103f * spread + 0.084f * tuft + 0.096f * grain;
            let nap = 1f + wear * (1f + 1.93f * mottled) + 0.376f * pile * close;
            let grit = 1f + 0.112f * grain + 0.051f * spread + 0.182f * pile * close;
            let scale = mix(0.071f + 0.173f * close, 0.182f + 0.156f * close, paving);
            landSlope = relief(p * 0.853f + vec2f(tuft, spread) * 0.106f, 1f) * scale;
            landRoughness = mix(0.914f + 0.062f * grain, 0.836f + 0.094f * grain, paving);
            // Convert the sunlit photograph to diffuse reflectance
            // before applying the current sky and solar exposure.
            return pigment * mix(nap, grit, paving) * 0.315f;
        }
        var pigment2: vec3f;
        if (family < 0.5f) {
            pigment2 = vec3f(0.072f, 0.079f, 0.078f);
        } else {
            if (family < 1.5f) {
                pigment2 = vec3f(0.133f, 0.143f, 0.145f);
            } else {
                if (family < 2.5f) {
                    pigment2 = vec3f(0.259f, 0.263f, 0.249f);
                } else {
                    if (family < 3.5f) {
                        pigment2 = vec3f(0.029f, 0.083f, 0.054f);
                    } else {
                        if (family < 4.5f) {
                            pigment2 = vec3f(0.063f, 0.147f, 0.094f);
                        } else {
                            if (family < 5.5f) {
                                pigment2 = vec3f(0.021f, 0.129f, 0.049f);
                            } else {
                                if (family < 6.5f) {
                                    pigment2 = vec3f(0.012f, 0.071f, 0.156f);
                                } else {
                                    if (family < 7.5f) {
                                        pigment2 = vec3f(0.023f, 0.115f, 0.237f);
                                    } else {
                                        if (family < 8.5f) {
                                            pigment2 = vec3f(0.026f, 0.149f, 0.152f);
                                        } else {
                                            if (family < 9.5f) {
                                                pigment2 = vec3f(0.196f, 0.056f, 0.032f);
                                            } else {
                                                pigment2 = vec3f(0.183f, 0.191f, 0.096f);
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
        let ink = clamp((ids.x * 255f - 11f) / 32f, 0f, 1f);
        let yellow = clamp((208f - label * 255f) / max(16f * ink, 1f), 0f, 1f);
        let chalk = mix(vec3f(0.754f, 0.745f, 0.684f), vec3f(0.788f, 0.486f, 0.081f), vec3(yellow));
        let gritCoat = stoneLayer(xz * 0.835f, 4f);
        let fleck = clamp(0.65f + gritCoat.x * 1.46f, 0.684f, 1.28f);
        var fade = clamp(0.097f * (soil2 - 0.24f) + 0.062f * old, 0f, 0.24f);
        if (family > 2.5f) {
            fade *= 0.43f;
        }
        var coat = mix(pigment2, vec3f(0.371f, 0.366f, 0.339f), vec3(fade));
        coat = mix(coat, chalk, vec3(ink * (0.792f + 0.136f * fleck - 0.173f * soil2)));
        landSlope *= 0.773f;
        landRoughness = 0.836f + 0.084f * soil2 - 0.071f * ink;
        return coat * fleck * (1f - crack * 0.31f * soil2) * (0.821f + 0.238f * old);
    }
    if (ids.x > 0.067f && ids.x < 0.096f && label > 0.867f && ids.z > 0.26f && xz.x > 1484f && xz.x < 2185f
        && xz.y > -846f && xz.y < -201f) {
        constructed = 1f;
        hardstand = 1f;
        let family2 = (ids.z * 255f - 74f) / 28f;
        if (family2 < 0.5f) {
            let uv5 = binderUV(xz);
            let chip2 = textureSample(roadbedMap, roadbedSampler, uv5).xyz;
            sealedTar = 0.84f;
            landRoughness = 0.874f;
            landSlope *= 0.58f;
            let fleck2 = stoneLayer(xz * 0.573f, 4f);
            let grain2 = 0.832f * chip2.x + 0.168f * dot(fleck2, vec3f(0.31f, 0.57f, 0.12f));
            return vec3f(0.293f, 0.296f, 0.282f) * grain2 * (0.79f + 0.38f * old) * (1f - 0.256f * crack * soil2);
        }
        let brick = family2 > 2.5f && family2 < 3.5f;
        let grid = label > 0.923f;
        let basis = select(vec2f(0.933175f, 0.359423f), vec2f(0.765159f, 0.643842f), vec2(grid));
        let p2 = xz - select(vec2f(1743.1f, -683.85f), vec2f(1707.9f, -507.85f), vec2(grid));
        let q = vec2f(dot(p2, basis), dot(p2, vec2f(-basis.y, basis.x)));
        if (family2 > 4.5f) {
            let floorResult = floor((q.x + 31.66f) / 3.682f);
            let band2 = 0.951f + 0.045f * (floorResult - floor(floorResult / 2f) * 2f);
            let pile = stoneLayer(q * 0.472f, 4f);
            landRoughness = 0.945f;
            landSlope *= 0.824f;
            return vec3f(0.033f, 0.104f, 0.037f) * band2 * (0.66f + 1.94f * pile.y) * (0.923f + 0.13f * old);
        }
        var spanChoice: vec2f;
        if (brick) {
            spanChoice = vec2f(0.222f, 0.113f);
        } else {
            if (family2 > 3.5f) {
                spanChoice = vec2f(0.606f, 0.401f);
            } else {
                spanChoice = select(vec2f(1.54f), vec2f(0.483f, 0.322f), vec2(family2 > 1.5f));
            }
        }
        let span = spanChoice;
        let pixel = max(fwidth(q), vec2f(0.000001f));
        var tile = q / span;
        if (brick || family2 > 1.5f) {
            let floorResult2 = floor(tile.y);
            tile.x += (floorResult2 - floor(floorResult2 / 2f) * 2f) * 0.5f;
        }
        let inner = (vec2(0.5f) - abs(fract(tile) - vec2(0.5f))) * span;
        var joint2: f32;
        if (brick) {
            joint2 = 0.0042f;
        } else {
            joint2 = select(0.0033f, 0.0055f, family2 < 1.5f);
        }
        var seam = vec2(1f) - smoothstep(vec2(joint2) - pixel * 0.54f, vec2(joint2) + pixel * 0.54f, inner);
        seam *= vec2(1f) - smoothstep(span * 0.11f, span * 0.63f, pixel);
        let border = max(seam.x, seam.y);
        let tone = fract(dot(fract(floor(tile) * vec2f(0.1031f, 0.11369f)), vec2f(24.2471f, 19.19f)));
        var tintBlockChoice: vec3f;
        if (brick) {
            tintBlockChoice = vec3f(0.57f, 0.292f, 0.218f);
        } else {
            if (family2 > 3.5f) {
                tintBlockChoice = vec3f(0.796f, 0.903f, 0.983f);
            } else {
                tintBlockChoice = select(vec3f(0.958f, 1.118f, 1.29f), vec3f(0.441f, 0.514f, 0.562f),
                    vec3(family2 > 1.5f));
            }
        }
        let tintBlock = tintBlockChoice;
        let wobble = (tone - 0.5f) * select(0.139f, 0.38f, brick) * (1f - smoothstep(0.117f, 0.736f,
                length(pixel)));
        var coat2 = stoneLayer(xz / vec2(2.236f), 9f) * tintBlock;
        coat2 *= (0.818f + 0.228f * old + 0.069f * soil2 + wobble) * (1f - 0.221f * crack * soil2);
        landRoughness = 0.774f + 0.106f * soil2 + 0.108f * border;
        landSlope += vec2f(seam.x, seam.y) * sign(fract(tile) - vec2(0.5f)) * 0.102f;
        return coat2 * (1f - 0.553f * border);
    }
    if (abs(ids.x - 0.10196078f) < 0.00784f && label > 0.838f && label < 0.919f && ids.z > 0.266f) {
        constructed = 1f;
        hardstand = 1f;
        let bearing = (floor(ids.z * 255f + 0.5f) - 158f) * 0.01805513f + 1.9300628f;
        let row = vec2f(cos(bearing), sin(bearing));
        let p3 = mat2x2f(vec2f(row.x, -row.y), vec2f(row.y, row.x)) * xz;
        let code = floor(label * 255f + 0.5f);
        let warm = code == 232f || code == 230f;
        let slab = code == 218f || code == 219f || code == 221f || code == 223f || code == 226f;
        let exposedMix = code == 229f;
        var choice2: vec2f;
        if (exposedMix) {
            choice2 = vec2f(1.194f, 1.182f);
        } else {
            if (warm) {
                choice2 = vec2f(0.316f, 0.703f);
            } else {
                choice2 = select(vec2f(0.159f, 0.379f), vec2f(0.267f, 0.586f), vec2(slab));
            }
        }
        var span2 = choice2;
        let porphyry = code == 231f;
        if (porphyry) {
            span2 = vec2f(0.124f, 0.174f);
        }
        let pixel2 = max(0.0007f, max(fwidth(p3.x), fwidth(p3.y)));
        let run = floor(p3.x / span2.x);
        let bond = fleckHash(vec2f(run, 46.719f));
        if (slab) {
            span2.y *= 0.767f + 0.131f * floor(4f * bond);
        }
        if (porphyry) {
            span2.y *= 0.856f + 0.257f * floor(3.94f * bond);
        }
        var unit = p3 / span2;
        if (!exposedMix) {
            var unitChoice: f32;
            if (slab || porphyry) {
                unitChoice = 0.291f * bond;
            } else {
                unitChoice = 0f;
            }
            unit.y += 0.5f * (run - floor(run / 2f) * 2f) + unitChoice;
        }
        let id = floor(unit);
        let edge3 = (vec2(0.5f) - abs(fract(unit) - vec2(0.5f))) * span2;
        let end = min(edge3.x, edge3.y);
        let hard = min(1f, 0.017f / pixel2);
        let joint3 = (1f - smoothstep(0.0011f, 0.0036f + pixel2 * 0.641f, end)) * hard;
        let bevel = (1f - smoothstep(0.0021f, 0.0081f + pixel2 * 0.37f, end)) * hard;
        let random = fleckHash(id);
        var tone2 = 0.843f + 0.268f * random + 0.167f * step(0.94f, random) - 0.148f * step(random, 0.113f);
        tone2 = mix(0.978f, tone2, 1f - smoothstep(0.075f, 0.39f, pixel2));
        let stripe = clamp((label * 255f - 220f) * 0.069f + 0.937f, 0.497f, 1.307f);
        var uv6 = p3 * 0.548f + vec2(random * 0.179f);
        let grain3 = stoneLayer(uv6, 7f);
        let salt = flecks(xz * 0.932f) + 0.24f * soil2;
        var stone = select(vec3f(0.096f, 0.109f, 0.117f), vec3f(0.109f, 0.102f, 0.089f), vec3(warm));
        if (slab) {
            stone = select(vec3f(0.079f, 0.092f, 0.103f), vec3f(0.079f, 0.089f, 0.087f), vec3(code == 223f));
        }
        var block = stone * tone2 * stripe * (0.587f + 0.248f * salt + grain3.x * 0.536f);
        if (porphyry) {
            var sett = mix(vec3f(0.045f, 0.051f, 0.056f), vec3f(0.173f, 0.159f, 0.149f), vec3(random));
            sett = mix(sett, vec3f(0.166f, 0.055f, 0.042f),
                vec3(0.878f * step(0.847f, fleckHash(id + vec2f(37f, 19f)))));
            sett = mix(sett, vec3f(0.112f, 0.099f, 0.092f), vec3(smoothstep(0.067f, 0.265f, pixel2)));
            block = sett * (0.644f + 0.346f * salt + grain3.x * 0.69f);
        }
        if (exposedMix) {
            uv6 = xz / vec2(2.48f);
            let quartz = clamp(dot(sand, vec3f(0.341f, 0.526f, 0.133f)), 0.015f, 0.597f);
            block = vec3f(0.077f, 0.059f, 0.051f) * (0.416f + 1.71f * quartz + 0.246f * salt) * mix(1f, tone2,
                0.217f);
        }
        let stain = smoothstep(0.768f, 1.042f, soil2) * (0.33f + 0.67f * crack);
        block *= 1f - 0.473f * joint3 - 0.232f * bevel - 0.184f * crack - 0.172f * stain;
        let tilt = (vec2(1f) - smoothstep(vec2f(0.0009f), vec2(0.0066f + pixel2 * 0.737f), edge3)) * hard;
        let delta = tilt * sign(vec2(0.5f) - fract(unit));
        let reliefResult7 = relief(uv6, 4f);
        landSlope = reliefResult7 * select(0.471f, 0.774f, exposedMix) + mat2x2f(vec2f(row.x, row.y),
            vec2f(-row.y, row.x)) * 0.124f * delta;
        landRoughness = 0.728f + 0.089f * salt + 0.116f * joint3;
        return block;
    }
    if (ids.z > 0.23f && label > 0.754f) {
        hardstand = smoothstep(0.23f, 0.514f, ids.z);
        var slab2 = castConcrete(xz, path, fracture);
        if (ids.z > 0.82f) {
            let uv7 = binderUV(xz);
            let chip3 = textureSample(roadbedMap, roadbedSampler, uv7).xyz * vec3f(0.367f, 0.378f, 0.383f);
            var court2 = weatheredChip(xz, uv7, chip3, fracture, 1f, 0f, 0f, 0f);
            sealedTar = smoothstep(0.82f, 0.98f, ids.z);
            let walk = (1f - smoothstep(0.012f, 0.049f, abs(label - 0.84706f))) * smoothstep(0.94f, 0.99f, ids.z);
            // A service court ages in broad patches. Its sealed surface has
            // neither the striping nor the wheel rut mask of a traffic lane.
            // Limit this finish to G237 B255. The path and painted edges
            // keep their own material and the deck paint is still laid last.
            let lot = sealedTar * (1f - smoothstep(0.006f, 0.038f, abs(label - 237f / 255f)))
                * (1f - smoothstep(0.002f, 0.041f, ids.x));
            if (lot > 0.001f) {
                let imprint = surfaceImprint(xz, groundDx, groundDy, false, lot).g;
                let groundPixel = sqrt(abs(groundDx.x * groundDy.y - groundDx.y * groundDy.x));
                let near = 1f - smoothstep(0.061f, 0.26f, groundPixel);
                let subgrade = flecks(mat2x2f(0.137f, 0.079f, -0.051f, 0.089f) * xz + vec2f(0.093f * soil2));
                let exposed = smoothstep(0.216f, 0.787f, 0.47f * subgrade + 0.66f * sealAge + 0.174f * (soil2 - 0.61f));
                let pore = (roadPits - 0.47f) * (1f - smoothstep(0.006f, 0.043f, groundPixel));
                let dirt = smoothstep(0.778f, 1.093f, soil2 + 0.119f * crack) * (0.29f + 0.71f * subgrade);
                let ageTone = (exposed - 0.49f) * 0.365f + 0.116f * (soil2 - 0.66f)
                    - 0.091f * pore - 0.116f * dirt;
                let scale = clamp(imprint + lot * near * ageTone, 0.56f, 1.52f);
                court2 *= scale * mix(vec3f(1f), vec3f(1.052f, 0.982f, 0.851f), vec3(dirt * lot * near));
                // Compact, darker binder scatters less than oxidised stone.
                landRoughness = clamp(landRoughness + lot * near * (0.147f * exposed - 0.103f
                    + 0.055f * pore + 0.074f * (imprint - 1f)), 0.657f, 0.985f);
                landSlope *= 1f + lot * near * (0.33f * exposed + 0.098f);
            }
            court2 *= mix(vec3f(1f), vec3f(0.561f, 0.583f, 0.608f), vec3(walk));
            slab2 = mix(slab2, court2, vec3(sealedTar * mix(0.883f, 1f, walk)));
        }
        return deckPaint(xz, ids, slab2, fracture);
    }
    if (label > 0.837f && ids.z > 0.012f && ids.z < 0.222f) {
        // Measure how much of the ground beside this point is lawn
        // or soil. A second pour or the footpath has a high green
        // channel too and should not grow a dark line along the join.
        var margin = 0f;
        if (sharp > 0.72f && scene.focusPatch.z > 0f) {
            let width = f32(textureDimensions(finePaintMap, 0).x) * scene.focusPatch.z;
            let level = log2(max(1f, width * 0.463f));
            let apron = textureSampleLevel(finePaintMap, finePaintSampler, fineUV + vec2(0.5f), level).xyz;
            margin = (1f - smoothstep(0.51f, 0.858f, apron.y + apron.x)) * smoothstep(0.72f, 1f, sharp);
        }
        let access = accessMaterial(xz, path, ids, crack, soil2, margin);
        // Brush finish and exposed aggregate only. Do not displace
        // the measured joints on unit pavers or transfer road markings.
        let plain = smoothstep(5f, 8f, ids.z * 255f) * (1f - smoothstep(18f, 22f, ids.z * 255f));
        return access * surfaceImprint(xz, groundDx, groundDy, false, plain);
    }
    if (label > 0.745f && ids.z < 0.012f && ids.x < 0.188f) {
        // The red sample stores the pour tint plus thirty times
        // the area of a cut. Estimate the surrounding paste with the
        // boundary mip so a groove does not also age and stain the slab.
        let scored = ids.x * 255f;
        let poured = smoothstep(0.08f, 1.51f, scored);
        var tintBase = min(scored, 14f);
        var border2 = 0f;
        if (sharp > 0.83f && scene.focusPatch.z > 0f && poured > 0.001f) {
            let level2 = log2(max(1f, f32(vec2i(textureDimensions(finePaintMap, 0i)).x) * scene.focusPatch.z
                    * 0.419f));
            let across = textureSampleLevel(finePaintMap, finePaintSampler, fineUV + vec2(0.5f), level2).xyz;
            let close = smoothstep(0.83f, 0.99f, sharp);
            // A neighbouring driveway can have nearly the same green
            // value. Its blue finish tag also marks the material change.
            let border = across.y + across.x - min(0.093f, 4f * across.z);
            border2 = (1f - smoothstep(0.613f, 0.974f, border)) * close;
            // A centred cut contributes about 30 * .017 / .419 to this mip.
            // Unscored pours reach 14. Fade the correction through this
            // overlap to keep a pale repair from bleaching its neighbour.
            let tintMean = clamp(across.x * 255f - 1.2f * smoothstep(14f, 19f, scored), 2f, 14f);
            let trust = close * smoothstep(0.66f, 0.996f, across.y) * smoothstep(10f, 19f, scored);
            tintBase = mix(tintBase, min(tintBase, tintMean), trust);
        }
        let cut = clamp((scored - tintBase) * (1f / 30f), 0f, 1f);
        let tone3 = tintBase;
        let aged = flecks(xz * 0.397f) + 0.328f * flecks(xz * 2.745f);
        let stain2 = smoothstep(0.713f, 1.19f, aged + 0.116f * soil2 + 0.13f * stemShade);
        let change = clamp((9.6f - tone3) * 0.018f, -0.12f, 0.131f) * poured;
        let oldPour = smoothstep(3.5f, 12f, tone3) * poured;
        let lime = flecks(xz * 0.114f) + 0.438f * flecks(xz * 0.792f);
        let openStone = smoothstep(0.43f, 1.12f, 0.61f * lime + 0.48f * oldPour + 0.22f * aged);
        let sheltered = smoothstep(0.014f, 0.501f, stemShade);
        var paste = path * vec3f(0.841f, 0.89f, 0.958f);
        let stone2 = stoneLayer(xz * 0.761f, 7f);
        let washed = clamp(0.48f * openStone + 0.52f * smoothstep(0.411f, 1.066f, 0.467f * soil2 + 0.368f * aged
                + 0.019f * tone3), 0f, 1f);
        let sx2 = dpdx(xz);
        let sy = dpdy(xz);
        let area = sx2.x * sy.y - sx2.y * sy.x;
        let footprint = sqrt(abs(area));
        let reliefWeight = 1f - smoothstep(0.012f, 0.076f, footprint);
        let aggregate2 = stoneLayer(xz * 0.83f, 5f);
        let mineral = smoothstep(0.115f, 0.324f, aggregate2.y);
        // Sand and chips interrupt the dark joint in a cast slab.
        // Keep its full coverage for the measured groove normal below.
        let joint = cut * (0.816f + 0.109f * oldPour + 0.075f * stain2 - 0.132f * mineral * reliefWeight);
        let wash = clamp(0.34f * stain2 + 0.514f * joint + 0.77f * sheltered, 0f, 1f);
        let broken = smoothstep(0.068f, 0.152f, stone2.x);
        let speckle2 = clamp(0.611f + 1.61f * mineral + 0.932f * broken, 0.517f, 2.117f);
        paste *= 0.621f + 0.394f * aged + 0.847f * stone2.x;
        let inclusions = clamp(5.35f * (aggregate2.y - 0.201f) + 6.27f * (stone2.x - 0.065f), -0.744f, 1.77f);
        let bruise = clamp(3.98f * (stone2.y - 0.044f) + 1.85f * (aggregate2.x - aggregate2.y - 0.059f), -0.348f,
            0.624f);
        let strength = reliefWeight * (0.346f + 0.523f * washed);
        paste *= 1f + strength * (inclusions + bruise);
        paste *= mix(vec3f(0.959f, 0.984f, 1.012f), vec3f(0.78f, 0.759f, 0.756f), vec3(openStone));
        paste *= mix(vec3f(1f), vec3f(0.49f, 0.542f, 0.405f), vec3(wash * (0.51f + 0.32f * soil2)));
        paste *= mix(vec3f(1f), vec3f(0.661f, 0.712f, 0.564f), vec3(stain2 * 0.718f));
        paste *= mix(1f, 0.568f + 0.377f * speckle2, washed * reliefWeight);
        paste *= (1f + change - 0.173f * washed) * (1f - 0.735f * joint);
        let soaking = smoothstep(0.512f, 1.289f, 0.626f * aged + 0.412f * lime + 0.176f * soil2);
        let edgePatina = border2 * (0.17f + 0.61f * soaking + 0.281f * (1f - mineral));
        let dried = mix(0.184f, 0.442f, soaking) * smoothstep(0.714f, 1.043f, soil2);
        let fissure = (1f - smoothstep(0.024f, 0.057f, fracture.y)) * reliefWeight * oldPour;
        paste *= 1f - 0.213f * joint * (1f - mineral) - fissure * (0.397f + dried);
        paste *= mix(vec3f(1f), vec3f(0.528f, 0.554f, 0.418f), vec3(edgePatina));
        paste *= mix(vec3f(1.046f, 1.036f, 1.017f), vec3f(0.943f, 0.924f, 0.911f), vec3(oldPour));
        paste *= 1f - 0.144f * soaking * stain2;
        landSlope += relief(xz * 0.83f, 4f) * (0.224f + 0.537f * washed + 0.22f * fissure) * reliefWeight;
        // Recess the joint, not the transition between two pours.
        // Limit steepness by magnitude so diagonal edges match axial ones.
        var groove = vec2f(sy.y, -sy.x) * dpdx(cut) + vec2f(-sx2.y, sx2.x) * dpdy(cut);
        groove *= 0.0048f * sign(area) / max(0.0000007f, abs(area));
        landSlope += groove * reliefWeight * inverseSqrt(1f + 24f * dot(groove, groove));
        landRoughness = clamp(0.811f + 0.074f * stain2 + 0.14f * cut - 0.076f * old - 0.092f * inclusions
            * strength, 0.594f, 0.988f);
        return paste * surfaceImprint(xz, groundDx, groundDy, false, 1f - joint);
    }
    let aged2 = flecks(xz * 0.397f) + 0.328f * flecks(xz * 2.745f);
    let mildew = smoothstep(0.852f, 1.132f, aged2 + 0.098f * soil2);
    path *= mix(vec3f(1f), vec3f(0.63f, 0.692f, 0.517f), vec3(0.616f * mildew));
    path *= 0.891f + 0.101f * aged2;
    path = mix(path, sand * 0.692f, vec3(smoothstep(0.78f, 0.88f, label) * (1f - smoothstep(0.9f, 0.99f,
                label))));
    var col = mix(grass, grit2, vec3(smoothstep(0.145f, 0.31f, label)));
    col = mix(col, sand, vec3(smoothstep(0.397f, 0.55f, label)));
    return mix(col, path, vec3(smoothstep(0.686f, 0.771f, label)));
}
`
