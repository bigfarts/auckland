export const surfaceVert=`
@group(0) @binding(0) var<uniform> scene: Scene;
`

export const surfaceFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var envMapTexture: texture_cube<f32>;
@group(1) @binding(33) var envMapSampler: sampler;
@group(1) @binding(34) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(35) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(36) var carSunMap: texture_depth_2d;
@group(1) @binding(37) var carSunSampler: sampler_comparison;
@group(1) @binding(38) var worldSunMap: texture_depth_2d;
@group(1) @binding(39) var worldSunSampler: sampler_comparison;
@group(1) @binding(40) var cityLightMap: texture_3d<f32>;
@group(1) @binding(41) var cityLightSampler: sampler;
`

export const surfaceFragFluoro=`
@group(0) @binding(1) var<uniform> scene: Scene;
`

export const physicalFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var envMapTexture: texture_cube<f32>;
@group(1) @binding(33) var envMapSampler: sampler;
@group(1) @binding(34) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(35) var dfgLUTSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const glassFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var beadMapTexture: texture_2d<f32>;
@group(1) @binding(33) var beadMapSampler: sampler;
@group(1) @binding(34) var beadProbeMap: texture_cube<f32>;
@group(1) @binding(35) var beadProbeSampler: sampler;
@group(1) @binding(36) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(37) var reflectedStreetSampler: sampler;
@group(1) @binding(38) var envMapTexture: texture_cube<f32>;
@group(1) @binding(39) var envMapSampler: sampler;
@group(1) @binding(40) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(41) var dfgLUTSampler: sampler;
@group(1) @binding(42) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(43) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(44) var carSunMap: texture_depth_2d;
@group(1) @binding(45) var carSunSampler: sampler_comparison;
@group(1) @binding(46) var worldSunMap: texture_depth_2d;
@group(1) @binding(47) var worldSunSampler: sampler_comparison;
@group(1) @binding(48) var cityLightMap: texture_3d<f32>;
@group(1) @binding(49) var cityLightSampler: sampler;
`

export const stripeFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var gritMap: texture_2d<f32>;
@group(1) @binding(33) var gritSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const surfaceFragRock=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mapMap: texture_2d<f32>;
@group(1) @binding(33) var mapSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const surfaceFragDepartures=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mapMap: texture_2d<f32>;
@group(1) @binding(33) var mapSampler: sampler;
`

export const physicalFragRoof=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mapMap: texture_2d<f32>;
@group(1) @binding(33) var mapSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(37) var dfgLUTSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(41) var normalMapSampler: sampler;
@group(1) @binding(42) var carSunMap: texture_depth_2d;
@group(1) @binding(43) var carSunSampler: sampler_comparison;
@group(1) @binding(44) var worldSunMap: texture_depth_2d;
@group(1) @binding(45) var worldSunSampler: sampler_comparison;
@group(1) @binding(46) var cityLightMap: texture_3d<f32>;
@group(1) @binding(47) var cityLightSampler: sampler;
`

export const roadFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var reliefMapTexture: texture_2d<f32>;
@group(1) @binding(33) var reliefMapSampler: sampler;
@group(1) @binding(34) var stoneGrainMap: texture_2d<f32>;
@group(1) @binding(35) var stoneGrainSampler: sampler;
@group(1) @binding(36) var fracturesMap: texture_2d<f32>;
@group(1) @binding(37) var fracturesSampler: sampler;
@group(1) @binding(38) var mapMap: texture_2d<f32>;
@group(1) @binding(39) var mapSampler: sampler;
@group(1) @binding(40) var envMapTexture: texture_cube<f32>;
@group(1) @binding(41) var envMapSampler: sampler;
@group(1) @binding(42) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(43) var dfgLUTSampler: sampler;
@group(1) @binding(44) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(45) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(46) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(47) var normalMapSampler: sampler;
@group(1) @binding(48) var carSunMap: texture_depth_2d;
@group(1) @binding(49) var carSunSampler: sampler_comparison;
@group(1) @binding(50) var worldSunMap: texture_depth_2d;
@group(1) @binding(51) var worldSunSampler: sampler_comparison;
@group(1) @binding(52) var cityLightMap: texture_3d<f32>;
@group(1) @binding(53) var cityLightSampler: sampler;
`

export const pathFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var fracturesMap: texture_2d<f32>;
@group(1) @binding(33) var fracturesSampler: sampler;
@group(1) @binding(34) var mossMap: texture_2d<f32>;
@group(1) @binding(35) var mossSampler: sampler;
@group(1) @binding(36) var mapMap: texture_2d<f32>;
@group(1) @binding(37) var mapSampler: sampler;
@group(1) @binding(38) var envMapTexture: texture_cube<f32>;
@group(1) @binding(39) var envMapSampler: sampler;
@group(1) @binding(40) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(41) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(42) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(43) var normalMapSampler: sampler;
@group(1) @binding(44) var carSunMap: texture_depth_2d;
@group(1) @binding(45) var carSunSampler: sampler_comparison;
@group(1) @binding(46) var worldSunMap: texture_depth_2d;
@group(1) @binding(47) var worldSunSampler: sampler_comparison;
@group(1) @binding(48) var cityLightMap: texture_3d<f32>;
@group(1) @binding(49) var cityLightSampler: sampler;
`

