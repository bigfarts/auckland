export const binderGainMap=`
fn binderGain_map(uv: vec2f) -> vec3f {
    let mean = vec3f(0.24351f, 0.22751f, 0.21575f);
    let span = max(length(dpdx(uv)), length(dpdy(uv)));
    let mip = log2(f32(vec2i(textureDimensions(mapMap, 0i)).x) * max(0.0395f, span));
    let base = textureSampleLevel(mapMap, mapSampler, uv, mip).xyz;
    return clamp(mix(vec3f(1f), mean / max(base, vec3(0.048f)), vec3(0.772f)), vec3f(0.694f), vec3f(1.567f));
}
`

export const fleckHash=`
fn fleckHash(v: vec2f) -> f32 {
    var a = fract(v.xyx * vec3f(0.1031f, 0.103f, 0.0973f));
    a += vec3(dot(a, a.yzx + vec3(33.33f)));
    return fract((a.x + a.y) * a.z);
}
`

export const saltLight=`
fn saltLight(value: f32) -> f32 {
    return clamp(0.2f + 3.14f * value * value, 0.105f, 2.79f);
}
`

export const flecks=`
fn flecks(v: vec2f) -> f32 {
    let a = floor(v);
    var f = fract(v);
    f = f * f * (vec2(3f) - f * 2f);
    let fleckHashResult = fleckHash(a);
    let fleckHashResult2 = fleckHash(a + vec2f(1f, 0f));
    let fleckHashResult3 = fleckHash(a + vec2f(0f, 1f));
    let fleckHashResult4 = fleckHash(a + vec2(1f));
    return mix(mix(fleckHashResult, fleckHashResult2, f.x), mix(fleckHashResult3, fleckHashResult4, f.x), f.y);
}
`

export const tasmanSand=`
fn tasmanSand(p: vec2f) -> f32 {
    var west = -51900f + 0.44615f * (p.y + 48000f);
    if (p.y > -35000f) {
        west = -46100f + 0.535f * (p.y + 35000f);
    }
    if (p.y > -3000f) {
        west = -28980f + 0.2623f * (p.y + 3000f);
    }
    if (p.y > 9200f) {
        west = -25780f + 0.15555f * (p.y - 9200f);
    }
    if (p.y > 20000f) {
        west = -24100f + 2.35f * (p.y - 20000f);
    }
    if (p.y > 22000f) {
        west = -19400f + 0.3955f * (p.y - 22000f);
    }
    return 1f - smoothstep(1450f, 2950f, p.x - west);
}
`

export const lawnCycle=`
fn lawnCycle(day: f32) -> vec2f {
    let heat = clamp(0.5f + 0.5f * cos(0.017202f * (day - 48f)), 0f, 1f);
    return vec2f(heat, heat * heat * sqrt(heat));
}
`

export const cutPigment=`
fn cutPigment(heat: f32, green: f32, cured: f32) -> vec3f {
    var leaf = mix(vec3f(0.154f, 0.262f, 0.076f), vec3f(0.086f, 0.322f, 0.129f), vec3(green));
    leaf *= mix(vec3f(1f, 1.019f, 1.037f), vec3f(1.043f, 0.973f, 0.987f), vec3(heat));
    return leaf * mix(vec3f(1f), vec3f(1.317f, 1.042f, 1.051f), vec3(cured));
}
`

export const localIrradiance=`
fn localIrradiance(normal: vec3f, coverage2: ptr<function, f32>) -> vec4f {
    let pos = surveyAxis(districtPosition()) + vec3f(-199.74371f, -67.51509f, 55.54f);
    let n = surveyAxis(viewToWorldRotation() * normal);
    let cells = vec3f(vec3i(textureDimensions(cityLightMap, 0i))) * vec3f(1f, 1f, 0.25f);
    var nearAmount: f32;
    var value = gatherBox(scene.fineGrid, pos, n, cells, 0f, &nearAmount);
    (*coverage2) = nearAmount;
    if (nearAmount < 0.999f) {
        var farAmount: f32;
        let surrounding = gatherBox(scene.wideGrid, pos, n, cells, 0.5f, &farAmount);
        let k = (1f - nearAmount) * farAmount;
        (*coverage2) += k;
        value = mix(value, surrounding, vec4(k / max(0.0001f, *coverage2)));
    }
    return value;
}
`

export const sealChips=`
fn sealChips(stone: vec3f, pits: f32, nearGrain: f32) -> f32 {
    let face = smoothstep(0.056f, 0.151f, stone.x);
    let wornBinderResult = wornBinder(stone);
    return 1f + nearGrain * ((face - 0.21f) * 0.327f + (wornBinderResult - 0.13f) * 0.215f - (pits - 0.461f)
        * 0.157f);
}
`

export const coverage=`
fn coverage(dist: f32, radius: f32, footprint: f32) -> f32 {
    let px = max(0.001f, footprint);
    let l = abs(dist) - 0.5f * px;
    return clamp((min(l + px, radius) - max(l, -radius)) / px, 0f, 1f);
}
`

export const pulse=`
fn pulse(value: f32, spacing: f32, length: f32) -> f32 {
    let valueValue = value + spacing * 0.5f;
    let phase = valueValue - floor(valueValue / spacing) * spacing - spacing * 0.5f;
    let df = fwidth(value);
    let coverageResult = coverage(phase, 0.5f * length, df);
    return mix(coverageResult, length / spacing, smoothstep(0.62f * spacing, 1.33f * spacing, df));
}
`

export const chipseal=`
fn chipseal(metric: vec2f, uv: vec2f) -> vec3f {
    let tar = textureSample(mapMap, mapSampler, uv).xyz * binderGain_map(uv);
    let old = textureSample(stoneGrainMap, stoneGrainSampler, uv.yx * 0.386f + vec2f(0.752f, 0.411f)).xyz;
    let fine = textureSample(stoneGrainMap, stoneGrainSampler, uv * 3.637f).xyz;
    let weather = textureSample(fracturesMap, fracturesSampler, uv * 0.267f).xyz;
    let variation = clamp(dot(old, vec3f(0.398f, 0.662f, 0.246f)), 0.031f, 0.75f);
    let halfWidth = fragmentIn.lane.x;
    let laneWidth = fragmentIn.lane.y;
    let x = metric.x;
    let s = metric.y;
    let distRight = x + halfWidth;
    let distLeft = halfWidth - x;
    let across = min(distRight, distLeft);
    let outer = min(x + fragmentIn.edge.x, fragmentIn.edge.y - x);
    let shift = clamp(tar.y - 0.18f, -0.234f, 0.213f) * 0.036f;
    let distRightValue = distRight + laneWidth * 0.5f;
    let dc = distRightValue - floor(distRightValue / laneWidth) * laneWidth - laneWidth * 0.5f;
    let tyre = abs(0.5f * laneWidth - abs(dc) - 0.844f + (old.y - 0.043f) * 0.771f);
    let footprint = max(fwidth(distRight), fwidth(distLeft));
    var wheel = 1f - smoothstep(0.048f, 0.504f + footprint, tyre);
    wheel *= smoothstep(-0.1f, 0.57f, across) * (1f - smoothstep(0.15f, 1.137f, footprint));
    var centre = coverage(dc + shift, 0.068f, footprint) * pulse(s, 10.71f, 3.1f);
    centre *= smoothstep(0.36f, 1.246f, across);
    var gore: f32;
    if (x < 0f) {
        gore = fragmentIn.edge.z;
    } else {
        gore = fragmentIn.edge.w;
    }
    let gx = abs(gore);
    var chevChoice: f32;
    if (x < 0f) {
        chevChoice = fragmentIn.arms.x;
    } else {
        chevChoice = fragmentIn.arms.y;
    }
    let chev = chevChoice + 1.08f * sign(gore) * outer;
    let hatched = pulse(chev, 10.94f, 1.21f) * smoothstep(0.264f, 1.59f, gx) * smoothstep(0.031f, 0.148f,
        -across);
    let width = 0.073f + 0.036f * smoothstep(0.119f, 0.777f, gx);
    let coverageResult2 = coverage(across + shift, width, footprint);
    var sideChoice: f32;
    if (x < 0f) {
        sideChoice = fragmentIn.lane.z;
    } else {
        sideChoice = fragmentIn.lane.w;
    }
    let side = coverageResult2 * sideChoice;
    let stroke = max(max(side, centre), hatched);
    let resolved = 1f - smoothstep(0.018f, 0.124f, length(fwidth(metric)));
    let pits = 1f - smoothstep(0.024f, 0.079f, fine.x);
    let sealPatch = smoothstep(0.035f, 0.155f, weather.y);
    let bare = smoothstep(0.861f, 1.324f, pits + 0.337f * sealPatch + 0.373f * wheel) * resolved;
    let wear = clamp(0.652f + 0.542f * (tar.y - 0.227f) + 0.238f * (fine.x - 0.065f) - 0.412f * bare, 0.094f,
        0.873f);
    let paint = vec3f(0.679f, 0.681f, 0.661f) * (0.927f + variation * 0.411f);
    var asphalt = mix(tar, old * 0.67f, vec3(0.186f)) * vec3f(0.191f, 0.219f, 0.248f);
    asphalt *= 0.802f + 0.496f * variation + 0.147f * sealPatch + 0.23f * fine.y;
    asphalt *= sealChips(fine, pits, resolved);
    asphalt += vec3f(0.032f, 0.031f, 0.029f) * smoothstep(0.127f, 0.247f, fine.x);
    asphalt *= 1f - wheel * (0.143f + 0.084f * sealPatch);
    laneRoughness = mix(0.923f - 0.075f * sealPatch - 0.127f * wheel, 0.773f + 0.109f * bare, stroke * wear);
    asphalt *= 1f - 0.19f * smoothstep(-0.03f, 0.43f, -across);
    let rim = 1f - 0.59f * exp2(-3.15f * max(outer, 0f)) * (1f - smoothstep(0.1f, 0.41f, gx));
    return mix(asphalt, paint, vec3(stroke * wear)) * rim;
}
`

export const glennHash=`
fn glennHash(p: vec2f) -> f32 {
    var h = fract(p.xyx * vec3f(0.12365f, 0.17913f, 0.13542f));
    h += vec3(dot(h, h.zyx + vec3(18.914f)));
    return fract((h.z + h.x) * h.y);
}
`

export const reflectedStrip=`
fn reflectedStrip(x: f32, facing: f32, side: f32) -> f32 {
    let err = (x * facing - 5.348f * side) / length(vec2f(5.348f, x));
    return exp(-178f * err * err);
}
`

