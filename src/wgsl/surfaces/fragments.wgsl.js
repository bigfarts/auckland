export const paint=`
struct FragmentInput {
    @location(0) site: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const depth=`
struct FragmentInput {
    @location(0) vHighPrecisionZW: vec2f,
}
`

export const surface=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const metal=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vColor: vec4f,
    @location(2) vNormal: vec3f,
    @location(3) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const glass=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) paneUV: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const surfaceFar=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const lambert=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const depthBark=`
struct FragmentInput {
    @location(1) vHighPrecisionZW: vec2f,
}
`

export const plane=`
struct FragmentInput {
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const depthCutout=`
struct FragmentInput {
    @location(0) vMapUv: vec2f,
    @location(1) vHighPrecisionZW: vec2f,
}
`

export const siding=`
struct FragmentInput {
    @location(0) site: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const roof=`
struct FragmentInput {
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const road=`
struct FragmentInput {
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

export const lawn=`
struct FragmentInput {
    @location(0) site: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const earth=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vNormalMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const bark=`
struct FragmentInput {
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const outcrop=`
struct FragmentInput {
    @location(0) terrainFrame: vec4f,
    @location(1) cellPosition: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const physical=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vNormalMapUv: vec2f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const lookoutRail=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vColor: vec4f,
    @location(2) vNormal: vec3f,
    @location(3) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const tihiMesh=`
struct FragmentInput {
    @location(1) planks: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const plantBed=`
struct FragmentInput {
    @location(0) bedPosition: vec2f,
    @location(1) bedSeason: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const autumnLeaf=`
struct FragmentInput {
    @location(0) fallenLeaf: vec3f,
    @location(1) leafCell: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const plantLitter=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const plantDuff=`
struct FragmentInput {
    @location(0) leafDetail: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const plantGrass=`
struct FragmentInput {
    @location(0) vergeUV: vec4f,
    @location(1) turfCover: f32,
    @location(2) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const winterGlass=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) winterUV: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const winterWater=`
struct FragmentInput {
    @location(0) basinUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const winterPetal=`
struct FragmentInput {
    @location(0) leafCoord: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const canopy=`
struct FragmentInput {
    @location(0) foliageLevel: vec2f,
    @location(3) barkPoint: vec4f,
    @location(4) vViewPosition: vec3f,
    @location(5) vMapUv: vec2f,
    @location(6) vNormalMapUv: vec2f,
    @location(8) vColor: vec4f,
    @location(9) vNormal: vec3f,
    @location(10) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const depthTinted=`
struct FragmentInput {
    @location(0) foliageLevel: vec2f,
    @location(1) foliagePhase: f32,
    @location(4) vHighPrecisionZW: vec2f,
    @builtin(position) position: vec4f,
}
`

export const treeWoodPalm0=`
struct FragmentInput {
    @location(0) foliageLevel: vec2f,
    @location(2) leafUV: vec2f,
    @location(3) barkPoint: vec4f,
    @location(4) vViewPosition: vec3f,
    @location(5) vMapUv: vec2f,
    @location(6) vNormalMapUv: vec2f,
    @location(8) vColor: vec4f,
    @location(9) vNormal: vec3f,
    @location(10) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const treeWoodStone0=`
struct FragmentInput {
    @location(0) foliageLevel: vec2f,
    @location(3) stonePosition: vec3f,
    @location(4) vViewPosition: vec3f,
    @location(8) vColor: vec4f,
    @location(9) vNormal: vec3f,
    @location(10) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const canopyTinted=`
struct FragmentInput {
    @location(0) leafLayer: vec4f,
    @location(1) foliageLevel: vec2f,
    @location(2) foliagePhase: f32,
    @location(3) leafUV: vec2f,
    @location(4) vViewPosition: vec3f,
    @location(6) vColor: vec4f,
    @location(7) vNormal: vec3f,
    @location(8) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const depthTreeBlade=`
struct FragmentInput {
    @location(0) foliageLevel: vec2f,
    @location(1) foliagePhase: f32,
    @location(3) vHighPrecisionZW: vec2f,
    @builtin(position) position: vec4f,
}
`

export const canopyTreeCrown1=`
struct FragmentInput {
    @location(0) tissueBase: vec3f,
    @location(1) tissueRay: vec4f,
    @location(2) leafLayer: vec4f,
    @location(3) foliageLevel: vec2f,
    @location(4) foliagePhase: f32,
    @location(5) leafUV: vec2f,
    @location(6) vViewPosition: vec3f,
    @location(7) vMapUv: vec2f,
    @location(9) vColor: vec4f,
    @location(10) vNormal: vec3f,
    @location(11) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const depthTreeBush=`
struct FragmentInput {
    @location(0) foliageLevel: vec2f,
    @location(1) foliagePhase: f32,
    @location(3) vMapUv: vec2f,
    @location(4) vHighPrecisionZW: vec2f,
    @builtin(position) position: vec4f,
}
`

export const canopyTreeBush=`
struct FragmentInput {
    @location(0) leafLayer: vec4f,
    @location(1) foliageLevel: vec2f,
    @location(2) foliagePhase: f32,
    @location(3) leafUV: vec2f,
    @location(4) vViewPosition: vec3f,
    @location(5) vMapUv: vec2f,
    @location(7) vColor: vec4f,
    @location(8) vNormal: vec3f,
    @location(9) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const depthTreeFlax0=`
struct FragmentInput {
    @location(0) foliageLevel: vec2f,
    @location(1) foliagePhase: f32,
    @location(2) leafUV: vec2f,
    @location(3) vHighPrecisionZW: vec2f,
    @builtin(position) position: vec4f,
}
`

export const treeBlade=`
struct FragmentInput {
    @location(0) tissueBase: vec3f,
    @location(1) tissueRay: vec4f,
    @location(2) leafLayer: vec4f,
    @location(3) foliageLevel: vec2f,
    @location(4) foliagePhase: f32,
    @location(5) leafUV: vec2f,
    @location(6) vViewPosition: vec3f,
    @location(8) vColor: vec4f,
    @location(9) vNormal: vec3f,
    @location(10) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const treeLaminaDepth=`
struct FragmentInput {
    @location(0) foliageLevel: vec2f,
    @location(1) foliagePhase: f32,
    @location(2) leafUV: vec2f,
    @location(3) vMapUv: vec2f,
    @location(4) vHighPrecisionZW: vec2f,
    @builtin(position) position: vec4f,
}
`

export const resin=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vNormalMapUv: vec2f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const screenGlassBack=`
struct FragmentInput {
    @location(1) vViewPosition: vec3f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const screenGlass=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) vViewPosition: vec3f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const podGlass=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const surfacePierFace=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const tidalConcrete=`
struct FragmentInput {
    @location(0) tideMark: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vNormalMapUv: vec2f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const motorway=`
struct FragmentInput {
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
    @builtin(front_facing) frontFacing: bool,
}
`

export const bridgeRoad=`
struct FragmentInput {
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
struct FragmentInput {
    @location(0) courtUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const twine=`
struct FragmentInput {
    @location(0) openNet: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const conductor=`
struct FragmentInput {
    @location(0) wire: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const profile=`
struct FragmentInput {
    @location(0) profileUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const tactile=`
struct FragmentInput {
    @location(0) warningUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const kerb=`
struct FragmentInput {
    @location(0) kerbSection: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const windows=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) paneCoord: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const joinery=`
struct FragmentInput {
    @location(0) joineryUv: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const asbVeil=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vNormal: vec3f,
    @location(3) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const cityRill=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const archBlock=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vBumpMapUv: vec2f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const panTiles=`
struct FragmentInput {
    @location(0) pitchCoords: vec4f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const ventilation=`
struct FragmentInput {
    @location(0) fanUv: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const housePane=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) casement: vec2f,
    @location(2) @interpolate(flat) roomData: vec4f,
    @location(3) vViewPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const balustradeBack=`
struct FragmentInput {
    @location(1) @interpolate(flat) flatPlate: f32,
    @location(2) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const balustrade=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) @interpolate(flat) flatPlate: f32,
    @location(2) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const archDeck=`
struct FragmentInput {
    @location(0) deckCoordinates: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vNormalMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const archParking=`
struct FragmentInput {
    @location(0) garage: vec4f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const archSlate=`
struct FragmentInput {
    @location(0) metric: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const edenFilm=`
struct FragmentInput {
    @location(0) stadiumUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const growPane=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) growUV: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const basic=`
struct FragmentInput {
    @location(0) vColor: vec4f,
}
`

export const oldArtsDial=`
struct FragmentInput {
    @location(0) dialUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const oldArtsStone=`
struct FragmentInput {
    @location(0) vCourse: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const oldArtsPane=`
struct FragmentInput {
    @location(0) opening: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const libraryMesh=`
struct FragmentInput {
    @location(0) wireUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const libraryAisle=`
struct FragmentInput {
    @location(0) aisleUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const libraryPane=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) readingBay: vec2f,
    @location(2) @interpolate(flat) flatPlate: f32,
    @location(3) vViewPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const theatreNeon=`
struct FragmentInput {
    @location(0) surfacePoint: vec2f,
    @location(3) vColor: vec4f,
}
`

export const hiwaSteel=`
struct FragmentInput {
    @location(0) sheetUV: vec2f,
    @location(1) @interpolate(flat) flatPlate: f32,
    @location(2) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const governmentBoards=`
struct FragmentInput {
    @location(0) housePlank: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const glennPavers=`
struct FragmentInput {
    @location(0) glennUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vMapUv: vec2f,
    @location(3) vNormalMapUv: vec2f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const glennPane=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) glennUV: vec2f,
    @location(2) @interpolate(flat) flatPlate: f32,
    @location(3) vViewPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const glennScreenBack=`
struct FragmentInput {
    @location(1) glennUV: vec2f,
    @location(2) @interpolate(flat) flatPlate: f32,
    @location(3) vViewPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const glennScreen=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) glennUV: vec2f,
    @location(2) @interpolate(flat) flatPlate: f32,
    @location(3) vViewPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const ferryDial=`
struct FragmentInput {
    @location(0) clockPoint: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const quayEnsign=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const archAisle=`
struct FragmentInput {
    @location(0) hallUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const campbell=`
struct FragmentInput {
    @location(0) foyerUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const melville=`
struct FragmentInput {
    @location(0) @interpolate(flat) hallFinish: f32,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const urbanGlass=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) elevation: vec4f,
    @location(2) shopEntry: vec2f,
    @location(3) vViewPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const airportPane=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) terminalUV: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const airportClad=`
struct FragmentInput {
    @location(0) terminalUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const airportFloor=`
struct FragmentInput {
    @location(0) terminalUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const airportWalk=`
struct FragmentInput {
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
struct FragmentInput {
    @location(0) screenMetres: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const stationCast=`
struct FragmentInput {
    @location(0) castUV: vec2f,
    @location(1) castSite: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const stationFrit=`
struct FragmentInput {
    @location(0) panelDistance: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const physicalStationDeck=`
struct FragmentInput {
    @location(0) platformUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vNormalMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const stationMesh=`
struct FragmentInput {
    @location(0) platformUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const stationSail=`
struct FragmentInput {
    @location(0) platformUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const stationTimber=`
struct FragmentInput {
    @location(0) platformUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const mitFloor=`
struct FragmentInput {
    @location(0) platformUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vNormalMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
}
`

export const stationInside=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vColor: vec4f,
    @location(2) vNormal: vec3f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const stationStone=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vNormalMapUv: vec2f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const stationLining=`
struct FragmentInput {
    @location(0) platformUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const stationGlass=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) platformUV: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const stationMark=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vNormal: vec3f,
    @location(3) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const cityPool=`
struct FragmentInput {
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
struct FragmentInput {
    @location(0) vDisc: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const portersScreen=`
struct FragmentInput {
    @location(0) guardPosition: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(2) vColor: vec4f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const tunnelLiner=`
struct FragmentInput {
    @location(0) boreMetric: vec2f,
    @location(1) boreView: vec3f,
    @location(2) vColor: vec4f,
}
`

export const tunnelRoad=`
struct FragmentInput {
    @location(0) lane: vec4f,
    @location(1) edge: vec4f,
    @location(2) arms: vec2f,
    @location(3) vViewPosition: vec3f,
    @location(4) vMapUv: vec2f,
    @location(6) vColor: vec4f,
}
`

export const groundFlat=`
struct FragmentInput {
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
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(2) vEmissiveMapUv: vec2f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const signShop=`
struct FragmentInput {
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
struct FragmentInput {
    @location(0) fixturePoint: vec3f,
    @location(1) fixtureAxis: vec3f,
    @location(2) site: vec3f,
    @location(3) vViewPosition: vec3f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const towerPlaster=`
struct FragmentInput {
    @location(0) fixturePoint: vec3f,
    @location(1) fixtureAxis: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const towerMetal=`
struct FragmentInput {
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
struct FragmentInput {
    @location(0) fixturePoint: vec3f,
    @location(2) glassPoint: vec4f,
    @location(3) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const bridgePaint=`
struct FragmentInput {
    @location(0) fixturePoint: vec3f,
    @location(1) fixtureAxis: vec3f,
    @location(2) spanIrradiance: vec4f,
    @location(3) spanPoint: vec3f,
    @location(4) vViewPosition: vec3f,
    @location(6) vColor: vec4f,
    @location(7) vNormal: vec3f,
    @location(8) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const bridgePierFace=`
struct FragmentInput {
    @location(0) fixturePoint: vec3f,
    @location(1) fixtureAxis: vec3f,
    @location(2) spanIrradiance: vec4f,
    @location(3) spanPoint: vec3f,
    @location(4) vViewPosition: vec3f,
    @location(5) vMapUv: vec2f,
    @location(7) vColor: vec4f,
    @location(8) vNormal: vec3f,
    @location(9) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const bridgeBridgeBox=`
struct FragmentInput {
    @location(0) fixturePoint: vec3f,
    @location(1) fixtureAxis: vec3f,
    @location(2) spanIrradiance: vec4f,
    @location(3) spanPoint: vec3f,
    @location(4) vViewPosition: vec3f,
    @location(5) lipOffset: vec3f,
    @location(6) vColor: vec4f,
    @location(7) vNormal: vec3f,
    @location(8) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const bridgePennant=`
struct FragmentInput {
    @location(0) spanIrradiance: vec4f,
    @location(1) spanPoint: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const bridgeBridgeSurf=`
struct FragmentInput {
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
struct FragmentInput {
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
struct FragmentInput {
    @location(0) spanIrradiance: vec4f,
    @location(1) spanPoint: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const trainBody=`
struct FragmentInput {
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
    @builtin(front_facing) frontFacing: bool,
}
`

export const coachPane=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) vCoating: vec4f,
    @location(2) vDuty: vec4f,
    @location(3) vDetails: vec4f,
    @location(4) vLocal: vec3f,
    @location(5) vDecal: vec2f,
    @location(6) vViewPosition: vec3f,
    @location(7) vColor: vec4f,
    @location(8) vNormal: vec3f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const departures=`
struct FragmentInput {
    @location(0) vMapUv: vec2f,
}
`

export const marinaFerryType=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vMapUv: vec2f,
    @location(3) vNormal: vec3f,
    @location(4) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const marinaPierGlass=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const marinaCarrier=`
struct FragmentInput {
    @location(0) tractorLabel: vec2f,
    @location(1) machineFrame: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const marinaShipPlate=`
struct FragmentInput {
    @location(0) plateUV: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const lambertDeckWet=`
struct FragmentInput {
    @location(1) planks: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const marinaCollar=`
struct FragmentInput {
    @location(0) vViewPosition: vec3f,
    @location(1) vAlphaMapUv: vec2f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const marinaCollarDepth=`
struct FragmentInput {
    @location(0) vAlphaMapUv: vec2f,
    @location(1) vHighPrecisionZW: vec2f,
}
`

export const marinaFreight=`
struct FragmentInput {
    @location(0) panel: vec2f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const marinaPointStone=`
struct FragmentInput {
    @location(0) tideMark: vec3f,
    @location(1) planks: vec2f,
    @location(2) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const marinaPierGlassBack=`
struct FragmentInput {
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
}
`

export const marinaBasalt=`
struct FragmentInput {
    @location(0) tideMark: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(5) vColor: vec4f,
    @location(6) vNormal: vec3f,
    @location(7) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const ropaxWet=`
struct FragmentInput {
    @location(0) seaLocal: vec3f,
    @location(1) vViewPosition: vec3f,
    @location(3) vColor: vec4f,
    @location(4) vNormal: vec3f,
    @location(5) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const windscreenBack=`
struct FragmentInput {
    @location(1) vMetal: vec4f,
    @location(2) vMotion: vec3f,
    @location(3) vViewPosition: vec3f,
    @location(6) vNormal: vec3f,
}
`

export const windscreen=`
struct FragmentInput {
    @location(0) glassPoint: vec4f,
    @location(1) vMetal: vec4f,
    @location(2) vMotion: vec3f,
    @location(3) vViewPosition: vec3f,
    @location(6) vNormal: vec3f,
}
`

export const vehicle=`
struct FragmentInput {
    @location(0) vMetal: vec4f,
    @location(1) vMotion: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(3) vMapUv: vec2f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(position) position: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const coachPaneBeforeRain=`
struct FragmentInput {
    @location(0) vCoating: vec4f,
    @location(1) vDuty: vec4f,
    @location(2) vDetails: vec4f,
    @location(3) vLocal: vec3f,
    @location(4) vDecal: vec2f,
    @location(5) vViewPosition: vec3f,
    @location(6) vColor: vec4f,
    @location(7) vNormal: vec3f,
    @builtin(front_facing) frontFacing: bool,
}
`

export const windscreenBeforeRain=`
struct FragmentInput {
    @location(0) vMetal: vec4f,
    @location(1) vMotion: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(5) vNormal: vec3f,
}
`

export const autumnLeafNoRelief=`
struct FragmentInput {
    @location(0) fallenLeaf: vec3f,
    @location(2) vViewPosition: vec3f,
    @location(4) vColor: vec4f,
    @location(5) vNormal: vec3f,
    @location(6) vDirectionalShadowCoord: vec4f,
    @builtin(front_facing) frontFacing: bool,
}
`
