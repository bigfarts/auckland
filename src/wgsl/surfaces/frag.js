import {ashlar as ashlarFragment} from './ashlar.wgsl.js'
import * as Bindings from './bindings.wgsl.js'
import * as DepthFrag from './depth-frag.wgsl.js'
import * as FacadesFrag from './facades-frag.wgsl.js'
import * as FacadesFunctions from './facades-functions.wgsl.js'
import * as Fragments from './fragments.wgsl.js'
import * as GroundFrag from './ground-frag.wgsl.js'
import * as GroundFunctions from './ground-functions.wgsl.js'
import * as GroundtextureFunctions from './groundtexture-functions.wgsl.js'
import * as HarbourFrag from './harbour-frag.wgsl.js'
import * as HarbourFunctions from './harbour-functions.wgsl.js'
import * as LightFunctions from './light-functions.wgsl.js'
import * as RailFrag from './rail-frag.wgsl.js'
import * as ShorefinishFunctions from './shorefinish-functions.wgsl.js'
import * as StreetFrag from './street-frag.wgsl.js'
import * as StreetFunctions from './street-functions.wgsl.js'
import * as Types from './types.wgsl.js'
import * as Uniforms from './uniforms.wgsl.js'
import * as Variables from './variables.wgsl.js'
import * as VegetationFrag from './vegetation-frag.wgsl.js'
import * as VegetationFunctions from './vegetation-functions.wgsl.js'

// Common declarations in dependency order. The arrays hold references
// to WGSL source. The renderer joins only the stages a scene uses.
const viewAndOutput=[
  LightFunctions.viewToWorldRotation, LightFunctions.linearTransferOETF,
  LightFunctions.linearToOutputTexel
]

const irradiance=[
  LightFunctions.gatherBox, LightFunctions.surveyAxis, LightFunctions.districtPosition,
  LightFunctions.localIrradiance
]

const shadows=[
  LightFunctions.vehicleShadow, LightFunctions.staticBeam, LightFunctions.districtBeam,
  LightFunctions.vogelDiskSample, LightFunctions.interleavedGradientNoise, LightFunctions.contactSun,
  LightFunctions.filteredSun, LightFunctions.getDirectionalLightInfo
]

const lambertTypes=[
  Types.sampling, Types.directionalLight, Types.incidentLight, Types.hemisphereLight,
  Types.lambertMaterial, Types.reflectedLight, Types.directionalLightShadowSurfaceFar
]

const physicalTypes=[
  Types.sampling, Types.directionalLight, Types.incidentLight, Types.hemisphereLight,
  Types.physicalMaterial, Types.reflectedLight, Types.directionalLightShadowSurfaceFar
]

const lambertLight=[
  LightFunctions.brdfLambert, LightFunctions.indirectDiffuseLambert, LightFunctions.getIBLIrradiance,
  LightFunctions.getHemisphereLightIrradiance, LightFunctions.getAmbientLightIrradiance,
  LightFunctions.directLambert
]

const lambertLightUltra=[
  LightFunctions.brdfLambert, LightFunctions.indirectDiffuseLambert,
  LightFunctions.getIBLIrradianceFar, LightFunctions.getHemisphereLightIrradiance,
  LightFunctions.getAmbientLightIrradiance, LightFunctions.directLambert
]

const physicalLight=[
  LightFunctions.computeMultiscattering, LightFunctions.indirectSpecularPhysical,
  LightFunctions.brdfLambert, LightFunctions.indirectDiffusePhysical, LightFunctions.roughnessToMip,
  LightFunctions.transformDirectionByInverseViewMatrix, LightFunctions.pow4,
  LightFunctions.getIBLRadiance, LightFunctions.transformNormalByInverseViewMatrix,
  LightFunctions.getIBLIrradiance, LightFunctions.getHemisphereLightIrradiance,
  LightFunctions.getAmbientLightIrradiance, LightFunctions.fSchlick, LightFunctions.pow2,
  LightFunctions.distributionGGX, LightFunctions.visibilityGGXSmithCorrelated, LightFunctions.brdfGGX,
  LightFunctions.directPhysical
]

const physicalLightUltra=[
  LightFunctions.computeMultiscattering, LightFunctions.indirectSpecularPhysical,
  LightFunctions.brdfLambert, LightFunctions.indirectDiffusePhysical,
  LightFunctions.roughnessToMipRoad, LightFunctions.transformDirectionByInverseViewMatrix,
  LightFunctions.pow4, LightFunctions.getIBLRadiance,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.getIBLIrradianceFar,
  LightFunctions.getHemisphereLightIrradiance, LightFunctions.getAmbientLightIrradiance,
  LightFunctions.fSchlick, LightFunctions.pow2, LightFunctions.distributionGGX,
  LightFunctions.visibilityGGXSmithCorrelated, LightFunctions.brdfGGX, LightFunctions.directPhysical
]

const phongTypes=[
  Types.sampling, Types.directionalLight, Types.incidentLight, Types.hemisphereLight,
  Types.blinnPhongMaterial, Types.reflectedLight, Types.directionalLightShadowSurfaceFar
]

const leafShadows=[
  LightFunctions.vehicleShadow, LightFunctions.staticBeamTreeBush,
  LightFunctions.districtBeamTreeBush, LightFunctions.contactSun, LightFunctions.filteredSunTreeBush,
  LightFunctions.getDirectionalLightInfo
]

const glassDrops=[
  LightFunctions.paneBead, LightFunctions.beadKey, LightFunctions.slidingDrop,
  LightFunctions.pinnedDrop, LightFunctions.glassRain
]

const leafIrradiance=[
  LightFunctions.gatherBoxTreeBush, LightFunctions.surveyAxis, LightFunctions.localIrradiance
]

const grainNoise=[
  LightFunctions.hash12, LightFunctions.grain
]

const blinnPhongLight=[
  LightFunctions.brdfLambert, LightFunctions.indirectDiffuseBlinnPhong,
  LightFunctions.getIBLIrradiance, LightFunctions.getHemisphereLightIrradiance,
  LightFunctions.getAmbientLightIrradiance, LightFunctions.dBlinnPhong,
  LightFunctions.gBlinnPhongImplicit, LightFunctions.fSchlick, LightFunctions.brdfBlinnPhong,
  LightFunctions.directBlinnPhong
]

const blinnPhongLightUltra=[
  LightFunctions.brdfLambert, LightFunctions.indirectDiffuseBlinnPhong,
  LightFunctions.getIBLIrradianceFar, LightFunctions.getHemisphereLightIrradiance,
  LightFunctions.getAmbientLightIrradiance, LightFunctions.dBlinnPhong,
  LightFunctions.gBlinnPhongImplicit, LightFunctions.fSchlick, LightFunctions.brdfBlinnPhong,
  LightFunctions.directBlinnPhong
]

const transmission=[
  LightFunctions.transmittedLeaf, LightFunctions.skyWindow, LightFunctions.grazingSky,
  LightFunctions.leafForward
]

const viewAndOutputFluoro=[
  LightFunctions.linearTransferOETF, LightFunctions.linearToOutputTexel
]

const interiors=[
  LightFunctions.paneReflectance, LightFunctions.windowView
]

const shadowsBridgePaint=[
  HarbourFunctions.bridgeDatum, HarbourFunctions.staticBeam,
  LightFunctions.districtBeam, LightFunctions.vogelDiskSample,
  LightFunctions.interleavedGradientNoise, LightFunctions.contactSun, LightFunctions.filteredSun,
  LightFunctions.getDirectionalLightInfo
]

const lambertLightTinted=[
  LightFunctions.brdfLambert, LightFunctions.indirectDiffuseLambert, LightFunctions.getIBLIrradiance,
  LightFunctions.getHemisphereLightIrradiance, LightFunctions.getAmbientLightIrradiance,
  LightFunctions.directLambertTreeBlade
]

const transmissionTinted=[
  VegetationFunctions.leafOvercast, LightFunctions.transmittedLeaf, LightFunctions.skyWindow,
  LightFunctions.grazingSky, LightFunctions.leafForward, LightFunctions.grazingDaylight
]

const lambertLightTintedUltra=[
  LightFunctions.brdfLambert, LightFunctions.indirectDiffuseLambert,
  LightFunctions.getIBLIrradianceFar, LightFunctions.getHemisphereLightIrradiance,
  LightFunctions.getAmbientLightIrradiance, LightFunctions.directLambertTreeBlade
]

const leafIrradianceCrown=[
  LightFunctions.gatherBoxTreeBush, LightFunctions.surveyAxis, LightFunctions.districtPosition,
  LightFunctions.localIrradiance
]

const lambertLightTreeBush=[
  LightFunctions.brdfLambert, LightFunctions.indirectDiffuseLambert, LightFunctions.getIBLIrradiance,
  LightFunctions.getHemisphereLightIrradiance, LightFunctions.getAmbientLightIrradiance,
  VegetationFunctions.directLambertTreeBush
]

const physicalTypesStationStone=[
  Types.sampling, Types.physicalMaterial, Types.reflectedLight
]

const lambertLightTreeBushUltra=[
  LightFunctions.brdfLambert, LightFunctions.indirectDiffuseLambert,
  LightFunctions.getIBLIrradianceFar, LightFunctions.getHemisphereLightIrradiance,
  LightFunctions.getAmbientLightIrradiance, VegetationFunctions.directLambertTreeBush
]

const physicalLightGlass=[
  LightFunctions.computeMultiscattering, LightFunctions.indirectSpecularPhysical,
  LightFunctions.brdfLambert, LightFunctions.indirectDiffusePhysical, LightFunctions.roughnessToMip,
  LightFunctions.transformDirectionByInverseViewMatrix, LightFunctions.pow4,
  LightFunctions.getIBLRadiance, LightFunctions.getIBLIrradiance,
  LightFunctions.getHemisphereLightIrradiance, LightFunctions.getAmbientLightIrradiance,
  LightFunctions.fSchlick, LightFunctions.pow2, LightFunctions.distributionGGX,
  LightFunctions.visibilityGGXSmithCorrelated, LightFunctions.brdfGGX, LightFunctions.directPhysical
]

const irradianceMotorway=[
  LightFunctions.gatherBox, LightFunctions.surveyAxis, LightFunctions.districtPosition,
  GroundFunctions.localIrradiance
]

const interiorsPanTiles=[
  LightFunctions.exteriorSky, FacadesFunctions.discEnergy, FacadesFunctions.fresnelPower
]

const interiorsArchPrint=[
  LightFunctions.luminous, LightFunctions.exteriorSky
]

const glassDropsInstanced=[
  LightFunctions.paneBead, LightFunctions.beadKey, LightFunctions.slidingDrop,
  LightFunctions.pinnedDrop, StreetFunctions.glassRain
]

const glassDropsMarinaFerryGlass=[
  LightFunctions.paneBead, LightFunctions.beadKey, LightFunctions.slidingDrop,
  LightFunctions.pinnedDrop, HarbourFunctions.glassRain
]

const physicalLightGlassUltra=[
  LightFunctions.computeMultiscattering, LightFunctions.indirectSpecularPhysical,
  LightFunctions.brdfLambert, LightFunctions.indirectDiffusePhysical,
  LightFunctions.roughnessToMipRoad, LightFunctions.transformDirectionByInverseViewMatrix,
  LightFunctions.pow4, LightFunctions.getIBLRadiance, LightFunctions.getIBLIrradianceFar,
  LightFunctions.getHemisphereLightIrradiance, LightFunctions.getAmbientLightIrradiance,
  LightFunctions.fSchlick, LightFunctions.pow2, LightFunctions.distributionGGX,
  LightFunctions.visibilityGGXSmithCorrelated, LightFunctions.brdfGGX, LightFunctions.directPhysical
]

const bounceLight=[
  LightFunctions.computeMultiscattering, LightFunctions.indirectSpecularPhysical,
  LightFunctions.roughnessToMip, LightFunctions.transformDirectionByInverseViewMatrix,
  LightFunctions.pow4, LightFunctions.getIBLRadiance,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.getIBLIrradiance
]

const bounceLightUltra=[
  LightFunctions.computeMultiscattering, LightFunctions.indirectSpecularPhysical,
  LightFunctions.roughnessToMipRoad, LightFunctions.transformDirectionByInverseViewMatrix,
  LightFunctions.pow4, LightFunctions.getIBLRadiance,
  LightFunctions.transformNormalByInverseViewMatrix, LightFunctions.getIBLIrradianceFar
]

const satinLight=[
  LightFunctions.transformDirectionByInverseViewMatrix, LightFunctions.pow4,
  LightFunctions.getIBLRadiance, LightFunctions.pow2, LightFunctions.distributionGGX,
  LightFunctions.visibilityGGXSmithCorrelated, StreetFunctions.paintEnergy
]

export const paint=[
  ...lambertTypes, Uniforms.ironFrag, Fragments.paint, Bindings.surfaceFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight,
  ...shadows, ...grainNoise, LightFunctions.roughnessToMip, ...satinLight, StreetFrag.paint
]

export const depth=[
  Types.sampling, Uniforms.depthFrag, Fragments.depth, Bindings.surfaceFragFluoro, DepthFrag.depth
]

export const detail=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.surface, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, StreetFrag.detail
]

function binSurface(light){
  return [
    ...physicalTypes, Uniforms.metalFrag, Fragments.profile, Bindings.physicalFrag, Variables.surfaceFrag,
    ...viewAndOutput, ...irradiance, ...light, ...shadows, ...grainNoise, StreetFrag.zincWave,
    StreetFrag.binSheet
  ]
}
export const binSheet=binSurface(physicalLight)
export const binSheetUltra=binSurface(physicalLightUltra)

export const metal=[
  ...physicalTypes, Uniforms.metalFrag, Fragments.metal, Bindings.physicalFrag, Variables.surfaceFrag,
  ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows, StreetFrag.metal
]

export const iron=[
  ...lambertTypes, Uniforms.ironFrag, Fragments.surface, Bindings.surfaceFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight,
  ...shadows, StreetFrag.iron
]

export const glass=[
  ...physicalTypes, Uniforms.glassFrag, Fragments.glass, Bindings.glassFrag, Variables.surfaceFrag,
  ...viewAndOutput, ...glassDrops, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...physicalLightGlass, ...shadows,
  FacadesFrag.glass
]

export const stripe=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.paint, Bindings.stripeFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight,
  ...shadows, ...grainNoise, StreetFrag.stripe
]

export const lambert=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.surfaceFar, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, HarbourFrag.lambert
]

export const rock=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.lambert, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, FacadesFrag.rock
]

export const depthBark=[
  Types.sampling, Uniforms.depthFrag, Fragments.depthBark, Bindings.surfaceFragFluoro, DepthFrag.depth
]

export const plaster=[
  ...lambertTypes, Uniforms.ironFrag, Fragments.lambert, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, StreetFrag.plaster
]

export const plane=[
  ...lambertTypes, Uniforms.planeFrag, Fragments.plane, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, LightFunctions.brdfLambert, LightFunctions.indirectDiffuseLambert,
  LightFunctions.getIBLIrradiance, LightFunctions.getHemisphereLightIrradiance,
  LightFunctions.getAmbientLightIrradiance, StreetFunctions.directLambert, ...shadows,
  StreetFrag.plane
]

export const depthCutout=[
  Types.sampling, Uniforms.depthFragCutout, Fragments.depthCutout, Bindings.surfaceFragDepartures,
  DepthFrag.depthCutout
]

export const garden=[
  ...lambertTypes, Uniforms.planeFrag, Fragments.plane, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, LightFunctions.brdfLambert, LightFunctions.indirectDiffuseLambert,
  LightFunctions.getIBLIrradiance, LightFunctions.getHemisphereLightIrradiance,
  LightFunctions.getAmbientLightIrradiance, VegetationFunctions.directLambert, ...shadows,
  VegetationFrag.garden
]

export const siding=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.siding, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, ...grainNoise, StreetFrag.siding
]

