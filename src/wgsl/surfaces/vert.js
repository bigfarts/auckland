import * as Attributes from './attributes.wgsl.js'
import * as Bindings from './bindings.wgsl.js'
import * as DepthVert from './depth-vert.wgsl.js'
import * as FacadesFunctions from './facades-functions.wgsl.js'
import * as FacadesVert from './facades-vert.wgsl.js'
import * as GroundFunctions from './ground-functions.wgsl.js'
import * as GroundVert from './ground-vert.wgsl.js'
import * as HarbourVert from './harbour-vert.wgsl.js'
import * as LightFunctions from './light-functions.wgsl.js'
import * as RailVert from './rail-vert.wgsl.js'
import * as StreetFunctions from './street-functions.wgsl.js'
import * as StreetVert from './street-vert.wgsl.js'
import * as Types from './types.wgsl.js'
import * as Uniforms from './uniforms.wgsl.js'
import * as Variables from './variables.wgsl.js'
import * as Varyings from './varyings.wgsl.js'
import * as VegetationFunctions from './vegetation-functions.wgsl.js'
import * as VegetationVert from './vegetation-vert.wgsl.js'

export const paint=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surface, Varyings.paint,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, StreetVert.paint
]

export const depth=[
  Uniforms.surfaceVertFluoro, Attributes.surfaceFluoro, Varyings.depth, Bindings.surfaceVert,
  DepthVert.depth
]

export const surface=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surface, Varyings.surface,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, StreetVert.surface
]

export const physical=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surface,
  Varyings.surfaceMetal, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  RailVert.physical
]

export const glass=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock, Varyings.glass,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, FacadesVert.glass
]

export const surfaceRock=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertRock, Attributes.surfaceRock,
  Varyings.surfaceRock, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.surfaceRock
]

export const depthBark=[
  Uniforms.surfaceVertDepartures, Attributes.surfaceDepartures, Varyings.depthBark,
  Bindings.surfaceVert, DepthVert.depthBark
]

export const plane=[
  Types.directionalLightShadowSurface, Uniforms.planeVert, Attributes.surfaceRock, Varyings.plane,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, StreetVert.plane
]

export const garden=[
  Types.directionalLightShadowSurface, Uniforms.planeVert, Attributes.surfaceRock, Varyings.plane,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, VegetationVert.garden
]

export const road=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.surfaceRock,
  Varyings.road, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.road
]

export const lambert=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.surfaceRock,
  Varyings.lambert, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.lambert
]

export const earth=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.surfaceRock,
  Varyings.earth, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.earth
]

export const outcrop=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surface, Varyings.outcrop,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, StreetVert.outcrop
]

export const physicalResin=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.surfaceRock,
  Varyings.physical, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.physical
]

export const tihiMesh=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.tihiMesh, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.tihiMesh
]

export const plantBed=[
  Types.directionalLightShadowSurface, Uniforms.plantBedVert, Attributes.surfaceRock,
  Varyings.plantBed, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  VegetationFunctions.surveyGrass, GroundFunctions.lawnCycle, VegetationVert.plantBed
]

export const autumnLeaf=[
  Types.directionalLightShadowSurface, Uniforms.autumnLeafVert, Attributes.surfaceRock,
  Varyings.autumnLeaf, Bindings.surfaceVert, Variables.autumnLeafVert,
  LightFunctions.transformNormalByInverseViewMatrix, StreetFunctions.writeVertex,
  StreetVert.autumnLeaf
]

export const plantLitter=[
  Types.directionalLightShadowSurface, Uniforms.plantLitterVert, Attributes.surfaceRock,
  Varyings.surface, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  VegetationVert.plantLitter
]

export const plantDuff=[
  Types.directionalLightShadowSurface, Uniforms.plantDuffVert, Attributes.lambert, Varyings.plantDuff,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, VegetationVert.plantDuff
]

export const plantChip=[
  Types.directionalLightShadowSurface, Uniforms.plantDuffVert, Attributes.plantChip, Varyings.surface,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, VegetationVert.plantChip
]

export const plantGrass=[
  Types.directionalLightShadowSurface, Uniforms.plantGrassVert, Attributes.lambert,
  Varyings.plantGrass, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  LightFunctions.gustPressure, VegetationFunctions.grassWind, VegetationFunctions.surveyGrass,
  GroundFunctions.cutPigment, GroundFunctions.lawnCycle, VegetationVert.plantGrass
]