export const lambertFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mapMap: texture_2d<f32>;
@group(1) @binding(33) var mapSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(39) var normalMapSampler: sampler;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const outcropFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(34) var normalLayersMap: texture_2d_array<f32>;
@group(1) @binding(35) var normalLayersSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(39) var dfgLUTSampler: sampler;
@group(1) @binding(40) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(41) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(42) var carSunMap: texture_depth_2d;
@group(1) @binding(43) var carSunSampler: sampler_comparison;
@group(1) @binding(44) var worldSunMap: texture_depth_2d;
@group(1) @binding(45) var worldSunSampler: sampler_comparison;
@group(1) @binding(46) var cityLightMap: texture_3d<f32>;
@group(1) @binding(47) var cityLightSampler: sampler;
`

export const basaltWallFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mapMap: texture_2d<f32>;
@group(1) @binding(33) var mapSampler: sampler;
@group(1) @binding(34) var lichenMap: texture_2d<f32>;
@group(1) @binding(35) var lichenSampler: sampler;
@group(1) @binding(36) var vesiclesMap: texture_2d<f32>;
@group(1) @binding(37) var vesiclesSampler: sampler;
@group(1) @binding(38) var envMapTexture: texture_cube<f32>;
@group(1) @binding(39) var envMapSampler: sampler;
@group(1) @binding(40) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(41) var dfgLUTSampler: sampler;
@group(1) @binding(42) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(43) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(44) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(45) var normalMapSampler: sampler;
@group(1) @binding(46) var carSunMap: texture_depth_2d;
@group(1) @binding(47) var carSunSampler: sampler_comparison;
@group(1) @binding(48) var worldSunMap: texture_depth_2d;
@group(1) @binding(49) var worldSunSampler: sampler_comparison;
@group(1) @binding(50) var cityLightMap: texture_3d<f32>;
@group(1) @binding(51) var cityLightSampler: sampler;
`

export const plantBedFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mulchMap: texture_2d<f32>;
@group(1) @binding(33) var mulchSampler: sampler;
@group(1) @binding(34) var bedTurfMap: texture_2d<f32>;
@group(1) @binding(35) var bedTurfSampler: sampler;
@group(1) @binding(36) var rootMaskMap: texture_2d<f32>;
@group(1) @binding(37) var rootMaskSampler: sampler;
@group(1) @binding(38) var mapMap: texture_2d<f32>;
@group(1) @binding(39) var mapSampler: sampler;
@group(1) @binding(40) var envMapTexture: texture_cube<f32>;
@group(1) @binding(41) var envMapSampler: sampler;
@group(1) @binding(42) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(43) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(44) var carSunMap: texture_depth_2d;
@group(1) @binding(45) var carSunSampler: sampler_comparison;
@group(1) @binding(46) var worldSunMap: texture_depth_2d;
@group(1) @binding(47) var worldSunSampler: sampler_comparison;
@group(1) @binding(48) var cityLightMap: texture_3d<f32>;
@group(1) @binding(49) var cityLightSampler: sampler;
`

export const autumnLeafFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var leafAtlasMap: texture_2d<f32>;
@group(1) @binding(33) var leafAtlasSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const plantGrassFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var lawnColourMap: texture_2d<f32>;
@group(1) @binding(33) var lawnColourSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
@group(1) @binding(44) var rootMaskMap: texture_2d<f32>;
@group(1) @binding(45) var rootMaskSampler: sampler;
`

export const winterGlassFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var beadMapTexture: texture_2d<f32>;
@group(1) @binding(33) var beadMapSampler: sampler;
@group(1) @binding(34) var beadProbeMap: texture_cube<f32>;
@group(1) @binding(35) var beadProbeSampler: sampler;
@group(1) @binding(36) var weatherSkyMap: texture_2d<f32>;
@group(1) @binding(37) var weatherSkySampler: sampler;
@group(1) @binding(38) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(39) var reflectedStreetSampler: sampler;
@group(1) @binding(40) var envMapTexture: texture_cube<f32>;
@group(1) @binding(41) var envMapSampler: sampler;
@group(1) @binding(42) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(43) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(44) var carSunMap: texture_depth_2d;
@group(1) @binding(45) var carSunSampler: sampler_comparison;
@group(1) @binding(46) var worldSunMap: texture_depth_2d;
@group(1) @binding(47) var worldSunSampler: sampler_comparison;
@group(1) @binding(48) var cityLightMap: texture_3d<f32>;
@group(1) @binding(49) var cityLightSampler: sampler;
`

export const surfaceFragCampbell=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(33) var reflectedStreetSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const canopyFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var barkNoiseMap: texture_3d<f32>;
@group(1) @binding(33) var barkNoiseSampler: sampler;
@group(1) @binding(34) var mossMapTexture: texture_2d<f32>;
@group(1) @binding(35) var mossMapSampler: sampler;
@group(1) @binding(36) var reliefMapTexture: texture_2d<f32>;
@group(1) @binding(37) var reliefMapSampler: sampler;
@group(1) @binding(38) var mapMap: texture_2d<f32>;
@group(1) @binding(39) var mapSampler: sampler;
@group(1) @binding(40) var envMapTexture: texture_cube<f32>;
@group(1) @binding(41) var envMapSampler: sampler;
@group(1) @binding(42) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(43) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(44) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(45) var normalMapSampler: sampler;
@group(1) @binding(46) var carSunMap: texture_depth_2d;
@group(1) @binding(47) var carSunSampler: sampler_comparison;
@group(1) @binding(48) var worldSunMap: texture_depth_2d;
@group(1) @binding(49) var worldSunSampler: sampler_comparison;
@group(1) @binding(50) var cityLightMap: texture_3d<f32>;
@group(1) @binding(51) var cityLightSampler: sampler;
`

export const treeWoodPalm0Frag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var barkNoiseMap: texture_3d<f32>;
@group(1) @binding(33) var barkNoiseSampler: sampler;
@group(1) @binding(36) var mapMap: texture_2d<f32>;
@group(1) @binding(37) var mapSampler: sampler;
@group(1) @binding(38) var envMapTexture: texture_cube<f32>;
@group(1) @binding(39) var envMapSampler: sampler;
@group(1) @binding(40) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(41) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(42) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(43) var normalMapSampler: sampler;
@group(1) @binding(44) var carSunMap: texture_depth_2d;
@group(1) @binding(45) var carSunSampler: sampler_comparison;
@group(1) @binding(46) var worldSunMap: texture_depth_2d;
@group(1) @binding(47) var worldSunSampler: sampler_comparison;
@group(1) @binding(48) var cityLightMap: texture_3d<f32>;
@group(1) @binding(49) var cityLightSampler: sampler;
`

export const canopyFragTreeCrown1=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var densityFieldMap: texture_3d<f32>;
@group(1) @binding(33) var densityFieldSampler: sampler;
@group(1) @binding(34) var mapMap: texture_2d<f32>;
@group(1) @binding(35) var mapSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const treeBushBladeFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var leafTissueMap: texture_2d<f32>;
@group(1) @binding(33) var leafTissueSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const treeBladeFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var leafTissueMap: texture_2d<f32>;
@group(1) @binding(33) var leafTissueSampler: sampler;
@group(1) @binding(34) var densityFieldMap: texture_3d<f32>;
@group(1) @binding(35) var densityFieldSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const screenGlassBackFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const windowsFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var beadMapTexture: texture_2d<f32>;
@group(1) @binding(33) var beadMapSampler: sampler;
@group(1) @binding(34) var beadProbeMap: texture_cube<f32>;
@group(1) @binding(35) var beadProbeSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const podGlassFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var beadMapTexture: texture_2d<f32>;
@group(1) @binding(33) var beadMapSampler: sampler;
@group(1) @binding(34) var beadProbeMap: texture_cube<f32>;
@group(1) @binding(35) var beadProbeSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(39) var dfgLUTSampler: sampler;
@group(1) @binding(40) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(41) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(42) var carSunMap: texture_depth_2d;
@group(1) @binding(43) var carSunSampler: sampler_comparison;
@group(1) @binding(44) var worldSunMap: texture_depth_2d;
@group(1) @binding(45) var worldSunSampler: sampler_comparison;
@group(1) @binding(46) var cityLightMap: texture_3d<f32>;
@group(1) @binding(47) var cityLightSampler: sampler;
`