export const tunnelAsphalt=`
fn tunnelAsphalt(base: vec3f, metric: vec2f, viewP: vec3f) -> vec3f {
    let px = dpdx(-viewP);
    let py = dpdy(-viewP);
    let a = dpdx(metric);
    let b = dpdy(metric);
    let across = normalize((px * b.y - py * a.y) * sign(a.x * b.y - a.y * b.x));
    let normal = normalize(cross(px, py));
    let view = normalize(viewP);
    let facing = clamp(abs(dot(normal, view)), 0f, 1f);
    let side = dot(across, view);
    let grazing = (1f - facing) * (1f - facing);
    var lobe = reflectedStrip(metric.x - scene.trayOffset, facing, side);
    if (scene.trayOffset > 0.1f) {
        lobe = 0.567f * (lobe + reflectedStrip(metric.x + scene.trayOffset, facing, side));
    }
    let streak = 0.108f * lobe * grazing;
    let glow = 0.157f / (1f + 0.176f * metric.x * metric.x);
    let chip = clamp(base.y * 47f, 0.17f, 1.72f);
    let gloss = vec3f(1f, 0.943f, 0.814f) * streak * (0.597f + 0.403f * chip);
    let paint = smoothstep(0.047f, 0.133f, base.y);
    return (base * (1.297f + 0.938f * paint + glow) + gloss) * (1f - 0.312f * scene.nightLevel);
}
`

export const chipsealTunnelRoad=`
fn chipseal(metric: vec2f, uv: vec2f) -> vec3f {
    let tar = textureSample(mapMap, mapSampler, uv).xyz * binderGain_map(uv);
    let old = textureSample(stoneGrainMap, stoneGrainSampler, uv.yx * 0.386f + vec2f(0.752f, 0.411f)).xyz;
    let fine = textureSample(stoneGrainMap, stoneGrainSampler, uv * 3.637f).xyz;
    let weather = textureSample(fracturesMap, fracturesSampler, uv * 0.267f).xyz;
    let variation = clamp(dot(old, vec3f(0.398f, 0.662f, 0.246f)), 0.031f, 0.75f);
    let halfWidth = fragmentIn.lane.x;
    let laneWidth = fragmentIn.lane.y;
    let x = metric.x;
    let s = metric.y;
    let distRight = x + halfWidth;
    let distLeft = halfWidth - x;
    let across = min(distRight, distLeft);
    let outer = min(x + fragmentIn.edge.x, fragmentIn.edge.y - x);
    let shift = clamp(tar.y - 0.18f, -0.234f, 0.213f) * 0.036f;
    let distRightValue = distRight + laneWidth * 0.5f;
    let dc = distRightValue - floor(distRightValue / laneWidth) * laneWidth - laneWidth * 0.5f;
    let tyre = abs(0.5f * laneWidth - abs(dc) - 0.844f + (old.y - 0.043f) * 0.771f);
    let footprint = max(fwidth(distRight), fwidth(distLeft));
    var wheel = 1f - smoothstep(0.048f, 0.504f + footprint, tyre);
    wheel *= smoothstep(-0.1f, 0.57f, across) * (1f - smoothstep(0.15f, 1.137f, footprint));
    let coverageResult = coverage(dc + shift, 0.068f, footprint);
    var choice: f32;
    if (fragmentIn.lane.x > 4.91f) {
        choice = 1f;
    } else {
        choice = pulse(s, 10.71f, 3.1f);
    }
    var centre = coverageResult * choice;
    centre *= smoothstep(0.36f, 1.246f, across);
    var gore: f32;
    if (x < 0f) {
        gore = fragmentIn.edge.z;
    } else {
        gore = fragmentIn.edge.w;
    }
    let gx = abs(gore);
    var chevChoice: f32;
    if (x < 0f) {
        chevChoice = fragmentIn.arms.x;
    } else {
        chevChoice = fragmentIn.arms.y;
    }
    let chev = chevChoice + 1.08f * sign(gore) * outer;
    let hatched = pulse(chev, 10.94f, 1.21f) * smoothstep(0.264f, 1.59f, gx) * smoothstep(0.031f, 0.148f,
        -across);
    let width = 0.073f + 0.036f * smoothstep(0.119f, 0.777f, gx);
    let coverageResult2 = coverage(across + shift, width, footprint);
    var sideChoice: f32;
    if (x < 0f) {
        sideChoice = fragmentIn.lane.z;
    } else {
        sideChoice = fragmentIn.lane.w;
    }
    let side = coverageResult2 * sideChoice;
    let stroke = max(max(side, centre), hatched);
    let resolved = 1f - smoothstep(0.018f, 0.124f, length(fwidth(metric)));
    let pits = 1f - smoothstep(0.024f, 0.079f, fine.x);
    let sealPatch = smoothstep(0.035f, 0.155f, weather.y);
    let bare = smoothstep(0.861f, 1.324f, pits + 0.337f * sealPatch + 0.373f * wheel) * resolved;
    let wear = clamp(0.652f + 0.542f * (tar.y - 0.227f) + 0.238f * (fine.x - 0.065f) - 0.412f * bare, 0.094f,
        0.873f);
    let paint = vec3f(0.679f, 0.681f, 0.661f) * (0.927f + variation * 0.411f);
    var asphalt = mix(tar, old * 0.67f, vec3(0.186f)) * vec3f(0.191f, 0.219f, 0.248f);
    asphalt *= 0.802f + 0.496f * variation + 0.147f * sealPatch + 0.23f * fine.y;
    asphalt *= sealChips(fine, pits, resolved);
    asphalt += vec3f(0.032f, 0.031f, 0.029f) * smoothstep(0.127f, 0.247f, fine.x);
    asphalt *= 1f - wheel * (0.143f + 0.084f * sealPatch);
    laneRoughness = mix(0.923f - 0.075f * sealPatch - 0.127f * wheel, 0.773f + 0.109f * bare, stroke * wear);
    asphalt *= 1f - 0.19f * smoothstep(-0.03f, 0.43f, -across);
    let rim = 1f - 0.59f * exp2(-3.15f * max(outer, 0f)) * (1f - smoothstep(0.1f, 0.41f, gx));
    return mix(asphalt, paint, vec3(stroke * wear)) * rim;
}
`

export const ridgeLoaded=`
fn ridgeLoaded(p: vec2f) -> bool {
    let floorResult = floor(p / vec2(120f));
    let result = vec2(32f);
    let entry = textureLoad(groundCoverageMap, vec2i(floorResult - floor(floorResult / result) * result), 0i).x;
    return entry > 0.24f && entry < 0.91f;
}
`

export const alignedGround=`
fn alignedGround(p: vec3f, grid: vec2f, band: f32) -> f32 {
    let edge = abs(p.xz - vec2f(60f));
    if (max(edge.x, edge.y) < 59.999f) {
        return p.y;
    }
    let stepOut = sign(p.xz - vec2f(60f)) * 0.25f * step(vec2f(59.999f), edge);
    var coarse = ridgeLoaded(grid + stepOut);
    let coarseValue = !coarse;
    if (coarseValue && min(edge.x, edge.y) > 59.999f) {
        let side = vec2f(stepOut.x, -stepOut.y);
        let ridgeLoadedResult = ridgeLoaded(grid + side);
        coarse = ridgeLoadedResult || ridgeLoaded(grid - side);
    }
    if (!coarse) {
        return p.y;
    }
    var y = p.y + 0.132f * (1f - band);
    let reach = length(grid - scene.reliefPivot);
    let low = p.y + vertexIn.coarseOffset / 256f - 0.77f * (1f - smoothstep(310f, 961f, reach)) - 0.091f;
    y = mix(y, low, smoothstep(scene.ridgeRadius * 0.745f, scene.ridgeRadius - 9f, reach));
    return y - min(18f, reach * reach * 0.000000059f);
}
`

export const longShadow=`
fn longShadow(place: vec3f, n: vec3f) -> f32 {
    if (scene.longBias <= 0f) {
        return 1f;
    }
    var p = (scene.longClip * vec4f((place + n * scene.longBias), 1f)).xyz;
    let rim = max(max(abs(p.x - 0.5f), abs(p.y - 0.5f)), abs(p.z - 0.5f));
    if (rim >= 0.5f) {
        return 1f;
    }
    p.z -= 0.000263f;
    let d = vec2f(0.371f, 0.16f) / vec2f(vec2i(textureDimensions(longSunMap, 0i)));
    let a = vec2f(-d.y, d.x);
    let pValue = p + vec3f(d, 0f);
    let pValue2 = p - vec3f(d, 0f);
    let pValue3 = p + vec3f(a, 0f);
    let pValue4 = p - vec3f(a, 0f);
    let beam = 0.25f * (textureSampleCompareLevel(longSunMap, longSunSampler, pValue.xy, pValue.z)
        + textureSampleCompareLevel(longSunMap, longSunSampler, pValue2.xy, pValue2.z)
        + textureSampleCompareLevel(longSunMap, longSunSampler, pValue3.xy, pValue3.z)
        + textureSampleCompareLevel(longSunMap, longSunSampler, pValue4.xy, pValue4.z));
    return mix(beam, 1f, smoothstep(0.418f, 0.5f, rim));
}
`

export const surveyLight=`
fn surveyLight(value: vec3f, position: vec3f, normal: vec3f, sun: vec3f) -> vec3f {
    let beam = longShadow(position, normal);
    let cosine = clamp(dot(normal, sun), 0.076f, 1f);
    let solar = scene.diffuseFlux * vec3f(0.371f, 0.428f, 0.537f) + scene.solarFlux * cosine * vec3f(1.226f,
        1.212f, 1.117f) * beam;
    return value * solar;
}
`

export const fieldHash=`
fn fieldHash(coord: vec2f) -> f32 {
    var p = fract(coord.xyx * vec3f(0.243f, 0.117f, 0.137f));
    p += vec3(dot(p, p.zxy + vec3(37.13f)));
    return fract(p.z * (p.x + p.y));
}
`

export const fieldNoise=`
fn fieldNoise(point: vec2f) -> f32 {
    let p = floor(point);
    var a = fract(point);
    a = a * a * (vec2(3f) - a * 2f);
    let fieldHashResult = fieldHash(p);
    let fieldHashResult2 = fieldHash(p + vec2f(1f, 0f));
    let fieldHashResult3 = fieldHash(p + vec2f(0f, 1f));
    let fieldHashResult4 = fieldHash(p + vec2(1f));
    return mix(mix(fieldHashResult, fieldHashResult2, a.x), mix(fieldHashResult3, fieldHashResult4, a.x), a.y);
}
`

