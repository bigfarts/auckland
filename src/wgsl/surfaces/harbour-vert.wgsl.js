import * as Projection from './projection.wgsl.js'

export const surface=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    var transformedNormal = scene.normalMatrix * vertexIn.normal;
    transformedNormal = -transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const ferryDial=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.clockPoint = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const quayEnsign=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    let phase = vertexIn.uv.x * 8.7f - scene.flagTime * 5.12f + vertexIn.position.x * 0.256f;
    let curl = 0.277f * sin(phase + vertexIn.uv.y) + 0.126f * sin(phase * 2.35f + vertexIn.uv.y * 2.17f);
    let transformedValue = transformed.xz + vec2f(0.673f, 0.739f) * vertexIn.uv.x * curl;
    transformed.x = transformedValue.x;
    transformed.z = transformedValue.y;
    transformed.y += vertexIn.uv.x * (0.141f * cos(phase * 0.641f) + 0.083f * sin(phase * 1.77f + vertexIn.uv.y
            * 0.9f));
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const airportPane=`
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
    vertexOut.terminalUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const airportClad=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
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

export const airportScreen=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.screenMetres = vertexIn.uv / vec2(0.585f);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const portersScreen=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.guardPosition = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

const crossingMetal=position=>`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.fixturePoint = vertexIn.position;
    vertexOut.fixtureAxis = vertexIn.normal;
    vertexOut.spanPoint = vertexIn.position;
    vertexOut.spanIrradiance = vertexIn.transfer;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = ${position};
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const bridgePaint=crossingMetal('worldPosition.xyz')
// The spare world-space varying carries the offset to the overhang for
// box girders only. Rotate the vector without the scene translation.
export const bridgeBox=crossingMetal(`select(vec3f(0f),
        (scene.modelMatrix * vec4f(vertexIn.uv.x + 8f, vertexIn.uv.y, 0f, 0f)).xyz,
        vertexIn.uv.x < 0f)`)

export const bridgePierFace=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.fixturePoint = vertexIn.position;
    vertexOut.fixtureAxis = vertexIn.normal;
    vertexOut.spanPoint = vertexIn.position;
    vertexOut.spanIrradiance = vertexIn.transfer;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const bridgePennant=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    vertexOut.spanPoint = vertexIn.position;
    vertexOut.spanIrradiance = vertexIn.transfer;
    let phase = vertexIn.uv.x * 8.7f - scene.flagTime * 5.12f + vertexIn.position.x * 0.256f;
    let curl = 0.277f * sin(phase + vertexIn.uv.y) + 0.126f * sin(phase * 2.35f + vertexIn.uv.y * 2.17f);
    let transformedValue = transformed.xz + vec2f(0.673f, 0.739f) * vertexIn.uv.x * curl;
    transformed.x = transformedValue.x;
    transformed.z = transformedValue.y;
    transformed.y += vertexIn.uv.x * (0.141f * cos(phase * 0.641f) + 0.083f * sin(phase * 1.77f + vertexIn.uv.y
            * 0.9f));
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const bridgeBridgeSurf=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.spanPoint = vertexIn.position;
    vertexOut.spanIrradiance = vertexIn.transfer;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const bridgeBridgeGuide=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.spanPoint = vertexIn.position;
    vertexOut.spanIrradiance = vertexIn.transfer;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const bridgeBridgeWire=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.spanPoint = vertexIn.position;
    vertexOut.spanIrradiance = vertexIn.transfer;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const marinaFerryType=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const marinaPierGlassBack=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    var transformedNormal = scene.normalMatrix * vertexIn.normal;
    transformedNormal = -transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    var railDir = vertexIn.normal.zx * vec2f(1f, -1f);
    railDir *= inverseSqrt(max(0.002f, dot(railDir, railDir)));
    vertexOut.glassPoint = vec4f(dot(vertexIn.position.xz, railDir), vertexIn.position.y, 0f, 0f);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const marinaPierGlass=`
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
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const marinaCarrier=`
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
    let transformed = vertexIn.position;
    vertexOut.machineFrame = vertexIn.position;
    vertexOut.tractorLabel = vec2f(-1f);
    if (vertexIn.uv.x < -1f) {
        let number = select(vertexIn.fleetNumber, 70f, vertexIn.uv.x < -5f);
        let t = vertexIn.uv.x + select(4f, 8f, vertexIn.uv.x < -5f);
        vertexOut.tractorLabel = vec2f((number - floor(number / 10f) * 10f + t) * 0.0625f,
            (7f + vertexIn.uv.y - floor(number * 0.1f)) * 0.03125f);
    }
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

export const marinaShipPlate=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.plateUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const lambert=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.tideMark = (scene.modelMatrix * vec4f(vertexIn.position, 1f)).xyz;
    vertexOut.tideMark.y = vertexIn.position.y;
    vertexOut.planks = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const marinaCollar=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vAlphaMapUv = (scene.alphaMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const marinaFreight=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.panel = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const marinaPointStone=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.tideMark = (scene.modelMatrix * vec4f(vertexIn.position, 1f)).xyz;
    vertexOut.tideMark.y = vertexIn.position.y;
    vertexOut.planks = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const marinaMarine=`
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
    let seed = dot(instanceMatrix[3].xz, vec2f(0.142f, 0.413f));
    let rock = 0.0084f * sin(scene.elapsed * 1.12f + seed) + 0.0049f * sin(scene.elapsed * 2.831f + seed * 0.43f);
    transformed.y += 0.028f * sin(seed + scene.elapsed * 1.9f) - rock * vertexIn.position.z;
    transformed.z += rock * vertexIn.position.y;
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

export const ropaxWet=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.seaLocal = vec3f(vertexIn.position.x, vertexIn.position.y - scene.seaDatum, -vertexIn.position.z);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`
