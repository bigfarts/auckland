export const needle=`
fn needle(point: vec2f, angle: f32, lengthM: f32, width: f32) -> f32 {
    let direction = vec2f(sin(angle), cos(angle));
    let x = abs(dot(point, vec2f(direction.y, -direction.x)));
    let y = dot(direction, point);
    let leaf = abs(y - lengthM * 0.72f) / lengthM;
    let shaft = mix(width, width * 0.43f, clamp(y / lengthM, 0f, 1f));
    let extent = max(shaft, width * 1.39f * (1f - leaf * 4.2f));
    return max(max(-y, y - lengthM), x - extent);
}
`

export const lineCover=`
fn lineCover(edge: f32, px: f32) -> f32 {
    return 1f - smoothstep(-px, px, edge);
}
`

export const clockMask=`
fn clockMask(p: vec2f) -> f32 {
    let r = length(p);
    let px = max(0.00135f, 0.537f * length(fwidth(p)));
    let bearing = atan2(p.x, p.y + 0.00001f) / 6.2831855f;
    let d = (fract(bearing * 12f + 0.5f) - 0.5f) * 6.2831855f / 12f;
    let marker = vec2f(abs(sin(d)), cos(d)) * r;
    let spoke = max(marker.x - 0.029f, 0.533f - marker.y);
    let kite = marker.x - 0.096f + 0.715f * abs(marker.y - 0.735f);
    let tick = (abs(fract(bearing * 60f + 0.5f) - 0.5f) - 0.129f) * 0.101f;
    let rim = min(abs(r - 0.537f) - 0.025f, abs(r - 0.876f) - 0.02f);
    var metal = min(min(spoke, kite), min(rim, max(0.871f - r, tick)));
    metal = min(metal, 0.964f - r);
    var ink = lineCover(metal, px);
    ink = mix(ink, 0.312f, smoothstep(0.049f, 0.126f, px));
    let hour = needle(p, 6.2831855f * scene.localHours / 12f, 0.462f, 0.049f);
    let minute = needle(p, 6.2831855f * scene.localHours, 0.786f, 0.031f);
    let hands = lineCover(min(r - 0.074f, min(hour, minute)), px);
    return max(hands, ink);
}
`

export const segmentDistance=`
fn segmentDistance(p: vec2f, a: vec2f, b: vec2f) -> f32 {
    let t = b - a;
    return length(p - a - t * clamp(dot(p - a, t) / dot(t, t), 0f, 1f));
}
`

// Shared centreline for the fitted steel, directional fixtures and the
// ambient fallback while the baked bridge transport is in flight.
// Keep this section in sync with level(s, 0) in auckland/crossing.js.
export const bridgeDatum=`
fn bridgeDatum(s: f32) -> f32 {
    let d = abs(s - 792.1f);
    let grade = select(43.21f - 0.05f * (d - 122f),
        46.26f - 0.05f * d * d / 244f, d < 122f);
    let t = clamp((s - 1450f) / 147f, 0f, 1f);
    return grade + 0.635f * smoothstep(792.1f, 914.1f, s)
        - 0.265f * t * t * (1.4f - 0.4f * t);
}
`

export const fixtureLight=`
fn fixtureLight(q: vec3f, n: vec3f, albedo: vec3f) -> vec3f {
    let s = -q.z;
    let r = abs(q.x);
    let d = abs(s - 792.1f);
    let y = q.y - bridgeDatum(s) + 0.0163f * r;
    let fall = 64.463f - 0.000642f * d * d - q.y;
    let face = n.x * sign(q.x);
    let radial = max(face, 0f);
    let outward = 0.076f + 0.924f * radial;
    let textureGain = clamp(albedo.y * 6.89f, 0.17f, 1.26f);
    let waterline = mix(vec3f(0.681f, 0.713f, 0.742f), vec3f(0.732f, 0.706f, 0.658f),
        vec3(smoothstep(90f, 1190f, s)));
    let ice = vec3f(0.686f, 0.746f, 0.831f);
    let upright = 1f - smoothstep(0.38f, 0.67f, abs(r - 7.365f));
    let arc = 1f - smoothstep(193.1f, 195.1f, d);
    let cap = 1f - smoothstep(0.161f, 0.353f, abs(fall - 0.059f));
    let rim = smoothstep(0.34f, 0.416f, r - 7.365f);
    let bay = abs(fract(d / 12.19f + 0.5f) - 0.5f) * 2f;
    let wash = 0.44f + 0.41f * (1f - smoothstep(0.025f, 0.192f, bay)) + 0.337f * smoothstep(0.682f, 0.972f, bay);
    let glow = 0.25f + 0.75f * smoothstep(0.5f, 3.7f, y);
    let side = 0.052f + 0.948f * max(radial, abs(n.z) * 0.356f);
    let web = arc * upright * glow * (1f - smoothstep(-0.42f, 0.101f, -fall)) * smoothstep(-0.95f, 0.54f, y);
    let lamp = 0.64f + 0.18f * cos(0.157f * d + 0.104f * y) + 0.18f * cos(0.298f * d - 0.174f * y);
    var arch = (ice * wash * 0.246f + waterline * 0.109f) * web * textureGain * side * (0.42f + 0.89f * lamp);
    arch += vec3f(1.047f, 1.103f, 1.191f) * cap * rim * arc * upright * outward * (0.764f + 0.247f * wash);
    let run = smoothstep(65f, 77f, s) * (1f - smoothstep(1086f, 1101f, s));
    let below = 1f - smoothstep(-1.64f, -0.83f, y);
    let webSide = smoothstep(3.93f, 4.72f, r) * (1f - smoothstep(7.57f, 8.46f, r));
    let crossbeam = 0.118f + 0.882f * abs(n.x);
    let gleam = 0.572f + 0.428f * cos(0.592f * s + 0.543f * q.y);
    var lattice = (waterline * (0.17f + 0.218f * gleam) + ice * (0.027f + 0.067f * gleam)) * textureGain
        * crossbeam * webSide;
    let brace = smoothstep(14.28f, 14.98f, r) * (1f - smoothstep(15.64f, 16.33f, r));
    lattice += waterline * (0.244f + 0.12f * gleam) * brace * crossbeam;
    let girder = waterline * smoothstep(15.77f, 16.27f, r) * (0.047f + 0.031f * gleam) * outward * textureGain;
    let edge = 1f - smoothstep(0.068f, 0.168f, abs(y + 0.239f));
    let lip = smoothstep(17.274f, 17.427f, r);
    let strip = vec3f(0.693f, 0.737f, 0.792f) * edge * lip * outward;
    return arch * 0.842f + ((lattice + girder) * (0.627f * below) + strip) * run;
}
`