export const roof=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.roof, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, ...grainNoise, StreetFrag.roof
]

export const road=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.road, Bindings.roadFrag, Variables.surfaceFrag,
  ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows, LightFunctions.getTangentFrame,
  LightFunctions.wornBinder, GroundFunctions.binderGainMap, ...grainNoise,
  VegetationFunctions.surfaceUV, VegetationFunctions.akuInverse2, GroundFrag.road
]

export const path=[
  ...lambertTypes, Uniforms.lambertFragLawn, Fragments.lawn, Bindings.pathFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight,
  ...shadows, LightFunctions.getTangentFrame, ...grainNoise, GroundFrag.path
]

export const aggregate=[
  ...lambertTypes, Uniforms.kerbFrag, Fragments.lawn, Bindings.pathFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight,
  ...shadows, LightFunctions.getTangentFrame, ...grainNoise, StreetFrag.aggregate
]

export const earth=[
  ...lambertTypes, Uniforms.lambertFragLawn, Fragments.earth, Bindings.lambertFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, LightFunctions.getTangentFrame, StreetFrag.earth
]

export const lawn=[
  ...lambertTypes, Uniforms.lambertFragLawn, Fragments.lawn, Bindings.lambertFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, LightFunctions.getTangentFrame, ...grainNoise,
  StreetFrag.lawn
]

export const bark=[
  ...lambertTypes, Uniforms.lambertFragLawn, Fragments.bark, Bindings.lambertFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, LightFunctions.getTangentFrame, ...grainNoise,
  VegetationFrag.bark
]

export const outcrop=[
  ...physicalTypes, Uniforms.outcropFrag, Fragments.outcrop, Bindings.outcropFrag,
  Variables.outcropFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  GroundFunctions.fleckHash, StreetFunctions.shellGrit, GroundFunctions.saltLight,
  StreetFunctions.scanGrain, GroundFunctions.flecks, GroundFunctions.tasmanSand,
  ShorefinishFunctions.shoreFinish, StreetFunctions.groundTexture, StreetFrag.outcrop
]

export const basaltWall=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physical, Bindings.basaltWallFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, GroundFrag.basaltWall
]

export const ashlar=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physical, Bindings.basaltWallFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, ashlarFragment
]

export const lookoutRail=[
  ...physicalTypes, Uniforms.metalFrag, Fragments.lookoutRail, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  RailFrag.lookoutRail
]

export const lookoutDeck=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.tihiMesh, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.dockHash, LightFunctions.dockNoise, StreetFunctions.joint, StreetFrag.lookoutDeck
]

export const tihiDeck=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.tihiMesh, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  StreetFunctions.joint, LightFunctions.dockHash, LightFunctions.dockNoise, StreetFrag.tihiDeck
]

export const tihiMesh=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.tihiMesh, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  StreetFunctions.joint, LightFunctions.dockHash, LightFunctions.dockNoise, StreetFrag.tihiMesh
]

export const plantBed=[
  ...lambertTypes, Uniforms.plantBedFrag, Fragments.plantBed, Bindings.plantBedFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, VegetationFrag.plantBed
]

export const autumnLeaf=[
  ...lambertTypes, Uniforms.autumnLeafFrag, Fragments.autumnLeaf, Bindings.autumnLeafFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradianceCrown, ...lambertLight, ...leafShadows, StreetFrag.autumnLeaf
]

export const plantLitter=[
  ...lambertTypes, Uniforms.autumnLeafFrag, Fragments.plantLitter, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradianceCrown, ...lambertLight, ...leafShadows, VegetationFrag.plantLitter
]

export const plantDuff=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.plantDuff, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, VegetationFrag.plantDuff
]

export const plantGrass=[
  ...lambertTypes, Uniforms.plantGrassFrag, Fragments.plantGrass, Bindings.plantGrassFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradianceCrown, ...lambertLight, ...leafShadows, VegetationFrag.plantGrass
]

export const winterGlass=[
  ...phongTypes, Uniforms.phongFrag, Fragments.winterGlass, Bindings.winterGlassFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...blinnPhongLight, ...shadows, VegetationFrag.winterGlass
]

export const winterWater=[
  ...phongTypes, Uniforms.winterWaterFrag, Fragments.winterWater, Bindings.surfaceFragCampbell,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLight, ...shadows,
  VegetationFrag.winterWater
]

export const winterPetal=[
  ...lambertTypes, Uniforms.winterPetalFrag, Fragments.winterPetal, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, VegetationFrag.winterPetal
]

export const canopy=[
  ...lambertTypes, Uniforms.canopyFrag, Fragments.canopy, Bindings.canopyFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight,
  ...shadows, VegetationFunctions.grainSlope, LightFunctions.getTangentFrame,
  VegetationFunctions.cellsAt, VegetationFunctions.surfaceUV, LightFunctions.canopyRank,
  VegetationFrag.canopy
]

export const depthTinted=[
  Types.sampling, Uniforms.depthFrag, Fragments.depthTinted, Bindings.surfaceFragFluoro,
  DepthFrag.depthTinted
]

export const treeWoodPalm0=[
  ...lambertTypes, Uniforms.treeWoodPalm0Frag, Fragments.treeWoodPalm0, Bindings.treeWoodPalm0Frag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, VegetationFunctions.grainSlope,
  LightFunctions.getTangentFrame, VegetationFunctions.cellsAt, LightFunctions.canopyRank,
  VegetationFrag.treeWoodPalm0
]

export const treeWoodStone0=[
  ...lambertTypes, Uniforms.treeWoodStone0Frag, Fragments.treeWoodStone0, Bindings.lambertFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, LightFunctions.canopyRank, VegetationFrag.treeWoodStone0
]

export const treeBloom0=[
  ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTinted, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeBloom0
]

export const depthTreeBlade=[
  Types.sampling, Uniforms.depthFrag, Fragments.depthTreeBlade, Bindings.surfaceFragFluoro,
  DepthFrag.depthTinted
]

export const treePlane1=[
  ...lambertTypes, Uniforms.canopyFragTreeLamina, Fragments.canopyTreeCrown1,
  Bindings.canopyFragTreeCrown1, Variables.surfaceFrag, ...viewAndOutput, ...transmissionTinted,
  LightFunctions.districtPosition, VegetationFunctions.leafThickness, VegetationFunctions.opticalPath,
  LightFunctions.transformNormalByInverseViewMatrix, ...leafIrradiance, ...lambertLightTreeBush,
  ...leafShadows, LightFunctions.canopyRank, VegetationFrag.treePlane1
]

export const depthTreeBush=[
  Types.sampling, Uniforms.depthFragCutout, Fragments.depthTreeBush, Bindings.surfaceFragDepartures,
  DepthFrag.depthTreeBush
]

export const treeCrown1=[
  ...lambertTypes, Uniforms.canopyFragTreeLamina, Fragments.canopyTreeCrown1,
  Bindings.canopyFragTreeCrown1, Variables.surfaceFrag, ...viewAndOutput, ...transmissionTinted,
  LightFunctions.districtPosition, VegetationFunctions.leafThickness, VegetationFunctions.opticalPath,
  LightFunctions.transformNormalByInverseViewMatrix, ...leafIrradiance, ...lambertLightTreeBush,
  ...leafShadows, LightFunctions.canopyRank, VegetationFrag.treeCrown1
]

export const canopyTinted=[
  ...lambertTypes, Uniforms.canopyFragTreeBush, Fragments.canopyTreeBush, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTreeBush, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.canopyTinted
]

export const treeManawa1=[
  ...lambertTypes, Uniforms.canopyFragTreeBush, Fragments.canopyTreeBush, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTreeBush, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeManawa1
]

export const canopyTreeFlax0=[
  ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTinted, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.canopyTreeFlax0
]

function gardenBlade(light){
  return [
    ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.treeBushBladeFrag,
    Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
    LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
    ...leafIrradiance, ...light, ...leafShadows, LightFunctions.canopyRank, LightFunctions.getTangentFrame,
    VegetationFrag.gardenTissueFragment
  ]
}
export const gardenTissue=gardenBlade(lambertLightTinted)

export const depthTreeFlax0=[
  Types.sampling, Uniforms.depthFrag, Fragments.depthTreeFlax0, Bindings.surfaceFragFluoro,
  DepthFrag.depthTreeFlax0
]

export const treeFlaxPalm0=[
  ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTinted, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeFlaxPalm0
]

export const treeSilver0=[
  ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTinted, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeSilver0
]

export const treeSilver0Depth=[
  Types.sampling, Uniforms.depthFrag, Fragments.depthTreeFlax0, Bindings.surfaceFragFluoro,
  DepthFrag.treeSilver0Depth
]

export const treeNeedles1=[
  ...lambertTypes, Uniforms.canopyFragTreeBush, Fragments.canopyTreeBush, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTreeBush, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeNeedles1
]

export const treeBushBlade=[
  ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.treeBushBladeFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTinted, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeBushBlade
]

export const treeBush=[
  ...lambertTypes, Uniforms.canopyFragTreeBush, Fragments.canopyTreeBush, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTreeBush, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeBush
]

export const treeBlade=[
  ...lambertTypes, Uniforms.treeBladeFrag, Fragments.treeBlade, Bindings.treeBladeFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmissionTinted, LightFunctions.districtPosition,
  VegetationFunctions.leafThickness, VegetationFunctions.opticalPath,
  LightFunctions.transformNormalByInverseViewMatrix, ...leafIrradiance, ...lambertLightTinted,
  ...leafShadows, LightFunctions.canopyRank, VegetationFrag.treeBlade
]

export const treeSpines=[
  ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTinted, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeSpines
]

export const treeLamina=[
  ...lambertTypes, Uniforms.canopyFragTreeLamina, Fragments.canopyTreeCrown1,
  Bindings.canopyFragTreeCrown1, Variables.surfaceFrag, ...viewAndOutput, ...transmissionTinted,
  LightFunctions.districtPosition, VegetationFunctions.leafThickness, VegetationFunctions.opticalPath,
  LightFunctions.transformNormalByInverseViewMatrix, ...leafIrradiance, ...lambertLightTinted,
  ...leafShadows, LightFunctions.canopyRank, VegetationFrag.treeLamina
]

export const treeLaminaDepth=[
  Types.sampling, Uniforms.depthFragCutout, Fragments.treeLaminaDepth, Bindings.surfaceFragDepartures,
  DepthFrag.treeLaminaDepth
]

export const resin=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.resin, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, StreetFrag.resin
]

export const screenGlassBack=[
  ...phongTypes, Uniforms.phongFragPaua, Fragments.screenGlassBack, Bindings.screenGlassBackFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLight, ...shadows, StreetFrag.screenGlassBack
]

export const screenGlass=[
  ...phongTypes, Uniforms.screenGlassFrag, Fragments.screenGlass, Bindings.windowsFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLight, ...shadows,
  StreetFrag.screenGlass
]

export const phong=[
  ...phongTypes, Uniforms.phongFragPaua, Fragments.surface, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLight, ...shadows, StreetFrag.phong
]

export const basic=[
  Types.sampling, Uniforms.basicFrag, Types.reflectedLight, Bindings.surfaceFragFluoro,
  ...viewAndOutputFluoro, StreetFrag.basic
]

export const podGlass=[
  ...physicalTypes, Uniforms.podGlassFrag, Fragments.podGlass, Bindings.podGlassFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, ...irradiance, ...physicalLight, ...shadows,
  StreetFrag.podGlass
]

export const pierFace=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.surfacePierFace, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, StreetFrag.pierFace
]

export const tidalConcrete=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.tidalConcrete, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.dockHash, LightFunctions.dockNoise,
  GroundFrag.tidalConcrete
]

export const motorway=[
  ...physicalTypes, Uniforms.motorwayFrag, Fragments.motorway, Bindings.motorwayFrag,
  Variables.physicalFrag, ...viewAndOutput, ...irradianceMotorway, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.wornBinder, GroundFunctions.sealChips,
  GroundFunctions.coverage, GroundFunctions.pulse, GroundFunctions.binderGainMap,
  GroundFunctions.chipseal, GroundFrag.motorway
]

export const bridgeRoad=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.bridgeRoad, Bindings.roadFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.wornBinder, GroundFunctions.sealChips,
  GroundFunctions.binderGainMap, ...grainNoise, VegetationFunctions.surfaceUV,
  VegetationFunctions.akuInverse2, GroundFrag.bridgeRoad
]

export const court=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.court, Bindings.courtFrag, Variables.surfaceFrag,
  ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows, LightFunctions.getTangentFrame,
  StreetFrag.court
]

export const twine=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.twine, Bindings.surfaceFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight,
  ...shadows, StreetFunctions.cordArea, StreetFrag.twine
]

export const conductor=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.conductor, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, RailFrag.conductor
]

export const paling=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.profile, Bindings.palingFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight,
  ...shadows, StreetFunctions.sawnHash, StreetFunctions.sawnNoise, StreetFunctions.timberFinish,
  LightFunctions.roughnessToMip, ...satinLight, StreetFrag.paling
]

export const tactile=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.tactile, Bindings.tactileFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  StreetFunctions.warningTile, StreetFrag.tactile
]

export const kerb=[
  ...lambertTypes, Uniforms.kerbFrag, Fragments.kerb, Bindings.kerbFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight,
  ...shadows, LightFunctions.getTangentFrame, GroundFrag.kerb
]

export const windows=[
  ...lambertTypes, Uniforms.windowsFrag, Fragments.windows, Bindings.windowsFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  StreetFrag.windows
]

export const batten=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physical, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, StreetFrag.batten
]

export const joinery=[
  ...physicalTypes, Uniforms.joineryFrag, Fragments.joinery, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  StreetFunctions.jnHash, StreetFunctions.jnGrain, StreetFrag.joinery
]

export const asbVeil=[
  ...physicalTypes, Uniforms.physicalFragCutout, Fragments.asbVeil, Bindings.asbVeilFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  StreetFrag.asbVeil
]

export const archScreen=[
  ...physicalTypes, Uniforms.physicalFragCutout, Fragments.cityRill, Bindings.asbVeilFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  FacadesFrag.archScreen
]

export const archBlock=[
  ...physicalTypes, Uniforms.archBlockFrag, Fragments.archBlock, Bindings.archBlockFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  FacadesFunctions.perturbNormalArb, FacadesFunctions.dHdxyFwd, FacadesFrag.archBlock
]

export const archBrick=[
  ...physicalTypes, Uniforms.archBlockFrag, Fragments.archBlock, Bindings.archBlockFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  FacadesFunctions.perturbNormalArb, FacadesFunctions.dHdxyFwd, FacadesFrag.archBrick
]

export const homeBrick=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.archBlock, Bindings.homeBrickFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  FacadesFunctions.perturbNormalArb, StreetFunctions.jointCoverage, StreetFunctions.clayGrain,
  StreetFrag.homeBrick
]

export const panTiles=[
  ...physicalTypes, Uniforms.panTilesFrag, Fragments.panTiles, Bindings.panTilesFrag,
  Variables.surfaceFrag, ...viewAndOutput,
  StreetFunctions.sheetKey, StreetFunctions.sheetNoise,
  StreetFunctions.sheetJoin, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, StreetFunctions.photoOffset, StreetFunctions.roofOffset,
  StreetFunctions.aerialRoof, StreetFunctions.roofPosition, StreetFunctions.roofFinish,
  StreetFrag.panTiles
]

export const ventilation=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.ventilation, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, StreetFrag.ventilation
]

export const archIron=[
  ...physicalTypes, Uniforms.panTilesFrag, Fragments.panTiles, Bindings.panTilesFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...interiorsPanTiles, StreetFunctions.metalLobe,
  StreetFunctions.sheetKey, StreetFunctions.sheetNoise, StreetFunctions.enamelGlint,
  StreetFunctions.sheetJoin, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, StreetFunctions.photoOffset, StreetFunctions.roofOffset,
  StreetFunctions.aerialRoof, StreetFunctions.roofPosition, StreetFunctions.roofFinish,
  FacadesFrag.archIron
]

