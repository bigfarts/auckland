export const directLambert=`
fn RE_Direct_Lambert(
    directLight: IncidentLight,
    geometryNormal: vec3f,
    geometryViewDir: vec3f,
    material: LambertMaterial,
    reflectedLight: ptr<function, ReflectedLight>,
) {
    let NoL = dot(geometryNormal, directLight.direction);
    let through = pow(max(0f, dot(-geometryViewDir, directLight.direction)), 5f);
    let halfRay = normalize(directLight.direction + geometryViewDir);
    let glint = pow(max(dot(geometryNormal, halfRay), 0f), 37f);
    let dotNL = 0.328f + 0.74f * abs(NoL) + through * 1.32f;
    (*reflectedLight).directDiffuse += directLight.color * vec3f(0.082f, 0.096f, 0.073f) * glint;
    let irradiance = directLight.color * dotNL;
    (*reflectedLight).directDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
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
    relief: ptr<function, vec3f>,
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
    let reliefValue = (*relief).xz + axis * delta * visible * (2.476f * high - 1.42f * rim * edge);
    (*relief)[0u] = reliefValue.x;
    (*relief)[2u] = reliefValue.y;
}
`

export const scanGrain=`
fn scanGrain(uv: vec2f, ray: vec2f, layer: f32, plane: vec3f) -> vec3f {
    var adjustedUv_2 = uv;
    let dx = dpdx(adjustedUv_2);
    let dy = dpdy(adjustedUv_2);
    if (dot(ray, ray) > 0.000000001f) {
        var h = 0.5f;
        var last = 1f;
        var i = 0i;
        loop {
            if (i < 9i) {
                h -= 0.11111111f;
                let uv_2_copyValue = vec3f((adjustedUv_2 + ray * h), 15f);
                let v = textureSampleGrad(normalLayersMap, normalLayersSampler, vec2f(uv_2_copyValue.xy),
                    i32(uv_2_copyValue.z), dx, dy).xyz;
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
        adjustedUv_2 += ray * h;
    }
    let uv_2_copyValue2 = vec3f(adjustedUv_2, layer);
    return textureSampleGrad(normalLayersMap, normalLayersSampler, vec2f(uv_2_copyValue2.xy),
        i32(uv_2_copyValue2.z), dx, dy).xyz;
}
`

export const groundTexture=`
fn groundTexture(p: vec2f) -> vec3f {
    var col: vec3f;
    let shoreFinishResult = shoreFinish(p, 0.611f, 1f, vec3f(0.09f), vec3f(0.09f), &col);
    return col;
}
`

export const joint=`
fn joint(x: f32, radius: f32) -> f32 {
    let t = max(fwidth(x), 0.00011f);
    return (1f - smoothstep(radius * 0.74f, radius + t * 0.66f, abs(fract(x + 0.5f) - 0.5f))) * min(1f,
        2f * radius / t);
}
`

export const writeVertex=`
fn writeVertex() {
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    let dates = floor(abs(vertexIn.uv));
    let age = scene.litterDay - dates.x;
    if (age < 0f || age >= dates.y) {
        vertexOut.position = vec4f(2f, 2f, 2f, 1f);
        return;
    }
    vertexOut.fallenLeaf = vec3f(((fract(abs(vertexIn.uv)) - vec2(0.021f)) / vec2(0.958f)),
        step(vertexIn.uv.y, 0f));
    let result2 = vec2(2f);
    vertexOut.leafCell = dates - floor(dates / result2) * result2;
    let dry = smoothstep(3f, min(34f, dates.y), age);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * mix(vec3f(1.064f, 1.033f, 0.981f), vec3f(0.527f, 0.637f,
                0.726f), vec3(dry)), vertexOut.vColor.w);
    let mvPosition = scene.modelViewMatrix * vec4f(transformed, 1f);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
    let shadowWorldNormal = transformNormalByInverseViewMatrix(transformedNormal, scene.viewMatrix);
    let shadowWorldPosition = worldPosition
        + vec4f((shadowWorldNormal * scene.directionalLightShadows[0].shadowNormalBias), 0f);
    vertexOut.vDirectionalShadowCoord = scene.directionalShadowMatrix[0] * shadowWorldPosition;
}
`

export const cordArea=`
fn cordArea(x: vec2f, width: f32) -> vec2f {
    return floor(x) * width + min(fract(x), vec2(width));
}
`

export const sawnHash=`
fn sawnHash(p: vec2f) -> f32 {
    var q = fract(p.xyx * vec3f(0.1031f, 0.103f, 0.0973f));
    q += vec3(dot(q, q.zyx + vec3(33.33f)));
    return fract((q.x + q.y) * q.z);
}
`

export const sawnNoise=`
fn sawnNoise(t: vec2f) -> f32 {
    let p = floor(t);
    var f = fract(t);
    f = f * f * (vec2(3f) - f * 2f);
    let sawnHashResult = sawnHash(p);
    let sawnHashResult2 = sawnHash(p + vec2f(1f, 0f));
    let sawnHashResult3 = sawnHash(p + vec2f(0f, 1f));
    let sawnHashResult4 = sawnHash(p + vec2(1f));
    return mix(mix(sawnHashResult, sawnHashResult2, f.x), mix(sawnHashResult3, sawnHashResult4, f.x), f.y);
}
`

export const timberFinish=`
fn timberFinish(p: vec2f) -> vec3f {
    let board = floor(abs(p.x));
    let w = fract(abs(p.x));
    let picket = p.y >= 1536f;
    let front = p.y >= 1152f;
    let support = p.y >= 768f && !front;
    var hChoice: f32;
    if (support) {
        hChoice = 2.54f;
    } else {
        var choice: f32;
        if (picket) {
            choice = 48f;
        } else {
            choice = select(40f, 20f, front);
        }
        hChoice = floor((p.y - floor(p.y / 384f) * 384f) * 0.25f) / choice;
    }
    let h = hChoice;
    let y = fract(p.y * 0.25f) * 4f - 0.25f;
    let scale = select(0.149f, 0.07f, picket);
    let uv = vec2f(w * scale, y);
    let pixel = max(0.00001f, length(fwidth(uv)));
    let fine = 1f - smoothstep(0.002f, 0.016f, pixel);
    let pos = uv + vec2f(board * 0.2819f, fract(board * 0.368f));
    let bend = sawnNoise(pos * vec2f(4f, 1.914f));
    let bark = sawnNoise(pos * vec2f(14.21f, 1.84f));
    let tide = sawnNoise(pos * vec2f(63.97f, 4.46f));
    let knotChoice = sawnHash(vec2f(board, 1.8f));
    let age = sawnHash(vec2f(board, 6.4f));
    let node = vec2f(0.011f + 0.128f * age, 0.051f + (h - 0.102f) * sawnHash(vec2f(board, 4.2f)));
    let off = (uv - node) * vec2f(1f, 0.717f);
    let r = 0.005f + 0.025f * sawnHash(vec2f(board, 0.81f));
    let span = length(off) / r + (tide - 0.5f) * 0.213f;
    let knot = step(0.295f, knotChoice) * (1f - smoothstep(0.56f, 1.14f, span));
    let warp = sign(off.x) * r * 0.277f * smoothstep(0.1f, 0.89f, span) * (1f - smoothstep(0.8f, 2.91f, span));
    let a = pos.x - 0.014f * bend + 0.0033f * bark + 0.00081f * tide - warp;
    let sap = sawnNoise(vec2f(a * 137f, pos.y * 1.467f));
    let strand = sawnNoise(vec2f(a * 582f, pos.y * 7.532f));
    let ring = sin((a + 0.00051f * strand) * 1378f);
    let wet = sawnNoise(pos * vec2f(2.756f, 7.317f));
    let wood = textureSample(fibreMap, fibreSampler, vec2f(a * 2.146f, pos.y * 0.413f)).xy;
    let split = clamp(wood.x * 3.36f - 0.71f, -0.399f, 0.659f);
    let fur = sawnNoise(vec2f(a * 83f, pos.y * 452f));
    let broad = 0.613f + 0.173f * bend + 0.129f * tide + 0.377f * sap;
    let detail = 0.114f * ring + 0.36f * (strand - 0.47f) + split * 0.77f + 0.162f * (fur - 0.46f);
    let edge = smoothstep(0.002f, 0.007f, min(w, 1f - w) * scale + pixel * 0.343f);
    let shade = (broad + fine * detail) * (0.767f + 0.233f * edge) * (1f - 0.568f * knot);
    let condition = support && p.y >= 772f;
    var toe: f32;
    if (condition) {
        toe = 0f;
    } else {
        toe = 1f - smoothstep(0.023f, 0.243f, y - 0.108f * tide - 0.072f * wet);
    }
    let moss = mix(vec3f(1f), vec3f(0.482f, 0.558f, 0.348f), vec3(toe));
    let silver = mix(vec3f(1.021f, 0.958f, 0.869f), vec3f(0.81f, 0.97f, 1.146f),
        vec3(clamp(age * 0.733f + wet * 0.377f, 0f, 1f)));
    var albedo = silver * moss * shade;
    var line = min(abs(y / h - 0.164f), min(abs(y / h - 0.518f), abs(y / h - 0.877f)));
    if (p.y >= 384f) {
        line = min(abs(y / h - 0.217f), abs(y / h - 0.815f));
    }
    if (front) {
        line = min(abs(y - 0.195f), abs(y - h + 0.182f)) / h;
    }
    var dx = (abs(w - 0.5f) - 0.247f) * 0.149f + 0.006f * (age - 0.5f);
    if (picket) {
        albedo = mix(vec3f(0.981f), albedo, vec3(0.179f + 0.083f * toe + 0.049f * knot));
        line = min(abs(y - 0.173f), abs(y - h + 0.223f)) / h;
        dx = (w - 0.5f) * 0.07f + 0.006f * (age - 0.5f);
    }
    let nail = vec2f(dx, line * h);
    let d = length(nail);
    let head = (1f - smoothstep(0.0029f, 0.00435f + pixel * 0.31f, d)) * fine;
    let rust = (1f - smoothstep(0.0038f, 0.0094f + pixel * 0.5f, d)) * (0.46f + 0.54f * wet) * fine;
    let supportValue = !support;
    if (supportValue && p.x > 0f) {
        albedo *= mix(vec3f(1f), vec3f(0.588f, 0.364f, 0.171f), vec3(rust * select(1f, 0.346f, picket)));
        albedo = mix(albedo, vec3f(0.231f, 0.235f, 0.224f) * (0.77f + strand),
            vec3(head * select(1f, 0.693f, picket)));
    }
    var choice2: vec3f;
    if (support) {
        choice2 = mix(vec3f(0.964f), albedo, vec3(select(0.716f, 0.373f, p.y >= 776f)));
    } else {
        choice2 = albedo;
    }
    return choice2;
}
`

