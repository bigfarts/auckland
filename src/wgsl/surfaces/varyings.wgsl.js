export const paint=`
struct VertexOutput {
    @location(0) site: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const depth=`
struct VertexOutput {
    @location(0) vHighPrecisionZW: vec2f,
    @builtin(position) position: vec4f,
}
`

export const surface=`
struct VertexOutput {
    @location(0) vViewPosition: vec3f,
    @location(1) vWorldPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const surfaceMetal=`
struct VertexOutput {
    @location(0) vViewPosition: vec3f,
    @location(1) vColor: vec4f,
    @location(2) vNormal: vec3f,
    @location(3) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const glass=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) paneUV: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const surfaceRock=`
struct VertexOutput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const depthBark=`
struct VertexOutput {
    @location(0) vMapUv: vec2f,
    @location(1) vHighPrecisionZW: vec2f,
    @builtin(position) position: vec4f,
}
`

export const plane=`
struct VertexOutput {
    @location(0) shoot: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vWorldPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const road=`
struct VertexOutput {
    @location(0) site: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const lambert=`
struct VertexOutput {
    @location(0) site: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(4) vWorldPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const earth=`
struct VertexOutput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vNormalMapUv: vec2f,
    @location(3) vWorldPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const outcrop=`
struct VertexOutput {
    @location(0) terrainFrame: vec4f,
    @location(1) cellPosition: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const physical=`
struct VertexOutput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vNormalMapUv: vec2f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const tihiMesh=`
struct VertexOutput {
    @location(0) tideMark: vec3f,
    @location(1) planks: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const plantBed=`
struct VertexOutput {
    @location(0) bedPosition: vec2f,
    @location(1) bedSeason: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vWorldPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const autumnLeaf=`
struct VertexOutput {
    @location(0) fallenLeaf: vec3f,
    @location(1) leafCell: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vWorldPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const plantDuff=`
struct VertexOutput {
    @location(0) leafDetail: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const plantGrass=`
struct VertexOutput {
    @location(0) vergeUV: vec4f,
    @location(1) turfCover: f32,
    @location(2) vViewPosition: vec3f,
    @location(3) vWorldPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const winterGlass=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) winterUV: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vWorldPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const winterWater=`
struct VertexOutput {
    @location(0) basinUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const winterPetal=`
struct VertexOutput {
    @location(0) leafCoord: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const canopy=`
struct VertexOutput {
    @location(0) foliageLevel: vec2f,
    @location(1) foliagePhase: f32,
    @location(2) leafUV: vec2f,
    @location(3) barkPoint: vec4f,
    @location(4) vViewPosition: vec3f,
    @location(5) vMapUv: vec2f,
    @location(6) vNormalMapUv: vec2f,
    @location(7) vWorldPosition: vec3f,
    @location(8) vColor: vec4f,
    @location(9) vNormal: vec3f,
    @location(10) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const depthTinted=`
struct VertexOutput {
    @location(0) foliageLevel: vec2f,
    @location(1) foliagePhase: f32,
    @location(2) leafUV: vec2f,
    @location(3) vMapUv: vec2f,
    @location(4) vHighPrecisionZW: vec2f,
    @builtin(position) position: vec4f,
}
`

export const treeWoodStone0=`
struct VertexOutput {
    @location(0) foliageLevel: vec2f,
    @location(1) foliagePhase: f32,
    @location(2) leafUV: vec2f,
    @location(3) stonePosition: vec3f,
    @location(4) vViewPosition: vec3f,
    @location(5) vMapUv: vec2f,
    @location(6) vNormalMapUv: vec2f,
    @location(7) vWorldPosition: vec3f,
    @location(8) vColor: vec4f,
    @location(9) vNormal: vec3f,
    @location(10) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const canopyTinted=`
struct VertexOutput {
    @location(0) leafLayer: vec4f,
    @location(1) foliageLevel: vec2f,
    @location(2) foliagePhase: f32,
    @location(3) leafUV: vec2f,
    @location(4) vViewPosition: vec3f,
    @location(5) vWorldPosition: vec3f,
    @location(6) vColor: vec4f,
    @location(7) vNormal: vec3f,
    @location(8) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const depthTreeFlax0=`
struct VertexOutput {
    @location(0) foliageLevel: vec2f,
    @location(1) foliagePhase: f32,
    @location(2) leafUV: vec2f,
    @location(3) vHighPrecisionZW: vec2f,
    @builtin(position) position: vec4f,
}
`

export const canopyTreeCrown1=`
struct VertexOutput {
    @location(0) tissueBase: vec3f,
    @location(1) tissueRay: vec4f,
    @location(2) leafLayer: vec4f,
    @location(3) foliageLevel: vec2f,
    @location(4) foliagePhase: f32,
    @location(5) leafUV: vec2f,
    @location(6) vViewPosition: vec3f,
    @location(7) vMapUv: vec2f,
    @location(8) vWorldPosition: vec3f,
    @location(9) vColor: vec4f,
    @location(10) vNormal: vec3f,
    @location(11) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const canopyTreeBush=`
struct VertexOutput {
    @location(0) leafLayer: vec4f,
    @location(1) foliageLevel: vec2f,
    @location(2) foliagePhase: f32,
    @location(3) leafUV: vec2f,
    @location(4) vViewPosition: vec3f,
    @location(5) vMapUv: vec2f,
    @location(6) vWorldPosition: vec3f,
    @location(7) vColor: vec4f,
    @location(8) vNormal: vec3f,
    @location(9) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const treeBlade=`
struct VertexOutput {
    @location(0) tissueBase: vec3f,
    @location(1) tissueRay: vec4f,
    @location(2) leafLayer: vec4f,
    @location(3) foliageLevel: vec2f,
    @location(4) foliagePhase: f32,
    @location(5) leafUV: vec2f,
    @location(6) vViewPosition: vec3f,
    @location(7) vWorldPosition: vec3f,
    @location(8) vColor: vec4f,
    @location(9) vNormal: vec3f,
    @location(10) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const screenGlass=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const podGlass=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const tidalConcrete=`
struct VertexOutput {
    @location(0) tideMark: vec3f,
    @location(1) planks: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vNormalMapUv: vec2f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const physicalMotorway=`
struct VertexOutput {
    @location(0) lane: vec4f,
    @location(1) edge: vec4f,
    @location(2) arms: vec2f,
    @location(3) vViewPosition: vec3f,
    @location(4) vMapUv: vec2f,
    @location(5) vNormalMapUv: vec2f,
    @location(6) vColor: vec4f,
    @location(7) vNormal: vec3f,
    @location(8) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const bridgeRoad=`
struct VertexOutput {
    @location(0) roadLanes: vec4f,
    @location(1) site: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vNormalMapUv: vec2f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const court=`
struct VertexOutput {
    @location(0) courtUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const twine=`
struct VertexOutput {
    @location(0) openNet: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const conductor=`
struct VertexOutput {
    @location(0) wire: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const profile=`
struct VertexOutput {
    @location(0) profileUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const tactile=`
struct VertexOutput {
    @location(0) warningUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const kerb=`
struct VertexOutput {
    @location(0) kerbSection: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(4) vWorldPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const windows=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) paneCoord: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vWorldPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const joinery=`
struct VertexOutput {
    @location(0) joineryUv: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const asbVeil=`
struct VertexOutput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vNormal: vec3f,
    @location(3) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const cityRill=`
struct VertexOutput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const physicalHomeBrick=`
struct VertexOutput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vBumpMapUv: vec2f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const panTiles=`
struct VertexOutput {
    @location(0) pitchCoords: vec4f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const ventilation=`
struct VertexOutput {
    @location(0) fanUv: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const housePane=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) casement: vec2f,
    @location(2) @interpolate(flat) roomData: vec4f,
    @location(3) vViewPosition: vec3f,
    @location(4) vWorldPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const balustrade=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) @interpolate(flat) flatPlate: f32,
    @location(2) vViewPosition: vec3f,
    @location(3) vWorldPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const archDeck=`
struct VertexOutput {
    @location(0) deckCoordinates: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vNormalMapUv: vec2f,
    @location(3) vWorldPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const archParking=`
struct VertexOutput {
    @location(0) garage: vec4f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const archSlate=`
struct VertexOutput {
    @location(0) metric: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const edenFilm=`
struct VertexOutput {
    @location(0) stadiumUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const growPane=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) growUV: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vWorldPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const basic=`
struct VertexOutput {
    @location(0) vColor: vec4f,
    @builtin(position) position: vec4f,
}
`

export const oldArtsDial=`
struct VertexOutput {
    @location(0) dialUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const oldArtsStone=`
struct VertexOutput {
    @location(0) vCourse: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const oldArtsPane=`
struct VertexOutput {
    @location(0) opening: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const libraryMesh=`
struct VertexOutput {
    @location(0) wireUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const libraryAisle=`
struct VertexOutput {
    @location(0) aisleUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const libraryPane=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) readingBay: vec2f,
    @location(2) @interpolate(flat) flatPlate: f32,
    @location(3) vViewPosition: vec3f,
    @location(4) vWorldPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const theatreNeon=`
struct VertexOutput {
    @location(0) surfacePoint: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const hiwaSteel=`
struct VertexOutput {
    @location(0) sheetUV: vec2f,
    @location(1) @interpolate(flat) flatPlate: f32,
    @location(2) vViewPosition: vec3f,
    @location(3) vWorldPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const governmentBoards=`
struct VertexOutput {
    @location(0) housePlank: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const glennPavers=`
struct VertexOutput {
    @location(0) glennUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(4) vWorldPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const glennPane=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) glennUV: vec2f,
    @location(2) @interpolate(flat) flatPlate: f32,
    @location(3) vViewPosition: vec3f,
    @location(4) vWorldPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const ferryDial=`
struct VertexOutput {
    @location(0) clockPoint: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const quayEnsign=`
struct VertexOutput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const archAisle=`
struct VertexOutput {
    @location(0) hallUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const campbell=`
struct VertexOutput {
    @location(0) foyerUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const melville=`
struct VertexOutput {
    @location(0) @interpolate(flat) hallFinish: f32,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const urbanGlass=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) elevation: vec4f,
    @location(2) shopEntry: vec2f,
    @location(3) vViewPosition: vec3f,
    @location(4) vWorldPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const airportPane=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) terminalUV: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const airportClad=`
struct VertexOutput {
    @location(0) terminalUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const airportWalk=`
struct VertexOutput {
    @location(0) terminalUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vNormalMapUv: vec2f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const airportScreen=`
struct VertexOutput {
    @location(0) screenMetres: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const stationCast=`
struct VertexOutput {
    @location(0) castUV: vec2f,
    @location(1) castSite: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const stationFrit=`
struct VertexOutput {
    @location(0) panelDistance: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const physicalMitFloor=`
struct VertexOutput {
    @location(0) platformUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const stationSail=`
struct VertexOutput {
    @location(0) platformUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const stationLining=`
struct VertexOutput {
    @location(0) platformUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const stationGlass=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) platformUV: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const cityPool=`
struct VertexOutput {
    @location(0) poolField: vec4f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const streetMirror=`
struct VertexOutput {
    @location(0) vDisc: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const portersScreen=`
struct VertexOutput {
    @location(0) guardPosition: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const tunnelLiner=`
struct VertexOutput {
    @location(0) boreMetric: vec2f,
    @location(1) boreView: vec3f,
    @location(2) vColor: vec4f,
    @builtin(position) position: vec4f,
}
`

export const groundFlat=`
struct VertexOutput {
    @location(0) atlasUV: vec2f,
    @location(1) ortho: vec3f,
    @location(2) planeBand: f32,
    @location(3) terrainFrame: vec4f,
    @location(4) beachSection: vec3f,
    @location(5) vViewPosition: vec3f,
    @location(6) vMapUv: vec2f,
    @location(7) vNormal: vec3f,
    @location(8) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const signVinyl=`
struct VertexOutput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vEmissiveMapUv: vec2f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const signShop=`
struct VertexOutput {
    @location(0) signFlux: f32,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vEmissiveMapUv: vec2f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const towerPaint=`
struct VertexOutput {
    @location(0) fixturePoint: vec3f,
    @location(1) fixtureAxis: vec3f,
    @location(2) site: vec3f,
    @location(3) vViewPosition: vec3f,
    @location(4) vWorldPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const towerPlaster=`
struct VertexOutput {
    @location(0) fixturePoint: vec3f,
    @location(1) fixtureAxis: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vWorldPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const towerMetal=`
struct VertexOutput {
    @location(0) fixturePoint: vec3f,
    @location(1) fixtureAxis: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const towerPodGlass=`
struct VertexOutput {
    @location(0) fixturePoint: vec3f,
    @location(1) fixtureAxis: vec3f,
    @location(2) glassPoint: vec4f,
    @location(3) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const bridgePaint=`
struct VertexOutput {
    @location(0) fixturePoint: vec3f,
    @location(1) fixtureAxis: vec3f,
    @location(2) spanIrradiance: vec4f,
    @location(3) spanPoint: vec3f,
    @location(4) vViewPosition: vec3f,
    @location(5) vWorldPosition: vec3f,
    @location(6) vColor: vec4f,
    @location(7) vNormal: vec3f,
    @location(8) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const bridgePierFace=`
struct VertexOutput {
    @location(0) fixturePoint: vec3f,
    @location(1) fixtureAxis: vec3f,
    @location(2) spanIrradiance: vec4f,
    @location(3) spanPoint: vec3f,
    @location(4) vViewPosition: vec3f,
    @location(5) vMapUv: vec2f,
    @location(6) vWorldPosition: vec3f,
    @location(7) vColor: vec4f,
    @location(8) vNormal: vec3f,
    @location(9) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const bridgePennant=`
struct VertexOutput {
    @location(0) spanIrradiance: vec4f,
    @location(1) spanPoint: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vWorldPosition: vec3f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const bridgeBridgeSurf=`
struct VertexOutput {
    @location(0) spanIrradiance: vec4f,
    @location(1) spanPoint: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vNormalMapUv: vec2f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const bridgeBridgeGuide=`
struct VertexOutput {
    @location(0) spanIrradiance: vec4f,
    @location(1) spanPoint: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const bridgeBridgeWire=`
struct VertexOutput {
    @location(0) spanIrradiance: vec4f,
    @location(1) spanPoint: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const trainBody=`
struct VertexOutput {
    @location(0) vRailLight: vec4f,
    @location(1) vCoating: vec4f,
    @location(2) vDuty: vec4f,
    @location(3) vDetails: vec4f,
    @location(4) vLocal: vec3f,
    @location(5) vDecal: vec2f,
    @location(6) vViewPosition: vec3f,
    @location(7) vColor: vec4f,
    @location(8) vNormal: vec3f,
    @location(9) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const coachPane=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) vCoating: vec4f,
    @location(2) vDuty: vec4f,
    @location(3) vDetails: vec4f,
    @location(4) vLocal: vec3f,
    @location(5) vDecal: vec2f,
    @location(6) vViewPosition: vec3f,
    @location(7) vColor: vec4f,
    @location(8) vNormal: vec3f,
    @location(9) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const departures=`
struct VertexOutput {
    @location(0) vMapUv: vec2f,
    @builtin(position) position: vec4f,
}
`

export const phong=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const marinaCarrier=`
struct VertexOutput {
    @location(0) tractorLabel: vec2f,
    @location(1) machineFrame: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vWorldPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const marinaShipPlate=`
struct VertexOutput {
    @location(0) plateUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const lambertDeckWet=`
struct VertexOutput {
    @location(0) tideMark: vec3f,
    @location(1) planks: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vWorldPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const marinaCollar=`
struct VertexOutput {
    @location(0) vViewPosition: vec3f,
    @location(1) vAlphaMapUv: vec2f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const marinaCollarDepth=`
struct VertexOutput {
    @location(0) vAlphaMapUv: vec2f,
    @location(1) vHighPrecisionZW: vec2f,
    @builtin(position) position: vec4f,
}
`

export const marinaFreight=`
struct VertexOutput {
    @location(0) panel: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const marinaPointStone=`
struct VertexOutput {
    @location(0) tideMark: vec3f,
    @location(1) planks: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vWorldPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const ropaxWet=`
struct VertexOutput {
    @location(0) seaLocal: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(2) vWorldPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const windscreen=`
struct VertexOutput {
    @location(0) glassPoint: vec4f,
    @location(1) vMetal: vec4f,
    @location(2) vMotion: vec3f,
    @location(3) vViewPosition: vec3f,
    @location(4) vMapUv: vec2f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const physicalTinted=`
struct VertexOutput {
    @location(0) vMetal: vec4f,
    @location(1) vMotion: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const coachPaneBeforeRain=`
struct VertexOutput {
    @location(0) vCoating: vec4f,
    @location(1) vDuty: vec4f,
    @location(2) vDetails: vec4f,
    @location(3) vLocal: vec3f,
    @location(4) vDecal: vec2f,
    @location(5) vViewPosition: vec3f,
    @location(6) vColor: vec4f,
    @location(7) vNormal: vec3f,
    @location(8) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`
