export const surfaceVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const ironFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    curveNight: f32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const surfaceVertFluoro=`
struct Scene {
    @align(16) modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
}
`

export const depthFrag=`
struct Scene {
    @align(16) opacity: f32,
}
`

export const lambertFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const metalFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    curveNight: f32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const glassFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    beadBox: vec4f,
    beadWind: vec2f,
    beadClock: f32,
    beadWet: f32,
    beadRain: f32,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const surfaceVertRock=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    mapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const surfaceVertDepartures=`
struct Scene {
    @align(16) modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    mapTransform: mat3x3f,
}
`

export const planeVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    windTime: f32,
    mapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const planeFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    alphaTest: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const depthFragCutout=`
struct Scene {
    @align(16) opacity: f32,
    alphaTest: f32,
}
`

export const surfaceVertLawn=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    mapTransform: mat3x3f,
    normalMapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const physicalFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    normalScale: vec2f,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const lambertFragLawn=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    normalScale: vec2f,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const kerbFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    curveNight: f32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    normalScale: vec2f,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const outcropFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    diffuse: vec3f,
    emissive: vec3f,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const physicalFragTactile=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const plantBedVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    bedDate: f32,
    mapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const plantBedFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    focusPatch: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const autumnLeafVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    litterDay: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const autumnLeafFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const plantLitterVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    windTime: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const plantDuffVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    plantEye: vec3f,
    lawnReach: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const plantGrassVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    lawnReach: f32,
    windTime: f32,
    turfDay: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const plantGrassFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    bladeFill: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
    focusPatch: vec3f,
}
`

export const phongFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    beadBox: vec4f,
    beadWind: vec2f,
    beadClock: f32,
    beadWet: f32,
    beadRain: f32,
    sceneGrade: vec3f,
    weatherMode: f32,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    specular: vec3f,
    shininess: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const winterWaterFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    probeOrigin: vec3f,
    weatherTime: f32,
    diffuse: vec3f,
    emissive: vec3f,
    specular: vec3f,
    shininess: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const winterPetalFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    winterFill: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const canopyVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    barkType: vec4f,
    budDay: f32,
    mapTransform: mat3x3f,
    normalMapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const canopyFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    canopySample: vec3f,
    woodBounce: vec3f,
    barkType: vec4f,
    woodWet: f32,
    woodAxis: vec3f,
    curveNight: f32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    normalScale: vec2f,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const depthVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    mapTransform: mat3x3f,
}
`

export const treeWoodPalm0Vert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    mapTransform: mat3x3f,
    normalMapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const treeWoodPalm0Frag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    canopySample: vec3f,
    woodWet: f32,
    woodAxis: vec3f,
    curveNight: f32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    normalScale: vec2f,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const treeWoodStone0Vert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    mapTransform: mat3x3f,
    normalMapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const treeWoodStone0Frag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    canopySample: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const treeWoodStone0DepthVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    mapTransform: mat3x3f,
}
`

export const treeBloom0Vert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    canopyDay: f32,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const canopyFragTinted=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    canopyFill: vec3f,
    leafWetness: f32,
    sunVector: vec3f,
    weatherMode: f32,
    cloudCover: f32,
    canopySample: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const treeBloom0DepthVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    canopyDay: f32,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
}
`

export const treeCrown0Vert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    sunBearing: vec3f,
    canopyDay: f32,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
    tipRange: f32,
    innerRange: f32,
    mapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const canopyFragTreeLamina=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    canopyFill: vec3f,
    leafWetness: f32,
    sunVector: vec3f,
    weatherMode: f32,
    cloudCover: f32,
    sunBearing: vec3f,
    transmittedSun: vec3f,
    canopySample: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    alphaTest: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const treeCrown0DepthVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    canopyDay: f32,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
    tipRange: f32,
    innerRange: f32,
    mapTransform: mat3x3f,
}
`

export const canopyVertTinted=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
    tipRange: f32,
    innerRange: f32,
    mapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const canopyFragTreeBush=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    canopyFill: vec3f,
    leafWetness: f32,
    sunVector: vec3f,
    weatherMode: f32,
    cloudCover: f32,
    canopySample: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    alphaTest: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const depthVertTinted=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
    tipRange: f32,
    innerRange: f32,
    mapTransform: mat3x3f,
}
`

export const canopyVertTreeFlax0=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    gardenDay: f32,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const depthVertTreeFlax0=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    gardenDay: f32,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
}
`

export const treeFlaxPalm0Vert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    palmDay: f32,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const depthVertTreeSilver0=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
}
`

