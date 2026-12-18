export const directionalLightShadowSurface=`
struct DirectionalLightShadow {
    @align(16) shadowNormalBias: f32,
}
`

export const sampling=`
diagnostic(off, derivative_uniformity);
`

export const directionalLight=`
struct DirectionalLight {
    @align(16) direction: vec3f,
    color: vec3f,
}
`

export const incidentLight=`
struct IncidentLight {
    color: vec3f,
    direction: vec3f,
    visible: bool,
}
`

export const hemisphereLight=`
struct HemisphereLight {
    @align(16) direction: vec3f,
    skyColor: vec3f,
    groundColor: vec3f,
}
`

export const lambertMaterial=`
struct LambertMaterial {
    diffuseColor: vec3f,
    specularStrength: f32,
}
`

export const reflectedLight=`
struct ReflectedLight {
    directDiffuse: vec3f,
    directSpecular: vec3f,
    indirectDiffuse: vec3f,
    indirectSpecular: vec3f,
}
`

export const directionalLightShadowSurfaceFar=`
struct DirectionalLightShadow {
    @align(16) shadowIntensity: f32,
    shadowBias: f32,
    shadowMapSize: vec2f,
}
`

export const physicalMaterial=`
struct PhysicalMaterial {
    diffuseColor: vec3f,
    diffuseContribution: vec3f,
    specularColor: vec3f,
    specularColorBlended: vec3f,
    roughness: f32,
    metalness: f32,
    specularF90_: f32,
    dispersion: f32,
    dfg: vec2f,
    multiScatteringCompensation: vec3f,
}
`

export const blinnPhongMaterial=`
struct BlinnPhongMaterial {
    diffuseColor: vec3f,
    specularColor: vec3f,
    specularShininess: f32,
    specularStrength: f32,
}
`