export const warningTile=`
fn warningTile(uv: vec2f, lift: ptr<function, f32>, tint: ptr<function, vec3f>, polish: ptr<function, f32>) {
    let tile = fract(uv / vec2(0.3f));
    let pt = fract(uv * 20f) - vec2(0.5f);
    let d = length(pt) * 0.05f;
    let dx = clamp(max(fwidth(uv.x), fwidth(uv.y)), 0.00012f, 0.12f);
    let detail = 1f - smoothstep(0.0065f, 0.027f, dx);
    let dome = 1f - smoothstep(0.0106f - dx * 0.19f, 0.0169f + dx * 0.19f, d);
    let domeFoot = 1f - smoothstep(0.014f, 0.022f + dx * 0.19f, d);
    let edge = min(tile, vec2(1f) - tile) * 0.3f;
    let joint = 1f - smoothstep(0.00089f, 0.00227f + dx * 0.343f, min(edge.x, edge.y));
    let fleck = textureSample(gritSourceMap, gritSourceSampler, uv * 1.77f).xyz;
    let chip = dot(fleck, vec3f(0.577f, 0.961f, 0.456f)) - 0.22f;
    let offset = floor(uv / vec2(0.3f));
    let age = fract(sin(dot(offset, vec2f(23.48f, 85.21f))) * 3871.45f);
    let wear = 1f - smoothstep(0.029f, 0.126f, abs(tile.x - 0.516f));
    (*polish) = dome * detail;
    let dirt = clamp((chip - 0.493f) * 0.98f, -0.212f, 0.212f);
    var value = 0.788f + 0.129f * age + 0.089f * wear + dirt * 0.721f;
    value *= 1f - 0.524f * (domeFoot - dome) * detail;
    (*tint) = mix(vec3f(1f, 0.851f, 0.721f), vec3f(1.118f, 0.996f, 0.917f), vec3(*polish)) * value;
    (*tint) = mix(*tint, vec3f(0.204f, 0.223f, 0.388f), vec3(joint * detail));
    (*lift) = (dome * 0.005f - joint * 0.00118f + dirt * 0.00091f) * detail;
}
`

export const jnHash=`
fn jnHash(p: vec2f) -> f32 {
    var a = fract(p.xyx * vec3f(0.1733f, 0.2497f, 0.4191f));
    a += vec3(dot(a, a.yzx + vec3(19.2837f)));
    return fract((a.x + a.y) * a.z);
}
`

export const jnGrain=`
fn jnGrain(p: vec2f) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let u = f * f * (vec2(3f) - f * 2f);
    let jnHashResult = jnHash(i);
    let jnHashResult2 = jnHash(i + vec2f(1f, 0f));
    let jnHashResult3 = jnHash(i + vec2f(0f, 1f));
    let jnHashResult4 = jnHash(i + vec2f(1f));
    return mix(mix(jnHashResult, jnHashResult2, u.x), mix(jnHashResult3, jnHashResult4, u.x), u.y);
}
`

export const jointCoverage=`
fn jointCoverage(d: f32, halfJoint: f32, radius: f32) -> f32 {
    let lengthM = min(d + radius, halfJoint) - max(d - radius, -halfJoint);
    return max(0f, lengthM) / (2f * radius);
}
`

export const clayGrain=`
fn clayGrain(index: vec2f) -> vec3f {
    var x = fract(index.yxy * vec3f(0.0871f, 0.1803f, 0.2297f));
    x += vec3(dot(x, x.yzx + vec3(19.641f)));
    return fract((x.xxy + x.yzz) * x.zyx);
}
`

export const metalLobe=`
fn metalLobe(nh: f32, nl: f32, nv: f32, slope: f32) -> f32 {
    let aa = slope * slope;
    let q = nh * nh * (aa - 1f) + 1f;
    let ggx = 0.31831f * aa / (q * q);
    let light = nv * sqrt(nl * nl * (1f - aa) + aa);
    let viewer = nl * sqrt(nv * nv * (1f - aa) + aa);
    return min(17f, ggx * 0.5f * nl / max(0.0003f, light + viewer));
}
`

export const sheetKey=`
fn sheetKey(q: vec2f) -> f32 {
    var h = fract(q.xyx * vec3f(0.10729f, 0.10961f, 0.12113f));
    h += vec3(dot(h, h.zxy + vec3(33.33f)));
    return fract((h.x + h.y) * h.z);
}
`

export const sheetNoise=`
fn sheetNoise(q: vec2f) -> f32 {
    let a = floor(q);
    var d = fract(q);
    d = d * d * (vec2(3f) - d * 2f);
    let sheetKeyResult = sheetKey(a);
    let sheetKeyResult2 = sheetKey(a + vec2f(1f, 0f));
    let sheetKeyResult3 = sheetKey(a + vec2f(0f, 1f));
    let sheetKeyResult4 = sheetKey(a + vec2(1f));
    return mix(mix(sheetKeyResult, sheetKeyResult2, d.x), mix(sheetKeyResult3, sheetKeyResult4, d.x), d.y);
}
`

export const enamelGlint=`
fn enamelGlint(
    n: vec3f,
    eye: vec3f,
    tint: vec3f,
    q: vec2f,
    seam: f32,
    sheen: f32,
    visibility: f32,
    skyAmount: f32,
) -> vec3f {
    if (scene.weatherMode < 0.5f || scene.nightLevel > 0.968f) {
        return vec3f(0f);
    }
    let nv = max(0.016f, dot(eye, n));
    let nl = max(0f, dot(n, scene.sunVector));
    let h = normalize(eye + scene.sunVector + vec3f(0.00001f));
    let nh = max(0f, dot(n, h));
    let hv = max(0f, dot(eye, h));
    let bright = dot(tint, vec3f(0.225f, 0.68f, 0.095f));
    let lightMetal = smoothstep(0.052f, 0.47f, bright);
    let age = sheetNoise(q * vec2f(0.093f, 0.171f) + vec2(bright * 24.1f));
    let wet = clamp(scene.wetness, 0f, 1f);
    let iron = sheen * (0.639f + 0.37f * lightMetal);
    let edge = min(0.931f, seam * (1.183f + 0.77f * age));
    var slope = mix(0.371f, 0.174f, iron) + 0.092f * (age - 0.5f);
    slope *= 1f - 0.354f * wet;
    let broad = metalLobe(nh, nl, nv, slope);
    let satin = metalLobe(nh, nl, nv, max(0.066f, slope * 0.359f));
    let reflected = 0.06f + 0.049f * lightMetal + 0.804f * fresnelPower(hv);
    let hot = reflected * mix(broad, satin, 0.181f + edge * 0.641f);
    var sun = discEnergy() * visibility * hot * mix(2.46f, 4.8f, scene.twilightResponse);
    let ray = reflect(-eye, n);
    let nearSun = max(0f, dot(ray, scene.sunVector));
    let low = scene.twilightResponse * smoothstep(0.234f, 0.879f, n.y);
    let grazing = fresnelPower(nv);
    let curl = exp2((nearSun - 1f) * 6.3f);
    let face = smoothstep(-0.157f, 0.097f, dot(n, scene.sunVector));
    let fold = (0.137f + edge * 0.873f + 0.293f * age) * (0.877f + 0.287f * lightMetal);
    sun += discEnergy() * visibility * curl * low * fold * (0.557f + 2.19f * face + 1.69f * grazing);
    let hem = low * clamp(0.447f + 0.81f * fold + 0.453f * grazing, 0f, 1f);
    let coast = smoothstep(-0.214f, 0.204f, ray.y);
    var source = ray;
    source.y += hem * max(0f, 0.096f - ray.y);
    var sky = min(vec3f(4.92f), exteriorSky(source, mix(3.31f, 5.13f, slope)));
    var reflection = (0.039f + 0.231f * grazing + 0.106f * edge) * mix(0.431f, 1f, coast);
    reflection += hem * (0.041f + 0.152f * grazing + 0.161f * edge + 0.083f * lightMetal);
    reflection *= 0.473f + 0.612f * age + 0.287f * wet;
    sky *= reflection * skyAmount * (0.426f + 0.987f * scene.twilightResponse);
    return (sun + sky) * mix(0.241f, 1f, iron);
}
`