export const winterGlass=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.winterGlass, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  VegetationVert.winterGlass
]

export const winterWater=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.winterWater, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  VegetationVert.winterWater
]

export const winterPetal=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.winterPetal, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  VegetationVert.winterPetal
]

export const canopy=[
  Types.directionalLightShadowSurface, Uniforms.canopyVert, Attributes.timber, Varyings.canopy,
  Bindings.surfaceVert, Variables.canopyVert, LightFunctions.transformNormalByInverseViewMatrix,
  LightFunctions.gustPressure, LightFunctions.bentShoot, LightFunctions.foliageCoverage,
  VegetationFunctions.akuInverse2, VegetationFunctions.canopyCycle, VegetationFunctions.treePhase,
  VegetationVert.woodShelter, VegetationVert.canopy
]

export const depthTinted=[
  Uniforms.depthVert, Attributes.depth, Varyings.depthTinted, Bindings.surfaceVert,
  Variables.canopyVert, LightFunctions.gustPressure, LightFunctions.bentShoot,
  LightFunctions.foliageCoverage, VegetationFunctions.akuInverse2, DepthVert.depthTinted
]

export const treeWoodPlane0=[
  Types.directionalLightShadowSurface, Uniforms.canopyVert, Attributes.treeWoodPlane0,
  Varyings.canopy, Bindings.surfaceVert, Variables.canopyVert,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationFunctions.akuInverse2,
  VegetationFunctions.canopyCycle, VegetationFunctions.treePhase, VegetationVert.woodShelter,
  VegetationVert.treeWoodPlane0
]

export const treeWoodPlane0Depth=[
  Uniforms.depthVert, Attributes.treeWoodPlane0Depth, Varyings.depthTinted, Bindings.surfaceVert,
  Variables.canopyVert, LightFunctions.gustPressure, LightFunctions.bentShoot,
  LightFunctions.foliageCoverage, VegetationFunctions.akuInverse2, DepthVert.treeWoodPlane0Depth
]

export const treeWoodPalm0=[
  Types.directionalLightShadowSurface, Uniforms.treeWoodPalm0Vert, Attributes.lambert,
  Varyings.canopy, Bindings.surfaceVert, Variables.canopyVert,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationFunctions.akuInverse2,
  VegetationVert.treeWoodPalm0
]

export const treeWoodStone0=[
  Types.directionalLightShadowSurface, Uniforms.treeWoodStone0Vert, Attributes.lambert,
  Varyings.treeWoodStone0, Bindings.surfaceVert, Variables.canopyVert,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.foliageCoverage,
  VegetationVert.treeWoodStone0
]

export const treeWoodStone0Depth=[
  Uniforms.treeWoodStone0DepthVert, Attributes.depthLamp, Varyings.depthTinted, Bindings.surfaceVert,
  Variables.canopyVert, LightFunctions.foliageCoverage, DepthVert.treeWoodStone0Depth
]

export const treeBloom0=[
  Types.directionalLightShadowSurface, Uniforms.treeBloom0Vert, Attributes.lambert,
  Varyings.canopyTinted, Bindings.surfaceVert, Variables.canopyVertTreeBlade,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationFunctions.canopyCycle,
  VegetationFunctions.treePhase, VegetationFunctions.writeVertex, VegetationVert.canopyTinted
]

export const treeBloom0Depth=[
  Uniforms.treeBloom0DepthVert, Attributes.depthLamp, Varyings.depthTreeFlax0, Bindings.surfaceVert,
  Variables.canopyVertTreeBlade, LightFunctions.gustPressure, LightFunctions.bentShoot,
  LightFunctions.foliageCoverage, VegetationFunctions.canopyCycle, VegetationFunctions.treePhase,
  VegetationFunctions.writeVertexTreeBloom0Depth, VegetationVert.canopyTinted
]

export const treePlane0=[
  Types.directionalLightShadowSurface, Uniforms.treeCrown0Vert, Attributes.treeCrown0,
  Varyings.canopyTreeCrown1, Bindings.surfaceVert, Variables.canopyVertTreeBlade,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationFunctions.canopyCycle,
  VegetationFunctions.treePhase, VegetationFunctions.writeVertexTreePlane0,
  VegetationVert.canopyTinted
]

