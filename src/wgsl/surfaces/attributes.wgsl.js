export const surface=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
    @location(3) color: vec3f,
}
`

export const surfaceFluoro=`
struct VertexInput {
    @location(0) position: vec3f,
}
`

export const surfaceRock=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) color: vec3f,
}
`

export const surfaceDepartures=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(2) uv: vec2f,
}
`

export const lambert=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) instanceColor: vec3f,
    @location(5) position: vec3f,
    @location(6) normal: vec3f,
    @location(7) uv: vec2f,
    @location(8) color: vec3f,
}
`

export const plantChip=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) instanceColor: vec3f,
    @location(5) position: vec3f,
    @location(6) normal: vec3f,
    @location(8) color: vec3f,
}
`

export const depth=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) instanceColor: vec3f,
    @location(5) position: vec3f,
    @location(7) uv: vec2f,
}
`

const timberInput=layer=>`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) instanceColor: vec3f,
    @location(5) position: vec3f,
    @location(6) normal: vec3f,
    @location(7) uv: vec2f,
    @location(8) color: vec4f,
    ${layer}
}
`
export const timber=timberInput('')
export const treeWoodPlane0=timberInput('@location(9) standLayer: f32,')

export const treeWoodPlane0Depth=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) instanceColor: vec3f,
    @location(5) position: vec3f,
    @location(7) uv: vec2f,
    @location(8) standLayer: f32,
}
`

export const depthLamp=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(5) position: vec3f,
    @location(7) uv: vec2f,
}
`

export const treeCrown0=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) instanceColor: vec3f,
    @location(5) position: vec3f,
    @location(6) normal: vec3f,
    @location(7) uv: vec2f,
    @location(8) color: vec3f,
    @location(9) standLayer: f32,
    @location(10) leafOrder: vec2f,
    @location(11) shootRoot: vec4f,
}
`

export const treePlane0Depth=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(5) position: vec3f,
    @location(7) uv: vec2f,
    @location(8) leafOrder: vec2f,
    @location(9) standLayer: f32,
    @location(10) shootRoot: vec4f,
}
`

export const treeCrown0Depth=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(5) position: vec3f,
    @location(7) uv: vec2f,
    @location(8) leafOrder: vec2f,
    @location(9) shootRoot: vec4f,
}
`

export const canopy=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) instanceColor: vec3f,
    @location(5) position: vec3f,
    @location(6) normal: vec3f,
    @location(7) uv: vec2f,
    @location(8) color: vec3f,
    @location(9) shootRoot: vec4f,
}
`

export const depthTreeBush=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(5) position: vec3f,
    @location(7) uv: vec2f,
    @location(8) shootRoot: vec4f,
}
`

export const canopyTreeCrown1=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) instanceColor: vec3f,
    @location(5) position: vec3f,
    @location(6) normal: vec3f,
    @location(7) uv: vec2f,
    @location(8) color: vec3f,
    @location(9) standLayer: f32,
    @location(10) leafOrder: vec2f,
}
`

export const treePlane1Depth=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(5) position: vec3f,
    @location(7) uv: vec2f,
    @location(8) leafOrder: vec2f,
    @location(9) standLayer: f32,
}
`

export const treeCrown1Depth=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(5) position: vec3f,
    @location(7) uv: vec2f,
    @location(8) leafOrder: vec2f,
}
`

export const treeBlade=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) instanceColor: vec3f,
    @location(5) position: vec3f,
    @location(6) normal: vec3f,
    @location(7) uv: vec2f,
    @location(8) color: vec3f,
    @location(9) standLayer: f32,
    @location(10) leafOrder: vec2f,
    @location(11) exterior: f32,
}
`

export const treeBladeDepth=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(5) position: vec3f,
    @location(7) uv: vec2f,
    @location(8) leafOrder: vec2f,
    @location(9) exterior: f32,
}
`

export const treeLaminaDepth=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(5) position: vec3f,
    @location(7) uv: vec2f,
    @location(8) leafOrder: vec2f,
    @location(9) standLayer: f32,
    @location(10) exterior: f32,
}
`

export const screenGlass=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
}
`

export const physical=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) color: vec3f,
    @location(4) chain: vec2f,
    @location(5) lining: vec4f,
    @location(6) kerbs: vec4f,
}
`

export const bridgeRoad=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) color: vec3f,
    @location(4) lining: vec4f,
}
`

export const surfaceAsbVeil=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
}
`

export const basic=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(3) color: vec3f,
}
`

export const tunnelLiner=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(2) uv: vec2f,
    @location(3) color: vec3f,
}
`

export const groundMorph=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) substrate: vec3f,
    @location(4) groundColour: vec3f,
    @location(5) raised: f32,
    @location(6) metric: vec2f,
    @location(7) coarseOffset: f32,
}
`

export const groundFlat=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) substrate: vec3f,
    @location(4) groundColour: vec3f,
    @location(5) raised: f32,
    @location(6) metric: vec2f,
}
`

export const signShop=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) letterLight: f32,
}
`

export const bridgePaint=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
    @location(3) color: vec3f,
    @location(4) transfer: vec4f,
}
`

export const bridgePierFace=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) color: vec3f,
    @location(4) transfer: vec4f,
}
`

export const bridgePennant=`
struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) transfer: vec4f,
}
`

export const trainBody=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) position: vec3f,
    @location(5) normal: vec3f,
    @location(6) uv: vec2f,
    @location(7) color: vec3f,
    @location(8) surface: vec4f,
    @location(9) duty: vec4f,
    @location(10) details: vec4f,
    @location(11) railLight: vec4f,
}
`

export const physicalCoachPane=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) position: vec3f,
    @location(5) normal: vec3f,
    @location(6) uv: vec2f,
    @location(7) color: vec3f,
    @location(8) surface: vec4f,
    @location(9) duty: vec4f,
    @location(10) details: vec4f,
}
`

export const marinaCarrier=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) instanceColor: vec3f,
    @location(5) position: vec3f,
    @location(6) normal: vec3f,
    @location(7) uv: vec2f,
    @location(8) color: vec3f,
    @location(9) fleetNumber: f32,
}
`

export const lampDepth=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(5) position: vec3f,
}
`

export const physicalVehicle=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) instanceColor: vec3f,
    @location(5) position: vec3f,
    @location(6) normal: vec3f,
    @location(7) uv: vec2f,
    @location(8) panel: f32,
    @location(9) grade: f32,
    @location(10) transit: vec4f,
}
`

export const vehicleShadow=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) position: vec3f,
}
`

export const vehicleShadowTinted=`
struct VertexInput {
    @location(0) instanceMatrix_col_0_: vec4f,
    @location(1) instanceMatrix_col_1_: vec4f,
    @location(2) instanceMatrix_col_2_: vec4f,
    @location(3) instanceMatrix_col_3_: vec4f,
    @location(4) instanceColor: vec3f,
    @location(5) position: vec3f,
}
`