export const motorwayFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mapMap: texture_2d<f32>;
@group(1) @binding(33) var mapSampler: sampler;
@group(1) @binding(34) var fracturesMap: texture_2d<f32>;
@group(1) @binding(35) var fracturesSampler: sampler;
@group(1) @binding(36) var stoneGrainMap: texture_2d<f32>;
@group(1) @binding(37) var stoneGrainSampler: sampler;
@group(1) @binding(38) var envMapTexture: texture_cube<f32>;
@group(1) @binding(39) var envMapSampler: sampler;
@group(1) @binding(40) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(41) var dfgLUTSampler: sampler;
@group(1) @binding(42) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(43) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(44) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(45) var normalMapSampler: sampler;
@group(1) @binding(46) var carSunMap: texture_depth_2d;
@group(1) @binding(47) var carSunSampler: sampler_comparison;
@group(1) @binding(48) var worldSunMap: texture_depth_2d;
@group(1) @binding(49) var worldSunSampler: sampler_comparison;
@group(1) @binding(50) var cityLightMap: texture_3d<f32>;
@group(1) @binding(51) var cityLightSampler: sampler;
`

export const courtFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var courtInkMap: texture_2d<f32>;
@group(1) @binding(33) var courtInkSampler: sampler;
@group(1) @binding(34) var mapMap: texture_2d<f32>;
@group(1) @binding(35) var mapSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(39) var dfgLUTSampler: sampler;
@group(1) @binding(40) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(41) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(42) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(43) var normalMapSampler: sampler;
@group(1) @binding(44) var carSunMap: texture_depth_2d;
@group(1) @binding(45) var carSunSampler: sampler_comparison;
@group(1) @binding(46) var worldSunMap: texture_depth_2d;
@group(1) @binding(47) var worldSunSampler: sampler_comparison;
@group(1) @binding(48) var cityLightMap: texture_3d<f32>;
@group(1) @binding(49) var cityLightSampler: sampler;
`

export const palingFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var fibreMap: texture_2d<f32>;
@group(1) @binding(33) var fibreSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const tactileFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var gritSourceMap: texture_2d<f32>;
@group(1) @binding(33) var gritSourceSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(37) var dfgLUTSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const kerbFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var kerbAggregateMap: texture_2d<f32>;
@group(1) @binding(33) var kerbAggregateSampler: sampler;
@group(1) @binding(34) var mapMap: texture_2d<f32>;
@group(1) @binding(35) var mapSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(41) var normalMapSampler: sampler;
@group(1) @binding(42) var carSunMap: texture_depth_2d;
@group(1) @binding(43) var carSunSampler: sampler_comparison;
@group(1) @binding(44) var worldSunMap: texture_depth_2d;
@group(1) @binding(45) var worldSunSampler: sampler_comparison;
@group(1) @binding(46) var cityLightMap: texture_3d<f32>;
@group(1) @binding(47) var cityLightSampler: sampler;
`

export const asbVeilFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mapMap: texture_2d<f32>;
@group(1) @binding(33) var mapSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(37) var dfgLUTSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const archBlockFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mapMap: texture_2d<f32>;
@group(1) @binding(33) var mapSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(37) var dfgLUTSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var bumpMapTexture: texture_2d<f32>;
@group(1) @binding(41) var bumpMapSampler: sampler;
@group(1) @binding(42) var carSunMap: texture_depth_2d;
@group(1) @binding(43) var carSunSampler: sampler_comparison;
@group(1) @binding(44) var worldSunMap: texture_depth_2d;
@group(1) @binding(45) var worldSunSampler: sampler_comparison;
@group(1) @binding(46) var cityLightMap: texture_3d<f32>;
@group(1) @binding(47) var cityLightSampler: sampler;
`

export const homeBrickFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var claySampleMap: texture_2d<f32>;
@group(1) @binding(33) var claySampleSampler: sampler;
@group(1) @binding(34) var mapMap: texture_2d<f32>;
@group(1) @binding(35) var mapSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(39) var dfgLUTSampler: sampler;
@group(1) @binding(40) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(41) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(44) var carSunMap: texture_depth_2d;
@group(1) @binding(45) var carSunSampler: sampler_comparison;
@group(1) @binding(46) var worldSunMap: texture_depth_2d;
@group(1) @binding(47) var worldSunSampler: sampler_comparison;
@group(1) @binding(48) var cityLightMap: texture_3d<f32>;
@group(1) @binding(49) var cityLightSampler: sampler;
`

export const panTilesFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var roofSurveyMap: texture_2d<f32>;
@group(1) @binding(33) var roofSurveySampler: sampler;
@group(1) @binding(52) var flightPhoto: texture_2d<f32>;
@group(1) @binding(53) var flightSampler: sampler;
@group(1) @binding(54) var flightPlan: texture_2d<f32>;
@group(1) @binding(55) var flightPlanSampler: sampler;
@group(1) @binding(34) var weatherSkyMap: texture_2d<f32>;
@group(1) @binding(35) var weatherSkySampler: sampler;
@group(1) @binding(36) var mapMap: texture_2d<f32>;
@group(1) @binding(37) var mapSampler: sampler;
@group(1) @binding(38) var envMapTexture: texture_cube<f32>;
@group(1) @binding(39) var envMapSampler: sampler;
@group(1) @binding(40) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(41) var dfgLUTSampler: sampler;
@group(1) @binding(42) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(43) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(44) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(45) var normalMapSampler: sampler;
@group(1) @binding(46) var carSunMap: texture_depth_2d;
@group(1) @binding(47) var carSunSampler: sampler_comparison;
@group(1) @binding(48) var worldSunMap: texture_depth_2d;
@group(1) @binding(49) var worldSunSampler: sampler_comparison;
@group(1) @binding(50) var cityLightMap: texture_3d<f32>;
@group(1) @binding(51) var cityLightSampler: sampler;
`