export const treePlane0Depth=[
  Uniforms.treeCrown0DepthVert, Attributes.treePlane0Depth, Varyings.depthTinted,
  Bindings.surfaceVert, Variables.canopyVertTreeBlade, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationFunctions.canopyCycle,
  VegetationFunctions.treePhase, VegetationFunctions.writeVertexTreePlane0Depth,
  VegetationVert.canopyTinted
]

export const treeCrown0=[
  Types.directionalLightShadowSurface, Uniforms.treeCrown0Vert, Attributes.treeCrown0,
  Varyings.canopyTreeCrown1, Bindings.surfaceVert, Variables.canopyVertTreeBlade,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationFunctions.canopyCycle,
  VegetationFunctions.treePhase, VegetationFunctions.writeVertexTreeCrown0,
  VegetationVert.canopyTinted
]

export const treeCrown0Depth=[
  Uniforms.treeCrown0DepthVert, Attributes.treeCrown0Depth, Varyings.depthTinted,
  Bindings.surfaceVert, Variables.canopyVertTreeBlade, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationFunctions.canopyCycle,
  VegetationFunctions.treePhase, VegetationFunctions.writeVertexTreeCrown0Depth,
  VegetationVert.canopyTinted
]

export const treeBush=[
  Types.directionalLightShadowSurface, Uniforms.canopyVertTinted, Attributes.canopy,
  Varyings.canopyTreeBush, Bindings.surfaceVert, Variables.canopyVert,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationVert.treeBush
]

export const treeBushDepth=[
  Uniforms.depthVertTinted, Attributes.depthTreeBush, Varyings.depthTinted, Bindings.surfaceVert,
  Variables.canopyVert, LightFunctions.gustPressure, LightFunctions.bentShoot,
  LightFunctions.foliageCoverage, DepthVert.treeBushDepth
]

export const canopyTinted=[
  Types.directionalLightShadowSurface, Uniforms.canopyVertTreeFlax0, Attributes.lambert,
  Varyings.canopyTinted, Bindings.surfaceVert, Variables.canopyVert,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationFunctions.gardenWindow,
  VegetationVert.canopyTreeFlax0
]

export const depthTreeFlax0=[
  Uniforms.depthVertTreeFlax0, Attributes.depthLamp, Varyings.depthTreeFlax0, Bindings.surfaceVert,
  Variables.canopyVert, LightFunctions.gustPressure, LightFunctions.bentShoot,
  LightFunctions.foliageCoverage, VegetationFunctions.gardenWindow, DepthVert.depthTreeFlax0
]

export const treeFlaxPalm0=[
  Types.directionalLightShadowSurface, Uniforms.treeFlaxPalm0Vert, Attributes.lambert,
  Varyings.canopyTinted, Bindings.surfaceVert, Variables.canopyVert,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationVert.treeFlaxPalm0
]

export const depthTreeSilver0=[
  Uniforms.depthVertTreeSilver0, Attributes.depthLamp, Varyings.depthTreeFlax0, Bindings.surfaceVert,
  Variables.canopyVert, LightFunctions.gustPressure, LightFunctions.bentShoot,
  LightFunctions.foliageCoverage, DepthVert.depthTreeSilver0
]

export const treeSilver0=[
  Types.directionalLightShadowSurface, Uniforms.treeSilver0Vert, Attributes.lambert,
  Varyings.canopyTinted, Bindings.surfaceVert, Variables.canopyVert,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationVert.treeSilver0
]

export const treeNeedles0=[
  Types.directionalLightShadowSurface, Uniforms.canopyVertTinted, Attributes.canopy,
  Varyings.canopyTreeBush, Bindings.surfaceVert, Variables.canopyVert,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationVert.treeNeedles0
]

export const treeNeedles0Depth=[
  Uniforms.depthVertTinted, Attributes.depthTreeBush, Varyings.depthTinted, Bindings.surfaceVert,
  Variables.canopyVert, LightFunctions.gustPressure, LightFunctions.bentShoot,
  LightFunctions.foliageCoverage, DepthVert.treeNeedles0Depth
]