export const understorey=`
fn understorey(p: vec2f, value: vec3f, colour: vec3f, section: vec4f, level: f32, distanceM: f32) -> vec3f {
    let r = mat2x2f(vec2f(0.904f, -0.428f), vec2f(0.428f, 0.904f)) * p;
    let footprint = max(length(dpdx(p)), length(dpdy(p)));
    let small = 1f - smoothstep(0.311f, 1.67f, footprint);
    let medium = 1f - smoothstep(1.48f, 6.175f, footprint);
    let fieldNoiseResult = fieldNoise(r * 1.164f);
    let grain = (fieldNoiseResult - 0.5f) * small;
    let fieldNoiseResult2 = fieldNoise(p * 0.457f);
    let shrub = (fieldNoiseResult2 - 0.5f) * medium;
    let furrow = fieldNoise(r * vec2f(0.159f, 0.607f) + vec2(shrub * 0.58f)) - 0.5f;
    let drift = fieldNoise(p * 0.139f + vec2(grain * 0.313f)) - 0.5f;
    let fleckLevel = drift + 0.58f * shrub + 0.468f * furrow + 0.267f * grain;
    let garden = smoothstep(0.244f, 0.471f, section.w);
    let paving = smoothstep(0.664f, 0.958f, section.w);
    let leaf = (value.y - value.x) * 0.816f + (value.y - value.z) * 0.318f;
    let boundary = leaf + 0.041f * fleckLevel;
    let green = smoothstep(-0.012f, 0.051f, boundary);
    let stressed = smoothstep(0.011f, 0.096f, value.x - value.z) * smoothstep(0.108f, 0.289f, level);
    var path = 1f - smoothstep(-0.005f, 0.028f, boundary);
    path *= smoothstep(0.049f, 0.176f, level + 0.041f * fleckLevel);
    let hard = max(paving * (1f - green * 0.974f), garden * path);
    let shadow = 1f - smoothstep(0.012f, 0.187f, level);
    let vigour = smoothstep(-0.045f, 0.147f, leaf + 0.051f * fleckLevel - 0.169f * stressed);
    var tint = mix(vec3f(0.161f, 0.157f, 0.065f), vec3f(0.062f, 0.133f, 0.045f), vec3(vigour));
    tint = mix(tint, vec3f(0.187f, 0.154f, 0.078f), vec3(stressed * (1f - vigour)));
    let moisture = mix(vec3f(0.441f, 0.492f, 0.394f), vec3f(1.079f, 1.09f, 1.12f), vec3(1f - shadow));
    let grass = tint * moisture * (0.932f + 0.392f * fleckLevel + 0.357f * shrub + 0.42f * grain);
    var grove = mix(vec3f(0.028f, 0.035f, 0.017f), vec3f(0.068f, 0.092f, 0.041f), vec3(vigour));
    grove *= 0.839f + 0.691f * fleckLevel + 0.273f * grain;
    let meadow = mix(grove, grass, vec3(garden));
    let seal = smoothstep(0.077f, 0.311f, level + 0.046f * fleckLevel - 0.117f * section.z);
    var yard = mix(vec3f(0.071f, 0.069f, 0.067f), vec3f(0.249f, 0.239f, 0.221f), vec3(seal));
    yard *= 0.938f + 0.17f * drift + 0.123f * furrow + 0.281f * grain;
    let surveyed = mix(meadow, yard, vec3(hard));
    let cover = max(0.372f * garden, section.z);
    let amount = 1f - smoothstep(286f, 1086f, distanceM);
    let paint = mix(0.453f, 0.817f, cover) * amount;
    var valueOut = mix(colour, surveyed, vec3(paint));
    valueOut *= 1f - 0.641f * pow(section.z, 0.936f);
    return valueOut;
}
`

export const flightSurface=`
fn flightSurface(p: vec2f, distanceM: f32, matchedSeal: ptr<function, f32>) -> vec4f {
    (*matchedSeal) = 0f;
    if (scene.photoArea.z <= 0f) {
        return vec4f(0f);
    }
    let uv = (p - scene.photoArea.xy) / vec2(1200f);
    let value = textureSample(aerialImageMap, aerialImageSampler, (uv - vec2(0.5f)) * scene.photoArea.z
        + vec2(0.5f)).xyz;
    let level = dot(value, vec3f(0.231f, 0.672f, 0.097f));
    let covered = smoothstep(0.002f, 0.016f, level);
    var colour = max(vec3f(0.005f), mix(vec3(level), value, vec3(1.165f)) - vec3f(0.011f, 0.013f, 0.016f));
    colour = colour * vec3f(0.861f, 0.87f, 0.757f) / vec3(1f + 0.424f * level);
    if (scene.streetRadius > 0f && distanceM < scene.streetRadius) {
        let section = textureSample(streetImageMap, streetImageSampler, (uv - vec2(0.5f)) * 0.99667776f
            + vec2(0.5f));
        let lanes = section.xy;
        let pass_ = 1f - smoothstep(scene.streetRadius * 0.793f, scene.streetRadius, distanceM);
        if (distanceM < 1086f) {
            let understoreyResult = understorey(p, value, colour, section, level, distanceM);
            colour = mix(colour, understoreyResult, vec3(pass_));
        }
        var pavement = vec3f(0.276f, 0.267f, 0.249f);
        var asphalt = vec3f(0.099f, 0.102f, 0.105f);
        let wear = clamp(level - 0.147f, -0.16f, 0.21f);
        let seal = smoothstep(0.62f, 0.85f, lanes.x);
        (*matchedSeal) = pass_ * seal;
        let lot = seal * (1f - smoothstep(0.89f, 0.999f, lanes.x));
        asphalt += vec3(wear * (0.132f - 0.113f * lot));
        let tooth = fieldNoise(p * 0.942f) - 0.5f;
        let edge = fieldNoise(p * 0.134f + vec2(tooth * 0.219f)) - 0.5f;
        asphalt *= 0.896f + 0.159f * edge + 0.174f * tooth;
        pavement *= 0.896f + 0.228f * edge + 0.163f * tooth;
        colour = mix(colour, asphalt, vec3(pass_ * mix(lanes.x * 0.977f, 0.997f, lot)));
        colour = mix(colour, mix(pavement, vec3f(0.583f, 0.565f, 0.498f), vec3(lanes.x)),
            vec3(pass_ * lanes.y * 0.869f));
    }
    return vec4f(colour, covered);
}
`

export const binderUV=`
fn binderUV(xz: vec2f) -> vec2f {
    var uv = xz / vec2(4.65f);
    let v = viewToWorldRotation() * fragmentIn.vViewPosition;
    let nearAmount = 1f - smoothstep(4.9f, 11.3f, length(v));
    let slope = vec2f(v.x * 0.9240774f + v.z * 0.38220546f, v.z * 0.9240774f - v.x * 0.38220546f);
    let ray = slope * 0.002967742f * nearAmount / vec2(max(0.89f, v.y));
    uv = surfaceUV(uv, ray, dpdx(uv), dpdy(uv));
    return uv;
}
`

export const relief=`
fn relief(uv: vec2f, layer: f32) -> vec2f {
    let uvValue = vec3f(uv, layer);
    let n = textureSample(normalLayersMap, normalLayersSampler, vec2f(uvValue.xy), i32(uvValue.z)).xyz * 2f
        - vec3(1f);
    return n.xy / vec2(max(0.42f, n.z));
}
`

export const sRGBTransferEOTF=`
fn sRGBTransferEOTF(value: vec4f) -> vec4f {
    return vec4f(mix(pow(value.xyz * 0.9478673f + vec3f(0.0521327f), vec3f(2.4f)), value.xyz * 0.07739938f,
            select(vec3f(0f), vec3f(1f), value.xyz <= vec3f(0.04045f))), value.w);
}
`

export const stoneLayer=`
fn stoneLayer(uv: vec2f, layer: f32) -> vec3f {
    let uvValue = vec3f(uv, layer);
    let value = textureSample(normalLayersMap, normalLayersSampler, vec2f(uvValue.xy), i32(uvValue.z));
    return sRGBTransferEOTF(value).xyz;
}
`

export const accessMaterial=`
fn accessMaterial(xz: vec2f, path: vec3f, mask: vec3f, crack: f32, weather: f32,
    edge: f32) -> vec3f {
    let ink = clamp(mask.x * 5.796f, 0f, 1f);
    let kind = mask.z * 255f;
    let fade = 1f - smoothstep(0.132f, 0.544f, length(fwidth(xz)));
    let age = flecks(xz * 0.226f) + 0.34f * flecks(xz * 1.329f);
    let soot = smoothstep(0.56f, 0.852f, age);
    let lichen = smoothstep(0.894f, 1.153f, age + 0.136f * weather);
    // The public path, private drive and exposed chip use the same rock
    // samples. Preserve the survey's choice of finish. Fade by footprint
    // area so a drive viewed along the ground keeps detail across its width.
    let dx = dpdx(xz);
    let dy = dpdy(xz);
    let det = dx.x * dy.y - dx.y * dy.x;
    let footprint = sqrt(abs(det));
    let near = 1f - smoothstep(0.014f, 0.079f, footprint);
    let cut = smoothstep(0.207f, 0.799f, ink);
    let sx = dpdx(cut);
    let sy = dpdy(cut);
    // Cast driveways continue the same stone grain through the public
    // path. Keep the larger chip and block finishes at their own scale.
    let concrete = kind < 12.8f;
    let st = xz * select(0.914f, 0.83f, concrete);
    let mineral = stoneLayer(st, 5f);
    let sand = stoneLayer(xz * select(0.747f, 0.761f, concrete), 7f);
    let seed = clamp(0.354f + mineral.y * 1.45f, 0f, 1f);
    let inclusions = clamp(4.85f * (mineral.y - 0.202f) + 4.94f * (sand.x - 0.065f), -0.643f, 1.26f);
    let stain = smoothstep(0.45f, 1.27f, 0.41f * age + 0.54f * weather + 0.268f * stemShade);
    let porous = smoothstep(0.29f, 1.11f, 0.38f * weather + 0.41f * age + 0.35f * sand.y);
    var finish = path;
    var grain = 0.27f;
    var depth = 0.0041f;
    if (concrete) {
        finish *= vec3f(0.891f, 0.904f, 0.907f);
        grain = 0.327f + 0.464f * porous;
        landSlope += relief(st, 4f) * (0.114f + 0.431f * porous) * near;
    } else if (kind < 23f) {
        finish = mix(path * 0.844f, mineral * vec3f(0.948f, 1.038f, 1.104f), vec3(0.416f));
        finish *= 0.645f + 0.52f * seed;
        landSlope += relief(st, 4f) * (0.415f + 0.359f * near);
        grain = 0.712f;
    } else if (kind < 43f) {
        let oxide = select(vec3f(0.452f, 0.433f, 0.423f), vec3f(0.71f, 0.315f, 0.197f), kind < 33f);
        finish = mix(path, vec3f(0.292f), vec3(0.36f)) * oxide * (0.784f + 0.341f * seed);
        finish *= 0.896f + 0.17f * flecks(xz * 6.4f);
        landSlope += relief(st * 0.44f, 4f) * 0.242f;
        depth = 0.006f;
    } else {
        finish = textureSample(roadbedMap, roadbedSampler, binderUV(xz)).xyz * vec3f(0.313f, 0.333f, 0.331f);
        finish *= 0.844f + 0.233f * seed;
        landSlope = relief(xz / vec2(4.65f), 0f) * (0.446f + 0.154f * near);
        grain = 0.421f;
        depth = 0f;
    }
    // The red mask also encodes tyre tracks. Keep these worn patches
    // flat. Recess only a narrow cut or a joint between adjacent pavers.
    let packing = select(0f, 0.091f + 0.239f * seed - 0.132f * stain, concrete);
    let joint = cut * near * (1f - packing);
    let gradient = vec2f(dy.y, -dy.x) * sx + vec2f(-dx.y, dx.x) * sy;
    let groove = gradient * (depth * sign(det) / max(0.0000007f, abs(det)));
    landSlope += groove * near * inverseSqrt(1f + 24f * dot(groove, groove));
    finish *= 1f + inclusions * grain * near;
    finish *= (1f - 0.22f * soot) * (1f - ink * (0.512f + 0.127f * fade - 0.381f * packing * cut * near));
    finish *= 1f - crack * (0.241f * soot + 0.182f * near * porous);
    finish *= mix(vec3f(1.031f, 1.021f, 0.993f), vec3f(0.689f, 0.741f, 0.566f),
        vec3(clamp(0.59f * lichen + 0.47f * stain + 0.247f * joint, 0f, 1f)));
    // Water carries fines down the exposed shoulder. Vary the buildup
    // with aggregate and shade. The paired wheel bands stay much lighter.
    let mottling = flecks(xz * 2.397f) * 0.47f + 0.24f * soot + 0.29f * weather;
    let dust = smoothstep(0.104f, 0.815f, edge * (1.31f + 0.4f * mottling) + 0.204f * mottling
        - 0.247f * inclusions * near);
    finish *= mix(vec3f(1f), vec3f(0.46f, 0.481f, 0.344f), vec3(dust * (0.46f + 0.47f * mottling) * near));
    finish *= 1f + (0.161f - 0.27f * mottling - 0.254f * joint) * near;
    landRoughness = clamp(0.921f - 0.095f * age + 0.171f * ink - 0.105f * grain * near * inclusions, 0.63f, 0.986f);
    return finish;
}
`