export const sheetJoin=`
fn sheetJoin(at: f32, size: f32, pixel: f32) -> f32 {
    let e = vec2(at) + vec2f(-pixel, pixel) * 0.5f;
    let m = floor(e) * size + min(fract(e), vec2(size));
    return clamp((m.y - m.x) / pixel, 0f, 1f);
}
`

export const photoOffset=`
fn photoOffset(p: vec2f, paint: vec3f, origin: vec4f, extent: vec4f, tint: vec4f) -> vec2f {
    let delta = paint - tint.xyz;
    if (dot(delta, delta) > 0.000096f) {
        return vec2f(0f);
    }
    let d = p - origin.xy;
    let q = abs(vec2f(dot(extent.xy, d), dot(vec2f(-extent.y, extent.x), d))) - extent.zw;
    return origin.zw * (1f - smoothstep(3.8f, 12.8f, max(q.x, q.y)));
}
`

export const roofOffset=`
fn roofOffset(p: vec2f, paint: vec3f) -> vec2f {
    var shift = photoOffset(p, paint, scene.roofVents[0], scene.roofVents[1i], scene.roofVents[2i]);
    if (scene.roofClusters > 1i) {
        shift += photoOffset(p, paint, scene.roofVents[3i], scene.roofVents[4i], scene.roofVents[5i]);
    }
    if (scene.roofClusters > 2i) {
        shift += photoOffset(p, paint, scene.roofVents[6i], scene.roofVents[7i], scene.roofVents[8i]);
    }
    if (scene.roofClusters > 3i) {
        shift += photoOffset(p, paint, scene.roofVents[9i], scene.roofVents[10i], scene.roofVents[11i]);
    }
    return shift;
}
`

export const aerialRoof=`
fn aerialRoof(p: vec2f, paint: vec3f, distanceM: f32) -> vec3f {
    var adjustedP_5 = p;
    let luma = dot(paint, vec3f(0.225f, 0.68f, 0.095f));
    let dx = dpdx(adjustedP_5);
    let dy = dpdy(adjustedP_5);
    let stepM = scene.roofPage.z / 1200f;
    if (scene.roofClusters > 0i && distanceM < 1120f) {
        adjustedP_5 -= roofOffset(adjustedP_5 - scene.roofPage.xy, paint) * (1f - smoothstep(746f, 1120f,
                distanceM));
    }
    let borderChoice = (adjustedP_5 - scene.roofPage.xy) / vec2(1200f);
    let border = min(borderChoice, vec2(1f) - borderChoice);
    var visible = smoothstep(-0.0001f, 0.005f, min(border.x, border.y));
    let low = min(length(dx), length(dy));
    let high = max(length(dx), length(dy));
    visible *= 1f - smoothstep(2.1f, 6.8f, max(low, high * 0.263f));
    if (scene.roofPage.z <= 0f || visible <= 0f) {
        return vec3f(1f);
    }
    let uv = (borderChoice - vec2(0.5f)) * scene.roofPage.z + vec2(0.5f);
    let texels = f32(vec2i(textureDimensions(roofSurveyMap, 0i)).x) * stepM;
    let value = textureSampleGrad(roofSurveyMap, roofSurveySampler, uv, dx * stepM, dy * stepM).xyz;
    let veil = textureSampleLevel(roofSurveyMap, roofSurveySampler, uv, log2(5.7f * texels)).xyz;
    let blur = textureSampleLevel(roofSurveyMap, roofSurveySampler, uv, log2(1.64f * texels)).xyz;
    let point = dot(vec3f(0.225f, 0.68f, 0.095f), value);
    let mean = dot(vec3f(0.225f, 0.68f, 0.095f), veil);
    let localMean = dot(vec3f(0.225f, 0.68f, 0.095f), blur);
    let leaf = ((value.y - value.x) * 0.71f + (value.y - value.z) * 0.63f) / (point + 0.049f);
    let clear = (1f - smoothstep(0.057f, 0.196f, leaf)) * smoothstep(0.023f, 0.103f, point);
    let sunlit = smoothstep(0.127f, 0.562f, (point + 0.009f) / (luma * 1.29f + 0.061f));
    let backing = clamp((mean + 0.062f) / (luma * 1.27f + 0.087f), 0.711f, 1.219f);
    let relief = clamp((point + 0.033f) / (localMean + 0.033f) - 1f, -0.479f, 0.428f);
    let swatch = clamp((localMean + 0.043f) / (mean + 0.043f) - 1f, -0.475f, 0.483f);
    let detail = 1f - smoothstep(0.72f, 2.51f, max(low, 0.327f * high));
    let influence = 0.423f + 0.577f * smoothstep(37f, 141f, distanceM);
    var ratio = 1f + detail * influence * (relief * 1.461f + swatch * 0.648f);
    ratio = mix(0.937f, clamp(ratio, 0.396f, 1.537f), clear * sunlit);
    let dye = clamp((value + vec3(0.03f)) / vec3(point + 0.03f), vec3(0.641f), vec3(1.371f));
    var tone = mix(vec3f(1f), dye, vec3(clear * sunlit * 0.519f));
    tone *= ratio * (0.727f + 0.273f * backing);
    return mix(vec3f(1f), tone, vec3(visible));
}
`

export const roofPosition=`
fn roofPosition(p: vec2f) -> vec2f {
    return mat2x2f(vec2f(0.9240774f, -0.38220546f), vec2f(0.38220546f, 0.9240774f)) * p + vec2f(-199.74371f,
        -67.51509f);
}
`

export const roofFinish=`
fn roofFinish(base: vec3f, place: vec2f, q: vec2f, tiles: bool) -> vec3f {
    var adjustedBase_2 = base;
    let p = roofPosition(place);
    let px = clamp(fwidth(q), vec2(0.0003f), vec2(16f));
    let distanceM = length(scene.cameraPosition.xz - place);
    let luma = dot(adjustedBase_2, vec3f(0.225f, 0.68f, 0.095f));
    let useJoint = 1f - smoothstep(0.29f, 1.55f, px.x);
    let closeUp = 1f - smoothstep(0.038f, 0.167f, max(px.x, px.y));
    let key = sheetKey(floor(adjustedBase_2.xy * 277f + vec2(adjustedBase_2.z * 482f)));
    let worn = sheetNoise(p * 0.0826f + vec2(key * 41.345f));
    let section = sheetNoise(q * vec2f(0.417f, 0.16f) + vec2(key * 73.74f));
    let pitch = sheetNoise(vec2f(floor(q.x / 0.762f), q.y * 0.16f));
    var age = 0.897f + 0.282f * (worn - 0.5f) + 0.188f * (section - 0.5f);
    if (!tiles) {
        let panel = sheetJoin(q.x / 0.762f, 0.046f, px.x / 0.762f);
        let lap = sheetJoin(q.y / 7.196f, 0.022f, px.y / 7.196f);
        let hem = sheetJoin(q.y / 7.196f + 0.022f, 0.01f, px.y / 7.196f);
        let seam = sheetJoin(q.x / 4.572f, 0.013f, px.x / 4.572f);
        let sheet = sheetKey(vec2f(floor(q.x / 0.762f), key * 9f));
        age += useJoint * (0.217f * (sheet - 0.5f) + 0.129f * (pitch - 0.5f) - (0.441f - 0.198f * closeUp)
            * panel);
        age += (1f - 0.28f * closeUp) * (0.155f * hem - 0.292f * lap - 0.209f * seam);
        if (closeUp > 0f) {
            let run = sheetNoise(q * vec2f(16.17f, 0.475f));
            let oxidized = sheetNoise(q * vec2f(75.14f, 3.259f));
            let screw = sheetJoin(q.x / 0.2286f, 0.082f, px.x / 0.2286f) * sheetJoin(q.y / 1.171f, 0.016f,
                px.y / 1.171f);
            age += closeUp * (0.162f * (run - 0.5f) + 0.104f * (oxidized - 0.5f) - 0.363f * screw);
            adjustedBase_2 = mix(adjustedBase_2, vec3f(0.203f, 0.085f, 0.036f) * (0.471f + luma),
                vec3(closeUp * 0.28f * smoothstep(1.21f, 1.54f, run + 0.614f * oxidized
                        + 0.447f * (worn - 0.5f))));
        }
    } else {
        age += 0.076f * useJoint * (pitch - 0.5f);
    }
    let reflectance = 0.552f / (1f + 2.07f * luma);
    let variation = mix(vec3f(1.039f, 0.991f, 0.953f), vec3f(0.93f, 0.986f, 1.053f), vec3(key));
    let film = aerialRoof(p, adjustedBase_2, distanceM);
    adjustedBase_2 = max(vec3f(0.009f), mix(vec3(luma), adjustedBase_2, vec3(1.149f)));
    return adjustedBase_2 * reflectance * age * variation * film;
}
`

export const clockNeedle=`
fn clockNeedle(p: vec2f, phase: f32, extent: f32, width: f32) -> f32 {
    let d = vec2f(sin(phase), cos(phase));
    let t = dot(d, p);
    let a = abs(dot(p, vec2f(d.y, -d.x)));
    let spear = max(0f, 1f - abs(t / extent - 0.683f) * 5.3f);
    let shaft = width * (1f - 0.516f * clamp(t / extent, 0f, 1f) + 0.914f * spear);
    return max(a - shaft, max(-t - 0.136f, t - extent));
}
`