export const treePlane1=[
  Types.directionalLightShadowSurface, Uniforms.canopyVertTreeCrown1, Attributes.canopyTreeCrown1,
  Varyings.canopyTreeCrown1, Bindings.surfaceVert, Variables.canopyVertTreeBlade,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationFunctions.canopyCycle,
  VegetationFunctions.treePhase, VegetationFunctions.writeVertexTreePlane1,
  VegetationVert.canopyTinted
]

export const treePlane1Depth=[
  Uniforms.depthVertTreeCrown1, Attributes.treePlane1Depth, Varyings.depthTinted,
  Bindings.surfaceVert, Variables.canopyVertTreeBlade, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationFunctions.canopyCycle,
  VegetationFunctions.treePhase, VegetationFunctions.writeVertexTreePlane1Depth,
  VegetationVert.canopyTinted
]

export const treeCrown1=[
  Types.directionalLightShadowSurface, Uniforms.canopyVertTreeCrown1, Attributes.canopyTreeCrown1,
  Varyings.canopyTreeCrown1, Bindings.surfaceVert, Variables.canopyVertTreeBlade,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationFunctions.canopyCycle,
  VegetationFunctions.treePhase, VegetationFunctions.writeVertexTreeCrown1,
  VegetationVert.canopyTinted
]

export const treeCrown1Depth=[
  Uniforms.depthVertTreeCrown1, Attributes.treeCrown1Depth, Varyings.depthTinted,
  Bindings.surfaceVert, Variables.canopyVertTreeBlade, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationFunctions.canopyCycle,
  VegetationFunctions.treePhase, VegetationFunctions.writeVertexTreeCrown1Depth,
  VegetationVert.canopyTinted
]

export const canopyTreeGarden1=[
  Types.directionalLightShadowSurface, Uniforms.canopyVertTreeGarden1, Attributes.lambert,
  Varyings.canopyTreeBush, Bindings.surfaceVert, Variables.canopyVert,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, LightFunctions.foliageCoverage, VegetationVert.canopyTreeGarden1
]

export const depthTreeGarden1=[
  Uniforms.depthVertTreeGarden1, Attributes.depthLamp, Varyings.depthTinted, Bindings.surfaceVert,
  Variables.canopyVert, LightFunctions.gustPressure, LightFunctions.bentShoot,
  LightFunctions.foliageCoverage, DepthVert.depthTreeGarden1
]

export const treeSpines=[
  Types.directionalLightShadowSurface, Uniforms.treeSpinesVert, Attributes.lambert,
  Varyings.canopyTinted, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  LightFunctions.gustPressure, LightFunctions.bentShoot, VegetationVert.treeSpines
]

export const treeSpinesDepth=[
  Uniforms.treeSpinesDepthVert, Attributes.depthLamp, Varyings.depthTreeFlax0, Bindings.surfaceVert,
  LightFunctions.gustPressure, LightFunctions.bentShoot, DepthVert.treeSpinesDepth
]

export const treeBlade=[
  Types.directionalLightShadowSurface, Uniforms.treeBladeVert, Attributes.treeBlade,
  Varyings.treeBlade, Bindings.surfaceVert, Variables.canopyVertTreeBlade,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, VegetationFunctions.canopyCycle, VegetationFunctions.treePhase,
  VegetationFunctions.writeVertexTreeBlade, VegetationVert.canopyTinted
]

export const treeBladeDepth=[
  Uniforms.treeBladeDepthVert, Attributes.treeBladeDepth, Varyings.depthTreeFlax0,
  Bindings.surfaceVert, Variables.canopyVertTreeBlade, LightFunctions.gustPressure,
  LightFunctions.bentShoot, VegetationFunctions.canopyCycle, VegetationFunctions.treePhase,
  VegetationFunctions.writeVertexTreeBladeDepth, VegetationVert.canopyTinted
]

export const treeLamina=[
  Types.directionalLightShadowSurface, Uniforms.treeLaminaVert, Attributes.treeBlade,
  Varyings.canopyTreeCrown1, Bindings.surfaceVert, Variables.canopyVertTreeBlade,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, VegetationFunctions.canopyCycle, VegetationFunctions.treePhase,
  VegetationFunctions.writeVertexTreeLamina, VegetationVert.canopyTinted
]