export const housePane=[
  ...lambertTypes, Uniforms.housePaneFrag, Fragments.housePane, Bindings.housePaneFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.luminous,
  FacadesFunctions.lampPalette, FacadesFunctions.tenantRandom, FacadesFunctions.tenancy,
  FacadesFunctions.discEnergy, FacadesFunctions.fresnelPower, FacadesFunctions.sunnyPane,
  LightFunctions.paneReflectance, LightFunctions.exteriorSky, LightFunctions.casementView,
  FacadesFunctions.stockOrigin, FacadesFunctions.homeLayer, FacadesFunctions.furnitureBox,
  FacadesFunctions.fitWall, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLight, ...shadows, FacadesFrag.housePane
]

export const balustradeBack=[
  ...phongTypes, Uniforms.phongFragHiwaSteel, Fragments.balustradeBack, Bindings.balustradeBackFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.paneReflection, ...interiors, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLight, ...shadows, StreetFrag.balustradeBack
]

export const balustrade=[
  ...phongTypes, Uniforms.phongFrag, Fragments.balustrade, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection, ...interiors,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLight, ...shadows,
  StreetFrag.balustrade
]

export const archDeck=[
  ...lambertTypes, Uniforms.lambertFragLawn, Fragments.archDeck, Bindings.archDeckFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, LightFunctions.getTangentFrame, FacadesFunctions.wire,
  FacadesFunctions.garageHash, FacadesFrag.archDeck
]

export const archParking=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.archParking, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, FacadesFunctions.wire, FacadesFunctions.clipPanel,
  FacadesFunctions.vehicleTone, FacadesFunctions.garageHash, FacadesFunctions.vehicle,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  FacadesFrag.archParking
]

export const cathedralGlass=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.archSlate, Bindings.surfaceFragCampbell,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, StreetFrag.cathedralGlass
]

export const archSlate=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.archSlate, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, FacadesFrag.archSlate
]

export const edenFilm=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.edenFilm, Bindings.surfaceFragCampbell,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, StreetFrag.edenFilm
]

export const edenSeats=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.edenFilm, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, StreetFrag.edenSeats
]

export const growPane=[
  ...lambertTypes, Uniforms.growPaneFrag, Fragments.growPane, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, FacadesFunctions.discEnergy,
  FacadesFunctions.fresnelPower, FacadesFunctions.sunnyPane, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  StreetFrag.growPane
]

export const archLantern=[
  Types.sampling, Uniforms.archLanternFrag, Types.reflectedLight, Fragments.basic,
  Bindings.surfaceFragFluoro, ...viewAndOutputFluoro, LightFunctions.luminous, FacadesFrag.archLantern
]

export const archBeacon=[
  ...lambertTypes, Uniforms.archSignFrag, Fragments.surfaceFar, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  FacadesFrag.archBeacon
]

export const archSign=[
  ...lambertTypes, Uniforms.archSignFrag, Fragments.surfaceFar, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  FacadesFrag.archSign
]

export const archPrint=[
  ...lambertTypes, Uniforms.archPrintFrag, Fragments.lambert, Bindings.archPrintFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...interiorsArchPrint, LightFunctions.streetRay,
  LightFunctions.paneReflection, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLight, ...shadows, FacadesFrag.archPrint
]

export const oldArtsDial=[
  ...lambertTypes, Uniforms.lambertFragArchAisle, Fragments.oldArtsDial, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous, StreetFunctions.clockNeedle,
  StreetFunctions.opalClock, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLight, ...shadows, StreetFrag.oldArtsDial
]

export const oldArtsStone=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.oldArtsStone, Bindings.oldArtsStoneFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, StreetFunctions.rockRandom, StreetFunctions.stoneNoise,
  StreetFrag.oldArtsStone
]

export const oldArtsPane=[
  ...lambertTypes, Uniforms.archPrintFrag, Fragments.oldArtsPane, Bindings.surfaceFragHiwaSteel,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous, FacadesFunctions.lampPalette,
  FacadesFunctions.tenantRandom, FacadesFunctions.tenancy, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  StreetFrag.oldArtsPane
]

export const libraryMesh=[
  ...lambertTypes, Uniforms.libraryMeshFrag, Fragments.libraryMesh, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, StreetFrag.libraryMesh
]

export const libraryAisle=[
  ...lambertTypes, Uniforms.lambertFragArchAisle, Fragments.libraryAisle, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  StreetFrag.libraryAisle
]

export const libraryPane=[
  ...phongTypes, Uniforms.glennPaneFrag, Fragments.libraryPane, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.luminous,
  StreetFunctions.libLine, StreetFunctions.libHash, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection, ...interiors,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLight, ...shadows,
  StreetFrag.libraryPane
]

export const theatreNeon=[
  Types.sampling, Uniforms.archLanternFrag, Fragments.theatreNeon, Bindings.surfaceFragFluoro,
  ...viewAndOutputFluoro, StreetFunctions.relief, LightFunctions.luminous, StreetFrag.theatreNeon
]

export const facultyInterior=[
  ...lambertTypes, Uniforms.lambertFragArchAisle, Fragments.surfaceFar, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  StreetFrag.facultyInterior
]

export const hiwaSteel=[
  ...phongTypes, Uniforms.phongFragHiwaSteel, Fragments.hiwaSteel, Bindings.surfaceFragHiwaSteel,
  Variables.surfaceFrag, ...viewAndOutput, StreetFunctions.metalGrain, StreetFunctions.brushed,
  LightFunctions.exteriorSky, LightFunctions.streetRay, LightFunctions.paneReflection, ...interiors,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLight, ...shadows,
  StreetFrag.hiwaSteel
]

export const governmentBoards=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.governmentBoards, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, StreetFunctions.paintKey, StreetFunctions.paintStain,
  StreetFrag.governmentBoards
]

export const glennPavers=[
  ...lambertTypes, Uniforms.lambertFragLawn, Fragments.glennPavers, Bindings.lambertFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, LightFunctions.getTangentFrame,
  GroundFunctions.glennHash, StreetFunctions.glennBar, GroundFrag.glennPavers
]

export const glennPane=[
  ...phongTypes, Uniforms.glennPaneFrag, Fragments.glennPane, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.luminous,
  StreetFunctions.glennBar, GroundFunctions.glennHash, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection, ...interiors,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLight, ...shadows,
  StreetFrag.glennPane
]

export const glennScreenBack=[
  ...phongTypes, Uniforms.phongFragHiwaSteel, Fragments.glennScreenBack, Bindings.balustradeBackFrag,
  Variables.surfaceFrag, ...viewAndOutput, StreetFunctions.glennArea, StreetFunctions.glennBar,
  LightFunctions.exteriorSky, LightFunctions.streetRay, LightFunctions.paneReflection, ...interiors,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLight, ...shadows,
  StreetFrag.glennScreenBack
]

export const glennScreen=[
  ...phongTypes, Uniforms.phongFrag, Fragments.glennScreen, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, StreetFunctions.glennArea,
  StreetFunctions.glennBar, LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.paneReflection, ...interiors, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLight, ...shadows, StreetFrag.glennScreen
]

export const ferryDial=[
  ...lambertTypes, Uniforms.lambertFragArchAisle, Fragments.ferryDial, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous, HarbourFunctions.needle,
  HarbourFunctions.lineCover, HarbourFunctions.clockMask,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  HarbourFrag.ferryDial
]

export const quayEnsign=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.quayEnsign, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, HarbourFrag.quayEnsign
]

export const archAisle=[
  ...lambertTypes, Uniforms.lambertFragArchAisle, Fragments.archAisle, Bindings.archAisleFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous, FacadesFunctions.stockOrigin,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  FacadesFrag.archAisle
]

export const campbell=[
  ...lambertTypes, Uniforms.campbellFrag, Fragments.campbell, Bindings.surfaceFragCampbell,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.streetRay, FacadesFunctions.fittingRow,
  FacadesFunctions.foyerAxes, FacadesFunctions.foyerLocal, FacadesFunctions.foyerLight,
  FacadesFunctions.boxDistance, FacadesFunctions.soles, FacadesFunctions.mineral,
  FacadesFunctions.sediment, FacadesFunctions.ceramic,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  FacadesFrag.campbell
]

export const melville=[
  ...lambertTypes, Uniforms.melvilleFrag, Fragments.melville, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, FacadesFunctions.fittingRow, StreetFunctions.melvilleLight,
  StreetFunctions.hallBox, StreetFunctions.floorContact, StreetFunctions.hallBand,
  StreetFunctions.hallHash, StreetFunctions.roomAxis,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  StreetFrag.melville
]

export const urbanGlass=[
  ...lambertTypes, Uniforms.urbanGlassFrag, Fragments.urbanGlass, Bindings.urbanGlassFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.luminous,
  FacadesFunctions.lampPalette, FacadesFunctions.tenantRandom, FacadesFunctions.tenancy,
  FacadesFunctions.stockOrigin, FacadesFunctions.homeLayer, FacadesFunctions.roomSurfaces,
  FacadesFunctions.cabinetHit, FacadesFunctions.cabinetEnd,
  FacadesFunctions.fittings, FacadesFunctions.discEnergy, FacadesFunctions.fresnelPower,
  FacadesFunctions.sunnyPane, LightFunctions.paneReflectance, LightFunctions.exteriorSky,
  LightFunctions.elevationView,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  FacadesFunctions.band, FacadesFunctions.reveal, FacadesFunctions.roomKey, FacadesFrag.urbanGlass
]

export const airportAlloy=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.metal, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  HarbourFrag.airportAlloy
]

export const airportPane=[
  ...physicalTypes, Uniforms.airportPaneFrag, Fragments.airportPane, Bindings.airportPaneFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.exteriorSky,
  LightFunctions.streetRay, ...irradiance, ...physicalLight, ...shadows, HarbourFrag.airportPane
]

export const airportClad=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.airportClad, Bindings.airportCladFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  HarbourFrag.airportClad
]

export const airportFloor=[
  ...physicalTypes, Uniforms.airportFloorFrag, Fragments.airportFloor, Bindings.airportFloorFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  HarbourFrag.airportFloor
]

export const airportInside=[
  ...physicalTypes, Uniforms.airportFloorFrag, Fragments.airportFloor, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  HarbourFrag.airportInside
]

export const airportPavers=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.airportWalk, Bindings.airportWalkFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, GroundFrag.airportPavers
]

export const airportWalk=[
  ...physicalTypes, Uniforms.airportWalkFrag, Fragments.airportWalk, Bindings.airportWalkFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, HarbourFunctions.segmentDistance, HarbourFrag.airportWalk
]

export const airportScreen=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.airportScreen, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  HarbourFrag.airportScreen
]

export const stationCast=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.stationCast, Bindings.stationCastFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  RailFrag.stationCast
]

export const stationCopper=[
  ...phongTypes, Uniforms.marinaCollarFrag, Fragments.surfacePierFace, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLight, ...shadows, RailFrag.stationCopper
]

export const stationFrit=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.stationFrit, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  RailFrag.stationFrit
]

export const stationBasalt=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physicalStationDeck, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.stripe, RailFrag.stationBasalt
]

export const stationBrick=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physicalStationDeck, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.stripe, RailFrag.stationBrick
]

export const stationMesh=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.stationMesh, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, LightFunctions.stripe, RailFrag.stationMesh
]

export const stationSail=[
  ...lambertTypes, Uniforms.archSignFrag, Fragments.stationSail, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, LightFunctions.stripe, RailFrag.stationSail
]

export const stationCascade=[
  ...physicalTypes, Uniforms.stationCascadeFrag, Fragments.physical, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, RailFrag.stationCascade
]

export const stationTimber=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.stationTimber, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.stripe, RailFrag.stationTimber
]

export const stationDeck=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physicalStationDeck, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.stripe, RailFrag.stationDeck
]

export const stationPavers=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physicalStationDeck, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.stripe, RailFrag.stationPavers
]

export const subwayDeck=[
  Types.sampling, Uniforms.mitFloorFrag, Fragments.mitFloor, Bindings.mitFloorFrag, ...viewAndOutput,
  StreetFunctions.stationLuminaire, StreetFunctions.suspendedLight, StreetFunctions.localAxes,
  StreetFunctions.stationShade, LightFunctions.getTangentFrame, LightFunctions.stripe,
  StreetFrag.subwayDeck
]

export const mitFloor=[
  Types.sampling, Uniforms.mitFloorFrag, Fragments.mitFloor, Bindings.mitFloorFrag, ...viewAndOutput,
  StreetFunctions.stationLuminaire, StreetFunctions.suspendedLight, StreetFunctions.localAxes,
  StreetFunctions.stationShade, LightFunctions.getTangentFrame, LightFunctions.stripe,
  StreetFrag.mitFloor
]

export const britomartDeck=[
  Types.sampling, Uniforms.mitFloorFrag, Fragments.mitFloor, Bindings.mitFloorFrag, ...viewAndOutput,
  StreetFunctions.stationLuminaire, StreetFunctions.suspendedLight, StreetFunctions.localAxes,
  StreetFunctions.stationShade, LightFunctions.getTangentFrame, LightFunctions.stripe,
  StreetFrag.britomartDeck
]

export const stationInside=[
  ...physicalTypesStationStone, Uniforms.stationLiningFrag, Fragments.stationInside,
  Bindings.stationLiningFrag, Variables.surfaceFrag, ...viewAndOutput,
  StreetFunctions.stationLuminaire, StreetFunctions.suspendedLight, StreetFunctions.localAxes,
  StreetFunctions.stationShade, ...irradiance, ...bounceLight, RailFrag.stationInside
]

export const stationStone=[
  ...physicalTypesStationStone, Uniforms.stationStoneFrag, Fragments.stationStone,
  Bindings.stationStoneFrag, Variables.surfaceFrag, ...viewAndOutput,
  StreetFunctions.stationLuminaire, StreetFunctions.suspendedLight, StreetFunctions.localAxes,
  StreetFunctions.stationShade, ...irradiance, ...bounceLight, LightFunctions.getTangentFrame,
  RailFrag.stationStone
]

export const stationLining=[
  ...physicalTypesStationStone, Uniforms.stationLiningFrag, Fragments.stationLining,
  Bindings.stationLiningFrag, Variables.surfaceFrag, ...viewAndOutput,
  StreetFunctions.stationLuminaire, StreetFunctions.suspendedLight, StreetFunctions.localAxes,
  StreetFunctions.stationShade, ...irradiance, ...bounceLight, LightFunctions.stripe,
  RailFrag.stationLining
]

export const stationGlass=[
  ...physicalTypes, Uniforms.podGlassFrag, Fragments.stationGlass, Bindings.podGlassFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, ...irradiance, ...physicalLight, ...shadows,
  RailFrag.stationGlass
]

export const stationLight=[
  Types.sampling, Uniforms.departuresFrag, Types.reflectedLight, Fragments.basic,
  Bindings.surfaceFragFluoro, ...viewAndOutputFluoro, RailFrag.stationLight
]

export const stationMark=[
  ...physicalTypes, Uniforms.physicalFragCutout, Fragments.stationMark, Bindings.asbVeilFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  RailFrag.stationMark
]

export const cityRill=[
  ...physicalTypes, Uniforms.cityRillFrag, Fragments.cityRill, Bindings.cityPoolFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.streetRay, ...irradiance, ...physicalLight,
  ...shadows, StreetFrag.cityRill
]

export const cityPool=[
  ...physicalTypes, Uniforms.cityPoolFrag, Fragments.cityPool, Bindings.cityPoolFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.streetRay, ...irradiance, ...physicalLight,
  ...shadows, StreetFunctions.poolStroke, StreetFunctions.lanes, StreetFrag.cityPool
]