export const treeSilver0Vert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const canopyVertTreeCrown1=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    sunBearing: vec3f,
    canopyDay: f32,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
    mapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const depthVertTreeCrown1=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    canopyDay: f32,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
    mapTransform: mat3x3f,
}
`

export const canopyVertTreeGarden1=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
    mapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const depthVertTreeGarden1=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    foliageRange: vec4f,
    foliageQuality: f32,
    standRange: f32,
    windTime: f32,
    mapTransform: mat3x3f,
}
`

export const treeSpinesVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    windTime: f32,
    tipRange: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const treeSpinesDepthVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    windTime: f32,
    tipRange: f32,
}
`

export const treeBladeVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    sunBearing: vec3f,
    canopyDay: f32,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    windTime: f32,
    tipRange: f32,
    innerRange: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const treeBladeFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    canopyFill: vec3f,
    leafWetness: f32,
    sunVector: vec3f,
    weatherMode: f32,
    cloudCover: f32,
    sunBearing: vec3f,
    transmittedSun: vec3f,
    canopySample: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const treeBladeDepthVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    canopyDay: f32,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    windTime: f32,
    tipRange: f32,
    innerRange: f32,
}
`

export const treeLaminaVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    sunBearing: vec3f,
    canopyDay: f32,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    windTime: f32,
    tipRange: f32,
    innerRange: f32,
    mapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const treeLaminaDepthVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    canopyDay: f32,
    groveWeather: f32,
    groveClock: f32,
    groveWind: vec2f,
    groveFetch: vec2f,
    plantEye: vec3f,
    windTime: f32,
    tipRange: f32,
    innerRange: f32,
    mapTransform: mat3x3f,
}
`

export const phongFragPaua=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    diffuse: vec3f,
    emissive: vec3f,
    specular: vec3f,
    shininess: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const screenGlassFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    beadBox: vec4f,
    beadWind: vec2f,
    beadClock: f32,
    beadWet: f32,
    beadRain: f32,
    diffuse: vec3f,
    emissive: vec3f,
    specular: vec3f,
    shininess: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const basicFrag=`
struct Scene {
    @align(16) diffuse: vec3f,
    opacity: f32,
}
`

export const podGlassFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    beadBox: vec4f,
    beadWind: vec2f,
    beadClock: f32,
    beadWet: f32,
    beadRain: f32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const motorwayFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    diffuse: vec3f,
    emissive: vec3f,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    normalScale: vec2f,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const conductorVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    wirePixel: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const windowsFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    beadBox: vec4f,
    beadWind: vec2f,
    beadClock: f32,
    beadWet: f32,
    beadRain: f32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const joineryFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const physicalFragCutout=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    alphaTest: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const physicalVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    mapTransform: mat3x3f,
    bumpMapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const archBlockFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    bumpScale: f32,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const panTilesFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    roofPage: vec3f,
    roofClusters: i32,
    roofVents: array<vec4f, 12>,
    flightArea: vec4f,
    sceneGrade: vec3f,
    nightLevel: f32,
    weatherMode: f32,
    sunVector: vec3f,
    solarFlux: vec3f,
    wetness: f32,
    twilightResponse: f32,
    sunOcclusion: f32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    normalScale: vec2f,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

const paneCommon=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    beadBox: vec4f,
    beadWind: vec2f,
    beadClock: f32,
    beadWet: f32,
    beadRain: f32,
    sceneGrade: vec3f,
    nightLevel: f32,
    localHours: f32,
    weatherMode: f32,
    sunVector: vec3f,
    solarFlux: vec3f,
    twilightResponse: f32,
    sunOcclusion: f32,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
`
export const urbanGlassFrag=paneCommon+'}\n'
export const housePaneFrag=paneCommon+`
    panePlane: vec4f,
    paneScale: vec4f,
    paneShift: vec4f,
    sidePlane: vec4f,
    sideScale: vec4f,
    sideShift: vec4f,
}
`

export const phongFragHiwaSteel=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    sceneGrade: vec3f,
    weatherMode: f32,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    specular: vec3f,
    shininess: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const archDeckVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    normalMapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const growPaneFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    beadBox: vec4f,
    beadWind: vec2f,
    beadClock: f32,
    beadWet: f32,
    beadRain: f32,
    sceneGrade: vec3f,
    weatherMode: f32,
    sunVector: vec3f,
    solarFlux: vec3f,
    wetness: f32,
    twilightResponse: f32,
    sunOcclusion: f32,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const archLanternFrag=`
struct Scene {
    @align(16) sceneGrade: vec3f,
    nightLevel: f32,
    diffuse: vec3f,
    opacity: f32,
}
`

