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
    let dotNL = 0.236f + 0.683f * abs(NoL) + through * 0.691f;
    (*reflectedLight).directDiffuse += directLight.color * vec3f(0.082f, 0.096f, 0.073f) * glint;
    let irradiance = directLight.color * dotNL;
    (*reflectedLight).directDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
}
`

export const surfaceUV=`
fn surfaceUV(uv: vec2f, ray: vec2f, gx: vec2f, gy: vec2f) -> vec2f {
    if (dot(ray, ray) < 0.000000001f) {
        return uv;
    }
    var depth = 0.5f;
    var level = 1f;
    let stepHeight = 0.11111111f;
    var i = 0i;
    loop {
        if (i < 9i) {
            depth -= stepHeight;
            let altitude = textureSampleGrad(reliefMapTexture, reliefMapSampler, uv + ray * depth, gx, gy).y;
            let d = depth + 0.5f - altitude;
            if (d <= 0f) {
                depth += stepHeight * clamp(-d / max(0.0001f, level - d), 0f, 1f);
                break;
            }
            level = d;
            continue;
        } else {
            break;
        }
        continuing {
            i += 1i;
        }
    }
    return uv + ray * depth;
}
`

export const akuInverse2=`
fn akuInverse2(m: mat2x2f) -> mat2x2f {
    return mat2x2f(vec2f(m[1][1u], -m[0][1u]), vec2f(-m[1][0u], m[0][0u])) * (1f / (m[0][0u] * m[1][1u]
            - m[1][0u] * m[0][1u]));
}
`

export const surveyGrass=`
fn surveyGrass(p: vec3f) -> vec2f {
    return vec2f(p.x * 0.9240774f + p.z * 0.38220546f, p.z * 0.9240774f - p.x * 0.38220546f) + vec2f(-199.74371f,
        -67.51509f);
}
`

export const grassWind=`
fn grassWind(root: vec3f, height: f32, tip: f32) -> vec3f {
    if (scene.groveWeather < 0.5f) {
        return vec3f(0f);
    }
    let speed2_ = dot(scene.groveWind, scene.groveWind);
    if (speed2_ < 0.0001f) {
        return vec3f(0f);
    }
    let dir = scene.groveWind * inverseSqrt(speed2_);
    let rush = gustPressure(root.xz);
    let tumble = sin(5.13f * scene.groveClock + dot(root.xz, vec2f(3.685f, 1.773f)));
    let lean = min(0.741f, (0.718f * rush + 0.136f * tumble) * speed2_ / (51f + speed2_)) * tip;
    return vec3f(dir.x * lean, -0.451f * lean * lean, dir.y * lean) * max(0f, height);
}
`

export const grainSlope=`
fn grainSlope(n: vec3f, p: vec3f, height: f32, limit: f32) -> vec3f {
    let dxp = dpdx(p);
    let dyp = dpdy(p);
    let a = cross(dyp, n);
    let b = cross(n, dxp);
    let det = dot(dxp, a);
    let shift = a * dpdx(height) + b * dpdy(height);
    return normalize(n - shift * sign(det) / vec3(max(abs(det), length(shift) * limit + 0.00000000001f)));
}
`

export const cellsAt=`
fn cellsAt(p: vec3f) -> f32 {
    return textureSample(barkNoiseMap, barkNoiseSampler, p / vec3(48f)).x;
}
`

export const canopyCycle=`
fn canopyCycle(day: f32) -> vec4f {
    let opening = smoothstep(252f, 291f, day);
    let leaf = 1f - smoothstep(136f, 169f, day) + opening;
    let turn = smoothstep(103f, 134f, day) * (1f - smoothstep(172f, 212f, day));
    let flush = opening * (1f - smoothstep(289f, 330f, day));
    let dayValue = day + 9f + 182.5f;
    let midsummer = abs(dayValue - floor(dayValue / 365f) * 365f - 182.5f);
    return vec4f(leaf, turn, flush, 1f - smoothstep(5f, 27f, midsummer));
}
`

export const treePhase=`
fn treePhase(worldRoot: vec2f) -> f32 {
    let cell = floor(worldRoot * 2f + vec2(0.5f));
    return fract(dot(fract(cell * vec2f(0.1031f, 0.11369f)), vec2f(6.731f, 8.731f)));
}
`

export const writeVertex=`
fn writeVertex() {
    let foot = (scene.modelMatrix * instanceMatrix[3]).xz;
    let vigour = treePhase(foot.yx + vec2f(0.5f, 1.5f));
    let day = scene.canopyDay + 26f * (treePhase(foot) - 0.5f);
    let summer = vertexIn.uv.x > -1.5f;
    var flowersChoice: f32;
    if (summer) {
        flowersChoice = canopyCycle(day).w * (0.53f + 0.45f * vigour);
    } else {
        flowersChoice = step(0.62f, vigour) * (1f - smoothstep(4f, 23f, abs(day - 271f)));
    }
    let flowers = flowersChoice;
    if (vertexIn.uv.y >= flowers) {
        vertexOut.position = vec4f(2f, 2f, 2f, 1f);
        return;
    }
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(true);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 1.861f, vertexIn.position.y);
    let treeFrame = scene.modelMatrix * instanceMatrix;
    vertexOut.leafLayer = vec4f((branchSite - treeFrame[3].xyz), treeFrame[1][1u] * 10f);
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = instanceMatrix * vec4f(transformed, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
    worldPosition = vec4f(worldPosition.xyz + windShift, worldPosition.w);
    vertexOut.vWorldPosition = worldPosition.xyz;
    let shadowWorldNormal = transformNormalByInverseViewMatrix(transformedNormal, scene.viewMatrix);
    let shadowWorldPosition = worldPosition
        + vec4f((shadowWorldNormal * scene.directionalLightShadows[0].shadowNormalBias), 0f);
    vertexOut.vDirectionalShadowCoord = scene.directionalShadowMatrix[0] * shadowWorldPosition;
}
`

export const writeVertexTreeBloom0Depth=`
fn writeVertex() {
    let foot = (scene.modelMatrix * instanceMatrix[3]).xz;
    let vigour = treePhase(foot.yx + vec2f(0.5f, 1.5f));
    let day = scene.canopyDay + 26f * (treePhase(foot) - 0.5f);
    let summer = vertexIn.uv.x > -1.5f;
    var flowersChoice: f32;
    if (summer) {
        flowersChoice = canopyCycle(day).w * (0.53f + 0.45f * vigour);
    } else {
        flowersChoice = step(0.62f, vigour) * (1f - smoothstep(4f, 23f, abs(day - 271f)));
    }
    let flowers = flowersChoice;
    if (vertexIn.uv.y >= flowers) {
        vertexOut.position = vec4f(2f, 2f, 2f, 1f);
        return;
    }
    let transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(false);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 1.861f, vertexIn.position.y);
    let treeFrame = scene.modelMatrix * instanceMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
}
`

export const writeVertexTreePlane0=`
fn writeVertex() {
    var seasonalTint = vec3f(1f);
    var leafArea = 1f;
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = (scene.modelMatrix * instanceMatrix[3]).xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + 0f);
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        if (shootRank >= canopy.x) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
        leafArea = canopy.x;
        let young = step(3.5f, vertexIn.leafOrder.y);
        let gold = step(2.5f, vertexIn.leafOrder.y) - young;
        let colour = smoothstep(0.05f, 0.95f, canopy.y + 0.5f * (shootRank - 0.5f) * canopy.y);
        let russet = clamp(0.31f + 0.67f * treeSeed + 0.29f * (shootRank - 0.5f) - gold * 0.65f + young * 0.13f,
            0f, 1f);
        let change = mix(vec3f(3.08f, 1.07f, 0.433f), vec3f(2.23f, 0.395f, 0.283f), vec3(russet));
        seasonalTint = mix(seasonalTint, change, vec3(colour));
        seasonalTint *= mix(vec3f(1f), vec3f(1.256f, 1.2f, 0.902f), vec3(canopy.z));
    }
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * seasonalTint, vertexOut.vColor.w);
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(true);
    let attachment = (scene.modelMatrix * instanceMatrix * vec4f(vertexIn.shootRoot.xyz, 1f)).xyz;
    let gap = distance(scene.plantEye, attachment);
    let tipRadius = mix(scene.innerRange, scene.tipRange, vertexIn.shootRoot.w);
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, gap);
    let close = smoothstep(1.754f, 1.755f + 0.52f * tipRadius, gap);
    let transformed = mix(vertexIn.shootRoot.xyz, vertexIn.position, vec3(mix(0.598f * close, 1f, fade)));
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.337f, length(vertexIn.position - vertexIn.shootRoot.xyz));
    let treeFrame = scene.modelMatrix * instanceMatrix;
    vertexOut.leafLayer = vec4f((branchSite - treeFrame[3].xyz), treeFrame[1][1u] * 10f);
    let localPoint = transformed;
    vertexOut.tissueBase = (localPoint + vec3f(6f, 1f, 6f)) * 0.083333336f;
    let crownX = treeFrame[0].xyz;
    let crownY = treeFrame[1].xyz;
    let crownZ = treeFrame[2].xyz;
    let sideRay = cross(scene.sunBearing, crownY);
    let upRay = cross(crownZ, crownX);
    var strand = vec3f(dot(sideRay, crownZ), dot(scene.sunBearing, upRay), -dot(sideRay, crownX));
    if (dot(upRay, crownY) < 0f) {
        strand = -strand;
    }
    vertexOut.tissueRay = vec4f((normalize(strand) * 0.083333336f), vertexIn.standLayer + 0.25f * (1f - leafArea));
    if (vertexIn.uv.x >= 0f) {
        let seed = fract(treeFrame[3].xz * vec2f(0.713f, 0.427f));
        let family = fract(dot(seed, vec2f(5.067f, 7.341f))) - 0.5f;
        let lift = clamp(localPoint.y * 0.141f - 0.877f, -0.591f, 0.543f);
        let side = dot(localPoint.xz, seed.yx - vec2(0.5f));
        let age = family + 0.232f * side;
        let shade = 0.925f + 0.16f * seed.x + 0.071f * lift + 0.101f * side;
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * (vec3f(0.978f + 0.233f * age + 0.124f * lift, 1f,
                    1.053f - 0.246f * age - 0.118f * lift) * shade), vertexOut.vColor.w);
    }
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    if (vertexIn.standLayer - floor(vertexIn.standLayer / 16f) * 16f > 12.5f) {
        let delta = branchSite - treeFrame[3].xyz;
        let girth = treeFrame[1][1u];
        let branchY = max(0f, delta.y / girth);
        let lower = 1f - smoothstep(4.42f, 9.13f, branchY);
        let age2 = max(0f, girth - 1.244f);
        windShift.y -= min(4.48f, branchY) * lower * age2 * 0.74f;
        let tangent = normalize(treeFrame[0].xz);
        let phase2 = dot(treeFrame[3].xz, vec2f(2.341f, 1.697f));
        let along = dot(delta.xz, tangent);
        let bend = sin(0.611f * along + phase2 + 0.831f * branchY);
        let shift = 0.404f * bend * smoothstep(0.476f, 3.163f, branchY) * lower;
        let windShiftValue = windShift.xz + tangent * shift;
        windShift.x = windShiftValue.x;
        windShift.z = windShiftValue.y;
        let side2 = vec2f(-tangent.y, tangent.x);
        let across = dot(delta.xz, side2);
        let span = length(delta.xz);
        let lift2 = 0.439f * smoothstep(1.46f, 3.57f, span) + 0.881f * smoothstep(4.56f, 8.21f, span)
            + 0.61f * smoothstep(2.41f, 4.73f, span) * (1f - smoothstep(1.22f, 1.42f, girth));
        let armY = delta.y + windShift.y;
        windShift.y += lift2 * (1f - smoothstep(3.584f, 7.972f, armY)) * smoothstep(1.06f, 2.02f, armY);
        let freeEnd = smoothstep(4.437f, 6.44f, delta.y + windShift.y) * lower;
        let wave = sin(0.463f * along + phase2 * 1.267f - 0.389f * across);
        let windShiftValue2 = windShift.xz + side2 * (0.388f * wave * freeEnd);
        windShift.x = windShiftValue2.x;
        windShift.z = windShiftValue2.y;
        windShift.y += freeEnd * (0.316f * sin(0.367f * across + phase2 * 0.763f) + 0.166f * wave);
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = instanceMatrix * vec4f(transformed, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
    worldPosition = vec4f(worldPosition.xyz + windShift, worldPosition.w);
    vertexOut.vWorldPosition = worldPosition.xyz;
    let shadowWorldNormal = transformNormalByInverseViewMatrix(transformedNormal, scene.viewMatrix);
    let shadowWorldPosition = worldPosition
        + vec4f((shadowWorldNormal * scene.directionalLightShadows[0].shadowNormalBias), 0f);
    vertexOut.vDirectionalShadowCoord = scene.directionalShadowMatrix[0] * shadowWorldPosition;
}
`

export const leafOvercast=`
fn leafOvercast(colour: vec3f, pigment: vec3f, wet: f32) -> vec3f {
    var adjustedColour = colour;
    if (scene.cloudCover > 0.61f && scene.weatherMode > 0.5f && scene.sunVector.y > 0.014f) {
        let cover = smoothstep(0.61f, 0.966f, scene.cloudCover) * smoothstep(0.014f, 0.284f, scene.sunVector.y);
        let green = smoothstep(0.002f, 0.019f, pigment.y - max(pigment.x, pigment.z));
        let value = dot(adjustedColour, vec3f(0.2126f, 0.7152f, 0.0722f));
        let film = 0.456f - 0.369f * smoothstep(0.018f, 0.112f, value);
        let grey = vec3f(1.028f, 0.988f, 1.039f) * value;
        adjustedColour = mix(adjustedColour, grey, vec3(film * cover * green * (1f - 0.61f * wet)));
    }
    return adjustedColour;
}
`

export const leafThickness=`
fn leafVolume(p: vec3f, cell: vec3f) -> vec2f {
    let uv = cell + clamp(p, vec3f(0.0181f), vec3f(0.9819f));
    return textureSampleLevel(densityFieldMap, densityFieldSampler, uv * vec3f(0.25f, 0.25f, 0.33333334f), 0f).xy;
}
fn leafThickness(p: vec3f, cell: vec3f) -> f32 {
    return leafVolume(p, cell).x;
}
`

// The fractional quarter of the layer selector carries the fraction
// of leaves lost. Use the same budburst, leaf fall and tree phase as
// geometry without another varying or a second calendar in the fragment.
export const opticalPath=`
fn opticalPath(traceSun: bool) -> vec3f {
    let id = floor(fragmentIn.tissueRay.w + 0.5f);
    let floorResult = floor(id * 0.25f);
    let cell = vec3f(id - floor(id / 4f) * 4f, floorResult - floor(floorResult / 4f) * 4f, floor(id * 0.0625f));
    let d = fragmentIn.tissueRay.xyz;
    let p = fragmentIn.tissueBase;
    let area = clamp(1f - 4f * (fragmentIn.tissueRay.w - id), 0f, 1f);
    let shelter = leafVolume(p, cell).y * area;
    if (!traceSun) {
        return vec3f(1f, 0f, shelter);
    }
    let nearby = 0.357f * leafThickness(p + d * 0.327291f, cell) + 0.559f * leafThickness(p + d * 0.777817f,
        cell);
    var amount = nearby + 0.761f * leafThickness(p + d * 1.430343f, cell) + 0.963f * leafThickness(p
        + d * 2.284869f, cell);
    if (d.y < 0f || p.y + 3.341395f * d.y < 0.982143f) {
        let leafThicknessResult3 = leafThickness(p + d * 3.341395f, cell);
        let leafThicknessResult4 = leafThickness(p + d * 4.599921f, cell);
        amount += 1.165f * leafThicknessResult3 + 1.367f * leafThicknessResult4 + 1.569f * leafThickness(p
            + d * 6.060447f, cell);
    }
    return vec3f(vec2f(amount, nearby) * (12f * area), shelter);
}
`

export const directLambertTreeBush=`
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
        let film = pow(nh, 14f + 9f * wet);
        var fresnel = 1f - max(0f, dot(H, geometryViewDir));
        fresnel *= fresnel;
        var gloss = film * (1f + 3.57f * fresnel * fresnel) * front;
        gloss *= 0.0081f + 0.011f * wet;
        let back = max(0f, -nl);
        let thin = 0.103f + 0.412f * back;
        let diffuse = 0.173f + 0.682f * front;
        dotNL = diffuse * (1f - 0.119f * wet);
        let transmitted = dye * vec3f(0.821f, 1.018f, 0.554f) * thin * (0.731f + 0.849f * forward);
        (*reflectedLight).directDiffuse += directLight.color * (BRDF_Lambert(transmitted) + vec3(gloss));
    }
    let irradiance = directLight.color * dotNL;
    (*reflectedLight).directDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
}
`

export const writeVertexTreePlane0Depth=`
fn writeVertex() {
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = (scene.modelMatrix * instanceMatrix[3]).xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + 0f);
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        if (shootRank >= canopy.x) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
    }
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(false);
    let attachment = (scene.modelMatrix * instanceMatrix * vec4f(vertexIn.shootRoot.xyz, 1f)).xyz;
    let gap = distance(scene.plantEye, attachment);
    let tipRadius = mix(scene.innerRange, scene.tipRange, vertexIn.shootRoot.w);
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, gap);
    let close = smoothstep(1.754f, 1.755f + 0.52f * tipRadius, gap);
    let transformed = mix(vertexIn.shootRoot.xyz, vertexIn.position, vec3(mix(0.598f * close, 1f, fade)));
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.337f, length(vertexIn.position - vertexIn.shootRoot.xyz));
    let treeFrame = scene.modelMatrix * instanceMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    if (vertexIn.standLayer - floor(vertexIn.standLayer / 16f) * 16f > 12.5f) {
        let delta = branchSite - treeFrame[3].xyz;
        let girth = treeFrame[1][1u];
        let branchY = max(0f, delta.y / girth);
        let lower = 1f - smoothstep(4.42f, 9.13f, branchY);
        let age = max(0f, girth - 1.244f);
        windShift.y -= min(4.48f, branchY) * lower * age * 0.74f;
        let tangent = normalize(treeFrame[0].xz);
        let phase2 = dot(treeFrame[3].xz, vec2f(2.341f, 1.697f));
        let along = dot(delta.xz, tangent);
        let bend = sin(0.611f * along + phase2 + 0.831f * branchY);
        let shift = 0.404f * bend * smoothstep(0.476f, 3.163f, branchY) * lower;
        let windShiftValue = windShift.xz + tangent * shift;
        windShift.x = windShiftValue.x;
        windShift.z = windShiftValue.y;
        let side = vec2f(-tangent.y, tangent.x);
        let across = dot(delta.xz, side);
        let span = length(delta.xz);
        let lift = 0.439f * smoothstep(1.46f, 3.57f, span) + 0.881f * smoothstep(4.56f, 8.21f, span)
            + 0.61f * smoothstep(2.41f, 4.73f, span) * (1f - smoothstep(1.22f, 1.42f, girth));
        let armY = delta.y + windShift.y;
        windShift.y += lift * (1f - smoothstep(3.584f, 7.972f, armY)) * smoothstep(1.06f, 2.02f, armY);
        let freeEnd = smoothstep(4.437f, 6.44f, delta.y + windShift.y) * lower;
        let wave = sin(0.463f * along + phase2 * 1.267f - 0.389f * across);
        let windShiftValue2 = windShift.xz + side * (0.388f * wave * freeEnd);
        windShift.x = windShiftValue2.x;
        windShift.z = windShiftValue2.y;
        windShift.y += freeEnd * (0.316f * sin(0.367f * across + phase2 * 0.763f) + 0.166f * wave);
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
}
`

export const writeVertexTreeCrown0=`
fn writeVertex() {
    var seasonalTint = vec3f(1f);
    var leafArea = 1f;
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = (scene.modelMatrix * instanceMatrix[3]).xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + 0f);
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        if (shootRank >= canopy.x) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
        leafArea = canopy.x;
        let young = step(3.5f, vertexIn.leafOrder.y);
        let gold = step(2.5f, vertexIn.leafOrder.y) - young;
        let colour = smoothstep(0.05f, 0.95f, canopy.y + 0.5f * (shootRank - 0.5f) * canopy.y);
        let russet = clamp(0.31f + 0.67f * treeSeed + 0.29f * (shootRank - 0.5f) - gold * 0.65f + young * 0.13f,
            0f, 1f);
        let change = mix(vec3f(3.08f, 1.07f, 0.433f), vec3f(2.23f, 0.395f, 0.283f), vec3(russet));
        seasonalTint = mix(seasonalTint, change, vec3(colour));
        seasonalTint *= mix(vec3f(1f), vec3f(1.256f, 1.2f, 0.902f), vec3(canopy.z));
    }
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * seasonalTint, vertexOut.vColor.w);
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(true);
    let attachment = (scene.modelMatrix * instanceMatrix * vec4f(vertexIn.shootRoot.xyz, 1f)).xyz;
    let gap = distance(scene.plantEye, attachment);
    let tipRadius = mix(scene.innerRange, scene.tipRange, vertexIn.shootRoot.w);
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, gap);
    let close = smoothstep(1.754f, 1.755f + 0.52f * tipRadius, gap);
    let transformed = mix(vertexIn.shootRoot.xyz, vertexIn.position, vec3(mix(0.598f * close, 1f, fade)));
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.337f, length(vertexIn.position - vertexIn.shootRoot.xyz));
    let treeFrame = scene.modelMatrix * instanceMatrix;
    vertexOut.leafLayer = vec4f((branchSite - treeFrame[3].xyz), treeFrame[1][1u] * 10f);
    let localPoint = transformed;
    vertexOut.tissueBase = (localPoint + vec3f(6f, 1f, 6f)) * 0.083333336f;
    let crownX = treeFrame[0].xyz;
    let crownY = treeFrame[1].xyz;
    let crownZ = treeFrame[2].xyz;
    let sideRay = cross(scene.sunBearing, crownY);
    let upRay = cross(crownZ, crownX);
    var strand = vec3f(dot(sideRay, crownZ), dot(scene.sunBearing, upRay), -dot(sideRay, crownX));
    if (dot(upRay, crownY) < 0f) {
        strand = -strand;
    }
    vertexOut.tissueRay = vec4f((normalize(strand) * 0.083333336f), vertexIn.standLayer + 0.25f * (1f - leafArea));
    if (vertexIn.uv.x >= 0f) {
        let seed = fract(treeFrame[3].xz * vec2f(0.713f, 0.427f));
        let family = fract(dot(seed, vec2f(5.067f, 7.341f))) - 0.5f;
        let lift = clamp(localPoint.y * 0.141f - 0.877f, -0.591f, 0.543f);
        let side = dot(localPoint.xz, seed.yx - vec2(0.5f));
        let age = family + 0.232f * side;
        let shade = 0.925f + 0.16f * seed.x + 0.071f * lift + 0.101f * side;
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * (vec3f(0.978f + 0.233f * age + 0.124f * lift, 1f,
                    1.053f - 0.246f * age - 0.118f * lift) * shade), vertexOut.vColor.w);
    }
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = instanceMatrix * vec4f(transformed, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
    worldPosition = vec4f(worldPosition.xyz + windShift, worldPosition.w);
    vertexOut.vWorldPosition = worldPosition.xyz;
    let shadowWorldNormal = transformNormalByInverseViewMatrix(transformedNormal, scene.viewMatrix);
    let shadowWorldPosition = worldPosition
        + vec4f((shadowWorldNormal * scene.directionalLightShadows[0].shadowNormalBias), 0f);
    vertexOut.vDirectionalShadowCoord = scene.directionalShadowMatrix[0] * shadowWorldPosition;
}
`

export const writeVertexTreeCrown0Depth=`
fn writeVertex() {
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = (scene.modelMatrix * instanceMatrix[3]).xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + 0f);
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        if (shootRank >= canopy.x) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
    }
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(false);
    let attachment = (scene.modelMatrix * instanceMatrix * vec4f(vertexIn.shootRoot.xyz, 1f)).xyz;
    let gap = distance(scene.plantEye, attachment);
    let tipRadius = mix(scene.innerRange, scene.tipRange, vertexIn.shootRoot.w);
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, gap);
    let close = smoothstep(1.754f, 1.755f + 0.52f * tipRadius, gap);
    let transformed = mix(vertexIn.shootRoot.xyz, vertexIn.position, vec3(mix(0.598f * close, 1f, fade)));
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.337f, length(vertexIn.position - vertexIn.shootRoot.xyz));
    let treeFrame = scene.modelMatrix * instanceMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
}
`

export const gardenWindow=`
fn gardenWindow(edges: vec4f, d: f32) -> f32 {
    return smoothstep(edges.x, edges.y, d) * (1f - smoothstep(edges.z, edges.w, d));
}
`

export const writeVertexTreePlane1=`
fn writeVertex() {
    var seasonalTint = vec3f(1f);
    var leafArea = 1f;
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = (scene.modelMatrix * instanceMatrix[3]).xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + 0f);
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        if (shootRank >= canopy.x) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
        leafArea = canopy.x;
        let young = step(3.5f, vertexIn.leafOrder.y);
        let gold = step(2.5f, vertexIn.leafOrder.y) - young;
        let colour = smoothstep(0.05f, 0.95f, canopy.y + 0.5f * (shootRank - 0.5f) * canopy.y);
        let russet = clamp(0.31f + 0.67f * treeSeed + 0.29f * (shootRank - 0.5f) - gold * 0.65f + young * 0.13f,
            0f, 1f);
        let change = mix(vec3f(3.08f, 1.07f, 0.433f), vec3f(2.23f, 0.395f, 0.283f), vec3(russet));
        seasonalTint = mix(seasonalTint, change, vec3(colour));
        seasonalTint *= mix(vec3f(1f), vec3f(1.256f, 1.2f, 0.902f), vec3(canopy.z));
    }
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * seasonalTint, vertexOut.vColor.w);
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(true);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 1.861f, vertexIn.position.y);
    let treeFrame = scene.modelMatrix * instanceMatrix;
    vertexOut.leafLayer = vec4f((branchSite - treeFrame[3].xyz), treeFrame[1][1u] * 10f);
    let localPoint = transformed;
    vertexOut.tissueBase = (localPoint + vec3f(6f, 1f, 6f)) * 0.083333336f;
    let crownX = treeFrame[0].xyz;
    let crownY = treeFrame[1].xyz;
    let crownZ = treeFrame[2].xyz;
    let sideRay = cross(scene.sunBearing, crownY);
    let upRay = cross(crownZ, crownX);
    var strand = vec3f(dot(sideRay, crownZ), dot(scene.sunBearing, upRay), -dot(sideRay, crownX));
    if (dot(upRay, crownY) < 0f) {
        strand = -strand;
    }
    vertexOut.tissueRay = vec4f((normalize(strand) * 0.083333336f), vertexIn.standLayer + 0.25f * (1f - leafArea));
    if (vertexIn.uv.x >= 0f) {
        let seed = fract(treeFrame[3].xz * vec2f(0.713f, 0.427f));
        let family = fract(dot(seed, vec2f(5.067f, 7.341f))) - 0.5f;
        let lift = clamp(localPoint.y * 0.141f - 0.877f, -0.591f, 0.543f);
        let side = dot(localPoint.xz, seed.yx - vec2(0.5f));
        let age = family + 0.232f * side;
        let shade = 0.925f + 0.16f * seed.x + 0.071f * lift + 0.101f * side;
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * (vec3f(0.978f + 0.233f * age + 0.124f * lift, 1f,
                    1.053f - 0.246f * age - 0.118f * lift) * shade), vertexOut.vColor.w);
    }
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    if (vertexIn.standLayer - floor(vertexIn.standLayer / 16f) * 16f > 12.5f) {
        let delta = branchSite - treeFrame[3].xyz;
        let girth = treeFrame[1][1u];
        let branchY = max(0f, delta.y / girth);
        let lower = 1f - smoothstep(4.42f, 9.13f, branchY);
        let age2 = max(0f, girth - 1.244f);
        windShift.y -= min(4.48f, branchY) * lower * age2 * 0.74f;
        let tangent = normalize(treeFrame[0].xz);
        let phase2 = dot(treeFrame[3].xz, vec2f(2.341f, 1.697f));
        let along = dot(delta.xz, tangent);
        let bend = sin(0.611f * along + phase2 + 0.831f * branchY);
        let shift = 0.404f * bend * smoothstep(0.476f, 3.163f, branchY) * lower;
        let windShiftValue = windShift.xz + tangent * shift;
        windShift.x = windShiftValue.x;
        windShift.z = windShiftValue.y;
        let side2 = vec2f(-tangent.y, tangent.x);
        let across = dot(delta.xz, side2);
        let span = length(delta.xz);
        let lift2 = 0.439f * smoothstep(1.46f, 3.57f, span) + 0.881f * smoothstep(4.56f, 8.21f, span)
            + 0.61f * smoothstep(2.41f, 4.73f, span) * (1f - smoothstep(1.22f, 1.42f, girth));
        let armY = delta.y + windShift.y;
        windShift.y += lift2 * (1f - smoothstep(3.584f, 7.972f, armY)) * smoothstep(1.06f, 2.02f, armY);
        let freeEnd = smoothstep(4.437f, 6.44f, delta.y + windShift.y) * lower;
        let wave = sin(0.463f * along + phase2 * 1.267f - 0.389f * across);
        let windShiftValue2 = windShift.xz + side2 * (0.388f * wave * freeEnd);
        windShift.x = windShiftValue2.x;
        windShift.z = windShiftValue2.y;
        windShift.y += freeEnd * (0.316f * sin(0.367f * across + phase2 * 0.763f) + 0.166f * wave);
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = instanceMatrix * vec4f(transformed, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
    worldPosition = vec4f(worldPosition.xyz + windShift, worldPosition.w);
    vertexOut.vWorldPosition = worldPosition.xyz;
    let shadowWorldNormal = transformNormalByInverseViewMatrix(transformedNormal, scene.viewMatrix);
    let shadowWorldPosition = worldPosition
        + vec4f((shadowWorldNormal * scene.directionalLightShadows[0].shadowNormalBias), 0f);
    vertexOut.vDirectionalShadowCoord = scene.directionalShadowMatrix[0] * shadowWorldPosition;
}
`

export const writeVertexTreePlane1Depth=`
fn writeVertex() {
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = (scene.modelMatrix * instanceMatrix[3]).xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + 0f);
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        if (shootRank >= canopy.x) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
    }
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(false);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 1.861f, vertexIn.position.y);
    let treeFrame = scene.modelMatrix * instanceMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    if (vertexIn.standLayer - floor(vertexIn.standLayer / 16f) * 16f > 12.5f) {
        let delta = branchSite - treeFrame[3].xyz;
        let girth = treeFrame[1][1u];
        let branchY = max(0f, delta.y / girth);
        let lower = 1f - smoothstep(4.42f, 9.13f, branchY);
        let age = max(0f, girth - 1.244f);
        windShift.y -= min(4.48f, branchY) * lower * age * 0.74f;
        let tangent = normalize(treeFrame[0].xz);
        let phase2 = dot(treeFrame[3].xz, vec2f(2.341f, 1.697f));
        let along = dot(delta.xz, tangent);
        let bend = sin(0.611f * along + phase2 + 0.831f * branchY);
        let shift = 0.404f * bend * smoothstep(0.476f, 3.163f, branchY) * lower;
        let windShiftValue = windShift.xz + tangent * shift;
        windShift.x = windShiftValue.x;
        windShift.z = windShiftValue.y;
        let side = vec2f(-tangent.y, tangent.x);
        let across = dot(delta.xz, side);
        let span = length(delta.xz);
        let lift = 0.439f * smoothstep(1.46f, 3.57f, span) + 0.881f * smoothstep(4.56f, 8.21f, span)
            + 0.61f * smoothstep(2.41f, 4.73f, span) * (1f - smoothstep(1.22f, 1.42f, girth));
        let armY = delta.y + windShift.y;
        windShift.y += lift * (1f - smoothstep(3.584f, 7.972f, armY)) * smoothstep(1.06f, 2.02f, armY);
        let freeEnd = smoothstep(4.437f, 6.44f, delta.y + windShift.y) * lower;
        let wave = sin(0.463f * along + phase2 * 1.267f - 0.389f * across);
        let windShiftValue2 = windShift.xz + side * (0.388f * wave * freeEnd);
        windShift.x = windShiftValue2.x;
        windShift.z = windShiftValue2.y;
        windShift.y += freeEnd * (0.316f * sin(0.367f * across + phase2 * 0.763f) + 0.166f * wave);
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
}
`

export const writeVertexTreeCrown1=`
fn writeVertex() {
    var seasonalTint = vec3f(1f);
    var leafArea = 1f;
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = (scene.modelMatrix * instanceMatrix[3]).xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + 0f);
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        if (shootRank >= canopy.x) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
        leafArea = canopy.x;
        let young = step(3.5f, vertexIn.leafOrder.y);
        let gold = step(2.5f, vertexIn.leafOrder.y) - young;
        let colour = smoothstep(0.05f, 0.95f, canopy.y + 0.5f * (shootRank - 0.5f) * canopy.y);
        let russet = clamp(0.31f + 0.67f * treeSeed + 0.29f * (shootRank - 0.5f) - gold * 0.65f + young * 0.13f,
            0f, 1f);
        let change = mix(vec3f(3.08f, 1.07f, 0.433f), vec3f(2.23f, 0.395f, 0.283f), vec3(russet));
        seasonalTint = mix(seasonalTint, change, vec3(colour));
        seasonalTint *= mix(vec3f(1f), vec3f(1.256f, 1.2f, 0.902f), vec3(canopy.z));
    }
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * seasonalTint, vertexOut.vColor.w);
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(true);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 1.861f, vertexIn.position.y);
    let treeFrame = scene.modelMatrix * instanceMatrix;
    vertexOut.leafLayer = vec4f((branchSite - treeFrame[3].xyz), treeFrame[1][1u] * 10f);
    let localPoint = transformed;
    vertexOut.tissueBase = (localPoint + vec3f(6f, 1f, 6f)) * 0.083333336f;
    let crownX = treeFrame[0].xyz;
    let crownY = treeFrame[1].xyz;
    let crownZ = treeFrame[2].xyz;
    let sideRay = cross(scene.sunBearing, crownY);
    let upRay = cross(crownZ, crownX);
    var strand = vec3f(dot(sideRay, crownZ), dot(scene.sunBearing, upRay), -dot(sideRay, crownX));
    if (dot(upRay, crownY) < 0f) {
        strand = -strand;
    }
    vertexOut.tissueRay = vec4f((normalize(strand) * 0.083333336f), vertexIn.standLayer + 0.25f * (1f - leafArea));
    if (vertexIn.uv.x >= 0f) {
        let seed = fract(treeFrame[3].xz * vec2f(0.713f, 0.427f));
        let family = fract(dot(seed, vec2f(5.067f, 7.341f))) - 0.5f;
        let lift = clamp(localPoint.y * 0.141f - 0.877f, -0.591f, 0.543f);
        let side = dot(localPoint.xz, seed.yx - vec2(0.5f));
        let age = family + 0.232f * side;
        let shade = 0.925f + 0.16f * seed.x + 0.071f * lift + 0.101f * side;
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * (vec3f(0.978f + 0.233f * age + 0.124f * lift, 1f,
                    1.053f - 0.246f * age - 0.118f * lift) * shade), vertexOut.vColor.w);
    }
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = instanceMatrix * vec4f(transformed, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
    worldPosition = vec4f(worldPosition.xyz + windShift, worldPosition.w);
    vertexOut.vWorldPosition = worldPosition.xyz;
    let shadowWorldNormal = transformNormalByInverseViewMatrix(transformedNormal, scene.viewMatrix);
    let shadowWorldPosition = worldPosition
        + vec4f((shadowWorldNormal * scene.directionalLightShadows[0].shadowNormalBias), 0f);
    vertexOut.vDirectionalShadowCoord = scene.directionalShadowMatrix[0] * shadowWorldPosition;
}
`

export const writeVertexTreeCrown1Depth=`
fn writeVertex() {
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = (scene.modelMatrix * instanceMatrix[3]).xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + 0f);
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        if (shootRank >= canopy.x) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
    }
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(false);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 1.861f, vertexIn.position.y);
    let treeFrame = scene.modelMatrix * instanceMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
}
`

export const writeVertexTreeBlade=`
fn writeVertex() {
    var seasonalTint = vec3f(1f);
    var leafArea = 1f;
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = scene.modelMatrix[3].xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + dot(instanceMatrix[3].xyz,
                vec3f(3.241f, 4.375f, 1.89f)));
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        let shootRankValue = shootRank >= canopy.x;
        var condition = shootRankValue;
        if (shootRankValue) {
            condition = vertexIn.uv.x >= 0f || canopy.x <= 0.001f;
        }
        if (condition) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
        leafArea = canopy.x;
        let young = step(3.5f, vertexIn.leafOrder.y);
        let gold = step(2.5f, vertexIn.leafOrder.y) - young;
        let colour = smoothstep(0.05f, 0.95f, canopy.y + 0.5f * (shootRank - 0.5f) * canopy.y);
        let russet = clamp(0.31f + 0.67f * treeSeed + 0.29f * (shootRank - 0.5f) - gold * 0.65f + young * 0.13f,
            0f, 1f);
        let change = mix(vec3f(3.08f, 1.07f, 0.433f), vec3f(2.23f, 0.395f, 0.283f), vec3(russet));
        seasonalTint = mix(seasonalTint, change, vec3(colour));
        seasonalTint *= mix(vec3f(1f), vec3f(1.256f, 1.2f, 0.902f), vec3(canopy.z));
    }
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * seasonalTint, vertexOut.vColor.w);
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    vertexOut.foliageLevel = vec2f(0f, 1f);
    let tipRadius = mix(scene.innerRange, scene.tipRange, vertexIn.exterior);
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, distance(scene.plantEye,
            (scene.modelMatrix * instanceMatrix[3]).xyz));
    transformed *= sqrt(1f - fade);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.361f, length(vertexIn.position));
    let treeFrame = scene.modelMatrix;
    vertexOut.leafLayer = vec4f((branchSite - treeFrame[3].xyz), treeFrame[1][1u] * 10f);
    let localPoint = (instanceMatrix * vec4f(transformed, 1f)).xyz;
    vertexOut.tissueBase = (localPoint + vec3f(6f, 1f, 6f)) * 0.083333336f;
    let crownX = treeFrame[0].xyz;
    let crownY = treeFrame[1].xyz;
    let crownZ = treeFrame[2].xyz;
    let sideRay = cross(scene.sunBearing, crownY);
    let upRay = cross(crownZ, crownX);
    var strand = vec3f(dot(sideRay, crownZ), dot(scene.sunBearing, upRay), -dot(sideRay, crownX));
    if (dot(upRay, crownY) < 0f) {
        strand = -strand;
    }
    vertexOut.tissueRay = vec4f((normalize(strand) * 0.083333336f), vertexIn.standLayer + 0.25f * (1f - leafArea));
    if (vertexIn.uv.x >= 0f) {
        let seed = fract(treeFrame[3].xz * vec2f(0.713f, 0.427f));
        let family = fract(dot(seed, vec2f(5.067f, 7.341f))) - 0.5f;
        let lift = clamp(localPoint.y * 0.141f - 0.877f, -0.591f, 0.543f);
        let side = dot(localPoint.xz, seed.yx - vec2(0.5f));
        let age = family + 0.232f * side;
        let shade = 0.925f + 0.16f * seed.x + 0.071f * lift + 0.101f * side;
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * (vec3f(0.978f + 0.233f * age + 0.124f * lift, 1f,
                    1.053f - 0.246f * age - 0.118f * lift) * shade), vertexOut.vColor.w);
    }
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = instanceMatrix * vec4f(transformed, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
    worldPosition = vec4f(worldPosition.xyz + windShift, worldPosition.w);
    vertexOut.vWorldPosition = worldPosition.xyz;
    let shadowWorldNormal = transformNormalByInverseViewMatrix(transformedNormal, scene.viewMatrix);
    let shadowWorldPosition = worldPosition
        + vec4f((shadowWorldNormal * scene.directionalLightShadows[0].shadowNormalBias), 0f);
    vertexOut.vDirectionalShadowCoord = scene.directionalShadowMatrix[0] * shadowWorldPosition;
}
`

export const writeVertexTreeBladeDepth=`
fn writeVertex() {
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = scene.modelMatrix[3].xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + dot(instanceMatrix[3].xyz,
                vec3f(3.241f, 4.375f, 1.89f)));
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        let shootRankValue = shootRank >= canopy.x;
        var condition = shootRankValue;
        if (shootRankValue) {
            condition = vertexIn.uv.x >= 0f || canopy.x <= 0.001f;
        }
        if (condition) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
    }
    var transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    vertexOut.foliageLevel = vec2f(0f, 1f);
    let tipRadius = mix(scene.innerRange, scene.tipRange, vertexIn.exterior);
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, distance(scene.plantEye,
            (scene.modelMatrix * instanceMatrix[3]).xyz));
    transformed *= sqrt(1f - fade);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.361f, length(vertexIn.position));
    let treeFrame = scene.modelMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
}
`

export const writeVertexTreeLamina=`
fn writeVertex() {
    var seasonalTint = vec3f(1f);
    var leafArea = 1f;
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = scene.modelMatrix[3].xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + dot(instanceMatrix[3].xyz,
                vec3f(3.241f, 4.375f, 1.89f)));
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        let shootRankValue = shootRank >= canopy.x;
        var condition = shootRankValue;
        if (shootRankValue) {
            condition = vertexIn.uv.x >= 0f || canopy.x <= 0.001f;
        }
        if (condition) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
        leafArea = canopy.x;
        let young = step(3.5f, vertexIn.leafOrder.y);
        let gold = step(2.5f, vertexIn.leafOrder.y) - young;
        let colour = smoothstep(0.05f, 0.95f, canopy.y + 0.5f * (shootRank - 0.5f) * canopy.y);
        let russet = clamp(0.31f + 0.67f * treeSeed + 0.29f * (shootRank - 0.5f) - gold * 0.65f + young * 0.13f,
            0f, 1f);
        let change = mix(vec3f(3.08f, 1.07f, 0.433f), vec3f(2.23f, 0.395f, 0.283f), vec3(russet));
        seasonalTint = mix(seasonalTint, change, vec3(colour));
        seasonalTint *= mix(vec3f(1f), vec3f(1.256f, 1.2f, 0.902f), vec3(canopy.z));
    }
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * seasonalTint, vertexOut.vColor.w);
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    vertexOut.foliageLevel = vec2f(0f, 1f);
    let tipRadius = mix(scene.innerRange, scene.tipRange, vertexIn.exterior);
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, distance(scene.plantEye,
            (scene.modelMatrix * instanceMatrix[3]).xyz));
    transformed *= sqrt(1f - fade);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.361f, length(vertexIn.position));
    let treeFrame = scene.modelMatrix;
    vertexOut.leafLayer = vec4f((branchSite - treeFrame[3].xyz), treeFrame[1][1u] * 10f);
    let localPoint = (instanceMatrix * vec4f(transformed, 1f)).xyz;
    vertexOut.tissueBase = (localPoint + vec3f(6f, 1f, 6f)) * 0.083333336f;
    let crownX = treeFrame[0].xyz;
    let crownY = treeFrame[1].xyz;
    let crownZ = treeFrame[2].xyz;
    let sideRay = cross(scene.sunBearing, crownY);
    let upRay = cross(crownZ, crownX);
    var strand = vec3f(dot(sideRay, crownZ), dot(scene.sunBearing, upRay), -dot(sideRay, crownX));
    if (dot(upRay, crownY) < 0f) {
        strand = -strand;
    }
    vertexOut.tissueRay = vec4f((normalize(strand) * 0.083333336f), vertexIn.standLayer + 0.25f * (1f - leafArea));
    if (vertexIn.uv.x >= 0f) {
        let seed = fract(treeFrame[3].xz * vec2f(0.713f, 0.427f));
        let family = fract(dot(seed, vec2f(5.067f, 7.341f))) - 0.5f;
        let lift = clamp(localPoint.y * 0.141f - 0.877f, -0.591f, 0.543f);
        let side = dot(localPoint.xz, seed.yx - vec2(0.5f));
        let age = family + 0.232f * side;
        let shade = 0.925f + 0.16f * seed.x + 0.071f * lift + 0.101f * side;
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * (vec3f(0.978f + 0.233f * age + 0.124f * lift, 1f,
                    1.053f - 0.246f * age - 0.118f * lift) * shade), vertexOut.vColor.w);
    }
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    if (vertexIn.standLayer - floor(vertexIn.standLayer / 16f) * 16f > 12.5f) {
        let delta = branchSite - treeFrame[3].xyz;
        let girth = treeFrame[1][1u];
        let branchY = max(0f, delta.y / girth);
        let lower = 1f - smoothstep(4.42f, 9.13f, branchY);
        let age2 = max(0f, girth - 1.244f);
        windShift.y -= min(4.48f, branchY) * lower * age2 * 0.74f;
        let tangent = normalize(treeFrame[0].xz);
        let phase2 = dot(treeFrame[3].xz, vec2f(2.341f, 1.697f));
        let along = dot(delta.xz, tangent);
        let bend = sin(0.611f * along + phase2 + 0.831f * branchY);
        let shift = 0.404f * bend * smoothstep(0.476f, 3.163f, branchY) * lower;
        let windShiftValue = windShift.xz + tangent * shift;
        windShift.x = windShiftValue.x;
        windShift.z = windShiftValue.y;
        let side2 = vec2f(-tangent.y, tangent.x);
        let across = dot(delta.xz, side2);
        let span = length(delta.xz);
        let lift2 = 0.439f * smoothstep(1.46f, 3.57f, span) + 0.881f * smoothstep(4.56f, 8.21f, span)
            + 0.61f * smoothstep(2.41f, 4.73f, span) * (1f - smoothstep(1.22f, 1.42f, girth));
        let armY = delta.y + windShift.y;
        windShift.y += lift2 * (1f - smoothstep(3.584f, 7.972f, armY)) * smoothstep(1.06f, 2.02f, armY);
        let freeEnd = smoothstep(4.437f, 6.44f, delta.y + windShift.y) * lower;
        let wave = sin(0.463f * along + phase2 * 1.267f - 0.389f * across);
        let windShiftValue2 = windShift.xz + side2 * (0.388f * wave * freeEnd);
        windShift.x = windShiftValue2.x;
        windShift.z = windShiftValue2.y;
        windShift.y += freeEnd * (0.316f * sin(0.367f * across + phase2 * 0.763f) + 0.166f * wave);
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = instanceMatrix * vec4f(transformed, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
    worldPosition = vec4f(worldPosition.xyz + windShift, worldPosition.w);
    vertexOut.vWorldPosition = worldPosition.xyz;
    let shadowWorldNormal = transformNormalByInverseViewMatrix(transformedNormal, scene.viewMatrix);
    let shadowWorldPosition = worldPosition
        + vec4f((shadowWorldNormal * scene.directionalLightShadows[0].shadowNormalBias), 0f);
    vertexOut.vDirectionalShadowCoord = scene.directionalShadowMatrix[0] * shadowWorldPosition;
}
`

export const writeVertexTreeLaminaDepth=`
fn writeVertex() {
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = scene.modelMatrix[3].xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + dot(instanceMatrix[3].xyz,
                vec3f(3.241f, 4.375f, 1.89f)));
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        let shootRankValue = shootRank >= canopy.x;
        var condition = shootRankValue;
        if (shootRankValue) {
            condition = vertexIn.uv.x >= 0f || canopy.x <= 0.001f;
        }
        if (condition) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
    }
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    var transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    vertexOut.foliageLevel = vec2f(0f, 1f);
    let tipRadius = mix(scene.innerRange, scene.tipRange, vertexIn.exterior);
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, distance(scene.plantEye,
            (scene.modelMatrix * instanceMatrix[3]).xyz));
    transformed *= sqrt(1f - fade);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.361f, length(vertexIn.position));
    let treeFrame = scene.modelMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    if (vertexIn.standLayer - floor(vertexIn.standLayer / 16f) * 16f > 12.5f) {
        let delta = branchSite - treeFrame[3].xyz;
        let girth = treeFrame[1][1u];
        let branchY = max(0f, delta.y / girth);
        let lower = 1f - smoothstep(4.42f, 9.13f, branchY);
        let age = max(0f, girth - 1.244f);
        windShift.y -= min(4.48f, branchY) * lower * age * 0.74f;
        let tangent = normalize(treeFrame[0].xz);
        let phase2 = dot(treeFrame[3].xz, vec2f(2.341f, 1.697f));
        let along = dot(delta.xz, tangent);
        let bend = sin(0.611f * along + phase2 + 0.831f * branchY);
        let shift = 0.404f * bend * smoothstep(0.476f, 3.163f, branchY) * lower;
        let windShiftValue = windShift.xz + tangent * shift;
        windShift.x = windShiftValue.x;
        windShift.z = windShiftValue.y;
        let side = vec2f(-tangent.y, tangent.x);
        let across = dot(delta.xz, side);
        let span = length(delta.xz);
        let lift = 0.439f * smoothstep(1.46f, 3.57f, span) + 0.881f * smoothstep(4.56f, 8.21f, span)
            + 0.61f * smoothstep(2.41f, 4.73f, span) * (1f - smoothstep(1.22f, 1.42f, girth));
        let armY = delta.y + windShift.y;
        windShift.y += lift * (1f - smoothstep(3.584f, 7.972f, armY)) * smoothstep(1.06f, 2.02f, armY);
        let freeEnd = smoothstep(4.437f, 6.44f, delta.y + windShift.y) * lower;
        let wave = sin(0.463f * along + phase2 * 1.267f - 0.389f * across);
        let windShiftValue2 = windShift.xz + side * (0.388f * wave * freeEnd);
        windShift.x = windShiftValue2.x;
        windShift.z = windShiftValue2.y;
        windShift.y += freeEnd * (0.316f * sin(0.367f * across + phase2 * 0.763f) + 0.166f * wave);
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
}
`

export const surfaceUVRoad=`
fn surfaceUV(uv: vec2f, ray: vec2f, gx: vec2f, gy: vec2f) -> vec2f {
    if (dot(ray, ray) < 0.000000001f) {
        return uv;
    }
    var depth = 0.5f;
    var level = 1f;
    let stepHeight = 0.06666667f;
    var i = 0i;
    loop {
        if (i < 15i) {
            depth -= stepHeight;
            let altitude = textureSampleGrad(reliefMapTexture, reliefMapSampler, uv + ray * depth, gx, gy).y;
            let d = depth + 0.5f - altitude;
            if (d <= 0f) {
                depth += stepHeight * clamp(-d / max(0.0001f, level - d), 0f, 1f);
                break;
            }
            level = d;
            continue;
        } else {
            break;
        }
        continuing {
            i += 1i;
        }
    }
    return uv + ray * depth;
}
`

export const writeVertexNoRelief=`
fn writeVertex() {
    var seasonalTint = vec3f(1f);
    var leafArea = 1f;
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = scene.modelMatrix[3].xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + dot(instanceMatrix[3].xyz,
                vec3f(3.241f, 4.375f, 1.89f)));
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        let shootRankValue = shootRank >= canopy.x;
        var condition = shootRankValue;
        if (shootRankValue) {
            condition = vertexIn.uv.x >= 0f || canopy.x <= 0.001f;
        }
        if (condition) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
        leafArea = canopy.x;
        let young = step(3.5f, vertexIn.leafOrder.y);
        let gold = step(2.5f, vertexIn.leafOrder.y) - young;
        let colour = smoothstep(0.05f, 0.95f, canopy.y + 0.5f * (shootRank - 0.5f) * canopy.y);
        let russet = clamp(0.31f + 0.67f * treeSeed + 0.29f * (shootRank - 0.5f) - gold * 0.65f + young * 0.13f,
            0f, 1f);
        let change = mix(vec3f(3.08f, 1.07f, 0.433f), vec3f(2.23f, 0.395f, 0.283f), vec3(russet));
        seasonalTint = mix(seasonalTint, change, vec3(colour));
        seasonalTint *= mix(vec3f(1f), vec3f(1.256f, 1.2f, 0.902f), vec3(canopy.z));
    }
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * seasonalTint, vertexOut.vColor.w);
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    vertexOut.foliageLevel = vec2f(0f, 1f);
    let tipRadius = mix(scene.innerRange, scene.tipRange, vertexIn.exterior);
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, distance(scene.plantEye,
            (scene.modelMatrix * instanceMatrix[3]).xyz));
    transformed *= sqrt(1f - fade);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.361f, length(vertexIn.position));
    let treeFrame = scene.modelMatrix;
    vertexOut.leafLayer = vec4f((branchSite - treeFrame[3].xyz), treeFrame[1][1u] * 10f);
    let localPoint = (instanceMatrix * vec4f(transformed, 1f)).xyz;
    vertexOut.tissueBase = (localPoint + vec3f(6f, 1f, 6f)) * 0.083333336f;
    let crownX = treeFrame[0].xyz;
    let crownY = treeFrame[1].xyz;
    let crownZ = treeFrame[2].xyz;
    let sideRay = cross(scene.sunBearing, crownY);
    let upRay = cross(crownZ, crownX);
    var strand = vec3f(dot(sideRay, crownZ), dot(scene.sunBearing, upRay), -dot(sideRay, crownX));
    if (dot(upRay, crownY) < 0f) {
        strand = -strand;
    }
    vertexOut.tissueRay = vec4f((normalize(strand) * 0.083333336f), vertexIn.standLayer + 0.25f * (1f - leafArea));
    if (vertexIn.uv.x >= 0f) {
        let seed = fract(treeFrame[3].xz * vec2f(0.713f, 0.427f));
        let family = fract(dot(seed, vec2f(5.067f, 7.341f))) - 0.5f;
        let lift = clamp(localPoint.y * 0.141f - 0.877f, -0.591f, 0.543f);
        let side = dot(localPoint.xz, seed.yx - vec2(0.5f));
        let age = family + 0.232f * side;
        let shade = 0.925f + 0.16f * seed.x + 0.071f * lift + 0.101f * side;
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * (vec3f(0.978f + 0.233f * age + 0.124f * lift, 1f,
                    1.053f - 0.246f * age - 0.118f * lift) * shade), vertexOut.vColor.w);
    }
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    if (vertexIn.standLayer - floor(vertexIn.standLayer / 16f) * 16f > 12.5f) {
        let delta = branchSite - treeFrame[3].xyz;
        let girth = treeFrame[1][1u];
        let branchY = max(0f, delta.y / girth);
        let lower = 1f - smoothstep(4.42f, 9.13f, branchY);
        let age2 = max(0f, girth - 1.244f);
        windShift.y -= min(4.48f, branchY) * lower * age2 * 0.74f;
        let tangent = normalize(treeFrame[0].xz);
        let phase2 = dot(treeFrame[3].xz, vec2f(2.341f, 1.697f));
        let along = dot(delta.xz, tangent);
        let bend = sin(0.611f * along + phase2 + 0.831f * branchY);
        let shift = 0.404f * bend * smoothstep(0.476f, 3.163f, branchY) * lower;
        let windShiftValue = windShift.xz + tangent * shift;
        windShift.x = windShiftValue.x;
        windShift.z = windShiftValue.y;
        let side2 = vec2f(-tangent.y, tangent.x);
        let across = dot(delta.xz, side2);
        let span = length(delta.xz);
        let lift2 = 0.439f * smoothstep(1.46f, 3.57f, span) + 0.881f * smoothstep(4.56f, 8.21f, span)
            + 0.61f * smoothstep(2.41f, 4.73f, span) * (1f - smoothstep(1.22f, 1.42f, girth));
        let armY = delta.y + windShift.y;
        windShift.y += lift2 * (1f - smoothstep(3.584f, 7.972f, armY)) * smoothstep(1.06f, 2.02f, armY);
        let freeEnd = smoothstep(4.437f, 6.44f, delta.y + windShift.y) * lower;
        let wave = sin(0.463f * along + phase2 * 1.267f - 0.389f * across);
        let windShiftValue2 = windShift.xz + side2 * (0.388f * wave * freeEnd);
        windShift.x = windShiftValue2.x;
        windShift.z = windShiftValue2.y;
        windShift.y += freeEnd * (0.316f * sin(0.367f * across + phase2 * 0.763f) + 0.166f * wave);
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = instanceMatrix * vec4f(transformed, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
    worldPosition = vec4f(worldPosition.xyz + windShift, worldPosition.w);
    vertexOut.vWorldPosition = worldPosition.xyz;
    let shadowWorldNormal = transformNormalByInverseViewMatrix(transformedNormal, scene.viewMatrix);
    let shadowWorldPosition = worldPosition
        + vec4f((shadowWorldNormal * scene.directionalLightShadows[0].shadowNormalBias), 0f);
    vertexOut.vDirectionalShadowCoord = scene.directionalShadowMatrix[0] * shadowWorldPosition;
}
`

export const writeVertexLow=`
fn writeVertex() {
    if (vertexIn.leafOrder.y > 0.5f && vertexIn.leafOrder.y < 4.5f) {
        let treeBase = scene.modelMatrix[3].xz;
        let phase = treePhase(treeBase);
        let treeSeed = treePhase(treeBase.yx + vec2f(0.5f, 1.5f));
        let shootRank = fract((vertexIn.leafOrder.x + 0.5f) / 256f + treeSeed + dot(instanceMatrix[3].xyz,
                vec3f(3.241f, 4.375f, 1.89f)));
        var canopy = canopyCycle(scene.canopyDay + 26f * (phase - 0.5f));
        if (vertexIn.leafOrder.y > 3.5f && treeSeed > 0.62f) {
            let late = scene.canopyDay + 26f * (phase - 0.5f);
            if (late > 218f) {
                canopy.x = smoothstep(269f, 302f, late);
            }
        }
        let shootRankValue = shootRank >= canopy.x;
        var condition = shootRankValue;
        if (shootRankValue) {
            condition = vertexIn.uv.x >= 0f || canopy.x <= 0.001f;
        }
        if (condition) {
            vertexOut.position = vec4f(2f, 2f, 2f, 1f);
            return;
        }
    }
    var transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    vertexOut.foliageLevel = vec2f(0f, 1f);
    let tipRadius = mix(scene.innerRange, scene.tipRange, vertexIn.exterior);
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, distance(scene.plantEye,
            (scene.modelMatrix * instanceMatrix[3]).xyz));
    transformed *= sqrt(1f - fade);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.361f, length(vertexIn.position));
    let treeFrame = scene.modelMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    if (vertexIn.standLayer - floor(vertexIn.standLayer / 16f) * 16f > 12.5f) {
        let delta = branchSite - treeFrame[3].xyz;
        let girth = treeFrame[1][1u];
        let branchY = max(0f, delta.y / girth);
        let lower = 1f - smoothstep(4.42f, 9.13f, branchY);
        let age = max(0f, girth - 1.244f);
        windShift.y -= min(4.48f, branchY) * lower * age * 0.74f;
        let tangent = normalize(treeFrame[0].xz);
        let phase2 = dot(treeFrame[3].xz, vec2f(2.341f, 1.697f));
        let along = dot(delta.xz, tangent);
        let bend = sin(0.611f * along + phase2 + 0.831f * branchY);
        let shift = 0.404f * bend * smoothstep(0.476f, 3.163f, branchY) * lower;
        let windShiftValue = windShift.xz + tangent * shift;
        windShift.x = windShiftValue.x;
        windShift.z = windShiftValue.y;
        let side = vec2f(-tangent.y, tangent.x);
        let across = dot(delta.xz, side);
        let span = length(delta.xz);
        let lift = 0.439f * smoothstep(1.46f, 3.57f, span) + 0.881f * smoothstep(4.56f, 8.21f, span)
            + 0.61f * smoothstep(2.41f, 4.73f, span) * (1f - smoothstep(1.22f, 1.42f, girth));
        let armY = delta.y + windShift.y;
        windShift.y += lift * (1f - smoothstep(3.584f, 7.972f, armY)) * smoothstep(1.06f, 2.02f, armY);
        let freeEnd = smoothstep(4.437f, 6.44f, delta.y + windShift.y) * lower;
        let wave = sin(0.463f * along + phase2 * 1.267f - 0.389f * across);
        let windShiftValue2 = windShift.xz + side * (0.388f * wave * freeEnd);
        windShift.x = windShiftValue2.x;
        windShift.z = windShiftValue2.y;
        windShift.y += freeEnd * (0.316f * sin(0.367f * across + phase2 * 0.763f) + 0.166f * wave);
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
}
`
