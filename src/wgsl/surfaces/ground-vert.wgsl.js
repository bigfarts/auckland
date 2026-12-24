import * as Projection from './projection.wgsl.js'

export const tidalConcrete=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.tideMark = (scene.modelMatrix * vec4f(vertexIn.position, 1f)).xyz;
    vertexOut.tideMark.y = vertexIn.position.y;
    vertexOut.planks = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const physical=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.lane = vertexIn.lining;
    vertexOut.edge = vertexIn.kerbs;
    vertexOut.arms = vertexIn.chain;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const bridgeRoad=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.roadLanes = vertexIn.lining;
    vertexOut.site = (scene.modelMatrix * vec4f(transformed, 1f)).xyz;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const kerb=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let worldPosition = scene.modelMatrix * vec4f(vertexIn.position, 1f);
    vertexOut.kerbSection = vec3f(0f);
    if (vertexIn.uv.y < -65536f) {
        // Crossing coordinates in the worker's opening frame. Keep
        // texture grain in a fixed plane even on the triangular flares.
        let code = (-vertexIn.uv.y - 65536f) / 1024f;
        let depth = (fract(code) - 0.125f) / 0.75f;
        vertexOut.kerbSection = vec3f(vertexIn.uv.x, depth, -floor(code) * 0.01f);
        // Match the footpath's survey metric UV, including its origin.
        let site = mat2x2f(vec2f(0.9240774f, -0.38220546f), vec2f(0.38220546f, 0.9240774f))
            * worldPosition.xz + vec2f(-199.74371f, -67.51509f);
        let planar = site / vec2(2.812f);
        vertexOut.vMapUv = planar;
        vertexOut.vNormalMapUv = planar;
    } else if (vertexIn.uv.y > 65536f) {
        let section = (vertexIn.uv.y - 65536f) / 1024f;
        let kind = floor(section);
        let along = vertexIn.uv.x;
        let around = section - kind;
        vertexOut.kerbSection = vec3f(along, around, kind);
        let pitch = select(2.94f, 0.914f, kind == 2f);
        var developed = mat2x2f(vec2f(0.781f, 0.6245f), vec2f(-0.6245f, 0.781f)) * vec2f(along * pitch, around)
            / vec2(2.8f);
        developed.y += along * 0.049f + kind * 0.213f;
        vertexOut.vMapUv = developed;
        vertexOut.vNormalMapUv = developed;
    }
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
${Projection.vertexToView}
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const glennPavers=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.glennUV = vertexIn.uv * 2.45f;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const airportWalk=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.terminalUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const groundMorph=`
@vertex
fn main(stageData: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexIn = stageData;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    transformed.y = alignedGround(vertexIn.position, vertexIn.metric, vertexIn.raised);
    vertexOut.planeBand = vertexIn.raised;
    vertexOut.atlasUV = vertexIn.metric;
    vertexOut.ortho = vertexIn.groundColour;
    vertexOut.terrainFrame = vec4f(vertexIn.normal, vertexIn.position.y);
    vertexOut.beachSection = vertexIn.substrate;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const groundEdge=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    transformed.y = alignedGround(vertexIn.position, vertexIn.metric, vertexIn.raised);
    vertexOut.planeBand = vertexIn.raised;
    vertexOut.atlasUV = vertexIn.metric;
    vertexOut.ortho = vertexIn.groundColour;
    vertexOut.terrainFrame = vec4f(vertexIn.normal, vertexIn.position.y);
    vertexOut.beachSection = vertexIn.substrate;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const groundFlat=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.planeBand = vertexIn.raised;
    vertexOut.atlasUV = vertexIn.metric;
    vertexOut.ortho = vertexIn.groundColour;
    vertexOut.terrainFrame = vec4f(vertexIn.normal, vertexIn.position.y);
    vertexOut.beachSection = vertexIn.substrate;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`