export const opalClock=`
fn opalClock(p: vec2f, light: vec3f) -> vec3f {
    let time = scene.localHours * 6.2831855f;
    let minute = clockNeedle(p, time, 0.867f, 0.032f);
    let hour = clockNeedle(p, time / 12f, 0.574f, 0.048f);
    let r = length(p);
    let px = max(0.0015f, 0.457f * length(fwidth(p)));
    let a = atan2(p.x, p.y + 0.00001f) / 6.2831855f;
    let phi = (fract(a * 12f + 0.5f) - 0.5f) * 6.2831855f / 12f;
    let dial = vec2f(abs(sin(phi)), cos(phi)) * r;
    var stroke = min(min(min(minute, hour), r - 0.081f), abs(r - 0.549f) - 0.017f);
    let marker = max(dial.x - 0.019f, max(0.542f - dial.y, dial.y - 0.931f));
    let diamond = dial.x * 0.931f + abs(dial.y - 0.724f) * 0.64f - 0.061f;
    stroke = min(min(stroke, marker), diamond);
    let tick = abs(fract(a * 60f + 0.5f) - 0.5f) * 0.093f;
    let bar = abs(r - 0.896f) - 0.055f;
    stroke = min(stroke, max(tick - 0.012f, bar));
    stroke = min(stroke, min(abs(r - 0.852f) - 0.012f, select(0.019f, -0.018f, r > 0.956f)));
    var coverage = 1f - smoothstep(-px, px, stroke);
    let rods = 0.161f + 0.219f * smoothstep(0.777f, 1f, r);
    coverage = mix(coverage, rods, smoothstep(0.041f, 0.163f, px));
    let opal = light * vec3f(0.864f, 0.926f, 0.994f) + luminous(vec3f(0.398f, 0.53f, 0.676f));
    let face = mix(opal, light * vec3f(0.021f, 0.024f, 0.032f), vec3(coverage));
    return mix(face, light * 0.122f, vec3(smoothstep(0.967f - px, 1f + px, r)));
}
`

export const rockRandom=`
fn rockRandom(position: vec2f) -> f32 {
    var p = fract(position.xyx * vec3f(0.1191f, 0.113f, 0.0973f));
    p += vec3(dot(p, p.yzx + vec3(33.33f)));
    return fract((p.x + p.y) * p.z);
}
`

export const stoneNoise=`
fn stoneNoise(pt: vec2f) -> f32 {
    let f = fract(pt);
    let v = f * f * (vec2(3f) - f * 2f);
    let i = floor(pt);
    let rockRandomResult = rockRandom(i);
    let rockRandomResult2 = rockRandom(i + vec2f(1f, 0f));
    let rockRandomResult3 = rockRandom(i + vec2f(0f, 1f));
    let rockRandomResult4 = rockRandom(i + vec2(1f));
    return mix(mix(rockRandomResult, rockRandomResult2, v.x), mix(rockRandomResult3, rockRandomResult4, v.x),
        v.y);
}
`

export const libLine=`
fn libLine(k: f32, width: f32, aa: f32) -> f32 {
    return 1f - smoothstep(width - aa, width + aa, abs(k));
}
`

export const libHash=`
fn libHash(p: vec2f) -> f32 {
    var q = fract(p.xyx * vec3f(0.1371f, 0.1123f, 0.1487f));
    q += vec3(dot(q, q.yzx + vec3(17.174f)));
    return fract((q.x + q.y) * q.z);
}
`

export const relief=`
fn relief(p: vec2f) -> f32 {
    return 0.912f * sin(4.436f * p.x + 2.65f * p.y + 1.13f * cos(5.715f * p.y - 2.394f * p.x))
        + 0.563f * cos(5.1f * p.y - 3.241f * p.x + 1.422f * sin(4.37f * p.x + 1.512f * p.y))
        + 0.441f * cos(8.34f * p.y + 6.781f * p.x + 1.712f * sin(3.142f * p.y)) + 0.123f * sin(16.058f * p.y
        - 9.56f * p.x - 2.68f * cos(p.x * 6.3f));
}
`

export const metalGrain=`
fn metalGrain(p: vec2f) -> f32 {
    var q = fract(p.xyx * vec3f(0.11451f, 0.11823f, 0.10646f));
    q += vec3(dot(q, q.yzx + vec3(16.936f)));
    return fract((q.x + q.y) * q.z);
}
`

export const brushed=`
fn brushed(p: vec2f) -> f32 {
    let a = floor(p);
    var u = fract(p);
    u = u * u * (vec2(3f) - u * 2f);
    let metalGrainResult = metalGrain(a);
    let metalGrainResult2 = metalGrain(a + vec2f(1f, 0f));
    let metalGrainResult3 = metalGrain(a + vec2f(0f, 1f));
    let metalGrainResult4 = metalGrain(a + vec2f(1f));
    return mix(mix(metalGrainResult, metalGrainResult2, u.x), mix(metalGrainResult3, metalGrainResult4, u.x), u.y)
        - 0.5f;
}
`

export const paintKey=`
fn paintKey(cell: vec2f) -> f32 {
    var p = fract(cell.xyx * vec3f(0.1783f, 0.1027f, 0.1739f));
    p += vec3(dot(p, p.yzx + vec3(11.123f)));
    return fract((p.x + p.y) * p.z);
}
`

export const paintStain=`
fn paintStain(p: vec2f) -> f32 {
    let a = floor(p);
    var f = fract(p);
    f = f * f * (vec2(3f) - f * 2f);
    let paintKeyResult = paintKey(a);
    let paintKeyResult2 = paintKey(a + vec2f(1f, 0f));
    let paintKeyResult3 = paintKey(a + vec2f(0f, 1f));
    let paintKeyResult4 = paintKey(a + vec2(1f));
    return mix(mix(paintKeyResult, paintKeyResult2, f.x), mix(paintKeyResult3, paintKeyResult4, f.x), f.y);
}
`

export const glennBar=`
fn glennBar(d: f32, halfWidth: f32, px: f32) -> f32 {
    return 1f - smoothstep(halfWidth - px, halfWidth + px, abs(d));
}
`

export const glennArea=`
fn glennArea(x: f32, f: f32) -> f32 {
    return f * floor(x) + min(f, fract(x));
}
`

export const melvilleLight=`
fn melvilleLight(p: vec3f, n: vec3f, incident: vec3f) -> vec3f {
    let x = abs(p.x - -17.102f);
    let side = mix(6.358f, 8.496f, smoothstep(-2.771f, -2.435f, p.z));
    let lip = smoothstep(2.472f, 4.764f, p.z);
    var mask = 1f - smoothstep(side - 0.016f, side + 0.179f + lip * 1.796f, x);
    mask *= smoothstep(-8.937f, -8.621f, p.z) * (1f - smoothstep(3.603f, 7.814f, p.z));
    mask *= smoothstep(12.414f, 12.776f, p.y) * (1f - smoothstep(16.24f, 16.408f, p.y));
    if (mask < 0.001f) {
        return vec3f(0f);
    }
    let reflected = reflect(incident, n);
    let fittingRowResult = fittingRow(1.667f - p.z, 16.213f - p.y, vec3f(-24.519f, -21.342f, -17.102f)
        - vec3(p.x), n.zyx, reflected.zyx, 0.147f, 3i);
    let fittingRowResult2 = fittingRow(1.667f - p.z, 16.213f - p.y, vec3f(-12.862f, -9.689f, -9.689f) - vec3(p.x),
        n.zyx, reflected.zyx, 0.147f, 2i);
    let fittingRowResult3 = fittingRow(-1.396f - p.z, 16.213f - p.y, vec3f(-24.519f, -21.342f, -17.102f)
        - vec3(p.x), n.zyx, reflected.zyx, 0.147f, 3i);
    let front = fittingRowResult + fittingRowResult2 + fittingRowResult3 + fittingRow(-1.396f - p.z,
        16.213f - p.y, vec3f(-12.862f, -9.689f, -9.689f) - vec3(p.x), n.zyx, reflected.zyx, 0.147f, 2i);
    let fittingRowResult4 = fittingRow(-4.654f - p.z, 16.213f - p.y, vec3f(-21.342f, -17.102f, -12.862f)
        - vec3(p.x), n.zyx, reflected.zyx, 0.147f, 3i);
    let rear = fittingRowResult4 + fittingRow(-7.231f - p.z, 16.213f - p.y, vec3f(-21.342f, -17.102f, -12.862f)
        - vec3(p.x), n.zyx, reflected.zyx, 0.147f, 3i);
    let room = 1f - smoothstep(-4.217f, -1.684f, p.z);
    let bounce = 0.081f + 0.097f * room + 0.062f * max(0f, -n.y);
    let white = vec3f(1f, 0.96f, 0.883f);
    let warm = vec3f(1f, 0.936f, 0.819f);
    let body = mix(white, warm, vec3(room)) * bounce * (1f - lip);
    let direct = white * (0.862f * front.x + 0.19f * front.y) + warm * (1.036f * rear.x + 0.237f * rear.y);
    return (body + min(vec3f(0.62f), direct)) * mask;
}
`

export const hallBox=`
fn hallBox(p: vec2f, halfSize: vec2f) -> f32 {
    let d = abs(p) - halfSize;
    return length(max(vec2f(0f), d)) + min(max(d.x, d.y), 0f);
}
`

