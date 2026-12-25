import * as Projection from './projection.wgsl.js'

export const paint=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.site = (scene.modelMatrix * vec4f(transformed, 1f)).xyz;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const surface=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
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

export const surfaceRock=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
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

export const plane=`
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
    let sway = vec3f(1f, 0.31f, 0.43f) * leafWind * smoothstep(0f, 1.35f, scene.windTime) * 1.53f;
    transformed += sway * (0.25f + 0.75f * vertexIn.uv.y);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const road=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.site = (scene.modelMatrix * vec4f(transformed, 1f)).xyz;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const lambert=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.site = (scene.modelMatrix * vec4f(transformed, 1f)).xyz;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const earth=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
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

export const outcrop=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    let surveyPoint = (scene.modelMatrix * vec4f(vertexIn.position, 1f)).xyz;
    vertexOut.cellPosition = vec2f(surveyPoint.x * 0.9240774f + surveyPoint.z * 0.38220546f,
        surveyPoint.z * 0.9240774f - surveyPoint.x * 0.38220546f) + vec2f(-199.74371f, -67.51509f);
    vertexOut.terrainFrame = vec4f(vertexIn.normal, surveyPoint.y + 55.54f);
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
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const tihiMesh=`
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
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const autumnLeaf=`
@vertex
fn main(stageData: VertexInput) -> VertexOutput {
    vertexIn = stageData;
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    writeVertex();
${Projection.clipSpace}
}
`

export const screenGlassBack=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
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

export const screenGlass=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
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

export const basic=`
@vertex
fn main(vertexIn: VertexInput) -> @builtin(position) vec4f {
    var clipPosition: vec4f;
    clipPosition = vec4f(0f, 0f, 0f, 1f);
    let transformed = vertexIn.position;
    let mvPosition = scene.modelViewMatrix * vec4f(transformed, 1f);
    clipPosition = scene.projectionMatrix * mvPosition;
    // Convert to the render target orientation and WebGPU clip depth.
    clipPosition.y = -clipPosition.y;
    clipPosition.z = 0.5f * (clipPosition.z + clipPosition.w);
    return clipPosition;
}
`

export const podGlass=`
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
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const court=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.courtUV = vertexIn.uv;
    vertexOut.vMapUv = vertexIn.uv * vec2f(15.81f, 9.55f);
    vertexOut.vNormalMapUv = vertexOut.vMapUv;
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

export const twine=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.openNet = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const profile=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.profileUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const tactile=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.warningUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const windows=`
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
    vertexOut.paneCoord = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const joinery=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.joineryUv = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const asbVeil=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