export const civicMosaic=[
  ...physicalTypes, Uniforms.archBlockFrag, Fragments.archBlock, Bindings.archBlockFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  FacadesFunctions.perturbNormalArb, FacadesFunctions.dHdxyFwd, StreetFrag.civicMosaic
]

export const streetMirror=[
  ...physicalTypes, Uniforms.streetMirrorFrag, Fragments.streetMirror, Bindings.streetMirrorFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...physicalLightGlass, ...shadows,
  StreetFrag.streetMirror
]

export const portersScreen=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.portersScreen, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  HarbourFrag.portersScreen
]

export const tunnelLiner=[
  Types.sampling, Uniforms.tunnelLinerFrag, Fragments.tunnelLiner, Bindings.tunnelLinerFrag,
  Variables.surfaceFrag, ...viewAndOutputFluoro, StreetFunctions.run, StreetFunctions.seam,
  StreetFunctions.segmentInset, StreetFunctions.access, StreetFunctions.arrowLeft,
  StreetFunctions.notice, StreetFunctions.exitPanel, StreetFunctions.signFace,
  StreetFunctions.fittings, StreetFunctions.bore, StreetFrag.tunnelLiner
]

export const tunnelRoad=[
  Types.sampling, Uniforms.tunnelRoadFrag, Fragments.tunnelRoad, Bindings.tunnelRoadFrag,
  Variables.physicalFrag, ...viewAndOutputFluoro, GroundFunctions.reflectedStrip,
  GroundFunctions.tunnelAsphalt, LightFunctions.wornBinder, GroundFunctions.sealChips,
  GroundFunctions.coverage, GroundFunctions.pulse, GroundFunctions.binderGainMap,
  GroundFunctions.chipsealTunnelRoad, GroundFrag.tunnelRoad
]

export const galleryWall=[
  ...lambertTypes, Uniforms.galleryWallFrag, Fragments.surfacePierFace, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, StreetFrag.galleryWall
]

export const galleryRoad=[
  ...physicalTypes, Uniforms.galleryRoadFrag, Fragments.motorway, Bindings.motorwayFrag,
  Variables.physicalFrag, ...viewAndOutput, ...irradianceMotorway, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.wornBinder, GroundFunctions.sealChips,
  GroundFunctions.coverage, GroundFunctions.pulse, GroundFunctions.binderGainMap,
  GroundFunctions.chipseal, GroundFrag.galleryRoad
]

export const galleryLamp=[
  Types.sampling, Uniforms.basicFrag, Types.reflectedLight, Fragments.basic,
  Bindings.surfaceFragFluoro, ...viewAndOutputFluoro, StreetFrag.galleryLamp
]

export const groundEdge=[
  ...physicalTypes, Uniforms.groundFlatFrag, Fragments.groundFlat, Bindings.groundFlatFrag,
  Variables.groundFlatFrag, ...viewAndOutput, GroundFunctions.longShadow, GroundFunctions.surveyLight,
  GroundFunctions.fieldHash, GroundFunctions.fieldNoise, GroundFunctions.understorey,
  GroundFunctions.flightSurface, ...irradiance, ...physicalLight, ...shadows,
  VegetationFunctions.surfaceUV, GroundFunctions.binderUV, GroundFunctions.relief,
  GroundFunctions.sRGBTransferEOTF, GroundFunctions.stoneLayer, GroundFunctions.fleckHash,
  GroundFunctions.flecks, GroundFunctions.accessMaterial, GroundFunctions.deckBasis,
  GroundFunctions.deckPaint, GroundFunctions.castConcrete, GroundFunctions.shellGrit,
  GroundFunctions.saltLight, GroundFunctions.scanGrain, GroundFunctions.tasmanSand,
  ShorefinishFunctions.shoreFinishGroundFlat, GroundFunctions.cutHeight, GroundFunctions.shortLeaves,
  GroundFunctions.vergeEye, GroundFunctions.cutPigment, GroundFunctions.lawnCycle,
  GroundFunctions.turfSurface, GroundFunctions.cutEdge, LightFunctions.wornBinder,
  GroundFunctions.binderGainRoadbed, GroundFunctions.weatheredChip,
  GroundtextureFunctions.groundTexture, GroundFrag.groundEdge
]

export const groundFlat=[
  ...physicalTypes, Uniforms.groundFlatFrag, Fragments.groundFlat, Bindings.groundFlatFrag,
  Variables.groundFlatFrag, ...viewAndOutput, GroundFunctions.longShadow, GroundFunctions.surveyLight,
  GroundFunctions.fieldHash, GroundFunctions.fieldNoise, GroundFunctions.understorey,
  GroundFunctions.flightSurface, ...irradiance, ...physicalLight, ...shadows,
  VegetationFunctions.surfaceUV, GroundFunctions.binderUV, GroundFunctions.relief,
  GroundFunctions.sRGBTransferEOTF, GroundFunctions.stoneLayer, GroundFunctions.fleckHash,
  GroundFunctions.flecks, GroundFunctions.accessMaterial, GroundFunctions.deckBasis,
  GroundFunctions.deckPaint, GroundFunctions.castConcrete, GroundFunctions.shellGrit,
  GroundFunctions.saltLight, GroundFunctions.scanGrain, GroundFunctions.tasmanSand,
  ShorefinishFunctions.shoreFinishGroundFlat, GroundFunctions.cutHeight, GroundFunctions.shortLeaves,
  GroundFunctions.vergeEye, GroundFunctions.cutPigment, GroundFunctions.lawnCycle,
  GroundFunctions.turfSurface, GroundFunctions.cutEdge, LightFunctions.wornBinder,
  GroundFunctions.binderGainRoadbed, GroundFunctions.weatheredChip,
  GroundtextureFunctions.groundTexture, GroundFrag.groundFlat
]

export const signVinyl=[
  ...physicalTypes, Uniforms.physicalFragCutout, Fragments.signVinyl, Bindings.signShopFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  StreetFrag.signVinyl
]

export const signShop=[
  ...physicalTypes, Uniforms.signShopFrag, Fragments.signShop, Bindings.signShopFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.luminous, StreetFrag.signShop
]

export const signBacklit=[
  ...physicalTypes, Uniforms.signShopFrag, Fragments.signShop, Bindings.signShopFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.luminous, StreetFrag.signBacklit
]

export const towerPaint=[
  ...lambertTypes, Uniforms.towerPaintFrag, Fragments.towerPaint, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, FacadesFunctions.fixtureLight,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  ...grainNoise, FacadesFrag.towerPaint
]

export const towerPlaster=[
  ...lambertTypes, Uniforms.towerPaintFrag, Fragments.towerPlaster, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, FacadesFunctions.fixtureLight,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  FacadesFrag.towerPlaster
]

export const towerMetal=[
  ...physicalTypes, Uniforms.towerMetalFrag, Fragments.towerMetal, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, FacadesFunctions.fixtureLight, ...irradiance,
  ...physicalLight, ...shadows, FacadesFrag.towerMetal
]

export const towerPodGlass=[
  ...physicalTypes, Uniforms.towerPodGlassFrag, Fragments.towerPodGlass, Bindings.podGlassFrag,
  Variables.surfaceFrag, ...viewAndOutput, FacadesFunctions.fixtureLightTowerPodGlass, ...glassDrops,
  ...irradiance, ...physicalLight, ...shadows, FacadesFrag.towerPodGlass
]

export const bridgePaint=[
  ...lambertTypes, Uniforms.bridgePaintFrag, Fragments.bridgePaint, Bindings.bridgePaintFrag,
  Variables.surfaceFrag, ...viewAndOutput, HarbourFunctions.fixtureLight,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight,
  LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam, ...shadowsBridgePaint,
  HarbourFunctions.riverHash, HarbourFunctions.riverNoise, HarbourFrag.bridgePaint
]

export const bridgePierFace=[
  ...lambertTypes, Uniforms.bridgePaintFrag, Fragments.bridgePierFace, Bindings.bridgePennantFrag,
  Variables.surfaceFrag, ...viewAndOutput, HarbourFunctions.fixtureLightBridgePierFace,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight,
  LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam, ...shadowsBridgePaint,
  HarbourFunctions.riverHash, HarbourFunctions.riverNoise, HarbourFrag.bridgePierFace
]

export const bridgeBridgeBox=[
  ...lambertTypes, Uniforms.bridgePaintFrag, Fragments.bridgeBridgeBox, Bindings.bridgePaintFrag,
  Variables.surfaceFrag, ...viewAndOutput, HarbourFunctions.fixtureLight,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight,
  LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam, ...shadowsBridgePaint,
  HarbourFunctions.riverHash, HarbourFunctions.riverNoise, HarbourFrag.bridgeBridgeBox
]

export const bridgeRedSignal=[
  Types.sampling, Uniforms.bridgeRedSignalFrag, Types.reflectedLight, Bindings.surfaceFragFluoro,
  ...viewAndOutputFluoro, HarbourFunctions.signalLight, HarbourFrag.bridgeRedSignal
]

export const bridgePennant=[
  ...lambertTypes, Uniforms.bridgePennantFrag, Fragments.bridgePennant, Bindings.bridgePennantFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam,
  ...shadowsBridgePaint, HarbourFrag.bridgePennant
]

export const bridgeBridgeSurf=[
  ...physicalTypes, Uniforms.bridgeBridgeSurfFrag, Fragments.bridgeBridgeSurf,
  Bindings.bridgeBridgeSurfFrag, Variables.surfaceFrag, ...viewAndOutput, ...irradiance,
  ...physicalLight, LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam,
  ...shadowsBridgePaint, LightFunctions.getTangentFrame, HarbourFrag.bridgeBridgeSurf
]

export const bridgeBridgeGuide=[
  ...physicalTypes, Uniforms.bridgeBridgeWireFrag, Fragments.bridgeBridgeGuide,
  Bindings.bridgeBridgeWireFrag, Variables.surfaceFrag, ...viewAndOutput, ...irradiance,
  ...physicalLight, LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam,
  ...shadowsBridgePaint, HarbourFrag.bridgeBridgeGuide
]

export const bridgeBridgeWire=[
  ...physicalTypes, Uniforms.bridgeBridgeWireFrag, Fragments.bridgeBridgeWire,
  Bindings.bridgeBridgeWireFrag, Variables.surfaceFrag, ...viewAndOutput, ...irradiance,
  ...physicalLight, LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam,
  ...shadowsBridgePaint, HarbourFrag.bridgeBridgeWire
]

export const trainBody=[
  ...physicalTypes, Uniforms.trainBodyFrag, Fragments.trainBody, Bindings.trainBodyFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, StreetFunctions.trainSpecular, ...irradiance,
  ...physicalLightGlass, ...shadows, StreetFunctions.trainGrain, StreetFunctions.trainMottle,
  StreetFunctions.loomed, StreetFunctions.amberDots, RailFrag.trainBody
]

export const coachPaneBack=[
  Types.sampling, Uniforms.coachPaneFrag, Fragments.coachPane, Bindings.coachPaneFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDropsInstanced, StreetFunctions.sweepAngle,
  StreetFunctions.dieselArc, LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, StreetFunctions.trainSpecular,
  StreetFunctions.trainGrain, StreetFunctions.trainMottle, StreetFunctions.loomed,
  StreetFunctions.amberDots, StreetFrag.coachPaneBack
]

export const coachPane=[
  Types.sampling, Uniforms.coachPaneFrag, Fragments.coachPane, Bindings.coachPaneFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDropsInstanced, StreetFunctions.sweepAngle,
  StreetFunctions.dieselArc, LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, StreetFunctions.trainSpecular,
  StreetFunctions.trainGrain, StreetFunctions.trainMottle, StreetFunctions.loomed,
  StreetFunctions.amberDots, StreetFrag.coachPane
]

export const departures=[
  Types.sampling, Uniforms.departuresFrag, Types.reflectedLight, Fragments.departures,
  Bindings.surfaceFragDepartures, ...viewAndOutputFluoro, StreetFrag.departures
]

export const marinaFerryGlassBeforeRain=[
  ...phongTypes, Uniforms.phongFragHiwaSteel, Fragments.surface, Bindings.surfaceFragHiwaSteel,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.paneReflection, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...blinnPhongLight, ...shadows, HarbourFrag.marinaFerryGlassBeforeRain
]

export const marinaFerryType=[
  ...lambertTypes, Uniforms.marinaFerryTypeFrag, Fragments.marinaFerryType, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, HarbourFrag.marinaFerryType
]

export const marinaFerryGlassBack=[
  ...phongTypes, Uniforms.phongFrag, Fragments.marinaPierGlass, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDropsMarinaFerryGlass, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLight, ...shadows,
  HarbourFrag.marinaFerryGlassBack
]

export const marinaFerryGlass=[
  ...phongTypes, Uniforms.phongFrag, Fragments.marinaPierGlass, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDropsMarinaFerryGlass, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLight, ...shadows,
  HarbourFrag.marinaFerryGlass
]

export const marinaCarrier=[
  ...phongTypes, Uniforms.phongFragPaua, Fragments.marinaCarrier, Bindings.marinaCarrierFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLight, ...shadows, HarbourFrag.marinaCarrier
]

export const marinaShipPlate=[
  ...phongTypes, Uniforms.marinaShipPlateFrag, Fragments.marinaShipPlate,
  Bindings.surfaceFragHiwaSteel, Variables.surfaceFrag, ...viewAndOutput, ...interiorsArchPrint,
  LightFunctions.streetRay, LightFunctions.paneReflection,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLight, ...shadows,
  HarbourFunctions.hullRandom, HarbourFrag.marinaShipPlate
]

export const marinaShelf=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.lambertDeckWet, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, StreetFunctions.joint, LightFunctions.dockHash,
  LightFunctions.dockNoise, HarbourFrag.marinaShelf
]

export const marinaCollar=[
  ...phongTypes, Uniforms.marinaCollarFrag, Fragments.marinaCollar, Bindings.marinaCollarFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLight, ...shadows, HarbourFrag.marinaCollar
]

export const marinaCollarDepth=[
  Types.sampling, Uniforms.depthFragCutout, Fragments.marinaCollarDepth,
  Bindings.marinaCollarDepthFrag, DepthFrag.marinaCollarDepth
]

export const marinaFreight=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.marinaFreight, Bindings.marinaFreightFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, HarbourFrag.marinaFreight
]

export const marinaPierPrint=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.surface, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, HarbourFrag.marinaPierPrint
]

export const marinaPointStone=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.marinaPointStone, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, LightFunctions.dockHash, LightFunctions.dockNoise,
  HarbourFrag.marinaPointStone
]

export const marinaPierGlassBack=[
  ...phongTypes, Uniforms.phongFragPaua, Fragments.marinaPierGlassBack, Bindings.screenGlassBackFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLight, ...shadows, StreetFrag.phong
]

export const marinaPierGlass=[
  ...phongTypes, Uniforms.screenGlassFrag, Fragments.marinaPierGlass, Bindings.windowsFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLight, ...shadows,
  HarbourFrag.marinaPierGlass
]

export const marinaBasalt=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.marinaBasalt, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, LightFunctions.dockHash, LightFunctions.dockNoise,
  HarbourFrag.marinaBasalt
]

export const marinaBoards=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.lambertDeckWet, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, LightFunctions.dockHash, LightFunctions.dockNoise,
  StreetFunctions.joint, HarbourFrag.marinaBoards
]

export const marinaLanding=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.lambertDeckWet, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, LightFunctions.dockHash, LightFunctions.dockNoise,
  StreetFunctions.joint, HarbourFrag.marinaLanding
]

export const marinaMarine=[
  ...phongTypes, Uniforms.marinaMarineFrag, Fragments.surfaceFar, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLight, ...shadows, HarbourFrag.marinaMarine
]

export const marinaLinkPaint=[
  ...phongTypes, Uniforms.phongFragHiwaSteel, Fragments.ropaxWet, Bindings.surfaceFragHiwaSteel,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.paneReflection, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...blinnPhongLight, ...shadows, HarbourFunctions.seaBand, HarbourFunctions.saltGrain,
  HarbourFrag.marinaLinkPaint
]