export const housePaneFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var beadMapTexture: texture_2d<f32>;
@group(1) @binding(33) var beadMapSampler: sampler;
@group(1) @binding(34) var beadProbeMap: texture_cube<f32>;
@group(1) @binding(35) var beadProbeSampler: sampler;
@group(1) @binding(36) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(37) var reflectedStreetSampler: sampler;
@group(1) @binding(38) var weatherSkyMap: texture_2d<f32>;
@group(1) @binding(39) var weatherSkySampler: sampler;
@group(1) @binding(40) var shopStockMap: texture_2d<f32>;
@group(1) @binding(41) var shopStockSampler: sampler;
@group(1) @binding(42) var envMapTexture: texture_cube<f32>;
@group(1) @binding(43) var envMapSampler: sampler;
@group(1) @binding(44) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(45) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(46) var carSunMap: texture_depth_2d;
@group(1) @binding(47) var carSunSampler: sampler_comparison;
@group(1) @binding(48) var worldSunMap: texture_depth_2d;
@group(1) @binding(49) var worldSunSampler: sampler_comparison;
@group(1) @binding(50) var cityLightMap: texture_3d<f32>;
@group(1) @binding(51) var cityLightSampler: sampler;
@group(1) @binding(52) var paneCaptureMap: texture_2d<f32>;
@group(1) @binding(53) var paneCaptureSampler: sampler;
@group(1) @binding(54) var paneDepth: texture_depth_2d;
@group(1) @binding(55) var sideCaptureMap: texture_2d<f32>;
@group(1) @binding(56) var sideCaptureSampler: sampler;
@group(1) @binding(57) var sideDepth: texture_depth_2d;
`

export const balustradeBackFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(36) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(37) var reflectedStreetSampler: sampler;
@group(1) @binding(38) var weatherSkyMap: texture_2d<f32>;
@group(1) @binding(39) var weatherSkySampler: sampler;
@group(1) @binding(40) var envMapTexture: texture_cube<f32>;
@group(1) @binding(41) var envMapSampler: sampler;
@group(1) @binding(42) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(43) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(44) var carSunMap: texture_depth_2d;
@group(1) @binding(45) var carSunSampler: sampler_comparison;
@group(1) @binding(46) var worldSunMap: texture_depth_2d;
@group(1) @binding(47) var worldSunSampler: sampler_comparison;
@group(1) @binding(48) var cityLightMap: texture_3d<f32>;
@group(1) @binding(49) var cityLightSampler: sampler;
`

export const surfaceFragGrowPane=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var beadMapTexture: texture_2d<f32>;
@group(1) @binding(33) var beadMapSampler: sampler;
@group(1) @binding(34) var beadProbeMap: texture_cube<f32>;
@group(1) @binding(35) var beadProbeSampler: sampler;
@group(1) @binding(36) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(37) var reflectedStreetSampler: sampler;
@group(1) @binding(38) var weatherSkyMap: texture_2d<f32>;
@group(1) @binding(39) var weatherSkySampler: sampler;
@group(1) @binding(40) var envMapTexture: texture_cube<f32>;
@group(1) @binding(41) var envMapSampler: sampler;
@group(1) @binding(42) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(43) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(44) var carSunMap: texture_depth_2d;
@group(1) @binding(45) var carSunSampler: sampler_comparison;
@group(1) @binding(46) var worldSunMap: texture_depth_2d;
@group(1) @binding(47) var worldSunSampler: sampler_comparison;
@group(1) @binding(48) var cityLightMap: texture_3d<f32>;
@group(1) @binding(49) var cityLightSampler: sampler;
`

export const archDeckFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var envMapTexture: texture_cube<f32>;
@group(1) @binding(33) var envMapSampler: sampler;
@group(1) @binding(34) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(35) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(36) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(37) var normalMapSampler: sampler;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const archPrintFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(33) var reflectedStreetSampler: sampler;
@group(1) @binding(34) var weatherSkyMap: texture_2d<f32>;
@group(1) @binding(35) var weatherSkySampler: sampler;
@group(1) @binding(36) var mapMap: texture_2d<f32>;
@group(1) @binding(37) var mapSampler: sampler;
@group(1) @binding(38) var envMapTexture: texture_cube<f32>;
@group(1) @binding(39) var envMapSampler: sampler;
@group(1) @binding(40) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(41) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(42) var carSunMap: texture_depth_2d;
@group(1) @binding(43) var carSunSampler: sampler_comparison;
@group(1) @binding(44) var worldSunMap: texture_depth_2d;
@group(1) @binding(45) var worldSunSampler: sampler_comparison;
@group(1) @binding(46) var cityLightMap: texture_3d<f32>;
@group(1) @binding(47) var cityLightSampler: sampler;
`