export const treeLaminaDepth=[
  Uniforms.treeLaminaDepthVert, Attributes.treeLaminaDepth, Varyings.depthTinted,
  Bindings.surfaceVert, Variables.canopyVertTreeBlade, LightFunctions.gustPressure,
  LightFunctions.bentShoot, VegetationFunctions.canopyCycle, VegetationFunctions.treePhase,
  VegetationFunctions.writeVertexTreeLaminaDepth, VegetationVert.canopyTinted
]

export const screenGlassBack=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.screenGlass,
  Varyings.screenGlass, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.screenGlassBack
]

export const screenGlass=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.screenGlass,
  Varyings.screenGlass, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.screenGlass
]

export const surfaceBack=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surface, Varyings.surface,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, HarbourVert.surface
]

export const basic=[
  Uniforms.surfaceVertFluoro, Attributes.surfaceFluoro, Bindings.surfaceVert, StreetVert.basic
]

export const podGlass=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surface, Varyings.podGlass,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, StreetVert.podGlass
]

export const tidalConcrete=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.surfaceRock,
  Varyings.tidalConcrete, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  GroundVert.tidalConcrete
]

export const physicalMotorway=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.physical,
  Varyings.physicalMotorway, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  GroundVert.physical
]

export const bridgeRoad=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.bridgeRoad,
  Varyings.bridgeRoad, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  GroundVert.bridgeRoad
]

export const court=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.surfaceRock,
  Varyings.court, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.court
]

export const twine=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock, Varyings.twine,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, StreetVert.twine
]

export const conductor=[
  Types.directionalLightShadowSurface, Uniforms.conductorVert, Attributes.surfaceRock,
  Varyings.conductor, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  RailVert.conductor
]

export const profile=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock, Varyings.profile,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, StreetVert.profile
]

export const tactile=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock, Varyings.tactile,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, StreetVert.tactile
]

export const kerb=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.surfaceRock,
  Varyings.kerb, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  GroundVert.kerb
]

export const windows=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock, Varyings.windows,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, StreetVert.windows
]

export const joinery=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock, Varyings.joinery,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, StreetVert.joinery
]

export const asbVeil=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertRock, Attributes.surfaceAsbVeil,
  Varyings.asbVeil, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.asbVeil
]

export const cityRill=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertRock, Attributes.surfaceRock,
  Varyings.cityRill, Bindings.surfaceVert, FacadesFunctions.transformNormalByInverseViewMatrix,
  FacadesVert.cityRill
]

const masonry=[
  Types.directionalLightShadowSurface, Uniforms.physicalVert, Attributes.surfaceRock,
  Varyings.physicalHomeBrick, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
]
export const homeBrick=[...masonry, StreetVert.homeBrick]
export const veneer=[...masonry, StreetVert.veneer]

export const archBrick=[
  Types.directionalLightShadowSurface, Uniforms.physicalVert, Attributes.surfaceRock,
  Varyings.physicalHomeBrick, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  FacadesVert.archBrick
]

export const panTiles=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.surfaceRock,
  Varyings.panTiles, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.panTiles
]

export const ventilation=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.ventilation, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.ventilation
]

export const archIron=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.surfaceRock,
  Varyings.panTiles, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  FacadesVert.archIron
]

export const housePane=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.housePane, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  FacadesVert.housePane
]

export const balustradeBack=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.balustrade, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.balustradeBack
]

export const balustrade=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.balustrade, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.balustrade
]

export const archDeck=[
  Types.directionalLightShadowSurface, Uniforms.archDeckVert, Attributes.surfaceRock,
  Varyings.archDeck, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  FacadesVert.archDeck
]

export const archParking=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.archParking, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  FacadesVert.archParking
]

export const archSlate=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.archSlate, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.archSlate
]

export const edenFilm=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.edenFilm, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.edenFilm
]

export const growPane=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.growPane, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.growPane
]

export const basicArchLantern=[
  Uniforms.surfaceVertFluoro, Attributes.basic, Varyings.basic, Bindings.surfaceVert,
  FacadesVert.basic
]

export const oldArtsDial=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.oldArtsDial, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.oldArtsDial
]

export const oldArtsStone=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.oldArtsStone, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.oldArtsStone
]

export const oldArtsPane=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.oldArtsPane, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.oldArtsPane
]

export const libraryMesh=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.libraryMesh, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.libraryMesh
]

