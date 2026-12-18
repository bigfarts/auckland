import * as Projection from './projection.wgsl.js'

export const physical=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const conductor=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    let transformed = vertexIn.position;
    let radius = length(vertexIn.color);
    let axis = scene.normalMatrix * (vertexIn.color / vec3(radius));
    let centre = (scene.modelViewMatrix * vec4f((vertexIn.position - normalize(vertexIn.normal) * radius),
            1f)).xyz;
    let facing = normalize(-centre);
    let crossAxis = cross(facing, axis);
    let side = crossAxis / vec3(max(length(crossAxis), 0.00001f));
    let sideSign = select(-1f, 1f, abs(vertexIn.uv.x - 3.14159f * radius) < 1.7f * radius);
    let pad = scene.wirePixel * max(0f, -centre.z) / scene.projectionMatrix[1][1u];
    vertexOut.wire = vec2f(sideSign * (radius + 1.27f * pad), radius);
    vertexOut.vNormal = normalize(cross(axis, side));
    vertexOut.vColor = vec4f(vec3f(0.021f, 0.022f, 0.019f) + vec3f(0.048f, 0.048f, 0.045f)
        * (1f - smoothstep(0.0082f, 0.0119f, radius)), vertexOut.vColor.w);
    let mvPosition = vec4f((centre + side * vertexOut.wire.x), 1f);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const stationCast=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.castUV = vertexIn.uv;
    vertexOut.castSite = (scene.modelMatrix * vec4f(vertexIn.position, 1f)).xz;
    if (vertexIn.uv.y < 0f && vertexIn.uv.x < 0f) {
        vertexOut.castSite += vertexIn.normal.xz * vertexIn.position.y;
    }
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const stationFrit=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.panelDistance = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const physicalMitFloor=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.platformUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const stationMeshBack=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    var transformedNormal = scene.normalMatrix * vertexIn.normal;
    transformedNormal = -transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.platformUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const stationSail=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.platformUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const stationLining=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.platformUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const stationGlass=`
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
    vertexOut.platformUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const trainBody=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    var instanceMatrix: mat4x4f;
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    var objectNormal = vertexIn.normal;
    if (vertexIn.surface.w == 14f) {
        objectNormal = turnHead(objectNormal, vertexIn.details.zw);
    }
    if (vertexIn.surface.w == 4f || vertexIn.surface.w == 10f) {
        let objectNormalValue = railSwing(vertexIn.surface.w, vertexIn.details.z) * objectNormal.yz;
        objectNormal.y = objectNormalValue.x;
        objectNormal.z = objectNormalValue.y;
    }
    if (vertexIn.surface.w == 9f && scene.railRain > 0.025f && vertexIn.duty.y
        * sign(vertexIn.position.z) > 0.5f) {
        let dieselSwingResult = dieselSwing(sign(vertexIn.position.x), vertexIn.duty.w);
        objectNormal = vec3f(dieselSwingResult * objectNormal.xy, objectNormal.z);
    }
    if (vertexIn.surface.w == 5f) {
        let c = cos(vertexIn.details.w);
        let s = sin(vertexIn.details.w);
        let cValue = mat2x2f(vec2f(c, s), vec2f(-s, c)) * objectNormal.yz;
        objectNormal.y = cValue.x;
        objectNormal.z = cValue.y;
    }
    var transformedNormal = objectNormal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    vertexOut.vDuty = vertexIn.duty;
    vertexOut.vDetails = vertexIn.details;
    vertexOut.vLocal = vertexIn.position;
    vertexOut.vDecal = vertexIn.uv;
    vertexOut.vCoating = vertexIn.surface;
    vertexOut.vRailLight = vertexIn.railLight;
    let mechanism = vertexIn.surface.w;
    if (mechanism > 0f && mechanism < 4f && vertexIn.position.x * vertexIn.duty.x > 0f) {
        let progress = abs(vertexIn.duty.x);
        if (mechanism == 3f) {
            var reach: f32;
            if (vertexIn.position.z < 0f) {
                reach = vertexIn.details.z;
            } else {
                reach = vertexIn.details.w;
            }
            let lip = clamp((abs(vertexIn.position.x) - 1.062f) / 0.258f, 0f, 1f);
            transformed.x += sign(vertexIn.position.x) * lip * reach * smoothstep(0f, 0.34f, progress);
        } else {
            transformed.x += sign(vertexIn.position.x) * 0.092f * smoothstep(0.06f, 0.34f, progress);
            transformed.z += select(-0.789f, 0.789f, mechanism == 1f) * smoothstep(0.21f, 1f, progress);
        }
    }
    if (mechanism == 13f && vertexIn.position.y < 0f) {
        let height = length(instanceMatrix[1].xyz);
        transformed.y *= mix(1f, 1f / max(0.7f, height), smoothstep(0.046f, 0.356f, -vertexIn.position.y));
    }
    if (mechanism == 14f) {
        let pivot = vec3f(0f, 0.594f, 0.014f);
        var q = transformed - pivot;
        let seed = fract(vertexIn.duty.w * 0.31830987f);
        let crown = smoothstep(0.084f, 0.235f, q.y);
        q.y *= 0.953f + 0.089f * seed;
        q.x *= 0.924f + 0.165f * fract(seed * 5.37f);
        q.z *= 0.94f + 0.097f * fract(seed * 6.84f);
        if (vertexIn.surface.x == 33f) {
            q.y += 0.025f * crown * crown * vertexIn.details.x;
            q.x += 0.027f * (vertexIn.details.x - 0.5f) * crown;
            q.z -= 0.004f * smoothstep(0.08f, 0.17f, q.y);
        } else {
            if (vertexIn.surface.x == 29f) {
                let covered = smoothstep(0.137f, 0.193f, q.y);
                let qValue = q.xz * (1f - 0.147f * covered);
                q.x = qValue.x;
                q.z = qValue.y;
                q.y -= 0.011f * covered;
            }
        }
        transformed = pivot + turnHead(q, vertexIn.details.zw);
    }
    var driving: f32;
    if (vertexIn.duty.w < -0.5f) {
        driving = vertexIn.duty.y * sign(vertexIn.position.z);
    } else {
        driving = vertexIn.duty.y;
    }
    if (mechanism == 8f && driving < 0.5f) {
        transformed = vec3f(0f);
    }
    if (mechanism >= 6f && mechanism <= 7f && scene.railRain > 0.025f && vertexIn.duty.y > 0.5f) {
        var t: f32;
        if (mechanism == 7f) {
            t = 1f;
        } else {
            t = clamp(dot(vertexIn.position.xy - vec2f(0.051f, 1.718f), vec2f(-0.698f, 0.72f)) / 1.006f, 0f, 1f);
        }
        let a = sweepAngle(vertexIn.duty.w);
        let offset = vec2f(0.698f + 1.002f * sin(a), 0.912f * (cos(a) - 0.71721417f));
        transformed = vec3f(transformed.xy + offset * t, transformed.z);
        let dy = transformed.y - vertexIn.position.y;
        let dx = transformed.x - vertexIn.position.x;
        transformed.z -= 0.126f * dx * (vertexIn.position.x + transformed.x)
            + dy * (0.069f + 0.034f * (vertexIn.position.y + transformed.y - 2.406f));
    }
    if (mechanism == 9f && scene.railRain > 0.025f && driving > 0.5f) {
        let side = sign(vertexIn.position.x);
        let pin = vec2f(side * 0.216f, 2.413f);
        let dieselSwingResult2 = dieselSwing(side, vertexIn.duty.w);
        transformed = vec3f(pin + dieselSwingResult2 * (vertexIn.position.xy - pin), transformed.z);
        let delta = transformed.xy - vertexIn.position.xy;
        transformed.z -= sign(vertexIn.position.z) * (0.043f * side * delta.x + 0.054f * delta.y);
    }
    if (mechanism == 4f || mechanism == 10f) {
        let lower = mechanism == 4f;
        let pivot2 = select(vec2f(5.099f, -9.006f), vec2f(4.181f, -8.914f), vec2(lower));
        let pivotValue = pivot2 + railSwing(mechanism, vertexIn.details.z) * (vertexIn.position.yz - pivot2);
        transformed.y = pivotValue.x;
        transformed.z = pivotValue.y;
        if (!lower) {
            transformed.y += vertexIn.details.z;
        }
    } else {
        if (mechanism == 11f) {
            transformed.y += vertexIn.details.z;
        } else {
            if (mechanism == 12f) {
                let u = clamp((vertexIn.position.x + 0.28f) / 0.56f, 0f, 1f);
                let railElbowResult = railElbow(vertexIn.details.z);
                let transformedValue2 = transformed.yz + (railElbowResult - vec2f(0.536f, 1.22f)) * u;
                transformed.y = transformedValue2.x;
                transformed.z = transformedValue2.y;
            }
        }
    }
    if (mechanism == 5f) {
        let axis = vec2f(vertexIn.details.x, sign(vertexIn.position.z) * vertexIn.details.z * step(0.8f,
                abs(vertexIn.position.z)));
        let c2 = cos(vertexIn.details.w);
        let s2 = sin(vertexIn.details.w);
        let axisValue = axis + mat2x2f(vec2f(c2, s2), vec2f(-s2, c2)) * (vertexIn.position.yz - axis);
        transformed.y = axisValue.x;
        transformed.z = axisValue.y;
    }
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    mvPosition = scene.modelViewMatrix * mvPosition;
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = instanceMatrix * vec4f(transformed, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
${Projection.sunProjection}
${Projection.clipSpace}
}
`