export const oldArtsStoneFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var stoneGrainMap: texture_2d<f32>;
@group(1) @binding(33) var stoneGrainSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const surfaceFragHiwaSteel=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(33) var reflectedStreetSampler: sampler;
@group(1) @binding(34) var weatherSkyMap: texture_2d<f32>;
@group(1) @binding(35) var weatherSkySampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const archAisleFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var shopStockMap: texture_2d<f32>;
@group(1) @binding(33) var shopStockSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const urbanGlassFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var beadMapTexture: texture_2d<f32>;
@group(1) @binding(33) var beadMapSampler: sampler;
@group(1) @binding(34) var beadProbeMap: texture_cube<f32>;
@group(1) @binding(35) var beadProbeSampler: sampler;
@group(1) @binding(36) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(37) var reflectedStreetSampler: sampler;
@group(1) @binding(38) var castStoneMap: texture_2d<f32>;
@group(1) @binding(39) var castStoneSampler: sampler;
@group(1) @binding(40) var clayMap: texture_2d<f32>;
@group(1) @binding(41) var claySampler: sampler;
@group(1) @binding(42) var shopStockMap: texture_2d<f32>;
@group(1) @binding(43) var shopStockSampler: sampler;
@group(1) @binding(44) var weatherSkyMap: texture_2d<f32>;
@group(1) @binding(45) var weatherSkySampler: sampler;
@group(1) @binding(46) var envMapTexture: texture_cube<f32>;
@group(1) @binding(47) var envMapSampler: sampler;
@group(1) @binding(48) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(49) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(50) var carSunMap: texture_depth_2d;
@group(1) @binding(51) var carSunSampler: sampler_comparison;
@group(1) @binding(52) var worldSunMap: texture_depth_2d;
@group(1) @binding(53) var worldSunSampler: sampler_comparison;
@group(1) @binding(54) var cityLightMap: texture_3d<f32>;
@group(1) @binding(55) var cityLightSampler: sampler;
`

export const airportPaneFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var beadMapTexture: texture_2d<f32>;
@group(1) @binding(33) var beadMapSampler: sampler;
@group(1) @binding(34) var beadProbeMap: texture_cube<f32>;
@group(1) @binding(35) var beadProbeSampler: sampler;
@group(1) @binding(36) var weatherSkyMap: texture_2d<f32>;
@group(1) @binding(37) var weatherSkySampler: sampler;
@group(1) @binding(38) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(39) var reflectedStreetSampler: sampler;
@group(1) @binding(40) var envMapTexture: texture_cube<f32>;
@group(1) @binding(41) var envMapSampler: sampler;
@group(1) @binding(42) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(43) var dfgLUTSampler: sampler;
@group(1) @binding(44) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(45) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(46) var carSunMap: texture_depth_2d;
@group(1) @binding(47) var carSunSampler: sampler_comparison;
@group(1) @binding(48) var worldSunMap: texture_depth_2d;
@group(1) @binding(49) var worldSunSampler: sampler_comparison;
@group(1) @binding(50) var cityLightMap: texture_3d<f32>;
@group(1) @binding(51) var cityLightSampler: sampler;
`

export const airportCladFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var claddingGrainMap: texture_2d<f32>;
@group(1) @binding(33) var claddingGrainSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(37) var dfgLUTSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const airportFloorFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var chipsMap: texture_2d<f32>;
@group(1) @binding(33) var chipsSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(37) var dfgLUTSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const airportWalkFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var pathAggregateMap: texture_2d<f32>;
@group(1) @binding(33) var pathAggregateSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(37) var dfgLUTSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(41) var normalMapSampler: sampler;
@group(1) @binding(42) var carSunMap: texture_depth_2d;
@group(1) @binding(43) var carSunSampler: sampler_comparison;
@group(1) @binding(44) var worldSunMap: texture_depth_2d;
@group(1) @binding(45) var worldSunSampler: sampler_comparison;
@group(1) @binding(46) var cityLightMap: texture_3d<f32>;
@group(1) @binding(47) var cityLightSampler: sampler;
`

export const stationCastFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var footGrainMap: texture_2d<f32>;
@group(1) @binding(33) var footGrainSampler: sampler;
@group(1) @binding(34) var mapMap: texture_2d<f32>;
@group(1) @binding(35) var mapSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(39) var dfgLUTSampler: sampler;
@group(1) @binding(40) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(41) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(42) var carSunMap: texture_depth_2d;
@group(1) @binding(43) var carSunSampler: sampler_comparison;
@group(1) @binding(44) var worldSunMap: texture_depth_2d;
@group(1) @binding(45) var worldSunSampler: sampler_comparison;
@group(1) @binding(46) var cityLightMap: texture_3d<f32>;
@group(1) @binding(47) var cityLightSampler: sampler;
`

export const mitFloorFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mapMap: texture_2d<f32>;
@group(1) @binding(33) var mapSampler: sampler;
@group(1) @binding(40) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(41) var normalMapSampler: sampler;
`

export const stationLiningFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var envMapTexture: texture_cube<f32>;
@group(1) @binding(33) var envMapSampler: sampler;
@group(1) @binding(34) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(35) var dfgLUTSampler: sampler;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const stationStoneFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mapMap: texture_2d<f32>;
@group(1) @binding(33) var mapSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(37) var dfgLUTSampler: sampler;
@group(1) @binding(40) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(41) var normalMapSampler: sampler;
@group(1) @binding(46) var cityLightMap: texture_3d<f32>;
@group(1) @binding(47) var cityLightSampler: sampler;
`

export const cityPoolFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(33) var reflectedStreetSampler: sampler;
@group(1) @binding(34) var mapMap: texture_2d<f32>;
@group(1) @binding(35) var mapSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(39) var dfgLUTSampler: sampler;
@group(1) @binding(40) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(41) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(42) var carSunMap: texture_depth_2d;
@group(1) @binding(43) var carSunSampler: sampler_comparison;
@group(1) @binding(44) var worldSunMap: texture_depth_2d;
@group(1) @binding(45) var worldSunSampler: sampler_comparison;
@group(1) @binding(46) var cityLightMap: texture_3d<f32>;
@group(1) @binding(47) var cityLightSampler: sampler;
`

export const streetMirrorFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(33) var reflectedStreetSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(37) var dfgLUTSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const tunnelLinerFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var boreGrainMap: texture_2d<f32>;
@group(1) @binding(33) var boreGrainSampler: sampler;
`