export const deckBasis=`
fn deckBasis(p: vec2f, basis: ptr<function, vec2f>, pitch: ptr<function, vec2f>) -> bool {
    let axis = vec2f(0.95199746f, -0.30610603f);
    let delta = p - vec2f(2728.9f, 16393.6f);
    if (dot(delta, delta) < 4841604f) {
        let q = mat2x2f(vec2f(axis.x, -axis.y), vec2f(axis.y, axis.x)) * delta;
        if (q.x > -1960f && q.x < 1850f && q.y > -210f && q.y < 1000f) {
            (*basis) = axis;
            (*pitch) = vec2f(5.272f, 5.81f);
            return true;
        }
    }
    let axis2 = vec2f(1f, 0f);
    let delta2 = p - vec2f(2680f, -1410f);
    if (dot(delta2, delta2) < 858649f) {
        let q2 = mat2x2f(vec2f(axis2.x, -axis2.y), vec2f(axis2.y, axis2.x)) * delta2;
        if (q2.x > -783f && q2.x < 798f && q2.y > -450f && q2.y < 471f) {
            return true;
        }
    }
    let axis3 = vec2f(1f, 0f);
    let delta3 = p - vec2f(476f, 5732f);
    if (dot(delta3, delta3) < 310f) {
        let q3 = mat2x2f(vec2f(axis3.x, -axis3.y), vec2f(axis3.y, axis3.x)) * delta3;
        if (q3.x > -8f && q3.x < 9f && q3.y > -15f && q3.y < 15f) {
            return true;
        }
    }
    let axis4 = vec2f(0.96685296f, 0.25533375f);
    let delta4 = p - vec2f(17504.2f, 27884.6f);
    if (dot(delta4, delta4) < 25948.328f) {
        let q4 = mat2x2f(vec2f(axis4.x, -axis4.y), vec2f(axis4.y, axis4.x)) * delta4;
        if (q4.x > -0.24f && q4.x < 140.12f && q4.y > -79.44f && q4.y < 1.83f) {
            return true;
        }
    }
    let axis5 = vec2f(1f, 0f);
    let delta5 = p - vec2f(1188f, 2173f);
    if (dot(delta5, delta5) < 17225f) {
        let q5 = mat2x2f(vec2f(axis5.x, -axis5.y), vec2f(axis5.y, axis5.x)) * delta5;
        if (q5.x > -67f && q5.x < 70f && q5.y > -111f && q5.y < 111f) {
            return true;
        }
    }
    let axis6 = vec2f(0.49322772f, 0.8699002f);
    let delta6 = p - vec2f(1184f, 2345f);
    if (dot(delta6, delta6) < 4500f) {
        let q6 = mat2x2f(vec2f(axis6.x, -axis6.y), vec2f(axis6.y, axis6.x)) * delta6;
        if (q6.x > -61f && q6.x < 64f && q6.y > -11f && q6.y < 20f) {
            return true;
        }
    }
    // 35 Landing Drive. Decode the amber access markings and keep
    // the crossing slab joints parallel to the actual approach.
    let delta7 = p - vec2f(1467.51f, 14698.917f);
    if (dot(delta7, delta7) < 4274f) {
        let axis7 = vec2f(0.951535f, -0.3075403f);
        let q7 = vec2f(dot(delta7, axis7), dot(delta7, vec2f(-axis7.y, axis7.x)));
        if (abs(q7.x) < 7f && q7.y > -65f && q7.y < -24f) {
            (*basis) = axis7;
            (*pitch) = vec2f(4.26f, 4.43f);
            return true;
        }
    }
    // Yellow mobility stencils at the Mahunga Drive factory.
    if (all(abs(p - vec2f(3776f, 9766f)) < vec2f(4f, 5.5f))) { return true; }
    return false;
}
`

export const deckPaint=`
fn deckPaint(p: vec2f, mask: vec3f, colour: vec3f, fracture: vec3f) -> vec3f {
    var adjustedColour_2 = colour;
    var axis = vec2f(1f, 0f);
    let pitch = vec2f(1f);
    if (mask.x > 0.166f) {
        return adjustedColour_2;
    }
    var pitchResult = pitch;
    let deckBasisResult = deckBasis(p, &axis, &pitchResult);
    if (!deckBasisResult) {
        if (mask.z < 0.883f || mask.y < 0.93f || mask.x < 0.001f) {
            return adjustedColour_2;
        }
        let paint = clamp(min(mask.x * 6.891892f, (mask.y * 255f - 237f) / 16f), 0f, 1f);
        let wear = 0.688f + 0.227f * smoothstep(0.02f, 0.128f, fracture.y);
        return mix(adjustedColour_2, vec3f(0.709f, 0.691f, 0.63f), vec3(paint * wear));
    }
    let film = smoothstep(0.519f, 0.746f, mask.z);
    if (film < 0.999f) {
        let q = mat2x2f(vec2f(axis.x, -axis.y), vec2f(axis.y, axis.x)) * p;
        let tyre = flecks(q * vec2f(0.176f, 1.914f)) + 0.332f * flecks(q * vec2f(0.313f, 6.732f));
        let streak = clamp(0.917f - 0.61f * tyre + 0.13f * fracture.y, 0.08f, 0.759f);
        let dark = (1f - film) * streak;
        adjustedColour_2 *= 1f - dark;
        landRoughness = mix(landRoughness, 0.643f, dark);
    }
    if (mask.x < 0.001f) {
        return adjustedColour_2;
    }
    let coverage = mask.x * 6.891892f;
    let key = (mask.y * 255f - 233f) / max(0.022f, coverage);
    let fade = smoothstep(-41f, -32f, key) * (1f - smoothstep(23f, 31f, key));
    var ink = vec3f(0.647f, 0.066f, 0.035f);
    ink = mix(ink, vec3f(0.791f, 0.428f, 0.019f), vec3(smoothstep(-24f, -19f, key)));
    ink = mix(ink, vec3f(0.017f, 0.352f, 0.168f), vec3(smoothstep(-8f, -4f, key)));
    ink = mix(ink, vec3f(0.043f, 0.168f, 0.442f), vec3(smoothstep(3f, 6f, key)));
    ink = mix(ink, vec3f(0.786f, 0.761f, 0.69f), vec3(smoothstep(12f, 16f, key)));
    let wear2 = (0.658f + 0.233f * smoothstep(0.019f, 0.104f, fracture.y)) * (0.872f + 0.215f * fracture.x);
    return mix(adjustedColour_2, ink, vec3(clamp(coverage * fade * wear2, 0f, 1f)));
}
`

export const castConcrete=`
fn castConcrete(p: vec2f, pavement: vec3f, cracks: vec3f) -> vec3f {
    var axis = vec2f(0.943f, 0.333f);
    if (p.x > 2720f) {
        axis = select(vec2f(0.982f, -0.189f), vec2f(0.993f, 0.118f), vec2(p.y < -1691f));
    } else {
        if (p.x > 620f && p.x < 990f && p.y < -1830f) {
            axis = vec2f(0.928f, 0.373f);
        }
    }
    var pitch = vec2f(3.619f, 5.946f);
    let deckBasisResult = deckBasis(p, &axis, &pitch);
    let st = mat2x2f(vec2f(axis.x, -axis.y), vec2f(axis.y, axis.x)) * p;
    let slab = st / pitch;
    let joinWidth = max(0.00036f, max(fwidth(slab.x), fwidth(slab.y)));
    let edge = abs(fract(slab + vec2(0.5f)) - vec2(0.5f));
    let d = min(edge.x, edge.y);
    let seam = (1f - smoothstep(0.0008f, 0.0021f + joinWidth * 0.68f, d)) * min(1f, 0.0051f / joinWidth);
    let id = fleckHash(floor(slab));
    let salt = flecks(st * 0.331f) + 0.274f * flecks(st * 1.873f);
    let bronze = flecks(st * 0.096f) * 0.67f + flecks(st * vec2f(0.51f, 0.123f)) * 0.33f;
    let spall = 1f - smoothstep(0.015f, 0.151f, cracks.y);
    let cut = (1f - smoothstep(0.001f, 0.023f, d)) * (0.296f + 0.7f * salt);
    let uv = st * 0.457f + vec2f(0.193f, 0.691f) * id;
    let grit = stoneLayer(uv, 7f);
    let aggregate = stoneLayer(uv * 0.653f, 5f);
    let exposed = smoothstep(0.45f, 0.915f, bronze);
    var cement = vec3f(0.297f, 0.291f, 0.273f) * (0.651f + 0.247f * salt + 0.262f * id);
    cement *= mix(vec3f(0.871f, 0.862f, 0.861f), vec3f(1.14f, 1.113f, 1.038f), vec3(bronze));
    cement *= 0.74f + 0.97f * grit.x + aggregate.x * 0.177f;
    cement = mix(cement, pavement * 0.73f, vec3(0.21f));
    cement *= 1f - 0.493f * spall * exposed;
    cement *= 1f - 0.731f * seam - 0.107f * cut;
    landSlope = relief(uv, 4f) * 0.29f + relief(st * 0.247f, 2f) * 0.213f;
    landRoughness = 0.847f - 0.108f * salt + 0.118f * seam;
    return cement;
}
`