export const floorContact=`
fn floorContact(p: vec2f) -> f32 {
    let seat = p + vec2f(17.0965f, 3.671f);
    let x = abs(seat.x);
    let d = hallBox(vec2f(x - 4.107f, seat.y), vec2f(1.291f, 0.315f));
    let chairs = hallBox(p - vec2f(-18.704f, -7.797f), vec2f(1.747f, 0.31f));
    let wall = min(p.y + 8.619f, 6.352f - abs(p.x + 17.103f));
    let kiosk = hallBox(vec2f(x - 5.102f, p.y + 6.953f), vec2f(1.213f, 1.791f));
    let post = hallBox(vec2f(abs(x - 4.242f) - 2.116f, p.y + 2.48f), vec2f(0.166f));
    let join = min(post, min(kiosk, wall));
    let seatValue = seat.x + 8.214f;
    let left = seatValue - floor(seatValue / 8.214f) * 8.214f - 4.107f;
    let foot = min(length(vec2f(left + 0.29f, p.y + 2.391f)) - 0.242f, length(vec2f(left - 0.401f, p.y + 1.954f))
        - 0.186f);
    let frame = 1f - 0.48f * exp(-13.1f * max(0f, join)) - 0.09f * exp(-3.19f * max(0f, join));
    let soft = 1f - 0.761f * exp(-5.133f * max(0f, min(d, chairs)));
    return frame * soft * (1f - 0.678f * exp(-12.206f * max(0f, foot)));
}
`

export const hallBand=`
fn hallBand(x: f32, interval: f32, radius: f32) -> f32 {
    let edge = abs(fract(x / interval + 0.5f) - 0.5f) * interval;
    let px = clamp(0.52f * fwidth(x), 0.00014f, 0.63f);
    return (1f - smoothstep(radius - px, radius + px, edge)) * min(1f, radius / px);
}
`

export const hallHash=`
fn hallHash(p: vec2f) -> f32 {
    var h = fract(p.xyx * vec3f(0.1099f, 0.1077f, 0.1073f));
    h += vec3(dot(h, h.zyx + vec3(31.179f)));
    return fract(h.x * (h.y + h.z));
}
`

export const roomAxis=`
fn roomAxis(v: vec3f) -> vec3f {
    return vec3f(dot(v.xz, vec2f(0.81829506f, 0.57479835f)), v.y, dot(v.xz, vec2f(-0.57479835f, 0.81829506f)));
}
`

export const stationLuminaire=`
fn stationLuminaire(L: vec3f, N: vec3f, E: vec3f, colour: vec3f, size: f32, gloss: f32) -> vec3f {
    let r2_ = max(dot(L, L), 0.008f);
    let dir = L * inverseSqrt(r2_);
    let front = max(dot(N, dir), 0f);
    let halfAngle = max(dot(N, normalize(dir + E + vec3f(0.0001f))), 0f);
    let mirror = pow(halfAngle, gloss) * (0.083f + 0.023f * gloss);
    return colour * (0.047f + front + mirror * 0.31f) / vec3(size + r2_);
}
`

export const suspendedLight=`
fn suspendedLight(p: vec3f, n: vec3f, eye: vec3f, z: f32, y: f32, spacing: f32, radiance: vec3f) -> vec3f {
    let x = (fract(p.x / spacing + 0.5f) - 0.5f) * spacing;
    let offset = vec3f(-x, y - p.y, z - p.z);
    return stationLuminaire(offset, n, eye, radiance, 4.65f, 25f);
}
`

export const localAxes=`
fn localAxes(v: vec3f, t: vec2f) -> vec3f {
    return vec3f(dot(v.xz, t), v.y, dot(v.xz, vec2f(-t.y, t.x)));
}
`

export const stationShade=`
fn stationShade(P: vec3f, N: vec3f, E: vec3f, albedo: vec3f) -> vec3f {
    var stationOrigin = vec3f(0f);
    var travelAxis = vec2f(1f, 0f);
    var pitch = 0f;
    var hall = 0i;
    if (abs(P.x - 4372.27f) < 180f && abs(P.z - 18638.36f) < 95f) {
        stationOrigin = vec3f(4372.2705f, -33.432953f, 18638.367f);
        travelAxis = vec2f(0.9995977f, 0.028362f);
        pitch = 0.010483f;
        hall = 5i;
    } else {
        if (abs(P.x - 3069f) < 56f && abs(P.z - 441f) < 44f) {
            stationOrigin = vec3f(2948.5056f, -49.097233f, 354.59805f);
            travelAxis = vec2f(0.9380094f, 0.3466098f);
            pitch = -0.0049207f;
            hall = 6i;
        } else {
            if (P.x > 1950f && P.x < 2545f && P.z < -219f && P.z > -574f && P.y < -27f) {
                stationOrigin = vec3f(2266.5679f, -62.292f, -422.71063f);
                travelAxis = vec2f(0.7477628f, 0.6639659f);
                pitch = 0f;
                hall = 1i;
            } else {
                if (P.x > 1395f && P.x < 1710f && P.z > -254f && P.z < 16f && P.y < -30f) {
                    stationOrigin = vec3f(1551.5405f, -45.415f, -125.33003f);
                    travelAxis = vec2f(-0.6839552f, 0.729524f);
                    pitch = 0.0047047f;
                    hall = 2i;
                } else {
                    if (P.x > 721f && P.x < 954f && P.z > 430f && P.z < 726f && P.y < -7f) {
                        stationOrigin = vec3f(832.47235f, -23.565165f, 567.8643f);
                        travelAxis = vec2f(-0.3740875f, 0.9273934f);
                        pitch = 0.0080579f;
                        hall = 3i;
                        if (localAxes(P - stationOrigin, travelAxis).z < -18.5f) {
                            stationOrigin = vec3f(866.82513f, -23.58208f, 583.17126f);
                            travelAxis = vec2f(-0.3669967f, 0.9302222f);
                            pitch = 0.0079923f;
                            hall = 4i;
                        }
                    }
                }
            }
        }
    }
    var p = localAxes(P - stationOrigin, travelAxis);
    p.y -= pitch * p.x;
    let n = localAxes(N, travelAxis);
    let eye = localAxes(E, travelAxis);
    var lux = vec3f(0.058f, 0.066f, 0.073f) + vec3f(0.067f, 0.061f, 0.054f) * max(n.y, 0f);
    if (hall == 1i && p.x < -99.1f) {
        let under = select(14.17f, 18.544f, p.x < -132f);
        let skylight = vec3f(0f, under - p.y, 9.824f - p.z);
        lux += vec3f(0.193f, 0.178f, 0.151f);
        lux += stationLuminaire(skylight, n, eye, vec3f(19.43f, 22.27f, 25.16f), 7.774f, 22f);
        lux += suspendedLight(p, n, eye, 1.659f, under, 8.65f, vec3f(12.231f, 11.386f, 10.17f));
        lux += suspendedLight(p, n, eye, 18.43f, under, 8.65f, vec3f(12.231f, 11.386f, 10.17f));
        if (p.y < 8f) {
            lux += vec3f(0.126f, 0.124f, 0.107f);
        }
    } else {
        if (hall == 1i) {
            let x = p.x + 98.066f;
            p.x = x;
            let warm = vec3f(7.33f, 6.36f, 5.073f);
            let cool = vec3f(5.81f, 6.56f, 7.06f);
            lux += vec3f(0.063f, 0.049f, 0.041f);
            lux += suspendedLight(p, n, eye, 6.938f, 4.17f, 5.276f, warm);
            lux += suspendedLight(p, n, eye, 18.07f, 4.17f, 5.276f, warm);
            lux += suspendedLight(p, n, eye, 12.875f, 5.702f, 10.552f, vec3f(8.96f, 7.87f, 6.23f));
            lux += suspendedLight(p, n, eye, select(28.1f, -7.16f, p.z < 10f), 3.6f, 2.638f, cool * 0.482f);
            let rel = (fract(x / 15.828f + 0.5f) - 0.5f) * 15.828f;
            let blue = vec3f(0.083f, 0.79f, 4.118f);
            lux += stationLuminaire(vec3f(-rel, 3.73f - p.y, 12.88f - p.z), n, eye, blue, 3.97f, 41f);
            let border = min(p.z + 8.31f, 29.22f - p.z);
            lux *= 1f - 0.71f * smoothstep(199f, 259f, x);
            lux *= mix(0.44f, 1f, smoothstep(-0.066f, 1.71f, border));
        } else {
            if (hall == 2i) {
                let along = p.x + 94.55f;
                p.x = along;
                lux += vec3f(0.119f, 0.107f, 0.098f);
                lux += suspendedLight(p, n, eye, 0f, 6.39f, 5.7f, vec3f(5.72f, 5.85f, 5.738f));
                var side = -1f;
                loop {
                    if (side < 1.1f) {
                        let gap = vec3f(0f, 5.13f - p.y, 2.24f * side - p.z);
                        lux += stationLuminaire(gap, n, eye, vec3f(5.17f, 4.94f, 4.33f), 3.187f, 28f);
                        continue;
                    } else {
                        break;
                    }
                    continuing {
                        side += 2f;
                    }
                }
                lux *= mix(1f, 0.309f, smoothstep(172f, 208f, along));
            } else {
                if (hall == 6i) {
                    let lounge = vec3f(p.x - 141.38f, p.y + 1.192f + pitch * p.x, p.z - 26.94f);
                    lux += vec3f(0.203f, 0.166f, 0.129f);
                    lux += suspendedLight(lounge, n, eye, -4.63f, 2.928f, 3.431f, vec3f(6.7f, 5.81f, 4.91f));
                    lux += suspendedLight(lounge, n, eye, 4.42f, 3.14f, 3.175f, vec3f(9.26f, 7.81f, 5.87f));
                } else {
                    if (hall == 5i) {
                        let floorY = p.y + pitch * p.x - 1.017f;
                        let inLobby = smoothstep(3.06f, 6.094f, floorY);
                        lux += vec3f(0.158f, 0.155f, 0.156f);
                        if (p.x < 89f) {
                            let suspendedLightResult10 = suspendedLight(p, n, eye, select(11.559f, 0.724f,
                                    p.z < 6.1f), 3.324f, 3.934f, vec3f(6.9f, 6.84f, 6.54f));
                            lux += suspendedLightResult10;
                            let head = smoothstep(82f, 89f, p.x);
                            lux += vec3f(0.112f, 0.132f, 0.155f) * (1f - smoothstep(43f, 63f, p.x));
                            lux += vec3f(0.084f, 0.081f, 0.069f) * head;
                        } else {
                            let zChoice = vec3f(p.x - 99.016f, floorY, p.z - 4.164f);
                            let z = floor(zChoice.z / 3.351f + 0.5f) * 3.351f;
                            lux += suspendedLight(zChoice, n, eye, z, 4.929f, 2.571f, vec3f(7.66f, 6.49f, 5.28f))
                                * (1f - inLobby);
                            lux += suspendedLight(zChoice, n, eye, z, 10.51f, 2.733f, vec3f(5.611f, 4.252f,
                                    3.299f)) * inLobby;
                            lux += vec3f(0.158f, 0.139f, 0.113f) * inLobby;
                        }
                    } else {
                        if (hall >= 3i) {
                            let z2 = p.z - select(-3.37f, 1.72f, hall == 3i) + p.x * select(0.014f, 0.0078f,
                                hall == 3i);
                            lux += vec3f(0.103f, 0.082f, 0.071f);
                            var side2 = -1f;
                            loop {
                                if (side2 < 1.1f) {
                                    let gap2 = vec3f(0f, 5.179f - p.y, side2 * 2.636f - z2);
                                    lux += stationLuminaire(gap2, n, eye, vec3f(7.04f, 6.41f, 5.59f), 4.817f,
                                        35f);
                                    continue;
                                } else {
                                    break;
                                }
                                continuing {
                                    side2 += 2f;
                                }
                            }
                            let rim = vec3f(0f, 3.18f - p.y, select(4.06f, -4.06f, hall == 3i) - z2);
                            lux += stationLuminaire(rim, n, eye, vec3f(2.624f, 2.42f, 2.134f), 2.664f, 22f);
                            lux *= 1f - 0.64f * smoothstep(83f, 111f, abs(p.x));
                        } else {
                            lux *= 0.753f + 0.322f * sin(P.x * 0.75f + P.z * 0.672f);
                        }
                    }
                }
            }
        }
    }
    if (hall > 0i) {
        let plinth = smoothstep(-0.163f, 0.77f, p.y);
        lux *= mix(0.615f + 0.325f * max(n.y, 0f), 1f, plinth);
        lux *= mix(0.523f, 1f, smoothstep(-0.793f, 0.09f, p.y));
        let soffit = smoothstep(5.24f, 6.825f, p.y) * max(-n.y, 0f);
        lux += vec3f(0.14f, 0.11f, 0.095f) * soffit;
    }
    let sky = vec3f(0.029f, 0.031f, 0.037f);
    let fresnel = pow(1f - clamp(dot(n, eye), 0f, 1f), 3f);
    return albedo * lux + sky * fresnel * 0.224f;
}
`