export const tunnelRoadFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mapMap: texture_2d<f32>;
@group(1) @binding(33) var mapSampler: sampler;
@group(1) @binding(34) var fracturesMap: texture_2d<f32>;
@group(1) @binding(35) var fracturesSampler: sampler;
@group(1) @binding(36) var stoneGrainMap: texture_2d<f32>;
@group(1) @binding(37) var stoneGrainSampler: sampler;
`

export const groundEdgeVert=`
@group(0) @binding(0) var<uniform> scene: Scene;
@group(1) @binding(0) var groundCoverageMap: texture_2d<f32>;
`

export const groundFlatFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var reliefMapTexture: texture_2d<f32>;
@group(1) @binding(33) var reliefMapSampler: sampler;
@group(1) @binding(34) var mapMap: texture_2d<f32>;
@group(1) @binding(35) var mapSampler: sampler;
@group(1) @binding(36) var aerialImageMap: texture_2d<f32>;
@group(1) @binding(37) var aerialImageSampler: sampler;
@group(1) @binding(38) var streetImageMap: texture_2d<f32>;
@group(1) @binding(39) var streetImageSampler: sampler;
@group(1) @binding(40) var longSunMap: texture_depth_2d;
@group(1) @binding(41) var longSunSampler: sampler_comparison;
@group(1) @binding(42) var finePaintMap: texture_2d<f32>;
@group(1) @binding(43) var finePaintSampler: sampler;
@group(1) @binding(44) var roadbedMap: texture_2d<f32>;
@group(1) @binding(45) var roadbedSampler: sampler;
@group(1) @binding(46) var turfMap: texture_2d<f32>;
@group(1) @binding(47) var turfSampler: sampler;
@group(1) @binding(48) var normalLayersMap: texture_2d_array<f32>;
@group(1) @binding(49) var normalLayersSampler: sampler;
@group(1) @binding(50) var envMapTexture: texture_cube<f32>;
@group(1) @binding(51) var envMapSampler: sampler;
@group(1) @binding(52) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(53) var dfgLUTSampler: sampler;
@group(1) @binding(54) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(55) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(56) var carSunMap: texture_depth_2d;
@group(1) @binding(57) var carSunSampler: sampler_comparison;
@group(1) @binding(58) var worldSunMap: texture_depth_2d;
@group(1) @binding(59) var worldSunSampler: sampler_comparison;
@group(1) @binding(60) var cityLightMap: texture_3d<f32>;
@group(1) @binding(61) var cityLightSampler: sampler;
@group(1) @binding(62) var flightPhoto: texture_2d<f32>;
@group(1) @binding(63) var flightPhotoSampler: sampler;
`

export const signShopFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mapMap: texture_2d<f32>;
@group(1) @binding(33) var mapSampler: sampler;
@group(1) @binding(34) var emissiveMapTexture: texture_2d<f32>;
@group(1) @binding(35) var emissiveMapSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(39) var dfgLUTSampler: sampler;
@group(1) @binding(40) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(41) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(42) var carSunMap: texture_depth_2d;
@group(1) @binding(43) var carSunSampler: sampler_comparison;
@group(1) @binding(44) var worldSunMap: texture_depth_2d;
@group(1) @binding(45) var worldSunSampler: sampler_comparison;
@group(1) @binding(46) var cityLightMap: texture_3d<f32>;
@group(1) @binding(47) var cityLightSampler: sampler;
`

export const bridgePaintFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var spanDepthMap: texture_depth_2d;
@group(1) @binding(33) var spanDepthSampler: sampler_comparison;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const bridgePennantFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var spanDepthMap: texture_depth_2d;
@group(1) @binding(33) var spanDepthSampler: sampler_comparison;
@group(1) @binding(34) var mapMap: texture_2d<f32>;
@group(1) @binding(35) var mapSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const bridgeBridgeSurfFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var spanDepthMap: texture_depth_2d;
@group(1) @binding(33) var spanDepthSampler: sampler_comparison;
@group(1) @binding(34) var stoneGrainMap: texture_2d<f32>;
@group(1) @binding(35) var stoneGrainSampler: sampler;
@group(1) @binding(36) var mapMap: texture_2d<f32>;
@group(1) @binding(37) var mapSampler: sampler;
@group(1) @binding(38) var envMapTexture: texture_cube<f32>;
@group(1) @binding(39) var envMapSampler: sampler;
@group(1) @binding(40) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(41) var dfgLUTSampler: sampler;
@group(1) @binding(42) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(43) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(44) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(45) var normalMapSampler: sampler;
@group(1) @binding(46) var carSunMap: texture_depth_2d;
@group(1) @binding(47) var carSunSampler: sampler_comparison;
@group(1) @binding(48) var worldSunMap: texture_depth_2d;
@group(1) @binding(49) var worldSunSampler: sampler_comparison;
@group(1) @binding(50) var cityLightMap: texture_3d<f32>;
@group(1) @binding(51) var cityLightSampler: sampler;
`

export const bridgeBridgeWireFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var spanDepthMap: texture_depth_2d;
@group(1) @binding(33) var spanDepthSampler: sampler_comparison;
@group(1) @binding(34) var mapMap: texture_2d<f32>;
@group(1) @binding(35) var mapSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(39) var dfgLUTSampler: sampler;
@group(1) @binding(40) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(41) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(42) var carSunMap: texture_depth_2d;
@group(1) @binding(43) var carSunSampler: sampler_comparison;
@group(1) @binding(44) var worldSunMap: texture_depth_2d;
@group(1) @binding(45) var worldSunSampler: sampler_comparison;
@group(1) @binding(46) var cityLightMap: texture_3d<f32>;
@group(1) @binding(47) var cityLightSampler: sampler;
`

export const trainBodyFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var envMapTexture: texture_cube<f32>;
@group(1) @binding(33) var envMapSampler: sampler;
@group(1) @binding(34) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(35) var dfgLUTSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var weatherSkyMap: texture_2d<f32>;
@group(1) @binding(39) var weatherSkySampler: sampler;
@group(1) @binding(40) var trainSheetMap: texture_2d<f32>;
@group(1) @binding(41) var trainSheetSampler: sampler;
@group(1) @binding(42) var trainNetworkMap: texture_2d<f32>;
@group(1) @binding(43) var trainNetworkSampler: sampler;
@group(1) @binding(44) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(45) var reflectedStreetSampler: sampler;
@group(1) @binding(46) var carSunMap: texture_depth_2d;
@group(1) @binding(47) var carSunSampler: sampler_comparison;
@group(1) @binding(48) var worldSunMap: texture_depth_2d;
@group(1) @binding(49) var worldSunSampler: sampler_comparison;
@group(1) @binding(50) var cityLightMap: texture_3d<f32>;
@group(1) @binding(51) var cityLightSampler: sampler;
`

