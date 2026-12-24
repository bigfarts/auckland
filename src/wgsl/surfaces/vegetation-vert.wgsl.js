import * as Projection from './projection.wgsl.js'

export const garden=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    vertexOut.shoot = vertexIn.uv;
    var transformed = vertexIn.position;
    let p = (scene.modelMatrix * vec4f(vertexIn.position, 1f)).xyz;
    let gust = sin(scene.windTime * 1.4f + dot(p, vec3f(0.45f, 0.14f, 0.21f)));
    let ripple = sin(scene.windTime * 3.3f + p.x * 2.6f + p.y * 1.7f + p.z * 0.97f);
    let leafWind = (0.019f * gust + 0.005f * ripple) * (0.6f + 0.4f * sin(scene.windTime * 0.91f + p.z * 0.28f));
    let sway = vec3f(1f, 0.31f, 0.43f) * leafWind * smoothstep(0f, 1.35f, scene.windTime) * 0.72f;
    transformed += sway * (0.25f + 0.75f * vertexIn.uv.y);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const plantBed=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.bedSeason = lawnCycle(scene.bedDate);
    vertexOut.bedPosition = surveyGrass((scene.modelMatrix * vec4f(vertexIn.position, 1f)).xyz);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const plantLitter=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    transformed.x += 0.008f * vertexIn.uv.y * sin(dot(vertexIn.position.xz, vec2f(0.75f, 0.57f)) + scene.windTime
        * 1.4f) * smoothstep(0f, 1.4f, scene.windTime);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const plantDuff=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    var instanceMatrix: mat4x4f;
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    vertexOut.vColor.z = vertexIn.color.z * vertexIn.instanceColor.y;
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    let stem = (scene.modelMatrix * instanceMatrix[3]).xyz;
    let r = vertexIn.instanceColor.z * scene.lawnReach;
    var unit = vertexIn.uv;
    let item = floor(0.5f * unit.x);
    unit.x -= item * 2f;
    var grain = fract(instanceMatrix[3].xzz * vec3f(3.171f, 0.2461f, 0.972f) + vec3(item * 3.91f));
    grain += vec3(dot(grain, grain.zxy + vec3(21.043f)));
    grain = fract((grain.xyx + grain.zzz) * grain.yzx);
    let transformedValue = transformed.xz * (vec2(0.51f) + grain.xz * 0.766f);
    transformed.x = transformedValue.x;
    transformed.z = transformedValue.y;
    let transformedValue2 = transformed.xz + (grain.yx - vec2(0.5f)) * 0.132f;
    transformed.x = transformedValue2.x;
    transformed.z = transformedValue2.y;
    transformed.y *= 0.546f + 0.921f * grain.z;
    transformed *= smoothstep(0.091f, 0.283f, grain.y);
    var leafDetailChoice: f32;
    if (vertexIn.uv.x < 0f) {
        leafDetailChoice = -1f;
    } else {
        leafDetailChoice = unit.x;
    }
    vertexOut.leafDetail = vec3f(leafDetailChoice, unit.y, grain.z);
    transformed *= 1f - smoothstep(r * 0.687f, r, distance(scene.plantEye, stem));
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    mvPosition = scene.modelViewMatrix * mvPosition;
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = instanceMatrix * vec4f(transformed, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const plantChip=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    var instanceMatrix: mat4x4f;
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    vertexOut.vColor.z = vertexIn.color.z * vertexIn.instanceColor.y;
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    let stem = (scene.modelMatrix * instanceMatrix[3]).xyz;
    let r = vertexIn.instanceColor.z * scene.lawnReach;
    transformed *= 1f - smoothstep(r * 0.687f, r, distance(scene.plantEye, stem));
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    mvPosition = scene.modelViewMatrix * mvPosition;
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = instanceMatrix * vec4f(transformed, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const plantGrass=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    var instanceMatrix: mat4x4f;
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    vertexOut.vColor.z = vertexIn.color.z * vertexIn.instanceColor.y;
    let season = lawnCycle(scene.turfDay);
    let span = vertexIn.instanceColor.z;
    var growth = 0f;
    if (span < 0f) {
        let vigour = clamp(0.73f + 0.62f * (0.929f - vertexIn.instanceColor.x) - 0.194f * season.x, 0.07f, 1f);
        let straw = season.y * (0.927f - 0.795f * vigour);
        // The last row of roots is narrow enough to lose part of its
        // height to the edge clearance limit. Restore only that loss.
        // The next row still has its full height despite a narrow base.
        let radius2 = dot(instanceMatrix[0].xz, instanceMatrix[0].xz);
        let clipped = max(0f, 0.675f - instanceMatrix[1].y);
        let missed = clipped * (1f - smoothstep(0.023f, 0.32f, radius2));
        let tip = max(0f, vertexIn.position.y);
        let leaf = 0.025f + 0.079f * vigour - 0.016f * straw;
        growth = min(0.031f, tip * (leaf + missed * 0.967f));
        let old = smoothstep(-0.024f, 0.056f, vertexIn.color.x - vertexIn.color.y);
        let light = clamp(0.223f + 5.59f * vertexIn.color.y, 0.427f, 1.229f) * vertexIn.instanceColor.y;
        let cutPigmentResult = cutPigment(season.x, vigour, straw);
        vertexOut.vColor = vec4f(cutPigmentResult * light, vertexOut.vColor.w);
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * mix(vec3f(1f), vec3f(1.469f, 0.914f, 0.978f), vec3(old)),
            vertexOut.vColor.w);
        vertexOut.turfCover = -0.927f - 0.083f * vertexIn.instanceColor.y;
    } else {
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * mix(vec3f(0.966f, 0.962f, 0.814f), vec3f(1.336f, 0.967f,
                    0.846f), vec3(season.y)), vertexOut.vColor.w);
        vertexOut.turfCover = select(1f, 0.752f, span > 1f);
    }
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    let stem = (scene.modelMatrix * instanceMatrix[3]).xyz;
    let r = abs(vertexIn.instanceColor.z) * scene.lawnReach;
    let close = 1f - smoothstep(r * select(0.641f, 0.677f, vertexIn.instanceColor.z < 0f), r,
        distance(scene.plantEye, stem));
    let gust = sin(dot(stem.xz, vec2f(1.673f, 0.49f)) + scene.windTime * 2.57f);
    if (scene.groveWeather < 0.5f) {
        transformed.x += vertexIn.uv.y * vertexIn.uv.y * gust * 0.0073f * smoothstep(0f, 1.35f, scene.windTime);
    }
    transformed.y *= close;
    let transformedValue = transformed.xz * mix(select(0.54f, 0.918f, vertexIn.instanceColor.z < 0f), 1f, close);
    transformed.x = transformedValue.x;
    transformed.z = transformedValue.y;
    let foot = (scene.modelMatrix * instanceMatrix * vec4f(vertexIn.position, 1f)).xyz;
    let footValue = surveyGrass(foot) / vec2(2.1f);
    vertexOut.vergeUV = vec4f(footValue, vertexIn.uv.x, vertexIn.uv.y);
    // Raise the tips after the terrain transform. Roots, lean and
    // wind deflection all retain their tested lateral clearances.
    var tuft = instanceMatrix * vec4f(transformed, 1f);
    tuft.y += growth * close;
    let windShift = grassWind(stem, transformed.y * instanceMatrix[1][1u], vertexIn.uv.y);
    var mvPosition = scene.modelViewMatrix * tuft;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = scene.modelMatrix * tuft;
    worldPosition = vec4f(worldPosition.xyz + windShift, worldPosition.w);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const winterGlass=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    var railDir = vertexIn.normal.zx * vec2f(1f, -1f);
    railDir *= inverseSqrt(max(0.002f, dot(railDir, railDir)));
    vertexOut.glassPoint = vec4f(dot(vertexIn.position.xz, railDir), vertexIn.position.y, 0f, 0f);
    vertexOut.winterUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const winterWater=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.basinUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const winterPetal=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.leafCoord = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const canopy=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    let heart = (scene.modelMatrix * instanceMatrix[3]).xyz;
    let seed = fract(heart.xzz * vec3f(0.271f, 0.786f, 0.496f));
    let barkPointChoice = mat3x3f(scene.modelMatrix[0].xyz, scene.modelMatrix[1].xyz, scene.modelMatrix[2].xyz)
        * (mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz) * vertexIn.position);
    vertexOut.barkPoint = vec4f((barkPointChoice + seed * 17f), instanceMatrix[1][1u] * vertexIn.position.y);
    let girth = 0.5f * (length(instanceMatrix[0].xyz) + length(instanceMatrix[2].xyz));
    let scale = vec2f(clamp(floor(girth + 0.46f), 1f, 3f), clamp(instanceMatrix[1][1u], 0.53f, 2.971f));
    var coord = vertexIn.uv * scale;
    if (scene.barkType.z > 0.5f) {
        coord = vec2f(0.71f * coord.y, -coord.x);
    }
    vertexOut.vMapUv = coord + seed.xy;
    vertexOut.vNormalMapUv = vertexOut.vMapUv;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    if (vertexIn.instanceColor.y < 0f) {
        let phase = -1f - vertexIn.instanceColor.y;
        let grain = 0.864f + (phase - floor(phase / 8f) * 8f) * 0.049f;
        let tint = (phase - floor(phase / 19f) * 19f) * 0.017f - 0.124f;
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * (vec3f(1f + tint, 1f, 1f - tint * 0.37f) * grain),
            vertexOut.vColor.w);
    } else {
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    }
    if (vertexIn.uv.y < -10f) {
        let spring = smoothstep(239f, 273f, scene.budDay) * (1f - smoothstep(284f, 294f, scene.budDay));
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * mix(vec3f(0.72f, 0.49f, 0.313f),
                vec3f(2.13f, 3.57f, 1.19f), vec3(spring)), vertexOut.vColor.w);
    }
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    let result3 = vertexIn.instanceColor.y < 0f;
    var condition = result3;
    if (result3) {
        let result4 = vertexIn.position.y < 0.544f;
        var condition2 = result4;
        if (!result4) {
            condition2 = vertexIn.instanceColor.y < -456.5f && vertexIn.position.y
                * instanceMatrix[1][1u] < 0.741f;
        }
        var condition3 = condition2;
        if (!condition2) {
            condition3 = vertexIn.instanceColor.y < -1245640.5f && vertexIn.position.y
                * instanceMatrix[1][1u] < 2.829f;
        }
        condition = condition3;
    }
    if (condition) {
        let mode = floor((-1f - vertexIn.instanceColor.y) / 152f);
        let unit = instanceMatrix[1][1u];
        let axes = mat2x2f(vec2f(instanceMatrix[0].xz), vec2f(instanceMatrix[2].xz));
        let crossSection = axes * vertexIn.position.xz;
        let radial = crossSection + instanceMatrix[1].xz * vertexIn.position.y;
        var slide = vec2f(0f);
        var bury = 0f;
        var grade = vertexIn.instanceColor.xz;
        if (mode == 2f) {
            let taper = smoothstep(0.068f, 0.384f, -vertexIn.position.y);
            slide = radial * (-0.794f * taper);
            bury = 0.298f * taper;
        } else {
            if (mode >= 3f) {
                let modeValue = mode - 3f;
                let edge = modeValue - floor(modeValue / 8192f) * 8192f;
                let rail = floor((mode - 3f) / 8192f) * 0.348f;
                let bearing = (edge - floor(edge / 64f) * 64f) * 0.09817477f;
                let axis = vec2f(cos(bearing), sin(bearing));
                let room = floor(edge / 64f) * 0.016f;
                let reach = max(0f, dot(axis, radial) - 0.64f * room);
                slide = -axis * reach * reach / vec2(0.36f * room + reach) * (1f - smoothstep(0.177f, 0.741f,
                        vertexIn.position.y * unit - rail));
                if (grade.x > 6f) {
                    let code = floor(grade * 0.25f + vec2(0.5f));
                    grade -= code * 4f;
                    let turn = (code.x - 2f) * 0.09817477f;
                    let side = vec2f(cos(turn), sin(turn));
                    let limit = (code.y - 2f) * 0.016f;
                    let excess = max(0f, dot(side, radial + slide) - 0.64f * limit);
                    slide -= side * excess * excess / vec2(0.36f * limit + excess) * (1f - smoothstep(0.177f,
                            0.741f, vertexIn.position.y * unit));
                }
            }
        }
        let height = dot(grade, crossSection + slide);
        let anchor = smoothstep(-1.218f, -0.507f, vertexIn.position.y) * (1f - smoothstep(-0.021f, 0.544f,
                vertexIn.position.y));
        let rise = (anchor * clamp(height, -1.634f, 0.249f) - bury) / unit;
        transformed.y += rise;
        let transformedValue = transformed.xz + akuInverse2(axes) * (slide - instanceMatrix[1].xz * rise);
        transformed.x = transformedValue.x;
        transformed.z = transformedValue.y;
        if (mode == 1f) {
            transformed.y = max(transformed.y, -0.413f / unit);
        }
    }
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(true);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    var windShift = vec3f(0f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = 0f;
    let treeFrame = scene.modelMatrix * instanceMatrix;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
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
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const treeWoodPlane0=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    let heart = (scene.modelMatrix * instanceMatrix[3]).xyz;
    let seed = fract(heart.xzz * vec3f(0.271f, 0.786f, 0.496f));
    let barkPointChoice = mat3x3f(scene.modelMatrix[0].xyz, scene.modelMatrix[1].xyz, scene.modelMatrix[2].xyz)
        * (mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz) * vertexIn.position);
    vertexOut.barkPoint = vec4f((barkPointChoice + seed * 17f), instanceMatrix[1][1u] * vertexIn.position.y);
    let girth = 0.5f * (length(instanceMatrix[0].xyz) + length(instanceMatrix[2].xyz));
    let scale = vec2f(clamp(floor(girth + 0.46f), 1f, 3f), clamp(instanceMatrix[1][1u], 0.53f, 2.971f));
    var coord = vertexIn.uv * scale;
    if (scene.barkType.z > 0.5f) {
        coord = vec2f(0.71f * coord.y, -coord.x);
    }
    vertexOut.vMapUv = coord + seed.xy;
    vertexOut.vNormalMapUv = vertexOut.vMapUv;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    if (vertexIn.instanceColor.y < 0f) {
        let phase = -1f - vertexIn.instanceColor.y;
        let grain = 0.864f + (phase - floor(phase / 8f) * 8f) * 0.049f;
        let tint = (phase - floor(phase / 19f) * 19f) * 0.017f - 0.124f;
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * (vec3f(1f + tint, 1f, 1f - tint * 0.37f) * grain),
            vertexOut.vColor.w);
    } else {
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    }
    if (vertexIn.uv.y < -10f) {
        let spring = smoothstep(239f, 273f, scene.budDay) * (1f - smoothstep(284f, 294f, scene.budDay));
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * mix(vec3f(0.72f, 0.49f, 0.313f),
                vec3f(2.13f, 3.57f, 1.19f), vec3(spring)), vertexOut.vColor.w);
    }
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    let result3 = vertexIn.instanceColor.y < 0f;
    var condition = result3;
    if (result3) {
        let result4 = vertexIn.position.y < 0.544f;
        var condition2 = result4;
        if (!result4) {
            condition2 = vertexIn.instanceColor.y < -456.5f && vertexIn.position.y
                * instanceMatrix[1][1u] < 0.741f;
        }
        var condition3 = condition2;
        if (!condition2) {
            condition3 = vertexIn.instanceColor.y < -1245640.5f && vertexIn.position.y
                * instanceMatrix[1][1u] < 2.829f;
        }
        condition = condition3;
    }
    if (condition) {
        let mode = floor((-1f - vertexIn.instanceColor.y) / 152f);
        let unit = instanceMatrix[1][1u];
        let axes = mat2x2f(vec2f(instanceMatrix[0].xz), vec2f(instanceMatrix[2].xz));
        let crossSection = axes * vertexIn.position.xz;
        let radial = crossSection + instanceMatrix[1].xz * vertexIn.position.y;
        var slide = vec2f(0f);
        var bury = 0f;
        var grade = vertexIn.instanceColor.xz;
        if (mode == 2f) {
            let taper = smoothstep(0.068f, 0.384f, -vertexIn.position.y);
            slide = radial * (-0.794f * taper);
            bury = 0.298f * taper;
        } else {
            if (mode >= 3f) {
                let modeValue = mode - 3f;
                let edge = modeValue - floor(modeValue / 8192f) * 8192f;
                let rail = floor((mode - 3f) / 8192f) * 0.348f;
                let bearing = (edge - floor(edge / 64f) * 64f) * 0.09817477f;
                let axis = vec2f(cos(bearing), sin(bearing));
                let room = floor(edge / 64f) * 0.016f;
                let reach = max(0f, dot(axis, radial) - 0.64f * room);
                slide = -axis * reach * reach / vec2(0.36f * room + reach) * (1f - smoothstep(0.177f, 0.741f,
                        vertexIn.position.y * unit - rail));
                if (grade.x > 6f) {
                    let code = floor(grade * 0.25f + vec2(0.5f));
                    grade -= code * 4f;
                    let turn = (code.x - 2f) * 0.09817477f;
                    let side = vec2f(cos(turn), sin(turn));
                    let limit = (code.y - 2f) * 0.016f;
                    let excess = max(0f, dot(side, radial + slide) - 0.64f * limit);
                    slide -= side * excess * excess / vec2(0.36f * limit + excess) * (1f - smoothstep(0.177f,
                            0.741f, vertexIn.position.y * unit));
                }
            }
        }
        let height = dot(grade, crossSection + slide);
        let anchor = smoothstep(-1.218f, -0.507f, vertexIn.position.y) * (1f - smoothstep(-0.021f, 0.544f,
                vertexIn.position.y));
        let rise = (anchor * clamp(height, -1.634f, 0.249f) - bury) / unit;
        transformed.y += rise;
        let transformedValue = transformed.xz + akuInverse2(axes) * (slide - instanceMatrix[1].xz * rise);
        transformed.x = transformedValue.x;
        transformed.z = transformedValue.y;
        if (mode == 1f) {
            transformed.y = max(transformed.y, -0.413f / unit);
        }
    }
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(true);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    var windShift = vec3f(0f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = 0f;
    let treeFrame = scene.modelMatrix * instanceMatrix;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    }
    if (vertexIn.standLayer - floor(vertexIn.standLayer / 16f) * 16f > 12.5f) {
        let delta = branchSite - treeFrame[3].xyz;
        let girth2 = treeFrame[1][1u];
        let branchY = max(0f, delta.y / girth2);
        let lower = 1f - smoothstep(4.42f, 9.13f, branchY);
        let age = max(0f, girth2 - 1.244f);
        windShift.y -= min(4.48f, branchY) * lower * age * 0.74f;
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
        let lift = 0.439f * smoothstep(1.46f, 3.57f, span) + 0.881f * smoothstep(4.56f, 8.21f, span)
            + 0.61f * smoothstep(2.41f, 4.73f, span) * (1f - smoothstep(1.22f, 1.42f, girth2));
        let armY = delta.y + windShift.y;
        windShift.y += lift * (1f - smoothstep(3.584f, 7.972f, armY)) * smoothstep(1.06f, 2.02f, armY);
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
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const treeWoodPalm0=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    let foot = (scene.modelMatrix * instanceMatrix[3]).xyz;
    let seed = fract(foot.xzz * vec3f(0.141f, 0.263f, 0.529f));
    vertexOut.barkPoint = vec4f((mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz)
            * vertexIn.position + seed * 17f), vertexIn.position.y);
    vertexOut.vMapUv = vec2f(vertexIn.uv.x - floor(vertexIn.uv.x / 16f) * 16f, vertexIn.uv.y);
    if (vertexIn.uv.x >= 80f) {
        vertexOut.vMapUv = vec2f(3.42f * vertexOut.vMapUv.y, -vertexOut.vMapUv.x);
    }
    vertexOut.vMapUv += seed.xy;
    vertexOut.vNormalMapUv = vertexOut.vMapUv;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    if (vertexIn.instanceColor.y < 0f) {
        let phase = -1f - vertexIn.instanceColor.y;
        let grain = 0.864f + (phase - floor(phase / 8f) * 8f) * 0.049f;
        let tint = (phase - floor(phase / 19f) * 19f) * 0.017f - 0.124f;
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * (vec3f(1f + tint, 1f, 1f - tint * 0.37f) * grain),
            vertexOut.vColor.w);
    } else {
        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    }
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    let result3 = vertexIn.instanceColor.y < 0f;
    var condition = result3;
    if (result3) {
        let result4 = vertexIn.position.y < 0.544f;
        var condition2 = result4;
        if (!result4) {
            condition2 = vertexIn.instanceColor.y < -456.5f && vertexIn.position.y
                * instanceMatrix[1][1u] < 0.741f;
        }
        var condition3 = condition2;
        if (!condition2) {
            condition3 = vertexIn.instanceColor.y < -1245640.5f && vertexIn.position.y
                * instanceMatrix[1][1u] < 2.829f;
        }
        condition = condition3;
    }
    if (condition) {
        let mode = floor((-1f - vertexIn.instanceColor.y) / 152f);
        let unit = instanceMatrix[1][1u];
        let axes = mat2x2f(vec2f(instanceMatrix[0].xz), vec2f(instanceMatrix[2].xz));
        let crossSection = axes * vertexIn.position.xz;
        let radial = crossSection + instanceMatrix[1].xz * vertexIn.position.y;
        var slide = vec2f(0f);
        var bury = 0f;
        var grade = vertexIn.instanceColor.xz;
        if (mode == 2f) {
            let taper = smoothstep(0.068f, 0.384f, -vertexIn.position.y);
            slide = radial * (-0.794f * taper);
            bury = 0.298f * taper;
        } else {
            if (mode >= 3f) {
                let modeValue = mode - 3f;
                let edge = modeValue - floor(modeValue / 8192f) * 8192f;
                let rail = floor((mode - 3f) / 8192f) * 0.348f;
                let bearing = (edge - floor(edge / 64f) * 64f) * 0.09817477f;
                let axis = vec2f(cos(bearing), sin(bearing));
                let room = floor(edge / 64f) * 0.016f;
                let reach = max(0f, dot(axis, radial) - 0.64f * room);
                slide = -axis * reach * reach / vec2(0.36f * room + reach) * (1f - smoothstep(0.177f, 0.741f,
                        vertexIn.position.y * unit - rail));
                if (grade.x > 6f) {
                    let code = floor(grade * 0.25f + vec2(0.5f));
                    grade -= code * 4f;
                    let turn = (code.x - 2f) * 0.09817477f;
                    let side = vec2f(cos(turn), sin(turn));
                    let limit = (code.y - 2f) * 0.016f;
                    let excess = max(0f, dot(side, radial + slide) - 0.64f * limit);
                    slide -= side * excess * excess / vec2(0.36f * limit + excess) * (1f - smoothstep(0.177f,
                            0.741f, vertexIn.position.y * unit));
                }
            }
        }
        let height = dot(grade, crossSection + slide);
        let anchor = smoothstep(-1.218f, -0.507f, vertexIn.position.y) * (1f - smoothstep(-0.021f, 0.544f,
                vertexIn.position.y));
        let rise = (anchor * clamp(height, -1.634f, 0.249f) - bury) / unit;
        transformed.y += rise;
        let transformedValue = transformed.xz + akuInverse2(axes) * (slide - instanceMatrix[1].xz * rise);
        transformed.x = transformedValue.x;
        transformed.z = transformedValue.y;
        if (mode == 1f) {
            transformed.y = max(transformed.y, -0.413f / unit);
        }
    }
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(true);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    var windShift = vec3f(0f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = 0f;
    let treeFrame = scene.modelMatrix * instanceMatrix;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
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
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const treeWoodStone0=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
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
    vertexOut.stonePosition = (scene.modelMatrix * instanceMatrix * vec4f(vertexIn.position, 1f)).xyz;
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    mvPosition = scene.modelViewMatrix * mvPosition;
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = instanceMatrix * vec4f(transformed, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const canopyTinted=`
@vertex
fn main(stageData: VertexInput) -> VertexOutput {
    vertexIn = stageData;
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    writeVertex();
${Projection.clipSpace}
}
`

export const treeBush=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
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
    let close = smoothstep(0.696f, 1.567f, gap);
    let transformed = mix(vertexIn.shootRoot.xyz, vertexIn.position, vec3(mix(0.598f * close, 1f, fade)));
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.337f, length(vertexIn.position - vertexIn.shootRoot.xyz));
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
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const canopyTreeFlax0=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    var transformedNormal = vertexIn.normal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    var bloom = 1f;
    if (vertexIn.uv.x <= -32768f) {
        let habit = floor(-vertexIn.uv.x / 32768f);
        let result3 = -vertexIn.uv.x;
        let floorResult = floor(vertexIn.uv.y / 512f);
        let anchor = (vec3f(result3 - floor(result3 / 512f) * 512f, vertexIn.uv.y - floor(vertexIn.uv.y / 512f)
                * 512f, floorResult - floor(floorResult / 512f) * 512f) - vec3f(256f, 60f, 256f)) * 0.025f;
        let floorResult2 = floor(-vertexIn.uv.x / 512f);
        vertexOut.leafUV = vec2f((floorResult2 - floor(floorResult2 / 64f) * 64f - 1f) / 62f,
            floor(vertexIn.uv.y / 262144f) / 63f);
        let root = floor((scene.modelMatrix * instanceMatrix[3]).xz * 2f + vec2(0.5f));
        let phase = fract(dot(fract(root * vec2f(0.1031f, 0.11369f)), vec2f(6.731f, 8.731f)));
        let delay = fract(dot(anchor, vec3f(0.712f, 0.217f, 0.541f)));
        let offset = 24f * (phase - 0.5f) + 19f * (delay - 0.5f);
        let offsetValue = scene.gardenDay + 182.5f + offset;
        let d = offsetValue - floor(offsetValue / 365f) * 365f - 182.5f;
        var faded = 0f;
        if (habit == 1f) {
            bloom = gardenWindow(vec4f(-48f, -9f, 63f, 101f), d);
            faded = smoothstep(56f, 86f, d);
        } else {
            if (habit == 2f) {
                bloom = gardenWindow(vec4f(-67f, -18f, 132f, 169f), d);
                faded = smoothstep(62f, 124f, d);
            } else {
                if (habit == 3f) {
                    bloom = gardenWindow(vec4f(-117f, -76f, 112f, 155f), d);
                    faded = smoothstep(108f, 157f, d);
                } else {
                    if (habit == 4f) {
                        bloom = gardenWindow(vec4f(-119f, -73f, 131f, 170f), d);
                        faded = smoothstep(98f, 153f, d);
                    } else {
                        if (habit == 5f) {
                            let dValue = d + 109f;
                            let t = dValue - floor(dValue / 365f) * 365f;
                            if (delay < 0.32f) {
                                bloom = 0.786f;
                            } else {
                                bloom = mix(0.387f, 1f, gardenWindow(vec4f(0f, 49f, 317f, 365f), t));
                            }
                            faded = 1f - gardenWindow(vec4f(0f, 31f, 97f, 163f), t);
                        } else {
                            if (habit == 6f) {
                                faded = 1f - gardenWindow(vec4f(-98f, -39f, 18f, 78f), d);
                            } else {
                                if (habit == 7f) {
                                    let dValue2 = d + 365f;
                                    bloom = gardenWindow(vec4f(96f, 146f, 277f, 316f),
                                        dValue2 - floor(dValue2 / 365f) * 365f);
                                } else {
                                    if (habit == 8f) {
                                        let dValue3 = d + 365f;
                                        let growing = dValue3 - floor(dValue3 / 365f) * 365f;
                                        if (delay < 0.194f) {
                                            bloom = 0.913f;
                                        } else {
                                            bloom = gardenWindow(vec4f(17f, 152f, 316f, 357f), growing);
                                        }
                                        var ripe: f32;
                                        if (delay < 0.194f) {
                                            ripe = 1f;
                                        } else {
                                            ripe = smoothstep(107f, 184f, growing);
                                        }
                                        vertexOut.vColor = vec4f(vertexOut.vColor.xyz * mix(vec3f(0.151f, 0.554f,
                                                    1.197f), vec3f(1f), vec3(ripe)), vertexOut.vColor.w);
                                    } else {
                                        if (habit == 9f) {
                                            bloom = gardenWindow(vec4f(-64f, -21f, 39f, 76f), d);
                                        } else {
                                            if (habit == 10f) {
                                                let dValue4 = d + 365f;
                                                let growing2 = dValue4 - floor(dValue4 / 365f) * 365f;
                                                if (phase < 0.513f) {
                                                    bloom = gardenWindow(vec4f(41f, 78f, 145f, 199f), growing2);
                                                } else {
                                                    bloom = 0f;
                                                }
                                                vertexOut.vColor
                                                    = vec4f(vertexOut.vColor.xyz * mix(vec3f(0.131f, 0.783f,
                                                            1.214f), vec3f(1f), vec3(smoothstep(63f, 103f,
                                                            growing2))), vertexOut.vColor.w);
                                            } else {
                                                if (habit == 12f) {
                                                    let dValue5 = d - 49f;
                                                    bloom = gardenWindow(vec4f(124f, 173f, 353f, 399f),
                                                        dValue5 - floor(dValue5 / 365f) * 365f + 49f);
                                                } else {
                                                    if (habit == 13f) {
                                                        bloom = gardenWindow(vec4f(-112f, -69f, 39f, 94f), d);
                                                        faded = 0.69f * smoothstep(11f, 74f, d);
                                                    } else {
                                                        let rose = smoothstep(0.592f, 0.691f, phase);
                                                        let summer = gardenWindow(vec4f(-78f, -42f, 14f, 47f),
                                                            d - 16f * rose);
                                                        let autumn = gardenWindow(vec4f(67f, 98f, 124f, 151f),
                                                            d - 7f * rose);
                                                        bloom = max(summer, select(0f, autumn, delay < 0.224f
                                                                + 0.294f * rose));
                                                        let petals = smoothstep(0.217f, 0.391f,
                                                            vertexOut.vColor.y);
                                                        vertexOut.vColor
                                                            = vec4f(vertexOut.vColor.xyz * mix(vec3f(1f),
                                                                vec3f(0.648f, 0.114f, 0.387f),
                                                                vec3(rose * petals)), vertexOut.vColor.w);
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
        transformed = mix(anchor, transformed, vec3(bloom));
        let light = dot(vertexOut.vColor.xyz, vec3f(0.312f, 0.544f, 0.144f));
        var driedChoice: vec3f;
        if (habit == 4f) {
            driedChoice = vec3f(1.58f, 0.911f, 0.286f);
        } else {
            if (habit == 6f) {
                driedChoice = vec3f(0.686f, 0.456f, 0.307f);
            } else {
                driedChoice = select(vec3f(0.809f, 0.581f, 0.382f), vec3f(0.789f, 0.536f, 0.297f),
                    vec3(habit == 5f));
            }
        }
        let dried = driedChoice;
        vertexOut.vColor = vec4f(mix(vertexOut.vColor.xyz, dried * light, vec3(faded)), vertexOut.vColor.w);
    }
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
    if (bloom < 0.006f) {
        vertexOut.position = vec4f(0f, 0f, -2f, 1f);
    }
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = instanceMatrix * vec4f(transformed, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
    worldPosition = vec4f(worldPosition.xyz + windShift, worldPosition.w);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const treeFlaxPalm0=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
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
    if (vertexIn.uv.x < 3f) {
        vertexOut.leafUV.x = -1f;
    } else {
        let kind = floor((vertexIn.uv.x + 1f) * 0.25f);
        let indexPalm = floor((vertexIn.uv.y + 1f) * 0.25f);
        let t = vertexIn.uv.y - indexPalm * 4f;
        vertexOut.leafUV.y = t;
        let site = fract(dot(instanceMatrix[3].xz, vec2f(0.1523f, 0.1871f)));
        let age = fract(site + indexPalm * 0.618034f);
        if (kind >= 6f) {
            let u = vertexIn.uv.x - 4f * kind;
            vertexOut.leafUV.x = 4.875f - kind - 0.75f * u;
            if (kind == 6f) {
                vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vec3f(0.97f + 0.21f * site,
                        0.993f + 0.097f * site, 1.056f - 0.161f * site), vertexOut.vColor.w);
                vertexOut.vColor = vec4f(vertexOut.vColor.xyz * mix(vec3f(0.608f, 0.716f, 0.801f),
                        vec3f(1.143f, 1.079f, 0.93f), vec3(smoothstep(0.041f, 0.38f, t))), vertexOut.vColor.w);
                vertexOut.vColor = vec4f(vertexOut.vColor.xyz * mix(vec3f(1f), vec3f(0.531f, 0.617f, 0.643f),
                        vec3(smoothstep(0.534f, 1f, t))), vertexOut.vColor.w);
            } else {
                let group = indexPalm - floor(indexPalm / 4f) * 4f;
                let phase = 11f * site + 8f * age;
                let result3 = scene.palmDay + 61f;
                let opening = result3 - floor(result3 / 365f) * 365f - phase;
                let flower = smoothstep(1f, 29f, opening - 21f * group) * (1f - smoothstep(97f, 156f, opening));
                let day = scene.palmDay - phase - 16f * (2f - group);
                let fruit = smoothstep(29f, 65f, day) * (1f - smoothstep(259f, 301f, day));
                let berries = mix(vec3f(0.167f, 0.143f, 0.057f), vec3f(0.61f, 0.039f, 0.014f),
                    vec3(smoothstep(87f, 201f, day)));
                let pigment = mix(vec3f(0.091f, 0.064f, 0.044f), vec3f(0.672f, 0.397f, 0.333f), vec3(flower));
                vertexOut.vColor = vec4f(vertexOut.vColor.xyz * mix(pigment, berries, vec3(fruit)),
                    vertexOut.vColor.w);
                vertexOut.vColor = vec4f(vertexOut.vColor.xyz * (0.631f + 0.554f * age), vertexOut.vColor.w);
            }
        } else {
            if (kind == 5f) {
                let dry = clamp(0.36f * age + 0.59f * t + 0.28f * site - 0.16f, 0f, 1f);
                let luma = dot(vertexOut.vColor.xyz, vec3f(0.213f, 0.715f, 0.072f));
                let straw = vertexOut.vColor.xyz * vec3f(1.589f, 1.396f, 0.787f);
                vertexOut.vColor = vec4f(mix(straw, vec3f(2.414f, 1.878f, 1.335f) * luma, vec3(dry)) * (0.672f
                        + 0.671f * age), vertexOut.vColor.w);
            } else {
                var pigmentChoice: vec3f;
                if (kind == 1f) {
                    pigmentChoice = vec3f(0.876f, 1.038f, 0.971f);
                } else {
                    if (kind == 2f) {
                        pigmentChoice = vec3f(1.313f, 1.137f, 0.544f);
                    } else {
                        pigmentChoice = select(vec3f(0.936f, 1.04f, 0.952f), vec3f(1.038f, 0.957f, 0.943f),
                            vec3(kind == 3f));
                    }
                }
                let pigment2 = pigmentChoice;
                vertexOut.vColor = vec4f(vertexOut.vColor.xyz * (pigment2 * (0.888f + 0.219f * age)),
                    vertexOut.vColor.w);
                vertexOut.vColor = vec4f(vertexOut.vColor.xyz * mix(vec3f(0.854f, 0.91f, 1.05f),
                        vec3f(1.093f, 1.061f, 0.897f), vec3(t)), vertexOut.vColor.w);
            }
        }
    }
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
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const treeSilver0=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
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
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const treeNeedles0=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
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
    let close = smoothstep(0.696f, 1.567f, gap);
    let transformed = mix(vertexIn.shootRoot.xyz, vertexIn.position, vec3(mix(0.531f * close, 1f, fade)));
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.337f, length(vertexIn.position - vertexIn.shootRoot.xyz));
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
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const canopyTreeGarden1=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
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
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const treeSpines=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    var instanceMatrix: mat4x4f;
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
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
    let tipRadius = scene.tipRange;
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, distance(scene.plantEye,
            (scene.modelMatrix * instanceMatrix[3]).xyz));
    transformed *= sqrt(1f - fade);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.361f, length(vertexIn.position));
    let treeFrame = scene.modelMatrix;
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
${Projection.sunProjection}
${Projection.clipSpace}
}
`