export const poolStroke=`
fn poolStroke(x: f32, radius: f32, delta: f32) -> f32 {
    let blur = clamp(0.57f * delta, 0.002f, 0.52f);
    return (1f - smoothstep(max(0f, radius - blur), radius + blur, abs(x))) * min(1f, radius / max(0.01f, blur));
}
`

export const lanes=`
fn lanes(p: vec2f, blur: vec2f, pitch: f32, count: f32, span: f32) -> f32 {
    let y = clamp(floor(0.5f + p.y / pitch), 0f, count - 1f) * pitch;
    let cap = abs(p.x) - span;
    let line = poolStroke(p.y - y, 0.124f, blur.y) * (1f - smoothstep(-0.02f, 0.08f + blur.x, cap));
    let bar = poolStroke(cap, 0.097f, blur.x) * poolStroke(p.y - y, 0.486f, blur.y);
    return max(line, bar);
}
`

export const run=`
fn run(u: f32, pitch: f32, size: f32, px: f32) -> f32 {
    let uValue = u + 0.5f * pitch;
    let offset = abs(uValue - floor(uValue / pitch) * pitch - 0.5f * pitch);
    let overlap = max(0f, min(offset + 0.5f * px, 0.5f * size) - max(offset - 0.5f * px, -0.5f * size));
    return mix(overlap / px, size / pitch, smoothstep(0.374f * pitch, 0.961f * pitch, px));
}
`

export const seam=`
fn seam(distanceM: f32, width: f32, px: f32) -> f32 {
    return 1f - smoothstep(width - 0.5f * px, width + 0.5f * px, distanceM);
}
`

export const segmentInset=`
fn segmentInset(p: vec2f, a: vec2f, b: vec2f) -> f32 {
    let d = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0f, 1f));
}
`

export const access=`
fn access(p: vec2f, px: vec2f) -> f32 {
    let aa = max(px.x, px.y);
    let disc = seam(length(p - vec2f(-0.102f, 0.292f)), 0.084f, aa);
    var chair = segmentInset(p, vec2f(-0.104f, 0.174f), vec2f(-0.077f, -0.042f));
    chair = min(chair, segmentInset(p, vec2f(-0.091f, -0.042f), vec2f(0.193f, -0.042f)));
    chair = min(chair, segmentInset(p, vec2f(-0.086f, 0.091f), vec2f(0.11f, 0.091f)));
    chair = min(chair, segmentInset(p, vec2f(0.182f, -0.044f), vec2f(0.277f, -0.239f)));
    chair = min(chair, segmentInset(p, vec2f(0.27f, -0.238f), vec2f(0.344f, -0.219f)));
    let wheel = abs(length(p - vec2f(-0.101f, -0.127f)) - 0.219f);
    let ring = seam(wheel, 0.032f, aa) * (1f - smoothstep(-0.026f, 0.041f, min(p.x + 0.161f, p.y + 0.128f)));
    let seamResult2 = seam(chair, 0.039f, aa);
    return max(disc, max(seamResult2, ring));
}
`

export const arrowLeft=`
fn arrowLeft(p: vec2f, px: vec2f) -> f32 {
    let bar = seam(abs(p.y), 0.089f, px.y) * seam(abs(p.x), 0.283f, px.x);
    let tip = seam(abs(0.31f + p.x - abs(p.y) * 0.366f), 0.028f, max(px.x, px.y * 0.366f));
    return max(bar, tip * seam(abs(p.y), 0.407f, px.y));
}
`

export const notice=`
fn notice(p: vec2f, px: vec2f) -> f32 {
    let q = vec2f(59.4f * p.x + select(25.5f, -2.5f, p.x > 0f), (0.364f - p.y) * 22.1f);
    var text = 0f;
    if (q.x >= 0f && q.x < 23f && q.y >= 0f && q.y < 7f) {
        var glyphChoice: i32;
        if (p.x < 0f) {
            let indexable = array<i32, 7>(8255391i, 4211792i, 4211792i, 7882654i, 4211984i, 4211856i, 4322399i);
            glyphChoice = indexable[i32(q.y)];
        } else {
            let indexable2 = array<i32, 7>(8198111i, 4264196i, 4235524i, 7880964i, 4235524i, 4264196i, 8198084i);
            glyphChoice = indexable2[i32(q.y)];
        }
        let glyph = glyphChoice;
        let pixel = f32((glyph >> bitcast<u32>(22i - i32(q.x))) & 1i);
        text = mix(pixel, 0.394f, smoothstep(0.011f, 0.037f, px.x));
    }
    let edge = seam(abs(abs(p.y) - 0.476f), 0.011f, px.y) + seam(abs(abs(p.x) - 0.482f), 0.008f, px.x);
    let arrow = arrowLeft(vec2f(p.x, (p.y + 0.213f) * 2.97f), px * vec2f(1f, 2.97f));
    return max(text, max(arrow, min(1f, edge)));
}
`

export const exitPanel=`
fn exitPanel(p: vec2f, px: vec2f, paint: vec3f) -> vec3f {
    var adjustedP_4 = p;
    let width = max(px.x, px.y);
    adjustedP_4.x = -adjustedP_4.x;
    let door = seam(abs(adjustedP_4.x - 0.336f), 0.117f, width) * seam(abs(adjustedP_4.y), 0.371f, width);
    let shoulder = vec2f(-0.038f, 0.169f);
    let hip = vec2f(-0.109f, -0.043f);
    var fig = length(adjustedP_4 - vec2f(0.028f, 0.263f)) - 0.022f;
    fig = min(fig, segmentInset(adjustedP_4, shoulder, hip) - 0.019f);
    fig = min(fig, segmentInset(adjustedP_4, shoulder, vec2f(-0.212f, 0.202f)));
    fig = min(fig, segmentInset(adjustedP_4, vec2f(-0.212f, 0.202f), vec2f(-0.298f, 0.082f)));
    fig = min(fig, segmentInset(adjustedP_4, shoulder, vec2f(0.088f, 0.052f)));
    fig = min(fig, segmentInset(adjustedP_4, vec2f(0.088f, 0.052f), vec2f(0.189f, 0.111f)));
    fig = min(fig, segmentInset(adjustedP_4, hip, vec2f(-0.211f, -0.19f)));
    fig = min(fig, segmentInset(adjustedP_4, vec2f(-0.211f, -0.19f), vec2f(-0.36f, -0.151f)));
    fig = min(fig, segmentInset(adjustedP_4, hip, vec2f(0.053f, -0.134f)));
    fig = min(fig, segmentInset(adjustedP_4, vec2f(0.053f, -0.134f), vec2f(0.156f, -0.334f)));
    return mix(vec3f(0.219f, 0.322f, 0.237f), paint * 0.61f, vec3(max(door, seam(fig, 0.046f, width))));
}
`