export const coachPaneFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var beadMapTexture: texture_2d<f32>;
@group(1) @binding(33) var beadMapSampler: sampler;
@group(1) @binding(34) var beadProbeMap: texture_cube<f32>;
@group(1) @binding(35) var beadProbeSampler: sampler;
@group(1) @binding(42) var weatherSkyMap: texture_2d<f32>;
@group(1) @binding(43) var weatherSkySampler: sampler;
@group(1) @binding(44) var trainSheetMap: texture_2d<f32>;
@group(1) @binding(45) var trainSheetSampler: sampler;
@group(1) @binding(46) var trainNetworkMap: texture_2d<f32>;
@group(1) @binding(47) var trainNetworkSampler: sampler;
@group(1) @binding(48) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(49) var reflectedStreetSampler: sampler;
`

export const marinaCarrierFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var equipmentMap: texture_2d<f32>;
@group(1) @binding(33) var equipmentSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const marinaCollarFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var alphaMapTexture: texture_2d<f32>;
@group(1) @binding(33) var alphaMapSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const marinaCollarDepthFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var alphaMapTexture: texture_2d<f32>;
@group(1) @binding(33) var alphaMapSampler: sampler;
`

export const marinaFreightFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var freightCodesMap: texture_2d<f32>;
@group(1) @binding(33) var freightCodesSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(37) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(38) var carSunMap: texture_depth_2d;
@group(1) @binding(39) var carSunSampler: sampler_comparison;
@group(1) @binding(40) var worldSunMap: texture_depth_2d;
@group(1) @binding(41) var worldSunSampler: sampler_comparison;
@group(1) @binding(42) var cityLightMap: texture_3d<f32>;
@group(1) @binding(43) var cityLightSampler: sampler;
`

export const deckWetFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var rainFleetMap: texture_2d<f32>;
@group(1) @binding(34) var mapMap: texture_2d<f32>;
@group(1) @binding(35) var mapSampler: sampler;
@group(1) @binding(36) var envMapTexture: texture_cube<f32>;
@group(1) @binding(37) var envMapSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const ropaxWetFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var rainFleetMap: texture_2d<f32>;
@group(1) @binding(34) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(35) var reflectedStreetSampler: sampler;
@group(1) @binding(36) var weatherSkyMap: texture_2d<f32>;
@group(1) @binding(37) var weatherSkySampler: sampler;
@group(1) @binding(38) var envMapTexture: texture_cube<f32>;
@group(1) @binding(39) var envMapSampler: sampler;
@group(1) @binding(40) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(41) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(42) var carSunMap: texture_depth_2d;
@group(1) @binding(43) var carSunSampler: sampler_comparison;
@group(1) @binding(44) var worldSunMap: texture_depth_2d;
@group(1) @binding(45) var worldSunSampler: sampler_comparison;
@group(1) @binding(46) var cityLightMap: texture_3d<f32>;
@group(1) @binding(47) var cityLightSampler: sampler;
`

export const windscreenFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var beadMapTexture: texture_2d<f32>;
@group(1) @binding(33) var beadMapSampler: sampler;
@group(1) @binding(34) var beadProbeMap: texture_cube<f32>;
@group(1) @binding(35) var beadProbeSampler: sampler;
@group(1) @binding(40) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(41) var reflectedStreetSampler: sampler;
`

export const vehicleFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var headlightsMap: texture_2d<f32>;
@group(1) @binding(33) var headlightsSampler: sampler;
@group(1) @binding(34) var numbersMap: texture_2d<f32>;
@group(1) @binding(35) var numbersSampler: sampler;
@group(1) @binding(36) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(37) var reflectedStreetSampler: sampler;
@group(1) @binding(38) var mapMap: texture_2d<f32>;
@group(1) @binding(39) var mapSampler: sampler;
@group(1) @binding(40) var envMapTexture: texture_cube<f32>;
@group(1) @binding(41) var envMapSampler: sampler;
@group(1) @binding(42) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(43) var dfgLUTSampler: sampler;
@group(1) @binding(44) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(45) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(46) var carSunMap: texture_depth_2d;
@group(1) @binding(47) var carSunSampler: sampler_comparison;
@group(1) @binding(48) var worldSunMap: texture_depth_2d;
@group(1) @binding(49) var worldSunSampler: sampler_comparison;
@group(1) @binding(50) var cityLightMap: texture_3d<f32>;
@group(1) @binding(51) var cityLightSampler: sampler;
`

export const coachPaneBeforeRainFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(38) var weatherSkyMap: texture_2d<f32>;
@group(1) @binding(39) var weatherSkySampler: sampler;
@group(1) @binding(40) var trainSheetMap: texture_2d<f32>;
@group(1) @binding(41) var trainSheetSampler: sampler;
@group(1) @binding(42) var trainNetworkMap: texture_2d<f32>;
@group(1) @binding(43) var trainNetworkSampler: sampler;
@group(1) @binding(44) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(45) var reflectedStreetSampler: sampler;
`

export const windscreenBeforeRainFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(36) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(37) var reflectedStreetSampler: sampler;
`