function masonry(bump){
  return `
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
${bump}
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
}

export const homeBrick=masonry(
  '    vertexOut.vBumpMapUv = (scene.bumpMapTransform * vec3f(vertexIn.uv, 1f)).xy;')

// veneerUV packs the firing lot in 128 m steps. Keep the original
// coordinates for decoding, but interpolate the local height separately
// for submillimetre gradients on the last lots, over 4 km from zero.
export const veneer=masonry(`    let uv = vertexOut.vMapUv;
    vertexOut.vBumpMapUv = vec2f(uv.x, uv.y - floor(uv.y / 128f) * 128f - 32f);`)

export const panTiles=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    let result2 = vertexIn.uv * 1f;
    vertexOut.pitchCoords = vec4f((scene.modelMatrix * vec4f(vertexIn.position, 1f)).xz, result2.x, result2.y);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const ventilation=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.fanUv = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const balustradeBack=`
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
    let condition = vertexIn.uv.x == -9f && vertexIn.uv.y == 4096f;
    vertexOut.flatPlate = select(0f, 1f, condition);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const balustrade=`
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
    let condition = vertexIn.uv.x == -9f && vertexIn.uv.y == 4096f;
    vertexOut.flatPlate = select(0f, 1f, condition);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const archSlate=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.metric = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const edenFilm=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.stadiumUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const growPane=`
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
    vertexOut.growUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const oldArtsDial=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.dialUV = vertexIn.uv * 2f - vec2(1f);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const oldArtsStone=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    let roughStone = step(100f, vertexIn.uv.x);
    vertexOut.vCourse = vec3f(vertexIn.uv.x - roughStone * 200f, vertexIn.uv.y, roughStone);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const oldArtsPane=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.opening = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const libraryMesh=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.wireUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const libraryAisle=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.aisleUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const libraryPane=`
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
    vertexOut.readingBay = vertexIn.uv;
    let condition = vertexIn.uv.x == -9f && vertexIn.uv.y == 4096f;
    vertexOut.flatPlate = select(0f, 1f, condition);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const theatreNeon=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.surfacePoint = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const hiwaSteel=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.sheetUV = vertexIn.uv;
    let condition = vertexIn.uv.x == -9f && vertexIn.uv.y == 4096f;
    vertexOut.flatPlate = select(0f, 1f, condition);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const governmentBoards=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.housePlank = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const glennPane=`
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
    vertexOut.glennUV = vertexIn.uv;
    let condition = vertexIn.uv.x == -9f && vertexIn.uv.y == 4096f;
    vertexOut.flatPlate = select(0f, 1f, condition);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const glennScreenBack=`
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
    vertexOut.glennUV = vertexIn.uv;
    let condition = vertexIn.uv.x == -9f && vertexIn.uv.y == 4096f;
    vertexOut.flatPlate = select(0f, 1f, condition);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const melville=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.hallFinish = vertexIn.uv.x;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const cityPool=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    var marks: f32;
    if (vertexIn.uv.x < -200f) {
        marks = floor((vertexIn.uv.y + 16f) / 32f);
    } else {
        marks = 0f;
    }
    vertexOut.poolField = vec4f(vertexIn.position.xz, vertexIn.uv.y - 32f * marks, marks);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const streetMirror=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    var objectNormal = vertexIn.normal;
    let axis = objectNormal.zx * vec2f(1f, -1f);
    vertexOut.vDisc = vec2f(dot(vertexIn.uv, axis), vertexIn.position.y - 15.487f);
    let breeze = clamp(length(scene.windVector) * 0.112f, 0f, 1f);
    let swing = breeze * (0.023f * sin(0.732f * scene.weatherTime) + 0.012f * sin(1.131f * scene.weatherTime
            + 0.93f));
    let pivot = mat2x2f(vec2f(cos(swing), -sin(swing)), vec2f(sin(swing), cos(swing)));
    let pivotValue = pivot * objectNormal.xz;
    objectNormal.x = pivotValue.x;
    objectNormal.z = pivotValue.y;
    let transformedNormal = scene.normalMatrix * objectNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    let transformedValue = transformed.xz + (pivot * vertexIn.uv - vertexIn.uv);
    transformed.x = transformedValue.x;
    transformed.z = transformedValue.y;
    let mvPosition = scene.modelViewMatrix * vec4f(transformed, 1f);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    if (scene.capturing != 0u) {
        vertexOut.position = vec4f(0f, 0f, -2f, 1f);
    }
    vertexOut.vViewPosition = -mvPosition.xyz;
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const tunnelLiner=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformed = vertexIn.position;
    let mvPosition = scene.modelViewMatrix * vec4f(transformed, 1f);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.boreMetric = vertexIn.uv;
    vertexOut.boreView = -mvPosition.xyz;
${Projection.clipSpace}
}
`

export const signVinyl=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vEmissiveMapUv = (scene.emissiveMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const signShop=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vEmissiveMapUv = (scene.emissiveMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.signFlux = vertexIn.letterLight;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const coachPaneBack=`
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
    transformedNormal = -transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    var railDir = vertexIn.normal.zx * vec2f(1f, -1f);
    railDir *= inverseSqrt(max(0.002f, dot(railDir, railDir)));
    vertexOut.glassPoint = vec4f(dot(vertexIn.position.xz, railDir), vertexIn.position.y, 0f, 0f);
    vertexOut.glassPoint.x += fract(vertexIn.duty.w * 0.163f) * 4.61f;
    vertexOut.vDuty = vertexIn.duty;
    vertexOut.vDetails = vertexIn.details;
    vertexOut.vLocal = vertexIn.position;
    vertexOut.vDecal = vertexIn.uv;
    vertexOut.vCoating = vertexIn.surface;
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

export const coachPane=`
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
    var railDir = vertexIn.normal.zx * vec2f(1f, -1f);
    railDir *= inverseSqrt(max(0.002f, dot(railDir, railDir)));
    vertexOut.glassPoint = vec4f(dot(vertexIn.position.xz, railDir), vertexIn.position.y, 0f, 0f);
    vertexOut.glassPoint.x += fract(vertexIn.duty.w * 0.163f) * 4.61f;
    vertexOut.vDuty = vertexIn.duty;
    vertexOut.vDetails = vertexIn.details;
    vertexOut.vLocal = vertexIn.position;
    vertexOut.vDecal = vertexIn.uv;
    vertexOut.vCoating = vertexIn.surface;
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

export const departures=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformed = vertexIn.position;
    let mvPosition = scene.modelViewMatrix * vec4f(transformed, 1f);
    vertexOut.position = scene.projectionMatrix * mvPosition;
${Projection.clipSpace}
}
`

export const windscreenBack=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    var instanceMatrix: mat4x4f;
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    var objectNormal = vertexIn.normal;
    if (vertexIn.panel == 4f || vertexIn.panel == 7f || vertexIn.panel == 11f || vertexIn.panel == 12f) {
        let objectNormalValue = mat2x2f(vec2f(vertexIn.transit.x, vertexIn.transit.y), vec2f(-vertexIn.transit.y,
                vertexIn.transit.x)) * objectNormal.yz;
        objectNormal.y = objectNormalValue.x;
        objectNormal.z = objectNormalValue.y;
    }
    var transformedNormal = objectNormal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    transformedNormal = -transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    vertexOut.glassPoint = vec4f(vertexIn.position, abs(vertexIn.normal.z) - abs(vertexIn.normal.x));
    vertexOut.vMetal = vec4f(vertexIn.panel, vertexIn.grade, vertexIn.transit.z, vertexIn.transit.w);
    vertexOut.vMotion = vertexIn.position;
    let result3 = vertexIn.transit.z < 64f;
    var condition = result3;
    if (result3) {
        condition = vertexIn.panel == 10f || vertexIn.panel == 13f || vertexIn.panel == 14f || vertexIn.panel
            == 15f;
    }
    if (condition) {
        transformed = vec3f(0f);
    }
    if (vertexIn.panel == 4f || vertexIn.panel == 7f || vertexIn.panel == 11f || vertexIn.panel == 12f) {
        var pivotChoice: f32;
        if (vertexIn.position.z < 0.5f * (scene.axles.x + scene.axles.y)) {
            pivotChoice = scene.axles.x;
        } else {
            pivotChoice = scene.axles.y;
        }
        let pivot = vec2f(scene.axles.z, pivotChoice);
        let spin = mat2x2f(vec2f(vertexIn.transit.x, vertexIn.transit.y), vec2f(-vertexIn.transit.y,
                vertexIn.transit.x));
        let spinValue = spin * (transformed.yz - pivot) + pivot;
        transformed.y = spinValue.x;
        transformed.z = spinValue.y;
        transformed.y = max(0.003f, transformed.y);
        vertexOut.vMotion.y = transformed.yz.x;
        vertexOut.vMotion.z = transformed.yz.y;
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

export const windscreen=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    var instanceMatrix: mat4x4f;
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    var objectNormal = vertexIn.normal;
    if (vertexIn.panel == 4f || vertexIn.panel == 7f || vertexIn.panel == 11f || vertexIn.panel == 12f) {
        let objectNormalValue = mat2x2f(vec2f(vertexIn.transit.x, vertexIn.transit.y), vec2f(-vertexIn.transit.y,
                vertexIn.transit.x)) * objectNormal.yz;
        objectNormal.y = objectNormalValue.x;
        objectNormal.z = objectNormalValue.y;
    }
    var transformedNormal = objectNormal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    vertexOut.glassPoint = vec4f(vertexIn.position, abs(vertexIn.normal.z) - abs(vertexIn.normal.x));
    vertexOut.vMetal = vec4f(vertexIn.panel, vertexIn.grade, vertexIn.transit.z, vertexIn.transit.w);
    vertexOut.vMotion = vertexIn.position;
    let result3 = vertexIn.transit.z < 64f;
    var condition = result3;
    if (result3) {
        condition = vertexIn.panel == 10f || vertexIn.panel == 13f || vertexIn.panel == 14f || vertexIn.panel
            == 15f;
    }
    if (condition) {
        transformed = vec3f(0f);
    }
    if (vertexIn.panel == 4f || vertexIn.panel == 7f || vertexIn.panel == 11f || vertexIn.panel == 12f) {
        var pivotChoice: f32;
        if (vertexIn.position.z < 0.5f * (scene.axles.x + scene.axles.y)) {
            pivotChoice = scene.axles.x;
        } else {
            pivotChoice = scene.axles.y;
        }
        let pivot = vec2f(scene.axles.z, pivotChoice);
        let spin = mat2x2f(vec2f(vertexIn.transit.x, vertexIn.transit.y), vec2f(-vertexIn.transit.y,
                vertexIn.transit.x));
        let spinValue = spin * (transformed.yz - pivot) + pivot;
        transformed.y = spinValue.x;
        transformed.z = spinValue.y;
        transformed.y = max(0.003f, transformed.y);
        vertexOut.vMotion.y = transformed.yz.x;
        vertexOut.vMotion.z = transformed.yz.y;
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

export const vehicle=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    var instanceMatrix: mat4x4f;
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    var objectNormal = vertexIn.normal;
    if (vertexIn.panel == 4f || vertexIn.panel == 7f || vertexIn.panel == 11f || vertexIn.panel == 12f) {
        let objectNormalValue = mat2x2f(vec2f(vertexIn.transit.x, vertexIn.transit.y), vec2f(-vertexIn.transit.y,
                vertexIn.transit.x)) * objectNormal.yz;
        objectNormal.y = objectNormalValue.x;
        objectNormal.z = objectNormalValue.y;
    }
    var transformedNormal = objectNormal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    vertexOut.vMetal = vec4f(vertexIn.panel, vertexIn.grade, vertexIn.transit.z, vertexIn.transit.w);
    vertexOut.vMotion = vertexIn.position;
    let result3 = vertexIn.transit.z < 64f;
    var condition = result3;
    if (result3) {
        condition = vertexIn.panel == 10f || vertexIn.panel == 13f || vertexIn.panel == 14f || vertexIn.panel
            == 15f;
    }
    if (condition) {
        transformed = vec3f(0f);
    }
    if (vertexIn.panel == 4f || vertexIn.panel == 7f || vertexIn.panel == 11f || vertexIn.panel == 12f) {
        var pivotChoice: f32;
        if (vertexIn.position.z < 0.5f * (scene.axles.x + scene.axles.y)) {
            pivotChoice = scene.axles.x;
        } else {
            pivotChoice = scene.axles.y;
        }
        let pivot = vec2f(scene.axles.z, pivotChoice);
        let spin = mat2x2f(vec2f(vertexIn.transit.x, vertexIn.transit.y), vec2f(-vertexIn.transit.y,
                vertexIn.transit.x));
        let spinValue = spin * (transformed.yz - pivot) + pivot;
        transformed.y = spinValue.x;
        transformed.z = spinValue.y;
        transformed.y = max(0.003f, transformed.y);
        vertexOut.vMotion.y = transformed.yz.x;
        vertexOut.vMotion.z = transformed.yz.y;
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

export const coachPaneBeforeRainBack=`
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
    transformedNormal = -transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    vertexOut.vDuty = vertexIn.duty;
    vertexOut.vDetails = vertexIn.details;
    vertexOut.vLocal = vertexIn.position;
    vertexOut.vDecal = vertexIn.uv;
    vertexOut.vCoating = vertexIn.surface;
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

export const coachPaneBeforeRain=`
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

export const windscreenBeforeRainBack=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    var instanceMatrix: mat4x4f;
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    var objectNormal = vertexIn.normal;
    if (vertexIn.panel == 4f || vertexIn.panel == 7f || vertexIn.panel == 11f || vertexIn.panel == 12f) {
        let objectNormalValue = mat2x2f(vec2f(vertexIn.transit.x, vertexIn.transit.y), vec2f(-vertexIn.transit.y,
                vertexIn.transit.x)) * objectNormal.yz;
        objectNormal.y = objectNormalValue.x;
        objectNormal.z = objectNormalValue.y;
    }
    var transformedNormal = objectNormal;
    let im = mat3x3f(instanceMatrix[0].xyz, instanceMatrix[1].xyz, instanceMatrix[2].xyz);
    transformedNormal /= vec3f(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    transformedNormal = im * transformedNormal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    transformedNormal = -transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    var transformed = vertexIn.position;
    vertexOut.vMetal = vec4f(vertexIn.panel, vertexIn.grade, vertexIn.transit.z, vertexIn.transit.w);
    vertexOut.vMotion = vertexIn.position;
    let result3 = vertexIn.transit.z < 64f;
    var condition = result3;
    if (result3) {
        condition = vertexIn.panel == 10f || vertexIn.panel == 13f || vertexIn.panel == 14f || vertexIn.panel
            == 15f;
    }
    if (condition) {
        transformed = vec3f(0f);
    }
    if (vertexIn.panel == 4f || vertexIn.panel == 7f || vertexIn.panel == 11f || vertexIn.panel == 12f) {
        var pivotChoice: f32;
        if (vertexIn.position.z < 0.5f * (scene.axles.x + scene.axles.y)) {
            pivotChoice = scene.axles.x;
        } else {
            pivotChoice = scene.axles.y;
        }
        let pivot = vec2f(scene.axles.z, pivotChoice);
        let spin = mat2x2f(vec2f(vertexIn.transit.x, vertexIn.transit.y), vec2f(-vertexIn.transit.y,
                vertexIn.transit.x));
        let spinValue = spin * (transformed.yz - pivot) + pivot;
        transformed.y = spinValue.x;
        transformed.z = spinValue.y;
        transformed.y = max(0.003f, transformed.y);
        vertexOut.vMotion.y = transformed.yz.x;
        vertexOut.vMotion.z = transformed.yz.y;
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

export const mooringStartup=`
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
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const vehicleShadow=`
@vertex
fn main(vertexIn: VertexInput) -> @builtin(position) vec4f {
    var clipPosition: vec4f;
    var instanceMatrix: mat4x4f;
    clipPosition = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    let transformed = vertexIn.position;
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    mvPosition = scene.modelViewMatrix * mvPosition;
    clipPosition = scene.projectionMatrix * mvPosition;
    // Convert to the render target orientation and WebGPU clip depth.
    clipPosition.y = -clipPosition.y;
    clipPosition.z = 0.5f * (clipPosition.z + clipPosition.w);
    return clipPosition;
}
`

export const vehicleShadowTinted=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    var instanceMatrix: mat4x4f;
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vColor = vec4f(1f);
    vertexOut.vColor = vec4f(vertexOut.vColor.xyz * vertexIn.instanceColor, vertexOut.vColor.w);
    let transformed = vertexIn.position;
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    mvPosition = scene.modelViewMatrix * mvPosition;
    vertexOut.position = scene.projectionMatrix * mvPosition;
${Projection.clipSpace}
}
`