export const crossingBeam=`
fn crossingBeam(pos: vec3f, normal: vec3f) -> f32 {
    if (scene.spanTexel == 0f) {
        return 1f;
    }
    var q = (scene.spanClip * vec4f((pos + normal * scene.spanTexel * 0.764f), 1f)).xyz;
    if (any(abs(q - vec3(0.5f)) > vec3f(0.498f))) {
        return 1f;
    }
    q.z -= scene.spanTexel * 0.000626f;
    let a = vec2f(0.553f, 0.243f) / vec2f(vec2i(textureDimensions(spanDepthMap, 0i)));
    let b = vec2f(-0.243f, 0.553f) / vec2f(vec2i(textureDimensions(spanDepthMap, 0i)));
    let qValue = q + vec3f(a, 0f);
    let qValue2 = q - vec3f(a, 0f);
    let qValue3 = q + vec3f(b, 0f);
    let qValue4 = q - vec3f(b, 0f);
    return 0.25f * (textureSampleCompareLevel(spanDepthMap, spanDepthSampler, qValue.xy, qValue.z)
        + textureSampleCompareLevel(spanDepthMap, spanDepthSampler, qValue2.xy, qValue2.z)
        + textureSampleCompareLevel(spanDepthMap, spanDepthSampler, qValue3.xy, qValue3.z)
        + textureSampleCompareLevel(spanDepthMap, spanDepthSampler, qValue4.xy, qValue4.z));
}
`

export const staticBeam=`
fn staticBeam(nearShadow: f32, N: vec3f) -> f32 {
    let distanceM = length(fragmentIn.vViewPosition);
    if (distanceM < 17f) {
        return nearShadow;
    }
    let n = viewToWorldRotation() * N;
    let ns = dot(n, scene.solarAxis);
    let pos = districtPosition() + n * 0.023f * sign(ns);
    let p = (scene.sunClip * vec4f(pos, 1f)).xyz;
    let bound = max(max(abs(p.x - 0.5f), abs(p.y - 0.5f)), abs(p.z - 0.5f));
    let receiverPosition = districtPosition();
    let farBeam = crossingBeam(receiverPosition, n * sign(ns));
    if (bound >= 0.5f) {
        return farBeam;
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
    shaded = mix(shaded, farBeam, smoothstep(0.415f, 0.488f, bound));
    return mix(nearShadow, shaded, smoothstep(17f, 23.87f, distanceM));
}
`

export const riverHash=`
fn riverHash(p: vec2f) -> f32 {
    var q = fract(p.xyx * vec3f(0.113f, 0.125f, 0.109f));
    q += vec3(dot(q, q.yzx + vec3(13.877f)));
    return fract((q.x + q.z) * q.y);
}
`

export const riverNoise=`
fn riverNoise(p: vec2f) -> f32 {
    var f = fract(p);
    let i = floor(p);
    f = f * f * (vec2(3f) - f * 2f);
    let riverHashResult = riverHash(i);
    let riverHashResult2 = riverHash(i + vec2f(1f, 0f));
    let riverHashResult3 = riverHash(i + vec2f(0f, 1f));
    let riverHashResult4 = riverHash(i + vec2(1f));
    return mix(mix(riverHashResult, riverHashResult2, f.x), mix(riverHashResult3, riverHashResult4, f.x), f.y);
}
`