export const vehicleStartupFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var headlightsMap: texture_2d<f32>;
@group(1) @binding(33) var headlightsSampler: sampler;
@group(1) @binding(34) var numbersMap: texture_2d<f32>;
@group(1) @binding(35) var numbersSampler: sampler;
@group(1) @binding(36) var reflectedStreetMap: texture_cube<f32>;
@group(1) @binding(37) var reflectedStreetSampler: sampler;
@group(1) @binding(38) var mapMap: texture_2d<f32>;
@group(1) @binding(39) var mapSampler: sampler;
@group(1) @binding(40) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(41) var dfgLUTSampler: sampler;
@group(1) @binding(42) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(43) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(44) var carSunMap: texture_depth_2d;
@group(1) @binding(45) var carSunSampler: sampler_comparison;
@group(1) @binding(46) var worldSunMap: texture_depth_2d;
@group(1) @binding(47) var worldSunSampler: sampler_comparison;
@group(1) @binding(48) var cityLightMap: texture_3d<f32>;
@group(1) @binding(49) var cityLightSampler: sampler;
`

export const mooringStartupFrag=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(33) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(34) var carSunMap: texture_depth_2d;
@group(1) @binding(35) var carSunSampler: sampler_comparison;
@group(1) @binding(36) var worldSunMap: texture_depth_2d;
@group(1) @binding(37) var worldSunSampler: sampler_comparison;
@group(1) @binding(38) var cityLightMap: texture_3d<f32>;
@group(1) @binding(39) var cityLightSampler: sampler;
`

export const roadFrag2=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var stoneGrainMap: texture_2d<f32>;
@group(1) @binding(33) var stoneGrainSampler: sampler;
@group(1) @binding(34) var fracturesMap: texture_2d<f32>;
@group(1) @binding(35) var fracturesSampler: sampler;
@group(1) @binding(36) var mapMap: texture_2d<f32>;
@group(1) @binding(37) var mapSampler: sampler;
@group(1) @binding(38) var envMapTexture: texture_cube<f32>;
@group(1) @binding(39) var envMapSampler: sampler;
@group(1) @binding(40) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(41) var dfgLUTSampler: sampler;
@group(1) @binding(42) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(43) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(44) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(45) var normalMapSampler: sampler;
@group(1) @binding(46) var carSunMap: texture_depth_2d;
@group(1) @binding(47) var carSunSampler: sampler_comparison;
@group(1) @binding(48) var worldSunMap: texture_depth_2d;
@group(1) @binding(49) var worldSunSampler: sampler_comparison;
@group(1) @binding(50) var cityLightMap: texture_3d<f32>;
@group(1) @binding(51) var cityLightSampler: sampler;
`

export const outcropFrag2=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var normalLayersMap: texture_2d_array<f32>;
@group(1) @binding(33) var normalLayersSampler: sampler;
@group(1) @binding(34) var envMapTexture: texture_cube<f32>;
@group(1) @binding(35) var envMapSampler: sampler;
@group(1) @binding(36) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(37) var dfgLUTSampler: sampler;
@group(1) @binding(38) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(39) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(40) var carSunMap: texture_depth_2d;
@group(1) @binding(41) var carSunSampler: sampler_comparison;
@group(1) @binding(42) var worldSunMap: texture_depth_2d;
@group(1) @binding(43) var worldSunSampler: sampler_comparison;
@group(1) @binding(44) var cityLightMap: texture_3d<f32>;
@group(1) @binding(45) var cityLightSampler: sampler;
`

export const canopyFragTreeWood0=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var barkNoiseMap: texture_3d<f32>;
@group(1) @binding(33) var barkNoiseSampler: sampler;
@group(1) @binding(34) var mossMapTexture: texture_2d<f32>;
@group(1) @binding(35) var mossMapSampler: sampler;
@group(1) @binding(36) var mapMap: texture_2d<f32>;
@group(1) @binding(37) var mapSampler: sampler;
@group(1) @binding(38) var envMapTexture: texture_cube<f32>;
@group(1) @binding(39) var envMapSampler: sampler;
@group(1) @binding(40) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(41) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(42) var normalMapTexture: texture_2d<f32>;
@group(1) @binding(43) var normalMapSampler: sampler;
@group(1) @binding(44) var carSunMap: texture_depth_2d;
@group(1) @binding(45) var carSunSampler: sampler_comparison;
@group(1) @binding(46) var worldSunMap: texture_depth_2d;
@group(1) @binding(47) var worldSunSampler: sampler_comparison;
@group(1) @binding(48) var cityLightMap: texture_3d<f32>;
@group(1) @binding(49) var cityLightSampler: sampler;
`

export const groundFlatFrag2=`
@group(0) @binding(1) var<uniform> scene: Scene;
@group(1) @binding(32) var mapMap: texture_2d<f32>;
@group(1) @binding(33) var mapSampler: sampler;
@group(1) @binding(34) var aerialImageMap: texture_2d<f32>;
@group(1) @binding(35) var aerialImageSampler: sampler;
@group(1) @binding(36) var streetImageMap: texture_2d<f32>;
@group(1) @binding(37) var streetImageSampler: sampler;
@group(1) @binding(38) var longSunMap: texture_depth_2d;
@group(1) @binding(39) var longSunSampler: sampler_comparison;
@group(1) @binding(40) var finePaintMap: texture_2d<f32>;
@group(1) @binding(41) var finePaintSampler: sampler;
@group(1) @binding(42) var roadbedMap: texture_2d<f32>;
@group(1) @binding(43) var roadbedSampler: sampler;
@group(1) @binding(44) var turfMap: texture_2d<f32>;
@group(1) @binding(45) var turfSampler: sampler;
@group(1) @binding(46) var normalLayersMap: texture_2d_array<f32>;
@group(1) @binding(47) var normalLayersSampler: sampler;
@group(1) @binding(48) var envMapTexture: texture_cube<f32>;
@group(1) @binding(49) var envMapSampler: sampler;
@group(1) @binding(50) var dfgLUTMap: texture_2d<f32>;
@group(1) @binding(51) var dfgLUTSampler: sampler;
@group(1) @binding(52) var directionalShadowMapTexture: texture_depth_2d;
@group(1) @binding(53) var directionalShadowMapSampler: sampler_comparison;
@group(1) @binding(54) var carSunMap: texture_depth_2d;
@group(1) @binding(55) var carSunSampler: sampler_comparison;
@group(1) @binding(56) var worldSunMap: texture_depth_2d;
@group(1) @binding(57) var worldSunSampler: sampler_comparison;
@group(1) @binding(58) var cityLightMap: texture_3d<f32>;
@group(1) @binding(59) var cityLightSampler: sampler;
@group(1) @binding(60) var flightPhoto: texture_2d<f32>;
@group(1) @binding(61) var flightPhotoSampler: sampler;
`