export const signFace=`
fn signFace(p: vec2f, px: vec2f) -> vec3f {
    let width = max(px.x, px.y);
    let r = length(p);
    let ring = seam(abs(r - 0.418f), 0.034f, width);
    let q = vec2f(p.x + 0.123f, abs(p.y) - 0.098f);
    let eight = abs(length(q) - 0.083f);
    let zero = abs(length(vec2f(p.x - 0.123f, max(0f, abs(p.y) - 0.091f))) - 0.084f);
    let digits = seam(min(eight, zero), 0.021f, width);
    let spot = length(fract((p + vec2(0.003f)) * 67f) - vec2(0.5f));
    let grain = 1f - 0.738f * smoothstep(0.331f, 0.493f, spot) * (1f - smoothstep(0.003f, 0.016f, width));
    let glow = exp(-22f * abs(r - 0.418f));
    return vec3f(0.003f) + vec3f(2.443f, 0.026f, 0.011f) * (ring * grain + 0.083f * glow) + vec3f(2.77f, 2.56f,
        2.364f) * digits * grain;
}
`

export const fittings=`
fn fittings(m: vec2f, px: vec2f, n: vec3f, paint: vec3f, dim: f32) -> vec3f {
    let id = floor(m.y);
    let p = vec2f(m.x, m.y - id - 0.5f);
    if (id == 31f) {
        return signFace(p, px);
    }
    if (id == 32f) {
        return exitPanel(p, px, paint) * dim;
    }
    if (id == 33f) {
        return paint * 1.36f + vec3(0.917f * arrowLeft(p, px));
    }
    if (id == 34f) {
        return paint * 1.743f;
    }
    if (id == 35f) {
        let noticeResult = notice(p, px);
        return mix(paint * 0.636f, vec3f(0.635f), vec3(noticeResult)) * dim;
    }
    if (id == 36f) {
        let accessResult = access(p, px);
        return mix(paint * 0.571f, vec3f(0.688f), vec3(accessResult)) * dim;
    }
    if (id == 37f) {
        let mark = vec2f((p.x - 0.281f) * 3.91f, p.y);
        if (abs(mark.x) < 0.479f && abs(p.y) < 0.433f) {
            return exitPanel(mark, px * vec2f(3.91f, 1f), paint) * dim;
        }
        let scale = vec2f(1.92f, 1f);
        let arrowLeftResult = arrowLeft((p + vec2f(0.179f, 0f)) * scale, px * scale);
        return (paint * 0.852f + vec3(0.589f * arrowLeftResult)) * dim;
    }
    let v = normalize(fragmentIn.boreView);
    let up = scene.viewMatrix[1].xyz;
    let face = abs(dot(n, v));
    let highlight = dot(reflect(-v, n), up);
    let roll = pow(max(0f, 1f - abs(highlight - 0.31f)), 13f);
    let rim = pow(max(0f, 1f - face), 3f);
    let vertical = abs(dot(n, up));
    return paint * dim * (0.174f + 0.05f * vertical + 0.19f * rim + 0.63f * roll);
}
`

export const bore=`
fn bore(paint: vec3f) -> vec3f {
    var m = fragmentIn.boreMetric;
    var band: f32;
    if (m.y > 56f) {
        band = floor((m.y + 8f) / 16f);
    } else {
        band = 0f;
    }
    m.y -= 16f * band;
    let px = max(fwidth(m), vec2f(0.0002f));
    let s = m.x;
    let y = m.y;
    let dim = 1f - 0.327f * scene.nightLevel;
    let surface = cross(dpdx(fragmentIn.boreView), dpdy(fragmentIn.boreView));
    let normal = surface * inverseSqrt(max(dot(surface, surface), 0.000000000000000001f));
    if (y >= 30f) {
        return fittings(m, px, normal, paint, dim);
    }
    let aggregate = textureSample(boreGrainMap, boreGrainSampler, m * 0.254f).y;
    let finish = 0.928f + 0.783f * clamp(aggregate, 0.008f, 0.38f);
    if (y < -0.5f) {
        let id = floor(0.5f - y);
        let x = abs(y + id);
        let casing = 0.022f + 0.019f * seam(abs(x - 0.391f), 0.031f, px.y);
        if (id == 5f) {
            let slot = run(s, 0.472f, 0.043f, px.x);
            let rail = seam(abs(x - 0.374f), 0.044f, px.y);
            return vec3(0.0022f + 0.0094f * slot + 0.017f * rail) * dim * finish;
        }
        var width: f32;
        if (id == 1f) {
            width = 0.197f;
        } else {
            width = select(0.293f, 0.243f, id == 3f);
        }
        var pitch: f32;
        if (id == 2f) {
            pitch = 5.5f;
        } else {
            pitch = select(1.375f, 0.617f, id == 4f);
        }
        var len: f32;
        if (id == 2f) {
            len = 0.427f;
        } else {
            len = select(1.317f, 0.364f, id == 4f);
        }
        let cell = run(s, pitch, len, px.x);
        let lens = seam(x, width, px.y);
        let bloom = exp(-11.9f * abs(x - width));
        var outputM: f32;
        if (id == 1f) {
            outputM = 6.77f;
        } else {
            outputM = select(3.69f, 1.96f, id == 3f);
        }
        let housing = vec3(casing * finish * dim);
        return housing + paint * cell * dim * (outputM * lens + 0.122f * bloom);
    }
    if (y > 6f) {
        let rib = run(s - 0.44f, 3.3f, 0.086f, px.x);
        let cable = run(y - 16f, 0.332f, 0.051f, px.y);
        return paint * dim * finish * (0.077f + 0.125f * exp(-2.16f * abs(y - 16f)) + 0.104f * rib
            - 0.032f * cable);
    }
    let curb = 1f - smoothstep(0.68f, 0.79f, y);
    let upper = smoothstep(3.59f, 3.75f, y) * (1f - smoothstep(0.256f, 0.572f, paint.x));
    let spacing = mix(1.517f, 3.034f, curb);
    let joint = run(s, spacing, 0.016f, px.x);
    let bolt = run(s - 0.105f, 1.517f, 0.054f, px.x) * run(y - 0.189f, 0.816f, 0.052f, px.y);
    let form = run(y - 0.173f, 0.816f, 0.012f, px.y);
    let falloff = 0.69f + 0.31f * smoothstep(0.46f, 1.81f, y);
    let change = 1f - 0.124f * curb - 0.387f * upper;
    let wear = 0.037f * sin(4.141f * s) * (0.48f + 0.52f * upper) + 0.019f * sin(0.733f * s + 0.54f * y);
    var sampleM = finish * falloff * change * (1f + wear - 0.352f * joint - upper * (0.218f * form
            + 0.479f * bolt));
    var reflected = vec3f(0f);
    if (band > 0f) {
        let course = run(y - 0.734f, 1.437f, 0.019f, px.y);
        let pair = run(s - 0.275f, 1.517f, 0.089f, px.x) + run(s + 0.275f, 1.517f, 0.089f, px.x);
        let pocket = min(1f, pair) * run(y - 0.979f, 1.437f, 0.121f, px.y);
        let lip = run(y - 1.023f, 1.437f, 0.027f, px.y) * min(1f, pair);
        sampleM *= 1f - (0.245f * course + 0.188f * pocket + 0.151f * lip) * (1f - curb);
        let sValue = s - 248f + 225f;
        let d = abs(sValue - floor(sValue / 450f) * 450f - 225f);
        let amber = exp(-0.451f * d) * smoothstep(2.4f, 4.6f, y) * (1f - step(2250f, s));
        reflected = vec3f(0.113f, 0.023f, 0.004f) * amber;
        if (band < 6f) {
            var phase: f32;
            if (band == 4f) {
                phase = s - 113f;
            } else {
                phase = (s - 111.55f) * 0.9928f;
            }
            let next = abs(phase - clamp(floor(phase / 150f + 0.5f), 0f, 15f) * 150f);
            reflected += vec3f(0.004f, 0.019f, 0.009f) * exp(-0.172f * max(0f, next - 1.37f)) * (1f - upper);
        }
    }
    let footing = seam(y, 0.094f, px.y);
    let gleam = pow(max(0f, 1f - abs(dot(normalize(fragmentIn.boreView), normal))), 3f);
    let height = 1f - smoothstep(0.13f, 1.381f, abs(y - 2.11f + 0.026f * sin(5.21f * s)));
    let gloss = 0.096f * height * gleam * (1f - joint);
    let diffuse = paint * (0.318f * sampleM) * (1f - 0.731f * footing);
    let marker = run(s - 0.631f, 8.25f, 0.136f, px.x) * seam(abs(y - 0.512f), 0.047f, px.y);
    let line = seam(abs(y - 0.162f), 0.033f, px.y) * (0.26f + 0.524f * gleam);
    return (diffuse + vec3(gloss) + reflected + vec3f(1.134f, 1.063f, 0.842f) * (marker + line)) * dim;
}
`

export const railElbow=`
fn railElbow(height: f32) -> vec2f {
    let d = vec2f(0.918f + height, -0.092f);
    let length2_ = dot(d, d);
    let lower = 1.775696f;
    let upper = 1.867268f;
    let projected = 0.5f + 0.5f * (lower - upper) / length2_;
    let along = sqrt(max(0f, lower / length2_ - projected * projected));
    return d * projected + vec2f(-d.y, d.x) * along;
}
`

export const sweepAngle=`
fn sweepAngle(id: f32) -> f32 {
    let phase = fract(scene.railTime * 0.507f + id * 0.177f);
    return 0.771f * (2f * smoothstep(0.042f, 0.958f, 1f - abs(2f * phase - 1f)) - 1f);
}
`