export const archSignFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    sceneGrade: vec3f,
    nightLevel: f32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const archPrintFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    sceneGrade: vec3f,
    nightLevel: f32,
    localHours: f32,
    weatherMode: f32,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const lambertFragArchAisle=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    sceneGrade: vec3f,
    nightLevel: f32,
    localHours: f32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const libraryMeshFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    nightLevel: f32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const glennPaneFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    beadBox: vec4f,
    beadWind: vec2f,
    beadClock: f32,
    beadWet: f32,
    beadRain: f32,
    sceneGrade: vec3f,
    nightLevel: f32,
    localHours: f32,
    weatherMode: f32,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    specular: vec3f,
    shininess: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const quayEnsignVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    flagTime: f32,
    mapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const campbellFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    sceneGrade: vec3f,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const melvilleFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    sceneGrade: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const airportPaneFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    beadBox: vec4f,
    beadWind: vec2f,
    beadClock: f32,
    beadWet: f32,
    beadRain: f32,
    sceneGrade: vec3f,
    weatherMode: f32,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const airportFloorFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    sceneGrade: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const airportWalkFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    nightLevel: f32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    normalScale: vec2f,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const marinaCollarFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    diffuse: vec3f,
    emissive: vec3f,
    specular: vec3f,
    shininess: f32,
    opacity: f32,
    alphaTest: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const stationCascadeFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    weatherTime: f32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    normalScale: vec2f,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const mitFloorFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    sceneGrade: vec3f,
    diffuse: vec3f,
    opacity: f32,
    normalScale: vec2f,
}
`

export const stationLiningFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    sceneGrade: vec3f,
    diffuse: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const stationStoneFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    sceneGrade: vec3f,
    diffuse: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    normalScale: vec2f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const departuresFrag=`
struct Scene {
    @align(16) sceneGrade: vec3f,
    diffuse: vec3f,
    opacity: f32,
}
`

export const cityRillFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    weatherTime: f32,
    rainLevel: f32,
    nightLevel: f32,
    sceneGrade: vec3f,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const cityPoolFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    sunVector: vec3f,
    nightLevel: f32,
    weatherTime: f32,
    rainLevel: f32,
    windVector: vec2f,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const streetMirrorVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    windVector: vec2f,
    weatherTime: f32,
    capturing: u32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const streetMirrorFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const tunnelLinerFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    nightLevel: f32,
    diffuse: vec3f,
    opacity: f32,
}
`

export const tunnelRoadFrag=`
struct Scene {
    @align(16) nightLevel: f32,
    trayOffset: f32,
    diffuse: vec3f,
    opacity: f32,
}
`

export const galleryWallFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    coverGrade: vec3f,
    coverNight: f32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const galleryRoadFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    coverGrade: vec3f,
    coverNight: f32,
    diffuse: vec3f,
    emissive: vec3f,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    normalScale: vec2f,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const groundMorphVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    reliefPivot: vec2f,
    ridgeRadius: f32,
    mapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const groundFlatFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    diffuse: vec3f,
    emissive: vec3f,
    metalness: f32,
    opacity: f32,
    photoArea: vec3f,
    streetRadius: f32,
    flightArea: vec4f,
    longClip: mat4x4f,
    longBias: f32,
    solarFlux: vec3f,
    diffuseFlux: vec3f,
    focusPatch: vec3f,
    turfCalendar: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const groundEdgeVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    reliefPivot: vec2f,
    mapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const signShopVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    mapTransform: mat3x3f,
    emissiveMapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const signShopFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    sceneGrade: vec3f,
    nightLevel: f32,
    localHours: f32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    alphaTest: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const towerPaintFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    fixtureNight: f32,
    fixtureGrade: vec3f,
    curveNight: f32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const towerMetalFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    fixtureNight: f32,
    fixtureGrade: vec3f,
    curveNight: f32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const towerPodGlassFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    fixtureNight: f32,
    fixtureGrade: vec3f,
    beadBox: vec4f,
    beadWind: vec2f,
    beadClock: f32,
    beadWet: f32,
    beadRain: f32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const bridgePaintFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    fixtureHours: f32,
    fixtureNight: f32,
    fixtureGrade: vec3f,
    spanSource: vec3f,
    spanCloud: f32,
    spanClimate: f32,
    spanReady: u32,
    spanClip: mat4x4f,
    spanTexel: f32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const bridgeRedSignalFrag=`
struct Scene {
    @align(16) signalNight: f32,
    signalGrade: vec3f,
    diffuse: vec3f,
    opacity: f32,
}
`