export const deckWet=[
  ...lambertTypes, Uniforms.deckWetFrag, Fragments.lambertDeckWet, Bindings.deckWetFrag,
  Variables.surfaceFrag, ...viewAndOutput, StreetFunctions.vesselRoof,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLight, ...shadows,
  LightFunctions.dockHash, LightFunctions.dockNoise, StreetFunctions.joint, StreetFrag.deckWet
]

export const ropaxWet=[
  ...phongTypes, Uniforms.ropaxWetFrag, Fragments.ropaxWet, Bindings.ropaxWetFrag,
  Variables.surfaceFrag, ...viewAndOutput, StreetFunctions.vesselRoof, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLight, ...shadows,
  HarbourFunctions.seaBand, HarbourFunctions.saltGrain, StreetFrag.ropaxWet
]

export const windscreenBack=[
  Types.sampling, Uniforms.windscreenBackFrag, Fragments.windscreenBack, Bindings.surfaceFragFluoro,
  ...viewAndOutputFluoro, StreetFrag.windscreenBack
]

export const windscreen=[
  Types.sampling, Uniforms.windscreenFrag, Fragments.windscreen, Bindings.windscreenFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.paneBead, LightFunctions.beadKey,
  LightFunctions.slidingDrop, LightFunctions.pinnedDrop, StreetFunctions.glassRainWindscreen,
  LightFunctions.streetRay, LightFunctions.transformNormalByInverseViewMatrix, StreetFrag.windscreen
]

export const vehicle=[
  ...physicalTypes, Uniforms.vehicleFrag, Fragments.vehicle, Bindings.vehicleFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...physicalLightGlass, ...shadows,
  StreetFunctions.vehicleLens, StreetFrag.vehicle
]

export const coachPaneBeforeRainBack=[
  Types.sampling, Uniforms.coachPaneBeforeRainFrag, Fragments.coachPaneBeforeRain,
  Bindings.coachPaneBeforeRainFrag, Variables.surfaceFrag, ...viewAndOutput,
  LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, StreetFunctions.trainSpecular,
  StreetFunctions.trainGrain, StreetFunctions.trainMottle, StreetFunctions.loomed,
  StreetFunctions.amberDots, StreetFrag.coachPaneBeforeRainBack
]

export const coachPaneBeforeRain=[
  Types.sampling, Uniforms.coachPaneBeforeRainFrag, Fragments.coachPaneBeforeRain,
  Bindings.coachPaneBeforeRainFrag, Variables.surfaceFrag, ...viewAndOutput,
  LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, StreetFunctions.trainSpecular,
  StreetFunctions.trainGrain, StreetFunctions.trainMottle, StreetFunctions.loomed,
  StreetFunctions.amberDots, StreetFrag.coachPaneBeforeRain
]

export const windscreenBeforeRainBack=[
  Types.sampling, Uniforms.windscreenBackFrag, Fragments.windscreenBeforeRain,
  Bindings.surfaceFragFluoro, ...viewAndOutputFluoro, StreetFrag.windscreenBack
]

export const windscreenBeforeRain=[
  Types.sampling, Uniforms.windscreenBeforeRainFrag, Fragments.windscreenBeforeRain,
  Bindings.windscreenBeforeRainFrag, ...viewAndOutput, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, StreetFrag.windscreenBeforeRain
]

export const vehicleStartup=[
  ...physicalTypes, Uniforms.vehicleStartupFrag, Fragments.vehicle, Bindings.vehicleStartupFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  LightFunctions.computeMultiscattering, LightFunctions.indirectSpecularPhysical,
  LightFunctions.brdfLambert, LightFunctions.indirectDiffusePhysical,
  LightFunctions.getHemisphereLightIrradiance, LightFunctions.getAmbientLightIrradiance,
  LightFunctions.fSchlick, LightFunctions.pow2, LightFunctions.distributionGGX,
  LightFunctions.visibilityGGXSmithCorrelated, LightFunctions.brdfGGX, LightFunctions.directPhysical,
  ...shadows, StreetFunctions.vehicleLens, StreetFrag.vehicleStartup
]

export const mooringStartup=[
  ...phongTypes, Uniforms.mooringStartupFrag, Fragments.lookoutRail, Bindings.mooringStartupFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, LightFunctions.brdfLambert,
  LightFunctions.indirectDiffuseBlinnPhong, LightFunctions.getHemisphereLightIrradiance,
  LightFunctions.getAmbientLightIrradiance, LightFunctions.dBlinnPhong,
  LightFunctions.gBlinnPhongImplicit, LightFunctions.fSchlick, LightFunctions.brdfBlinnPhong,
  LightFunctions.directBlinnPhong, ...shadows, StreetFrag.mooringStartup
]

export const vehicleShadow=[
  Types.sampling, Uniforms.basicFrag, Types.reflectedLight, Fragments.basic,
  Bindings.surfaceFragFluoro, ...viewAndOutputFluoro, StreetFrag.vehicleShadow
]

export const paintUltra=[
  ...lambertTypes, Uniforms.ironFrag, Fragments.paint, Bindings.surfaceFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLightUltra, ...shadows, ...grainNoise, LightFunctions.roughnessToMipRoad, ...satinLight, StreetFrag.paint
]

export const detailUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.surface, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, StreetFrag.detail
]

export const metalUltra=[
  ...physicalTypes, Uniforms.metalFrag, Fragments.metal, Bindings.physicalFrag, Variables.surfaceFrag,
  ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows, StreetFrag.metal
]

export const ironUltra=[
  ...lambertTypes, Uniforms.ironFrag, Fragments.surface, Bindings.surfaceFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLightUltra, ...shadows, StreetFrag.iron
]

export const glassUltra=[
  ...physicalTypes, Uniforms.glassFrag, Fragments.glass, Bindings.glassFrag, Variables.surfaceFrag,
  ...viewAndOutput, ...glassDrops, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...physicalLightGlassUltra,
  ...shadows, FacadesFrag.glass
]

export const stripeUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.paint, Bindings.stripeFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLightUltra, ...shadows, ...grainNoise, StreetFrag.stripe
]

export const lambertUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.surfaceFar, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, HarbourFrag.lambert
]

export const rockUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.lambert, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, FacadesFrag.rock
]

export const plasterUltra=[
  ...lambertTypes, Uniforms.ironFrag, Fragments.lambert, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, StreetFrag.plaster
]

export const planeUltra=[
  ...lambertTypes, Uniforms.planeFrag, Fragments.plane, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, LightFunctions.brdfLambert, LightFunctions.indirectDiffuseLambert,
  LightFunctions.getIBLIrradianceFar, LightFunctions.getHemisphereLightIrradiance,
  LightFunctions.getAmbientLightIrradiance, StreetFunctions.directLambert, ...shadows,
  StreetFrag.plane
]

export const gardenUltra=[
  ...lambertTypes, Uniforms.planeFrag, Fragments.plane, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, LightFunctions.brdfLambert, LightFunctions.indirectDiffuseLambert,
  LightFunctions.getIBLIrradianceFar, LightFunctions.getHemisphereLightIrradiance,
  LightFunctions.getAmbientLightIrradiance, VegetationFunctions.directLambert, ...shadows,
  VegetationFrag.garden
]

export const sidingUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.siding, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, ...grainNoise, StreetFrag.siding
]

export const roofUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.roof, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, ...grainNoise, StreetFrag.roof
]

export const roadUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.road, Bindings.roadFrag, Variables.surfaceFrag,
  ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows, LightFunctions.getTangentFrame,
  LightFunctions.wornBinder, GroundFunctions.binderGainMap, ...grainNoise,
  VegetationFunctions.surfaceUVRoad, VegetationFunctions.akuInverse2, GroundFrag.road
]

export const pathUltra=[
  ...lambertTypes, Uniforms.lambertFragLawn, Fragments.lawn, Bindings.pathFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLightUltra, ...shadows, LightFunctions.getTangentFrame, ...grainNoise, GroundFrag.path
]

export const aggregateUltra=[
  ...lambertTypes, Uniforms.kerbFrag, Fragments.lawn, Bindings.pathFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLightUltra, ...shadows, LightFunctions.getTangentFrame, ...grainNoise,
  StreetFrag.aggregate
]

export const earthUltra=[
  ...lambertTypes, Uniforms.lambertFragLawn, Fragments.earth, Bindings.lambertFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, LightFunctions.getTangentFrame, StreetFrag.earth
]

export const lawnUltra=[
  ...lambertTypes, Uniforms.lambertFragLawn, Fragments.lawn, Bindings.lambertFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, LightFunctions.getTangentFrame, ...grainNoise,
  StreetFrag.lawn
]

export const barkUltra=[
  ...lambertTypes, Uniforms.lambertFragLawn, Fragments.bark, Bindings.lambertFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, LightFunctions.getTangentFrame, ...grainNoise,
  VegetationFrag.bark
]

export const outcropUltra=[
  ...physicalTypes, Uniforms.outcropFrag, Fragments.outcrop, Bindings.outcropFrag,
  Variables.outcropFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  GroundFunctions.fleckHash, StreetFunctions.shellGrit, GroundFunctions.saltLight,
  StreetFunctions.scanGrainOutcrop, GroundFunctions.flecks, GroundFunctions.tasmanSand,
  ShorefinishFunctions.shoreFinish, StreetFunctions.groundTexture, StreetFrag.outcrop
]

export const basaltWallUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physical, Bindings.basaltWallFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, GroundFrag.basaltWall
]

export const ashlarUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physical, Bindings.basaltWallFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, ashlarFragment
]

export const lookoutRailUltra=[
  ...physicalTypes, Uniforms.metalFrag, Fragments.lookoutRail, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  RailFrag.lookoutRail
]

export const lookoutDeckUltra=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.tihiMesh, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.dockHash, LightFunctions.dockNoise, StreetFunctions.joint, StreetFrag.lookoutDeck
]

export const tihiDeckUltra=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.tihiMesh, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  StreetFunctions.joint, LightFunctions.dockHash, LightFunctions.dockNoise, StreetFrag.tihiDeck
]

export const tihiMeshUltra=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.tihiMesh, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  StreetFunctions.joint, LightFunctions.dockHash, LightFunctions.dockNoise, StreetFrag.tihiMesh
]

export const plantBedUltra=[
  ...lambertTypes, Uniforms.plantBedFrag, Fragments.plantBed, Bindings.plantBedFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, VegetationFrag.plantBed
]

export const autumnLeafUltra=[
  ...lambertTypes, Uniforms.autumnLeafFrag, Fragments.autumnLeaf, Bindings.autumnLeafFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradianceCrown, ...lambertLightUltra, ...leafShadows, StreetFrag.autumnLeaf
]

export const plantLitterUltra=[
  ...lambertTypes, Uniforms.autumnLeafFrag, Fragments.plantLitter, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradianceCrown, ...lambertLightUltra, ...leafShadows, VegetationFrag.plantLitter
]

export const plantDuffUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.plantDuff, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, VegetationFrag.plantDuff
]

export const plantGrassUltra=[
  ...lambertTypes, Uniforms.plantGrassFrag, Fragments.plantGrass, Bindings.plantGrassFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradianceCrown, ...lambertLightUltra, ...leafShadows, VegetationFrag.plantGrass
]

export const winterGlassUltra=[
  ...phongTypes, Uniforms.phongFrag, Fragments.winterGlass, Bindings.winterGlassFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...blinnPhongLightUltra, ...shadows, VegetationFrag.winterGlass
]

export const winterWaterUltra=[
  ...phongTypes, Uniforms.winterWaterFrag, Fragments.winterWater, Bindings.surfaceFragCampbell,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLightUltra,
  ...shadows, VegetationFrag.winterWater
]

export const winterPetalUltra=[
  ...lambertTypes, Uniforms.winterPetalFrag, Fragments.winterPetal, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, VegetationFrag.winterPetal
]

export const canopyUltra=[
  ...lambertTypes, Uniforms.canopyFrag, Fragments.canopy, Bindings.canopyFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLightUltra, ...shadows, VegetationFunctions.grainSlope, LightFunctions.getTangentFrame,
  VegetationFunctions.cellsAt, VegetationFunctions.surfaceUVRoad, LightFunctions.canopyRank,
  VegetationFrag.canopy
]

export const treeWoodPalm0Ultra=[
  ...lambertTypes, Uniforms.treeWoodPalm0Frag, Fragments.treeWoodPalm0, Bindings.treeWoodPalm0Frag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, VegetationFunctions.grainSlope,
  LightFunctions.getTangentFrame, VegetationFunctions.cellsAt, LightFunctions.canopyRank,
  VegetationFrag.treeWoodPalm0
]

export const treeWoodStone0Ultra=[
  ...lambertTypes, Uniforms.treeWoodStone0Frag, Fragments.treeWoodStone0, Bindings.lambertFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, LightFunctions.canopyRank,
  VegetationFrag.treeWoodStone0
]

export const treeBloom0Ultra=[
  ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTintedUltra, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeBloom0
]

export const treePlane1Ultra=[
  ...lambertTypes, Uniforms.canopyFragTreeLamina, Fragments.canopyTreeCrown1,
  Bindings.canopyFragTreeCrown1, Variables.surfaceFrag, ...viewAndOutput, ...transmissionTinted,
  LightFunctions.districtPosition, VegetationFunctions.leafThickness, VegetationFunctions.opticalPath,
  LightFunctions.transformNormalByInverseViewMatrix, ...leafIrradiance, ...lambertLightTreeBushUltra,
  ...leafShadows, LightFunctions.canopyRank, VegetationFrag.treePlane1
]

export const treeCrown1Ultra=[
  ...lambertTypes, Uniforms.canopyFragTreeLamina, Fragments.canopyTreeCrown1,
  Bindings.canopyFragTreeCrown1, Variables.surfaceFrag, ...viewAndOutput, ...transmissionTinted,
  LightFunctions.districtPosition, VegetationFunctions.leafThickness, VegetationFunctions.opticalPath,
  LightFunctions.transformNormalByInverseViewMatrix, ...leafIrradiance, ...lambertLightTreeBushUltra,
  ...leafShadows, LightFunctions.canopyRank, VegetationFrag.treeCrown1
]

export const canopyTintedUltra=[
  ...lambertTypes, Uniforms.canopyFragTreeBush, Fragments.canopyTreeBush, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTreeBushUltra, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.canopyTinted
]

export const treeManawa1Ultra=[
  ...lambertTypes, Uniforms.canopyFragTreeBush, Fragments.canopyTreeBush, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTreeBushUltra, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeManawa1
]

export const gardenTissueUltra=gardenBlade(lambertLightTintedUltra)

export const canopyTreeFlax0Ultra=[
  ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTintedUltra, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.canopyTreeFlax0
]

export const treeFlaxPalm0Ultra=[
  ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTintedUltra, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeFlaxPalm0
]

export const treeSilver0Ultra=[
  ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTintedUltra, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeSilver0
]

export const treeNeedles1Ultra=[
  ...lambertTypes, Uniforms.canopyFragTreeBush, Fragments.canopyTreeBush, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTreeBushUltra, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeNeedles1
]

export const treeBushBladeUltra=[
  ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.treeBushBladeFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTintedUltra, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeBushBlade
]

export const treeBushUltra=[
  ...lambertTypes, Uniforms.canopyFragTreeBush, Fragments.canopyTreeBush, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTreeBushUltra, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeBush
]

export const treeBladeUltra=[
  ...lambertTypes, Uniforms.treeBladeFrag, Fragments.treeBlade, Bindings.treeBladeFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmissionTinted, LightFunctions.districtPosition,
  VegetationFunctions.leafThickness, VegetationFunctions.opticalPath,
  LightFunctions.transformNormalByInverseViewMatrix, ...leafIrradiance, ...lambertLightTintedUltra,
  ...leafShadows, LightFunctions.canopyRank, VegetationFrag.treeBlade
]

