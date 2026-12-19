import * as Projection from './projection.wgsl.js'

export const glass=`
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
    vertexOut.paneUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const cityRill=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv.xy, 1f)).xy;
    vertexOut.vColor = vec4f(1f);
    let result = vertexOut.vColor.xyz * vertexIn.color;
    vertexOut.vColor.x = result.x;
    vertexOut.vColor.y = result.y;
    vertexOut.vColor.z = result.z;
    var transformedNormal = vertexIn.normal;
    transformedNormal = scene.normalMatrix * transformedNormal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    var mvPosition = vec4f(transformed.xyz, 1f);
    mvPosition = scene.modelViewMatrix * mvPosition;
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
    var worldPosition = vec4f(transformed.xyz, 1f);
    worldPosition = scene.modelMatrix * worldPosition;
    let shadowWorldNormal = transformNormalByInverseViewMatrix(transformedNormal, scene.viewMatrix);
    let shadowWorldPosition = worldPosition
        + vec4f((shadowWorldNormal * scene.directionalLightShadows[0i].shadowNormalBias).xyz, 0f);
    vertexOut.vDirectionalShadowCoord = scene.directionalShadowMatrix[0i] * shadowWorldPosition;
${Projection.clipSpace}
}
`

export const archBrick=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = vertexIn.uv / vec2f(1.211f, 1.154f);
    vertexOut.vBumpMapUv = vertexOut.vMapUv;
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

export const archIron=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    // architecture-native.js reserves U bands 32..98 for 176..242 mm
    // ribs. The spare colour component carries the measured rib spacing
    // in millimetres. Zero keeps the ordinary 61-crest corrugated scan.
    var panel = vertexIn.uv;
    var scan = panel;
    var ribMM = 0f;
    if (panel.x >= 8064f && panel.x < 25216f) {
        let band = round(panel.x / 256f);
        panel.x -= band * 256f;
        ribMM = band + 144f;
        scan.x = panel.x * (4.65f / (0.061f * ribMM));
    }
    vertexOut.vMapUv = (scene.mapTransform * vec3f(scan, 1f)).xy;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(scan, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, ribMM);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    let result2 = panel * 0.615f;
    vertexOut.pitchCoords = vec4f((scene.modelMatrix * vec4f(vertexIn.position, 1f)).xz, result2.x, result2.y);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const housePane=`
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
    let fields = floor(vertexIn.uv * 0.5f);
    vertexOut.casement = vertexIn.uv - fields * 2f;
    let code = max(fields - vec2(1f), vec2f(0f));
    let bars = floor(code.y / 16384f);
    let codeValue = vec2f(code.y, floor(code.y / 128f));
    let result2 = vec2(128f);
    let metres = (codeValue - floor(codeValue / result2) * result2) / vec2(24f);
    let metresValue = metres + vec2f(bars - floor(bars / 8f) * 8f, floor(bars / 8f)) * 8f;
    vertexOut.roomData = vec4f(code.x - floor(code.x / 1024f) * 1024f, floor(code.x / 1024f), metresValue.x,
        metresValue.y);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const archDeck=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vNormalMapUv = (scene.normalMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.deckCoordinates = vertexIn.uv * 3.12f;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const archParking=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    let scale = vec2f(512f, 128f);
    let key = floor(vertexIn.uv / scale);
    vertexOut.garage = vec4f((vertexIn.uv - key * scale), key.x, key.y);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const basic=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformed = vertexIn.position;
    let mvPosition = scene.modelViewMatrix * vec4f(transformed, 1f);
    vertexOut.position = scene.projectionMatrix * mvPosition;
${Projection.clipSpace}
}
`

export const archAisle=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.hallUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const campbell=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.foyerUV = vertexIn.uv;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const urbanGlass=`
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
    let tag = floor(vertexIn.uv / vec2f(512f, 128f));
    vertexOut.elevation = vec4f((vertexIn.uv - tag * vec2f(512f, 128f)), tag.x, tag.y);
    vertexOut.shopEntry = vec2f(0f, -1f);
    if (tag.x >= 11f && tag.x < 16f) {
        let count = floor(tag.y / 1024f);
        vertexOut.elevation.w -= 1024f * count;
        vertexOut.shopEntry = vec2f(count, 1f) * step(0.001f, vertexOut.elevation.y);
    } else {
        if (tag.x >= 32f) {
            let bay = floor(vertexOut.elevation.x / 64f);
            let recess = floor(vertexOut.elevation.y * 0.5f);
            let displayCase = tag.x >= 64f;
            let showcase = displayCase && tag.x < 96f;
            var choice: f32;
            if (displayCase) {
                choice = select(80f, 48f, showcase);
            } else {
                choice = 16f;
            }
            vertexOut.elevation = vec4f(vertexOut.elevation.xyz - vec3f(bay * 64f, recess * 2f, choice),
                vertexOut.elevation.w);
            vertexOut.shopEntry = vec2f(recess * select(0.01f, -0.01f, showcase), bay - 0.5f + select(0f, 64f,
                    displayCase));
        }
    }
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const towerPaint=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.fixturePoint = vertexIn.position;
    vertexOut.fixtureAxis = vertexIn.normal;
    vertexOut.site = (scene.modelMatrix * vec4f(transformed, 1f)).xyz;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const towerPlaster=`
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
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
    vertexOut.vWorldPosition = worldPosition.xyz;
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const towerMetal=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.fixturePoint = vertexIn.position;
    vertexOut.fixtureAxis = vertexIn.normal;
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`

export const towerPodGlass=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vColor = vec4f(vertexIn.color, 1f);
    let transformedNormal = scene.normalMatrix * vertexIn.normal;
    vertexOut.vNormal = normalize(transformedNormal);
    let transformed = vertexIn.position;
    vertexOut.fixturePoint = vertexIn.position;
    vertexOut.fixtureAxis = vertexIn.normal;
    var railDir = vertexIn.normal.zx * vec2f(1f, -1f);
    railDir *= inverseSqrt(max(0.002f, dot(railDir, railDir)));
    vertexOut.glassPoint = vec4f(dot(vertexIn.position.xz, railDir), vertexIn.position.y, 0f, 0f);
${Projection.vertexToView}
    let worldPosition = scene.modelMatrix * vec4f(transformed, 1f);
${Projection.sunProjection}
${Projection.clipSpace}
}
`