export const shellGrit=`
fn shellGrit(
    p: vec2f,
    cover: f32,
    iron: f32,
    wet: f32,
    px: f32,
    sand: ptr<function, vec3f>,
    relief2: ptr<function, vec3f>,
) {
    let detail = 1f - smoothstep(0.183f, 0.573f, px);
    if (detail < 0.003f) {
        return;
    }
    let grid = p * 16f;
    let cell = floor(grid);
    let key = fleckHash(cell + vec2(0.71f));
    let density = (0.053f + 0.864f * cover) * (1f - 0.716f * iron);
    if (key > density) {
        return;
    }
    let a = fleckHash(cell - vec2(6.48f));
    let b = fleckHash(cell.yx + vec2(2.86f));
    let w = fleckHash(cell.yx - vec2(13.57f));
    let shift = fract(grid) - vec2(0.5f) - (vec2f(a, b) - vec2(0.5f)) * 0.541f;
    let rot = normalize(vec2f(b - 0.493f, w - 0.492f));
    let axis = mat2x2f(vec2f(rot), vec2f(vec2f(-rot.y, rot.x)));
    var delta = transpose(axis) * shift;
    delta.y *= 1f + 0.917f * a;
    let width = 0.027f + 0.151f * b * b * b + 0.022f * w;
    let angular = max(abs(delta.x) * 0.713f + delta.y * 1.027f, -delta.x * 1.65f - delta.y * 0.437f);
    let radius = max(length(delta) - 0.009f, angular);
    let feather = 0.009f + 0.34f * px;
    let high = 1f - smoothstep(width - feather, width + feather, radius);
    let rim = 1f - smoothstep(0.9f * width - feather, width * 1.382f + feather,
        length(delta + vec2f(0.014f, 0.021f)));
    let visible = detail * (1f - 0.735f * iron) * (1f - 0.497f * wet);
    let edge = 1f - smoothstep(0f, 0.084f, abs(radius - width));
    let shell = mix(vec3f(0.239f, 0.091f, 0.046f), vec3f(0.618f, 0.545f, 0.421f),
        vec3(smoothstep(0.17f, 0.49f, w)));
    let grain = mix(vec3f(0.027f, 0.02f, 0.016f), vec3f(0.196f, 0.144f, 0.093f), vec3(b));
    var pigment = select(grain, shell, vec3(w > 0.263f));
    pigment *= 0.927f - 0.417f * wet - 0.141f * edge;
    (*sand) *= 1f - 0.588f * visible * rim;
    (*sand) = mix(*sand, pigment, vec3(high * visible));
    let reliefValue = (*relief2).xz + axis * delta * visible * (2.476f * high - 1.42f * rim * edge);
    (*relief2)[0u] = reliefValue.x;
    (*relief2)[2u] = reliefValue.y;
}
`

export const scanGrain=`
fn scanGrain(uv: vec2f, ray: vec2f, layer: f32, plane: vec3f) -> vec3f {
    var adjustedUv_8 = uv;
    let dx = dpdx(adjustedUv_8);
    let dy = dpdy(adjustedUv_8);
    if (dot(ray, ray) > 0.000000001f) {
        var h = 0.5f;
        var last = 1f;
        var i = 0i;
        loop {
            if (i < 9i) {
                h -= 0.11111111f;
                let uv_8_copyValue = vec3f((adjustedUv_8 + ray * h), 15f);
                let v = textureSampleGrad(normalLayersMap, normalLayersSampler, vec2f(uv_8_copyValue.xy),
                    i32(uv_8_copyValue.z), dx, dy).xyz;
                let delta = h + 0.5f - dot(plane, v);
                if (delta <= 0f) {
                    h += 0.11111111f * clamp(-delta / max(0.0001f, last - delta), 0f, 1f);
                    break;
                }
                last = delta;
                continue;
            } else {
                break;
            }
            continuing {
                i += 1i;
            }
        }
        adjustedUv_8 += ray * h;
    }
    let uv_8_copyValue2 = vec3f(adjustedUv_8, layer);
    return textureSampleGrad(normalLayersMap, normalLayersSampler, vec2f(uv_8_copyValue2.xy),
        i32(uv_8_copyValue2.z), dx, dy).xyz;
}
`

export const cutHeight=`
fn cutHeight(uv: vec2f, lod: f32) -> f32 {
    let uvValue = vec3f(uv, 1f);
    return clamp((textureSampleLevel(normalLayersMap, normalLayersSampler, vec2f(uvValue.xy), i32(uvValue.z),
                lod).w - 0.073f) * 2.41f, 0f, 1f);
}
`

export const shortLeaves=`
fn shortLeaves(st: vec2f, eye: vec2f, scale: f32, height: f32, dx: vec2f, dy: vec2f, close: f32) -> vec3f {
    var adjustedSt_3 = st;
    let px = dpdx(adjustedSt_3);
    let py = dpdy(adjustedSt_3);
    let dh = vec2f(dpdx(height), dpdy(height));
    let det = dx.x * dy.y - dx.y * dy.x;
    var rise = vec2f(dy.y * dh.x - dx.y * dh.y, dx.x * dh.y - dy.x * dh.x);
    rise *= 0.019f * sign(det) / max(0.0000003f, abs(det));
    landSlope -= rise * close * inverseSqrt(1f + 5.2f * dot(rise, rise));
    let nearGrass = 1f - smoothstep(0.005f, 0.023f, scale);
    if (nearGrass > 0.001f) {
        let density = f32(vec2i(textureDimensions(normalLayersMap, 0i)).x);
        let footprint = sqrt(abs(px.x * py.y - px.y * py.x));
        let lod = max(0f, log2(max(0.001f, density * footprint)));
        let ray = eye * 0.0078f * nearGrass * inverseSqrt(1f + 0.026f * dot(eye, eye));
        let base = adjustedSt_3 - ray * 0.41f;
        var top = 1f;
        var gap = 1f - cutHeight(base + ray, lod);
        var j = 1i;
        loop {
            if (j <= 4i) {
                let h = 1f - 0.25f * f32(j);
                let delta = h - cutHeight(base + ray * h, lod);
                if (delta <= 0f) {
                    top = h - 0.25f * delta / max(0.00001f, gap - delta);
                    break;
                }
                gap = delta;
                continue;
            } else {
                break;
            }
            continuing {
                j += 1i;
            }
        }
        adjustedSt_3 = base + ray * top;
    }
    let st_3_copyValue = vec3f(adjustedSt_3, 2f);
    let ambient = textureSampleGrad(normalLayersMap, normalLayersSampler, vec2f(st_3_copyValue.xy),
        i32(st_3_copyValue.z), px, py).w;
    let st_3_copyValue2 = vec3f(adjustedSt_3, 4f);
    let chlorophyll = textureSampleGrad(normalLayersMap, normalLayersSampler, vec2f(st_3_copyValue2.xy),
        i32(st_3_copyValue2.z), px, py).w;
    // The same short blades appear in all three channels of the scan.
    // Centre them on the image means and combine their relief once,
    // without multiplying bright crests and occluded gaps together.
    let stalk = vec3f(ambient, chlorophyll, height) - vec3f(0.611f, 0.517f, 0.258f);
    let fibre = clamp(1f + dot(stalk, vec3f(1.57f, 1.35f, 0.46f)), 0.431f, 1.678f);
    let crest = smoothstep(0.63f, 0.927f, ambient);
    return mix(vec3f(0.939f, 0.962f, 1.008f), vec3f(1.128f, 1.089f, 0.972f), vec3(crest)) * fibre;
}
`

export const vergeEye=`
fn vergeEye() -> vec2f {
    let v = viewToWorldRotation() * fragmentIn.vViewPosition;
    // Project upright leaves back onto the sloping berm. The vertical
    // clearance to its tangent plane stays constant along a steady hill,
    // even when the grass ahead is already higher than the walker.
    let n = fragmentIn.vNormal;
    let clearance = dot(n, fragmentIn.vViewPosition) / max(0.25f, dot(n, scene.viewMatrix[1].xyz));
    return vec2f(v.x * 0.9240774f + v.z * 0.38220546f, v.z * 0.9240774f - v.x * 0.38220546f)
        / max(0.93f, clearance);
}
`

export const lawnColour=`
fn lawnColour(grass: vec3f, heat: f32, cured: f32, water: f32, trampled: f32,
        lawnTone: f32, turfWeight: f32) -> vec3f {
    // Avoid adding the straw in the scan, the growth field and the
    // orthophoto three times. Keep its fine luminance texture. Bring
    // colour towards the local mix of dry tips and green blades.
    let senescent = clamp(0.28f + 0.59f * heat + 0.27f * cured - 0.41f * water, 0f, 1f);
    let summerTone = mix(-0.215f, -0.024f, senescent);
    let observed = mix(summerTone, lawnTone - 0.042f - 0.058f * (1f - heat), 0.84f * turfWeight);
    let tissue = vec3f(1f + 1.92f * observed, 1f, 0.497f + 0.47f * observed);
    let weights = vec3f(0.2126f, 0.7152f, 0.0722f);
    let intensity = dot(grass, weights) / dot(tissue, weights);
    let support = (0.408f + 0.321f * turfWeight) * (1f - 0.59f * trampled);
    return mix(grass, tissue * intensity, vec3(support));
}
`