export const treeSpinesUltra=[
  ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTintedUltra, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeSpines
]

export const treeLaminaUltra=[
  ...lambertTypes, Uniforms.canopyFragTreeLamina, Fragments.canopyTreeCrown1,
  Bindings.canopyFragTreeCrown1, Variables.surfaceFrag, ...viewAndOutput, ...transmissionTinted,
  LightFunctions.districtPosition, VegetationFunctions.leafThickness, VegetationFunctions.opticalPath,
  LightFunctions.transformNormalByInverseViewMatrix, ...leafIrradiance, ...lambertLightTintedUltra,
  ...leafShadows, LightFunctions.canopyRank, VegetationFrag.treeLamina
]

export const resinUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.resin, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, StreetFrag.resin
]

export const screenGlassBackUltra=[
  ...phongTypes, Uniforms.phongFragPaua, Fragments.screenGlassBack, Bindings.screenGlassBackFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLightUltra, ...shadows, StreetFrag.screenGlassBack
]

export const screenGlassUltra=[
  ...phongTypes, Uniforms.screenGlassFrag, Fragments.screenGlass, Bindings.windowsFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLightUltra,
  ...shadows, StreetFrag.screenGlass
]

export const phongUltra=[
  ...phongTypes, Uniforms.phongFragPaua, Fragments.surface, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLightUltra, ...shadows, StreetFrag.phong
]

export const podGlassUltra=[
  ...physicalTypes, Uniforms.podGlassFrag, Fragments.podGlass, Bindings.podGlassFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, ...irradiance, ...physicalLightUltra,
  ...shadows, StreetFrag.podGlass
]

export const pierFaceUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.surfacePierFace, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, StreetFrag.pierFace
]

export const tidalConcreteUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.tidalConcrete, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.dockHash, LightFunctions.dockNoise,
  GroundFrag.tidalConcrete
]

export const motorwayUltra=[
  ...physicalTypes, Uniforms.motorwayFrag, Fragments.motorway, Bindings.motorwayFrag,
  Variables.physicalFrag, ...viewAndOutput, ...irradianceMotorway, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.wornBinder, GroundFunctions.sealChips,
  GroundFunctions.coverage, GroundFunctions.pulse, GroundFunctions.binderGainMap,
  GroundFunctions.chipseal, GroundFrag.motorway
]

export const bridgeRoadUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.bridgeRoad, Bindings.roadFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.wornBinder, GroundFunctions.sealChips,
  GroundFunctions.binderGainMap, ...grainNoise, VegetationFunctions.surfaceUVRoad,
  VegetationFunctions.akuInverse2, GroundFrag.bridgeRoad
]

export const courtUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.court, Bindings.courtFrag, Variables.surfaceFrag,
  ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows, LightFunctions.getTangentFrame,
  StreetFrag.court
]

export const twineUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.twine, Bindings.surfaceFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLightUltra, ...shadows, StreetFunctions.cordArea, StreetFrag.twine
]

export const conductorUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.conductor, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, RailFrag.conductor
]

export const palingUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.profile, Bindings.palingFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLightUltra, ...shadows, StreetFunctions.sawnHash, StreetFunctions.sawnNoise,
  StreetFunctions.timberFinish, LightFunctions.roughnessToMipRoad, ...satinLight, StreetFrag.paling
]

export const tactileUltra=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.tactile, Bindings.tactileFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  StreetFunctions.warningTile, StreetFrag.tactile
]

export const kerbUltra=[
  ...lambertTypes, Uniforms.kerbFrag, Fragments.kerb, Bindings.kerbFrag, Variables.surfaceFrag,
  ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLightUltra, ...shadows, LightFunctions.getTangentFrame, GroundFrag.kerb
]

export const windowsUltra=[
  ...lambertTypes, Uniforms.windowsFrag, Fragments.windows, Bindings.windowsFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  StreetFrag.windows
]

export const battenUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physical, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, StreetFrag.batten
]

export const joineryUltra=[
  ...physicalTypes, Uniforms.joineryFrag, Fragments.joinery, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  StreetFunctions.jnHash, StreetFunctions.jnGrain, StreetFrag.joinery
]

export const asbVeilUltra=[
  ...physicalTypes, Uniforms.physicalFragCutout, Fragments.asbVeil, Bindings.asbVeilFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  StreetFrag.asbVeil
]

export const archScreenUltra=[
  ...physicalTypes, Uniforms.physicalFragCutout, Fragments.cityRill, Bindings.asbVeilFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  FacadesFrag.archScreen
]

export const archBlockUltra=[
  ...physicalTypes, Uniforms.archBlockFrag, Fragments.archBlock, Bindings.archBlockFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  FacadesFunctions.perturbNormalArb, FacadesFunctions.dHdxyFwd, FacadesFrag.archBlock
]

export const archBrickUltra=[
  ...physicalTypes, Uniforms.archBlockFrag, Fragments.archBlock, Bindings.archBlockFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  FacadesFunctions.perturbNormalArb, FacadesFunctions.dHdxyFwd, FacadesFrag.archBrick
]

export const homeBrickUltra=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.archBlock, Bindings.homeBrickFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  FacadesFunctions.perturbNormalArb, StreetFunctions.jointCoverage, StreetFunctions.clayGrain,
  StreetFrag.homeBrick
]

export const panTilesUltra=[
  ...physicalTypes, Uniforms.panTilesFrag, Fragments.panTiles, Bindings.panTilesFrag,
  Variables.surfaceFrag, ...viewAndOutput,
  StreetFunctions.sheetKey, StreetFunctions.sheetNoise,
  StreetFunctions.sheetJoin, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, StreetFunctions.photoOffset, StreetFunctions.roofOffset,
  StreetFunctions.aerialRoof, StreetFunctions.roofPosition, StreetFunctions.roofFinish,
  StreetFrag.panTiles
]

export const ventilationUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.ventilation, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, StreetFrag.ventilation
]

export const archIronUltra=[
  ...physicalTypes, Uniforms.panTilesFrag, Fragments.panTiles, Bindings.panTilesFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...interiorsPanTiles, StreetFunctions.metalLobe,
  StreetFunctions.sheetKey, StreetFunctions.sheetNoise, StreetFunctions.enamelGlint,
  StreetFunctions.sheetJoin, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, StreetFunctions.photoOffset, StreetFunctions.roofOffset,
  StreetFunctions.aerialRoof, StreetFunctions.roofPosition, StreetFunctions.roofFinish,
  FacadesFrag.archIron
]

export const housePaneUltra=[
  ...lambertTypes, Uniforms.housePaneFrag, Fragments.housePane, Bindings.housePaneFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.luminous,
  FacadesFunctions.lampPalette, FacadesFunctions.tenantRandom, FacadesFunctions.tenancy,
  FacadesFunctions.discEnergy, FacadesFunctions.fresnelPower, FacadesFunctions.sunnyPane,
  LightFunctions.paneReflectance, LightFunctions.exteriorSky, LightFunctions.casementView,
  FacadesFunctions.stockOrigin, FacadesFunctions.homeLayer, FacadesFunctions.furnitureBox,
  FacadesFunctions.fitWall, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLightUltra, ...shadows, FacadesFrag.housePane
]

export const balustradeBackUltra=[
  ...phongTypes, Uniforms.phongFragHiwaSteel, Fragments.balustradeBack, Bindings.balustradeBackFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.paneReflection, ...interiors, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLightUltra, ...shadows, StreetFrag.balustradeBack
]

export const balustradeUltra=[
  ...phongTypes, Uniforms.phongFrag, Fragments.balustrade, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection, ...interiors,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLightUltra,
  ...shadows, StreetFrag.balustrade
]

export const archDeckUltra=[
  ...lambertTypes, Uniforms.lambertFragLawn, Fragments.archDeck, Bindings.archDeckFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, LightFunctions.getTangentFrame,
  FacadesFunctions.wire, FacadesFunctions.garageHash, FacadesFrag.archDeck
]

export const archParkingUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.archParking, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, FacadesFunctions.wire, FacadesFunctions.clipPanel,
  FacadesFunctions.vehicleTone, FacadesFunctions.garageHash, FacadesFunctions.vehicle,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  FacadesFrag.archParking
]

export const cathedralGlassUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.archSlate, Bindings.surfaceFragCampbell,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, StreetFrag.cathedralGlass
]

export const archSlateUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.archSlate, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, FacadesFrag.archSlate
]

export const edenFilmUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.edenFilm, Bindings.surfaceFragCampbell,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, StreetFrag.edenFilm
]

export const edenSeatsUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.edenFilm, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, StreetFrag.edenSeats
]

export const growPaneUltra=[
  ...lambertTypes, Uniforms.growPaneFrag, Fragments.growPane, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, FacadesFunctions.discEnergy,
  FacadesFunctions.fresnelPower, FacadesFunctions.sunnyPane, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  StreetFrag.growPane
]

export const archBeaconUltra=[
  ...lambertTypes, Uniforms.archSignFrag, Fragments.surfaceFar, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  FacadesFrag.archBeacon
]

export const archSignUltra=[
  ...lambertTypes, Uniforms.archSignFrag, Fragments.surfaceFar, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  FacadesFrag.archSign
]

export const archPrintUltra=[
  ...lambertTypes, Uniforms.archPrintFrag, Fragments.lambert, Bindings.archPrintFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...interiorsArchPrint, LightFunctions.streetRay,
  LightFunctions.paneReflection, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLightUltra, ...shadows, FacadesFrag.archPrint
]

export const oldArtsDialUltra=[
  ...lambertTypes, Uniforms.lambertFragArchAisle, Fragments.oldArtsDial, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous, StreetFunctions.clockNeedle,
  StreetFunctions.opalClock, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...lambertLightUltra, ...shadows, StreetFrag.oldArtsDial
]

export const oldArtsStoneUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.oldArtsStone, Bindings.oldArtsStoneFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, StreetFunctions.rockRandom,
  StreetFunctions.stoneNoise, StreetFrag.oldArtsStone
]

export const oldArtsPaneUltra=[
  ...lambertTypes, Uniforms.archPrintFrag, Fragments.oldArtsPane, Bindings.surfaceFragHiwaSteel,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous, FacadesFunctions.lampPalette,
  FacadesFunctions.tenantRandom, FacadesFunctions.tenancy, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  StreetFrag.oldArtsPane
]

export const libraryMeshUltra=[
  ...lambertTypes, Uniforms.libraryMeshFrag, Fragments.libraryMesh, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, StreetFrag.libraryMesh
]

export const libraryAisleUltra=[
  ...lambertTypes, Uniforms.lambertFragArchAisle, Fragments.libraryAisle, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  StreetFrag.libraryAisle
]

export const libraryPaneUltra=[
  ...phongTypes, Uniforms.glennPaneFrag, Fragments.libraryPane, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.luminous,
  StreetFunctions.libLine, StreetFunctions.libHash, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection, ...interiors,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLightUltra,
  ...shadows, StreetFrag.libraryPane
]

export const facultyInteriorUltra=[
  ...lambertTypes, Uniforms.lambertFragArchAisle, Fragments.surfaceFar, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  StreetFrag.facultyInterior
]

export const hiwaSteelUltra=[
  ...phongTypes, Uniforms.phongFragHiwaSteel, Fragments.hiwaSteel, Bindings.surfaceFragHiwaSteel,
  Variables.surfaceFrag, ...viewAndOutput, StreetFunctions.metalGrain, StreetFunctions.brushed,
  LightFunctions.exteriorSky, LightFunctions.streetRay, LightFunctions.paneReflection, ...interiors,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLightUltra,
  ...shadows, StreetFrag.hiwaSteel
]

export const governmentBoardsUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.governmentBoards, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, StreetFunctions.paintKey,
  StreetFunctions.paintStain, StreetFrag.governmentBoards
]

export const glennPaversUltra=[
  ...lambertTypes, Uniforms.lambertFragLawn, Fragments.glennPavers, Bindings.lambertFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, LightFunctions.getTangentFrame,
  GroundFunctions.glennHash, StreetFunctions.glennBar, GroundFrag.glennPavers
]

export const glennPaneUltra=[
  ...phongTypes, Uniforms.glennPaneFrag, Fragments.glennPane, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.luminous,
  StreetFunctions.glennBar, GroundFunctions.glennHash, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection, ...interiors,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLightUltra,
  ...shadows, StreetFrag.glennPane
]

export const glennScreenBackUltra=[
  ...phongTypes, Uniforms.phongFragHiwaSteel, Fragments.glennScreenBack, Bindings.balustradeBackFrag,
  Variables.surfaceFrag, ...viewAndOutput, StreetFunctions.glennArea, StreetFunctions.glennBar,
  LightFunctions.exteriorSky, LightFunctions.streetRay, LightFunctions.paneReflection, ...interiors,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLightUltra,
  ...shadows, StreetFrag.glennScreenBack
]

export const glennScreenUltra=[
  ...phongTypes, Uniforms.phongFrag, Fragments.glennScreen, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, StreetFunctions.glennArea,
  StreetFunctions.glennBar, LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.paneReflection, ...interiors, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLightUltra, ...shadows, StreetFrag.glennScreen
]

export const ferryDialUltra=[
  ...lambertTypes, Uniforms.lambertFragArchAisle, Fragments.ferryDial, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous, HarbourFunctions.needle,
  HarbourFunctions.lineCover, HarbourFunctions.clockMask,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  HarbourFrag.ferryDial
]

export const quayEnsignUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.quayEnsign, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, HarbourFrag.quayEnsign
]

export const archAisleUltra=[
  ...lambertTypes, Uniforms.lambertFragArchAisle, Fragments.archAisle, Bindings.archAisleFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.luminous, FacadesFunctions.stockOrigin,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  FacadesFrag.archAisle
]

export const campbellUltra=[
  ...lambertTypes, Uniforms.campbellFrag, Fragments.campbell, Bindings.surfaceFragCampbell,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.streetRay, FacadesFunctions.fittingRow,
  FacadesFunctions.foyerAxes, FacadesFunctions.foyerLocal, FacadesFunctions.foyerLight,
  FacadesFunctions.boxDistance, FacadesFunctions.soles, FacadesFunctions.mineral,
  FacadesFunctions.sediment, FacadesFunctions.ceramic,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  FacadesFrag.campbell
]

export const melvilleUltra=[
  ...lambertTypes, Uniforms.melvilleFrag, Fragments.melville, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, FacadesFunctions.fittingRow, StreetFunctions.melvilleLight,
  StreetFunctions.hallBox, StreetFunctions.floorContact, StreetFunctions.hallBand,
  StreetFunctions.hallHash, StreetFunctions.roomAxis,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  StreetFrag.melville
]

export const urbanGlassUltra=[
  ...lambertTypes, Uniforms.urbanGlassFrag, Fragments.urbanGlass, Bindings.urbanGlassFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.luminous,
  FacadesFunctions.lampPalette, FacadesFunctions.tenantRandom, FacadesFunctions.tenancy,
  FacadesFunctions.stockOrigin, FacadesFunctions.homeLayer, FacadesFunctions.roomSurfaces,
  FacadesFunctions.cabinetHit, FacadesFunctions.cabinetEnd,
  FacadesFunctions.fittings, FacadesFunctions.discEnergy, FacadesFunctions.fresnelPower,
  FacadesFunctions.sunnyPane, LightFunctions.paneReflectance, LightFunctions.exteriorSky,
  LightFunctions.elevationView,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  FacadesFunctions.band, FacadesFunctions.reveal, FacadesFunctions.roomKey, FacadesFrag.urbanGlass
]

export const airportAlloyUltra=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.metal, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  HarbourFrag.airportAlloy
]

export const airportPaneUltra=[
  ...physicalTypes, Uniforms.airportPaneFrag, Fragments.airportPane, Bindings.airportPaneFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, LightFunctions.exteriorSky,
  LightFunctions.streetRay, ...irradiance, ...physicalLightUltra, ...shadows, HarbourFrag.airportPane
]

