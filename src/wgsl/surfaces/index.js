// Surface pipelines are chosen by the same material properties used to draw.
// Stages reference shared WGSL declarations. Only visited stages are joined.
import * as V from './vert.js'
import * as F from './frag.js'

export const surfaces={
  "basic":{
    "both":[V.basic,F.basic],
    "both smooth":[V.basic,F.basic],
    "instanced both smooth":[V.vehicleShadow,F.basic],
    "smooth":[V.basic,F.basic],
    "tinted both smooth":[V.vehicleShadowTinted,F.vehicleShadow]
  },
  "basic/Arrival time display":{
    "mapped":[V.departures,F.departures]
  },
  "basic/Canopy and aisle lamps":{
    "colour smooth":[V.basicArchLantern,F.archLantern]
  },
  "basic/LED lane control":{
    "smooth":[V.basic,F.bridgeRedSignal]
  },
  "basic/Recessed road lights":{
    "colour smooth":[V.basicArchLantern,F.galleryLamp]
  },
  "basic/Station luminaire":{
    "colour both smooth":[V.basicArchLantern,F.stationLight]
  },
  "basic/Tunnel wall panels and lamp carriers":{
    "colour both smooth":[V.tunnelLiner,F.tunnelLiner]
  },
  "depth":{
    "alpha cutout both smooth":[V.marinaCollarDepth,F.marinaCollarDepth],
    "back smooth":[V.depth,F.depth],
    "both smooth":[V.depth,F.depth],
    "mapped back smooth":[V.depthBark,F.depthBark],
    "mapped both smooth":[V.depthBark,F.depthBark],
    "mapped cutout back smooth":[V.depthBark,F.depthCutout],
    "mapped cutout both smooth":[V.depthBark,F.depthCutout],
    "tinted both smooth":[V.lampDepth,F.depth],
    "tinted mapped cutout both smooth":[V.lampDepthTinted,F.depthCutout]
  },
  "depth/Auckland plant depth branch":{
    "tinted mapped cutout both smooth":[V.treeBushDepth,F.depthTreeBush]
  },
  "depth/Auckland plant depth branch seasonal":{
    "tinted mapped cutout both smooth":[V.treeCrown0Depth,F.depthTreeBush]
  },
  "depth/Auckland plant depth branch seasonal mature":{
    "tinted mapped cutout both smooth":[V.treePlane0Depth,F.depthTreeBush]
  },
  "depth/Auckland plant depth frond":{
    "tinted both smooth":[V.depthTreeSilver0,F.depthTreeBlade],
    "tinted mapped cutout both smooth":[V.depthTreeGarden1,F.depthTreeBush]
  },
  "depth/Auckland plant depth frond flowering":{
    "tinted both smooth":[V.treeBloom0Depth,F.depthTreeBlade]
  },
  "depth/Auckland plant depth frond garden":{
    "tinted both smooth":[V.depthTreeFlax0,F.depthTreeFlax0]
  },
  "depth/Auckland plant depth frond seasonal":{
    "tinted mapped cutout both smooth":[V.treeCrown1Depth,F.depthTreeBush]
  },
  "depth/Auckland plant depth frond seasonal mature":{
    "tinted mapped cutout both smooth":[V.treePlane1Depth,F.depthTreeBush]
  },
  "depth/Auckland plant depth needle":{
    "tinted mapped cutout both smooth":[V.treeNeedles0Depth,F.depthTreeBush]
  },
  "depth/Auckland plant depth pinna":{
    "tinted both smooth":[V.depthTreeSilver0,F.treeSilver0Depth]
  },
  "depth/Auckland plant depth stem":{
    "tinted mapped both smooth":[V.depthTinted,F.depthTinted]
  },
  "depth/Auckland plant depth stem mature":{
    "tinted mapped both smooth":[V.treeWoodPlane0Depth,F.depthTinted]
  },
  "depth/Auckland plant depth stone":{
    "tinted mapped both smooth":[V.treeWoodStone0Depth,F.depthTinted]
  },
  "depth/Auckland plant depth tip":{
    "tinted both smooth":[V.treeSpinesDepth,F.depthTreeBlade]
  },
  "depth/Auckland plant depth tip seasonal":{
    "tinted both smooth":[V.treeBladeDepth,F.depthTreeBlade]
  },
  "depth/Auckland plant depth tip seasonal mature":{
    "tinted cutout both smooth":[V.treeLaminaDepthLow,F.treeLaminaDepthLow],
    "tinted mapped cutout both smooth":[V.treeLaminaDepth,F.treeLaminaDepth]
  },
  "lambert/Auckland daylight":{
    "colour back transparent sky256 smooth":[V.surfaceBack,F.marinaPierPrint],
    "colour back transparent sky512 smooth":[V.surfaceBack,F.marinaPierPrintUltra],
    "colour both sky256 smooth":[V.surface,F.lambert],
    "colour both sky512 smooth":[V.surface,F.lambertUltra],
    "colour mapped both sky256 smooth":[V.surfaceRock,F.pierFace],
    "colour mapped both sky512 smooth":[V.surfaceRock,F.pierFaceUltra],
    "colour mapped normals sky256 smooth":[V.earth,F.earth],
    "colour mapped normals sky512 smooth":[V.earth,F.earthUltra],
    "colour mapped sky256 smooth":[V.surfaceRock,F.rock],
    "colour mapped sky512 smooth":[V.surfaceRock,F.rockUltra],
    "colour sky256 smooth":[V.surface,F.detail],
    "colour sky512 smooth":[V.surface,F.detailUltra],
    "colour transparent sky256 smooth":[V.surface,F.marinaPierPrint],
    "colour transparent sky512 smooth":[V.surface,F.marinaPierPrintUltra],
    "mapped cutout sky256 smooth":[V.marinaFerryType,F.marinaFerryType],
    "mapped cutout sky512 smooth":[V.marinaFerryType,F.marinaFerryTypeUltra]
  },
  "lambert/Auckland daylight Acrylic display cards":{
    "colour mapped sky256 smooth":[V.surfaceRock,F.archPrint],
    "colour mapped sky512 smooth":[V.surfaceRock,F.archPrintUltra]
  },
  "lambert/Auckland daylight Air handling equipment":{
    "colour sky256 smooth":[V.ventilation,F.ventilation],
    "colour sky512 smooth":[V.ventilation,F.ventilationUltra]
  },
  "lambert/Auckland daylight Auckland air cushions":{
    "colour both transparent sky256 smooth":[V.edenFilm,F.edenFilm],
    "colour both transparent sky512 smooth":[V.edenFilm,F.edenFilmUltra]
  },
  "lambert/Auckland daylight Auckland bays and shopfronts wet glazing urbanGlass":{
    "colour both sky256 smooth":[V.urbanGlass,F.urbanGlass],
    "colour both sky512 smooth":[V.urbanGlass,F.urbanGlassUltra]
  },
  "lambert/Auckland daylight Auckland concrete and bluestone kerbs lamp shaft rain 0.375":{
    "colour mapped normals both sky256 smooth":[V.kerb,F.kerb],
    "colour mapped normals both sky512 smooth":[V.kerb,F.kerbUltra]
  },
  "lambert/Auckland daylight Auckland cord nets and chain wire":{
    "colour both transparent sky256 smooth":[V.twine,F.twine],
    "colour both transparent sky512 smooth":[V.twine,F.twineUltra]
  },
  "lambert/Auckland daylight Auckland curled litter":{
    "tinted colour both sky256 smooth":[V.plantDuff,F.plantDuff],
    "tinted colour both sky512 smooth":[V.plantDuff,F.plantDuffUltra]
  },
  "lambert/Auckland daylight Auckland domestic casements wet glazing housePane":{
    "colour sky256 smooth":[V.housePane,F.housePane],
    "colour sky512 smooth":[V.housePane,F.housePaneUltra]
  },
  "lambert/Auckland daylight Auckland forest floor":{
    "tinted colour both sky256 smooth":[V.plantChip,F.lambert],
    "tinted colour both sky512 smooth":[V.plantChip,F.lambertUltra]
  },
  "lambert/Auckland daylight Auckland litter":{
    "colour both sky256 smooth CROWN_SCATTER":[V.plantLitter,F.plantLitter],
    "colour both sky512 smooth CROWN_SCATTER":[V.plantLitter,F.plantLitterUltra]
  },
  "lambert/Auckland daylight Auckland overhead conductors":{
    "colour transparent sky256 smooth":[V.conductor,F.conductor],
    "colour transparent sky512 smooth":[V.conductor,F.conductorUltra]
  },
  "lambert/Auckland daylight Auckland parking structure":{
    "colour both sky256 smooth":[V.archParking,F.archParking],
    "colour both sky512 smooth":[V.archParking,F.archParkingUltra]
  },
  "lambert/Auckland daylight Auckland root relief":{
    "colour mapped sky256 smooth MULCH_RELIEF":[V.plantBed,F.plantBed],
    "colour mapped sky512 smooth MULCH_RELIEF":[V.plantBed,F.plantBedUltra]
  },
  "lambert/Auckland daylight Auckland root wells":{
    "colour mapped sky256 smooth":[V.plantBed,F.plantBedNoRelief]
  },
  "lambert/Auckland daylight Auckland stadium seating":{
    "colour both sky256 smooth":[V.edenFilm,F.edenSeats],
    "colour both sky512 smooth":[V.edenFilm,F.edenSeatsUltra]
  },
  "lambert/Auckland daylight Auckland vegetation bark":{
    "tinted colour mapped normals both sky256 smooth":[V.canopy,F.canopyNoRelief],
    "tinted colour mapped normals both sky256 smooth RELIEF_STEPS=9":[V.canopy,F.canopy],
    "tinted colour mapped normals both sky512 smooth":[V.canopy,F.canopyNoReliefUltra],
    "tinted colour mapped normals both sky512 smooth RELIEF_STEPS=15":[V.canopy,F.canopyUltra]
  },
  "lambert/Auckland daylight Auckland vegetation bark mature":{
    "tinted colour mapped normals both sky256 smooth":[V.treeWoodPlane0,F.canopyNoRelief],
    "tinted colour mapped normals both sky256 smooth RELIEF_STEPS=9":[V.treeWoodPlane0,F.canopy],
    "tinted colour mapped normals both sky512 smooth":[V.treeWoodPlane0,F.canopyNoReliefUltra],
    "tinted colour mapped normals both sky512 smooth RELIEF_STEPS=15":[V.treeWoodPlane0,F.canopyUltra]
  },
  "lambert/Auckland daylight Auckland vegetation blade":{
    "tinted colour both sky256 smooth CROWN_SCATTER":[V.treeBlade,F.treeBlade],
    "tinted colour both sky512 smooth CROWN_SCATTER":[V.treeBlade,F.treeBladeUltra]
  },
  "lambert/Auckland daylight Auckland vegetation blade garden texture":{
    "tinted colour both sky256 smooth CROWN_SCATTER":[V.treeBlade,F.treeBladeNoRelief]
  },
  "lambert/Auckland daylight Auckland vegetation bush core":{
    "tinted colour mapped cutout both sky256 smooth CROWN_SCATTER":[V.treeBush,F.treeBush],
    "tinted colour mapped cutout both sky512 smooth CROWN_SCATTER":[V.treeBush,F.treeBushUltra]
  },
  "lambert/Auckland daylight Auckland vegetation bushBlade":{
    "tinted colour both sky256 smooth CROWN_SCATTER":[V.treeSpines,F.treeBushBlade],
    "tinted colour both sky512 smooth CROWN_SCATTER":[V.treeSpines,F.treeBushBladeUltra]
  },
  "lambert/Auckland daylight Auckland vegetation bushBlade garden texture":{
    "tinted colour both sky256 smooth CROWN_SCATTER":[V.treeSpines,F.treeBushBladeNoRelief]
  },
  "lambert/Auckland daylight Auckland vegetation crown":{
    "tinted colour mapped cutout both sky256 smooth CROWN_SCATTER":[V.treeCrown1,F.treeCrown1],
    "tinted colour mapped cutout both sky512 smooth CROWN_SCATTER":[V.treeCrown1,F.treeCrown1Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation crown core":{
    "tinted colour mapped cutout both sky256 smooth CROWN_SCATTER":[V.treeCrown0,F.treeCrown1],
    "tinted colour mapped cutout both sky512 smooth CROWN_SCATTER":[V.treeCrown0,F.treeCrown1Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation flower":{
    "tinted colour both sky256 smooth CROWN_SCATTER":[V.treeBloom0,F.treeBloom0],
    "tinted colour both sky512 smooth CROWN_SCATTER":[V.treeBloom0,F.treeBloom0Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation frond":{
    "tinted colour both sky256 smooth CROWN_SCATTER":[V.treeFlaxPalm0,F.treeFlaxPalm0],
    "tinted colour both sky512 smooth CROWN_SCATTER":[V.treeFlaxPalm0,F.treeFlaxPalm0Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation garden":{
    "tinted colour mapped cutout both sky256 smooth CROWN_SCATTER":[V.canopyTreeGarden1,F.canopyTinted],
    "tinted colour mapped cutout both sky512 smooth CROWN_SCATTER":[V.canopyTreeGarden1,F.canopyTintedUltra]
  },
  "lambert/Auckland daylight Auckland vegetation garden core":{
    "tinted colour mapped cutout both sky256 smooth CROWN_SCATTER":[V.treeBush,F.canopyTinted],
    "tinted colour mapped cutout both sky512 smooth CROWN_SCATTER":[V.treeBush,F.canopyTintedUltra]
  },
  "lambert/Auckland daylight Auckland vegetation lamina mature":{
    "tinted colour mapped cutout both sky256 smooth CROWN_SCATTER":[V.treeLamina,F.treeLamina],
    "tinted colour mapped cutout both sky512 smooth CROWN_SCATTER":[V.treeLamina,F.treeLaminaUltra]
  },
  "lambert/Auckland daylight Auckland vegetation lamina mature garden texture":{
    "tinted colour cutout both sky256 smooth CROWN_SCATTER":[V.treeLaminaNoRelief,F.treeLaminaNoRelief]
  },
  "lambert/Auckland daylight Auckland vegetation manawa":{
    "tinted colour mapped cutout both sky256 smooth CROWN_SCATTER":[V.canopyTreeGarden1,F.treeManawa1],
    "tinted colour mapped cutout both sky512 smooth CROWN_SCATTER":[V.canopyTreeGarden1,F.treeManawa1Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation manawa core":{
    "tinted colour mapped cutout both sky256 smooth CROWN_SCATTER":[V.treeBush,F.treeManawa1],
    "tinted colour mapped cutout both sky512 smooth CROWN_SCATTER":[V.treeBush,F.treeManawa1Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation needle":{
    "tinted colour mapped cutout both sky256 smooth CROWN_SCATTER":[V.canopyTreeGarden1,F.treeNeedles1],
    "tinted colour mapped cutout both sky512 smooth CROWN_SCATTER":[V.canopyTreeGarden1,F.treeNeedles1Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation needle core":{
    "tinted colour mapped cutout both sky256 smooth CROWN_SCATTER":[V.treeNeedles0,F.treeNeedles1],
    "tinted colour mapped cutout both sky512 smooth CROWN_SCATTER":[V.treeNeedles0,F.treeNeedles1Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation palmWood":{
    "tinted colour mapped normals both sky256 smooth":[V.treeWoodPalm0,F.treeWoodPalm0],
    "tinted colour mapped normals both sky512 smooth":[V.treeWoodPalm0,F.treeWoodPalm0Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation plane mature":{
    "tinted colour mapped cutout both sky256 smooth CROWN_SCATTER":[V.treePlane1,F.treePlane1],
    "tinted colour mapped cutout both sky512 smooth CROWN_SCATTER":[V.treePlane1,F.treePlane1Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation plane mature core":{
    "tinted colour mapped cutout both sky256 smooth CROWN_SCATTER":[V.treePlane0,F.treePlane1],
    "tinted colour mapped cutout both sky512 smooth CROWN_SCATTER":[V.treePlane0,F.treePlane1Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation silver":{
    "tinted colour both sky256 smooth CROWN_SCATTER":[V.treeSilver0,F.treeSilver0],
    "tinted colour both sky512 smooth CROWN_SCATTER":[V.treeSilver0,F.treeSilver0Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation spines":{
    "tinted colour both sky256 smooth CROWN_SCATTER":[V.treeSpines,F.treeSpines],
    "tinted colour both sky512 smooth CROWN_SCATTER":[V.treeSpines,F.treeSpinesUltra]
  },
  "lambert/Auckland daylight Auckland vegetation stone":{
    "tinted colour mapped normals both sky256 smooth":[V.treeWoodStone0,F.treeWoodStone0],
    "tinted colour mapped normals both sky512 smooth":[V.treeWoodStone0,F.treeWoodStone0Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation strap":{
    "tinted colour both sky256 smooth CROWN_SCATTER":[V.canopyTinted,F.canopyTreeFlax0],
    "tinted colour both sky512 smooth CROWN_SCATTER":[V.canopyTinted,F.canopyTreeFlax0Ultra]
  },
  "lambert/Auckland daylight Auckland vegetation strap tissue":{
    "tinted colour both sky256 smooth CROWN_SCATTER":[V.canopyTinted,F.gardenTissue],
    "tinted colour both sky512 smooth CROWN_SCATTER":[V.canopyTinted,F.gardenTissueUltra]
  },
  "lambert/Auckland daylight Auckland verge grass":{
    "tinted colour both sky256 smooth CROWN_SCATTER":[V.plantGrass,F.plantGrass],
    "tinted colour both sky512 smooth CROWN_SCATTER":[V.plantGrass,F.plantGrassUltra]
  },
  "lambert/Auckland daylight Bridge flags":{
    "mapped both sky256 smooth":[V.quayEnsign,F.quayEnsign],
    "mapped both sky512 smooth":[V.quayEnsign,F.quayEnsignUltra]
  },
  "lambert/Auckland daylight Bridge flags crossing coating":{
    "mapped both sky256 smooth CROSSING_ROAD":[V.bridgePennant,F.bridgePennant],
    "mapped both sky512 smooth CROSSING_ROAD":[V.bridgePennant,F.bridgePennantUltra]
  },
  "lambert/Auckland daylight Campbell House reception":{
    "colour sky256 smooth":[V.campbell,F.campbell],
    "colour sky512 smooth":[V.campbell,F.campbellUltra]
  },
  "lambert/Auckland daylight Daylight screen panels":{
    "colour mapped both sky256 smooth":[V.surfaceRock,F.galleryWall],
    "colour mapped both sky512 smooth":[V.surfaceRock,F.galleryWallUltra]
  },
  "lambert/Auckland daylight Diffused light along an indoor arcade":{
    "colour sky256 smooth":[V.archAisle,F.archAisle],
    "colour sky512 smooth":[V.archAisle,F.archAisleUltra]
  },
  "lambert/Auckland daylight Ellen Melville community room":{
    "colour sky256 smooth":[V.melville,F.melville],
    "colour sky512 smooth":[V.melville,F.melvilleUltra]
  },
  "lambert/Auckland daylight Exposed concrete wearing course":{
    "colour normals sky256 smooth":[V.archDeck,F.archDeck],
    "colour normals sky512 smooth":[V.archDeck,F.archDeckUltra]
  },
  "lambert/Auckland daylight Fallen leaves":{
    "colour both sky256 smooth CROWN_SCATTER":[V.autumnLeaf,F.autumnLeafNoRelief]
  },
  "lambert/Auckland daylight Fallen leaves with veins":{
    "colour both sky256 smooth CROWN_SCATTER":[V.autumnLeaf,F.autumnLeaf],
    "colour both sky512 smooth CROWN_SCATTER":[V.autumnLeaf,F.autumnLeafUltra]
  },
  "lambert/Auckland daylight Government House cut timber":{
    "colour sky256 smooth":[V.governmentBoards,F.governmentBoards],
    "colour sky512 smooth":[V.governmentBoards,F.governmentBoardsUltra]
  },
  "lambert/Auckland daylight Horticultural glazing wet glazing growPane":{
    "colour both sky256 smooth":[V.growPane,F.growPane],
    "colour both sky512 smooth":[V.growPane,F.growPaneUltra]
  },
  "lambert/Auckland daylight ISO freight with stencils":{
    "colour sky256 smooth":[V.marinaFreight,F.marinaFreight],
    "colour sky512 smooth":[V.marinaFreight,F.marinaFreightUltra]
  },
  "lambert/Auckland daylight John Hood Plaza":{
    "colour mapped normals sky256 smooth":[V.glennPavers,F.glennPavers],
    "colour mapped normals sky512 smooth":[V.glennPavers,F.glennPaversUltra]
  },
  "lambert/Auckland daylight Kate Edger sunshade":{
    "colour both transparent sky256 smooth":[V.libraryMesh,F.libraryMesh],
    "colour both transparent sky512 smooth":[V.libraryMesh,F.libraryMeshUltra]
  },
  "lambert/Auckland daylight Lippincott clock":{
    "colour sky256 smooth":[V.oldArtsDial,F.oldArtsDial],
    "colour sky512 smooth":[V.oldArtsDial,F.oldArtsDialUltra]
  },
  "lambert/Auckland daylight Old Arts casements":{
    "colour sky256 smooth":[V.oldArtsPane,F.oldArtsPane],
    "colour sky512 smooth":[V.oldArtsPane,F.oldArtsPaneUltra]
  },
  "lambert/Auckland daylight Old Arts limestone":{
    "colour sky256 smooth":[V.oldArtsStone,F.oldArtsStone],
    "colour sky512 smooth":[V.oldArtsStone,F.oldArtsStoneUltra]
  },
  "lambert/Auckland daylight Pedestrian bridge perforated guard":{
    "colour back transparent sky256 smooth":[V.stationMeshBack,F.stationMesh],
    "colour back transparent sky512 smooth":[V.stationMeshBack,F.stationMeshUltra],
    "colour transparent sky256 smooth":[V.stationSail,F.stationMesh],
    "colour transparent sky512 smooth":[V.stationSail,F.stationMeshUltra]
  },
  "lambert/Auckland daylight Quay Street opal clock":{
    "colour sky256 smooth":[V.ferryDial,F.ferryDial],
    "colour sky512 smooth":[V.ferryDial,F.ferryDialUltra]
  },
  "lambert/Auckland daylight Regional windows wet glazing windows":{
    "colour both sky256 smooth":[V.windows,F.windows],
    "colour both sky512 smooth":[V.windows,F.windowsUltra]
  },
  "lambert/Auckland daylight Science and Recreation occupied interiors":{
    "colour both sky256 smooth":[V.surface,F.facultyInterior],
    "colour both sky512 smooth":[V.surface,F.facultyInteriorUltra]
  },
  "lambert/Auckland daylight Symonds theatre neon":{
    "colour both sky256 smooth":[V.theatreNeon,F.theatreNeon],
    "colour both sky512 smooth":[V.theatreNeon,F.theatreNeon]
  },
  "lambert/Auckland daylight Tensioned station membrane":{
    "colour both sky256 smooth":[V.stationSail,F.stationSail],
    "colour both sky512 smooth":[V.stationSail,F.stationSailUltra]
  },
  "lambert/Auckland daylight Tidal boards":{
    "colour mapped both sky256 smooth":[V.lambertDeckWet,F.marinaBoards],
    "colour mapped both sky512 smooth":[V.lambertDeckWet,F.marinaBoardsUltra]
  },
  "lambert/Auckland daylight Tidal landing":{
    "colour mapped both sky256 smooth":[V.lambertDeckWet,F.marinaLanding],
    "colour mapped both sky512 smooth":[V.lambertDeckWet,F.marinaLandingUltra]
  },
  "lambert/Auckland daylight Tidal landing exposed deck":{
    "colour mapped both sky256 smooth":[V.lambertDeckWet,F.deckWet],
    "colour mapped both sky512 smooth":[V.lambertDeckWet,F.deckWetUltra]
  },
  "lambert/Auckland daylight Tidal point":{
    "colour both sky256 smooth":[V.marinaPointStone,F.marinaPointStone],
    "colour both sky512 smooth":[V.marinaPointStone,F.marinaPointStoneUltra]
  },
  "lambert/Auckland daylight Tidal shelf":{
    "colour mapped both sky256 smooth":[V.lambertDeckWet,F.marinaShelf],
    "colour mapped both sky512 smooth":[V.lambertDeckWet,F.marinaShelfUltra]
  },
  "lambert/Auckland daylight Tidal wall":{
    "colour mapped both sky256 smooth":[V.lambertDeckWet,F.marinaBasalt],
    "colour mapped both sky512 smooth":[V.lambertDeckWet,F.marinaBasaltUltra]
  },
  "lambert/Auckland daylight University foyer":{
    "colour both sky256 smooth":[V.libraryAisle,F.libraryAisle],
    "colour both sky512 smooth":[V.libraryAisle,F.libraryAisleUltra]
  },
  "lambert/Auckland daylight Weathered garden paling":{
    "colour sky256 smooth":[V.profile,F.paling],
    "colour sky512 smooth":[V.profile,F.palingUltra]
  },
  "lambert/Auckland daylight Wintergarden folded blades":{
    "colour both sky256 smooth":[V.winterPetal,F.winterPetal],
    "colour both sky512 smooth":[V.winterPetal,F.winterPetalUltra]
  },
  "lambert/Auckland daylight aggregate lamp curvature":{
    "colour mapped normals sky256 smooth":[V.lambert,F.aggregate],
    "colour mapped normals sky512 smooth":[V.lambert,F.aggregateUltra]
  },
  "lambert/Auckland daylight archBeacon":{
    "colour both sky256 smooth":[V.surface,F.archBeacon],
    "colour both sky512 smooth":[V.surface,F.archBeaconUltra]
  },
  "lambert/Auckland daylight archSign":{
    "colour both sky256 smooth":[V.surface,F.archSign],
    "colour both sky512 smooth":[V.surface,F.archSignUltra]
  },
  "lambert/Auckland daylight archSlate Auckland":{
    "colour both sky256 smooth":[V.archSlate,F.archSlate],
    "colour both sky512 smooth":[V.archSlate,F.archSlateUltra]
  },
  "lambert/Auckland daylight bark":{
    "colour mapped normals both sky256 smooth":[V.lambert,F.bark],
    "colour mapped normals both sky512 smooth":[V.lambert,F.barkUltra]
  },
  "lambert/Auckland daylight bush":{
    "colour mapped cutout both sky256 smooth":[V.garden,F.garden],
    "colour mapped cutout both sky512 smooth":[V.garden,F.gardenUltra]
  },
  "lambert/Auckland daylight cathedralGlass Auckland":{
    "colour both sky256 smooth":[V.archSlate,F.cathedralGlass],
    "colour both sky512 smooth":[V.archSlate,F.cathedralGlassUltra]
  },
  "lambert/Auckland daylight crossing concrete lights concrete":{
    "colour mapped both sky256 smooth CROSSING_CONCRETE":[V.bridgePierFace,F.bridgePierFace],
    "colour mapped both sky512 smooth CROSSING_CONCRETE":[V.bridgePierFace,F.bridgePierFaceUltra]
  },
  "lambert/Auckland daylight crossing steel lights steel":{
    "colour both sky256 smooth":[V.bridgeBox,F.bridgeBridgeBox],
    "colour both sky512 smooth":[V.bridgeBox,F.bridgeBridgeBoxUltra],
    "colour sky256 smooth":[V.bridgePaint,F.bridgePaint],
    "colour sky512 smooth":[V.bridgePaint,F.bridgePaintUltra]
  },
  "lambert/Auckland daylight lamp curvature":{
    "colour mapped sky256 smooth":[V.surfaceRock,F.plaster],
    "colour mapped sky512 smooth":[V.surfaceRock,F.plasterUltra],
    "colour sky256 smooth":[V.surface,F.iron],
    "colour sky512 smooth":[V.surface,F.ironUltra]
  },
  "lambert/Auckland daylight lamp curvature lights tower":{
    "colour mapped sky256 smooth":[V.towerPlaster,F.towerPlaster],
    "colour mapped sky512 smooth":[V.towerPlaster,F.towerPlasterUltra]
  },
  "lambert/Auckland daylight lawn":{
    "colour mapped normals sky256 smooth":[V.lambert,F.lawn],
    "colour mapped normals sky512 smooth":[V.lambert,F.lawnUltra]
  },
  "lambert/Auckland daylight paintWear rain 0.3125":{
    "colour sky256 smooth":[V.paint,F.stripe],
    "colour sky512 smooth":[V.paint,F.stripeUltra]
  },
  "lambert/Auckland daylight path rain 0.375":{
    "colour mapped normals sky256 smooth":[V.lambert,F.path],
    "colour mapped normals sky512 smooth":[V.lambert,F.pathUltra]
  },
  "lambert/Auckland daylight plane":{
    "colour mapped cutout both sky256 smooth":[V.plane,F.plane],
    "colour mapped cutout both sky512 smooth":[V.plane,F.planeUltra]
  },
  "lambert/Auckland daylight timber lamp curvature":{
    "colour sky256 smooth":[V.paint,F.paint],
    "colour sky512 smooth":[V.paint,F.paintUltra]
  },
  "lambert/Auckland daylight timber lamp curvature lights tower":{
    "colour sky256 smooth":[V.towerPaint,F.towerPaint],
    "colour sky512 smooth":[V.towerPaint,F.towerPaintUltra]
  },
  "phong/Auckland daylight":{
    "colour alpha cutout both sky256 smooth":[V.marinaCollar,F.marinaCollar],
    "colour alpha cutout both sky512 smooth":[V.marinaCollar,F.marinaCollarUltra],
    "colour back transparent sky256 smooth":[V.surfaceBack,F.phong],
    "colour back transparent sky512 smooth":[V.surfaceBack,F.phongUltra],
    "colour mapped cutout both transparent sky256 smooth":[V.surfaceRock,F.stationCopper],
    "colour mapped cutout both transparent sky512 smooth":[V.surfaceRock,F.stationCopperUltra],
    "colour transparent sky256 smooth":[V.surface,F.phong],
    "colour transparent sky512 smooth":[V.surface,F.phongUltra]
  },
  "phong/Auckland daylight Auckland Wintergardens rolled glass wet glazing plain":{
    "colour both transparent sky256 smooth":[V.winterGlass,F.winterGlass],
    "colour both transparent sky512 smooth":[V.winterGlass,F.winterGlassUltra]
  },
  "phong/Auckland daylight Auckland safety glazing wet glazing plain":{
    "colour back transparent sky256 smooth":[V.balustradeBack,F.balustradeBack],
    "colour back transparent sky512 smooth":[V.balustradeBack,F.balustradeBackUltra],
    "colour transparent sky256 smooth":[V.balustrade,F.balustrade],
    "colour transparent sky512 smooth":[V.balustrade,F.balustradeUltra]
  },
  "phong/Auckland daylight Fergusson straddle carriers":{
    "tinted colour both sky256 smooth":[V.marinaCarrier,F.marinaCarrier],
    "tinted colour both sky512 smooth":[V.marinaCarrier,F.marinaCarrierUltra]
  },
  "phong/Auckland daylight Hiwa stainless steel folds":{
    "colour both sky256 smooth":[V.hiwaSteel,F.hiwaSteel],
    "colour both sky512 smooth":[V.hiwaSteel,F.hiwaSteelUltra]
  },
  "phong/Auckland daylight Island ferry enamel":{
    "colour both sky256 smooth":[V.ropaxWet,F.marinaLinkPaint],
    "colour both sky512 smooth":[V.ropaxWet,F.marinaLinkPaintUltra]
  },
  "phong/Auckland daylight Island ferry enamel exposed deck":{
    "colour both sky256 smooth":[V.ropaxWet,F.ropaxWet],
    "colour both sky512 smooth":[V.ropaxWet,F.ropaxWetUltra]
  },
  "phong/Auckland daylight Moored yachts":{
    "colour both sky256 smooth":[V.surface,F.marinaMarine],
    "colour both sky512 smooth":[V.surface,F.marinaMarineUltra],
    "tinted colour both sky256 smooth":[V.marinaMarine,F.marinaMarine],
    "tinted colour both sky512 smooth":[V.marinaMarine,F.marinaMarineUltra],
    "tinted colour both smooth":[V.mooringStartup,F.mooringStartup]
  },
  "phong/Auckland daylight Tinted saloon glass":{
    "colour back transparent sky256 smooth":[V.surfaceBack,F.marinaFerryGlassBeforeRain],
    "colour back transparent sky512 smooth":[V.surfaceBack,F.marinaFerryGlassBeforeRainUltra],
    "colour transparent sky256 smooth":[V.surface,F.marinaFerryGlassBeforeRain],
    "colour transparent sky512 smooth":[V.surface,F.marinaFerryGlassBeforeRainUltra]
  },
  "phong/Auckland daylight Tinted saloon glass wet glazing plain":{
    "colour back transparent sky256 smooth FERRY_GLAZING":[V.marinaPierGlassBack,F.marinaFerryGlassBack],
    "colour back transparent sky512 smooth FERRY_GLAZING":[V.marinaPierGlassBack,F.marinaFerryGlassBackUltra],
    "colour transparent sky256 smooth FERRY_GLAZING":[V.marinaPierGlass,F.marinaFerryGlass],
    "colour transparent sky512 smooth FERRY_GLAZING":[V.marinaPierGlass,F.marinaFerryGlassUltra]
  },
  "phong/Auckland daylight Tropical House basin":{
    "colour sky256 smooth":[V.winterWater,F.winterWater],
    "colour sky512 smooth":[V.winterWater,F.winterWaterUltra]
  },
  "phong/Auckland daylight University reading rooms wet glazing plain":{
    "colour both sky256 smooth":[V.libraryPane,F.libraryPane],
    "colour both sky512 smooth":[V.libraryPane,F.libraryPaneUltra]
  },
  "phong/Auckland daylight Weathered hull and pilothouse":{
    "colour both sky256 smooth":[V.marinaShipPlate,F.marinaShipPlate],
    "colour both sky512 smooth":[V.marinaShipPlate,F.marinaShipPlateUltra]
  },
  "phong/Auckland daylight glennPane wet glazing glennPane":{
    "colour both sky256 smooth":[V.glennPane,F.glennPane],
    "colour both sky512 smooth":[V.glennPane,F.glennPaneUltra]
  },
  "phong/Auckland daylight glennScreen wet glazing plain":{
    "colour back transparent sky256 smooth":[V.glennScreenBack,F.glennScreenBack],
    "colour back transparent sky512 smooth":[V.glennScreenBack,F.glennScreenBackUltra],
    "colour transparent sky256 smooth":[V.glennPane,F.glennScreen],
    "colour transparent sky512 smooth":[V.glennPane,F.glennScreenUltra]
  },
  "phong/Auckland daylight wet glazing plain":{
    "back transparent sky256 smooth":[V.screenGlassBack,F.screenGlassBack],
    "back transparent sky512 smooth":[V.screenGlassBack,F.screenGlassBackUltra],
    "colour back transparent sky256 smooth":[V.marinaPierGlassBack,F.marinaPierGlassBack],
    "colour back transparent sky512 smooth":[V.marinaPierGlassBack,F.marinaPierGlassBackUltra],
    "colour transparent sky256 smooth":[V.marinaPierGlass,F.marinaPierGlass],
    "colour transparent sky512 smooth":[V.marinaPierGlass,F.marinaPierGlassUltra],
    "transparent sky256 smooth":[V.screenGlass,F.screenGlass],
    "transparent sky512 smooth":[V.screenGlass,F.screenGlassUltra]
  },
  "physical/Auckland daylight":{
    "colour mapped cutout both sky256 smooth":[V.cityRill,F.archScreen],
    "colour mapped cutout both sky512 smooth":[V.cityRill,F.archScreenUltra],
    "colour mapped normals sky256 smooth":[V.physicalResin,F.batten],
    "colour mapped normals sky512 smooth":[V.physicalResin,F.battenUltra],
    "colour sky256 smooth":[V.physical,F.airportAlloy],
    "colour sky512 smooth":[V.physical,F.airportAlloyUltra],
    "mapped cutout both sky256 smooth":[V.asbVeil,F.asbVeil],
    "mapped cutout both sky512 smooth":[V.asbVeil,F.asbVeilUltra],
    "mapped cutout emission sky256 smooth":[V.signVinyl,F.signVinyl],
    "mapped cutout emission sky512 smooth":[V.signVinyl,F.signVinylUltra],
    "mapped cutout sky256 smooth":[V.asbVeil,F.stationMark],
    "mapped cutout sky512 smooth":[V.asbVeil,F.stationMarkUltra]
  },
  "physical/Auckland daylight Auckland Airport curtain wall wet glazing plain":{
    "colour both transparent sky256 smooth":[V.airportPane,F.airportPane],
    "colour both transparent sky512 smooth":[V.airportPane,F.airportPaneUltra]
  },
  "physical/Auckland daylight Auckland Transport Hub":{
    "colour both sky256 smooth":[V.airportScreen,F.airportScreen],
    "colour both sky512 smooth":[V.airportScreen,F.airportScreenUltra]
  },
  "physical/Auckland daylight Auckland ashlar rain 0.375":{
    "colour mapped normals sky256 smooth":[V.physicalResin,F.ashlar],
    "colour mapped normals sky512 smooth":[V.physicalResin,F.ashlarUltra]
  },
  "physical/Auckland daylight Auckland basalt masonry rain 0.375":{
    "colour mapped normals sky256 smooth":[V.physicalResin,F.basaltWall],
    "colour mapped normals sky512 smooth":[V.physicalResin,F.basaltWallUltra]
  },
  "physical/Auckland daylight Auckland clay veneer":{
    "colour mapped bump sky256 smooth":[V.veneer,F.homeBrick],
    "colour mapped bump sky512 smooth":[V.veneer,F.homeBrickUltra]
  },
  "physical/Auckland daylight Auckland concrete masonry":{
    "colour mapped bump sky256 smooth":[V.homeBrick,F.archBlock],
    "colour mapped bump sky512 smooth":[V.homeBrick,F.archBlockUltra]
  },
  "physical/Auckland daylight Auckland entrance finishes":{
    "colour sky256 smooth":[V.joinery,F.joinery],
    "colour sky512 smooth":[V.joinery,F.joineryUltra]
  },
  "physical/Auckland daylight Auckland metric brick bond":{
    "colour mapped bump both sky256 smooth":[V.archBrick,F.archBrick],
    "colour mapped bump both sky512 smooth":[V.archBrick,F.archBrickUltra]
  },
  "physical/Auckland daylight Auckland outcrops":{
    "colour both sky256 smooth":[V.outcrop,F.outcropNoRelief],
    "colour both sky256 smooth RELIEF_STEPS=9":[V.outcrop,F.outcrop],
    "colour both sky512 smooth":[V.outcrop,F.outcropNoReliefUltra],
    "colour both sky512 smooth RELIEF_STEPS=15":[V.outcrop,F.outcropUltra]
  },
  "physical/Auckland daylight Auckland roads":{
    "mapped sky256 smooth":[V.groundFlat,F.groundFlatNoRelief],
    "mapped sky256 smooth NEAR_COAST RELIEF_STEPS=9 RIDGE_EDGE":[V.groundEdge,F.groundEdge],
    "mapped sky256 smooth NEAR_COAST RELIEF_STEPS=9 RIDGE_EDGE RIDGE_MORPH":[V.groundMorph,F.groundEdge],
    "mapped sky256 smooth NEAR_COAST RIDGE_EDGE":[V.groundEdge,F.groundEdgeNoRelief],
    "mapped sky256 smooth NEAR_COAST RIDGE_EDGE RIDGE_MORPH":[V.groundMorph,F.groundEdgeNoRelief],
    "mapped sky256 smooth RELIEF_STEPS=9":[V.groundFlat,F.groundFlat],
    "mapped sky512 smooth":[V.groundFlat,F.groundFlatNoReliefUltra],
    "mapped sky512 smooth NEAR_COAST RELIEF_STEPS=15 RIDGE_EDGE":[V.groundEdge,F.groundEdgeUltra],
    "mapped sky512 smooth NEAR_COAST RELIEF_STEPS=15 RIDGE_EDGE RIDGE_MORPH":[V.groundMorph,F.groundEdgeUltra],
    "mapped sky512 smooth NEAR_COAST RIDGE_EDGE":[V.groundEdge,F.groundEdgeNoReliefUltra],
    "mapped sky512 smooth NEAR_COAST RIDGE_EDGE RIDGE_MORPH":[V.groundMorph,F.groundEdgeNoReliefUltra],
    "mapped sky512 smooth RELIEF_STEPS=15":[V.groundFlat,F.groundFlatUltra]
  },
  "physical/Auckland daylight Auckland tactile warning tiles":{
    "colour sky256 smooth":[V.tactile,F.tactile],
    "colour sky512 smooth":[V.tactile,F.tactileUltra]
  },
  "physical/Auckland daylight Auckland vehicle finishes false":{
    "tinted mapped both sky256 smooth":[V.vehicle,F.vehicle],
    "tinted mapped both sky512 smooth":[V.vehicle,F.vehicleUltra],
    "tinted mapped both smooth":[V.vehicle,F.vehicleStartup]
  },
  "physical/Auckland daylight Auckland vehicle finishes true":{
    "tinted mapped back transparent sky256 smooth TRANSMITTING_WINDOWS":[V.windscreenBeforeRainBack,F.windscreenBeforeRainBack],
    "tinted mapped back transparent sky512 smooth TRANSMITTING_WINDOWS":[V.windscreenBeforeRainBack,F.windscreenBeforeRainBack],
    "tinted mapped transparent sky256 smooth TRANSMITTING_WINDOWS":[V.vehicle,F.windscreenBeforeRain],
    "tinted mapped transparent sky512 smooth TRANSMITTING_WINDOWS":[V.vehicle,F.windscreenBeforeRain]
  },
  "physical/Auckland daylight Auckland vehicle finishes true wet glazing plain":{
    "tinted mapped back transparent sky256 smooth TRANSMITTING_WINDOWS VEHICLE_GLAZING":[V.windscreenBack,F.windscreenBack],
    "tinted mapped back transparent sky512 smooth TRANSMITTING_WINDOWS VEHICLE_GLAZING":[V.windscreenBack,F.windscreenBack],
    "tinted mapped transparent sky256 smooth TRANSMITTING_WINDOWS VEHICLE_GLAZING":[V.windscreen,F.windscreen],
    "tinted mapped transparent sky512 smooth TRANSMITTING_WINDOWS VEHICLE_GLAZING":[V.windscreen,F.windscreen]
  },
  "physical/Auckland daylight Britomart stone":{
    "colour mapped normals sky256 smooth BRITOMART":[V.physicalMitFloor,F.britomartDeck],
    "colour mapped normals sky512 smooth BRITOMART":[V.physicalMitFloor,F.britomartDeck]
  },
  "physical/Auckland daylight Covered walks":{
    "colour normals sky256 smooth":[V.airportWalk,F.airportWalk],
    "colour normals sky512 smooth":[V.airportWalk,F.airportWalkUltra]
  },
  "physical/Auckland daylight Daylight screen chipseal":{
    "colour mapped normals both sky256 smooth":[V.physicalMotorway,F.galleryRoad],
    "colour mapped normals both sky512 smooth":[V.physicalMotorway,F.galleryRoadUltra]
  },
  "physical/Auckland daylight Harbour deck crossing coating rain 0.3125":{
    "colour mapped normals sky256 smooth CROSSING_ROAD CROSSING_TARMAC":[V.bridgeBridgeSurf,F.bridgeBridgeSurf],
    "colour mapped normals sky512 smooth CROSSING_ROAD CROSSING_TARMAC":[V.bridgeBridgeSurf,F.bridgeBridgeSurfUltra]
  },
  "physical/Auckland daylight Inside platform":{
    "colour mapped normals sky256 smooth":[V.physicalMitFloor,F.subwayDeck],
    "colour mapped normals sky512 smooth":[V.physicalMitFloor,F.subwayDeck]
  },
  "physical/Auckland daylight Interior joinery":{
    "colour sky256 smooth":[V.airportClad,F.airportInside],
    "colour sky512 smooth":[V.airportClad,F.airportInsideUltra]
  },
  "physical/Auckland daylight Lined station":{
    "colour mapped normals both sky256 smooth":[V.physicalResin,F.stationStone],
    "colour mapped normals both sky512 smooth":[V.physicalResin,F.stationStoneUltra]
  },
  "physical/Auckland daylight Lit retail lettering":{
    "mapped cutout emission sky256 smooth":[V.signShop,F.signShop],
    "mapped cutout emission sky512 smooth":[V.signShop,F.signShopUltra]
  },
  "physical/Auckland daylight Local bridge asphalt rain 0.3125":{
    "colour mapped normals sky256 smooth":[V.bridgeRoad,F.bridgeRoadNoRelief],
    "colour mapped normals sky256 smooth RELIEF_STEPS=9":[V.bridgeRoad,F.bridgeRoad],
    "colour mapped normals sky512 smooth":[V.bridgeRoad,F.bridgeRoadNoReliefUltra],
    "colour mapped normals sky512 smooth RELIEF_STEPS=15":[V.bridgeRoad,F.bridgeRoadUltra]
  },
  "physical/Auckland daylight MIT perforated panels":{
    "colour both sky256 smooth":[V.stationLining,F.stationLining],
    "colour both sky512 smooth":[V.stationLining,F.stationLiningUltra]
  },
  "physical/Auckland daylight MIT stone":{
    "colour mapped normals sky256 smooth MANUKAU":[V.physicalMitFloor,F.mitFloor],
    "colour mapped normals sky512 smooth MANUKAU":[V.physicalMitFloor,F.mitFloor]
  },
  "physical/Auckland daylight Manukau pavers":{
    "colour mapped normals sky256 smooth STATION_PAVERS":[V.physicalMitFloor,F.stationPavers],
    "colour mapped normals sky512 smooth STATION_PAVERS":[V.physicalMitFloor,F.stationPaversUltra]
  },
  "physical/Auckland daylight Maungawhau basalt water curtain":{
    "colour mapped normals sky256 smooth":[V.physicalResin,F.stationCascade],
    "colour mapped normals sky512 smooth":[V.physicalResin,F.stationCascadeUltra]
  },
  "physical/Auckland daylight Motorway chipseal rain 0.3125":{
    "colour mapped normals both sky256 smooth":[V.physicalMotorway,F.motorway],
    "colour mapped normals both sky512 smooth":[V.physicalMotorway,F.motorwayUltra]
  },
  "physical/Auckland daylight Motorway under tunnel lighting":{
    "colour mapped normals both sky256 smooth":[V.physicalMotorway,F.tunnelRoad],
    "colour mapped normals both sky512 smooth":[V.physicalMotorway,F.tunnelRoad]
  },
  "physical/Auckland daylight Mount Albert bridge glass":{
    "colour both transparent sky256 smooth":[V.stationFrit,F.stationFrit],
    "colour both transparent sky512 smooth":[V.stationFrit,F.stationFritUltra]
  },
  "physical/Auckland daylight NZ interlocking tiles rain 0.5":{
    "colour mapped normals both sky256 smooth":[V.panTiles,F.panTiles],
    "colour mapped normals both sky512 smooth":[V.panTiles,F.panTilesUltra]
  },
  "physical/Auckland daylight NZ long-run rain 0.4375":{
    "colour mapped normals both sky256 smooth":[V.archIron,F.archIron],
    "colour mapped normals both sky512 smooth":[V.archIron,F.archIronUltra]
  },
  "physical/Auckland daylight Outdoor pool":{
    "colour mapped sky256 smooth":[V.cityPool,F.cityPool],
    "colour mapped sky512 smooth":[V.cityPool,F.cityPoolUltra]
  },
  "physical/Auckland daylight Panmure basalt flags":{
    "colour mapped normals sky256 smooth":[V.physicalMitFloor,F.stationBasalt],
    "colour mapped normals sky512 smooth":[V.physicalMitFloor,F.stationBasaltUltra]
  },
  "physical/Auckland daylight Passenger hall paving":{
    "colour sky256 smooth":[V.airportClad,F.airportFloor],
    "colour sky512 smooth":[V.airportClad,F.airportFloorUltra]
  },
  "physical/Auckland daylight Pivoted street mirror":{
    "colour both sky256 smooth":[V.streetMirror,F.streetMirror],
    "colour both sky512 smooth":[V.streetMirror,F.streetMirrorUltra]
  },
  "physical/Auckland daylight Platform asphalt":{
    "colour mapped normals sky256 smooth":[V.physicalMitFloor,F.stationDeck],
    "colour mapped normals sky512 smooth":[V.physicalMitFloor,F.stationDeckUltra]
  },
  "physical/Auckland daylight Porters Avenue aluminium guard":{
    "colour both transparent sky256 smooth":[V.portersScreen,F.portersScreen],
    "colour both transparent sky512 smooth":[V.portersScreen,F.portersScreenUltra]
  },
  "physical/Auckland daylight Precast station approaches":{
    "colour mapped sky256 smooth":[V.stationCast,F.stationCast],
    "colour mapped sky512 smooth":[V.stationCast,F.stationCastUltra]
  },
  "physical/Auckland daylight Shallow civic rill":{
    "colour mapped both sky256 smooth":[V.cityRill,F.cityRill],
    "colour mapped both sky512 smooth":[V.cityRill,F.cityRillUltra]
  },
  "physical/Auckland daylight Silo Park court rain 0.375":{
    "colour mapped normals both sky256 smooth":[V.court,F.court],
    "colour mapped normals both sky512 smooth":[V.court,F.courtUltra]
  },
  "physical/Auckland daylight Small-format civic mosaic":{
    "colour mapped bump both sky256 smooth":[V.homeBrick,F.civicMosaic],
    "colour mapped bump both sky512 smooth":[V.homeBrick,F.civicMosaicUltra]
  },
  "physical/Auckland daylight Station and retail signs":{
    "mapped cutout emission sky256 smooth":[V.signShop,F.signBacklit],
    "mapped cutout emission sky512 smooth":[V.signShop,F.signBacklitUltra]
  },
  "physical/Auckland daylight Station approach bricks":{
    "colour mapped normals sky256 smooth":[V.physicalMitFloor,F.stationBrick],
    "colour mapped normals sky512 smooth":[V.physicalMitFloor,F.stationBrickUltra]
  },
  "physical/Auckland daylight Station hall":{
    "colour both sky256 smooth":[V.physical,F.stationInside],
    "colour both sky512 smooth":[V.physical,F.stationInsideUltra]
  },
  "physical/Auckland daylight Station timber slats":{
    "colour both sky256 smooth":[V.stationLining,F.stationTimber],
    "colour both sky512 smooth":[V.stationLining,F.stationTimberUltra]
  },
  "physical/Auckland daylight Station windscreens wet glazing plain":{
    "colour both transparent sky256 smooth":[V.stationGlass,F.stationGlass],
    "colour both transparent sky512 smooth":[V.stationGlass,F.stationGlassUltra]
  },
  "physical/Auckland daylight Terminal approach slabs":{
    "colour normals sky256 smooth":[V.airportWalk,F.airportPavers],
    "colour normals sky512 smooth":[V.airportWalk,F.airportPaversUltra]
  },
  "physical/Auckland daylight Terminal rainscreen":{
    "colour both sky256 smooth":[V.airportClad,F.airportClad],
    "colour both sky512 smooth":[V.airportClad,F.airportCladUltra]
  },
  "physical/Auckland daylight Tidal boards rain 0.375":{
    "colour both sky256 smooth":[V.tihiMesh,F.lookoutDeck],
    "colour both sky512 smooth":[V.tihiMesh,F.lookoutDeckUltra]
  },
  "physical/Auckland daylight Tidal footing":{
    "colour mapped normals both sky256 smooth":[V.tidalConcrete,F.tidalConcrete],
    "colour mapped normals both sky512 smooth":[V.tidalConcrete,F.tidalConcreteUltra]
  },
  "physical/Auckland daylight Tidal grating rain 0.375":{
    "colour both sky256 smooth":[V.tihiMesh,F.tihiMesh],
    "colour both sky512 smooth":[V.tihiMesh,F.tihiMeshUltra]
  },
  "physical/Auckland daylight Tidal tonka rain 0.375":{
    "colour both sky256 smooth":[V.tihiMesh,F.tihiDeck],
    "colour both sky512 smooth":[V.tihiMesh,F.tihiDeckUltra]
  },
  "physical/Auckland daylight clapboards":{
    "colour mapped normals both sky256 smooth":[V.road,F.siding],
    "colour mapped normals both sky512 smooth":[V.road,F.sidingUltra]
  },
  "physical/Auckland daylight corrugatedIron rain 0.4375":{
    "colour mapped normals both sky256 smooth":[V.road,F.roof],
    "colour mapped normals both sky512 smooth":[V.road,F.roofUltra]
  },
  "physical/Auckland daylight crossing coating":{
    "colour mapped cutout sky256 smooth CROSSING_ROAD":[V.bridgeBridgeGuide,F.bridgeBridgeGuide],
    "colour mapped cutout sky512 smooth CROSSING_ROAD":[V.bridgeBridgeGuide,F.bridgeBridgeGuideUltra],
    "mapped cutout coverage both transparent sky256 smooth CROSSING_ROAD":[V.bridgeBridgeWire,F.bridgeBridgeWire],
    "mapped cutout coverage both transparent sky512 smooth CROSSING_ROAD":[V.bridgeBridgeWire,F.bridgeBridgeWireUltra]
  },
  "physical/Auckland daylight grain bin lamp curvature":{
    "colour sky256 smooth":[V.profile,F.binSheet],
    "colour sky512 smooth":[V.profile,F.binSheetUltra]
  },
  "physical/Auckland daylight house wet glazing plain":{
    "colour sky256 smooth":[V.glass,F.glass],
    "colour sky512 smooth":[V.glass,F.glassUltra]
  },
  "physical/Auckland daylight lamp curvature":{
    "colour both sky256 smooth":[V.physical,F.lookoutRail],
    "colour both sky512 smooth":[V.physical,F.lookoutRailUltra],
    "colour sky256 smooth":[V.physical,F.metal],
    "colour sky512 smooth":[V.physical,F.metalUltra]
  },
  "physical/Auckland daylight lamp curvature lights tower":{
    "colour sky256 smooth":[V.towerMetal,F.towerMetal],
    "colour sky512 smooth":[V.towerMetal,F.towerMetalUltra]
  },
  "physical/Auckland daylight rail finish":{
    "instanced colour both sky256 smooth":[V.trainBody,F.trainBody],
    "instanced colour both sky512 smooth":[V.trainBody,F.trainBodyUltra]
  },
  "physical/Auckland daylight rail glazing":{
    "instanced colour back transparent sky256 smooth TRAIN_GLAZING":[V.coachPaneBeforeRainBack,F.coachPaneBeforeRainBack],
    "instanced colour back transparent sky512 smooth TRAIN_GLAZING":[V.coachPaneBeforeRainBack,F.coachPaneBeforeRainBack],
    "instanced colour transparent sky256 smooth TRAIN_GLAZING":[V.coachPaneBeforeRain,F.coachPaneBeforeRain],
    "instanced colour transparent sky512 smooth TRAIN_GLAZING":[V.coachPaneBeforeRain,F.coachPaneBeforeRain]
  },
  "physical/Auckland daylight rail glazing wet glazing coachPane":{
    "instanced colour back transparent sky256 smooth TRAIN_GLAZING":[V.coachPaneBack,F.coachPaneBack],
    "instanced colour back transparent sky512 smooth TRAIN_GLAZING":[V.coachPaneBack,F.coachPaneBack],
    "instanced colour transparent sky256 smooth TRAIN_GLAZING":[V.coachPane,F.coachPane],
    "instanced colour transparent sky512 smooth TRAIN_GLAZING":[V.coachPane,F.coachPane]
  },
  "physical/Auckland daylight rain 0.3125":{
    "colour mapped normals both sky256 smooth":[V.physicalResin,F.resin],
    "colour mapped normals both sky512 smooth":[V.physicalResin,F.resinUltra]
  },
  "physical/Auckland daylight road rain 0.3125":{
    "colour mapped normals sky256 smooth":[V.road,F.roadNoRelief],
    "colour mapped normals sky256 smooth RELIEF_STEPS=9":[V.road,F.road],
    "colour mapped normals sky512 smooth":[V.road,F.roadNoReliefUltra],
    "colour mapped normals sky512 smooth RELIEF_STEPS=15":[V.road,F.roadUltra]
  },
  "physical/Auckland daylight wet glazing plain":{
    "colour sky256 smooth":[V.podGlass,F.podGlass],
    "colour sky512 smooth":[V.podGlass,F.podGlassUltra]
  },
  "physical/Auckland daylight wet glazing plain lights pod":{
    "colour sky256 smooth":[V.towerPodGlass,F.towerPodGlass],
    "colour sky512 smooth":[V.towerPodGlass,F.towerPodGlassUltra]
  },
}