export const turfSurface=`${lawnColour}
fn turfSurface(p: vec2f, tint: vec3f, exposed: f32, mown: bool) -> vec3f {
    let deep = flecks(p * 0.133f);
    let cut = mat2x2f(vec2f(0.848f, -0.529f), vec2f(0.529f, 0.848f)) * p;
    let sweep = mat2x2f(vec2f(0.719f, 0.695f), vec2f(-0.695f, 0.719f)) * p;
    let strip = flecks(cut * vec2f(0.721f, 0.279f) + vec2(deep * 0.671f)) + 0.17f * flecks(sweep * vec2f(0.983f,
            3.071f));
    let leaf = flecks(p * 2.98f) + 0.49f * flecks(p * 10.46f);
    let detail = p / vec2(2.1f) + vec2f(strip, deep) * 0.087f;
    let fibre = textureSample(turfMap, turfSampler, detail).xyz;
    let second = textureSample(turfMap, turfSampler, sweep * 0.377f + vec2f(deep, strip) * 0.083f).xyz;
    let thatch = deep * 0.46f + strip * 0.26f + leaf * 0.37f;
    var moist = clamp((tint.y - tint.x) * 8.6f + 0.55f - 0.21f * exposed, 0f, 1f);
    var sand = 0f;
    var hay = 0f;
    var fresh = 0f;
    var lawnTone = 0f;
    var turfWeight = 0f;
    if (scene.photoArea.z > 0f) {
        let st = ((p - scene.photoArea.xy) / vec2(1200f) - vec2(0.5f)) * scene.photoArea.z + vec2(0.5f);
        let lod = clamp(log2(max(1f, 0.0018f / max(0.00005f, 1f - scene.photoArea.z))), 0f, 1.35f);
        let nearRGB = textureSampleLevel(aerialImageMap, aerialImageSampler, st, lod).xyz;
        let chroma = (nearRGB.y - nearRGB.x) * 0.63f + (nearRGB.y - nearRGB.z) * 0.37f;
        let green = smoothstep(0.005f, 0.037f, chroma) * smoothstep(0.032f, 0.107f, nearRGB.y);
        let ratio = chroma / max(0.071f, nearRGB.y);
        let ochre = (nearRGB.x - nearRGB.z) / max(0.08f, nearRGB.x);
        let greenShare = smoothstep(0.059f, 0.327f, ratio);
        let sheltered = 1f - smoothstep(0.046f, 0.149f, nearRGB.y);
        // The red and green channels separate straw from fresh growth.
        // Ignore concrete, tree shadows and highlights. Carry colour
        // ratios only so a photographed shadow never fixes the sun.
        let rg = (nearRGB.x - nearRGB.y) / max(0.053f, nearRGB.x + nearRGB.y);
        let lit = smoothstep(0.033f, 0.097f, nearRGB.y) * (1f - smoothstep(0.339f, 0.57f, nearRGB.y));
        let grassTone = lit * smoothstep(0.173f, 0.494f, 1f - nearRGB.z / max(0.071f, nearRGB.y));
        // The summer survey records broad differences in mowing,
        // irrigation and exposure. Read chromaticity across each plot
        // without baking the photographed light or a passing cloud.
        let evidence = grassTone * (1f - smoothstep(0.135f, 0.281f, rg));
        lawnTone = clamp(rg, -0.246f, 0.144f);
        turfWeight = evidence * smoothstep(0.172f, 0.513f, ochre);
        hay = grassTone * smoothstep(-0.111f, 0.082f, rg);
        fresh = grassTone * (1f - smoothstep(-0.257f, -0.064f, rg));
        moist = mix(moist, greenShare, green * 0.847f);
        moist += 0.271f * sheltered * (0.66f + 0.34f * greenShare);
        sand = smoothstep(0.134f, 0.62f, ochre) * smoothstep(0.052f, 0.197f, nearRGB.x) * (1f - green);
    }
    let season = lawnCycle(scene.turfCalendar);
    let stand = flecks(p * 0.073f) + 0.343f * flecks(p * 0.332f);
    var margin = 0f;
    var apronDust = 0f;
    let dx = dpdx(p);
    let dy = dpdy(p);
    let scale = length(abs(dx) + abs(dy));
    let fibreScale = max(sqrt(abs(dx.x * dy.y - dx.y * dy.x)), 0.249f * max(length(dx), length(dy)));
    let nearEdge = 1f - smoothstep(11f, 16f, length(fragmentIn.vViewPosition));
    let focus = (p - scene.focusPatch.xy) * scene.focusPatch.z;
    if (nearEdge > 0.001f && scene.focusPatch.z > 0f && max(abs(focus.x), abs(focus.y)) < 0.46f) {
        let lod2 = log2(f32(vec2i(textureDimensions(finePaintMap, 0i)).x) * scene.focusPatch.z * 0.181f);
        let edge = textureSampleLevel(finePaintMap, finePaintSampler, focus + vec2(0.5f), lod2).xy;
        margin = smoothstep(0.163f, 0.541f, edge.x + edge.y) * nearEdge;
        let reach = textureSampleLevel(finePaintMap, finePaintSampler, focus + vec2(0.5f), lod2 + 1.75f).xy;
        apronDust = smoothstep(0.193f, 0.633f, reach.x + reach.y) * nearEdge;
    }
    let reachLand = 1f - smoothstep(34f, 76f, length(fragmentIn.vViewPosition));
    let mixLand = reachLand * (1f - nearEdge);
    if (mixLand > 0.001f) {
        let lod3 = max(0f, log2(f32(vec2i(textureDimensions(mapMap, 0i)).x) * 0.001733871f));
        let edge2 = textureSampleLevel(mapMap, mapSampler, fragmentIn.vMapUv, lod3).xy;
        let swept = textureSampleLevel(mapMap, mapSampler, fragmentIn.vMapUv, lod3 + 1.47f).xy;
        margin += 0.823f * smoothstep(0.177f, 0.553f, edge2.x + edge2.y) * mixLand;
        apronDust += 0.949f * smoothstep(0.197f, 0.633f, swept.x + swept.y) * mixLand;
    }
    moist += 0.31f * shelter;
    let water = clamp(0.83f * moist + 0.39f * (1f - exposed) + 0.531f * (stand - 0.665f) - 0.349f * sand, 0f, 1f);
    // The growth field is sampled on a one-metre grid by the instanced
    // shoots. Carry the same stands down to the fine scanned substrate.
    // Dry straw and exposed soil collect where the short stems are sparse.
    var tillers = 0.5f;
    if (mown) {
        // Use the mowing field from growthCorner to break up the
        // repeating bands while keeping the raised tips registered.
        let bend = sin(mat2x2f(vec2f(0.281f, 0.09f), vec2f(0.126f, -0.392f)) * p);
        let growth = sin(dot(p, vec2f(0.732f, 0.591f)) + 1.69f * bend.x)
            * sin(dot(p, vec2f(0.572f, -0.583f)) - 1.54f * bend.y);
        let vigour = 0.423f * growth + 0.34f * water + 0.219f * (leaf - 0.746f);
        let shelterStrip = smoothstep(0.017f, 0.424f, stemShade) * (1f - smoothstep(0.496f, 0.861f, stemShade));
        tillers = smoothstep(-0.369f, 0.666f, vigour + 0.216f * shelterStrip);
        // A worn passage is patchy. A blanket dark border reads as a
        // groove in the concrete, particularly at a narrow crossing.
        let wear = smoothstep(0.035f, 0.65f, 0.26f + 0.72f * thatch - 0.713f * tillers);
        margin *= 0.162f + 0.838f * wear;
        apronDust *= 0.311f + 0.689f * wear;
    }
    let cured = season.y * smoothstep(0.009f, 1.05f, 0.546f + 0.436f * exposed - 0.874f * water);
    let dry = smoothstep(0.663f, 1.297f, 0.673f * thatch + 0.386f * cured + 0.207f * margin + 0.093f * sand
        - 0.097f * water);
    let green2 = clamp(0.415f + 0.357f * water + 0.331f * (1f - season.x) - 0.286f * cured - 0.113f * exposed
        + 0.127f * deep, 0f, 1f);
    var pigment: vec3f;
    if (mown) {
        let leafGreen = clamp(green2 + 0.278f * (tillers - 0.5f), 0f, 1f);
        pigment = cutPigment(season.x, leafGreen, cured * (1.132f - 0.264f * tillers));
        // Retain a little light through the fine, upright leaves even
        // where the larger mesh has already faded into the ground.
        // Blend the summer signal out as the grass recovers. Keep the
        // green layer under the tips consistent with the upright leaves.
        let bleached = hay * (0.144f + 0.856f * season.x);
        pigment *= mix(vec3f(1.021f, 0.957f, 0.944f), vec3f(1.109f, 0.938f, 0.927f), vec3(tillers));
        pigment *= mix(vec3f(1f), vec3f(1.173f, 1.034f, 0.978f), vec3(bleached));
        pigment *= mix(vec3f(1f), vec3f(0.843f, 0.917f, 0.861f), vec3(fresh));
    } else {
        pigment = mix(vec3f(0.166f, 0.281f, 0.064f), vec3f(0.086f, 0.257f, 0.061f), vec3(green2));
    }
    var grass = mix(fibre, second, vec3(0.189f + 0.301f * smoothstep(0.173f, 1.064f, strip))) * pigment;
    grass *= mix(vec3f(0.566f, 0.638f, 0.771f), vec3f(1.117f, 1.132f, 1.021f),
        vec3(smoothstep(0.033f, 1.108f, strip)));
    if (!mown) {
        grass *= mix(vec3f(1f), vec3f(1.492f, 1f, 1.044f), vec3(cured));
    }
    grass *= mix(vec3f(1f), vec3f(1.722f, 1.213f, 1.408f), vec3(dry * select(1f, 0.671f, mown)));
    let straw = smoothstep(0.173f, 0.893f, dry + 0.223f * cured);
    grass *= mix(vec3f(1f), vec3f(0.935f, 0.957f, 1.115f), vec3(straw));
    if (mown) {
        // Broad, irregular gaps follow the same tillers as the mesh.
        // Allow the smaller shoots to break up the edge of dry patches.
        let litter = 0.44f * thatch + 0.42f * (1f - tillers) + 0.31f * cured + 0.22f * apronDust;
        let sparse = smoothstep(0.486f, 1.08f, litter + 0.099f * (leaf - 0.738f));
        grass *= mix(vec3f(1f), vec3f(1.027f, 0.903f, 0.861f), vec3(sparse));
    }
    grass *= 0.631f + 0.431f * leaf;
    grass *= 0.745f + 0.285f * exposed;
    let eye = vergeEye();
    let lift = select(0f, (0.012f + 0.023f * tillers) * (0.81f + 0.25f * leaf), mown);
    let ray = eye * lift * inverseSqrt(1f + 0.015f * dot(eye, eye));
    let middle = (0.415f + 0.585f * smoothstep(0.014f, 0.071f, scale)) * reachLand;
    if (middle > 0.001f) {
        let swath = mat2x2f(vec2f(0.113f, 0.077f), vec2f(-0.077f, 0.113f));
        let place = swath * p + vec2f(deep, stand) * 0.133f;
        let mean = vec3f(0.3234f, 0.2387f, 0.1088f);
        let tones = textureSampleGrad(turfMap, turfSampler, place, swath * dx, swath * dy).xyz;
        let variation = tones / mean - vec3(1f);
        let textureShade = clamp(variation.y, -0.5f, 0.591f);
        let mixedGrass = clamp(variation.x - variation.y, -0.263f, 0.267f);
        let stalk = 1.08f * textureShade + 0.267f * mixedGrass;
        var stems = vec3(stalk) + vec3f(0.792f, 0.035f, -0.537f) * mixedGrass;
        if (mown && fibreScale < 0.16f) {
            // The upper shoots hide part of the thatch when seen from
            // the street. Use two heights of the same registered stand.
            // Keep the anisotropic footprint at both levels so thin
            // clusters stay distinct along the contour of a steep bank.
            let upper = textureSampleGrad(turfMap, turfSampler, place + swath * ray, swath * dx, swath * dy).xyz;
            let blade = upper / mean - vec3(1f);
            let tipShade = clamp(blade.y, -0.54f, 0.6f);
            let spent = clamp(blade.x - blade.y, -0.27f, 0.27f);
            let density = smoothstep(-0.291f, 0.321f, tipShade - 0.781f * spent + 0.152f * (tillers - 0.5f));
            let transmission = mix(-0.169f + 0.865f * textureShade, 0.117f + 0.641f * tipShade, density);
            let tintShift = vec3f(0.561f, 0.039f, -0.327f) * mix(mixedGrass, spent, density);
            let resolved = 1f - smoothstep(0.051f, 0.16f, fibreScale);
            stems = mix(stems, vec3(transmission) + tintShift, vec3(resolved));

            // Convert the visible profile to a slope in survey metres.
            // Bound the change near silhouettes and leave the contact
            // strip clear where only soil and isolated stems remain.
            let h = lift * density;
            let dh = vec2f(dpdx(h), dpdy(h));
            let det = dx.x * dy.y - dx.y * dy.x;
            let grad = vec2f(dy.y * dh.x - dx.y * dh.y, dx.x * dh.y - dy.x * dh.x)
                * (sign(det) / max(0.0000003f, abs(det)));
            landSlope -= grad * (resolved * middle * (1f - 0.73f * margin)
                * inverseSqrt(1f + 7.5f * dot(grad, grad)));
        }
        grass *= vec3f(1f) + stems * middle;
    }
    let blades = 1f - smoothstep(0.017f, 0.103f, scale);
    var loose = 0f;
    if (blades > 0.002f) {
        let lay = smoothstep(0.184f, 1.132f, stand);
        // Offset the rooted group only along the sightline. Height
        // varies by stand, leaving the much finer scan to resolve the
        // short leaves. Fade relief below the projected group size.
        let combAt = sweep + mat2x2f(vec2f(0.719f, 0.695f), vec2f(-0.695f, 0.719f)) * ray;
        let cutAt = cut + mat2x2f(vec2f(0.848f, -0.529f), vec2f(0.529f, 0.848f)) * ray;
        let clump = flecks(cutAt * vec2f(10.1f, 17.6f) + vec2(0.359f * leaf));
        let comb = flecks(combAt * vec2f(9.86f, 19.6f) + vec2(0.417f * leaf));
        let base = flecks(p * 38.76f) - 0.5f;
        let tips = flecks(cut * 96.8f) - 0.5f;
        loose = base * (1f - smoothstep(0.014f, 0.052f, scale)) + 0.32f * tips * (1f - smoothstep(0.006f, 0.019f,
                scale));
        let body = (clump - 0.5f) * (0.563f - 0.287f * lay) + (comb - 0.5f) * (0.297f + 0.287f * lay)
            + loose * 0.447f;
        let reliefLay = vec2f((clump - 0.5f) * (1f - lay), (comb - 0.5f) * lay);
        landSlope += vec2f(0.378f * reliefLay.x - 0.123f * reliefLay.y, 0.327f * reliefLay.x
            + 0.43f * reliefLay.y) * blades;
        let shoots = smoothstep(0.41f, 0.769f, mix(clump, comb, lay));
        let liftTint = vec3f(0.085f, 0.126f, 0.067f) * (2f * shoots - 0.621f);
        grass *= 1f + blades * body;
        if (mown) {
            grass *= vec3(1f) + liftTint * blades * (0.423f + 0.577f * tillers);
        }
        grass *= mix(vec3f(1f), vec3f(1.694f, 1.362f, 1.08f),
            vec3(blades * (0.357f + 0.643f * dry) * smoothstep(0.527f, 0.859f,
                    mix(clump, comb, 0.216f + 0.559f * lay))));
    }
    let mottled = thatch + 0.103f * loose + 0.116f * sand - 0.091f * water;
    let trampled = smoothstep(1f, 1.227f, mottled + 0.048f * stand + 0.327f * margin);
    if (trampled > 0.008f) {
        let earth = stoneLayer(p * 0.469f, 6f) * vec3f(0.586f, 0.538f, 0.439f);
        grass = mix(grass, earth, vec3(0.687f * trampled));
    }
    let runnel = smoothstep(0.771f, 1.33f, 0.471f * thatch + 0.319f * leaf + 0.317f * strip + 0.312f * apronDust);
    let churn = apronDust * runnel;
    grass *= mix(vec3f(1f), vec3f(1.143f, 0.809f, 0.872f), vec3(churn));
    grass *= 1f - (0.279f * margin + 0.176f * apronDust) * (0.473f + 0.827f * leaf);
    grass *= 1f + (stand - 0.68f) * (0.203f + 0.192f * exposed) + 0.113f * (deep - 0.5f);
    grass *= mix(vec3f(1f), vec3f(0.913f, 0.929f, 1.034f), vec3(water * (0.832f + 0.168f * margin)));
    grass *= 1f - 0.063f * blades * margin * (1f + loose);
    let detailValue = vec3f(detail, 1f);
    let turfSample = textureSample(normalLayersMap, normalLayersSampler, vec2f(detailValue.xy),
        i32(detailValue.z));
    let normalMapValue = turfSample.xyz * 2f - vec3(1f);
    landSlope += normalMapValue.xy / vec2(max(0.42f, normalMapValue.z)) * (0.917f + loose * 0.531f);
    if (mown && fibreScale < 0.095f) {
        let close = (1f - smoothstep(0.033f, 0.095f, fibreScale)) * (1f - 0.813f * trampled);
        let bladesBelow = shortLeaves(detail, eye, fibreScale, turfSample.w, dx, dy, close);
        grass *= mix(vec3f(1f), bladesBelow, vec3(close));
    }
    if (mown) {
        // Exposed thatch sits below the upright leaves. Compress the
        // green peaks in the gaps between tufts while retaining straw,
        // the aerial colour variation and the seasonal changes above.
        let greenGap = max(0f, grass.y - 0.82f * grass.x - 0.32f * grass.z);
        let bright = smoothstep(0.039f, 0.167f, grass.y);
        let cover = reachLand * (0.354f + 0.646f * blades);
        let root = cover * greenGap * (0.414f + 0.586f * bright);
        grass += vec3f(0.104f, -0.609f, 0.071f) * root;
        // Worn shoulders expose a broken fringe of lighter cuttings.
        let fringe = margin * smoothstep(0.413f, 1.18f, runnel + 0.289f * loose + 0.264f * cured);
        grass *= vec3(1f) + vec3f(0.205f, 0.141f, 0.108f) * (fringe * (1f - 0.557f * water));

        grass = lawnColour(grass, season.x, cured, water, trampled, lawnTone, turfWeight);
    }
    landRoughness = 0.986f;
    return grass;
}
`