export const airportCladUltra=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.airportClad, Bindings.airportCladFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  HarbourFrag.airportClad
]

export const airportFloorUltra=[
  ...physicalTypes, Uniforms.airportFloorFrag, Fragments.airportFloor, Bindings.airportFloorFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  HarbourFrag.airportFloor
]

export const airportInsideUltra=[
  ...physicalTypes, Uniforms.airportFloorFrag, Fragments.airportFloor, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  HarbourFrag.airportInside
]

export const airportPaversUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.airportWalk, Bindings.airportWalkFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, GroundFrag.airportPavers
]

export const airportWalkUltra=[
  ...physicalTypes, Uniforms.airportWalkFrag, Fragments.airportWalk, Bindings.airportWalkFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, HarbourFunctions.segmentDistance, HarbourFrag.airportWalk
]

export const airportScreenUltra=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.airportScreen, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  HarbourFrag.airportScreen
]

export const stationCastUltra=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.stationCast, Bindings.stationCastFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  RailFrag.stationCast
]

export const stationCopperUltra=[
  ...phongTypes, Uniforms.marinaCollarFrag, Fragments.surfacePierFace, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLightUltra, ...shadows, RailFrag.stationCopper
]

export const stationFritUltra=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.stationFrit, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  RailFrag.stationFrit
]

export const stationBasaltUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physicalStationDeck, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.stripe, RailFrag.stationBasalt
]

export const stationBrickUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physicalStationDeck, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.stripe, RailFrag.stationBrick
]

export const stationMeshUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.stationMesh, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, LightFunctions.stripe, RailFrag.stationMesh
]

export const stationSailUltra=[
  ...lambertTypes, Uniforms.archSignFrag, Fragments.stationSail, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, LightFunctions.stripe, RailFrag.stationSail
]

export const stationCascadeUltra=[
  ...physicalTypes, Uniforms.stationCascadeFrag, Fragments.physical, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, RailFrag.stationCascade
]

export const stationTimberUltra=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.stationTimber, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.stripe, RailFrag.stationTimber
]

export const stationDeckUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physicalStationDeck, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.stripe, RailFrag.stationDeck
]

export const stationPaversUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.physicalStationDeck, Bindings.physicalFragRoof,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.stripe, RailFrag.stationPavers
]

export const stationInsideUltra=[
  ...physicalTypesStationStone, Uniforms.stationLiningFrag, Fragments.stationInside,
  Bindings.stationLiningFrag, Variables.surfaceFrag, ...viewAndOutput,
  StreetFunctions.stationLuminaire, StreetFunctions.suspendedLight, StreetFunctions.localAxes,
  StreetFunctions.stationShade, ...irradiance, ...bounceLightUltra, RailFrag.stationInside
]

export const stationStoneUltra=[
  ...physicalTypesStationStone, Uniforms.stationStoneFrag, Fragments.stationStone,
  Bindings.stationStoneFrag, Variables.surfaceFrag, ...viewAndOutput,
  StreetFunctions.stationLuminaire, StreetFunctions.suspendedLight, StreetFunctions.localAxes,
  StreetFunctions.stationShade, ...irradiance, ...bounceLightUltra, LightFunctions.getTangentFrame,
  RailFrag.stationStone
]

export const stationLiningUltra=[
  ...physicalTypesStationStone, Uniforms.stationLiningFrag, Fragments.stationLining,
  Bindings.stationLiningFrag, Variables.surfaceFrag, ...viewAndOutput,
  StreetFunctions.stationLuminaire, StreetFunctions.suspendedLight, StreetFunctions.localAxes,
  StreetFunctions.stationShade, ...irradiance, ...bounceLightUltra, LightFunctions.stripe,
  RailFrag.stationLining
]

export const stationGlassUltra=[
  ...physicalTypes, Uniforms.podGlassFrag, Fragments.stationGlass, Bindings.podGlassFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops, ...irradiance, ...physicalLightUltra,
  ...shadows, RailFrag.stationGlass
]

export const stationMarkUltra=[
  ...physicalTypes, Uniforms.physicalFragCutout, Fragments.stationMark, Bindings.asbVeilFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  RailFrag.stationMark
]

export const cityRillUltra=[
  ...physicalTypes, Uniforms.cityRillFrag, Fragments.cityRill, Bindings.cityPoolFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.streetRay, ...irradiance,
  ...physicalLightUltra, ...shadows, StreetFrag.cityRill
]

export const cityPoolUltra=[
  ...physicalTypes, Uniforms.cityPoolFrag, Fragments.cityPool, Bindings.cityPoolFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.streetRay, ...irradiance,
  ...physicalLightUltra, ...shadows, StreetFunctions.poolStroke, StreetFunctions.lanes,
  StreetFrag.cityPool
]

export const civicMosaicUltra=[
  ...physicalTypes, Uniforms.archBlockFrag, Fragments.archBlock, Bindings.archBlockFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  FacadesFunctions.perturbNormalArb, FacadesFunctions.dHdxyFwd, StreetFrag.civicMosaic
]

export const streetMirrorUltra=[
  ...physicalTypes, Uniforms.streetMirrorFrag, Fragments.streetMirror, Bindings.streetMirrorFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...physicalLightGlassUltra,
  ...shadows, StreetFrag.streetMirror
]

export const portersScreenUltra=[
  ...physicalTypes, Uniforms.physicalFragTactile, Fragments.portersScreen, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  HarbourFrag.portersScreen
]

export const galleryWallUltra=[
  ...lambertTypes, Uniforms.galleryWallFrag, Fragments.surfacePierFace, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, StreetFrag.galleryWall
]

export const galleryRoadUltra=[
  ...physicalTypes, Uniforms.galleryRoadFrag, Fragments.motorway, Bindings.motorwayFrag,
  Variables.physicalFrag, ...viewAndOutput, ...irradianceMotorway, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.wornBinder, GroundFunctions.sealChips,
  GroundFunctions.coverage, GroundFunctions.pulse, GroundFunctions.binderGainMap,
  GroundFunctions.chipseal, GroundFrag.galleryRoad
]

export const groundEdgeUltra=[
  ...physicalTypes, Uniforms.groundFlatFrag, Fragments.groundFlat, Bindings.groundFlatFrag,
  Variables.groundFlatFrag, ...viewAndOutput, GroundFunctions.longShadow, GroundFunctions.surveyLight,
  GroundFunctions.fieldHash, GroundFunctions.fieldNoise, GroundFunctions.understorey,
  GroundFunctions.flightSurface, ...irradiance, ...physicalLightUltra, ...shadows,
  VegetationFunctions.surfaceUVRoad, GroundFunctions.binderUV, GroundFunctions.relief,
  GroundFunctions.sRGBTransferEOTF, GroundFunctions.stoneLayer, GroundFunctions.fleckHash,
  GroundFunctions.flecks, GroundFunctions.accessMaterial, GroundFunctions.deckBasis,
  GroundFunctions.deckPaint, GroundFunctions.castConcrete, GroundFunctions.shellGrit,
  GroundFunctions.saltLight, GroundFunctions.scanGrainGroundFlat, GroundFunctions.tasmanSand,
  ShorefinishFunctions.shoreFinishGroundFlat, GroundFunctions.cutHeight, GroundFunctions.shortLeaves,
  GroundFunctions.vergeEye, GroundFunctions.cutPigment, GroundFunctions.lawnCycle,
  GroundFunctions.turfSurface, GroundFunctions.cutEdge, LightFunctions.wornBinder,
  GroundFunctions.binderGainRoadbed, GroundFunctions.weatheredChip,
  GroundtextureFunctions.groundTexture, GroundFrag.groundEdge
]

export const groundFlatUltra=[
  ...physicalTypes, Uniforms.groundFlatFrag, Fragments.groundFlat, Bindings.groundFlatFrag,
  Variables.groundFlatFrag, ...viewAndOutput, GroundFunctions.longShadow, GroundFunctions.surveyLight,
  GroundFunctions.fieldHash, GroundFunctions.fieldNoise, GroundFunctions.understorey,
  GroundFunctions.flightSurface, ...irradiance, ...physicalLightUltra, ...shadows,
  VegetationFunctions.surfaceUVRoad, GroundFunctions.binderUV, GroundFunctions.relief,
  GroundFunctions.sRGBTransferEOTF, GroundFunctions.stoneLayer, GroundFunctions.fleckHash,
  GroundFunctions.flecks, GroundFunctions.accessMaterial, GroundFunctions.deckBasis,
  GroundFunctions.deckPaint, GroundFunctions.castConcrete, GroundFunctions.shellGrit,
  GroundFunctions.saltLight, GroundFunctions.scanGrainGroundFlat, GroundFunctions.tasmanSand,
  ShorefinishFunctions.shoreFinishGroundFlat, GroundFunctions.cutHeight, GroundFunctions.shortLeaves,
  GroundFunctions.vergeEye, GroundFunctions.cutPigment, GroundFunctions.lawnCycle,
  GroundFunctions.turfSurface, GroundFunctions.cutEdge, LightFunctions.wornBinder,
  GroundFunctions.binderGainRoadbed, GroundFunctions.weatheredChip,
  GroundtextureFunctions.groundTexture, GroundFrag.groundFlat
]

export const signVinylUltra=[
  ...physicalTypes, Uniforms.physicalFragCutout, Fragments.signVinyl, Bindings.signShopFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  StreetFrag.signVinyl
]

export const signShopUltra=[
  ...physicalTypes, Uniforms.signShopFrag, Fragments.signShop, Bindings.signShopFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.luminous, StreetFrag.signShop
]

export const signBacklitUltra=[
  ...physicalTypes, Uniforms.signShopFrag, Fragments.signShop, Bindings.signShopFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.luminous, StreetFrag.signBacklit
]

export const towerPaintUltra=[
  ...lambertTypes, Uniforms.towerPaintFrag, Fragments.towerPaint, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, FacadesFunctions.fixtureLight,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  ...grainNoise, FacadesFrag.towerPaint
]

export const towerPlasterUltra=[
  ...lambertTypes, Uniforms.towerPaintFrag, Fragments.towerPlaster, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, FacadesFunctions.fixtureLight,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  FacadesFrag.towerPlaster
]

export const towerMetalUltra=[
  ...physicalTypes, Uniforms.towerMetalFrag, Fragments.towerMetal, Bindings.physicalFrag,
  Variables.surfaceFrag, ...viewAndOutput, FacadesFunctions.fixtureLight, ...irradiance,
  ...physicalLightUltra, ...shadows, FacadesFrag.towerMetal
]

export const towerPodGlassUltra=[
  ...physicalTypes, Uniforms.towerPodGlassFrag, Fragments.towerPodGlass, Bindings.podGlassFrag,
  Variables.surfaceFrag, ...viewAndOutput, FacadesFunctions.fixtureLightTowerPodGlass, ...glassDrops,
  ...irradiance, ...physicalLightUltra, ...shadows, FacadesFrag.towerPodGlass
]

export const bridgePaintUltra=[
  ...lambertTypes, Uniforms.bridgePaintFrag, Fragments.bridgePaint, Bindings.bridgePaintFrag,
  Variables.surfaceFrag, ...viewAndOutput, HarbourFunctions.fixtureLight,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra,
  LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam, ...shadowsBridgePaint,
  HarbourFunctions.riverHash, HarbourFunctions.riverNoise, HarbourFrag.bridgePaint
]

export const bridgePierFaceUltra=[
  ...lambertTypes, Uniforms.bridgePaintFrag, Fragments.bridgePierFace, Bindings.bridgePennantFrag,
  Variables.surfaceFrag, ...viewAndOutput, HarbourFunctions.fixtureLightBridgePierFace,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra,
  LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam, ...shadowsBridgePaint,
  HarbourFunctions.riverHash, HarbourFunctions.riverNoise, HarbourFrag.bridgePierFace
]

export const bridgeBridgeBoxUltra=[
  ...lambertTypes, Uniforms.bridgePaintFrag, Fragments.bridgeBridgeBox, Bindings.bridgePaintFrag,
  Variables.surfaceFrag, ...viewAndOutput, HarbourFunctions.fixtureLight,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra,
  LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam, ...shadowsBridgePaint,
  HarbourFunctions.riverHash, HarbourFunctions.riverNoise, HarbourFrag.bridgeBridgeBox
]

export const bridgePennantUltra=[
  ...lambertTypes, Uniforms.bridgePennantFrag, Fragments.bridgePennant, Bindings.bridgePennantFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam,
  ...shadowsBridgePaint, HarbourFrag.bridgePennant
]

export const bridgeBridgeSurfUltra=[
  ...physicalTypes, Uniforms.bridgeBridgeSurfFrag, Fragments.bridgeBridgeSurf,
  Bindings.bridgeBridgeSurfFrag, Variables.surfaceFrag, ...viewAndOutput, ...irradiance,
  ...physicalLightUltra, LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam,
  ...shadowsBridgePaint, LightFunctions.getTangentFrame, HarbourFrag.bridgeBridgeSurf
]

export const bridgeBridgeGuideUltra=[
  ...physicalTypes, Uniforms.bridgeBridgeWireFrag, Fragments.bridgeBridgeGuide,
  Bindings.bridgeBridgeWireFrag, Variables.surfaceFrag, ...viewAndOutput, ...irradiance,
  ...physicalLightUltra, LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam,
  ...shadowsBridgePaint, HarbourFrag.bridgeBridgeGuide
]

export const bridgeBridgeWireUltra=[
  ...physicalTypes, Uniforms.bridgeBridgeWireFrag, Fragments.bridgeBridgeWire,
  Bindings.bridgeBridgeWireFrag, Variables.surfaceFrag, ...viewAndOutput, ...irradiance,
  ...physicalLightUltra, LightFunctions.vehicleShadow, HarbourFunctions.crossingBeam,
  ...shadowsBridgePaint, HarbourFrag.bridgeBridgeWire
]

export const trainBodyUltra=[
  ...physicalTypes, Uniforms.trainBodyFrag, Fragments.trainBody, Bindings.trainBodyFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, StreetFunctions.trainSpecular, ...irradiance,
  ...physicalLightGlassUltra, ...shadows, StreetFunctions.trainGrain, StreetFunctions.trainMottle,
  StreetFunctions.loomed, StreetFunctions.amberDots, RailFrag.trainBody
]

export const marinaFerryGlassBeforeRainUltra=[
  ...phongTypes, Uniforms.phongFragHiwaSteel, Fragments.surface, Bindings.surfaceFragHiwaSteel,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.paneReflection, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...blinnPhongLightUltra, ...shadows, HarbourFrag.marinaFerryGlassBeforeRain
]

export const marinaFerryTypeUltra=[
  ...lambertTypes, Uniforms.marinaFerryTypeFrag, Fragments.marinaFerryType, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, HarbourFrag.marinaFerryType
]

export const marinaFerryGlassBackUltra=[
  ...phongTypes, Uniforms.phongFrag, Fragments.marinaPierGlass, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDropsMarinaFerryGlass, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLightUltra,
  ...shadows, HarbourFrag.marinaFerryGlassBack
]

export const marinaFerryGlassUltra=[
  ...phongTypes, Uniforms.phongFrag, Fragments.marinaPierGlass, Bindings.surfaceFragGrowPane,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDropsMarinaFerryGlass, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLightUltra,
  ...shadows, HarbourFrag.marinaFerryGlass
]

export const marinaCarrierUltra=[
  ...phongTypes, Uniforms.phongFragPaua, Fragments.marinaCarrier, Bindings.marinaCarrierFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLightUltra, ...shadows, HarbourFrag.marinaCarrier
]

export const marinaShipPlateUltra=[
  ...phongTypes, Uniforms.marinaShipPlateFrag, Fragments.marinaShipPlate,
  Bindings.surfaceFragHiwaSteel, Variables.surfaceFrag, ...viewAndOutput, ...interiorsArchPrint,
  LightFunctions.streetRay, LightFunctions.paneReflection,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLightUltra,
  ...shadows, HarbourFunctions.hullRandom, HarbourFrag.marinaShipPlate
]