export const fixtureLightBridgePierFace=`
fn fixtureLight(q: vec3f, n: vec3f, albedo: vec3f) -> vec3f {
    let s = -q.z;
    if (s < 66.8f || s > 1096f) {
        return vec3f(0f);
    }
    var choice: vec2f;
    if (s < 120f) {
        choice = vec2f(71.1f, 6.181f);
    } else {
        var choice2: vec2f;
        if (s < 220f) {
            choice2 = vec2f(171.65f, 8.87f);
        } else {
            var choice3: vec2f;
            if (s < 320f) {
                choice3 = vec2f(272.25f, 13.046f);
            } else {
                var choice4: vec2f;
                if (s < 440f) {
                    choice4 = vec2f(382.08f, 17.605f);
                } else {
                    var choice5: vec2f;
                    if (s < 580f) {
                        choice5 = vec2f(493.3f, 23.711f);
                    } else {
                        if (s < 790f) {
                            choice5 = vec2f(670.18f, 24.719f);
                        } else {
                            choice5 = select(vec2f(1090.9f, 23.711f), vec2f(914.02f, 24.719f), vec2(s < 1000f));
                        }
                    }
                    choice4 = choice5;
                }
                choice3 = choice4;
            }
            choice2 = choice3;
        }
        choice = choice2;
    }
    let seat = choice;
    let offset = abs(s - seat.x);
    let drop = seat.y - q.y;
    if (offset > 4.6f || drop < -0.47f) {
        return vec3f(0f);
    }
    let cap = smoothstep(2.71f, 7.71f, drop);
    let across = abs(q.x);
    let condition = seat.x < 80f || seat.x > 1000f;
    let width = select(11.38f, 13.4f, condition);
    let front = smoothstep(width - 6.8f, width + 1f, across);
    let outer = 0.063f + 0.937f * max(0f, n.x * sign(q.x));
    let sideGlow = outer * (1f - 0.793f * smoothstep(0.52f, 3.7f, offset));
    let reach = 1f / (1f + drop * drop * 0.0063f);
    let textureGain = clamp(albedo.y * 4.61f, 0.042f, 1.12f);
    let beam = sideGlow * (0.29f + 0.71f * cap) + front * 0.193f * abs(n.z);
    let white = vec3f(0.687f, 0.712f, 0.749f);
    let spot = length(vec2f(0.53f * offset, drop - 4.172f));
    let point = vec3f(0.425f, 0.413f, 0.381f) * (1f - smoothstep(0.06f, 1.32f, spot)) * sideGlow;
    return (point + white * beam * 0.384f * reach) * textureGain * smoothstep(0.51f, 2.62f, q.y);
}
`

export const signalLight=`
fn signalLight(rgb: vec3f, lit: bool) -> vec4f {
    if (scene.signalNight <= 0.052f) {
        return vec4f(rgb, 1f);
    }
    if (!lit) {
        return vec4f(rgb, 0.625f);
    }
    let dusk = smoothstep(0.052f, 0.836f, scene.signalNight);
    let afterDark = rgb * 0.257f / max(scene.signalGrade, vec3f(0.009f));
    return vec4f(mix(rgb, afterDark, vec3(dusk)), 0.625f);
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
    let localImage = min(vec3f(2.32f), textureSampleLevel(beadProbeMap, beadProbeSampler, bounce, 1.17f).xyz);
    let rim = smoothstep(0.413f, 1f, length(slope));
    let glint = smoothstep(0.191f, 0.871f, -slope.y) * (0.92f - 0.807f * abs(slope.x));
    var lens = *light * (0.861f - 0.361f * rim + 0.423f * glint) + localImage * (0.098f + 0.182f * rim);
    lens += vec3f(0.109f, 0.142f, 0.173f) * glint;
    (*light) = mix(*light, lens, vec3(coverage * 0.886f));
    (*opacity) += coverage * (1f - *opacity) * (0.148f + 0.172f * rim);
}
`

export const hullRandom=`
fn hullRandom(p: vec2f) -> f32 {
    var v = fract(p.xyx * vec3f(0.1537f, 0.1441f, 0.1742f));
    v += vec3(dot(v, v.yzx + vec3(23.67f)));
    return fract((v.x + v.z) * v.y);
}
`

export const seaBand=`
fn seaBand(p: vec2f, phase: f32) -> f32 {
    let u = p.y + 0.23f * sin(1.42f * p.x + phase);
    let radius = length(vec2f(p.x * 0.691f, u * 0.951f));
    let box = 1f - smoothstep(1.79f, 1.87f + fwidth(radius), radius);
    let width = 0.224f;
    let lines = abs(fract(u / width + 0.5f) - 0.5f);
    let alpha = 1f - smoothstep(0.243f, 0.341f + fwidth(u / width), lines);
    return box * mix(alpha, 0.54f, smoothstep(0.052f, 0.21f, fwidth(u)));
}
`

export const saltGrain=`
fn saltGrain(uv: vec2f) -> f32 {
    var t = fract(uv.xyx * vec3f(0.1111f, 0.1237f, 0.1773f));
    t += vec3(dot(t, t.yxz + vec3(28.163f)));
    return fract((t.x + t.y) * t.z);
}
`