export const cutEdge=`
// A filtered G32 B0..38 lawn and G216 B255 bitumen path form a
// narrow band in the atlas. Leave G237 yards and unrelated blue
// paints alone. Allow two bytes for rounding at the filtered edge.
fn bitumenFringe(ink: vec3f) -> bool {
    let t = (ink.y * 255f - 32f) / 184f;
    return ink.x < 0.008f && ink.z >= t - 0.008f && ink.z <= t + 0.15f * (1f - t) + 0.008f;
}

fn cutEdge(ids: ptr<function, vec3f>, p: vec2f, st: vec2f, eye: vec2f, range: f32) {
    // The access atlas encodes five path finishes in blue 8..48
    // and concrete slabs as G196 B0. Skip hardstands, stripes,
    // carriageways and gravel. Confirm lawn on the low side below.
    if ((*ids).y < 0.119f || (*ids).x > 0.182f || ((*ids).z > 0.191f && !bitumenFringe(*ids)) || range > 14f) {
        return;
    }
    let pitch = scene.focusPatch.z * f32(vec2i(textureDimensions(finePaintMap, 0i)).x);
    // Look far enough toward the eye to see the feet of an upright
    // shoot. A 35 mm tip on a verge seven metres away can project more
    // than 14 cm across the ground, well beyond a fixed mask texel.
    let view = eye * inverseSqrt(1f + 0.021f * dot(eye, eye));
    let reach = clamp(0.052f + 0.031f * length(view), 0.075f, 0.177f);
    let avg = textureSampleLevel(finePaintMap, finePaintSampler, st, log2(max(1f, 1.43f * reach * pitch))).xyz;
    if (avg.y < 0.139f || (avg.z > 0.191f && !bitumenFringe(*ids)) || avg.x > 0.137f
        || ((*ids).y > 0.744f && avg.y > (*ids).y - 0.064f)) {
        return;
    }
    let stepM = vec2f(reach * scene.focusPatch.z, 0f);
    let left = textureSampleLevel(finePaintMap, finePaintSampler, st - stepM, 0f).xyz;
    let right = textureSampleLevel(finePaintMap, finePaintSampler, st + stepM, 0f).xyz;
    let back = textureSampleLevel(finePaintMap, finePaintSampler, st - stepM.yx, 0f).xyz;
    let front = textureSampleLevel(finePaintMap, finePaintSampler, st + stepM.yx, 0f).xyz;
    let low = select(left, right, right.y < left.y);
    let high = select(left, right, right.y > left.y);
    let lo = select(back, front, front.y < back.y);
    let hi = select(back, front, front.y > back.y);
    let soil = select(low, lo, lo.y < low.y);
    let slab = select(high, hi, hi.y > high.y);
    if (soil.y < 0.117f || soil.y > 0.139f || soil.x > 0.019f || soil.z > 0.15f) {
        return;
    }
    // A mixed sample is only evidence when the same seal is intact
    // across the edge. Blue in a partial pixel alone is ambiguous.
    let sealed = slab.z > 0.99f && abs(slab.y - 216f / 255f) < 0.008f && slab.x < 0.008f && bitumenFringe(*ids);
    if (!sealed && ((*ids).z > 0.191f || avg.z > 0.191f
        || slab.y < 0.745f || slab.x > 0.182f || slab.z > 0.191f || (slab.y < 0.837f && slab.z > 0.012f))) {
        return;
    }
    let close = 1f - smoothstep(7.5f, 14f, range);
    let dir = normalize(vec2f(right.y - left.y, front.y - back.y) + vec2f(0.000001f));
    let root = p + view * 0.011f;
    let clump = flecks(root * 11.9f);
    // The base and mid-height silhouettes are anchored in survey
    // metres. Lose individual tips below a pixel before the clumps.
    let tip = mix(flecks(root * vec2f(95f, 13f)), flecks(root * vec2f(13f, 95f)), dir.x * dir.x);
    let whiskers = (tip - 0.5f) * (1f - smoothstep(3.5f, 8.5f, range));
    let tufts = clamp(0.051f + clump * 0.923f + whiskers, 0.057f, 1f);
    // These folded leaves lie low across the cut. Project their
    // 3–20 mm height along the actual viewing ray. The four taps can
    // saturate on diagonals, so keep their direction for the short
    // overhang only. Using it to project the ray shears one edge flat.
    let lifted = (0.003f + 0.017f * tufts) * close;
    // On the far bank the projected upper leaves lean away from
    // the path. Short folded tips still cross the concrete at ground
    // level. Limit the shift along that axis, preserving the tangent.
    let fold = max(0f, dot(view, dir) * lifted - 0.01f * tufts);
    let offset = view * lifted - dir * (0.031f * tufts + fold);
    // Fine soil reaches the paving from a higher bank. A saturated
    // pair of taps can miss the actual bearing by 45 degrees. Require
    // the fall across the cut to exceed that along it before adding
    // sediment, so a steep path stays clean along both parallel sides.
    let n = viewToWorldRotation() * fragmentIn.vNormal;
    let fall = vec2f(n.x * 0.9240774f + n.z * 0.38220546f, n.z * 0.9240774f - n.x * 0.38220546f);
    let across = dot(dir, fall) - abs(dot(vec2f(-dir.y, dir.x), fall));
    let runoff = smoothstep(0.019f, 0.167f, across);
    let trace = smoothstep(0.103f, 0.394f, (slab.y - avg.y) / (slab.y - soil.y));
    lipShade = close * trace * runoff * smoothstep(0.553f, 0.765f, (*ids).y) * (0.039f + 0.134f * clump);
    let sampleAt = st + offset * scene.focusPatch.z;
    let support = textureSampleLevel(finePaintMap, finePaintSampler, sampleAt, 0f);
    if (support.x > 0.026f || support.y < 0.117f || support.w < 0.48f
        || (support.z > 0.151f && !(sealed && bitumenFringe(support.xyz)))) {
        return;
    }
    let lip = support.y;
    let edge = 0.43f - 0.274f * tufts;
    let live = min((*ids)[1u], lip + edge * 0.346f);
    let cut = mix(0.165f, 0.473f, close);
    // The narrow shade belongs under the projected leaves. Keep only
    // a weak, broken pocket of damp soil in the actual cut beneath.
    let margin = smoothstep(0.174f, 0.467f, (*ids).y) * (1f - smoothstep(0.546f, 0.907f, (*ids).y));
    let contact = smoothstep(-0.248f, 0.035f, live - cut) * (1f - smoothstep(0.041f, 0.312f, live - cut));
    let pocket = margin * (0.127f - 0.092f * tufts) + contact * (0.083f + 0.182f * tufts);
    lipShade = max(lipShade, close * pocket);
    if (live < cut) {
        (*ids) = vec3f(0f, 0.12549f, 0f);
    } else {
        if ((*ids).y < slab.y - 0.007f && close > 0.002f) {
            // Unmix the edge without pulling a joint down the slab.
            (*ids) = mix(*ids, vec3f((*ids).x, slab.yz), vec3(close));
        }
    }
}
`