export const libraryAisle=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.libraryAisle, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.libraryAisle
]

export const libraryPane=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.libraryPane, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.libraryPane
]

export const theatreNeon=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.theatreNeon, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.theatreNeon
]

export const hiwaSteel=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.hiwaSteel, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.hiwaSteel
]

export const governmentBoards=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.governmentBoards, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.governmentBoards
]

export const glennPavers=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.surfaceRock,
  Varyings.glennPavers, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  GroundVert.glennPavers
]

export const glennPane=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.glennPane, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.glennPane
]

export const glennScreenBack=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.glennPane, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.glennScreenBack
]

export const ferryDial=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.ferryDial, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.ferryDial
]

export const quayEnsign=[
  Types.directionalLightShadowSurface, Uniforms.quayEnsignVert, Attributes.surfaceAsbVeil,
  Varyings.quayEnsign, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.quayEnsign
]

export const archAisle=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.archAisle, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  FacadesVert.archAisle
]

export const campbell=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.campbell, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  FacadesVert.campbell
]

export const melville=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.melville, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.melville
]

export const urbanGlass=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.urbanGlass, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  FacadesVert.urbanGlass
]

export const airportPane=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.airportPane, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.airportPane
]

export const airportClad=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.airportClad, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.airportClad
]

export const airportWalk=[
  Types.directionalLightShadowSurface, Uniforms.archDeckVert, Attributes.surfaceRock,
  Varyings.airportWalk, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  GroundVert.airportWalk
]

export const airportScreen=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.airportScreen, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.airportScreen
]

export const stationCast=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertRock, Attributes.surfaceRock,
  Varyings.stationCast, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  RailVert.stationCast
]

export const stationFrit=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.stationFrit, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  RailVert.stationFrit
]

export const physicalMitFloor=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.surfaceRock,
  Varyings.physicalMitFloor, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  RailVert.physicalMitFloor
]

export const stationMeshBack=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.stationSail, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  RailVert.stationMeshBack
]

export const stationSail=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.stationSail, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  RailVert.stationSail
]

export const stationLining=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.stationLining, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  RailVert.stationLining
]

export const stationGlass=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.stationGlass, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  RailVert.stationGlass
]

export const cityPool=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertRock, Attributes.surfaceRock,
  Varyings.cityPool, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.cityPool
]

export const streetMirror=[
  Types.directionalLightShadowSurface, Uniforms.streetMirrorVert, Attributes.surfaceRock,
  Varyings.streetMirror, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.streetMirror
]

export const portersScreen=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.portersScreen, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.portersScreen
]

export const tunnelLiner=[
  Uniforms.surfaceVertFluoro, Attributes.tunnelLiner, Varyings.tunnelLiner, Bindings.surfaceVert,
  StreetVert.tunnelLiner
]

export const groundMorph=[
  Types.directionalLightShadowSurface, Uniforms.groundMorphVert, Attributes.groundMorph,
  Varyings.groundFlat, Bindings.groundEdgeVert, Variables.groundMorphVert,
  LightFunctions.transformNormalByInverseViewMatrix, GroundFunctions.ridgeLoaded,
  GroundFunctions.alignedGround, GroundVert.groundMorph
]

export const groundEdge=[
  Types.directionalLightShadowSurface, Uniforms.groundEdgeVert, Attributes.groundFlat,
  Varyings.groundFlat, Bindings.groundEdgeVert, LightFunctions.transformNormalByInverseViewMatrix,
  GroundFunctions.ridgeLoaded, GroundFunctions.alignedGroundGroundEdge, GroundVert.groundEdge
]

export const groundFlat=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertRock, Attributes.groundFlat,
  Varyings.groundFlat, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  GroundVert.groundFlat
]

export const signVinyl=[
  Types.directionalLightShadowSurface, Uniforms.signShopVert, Attributes.surfaceAsbVeil,
  Varyings.signVinyl, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.signVinyl
]

export const signShop=[
  Types.directionalLightShadowSurface, Uniforms.signShopVert, Attributes.signShop, Varyings.signShop,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, StreetVert.signShop
]

export const towerPaint=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surface, Varyings.towerPaint,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, FacadesVert.towerPaint
]

export const towerPlaster=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertRock, Attributes.surfaceRock,
  Varyings.towerPlaster, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  FacadesVert.towerPlaster
]