export const marinaShelfUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.lambertDeckWet, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, StreetFunctions.joint, LightFunctions.dockHash,
  LightFunctions.dockNoise, HarbourFrag.marinaShelf
]

export const marinaCollarUltra=[
  ...phongTypes, Uniforms.marinaCollarFrag, Fragments.marinaCollar, Bindings.marinaCollarFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLightUltra, ...shadows, HarbourFrag.marinaCollar
]

export const marinaFreightUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.marinaFreight, Bindings.marinaFreightFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, HarbourFrag.marinaFreight
]

export const marinaPierPrintUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.surface, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, HarbourFrag.marinaPierPrint
]

export const marinaPointStoneUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.marinaPointStone, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, LightFunctions.dockHash, LightFunctions.dockNoise,
  HarbourFrag.marinaPointStone
]

export const marinaPierGlassBackUltra=[
  ...phongTypes, Uniforms.phongFragPaua, Fragments.marinaPierGlassBack, Bindings.screenGlassBackFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLightUltra, ...shadows, StreetFrag.phong
]

export const marinaPierGlassUltra=[
  ...phongTypes, Uniforms.screenGlassFrag, Fragments.marinaPierGlass, Bindings.windowsFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...glassDrops,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLightUltra,
  ...shadows, HarbourFrag.marinaPierGlass
]

export const marinaBasaltUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.marinaBasalt, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, LightFunctions.dockHash, LightFunctions.dockNoise,
  HarbourFrag.marinaBasalt
]

export const marinaBoardsUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.lambertDeckWet, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, LightFunctions.dockHash, LightFunctions.dockNoise,
  StreetFunctions.joint, HarbourFrag.marinaBoards
]

export const marinaLandingUltra=[
  ...lambertTypes, Uniforms.lambertFrag, Fragments.lambertDeckWet, Bindings.surfaceFragRock,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, LightFunctions.dockHash, LightFunctions.dockNoise,
  StreetFunctions.joint, HarbourFrag.marinaLanding
]

export const marinaMarineUltra=[
  ...phongTypes, Uniforms.marinaMarineFrag, Fragments.surfaceFar, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...blinnPhongLightUltra, ...shadows, HarbourFrag.marinaMarine
]

export const marinaLinkPaintUltra=[
  ...phongTypes, Uniforms.phongFragHiwaSteel, Fragments.ropaxWet, Bindings.surfaceFragHiwaSteel,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.exteriorSky, LightFunctions.streetRay,
  LightFunctions.paneReflection, LightFunctions.transformNormalByInverseViewMatrix, ...irradiance,
  ...blinnPhongLightUltra, ...shadows, HarbourFunctions.seaBand, HarbourFunctions.saltGrain,
  HarbourFrag.marinaLinkPaint
]

export const deckWetUltra=[
  ...lambertTypes, Uniforms.deckWetFrag, Fragments.lambertDeckWet, Bindings.deckWetFrag,
  Variables.surfaceFrag, ...viewAndOutput, StreetFunctions.vesselRoof,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...lambertLightUltra, ...shadows,
  LightFunctions.dockHash, LightFunctions.dockNoise, StreetFunctions.joint, StreetFrag.deckWet
]

export const ropaxWetUltra=[
  ...phongTypes, Uniforms.ropaxWetFrag, Fragments.ropaxWet, Bindings.ropaxWetFrag,
  Variables.surfaceFrag, ...viewAndOutput, StreetFunctions.vesselRoof, LightFunctions.exteriorSky,
  LightFunctions.streetRay, LightFunctions.paneReflection,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...blinnPhongLightUltra,
  ...shadows, HarbourFunctions.seaBand, HarbourFunctions.saltGrain, StreetFrag.ropaxWet
]

export const vehicleUltra=[
  ...physicalTypes, Uniforms.vehicleFrag, Fragments.vehicle, Bindings.vehicleFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.streetRay,
  LightFunctions.transformNormalByInverseViewMatrix, ...irradiance, ...physicalLightGlassUltra,
  ...shadows, StreetFunctions.vehicleLens, StreetFrag.vehicle
]

export const roadNoRelief=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.road, Bindings.roadFrag2, Variables.surfaceFrag,
  ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows, LightFunctions.getTangentFrame,
  LightFunctions.wornBinder, GroundFunctions.binderGainMap, ...grainNoise, GroundFrag.road2
]

export const outcropNoRelief=[
  ...physicalTypes, Uniforms.outcropFrag, Fragments.outcrop, Bindings.outcropFrag2,
  Variables.outcropFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  GroundFunctions.fleckHash, StreetFunctions.shellGrit, GroundFunctions.saltLight,
  GroundFunctions.scanGrainOutcrop, GroundFunctions.flecks, GroundFunctions.tasmanSand,
  ShorefinishFunctions.shoreFinishOutcrop, StreetFunctions.groundTexture, StreetFrag.outcrop
]

export const plantBedNoRelief=[
  ...lambertTypes, Uniforms.plantBedFrag, Fragments.plantBed, Bindings.plantBedFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, VegetationFrag.plantBedNoRelief
]

export const autumnLeafNoRelief=[
  ...lambertTypes, Uniforms.autumnLeafFrag, Fragments.autumnLeafNoRelief, Bindings.surfaceFrag,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradianceCrown, ...lambertLight, ...leafShadows, StreetFrag.autumnLeafNoRelief
]

export const canopyNoRelief=[
  ...lambertTypes, Uniforms.canopyFrag, Fragments.canopy, Bindings.canopyFragTreeWood0,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLight, ...shadows, VegetationFunctions.grainSlope,
  LightFunctions.getTangentFrame, VegetationFunctions.cellsAt, LightFunctions.canopyRank,
  VegetationFrag.canopyTreeWood0
]

export const treeBushBladeNoRelief=[
  ...lambertTypes, Uniforms.canopyFragTinted, Fragments.canopyTinted, Bindings.treeBushBladeFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmission, LightFunctions.districtPosition,
  LightFunctions.grazingDaylight, LightFunctions.transformNormalByInverseViewMatrix,
  ...leafIrradiance, ...lambertLightTinted, ...leafShadows, LightFunctions.canopyRank,
  VegetationFrag.treeBushBladeNoRelief
]

export const treeBladeNoRelief=[
  ...lambertTypes, Uniforms.treeBladeFrag, Fragments.treeBlade, Bindings.treeBladeFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmissionTinted, LightFunctions.districtPosition,
  VegetationFunctions.leafThickness, VegetationFunctions.opticalPath,
  LightFunctions.transformNormalByInverseViewMatrix, ...leafIrradiance, ...lambertLightTinted,
  ...leafShadows, LightFunctions.canopyRank, VegetationFrag.treeBladeNoRelief
]

export const treeLaminaNoRelief=[
  ...lambertTypes, Uniforms.canopyFragTreeLamina, Fragments.treeBlade, Bindings.treeBladeFrag,
  Variables.surfaceFrag, ...viewAndOutput, ...transmissionTinted, LightFunctions.districtPosition,
  VegetationFunctions.leafThickness, VegetationFunctions.opticalPath,
  LightFunctions.transformNormalByInverseViewMatrix, ...leafIrradiance, ...lambertLightTinted,
  ...leafShadows, LightFunctions.canopyRank, VegetationFrag.treeLaminaNoRelief
]

export const treeLaminaDepthLow=[
  Types.sampling, Uniforms.depthFragCutout, Fragments.depthTreeBlade, Bindings.surfaceFragFluoro,
  DepthFrag.treeLaminaDepthLow
]

export const bridgeRoadNoRelief=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.bridgeRoad, Bindings.roadFrag2,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLight, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.wornBinder, GroundFunctions.sealChips,
  GroundFunctions.binderGainMap, ...grainNoise, GroundFrag.bridgeRoad2
]

export const groundEdgeNoRelief=[
  ...physicalTypes, Uniforms.groundFlatFrag, Fragments.groundFlat, Bindings.groundFlatFrag2,
  Variables.groundFlatFrag, ...viewAndOutput, GroundFunctions.longShadow, GroundFunctions.surveyLight,
  GroundFunctions.fieldHash, GroundFunctions.fieldNoise, GroundFunctions.understorey,
  GroundFunctions.flightSurface, ...irradiance, ...physicalLight, ...shadows,
  GroundFunctions.binderUVGroundFlat, GroundFunctions.relief, GroundFunctions.sRGBTransferEOTF,
  GroundFunctions.stoneLayer, GroundFunctions.fleckHash, GroundFunctions.flecks,
  GroundFunctions.accessMaterial, GroundFunctions.deckBasis, GroundFunctions.deckPaint,
  GroundFunctions.castConcrete, GroundFunctions.shellGrit, GroundFunctions.saltLight,
  GroundFunctions.scanGrainOutcrop, GroundFunctions.tasmanSand, ShorefinishFunctions.shoreFinish2,
  GroundFunctions.cutHeight, GroundFunctions.shortLeaves, GroundFunctions.vergeEye,
  GroundFunctions.cutPigment, GroundFunctions.lawnCycle, GroundFunctions.turfSurface,
  GroundFunctions.cutEdge, LightFunctions.wornBinder, GroundFunctions.binderGainRoadbed,
  GroundFunctions.weatheredChipGroundFlat, GroundtextureFunctions.groundTexture, GroundFrag.groundEdge
]

export const groundFlatNoRelief=[
  ...physicalTypes, Uniforms.groundFlatFrag, Fragments.groundFlat, Bindings.groundFlatFrag2,
  Variables.groundFlatFrag, ...viewAndOutput, GroundFunctions.longShadow, GroundFunctions.surveyLight,
  GroundFunctions.fieldHash, GroundFunctions.fieldNoise, GroundFunctions.understorey,
  GroundFunctions.flightSurface, ...irradiance, ...physicalLight, ...shadows,
  GroundFunctions.binderUVGroundFlat, GroundFunctions.relief, GroundFunctions.sRGBTransferEOTF,
  GroundFunctions.stoneLayer, GroundFunctions.fleckHash, GroundFunctions.flecks,
  GroundFunctions.accessMaterial, GroundFunctions.deckBasis, GroundFunctions.deckPaint,
  GroundFunctions.castConcrete, GroundFunctions.shellGrit, GroundFunctions.saltLight,
  GroundFunctions.scanGrainOutcrop, GroundFunctions.tasmanSand, ShorefinishFunctions.shoreFinish2,
  GroundFunctions.cutHeight, GroundFunctions.shortLeaves, GroundFunctions.vergeEye,
  GroundFunctions.cutPigment, GroundFunctions.lawnCycle, GroundFunctions.turfSurface,
  GroundFunctions.cutEdge, LightFunctions.wornBinder, GroundFunctions.binderGainRoadbed,
  GroundFunctions.weatheredChipGroundFlat, GroundtextureFunctions.groundTexture, GroundFrag.groundFlat
]

export const roadNoReliefUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.road, Bindings.roadFrag2, Variables.surfaceFrag,
  ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows, LightFunctions.getTangentFrame,
  LightFunctions.wornBinder, GroundFunctions.binderGainMap, ...grainNoise, GroundFrag.road2
]

export const outcropNoReliefUltra=[
  ...physicalTypes, Uniforms.outcropFrag, Fragments.outcrop, Bindings.outcropFrag2,
  Variables.outcropFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  GroundFunctions.fleckHash, StreetFunctions.shellGrit, GroundFunctions.saltLight,
  GroundFunctions.scanGrainOutcrop, GroundFunctions.flecks, GroundFunctions.tasmanSand,
  ShorefinishFunctions.shoreFinishOutcrop, StreetFunctions.groundTexture, StreetFrag.outcrop
]

export const canopyNoReliefUltra=[
  ...lambertTypes, Uniforms.canopyFrag, Fragments.canopy, Bindings.canopyFragTreeWood0,
  Variables.surfaceFrag, ...viewAndOutput, LightFunctions.transformNormalByInverseViewMatrix,
  ...irradiance, ...lambertLightUltra, ...shadows, VegetationFunctions.grainSlope,
  LightFunctions.getTangentFrame, VegetationFunctions.cellsAt, LightFunctions.canopyRank,
  VegetationFrag.canopyTreeWood0
]

export const bridgeRoadNoReliefUltra=[
  ...physicalTypes, Uniforms.physicalFrag, Fragments.bridgeRoad, Bindings.roadFrag2,
  Variables.surfaceFrag, ...viewAndOutput, ...irradiance, ...physicalLightUltra, ...shadows,
  LightFunctions.getTangentFrame, LightFunctions.wornBinder, GroundFunctions.sealChips,
  GroundFunctions.binderGainMap, ...grainNoise, GroundFrag.bridgeRoad2
]

export const groundEdgeNoReliefUltra=[
  ...physicalTypes, Uniforms.groundFlatFrag, Fragments.groundFlat, Bindings.groundFlatFrag2,
  Variables.groundFlatFrag, ...viewAndOutput, GroundFunctions.longShadow, GroundFunctions.surveyLight,
  GroundFunctions.fieldHash, GroundFunctions.fieldNoise, GroundFunctions.understorey,
  GroundFunctions.flightSurface, ...irradiance, ...physicalLightUltra, ...shadows,
  GroundFunctions.binderUVGroundFlat, GroundFunctions.relief, GroundFunctions.sRGBTransferEOTF,
  GroundFunctions.stoneLayer, GroundFunctions.fleckHash, GroundFunctions.flecks,
  GroundFunctions.accessMaterial, GroundFunctions.deckBasis, GroundFunctions.deckPaint,
  GroundFunctions.castConcrete, GroundFunctions.shellGrit, GroundFunctions.saltLight,
  GroundFunctions.scanGrainOutcrop, GroundFunctions.tasmanSand, ShorefinishFunctions.shoreFinish2,
  GroundFunctions.cutHeight, GroundFunctions.shortLeaves, GroundFunctions.vergeEye,
  GroundFunctions.cutPigment, GroundFunctions.lawnCycle, GroundFunctions.turfSurface,
  GroundFunctions.cutEdge, LightFunctions.wornBinder, GroundFunctions.binderGainRoadbed,
  GroundFunctions.weatheredChipGroundFlat, GroundtextureFunctions.groundTexture, GroundFrag.groundEdge
]

export const groundFlatNoReliefUltra=[
  ...physicalTypes, Uniforms.groundFlatFrag, Fragments.groundFlat, Bindings.groundFlatFrag2,
  Variables.groundFlatFrag, ...viewAndOutput, GroundFunctions.longShadow, GroundFunctions.surveyLight,
  GroundFunctions.fieldHash, GroundFunctions.fieldNoise, GroundFunctions.understorey,
  GroundFunctions.flightSurface, ...irradiance, ...physicalLightUltra, ...shadows,
  GroundFunctions.binderUVGroundFlat, GroundFunctions.relief, GroundFunctions.sRGBTransferEOTF,
  GroundFunctions.stoneLayer, GroundFunctions.fleckHash, GroundFunctions.flecks,
  GroundFunctions.accessMaterial, GroundFunctions.deckBasis, GroundFunctions.deckPaint,
  GroundFunctions.castConcrete, GroundFunctions.shellGrit, GroundFunctions.saltLight,
  GroundFunctions.scanGrainOutcrop, GroundFunctions.tasmanSand, ShorefinishFunctions.shoreFinish2,
  GroundFunctions.cutHeight, GroundFunctions.shortLeaves, GroundFunctions.vergeEye,
  GroundFunctions.cutPigment, GroundFunctions.lawnCycle, GroundFunctions.turfSurface,
  GroundFunctions.cutEdge, LightFunctions.wornBinder, GroundFunctions.binderGainRoadbed,
  GroundFunctions.weatheredChipGroundFlat, GroundtextureFunctions.groundTexture, GroundFrag.groundFlat
]