export const bridgePennantFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    spanSource: vec3f,
    spanCloud: f32,
    spanClimate: f32,
    spanReady: u32,
    spanClip: mat4x4f,
    spanTexel: f32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const bridgeBridgeSurfFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    spanSource: vec3f,
    spanCloud: f32,
    spanClimate: f32,
    spanReady: u32,
    spanClip: mat4x4f,
    spanTexel: f32,
    spanNight: f32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    normalScale: vec2f,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const bridgeBridgeWireFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    spanSource: vec3f,
    spanCloud: f32,
    spanClimate: f32,
    spanReady: u32,
    spanClip: mat4x4f,
    spanTexel: f32,
    diffuse: vec3f,
    emissive: vec3f,
    roughness: f32,
    metalness: f32,
    opacity: f32,
    alphaTest: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const physicalVertInstanced=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    railRain: f32,
    railTime: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const trainBodyFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    sceneGrade: vec3f,
    nightLevel: f32,
    weatherMode: f32,
    probeOrigin: vec3f,
    wetness: f32,
    cabinView: f32,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const coachPaneFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    beadBox: vec4f,
    beadWind: vec2f,
    beadClock: f32,
    beadWet: f32,
    beadRain: f32,
    diffuse: vec3f,
    opacity: f32,
    sceneGrade: vec3f,
    nightLevel: f32,
    weatherMode: f32,
    railRain: f32,
    railTime: f32,
    probeOrigin: vec3f,
    cabinView: f32,
}
`

export const marinaFerryTypeFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    alphaTest: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const marinaShipPlateFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    sceneGrade: vec3f,
    nightLevel: f32,
    localHours: f32,
    weatherMode: f32,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    specular: vec3f,
    shininess: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const marinaCollarVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    alphaMapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const marinaCollarDepthVert=`
struct Scene {
    @align(16) modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    alphaMapTransform: mat3x3f,
}
`

export const marinaMarineVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    elapsed: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const marinaMarineFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    moorMode: f32,
    moorCloud: f32,
    moorSun: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    specular: vec3f,
    shininess: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const ropaxWetVert=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    seaDatum: f32,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const deckWetFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    rainHulls: i32,
    vesselStern: array<vec4f, 4>,
    vesselBasis: array<vec4f, 4>,
    deckMoisture: f32,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const ropaxWetFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    rainHulls: i32,
    vesselStern: array<vec4f, 4>,
    vesselBasis: array<vec4f, 4>,
    deckMoisture: f32,
    sceneGrade: vec3f,
    weatherMode: f32,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    specular: vec3f,
    shininess: f32,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const physicalVertTinted=`
struct Scene {
    @align(16) modelMatrix: mat4x4f,
    modelViewMatrix: mat4x4f,
    projectionMatrix: mat4x4f,
    viewMatrix: mat4x4f,
    normalMatrix: mat3x3f,
    axles: vec3f,
    mapTransform: mat3x3f,
    directionalShadowMatrix: array<mat4x4f, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
}
`

export const windscreenBackFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    diffuse: vec3f,
    opacity: f32,
}
`

export const windscreenFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    beadBox: vec4f,
    beadWind: vec2f,
    beadClock: f32,
    beadWet: f32,
    beadRain: f32,
    probeOrigin: vec3f,
    diffuse: vec3f,
    opacity: f32,
}
`

export const vehicleFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    nightLevel: f32,
    sceneGrade: vec3f,
    axles: vec3f,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    envMapIntensity: f32,
    envMapRotation: mat3x3f,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const coachPaneBeforeRainFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    diffuse: vec3f,
    opacity: f32,
    sceneGrade: vec3f,
    nightLevel: f32,
    weatherMode: f32,
    probeOrigin: vec3f,
    cabinView: f32,
}
`

export const windscreenBeforeRainFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    probeOrigin: vec3f,
    diffuse: vec3f,
    opacity: f32,
}
`

export const vehicleStartupFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    nightLevel: f32,
    sceneGrade: vec3f,
    axles: vec3f,
    probeOrigin: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    opacity: f32,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`

export const mooringStartupFrag=`
struct Scene {
    @align(16) viewMatrix: mat4x4f,
    cameraPosition: vec3f,
    isOrthographic: u32,
    moorMode: f32,
    moorCloud: f32,
    moorSun: vec3f,
    diffuse: vec3f,
    emissive: vec3f,
    specular: vec3f,
    shininess: f32,
    opacity: f32,
    receiveShadow: u32,
    ambientLightColor: vec3f,
    directionalLights: array<DirectionalLight, 1>,
    hemisphereLights: array<HemisphereLight, 1>,
    directionalLightShadows: array<DirectionalLightShadow, 1>,
    onRoad: u32,
    carClip: mat4x4f,
    sunClip: mat4x4f,
    solarAxis: vec3f,
    solarDisc: vec3f,
    fineGrid: vec4f,
    wideGrid: vec4f,
}
`