export const towerMetal=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surface, Varyings.towerMetal,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, FacadesVert.towerMetal
]

export const towerPodGlass=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surface,
  Varyings.towerPodGlass, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  FacadesVert.towerPodGlass
]

export const bridgePaint=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.bridgePaint,
  Varyings.bridgePaint, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.bridgePaint
]

export const bridgeBox=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.bridgePierFace,
  Varyings.bridgePaint, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.bridgeBox
]

export const bridgePierFace=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertRock, Attributes.bridgePierFace,
  Varyings.bridgePierFace, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.bridgePierFace
]

export const bridgePennant=[
  Types.directionalLightShadowSurface, Uniforms.quayEnsignVert, Attributes.bridgePennant,
  Varyings.bridgePennant, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.bridgePennant
]

export const bridgeBridgeSurf=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertLawn, Attributes.bridgePierFace,
  Varyings.bridgeBridgeSurf, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.bridgeBridgeSurf
]

export const bridgeBridgeGuide=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertRock, Attributes.bridgePierFace,
  Varyings.bridgeBridgeGuide, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.bridgeBridgeGuide
]

export const bridgeBridgeWire=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertRock, Attributes.bridgePennant,
  Varyings.bridgeBridgeWire, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.bridgeBridgeWire
]

export const trainBody=[
  Types.directionalLightShadowSurface, Uniforms.physicalVertInstanced, Attributes.trainBody,
  Varyings.trainBody, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetFunctions.railElbow, StreetFunctions.sweepAngle, StreetFunctions.dieselArc,
  StreetFunctions.dieselSwing, StreetFunctions.railSwing, StreetFunctions.turnHead, RailVert.trainBody
]

export const coachPaneBack=[
  Types.directionalLightShadowSurface, Uniforms.physicalVertInstanced, Attributes.physicalCoachPane,
  Varyings.coachPane, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetFunctions.railElbow, StreetFunctions.sweepAngle, StreetFunctions.dieselArc,
  StreetFunctions.dieselSwing, StreetFunctions.railSwing, StreetFunctions.turnHead,
  StreetVert.coachPaneBack
]

export const coachPane=[
  Types.directionalLightShadowSurface, Uniforms.physicalVertInstanced, Attributes.physicalCoachPane,
  Varyings.coachPane, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetFunctions.railElbow, StreetFunctions.sweepAngle, StreetFunctions.dieselArc,
  StreetFunctions.dieselSwing, StreetFunctions.railSwing, StreetFunctions.turnHead,
  StreetVert.coachPane
]

export const departures=[
  Uniforms.surfaceVertDepartures, Attributes.surfaceDepartures, Varyings.departures,
  Bindings.surfaceVert, StreetVert.departures
]

export const marinaFerryType=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertRock, Attributes.surfaceAsbVeil,
  Varyings.quayEnsign, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.marinaFerryType
]

export const marinaPierGlassBack=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surface, Varyings.phong,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.marinaPierGlassBack
]

export const marinaPierGlass=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surface, Varyings.phong,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, HarbourVert.marinaPierGlass
]

export const marinaCarrier=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.marinaCarrier,
  Varyings.marinaCarrier, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.marinaCarrier
]

export const lampDepth=[
  Uniforms.surfaceVertFluoro, Attributes.lampDepth, Varyings.depth, Bindings.surfaceVert,
  DepthVert.lampDepth
]

export const marinaShipPlate=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.marinaShipPlate, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.marinaShipPlate
]

export const lambertDeckWet=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVertRock, Attributes.surfaceRock,
  Varyings.lambertDeckWet, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.lambert
]

export const marinaCollar=[
  Types.directionalLightShadowSurface, Uniforms.marinaCollarVert, Attributes.surfaceRock,
  Varyings.marinaCollar, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.marinaCollar
]

export const marinaCollarDepth=[
  Uniforms.marinaCollarDepthVert, Attributes.surfaceDepartures, Varyings.marinaCollarDepth,
  Bindings.surfaceVert, DepthVert.marinaCollarDepth
]

export const marinaFreight=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.marinaFreight, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.marinaFreight
]

export const marinaPointStone=[
  Types.directionalLightShadowSurface, Uniforms.surfaceVert, Attributes.surfaceRock,
  Varyings.marinaPointStone, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.marinaPointStone
]