export const binderGainRoadbed=`
fn binderGain_roadbed(uv: vec2f) -> vec3f {
    let mean = vec3f(0.24351f, 0.22751f, 0.21575f);
    let span = max(length(dpdx(uv)), length(dpdy(uv)));
    let mip = log2(f32(vec2i(textureDimensions(roadbedMap, 0i)).x) * max(0.0395f, span));
    let base = textureSampleLevel(roadbedMap, roadbedSampler, uv, mip).xyz;
    return clamp(mix(vec3f(1f), mean / max(base, vec3(0.048f)), vec3(0.772f)), vec3f(0.694f), vec3f(1.567f));
}
`

// Both road finishes share the aggregate and wheel wear model. The
// lighter variant has no measured height/roughness texture bound.
const roadFinish=(scan='')=>/* wgsl */ `
var<private> sealOcclusion: f32;

fn weatheredChip(p: vec2f, uv: vec2f, colour: vec3f, old: vec3f, coating: f32,
                 tyre: f32, paint: f32, bareRoad: f32) -> vec3f {
    var binder = colour;
    binder *= binderGain_roadbed(uv);
    let chips = p * 0.534f;
    let grit = stoneLayer(chips, 7f);
    let flecksResult = flecks(p * 0.295f);
    let fleckClusters = flecks(p * 4.684f);
    let patchTone = flecksResult + 0.31f * flecks(p * 0.751f) + 0.117f * fleckClusters;
    let fade = smoothstep(0.418f, 0.946f, patchTone);
    let mottling = flecks(p * 0.801f);
    let weathering = flecks(p * 0.074f) + 0.31f * mottling;
    let split = 1f - smoothstep(0.024f, 0.061f, old.y);
    let fleck = wornBinder(grit);
    let rut = 1f - smoothstep(0.723f, 0.984f, coating);
    binder *= 0.666f + 0.179f * fade + 0.307f * weathering;
    let area = abs(dot(dpdx(p), vec2f(dpdy(p).y, -dpdy(p).x)));
    let fine = 1f - smoothstep(0.014f, 0.091f, sqrt(area));
    let face = smoothstep(0.056f, 0.151f, grit.x);
    roadPits = 1f - smoothstep(0.024f, 0.079f, grit.x);
    sealAge = clamp(0.39f * weathering + 0.53f * fade + 0.18f * rut, 0f, 1f);
    let stone = (face - 0.21f) * 0.396f + (fleck - 0.13f) * 0.318f - (roadPits - 0.461f) * 0.184f;
    let granite = clamp((grit.x - 0.065f) * 4.83f + (grit.y - 0.042f) * 5.51f, -0.441f, 0.783f);
    // Binder obscures light aggregate in recent repairs and compacted
    // wheel tracks. Exposed stone follows the same ageing pattern as
    // the broad seal colour. Keep some relief in the darker pores.
    let exposure = clamp(0.62f * fade + 0.38f * weathering, 0f, 1f);
    let mineral = mix(1f, (0.355f + 0.425f * exposure) * (1f - 0.397f * rut), bareRoad);
    let grain = stone + granite * (0.893f - 0.421f * rut);
    let grainGain = mineral * grain + 0.097f * min(grain, 0f) * bareRoad;
    let facet = smoothstep(0.126f, 0.242f, grit.x);
    binder *= 0.921f + fine * grainGain;
    binder += vec3f(0.043f, 0.042f, 0.04f) * (facet * mineral * mineral);
    binder *= mix(1f, 0.812f + 0.078f * exposure, bareRoad);
    let craze = split * smoothstep(0.424f, 0.769f, patchTone) * (0.179f + 0.821f * fine);
    binder *= 1f - 0.684f * craze;
    binder *= clamp(1.765f * coating - 0.765f, 0.511f, 1f);

    // The broad pattern follows the red mask at kerbs, wheel tracks
    // and patches. Break it into smaller clusters using the depressions
    // in the scans so that a whole wheel path never fills in uniformly.
    let pockets = mix(mottling, fleckClusters, 0.32f) + 0.245f * (roadPits - 0.31f);
    let deposit = smoothstep(0.642f, 0.928f, pockets + 3.125f * (0.095f - old.y)
        - 0.136f * (fade - 0.5f));
    // Exclude one code of rounding in the two 8-bit channels.
    // Even a heavy pass only buffs the proud stone. A hairline
    // joint must not become a polished mirror in grazing light.
    let swept = clamp((tyre - 0.004f) * 16f, 0f, 1f);
    let polish = swept * (0.46f + 0.54f * fade) * (1f - 0.53f * deposit);
    let rolled = bareRoad * polish * smoothstep(0.79f, 0.94f, coating)
        * (1f - 0.76f * craze) * (1f - 0.42f * roadPits);
    let residue = deposit * (0.156f + 0.035f * swept + 0.106f * rut);
    binder *= 1f + bareRoad * (0.123f * fade - 0.049f - residue);
    sealOcclusion = bareRoad * clamp(0.19f + 0.173f * roadPits - 0.109f * fade
        + 0.384f * craze + 0.084f * rut + 0.221f * deposit - 0.047f * rolled, 0f, 1f);
    landRoughness = 0.924f - 0.076f * fade - 0.039f * rut - 0.043f * rolled;
${scan}
    landSlope = relief(uv, 0f) * mix(0.749f - 0.208f * rut, 0.255f, paint);
    landSlope += relief(chips, 4f) * ((0.118f + 0.302f * roadPits + 0.362f * craze) * fine * (1f - paint));
    landSlope *= 1f - 0.165f * rolled;
    return binder;
}
`

export const weatheredChip=roadFinish(/* wgsl */ `
    let surface = textureSample(reliefMapTexture, reliefMapSampler, uv).xyz;
    landRoughness = clamp(landRoughness + 1.876f * (surface.z - 0.931f), 0.682f, 0.985f);
    binder *= clamp(1f + 1.08f * (surface.x - 0.966f), 0.74f, 1.065f);
    // The darkest pores of the measured occlusion map follow the same
    // displaced UVs as the road normal. Restrict them to resolved stone.
    let cavity = (1f - smoothstep(0.879f, 0.951f, surface.x)) * fine * bareRoad * mineral;
    binder *= 1f - 0.48f * cavity;
    sealOcclusion = mix(sealOcclusion, 1f, 0.735f * cavity);
`)

export const alignedGroundGroundEdge=`
fn alignedGround(p: vec3f, grid: vec2f, band: f32) -> f32 {
    let edge = abs(p.xz - vec2f(60f));
    if (max(edge.x, edge.y) < 59.999f) {
        return p.y;
    }
    let stepOut = sign(p.xz - vec2f(60f)) * 0.25f * step(vec2f(59.999f), edge);
    var coarse = ridgeLoaded(grid + stepOut);
    let coarseValue = !coarse;
    if (coarseValue && min(edge.x, edge.y) > 59.999f) {
        let side = vec2f(stepOut.x, -stepOut.y);
        let ridgeLoadedResult = ridgeLoaded(grid + side);
        coarse = ridgeLoadedResult || ridgeLoaded(grid - side);
    }
    if (!coarse) {
        return p.y;
    }
    let y = p.y + 0.132f * (1f - band);
    let reach = length(grid - scene.reliefPivot);
    return y - min(18f, reach * reach * 0.000000059f);
}
`

export const scanGrainGroundFlat=`
fn scanGrain(uv: vec2f, ray: vec2f, layer: f32, plane: vec3f) -> vec3f {
    var adjustedUv_8 = uv;
    let dx = dpdx(adjustedUv_8);
    let dy = dpdy(adjustedUv_8);
    if (dot(ray, ray) > 0.000000001f) {
        var h = 0.5f;
        var last = 1f;
        var i = 0i;
        loop {
            if (i < 15i) {
                h -= 0.06666667f;
                let uv_8_copyValue = vec3f((adjustedUv_8 + ray * h), 15f);
                let v = textureSampleGrad(normalLayersMap, normalLayersSampler, vec2f(uv_8_copyValue.xy),
                    i32(uv_8_copyValue.z), dx, dy).xyz;
                let delta = h + 0.5f - dot(plane, v);
                if (delta <= 0f) {
                    h += 0.06666667f * clamp(-delta / max(0.0001f, last - delta), 0f, 1f);
                    break;
                }
                last = delta;
                continue;
            } else {
                break;
            }
            continuing {
                i += 1i;
            }
        }
        adjustedUv_8 += ray * h;
    }
    let uv_8_copyValue2 = vec3f(adjustedUv_8, layer);
    return textureSampleGrad(normalLayersMap, normalLayersSampler, vec2f(uv_8_copyValue2.xy),
        i32(uv_8_copyValue2.z), dx, dy).xyz;
}
`

export const scanGrainOutcrop=`
fn scanGrain(uv: vec2f, layer: f32) -> vec3f {
    let dx = dpdx(uv);
    let dy = dpdy(uv);
    let uvValue = vec3f(uv, layer);
    return textureSampleGrad(normalLayersMap, normalLayersSampler, vec2f(uvValue.xy), i32(uvValue.z), dx, dy).xyz;
}
`

export const binderUVGroundFlat=`
fn binderUV(xz: vec2f) -> vec2f {
    let uv = xz / vec2(4.65f);
    return uv;
}
`

export const weatheredChipGroundFlat=roadFinish()