export const dieselArc=`
fn dieselArc(id: f32) -> f32 {
    return 0.59f * (1f + sweepAngle(id) / 0.771f);
}
`

export const dieselSwing=`
fn dieselSwing(side: f32, id: f32) -> mat2x2f {
    let a = side * dieselArc(id);
    let c = cos(a);
    let s = sin(a);
    return mat2x2f(vec2f(c, s), vec2f(-s, c));
}
`

export const railSwing=`
fn railSwing(mechanism: f32, height: f32) -> mat2x2f {
    var before = vec2f(0.536f, 1.22f);
    var after = railElbow(height);
    if (mechanism == 10f) {
        before = vec2f(0.382f, -1.312f);
        after = vec2f(0.918f + height, -0.092f) - after;
    }
    let c = dot(before, after);
    let s = before.x * after.y - before.y * after.x;
    return mat2x2f(vec2f(c, s), vec2f(-s, c)) * (1f / dot(before, before));
}
`

export const turnHead=`
fn turnHead(p: vec3f, angles: vec2f) -> vec3f {
    var adjustedP = p;
    let c = cos(angles);
    let s = sin(angles);
    let cValue = mat2x2f(vec2f(c.y, s.y), vec2f(-s.y, c.y)) * adjustedP.yz;
    adjustedP.y = cValue.x;
    adjustedP.z = cValue.y;
    let cValue2 = mat2x2f(vec2f(c.x, -s.x), vec2f(s.x, c.x)) * adjustedP.xz;
    adjustedP.x = cValue2.x;
    adjustedP.z = cValue2.y;
    return adjustedP;
}
`

export const trainSpecular=`
fn trainSpecular(n: vec3f, rough: f32) -> vec3f {
    let eye = normalize(fragmentIn.vViewPosition);
    let ray = transformNormalByInverseViewMatrix(reflect(-eye, n), scene.viewMatrix);
    let streetRayResult = streetRay(ray, fragmentIn.vViewPosition, rough * 3f);
    var environment = textureSampleLevel(reflectedStreetMap, reflectedStreetSampler, streetRayResult,
        rough * 3f).xyz;
    if (scene.weatherMode > 0.5f && ray.y > 0.012f && scene.cabinView < 0.5f) {
        let cloud = exteriorSky(ray, rough * 4f);
        environment = mix(environment, cloud, vec3(smoothstep(0.012f, 0.39f, ray.y)));
    }
    return min(vec3f(4.92f), environment);
}
`

export const trainGrain=`
fn trainGrain(tile: vec2f) -> f32 {
    var fractal = fract(tile.xyx * vec3f(0.1031f, 0.103f, 0.0973f));
    fractal += vec3(dot(fractal, fractal.yzx + vec3(33.33f)));
    return fract((fractal.x + fractal.y) * fractal.z);
}
`

export const trainMottle=`
fn trainMottle(p: vec2f) -> f32 {
    let q = floor(p);
    var t = fract(p);
    t *= t * (vec2(3f) - t * 2f);
    let trainGrainResult = trainGrain(q);
    let trainGrainResult2 = trainGrain(q + vec2f(1f, 0f));
    let a = mix(trainGrainResult, trainGrainResult2, t.x);
    let trainGrainResult3 = trainGrain(q + vec2f(0f, 1f));
    let trainGrainResult4 = trainGrain(q + vec2f(1f));
    let b = mix(trainGrainResult3, trainGrainResult4, t.x);
    return mix(a, b, t.y);
}
`

export const loomed=`
fn loomed(p: vec2f) -> f32 {
    let span = max(fwidth(p.x), fwidth(p.y));
    let warp = abs(fract(p.x) - 0.5f);
    let v = abs(fract(p.y + warp) - 0.5f);
    return (0.14f + 0.86f * smoothstep(0.038f, 0.225f, v)) * (1f - smoothstep(0.16f, 0.69f, span))
        + 0.61f * smoothstep(0.16f, 0.69f, span);
}
`

export const amberDots=`
fn amberDots(index: f32, uv: vec2f) -> vec3f {
    let grid = vec2f(512f, 44f);
    let at = vec2f(index - floor(index / 4f) * 4f, floor(index * 0.25f));
    let loc = uv * grid;
    let footprint = max(fwidth(loc.x), fwidth(loc.y));
    let dotUV = loc - floor(loc / vec2(3f)) * 3f - vec2(1.5f);
    let raster = 1f - smoothstep(0.978f, 1.51f, length(dotUV));
    var letters = textureSample(trainSheetMap, trainSheetSampler, (at * grid + loc) / vec2(2048f)).w;
    letters *= mix(0.12f + 1.47f * raster, 1f, smoothstep(0.038f, 1.69f, footprint));
    return vec3f(1.87f, 0.527f, 0.043f) * letters;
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
    let wind = clamp(-dot(N.xz, scene.beadWind) * 0.118f + max(0f, N.y), 0f, 1f);
    let exposed = (0.694f + 0.293f * wind) * (1f - 0.229f * roof);
    let motion = 1f - 0.837f * roof;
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
    var localImage = min(vec3f(2.32f), textureSampleLevel(beadProbeMap, beadProbeSampler, bounce, 1.17f).xyz);
    localImage *= 1f - 0.871f * roof;
    let rim = smoothstep(0.413f, 1f, length(slope));
    let glint = smoothstep(0.191f, 0.871f, -slope.y) * (0.92f - 0.807f * abs(slope.x));
    var lens = *light * (0.861f - 0.361f * rim + 0.423f * glint) + localImage * (0.098f + 0.182f * rim);
    lens += vec3f(0.109f, 0.142f, 0.173f) * glint;
    (*light) = mix(*light, lens, vec3(coverage * 0.886f));
    (*opacity) += coverage * (1f - *opacity) * (0.148f + 0.172f * rim);
}
`

export const vesselRoof=`
fn vesselRoof(point: vec2f, age: f32) -> vec3f {
    var i = 0i;
    loop {
        if (i < 4i) {
            if (i >= scene.rainHulls) {
                break;
            }
            let stern = scene.vesselStern[i];
            let frame = scene.vesselBasis[i];
            let forward = frame.yx * vec2f(1f, -1f);
            let delta = forward * (age * frame.w);
            let p = point + delta - stern.xz;
            let q = vec2f(dot(p, frame.xy), dot(p, forward));
            if (abs(q.x) > frame.z || q.y < -0.6f || q.y > stern.w) {
                continue;
            }
            var address = vec2i(floor((q + vec2f(8f, 1f)) * 10f));
            address.y += i * 400i;
            let surface = textureLoad(rainFleetMap, address, 0i).x;
            if (surface > 0.02f) {
                return vec3f(delta.x, stern.y + surface, delta.y);
            }
            continue;
        } else {
            break;
        }
        continuing {
            i += 1i;
        }
    }
    return vec3f(0f, -10000f, 0f);
}
`

export const glassRainWindscreen=`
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
    let p = fragmentIn.glassPoint.xyz;
    var glassMetres: vec2f;
    if (fragmentIn.glassPoint.w > 0f) {
        glassMetres = vec2f(p.x * sign(p.z), 0.81f * p.y - 0.586f * abs(p.z));
    } else {
        glassMetres = vec2f(-p.z * sign(p.x), 0.978f * p.y - 0.21f * abs(p.x));
    }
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

export const vehicleLens=`
fn vehicleLens(plastic: vec3f, z: f32, state: vec4f) -> vec3f {
    if (state.z < 64f || scene.nightLevel <= 0.184f) {
        return vec3f(0f);
    }
    let power = smoothstep(0.184f, 0.782f, scene.nightLevel);
    var beam: vec3f;
    if (z < 0f) {
        let tail = smoothstep(0.027f, 0.253f, plastic.x - plastic.y);
        beam = vec3f(0.855f, 0.014f, 0.004f) * tail * (0.293f + plastic.x) * select(1f, 2.36f, state.w < 0f);
    } else {
        let led = smoothstep(0.287f, 0.346f, fract(state.z * 0.618033f));
        let lens = smoothstep(0.033f, 0.723f, min(plastic.x, plastic.y));
        beam = mix(vec3f(1f, 0.715f, 0.429f), vec3f(0.927f, 0.953f, 1f), vec3(led)) * lens * (0.334f
            + 2.19f * plastic.y);
    }
    return beam * power / max(scene.sceneGrade, vec3f(0.009f));
}
`

export const scanGrainOutcrop=`
fn scanGrain(uv: vec2f, ray: vec2f, layer: f32, plane: vec3f) -> vec3f {
    var adjustedUv_2 = uv;
    let dx = dpdx(adjustedUv_2);
    let dy = dpdy(adjustedUv_2);
    if (dot(ray, ray) > 0.000000001f) {
        var h = 0.5f;
        var last = 1f;
        var i = 0i;
        loop {
            if (i < 15i) {
                h -= 0.06666667f;
                let uv_2_copyValue = vec3f((adjustedUv_2 + ray * h), 15f);
                let v = textureSampleGrad(normalLayersMap, normalLayersSampler, vec2f(uv_2_copyValue.xy),
                    i32(uv_2_copyValue.z), dx, dy).xyz;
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
        adjustedUv_2 += ray * h;
    }
    let uv_2_copyValue2 = vec3f(adjustedUv_2, layer);
    return textureSampleGrad(normalLayersMap, normalLayersSampler, vec2f(uv_2_copyValue2.xy),
        i32(uv_2_copyValue2.z), dx, dy).xyz;
}
`