export const marinaMarine=[
  Types.directionalLightShadowSurface, Uniforms.marinaMarineVert, Attributes.plantChip,
  Varyings.surface, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  HarbourVert.marinaMarine
]

export const ropaxWet=[
  Types.directionalLightShadowSurface, Uniforms.ropaxWetVert, Attributes.surface, Varyings.ropaxWet,
  Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix, HarbourVert.ropaxWet
]

export const windscreenBack=[
  Types.directionalLightShadowSurface, Uniforms.physicalVertTinted, Attributes.physicalVehicle,
  Varyings.windscreen, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.windscreenBack
]

export const windscreen=[
  Types.directionalLightShadowSurface, Uniforms.physicalVertTinted, Attributes.physicalVehicle,
  Varyings.windscreen, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.windscreen
]

export const vehicle=[
  Types.directionalLightShadowSurface, Uniforms.physicalVertTinted, Attributes.physicalVehicle,
  Varyings.physicalTinted, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.vehicle
]

export const coachPaneBeforeRainBack=[
  Types.directionalLightShadowSurface, Uniforms.physicalVertInstanced, Attributes.physicalCoachPane,
  Varyings.coachPaneBeforeRain, Bindings.surfaceVert,
  LightFunctions.transformNormalByInverseViewMatrix, StreetFunctions.railElbow,
  StreetFunctions.sweepAngle, StreetFunctions.dieselArc, StreetFunctions.dieselSwing,
  StreetFunctions.railSwing, StreetFunctions.turnHead, StreetVert.coachPaneBeforeRainBack
]

export const coachPaneBeforeRain=[
  Types.directionalLightShadowSurface, Uniforms.physicalVertInstanced, Attributes.physicalCoachPane,
  Varyings.coachPaneBeforeRain, Bindings.surfaceVert,
  LightFunctions.transformNormalByInverseViewMatrix, StreetFunctions.railElbow,
  StreetFunctions.sweepAngle, StreetFunctions.dieselArc, StreetFunctions.dieselSwing,
  StreetFunctions.railSwing, StreetFunctions.turnHead, StreetVert.coachPaneBeforeRain
]

export const windscreenBeforeRainBack=[
  Types.directionalLightShadowSurface, Uniforms.physicalVertTinted, Attributes.physicalVehicle,
  Varyings.physicalTinted, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.windscreenBeforeRainBack
]

export const mooringStartup=[
  Types.directionalLightShadowSurface, Uniforms.marinaMarineVert, Attributes.plantChip,
  Varyings.surfaceMetal, Bindings.surfaceVert, LightFunctions.transformNormalByInverseViewMatrix,
  StreetVert.mooringStartup
]

export const vehicleShadow=[
  Uniforms.surfaceVertFluoro, Attributes.vehicleShadow, Bindings.surfaceVert, StreetVert.vehicleShadow
]

export const vehicleShadowTinted=[
  Uniforms.surfaceVertFluoro, Attributes.vehicleShadowTinted, Varyings.basic, Bindings.surfaceVert,
  StreetVert.vehicleShadowTinted
]

export const lampDepthTinted=[
  Uniforms.surfaceVertDepartures, Attributes.depthLamp, Varyings.depthBark, Bindings.surfaceVert,
  DepthVert.lampDepthTinted
]

export const treeLaminaNoRelief=[
  Types.directionalLightShadowSurface, Uniforms.treeBladeVert, Attributes.treeBlade,
  Varyings.treeBlade, Bindings.surfaceVert, Variables.canopyVertTreeBlade,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.gustPressure,
  LightFunctions.bentShoot, VegetationFunctions.canopyCycle, VegetationFunctions.treePhase,
  VegetationFunctions.writeVertexNoRelief, VegetationVert.canopyTinted
]

export const treeLaminaDepthLow=[
  Uniforms.treeBladeDepthVert, Attributes.treeLaminaDepth, Varyings.depthTreeFlax0,
  Bindings.surfaceVert, Variables.canopyVertTreeBlade, LightFunctions.gustPressure,
  LightFunctions.bentShoot, VegetationFunctions.canopyCycle, VegetationFunctions.treePhase,
  VegetationFunctions.writeVertexLow, VegetationVert.canopyTinted
]
