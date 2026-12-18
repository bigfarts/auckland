export const depth=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    let fragCoordZ = 0.5f * fragmentIn.vHighPrecisionZW.x / fragmentIn.vHighPrecisionZW.y + 0.5f;
    fragmentColor = vec4f(vec3(1f - fragCoordZ), scene.opacity);
    return fragmentColor;
}
`

export const depthCutout=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var diffuseColor = vec4f(1f);
    diffuseColor.w = scene.opacity;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let fragCoordZ = 0.5f * fragmentIn.vHighPrecisionZW.x / fragmentIn.vHighPrecisionZW.y + 0.5f;
    fragmentColor = vec4f(vec3(1f - fragCoordZ), scene.opacity);
    return fragmentColor;
}
`

export const depthTinted=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        var h = fract(floor(fragmentIn.position.xyx) * 0.1031f);
        h += vec3(dot(h, h.yzx + vec3(33.33f)));
        let transition = fract((h.x + h.y) * h.z + fragmentIn.foliagePhase);
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    let fragCoordZ = 0.5f * fragmentIn.vHighPrecisionZW.x / fragmentIn.vHighPrecisionZW.y + 0.5f;
    fragmentColor = vec4f(vec3(1f - fragCoordZ), scene.opacity);
    return fragmentColor;
}
`

export const depthTreeBush=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var diffuseColor = vec4f(1f);
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        var h = fract(floor(fragmentIn.position.xyx) * 0.1031f);
        h += vec3(dot(h, h.yzx + vec3(33.33f)));
        let transition = fract((h.x + h.y) * h.z + fragmentIn.foliagePhase);
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    diffuseColor.w = scene.opacity;
    let sampledDiffuseColor = textureSample(mapMap, mapSampler, fragmentIn.vMapUv);
    diffuseColor *= sampledDiffuseColor;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let fragCoordZ = 0.5f * fragmentIn.vHighPrecisionZW.x / fragmentIn.vHighPrecisionZW.y + 0.5f;
    fragmentColor = vec4f(vec3(1f - fragCoordZ), scene.opacity);
    return fragmentColor;
}
`

export const depthTreeFlax0=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        var h = fract(floor(fragmentIn.position.xyx) * 0.1031f);
        h += vec3(dot(h, h.yzx + vec3(33.33f)));
        let transition = fract((h.x + h.y) * h.z + fragmentIn.foliagePhase);
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    let pepperLeaf = fragmentIn.leafUV.y < -6f;
    let result2 = fragmentIn.leafUV.y + 0.25f;
    let pepperPoint = vec2f(fragmentIn.leafUV.x - 0.5f, result2 - floor(result2 / 2f) * 2f - 0.25f);
    if (pepperLeaf) {
        let leaflet = -4f - floor((fragmentIn.leafUV.y + 0.25f) * 0.5f);
        if (leaflet > 8.5f) {
            var p = pepperPoint;
            p.x *= select(1f, -1f, leaflet - floor(leaflet / 2f) * 2f > 0.5f);
            let a = p - vec2f(0.116f + 0.141f * fract(leaflet * 0.73f),
                0.222f + 0.378f * fract(leaflet * 0.319f));
            let b = p - vec2f(-0.148f, 0.552f) + sin(vec2f(4.15f, 3.6f) * leaflet) * 0.062f;
            let s = length(a * vec2f(1.063f, 0.811f));
            var scars = s - 0.028f - 0.013f * sin(leaflet + 0.4f) - 0.005f * sin(a.x * 117f - a.y * 61f);
            if (leaflet > 11.5f) {
                scars = min(scars, length(b * vec2f(0.88f, 1.13f)) - 0.04f - 0.009f * sin(b.y * 82f));
            }
            if (leaflet > 13.5f) {
                scars = min(scars, length(a + vec2f(0.038f, 0.083f)) - 0.021f);
            }
            if (scars < 0f) {
                discard;
            }
        }
    }
    let fragCoordZ = 0.5f * fragmentIn.vHighPrecisionZW.x / fragmentIn.vHighPrecisionZW.y + 0.5f;
    fragmentColor = vec4f(vec3(1f - fragCoordZ), scene.opacity);
    return fragmentColor;
}
`

export const treeSilver0Depth=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        var h = fract(floor(fragmentIn.position.xyx) * 0.1031f);
        h += vec3(dot(h, h.yzx + vec3(33.33f)));
        let transition = fract((h.x + h.y) * h.z + fragmentIn.foliagePhase);
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    let leaflet = fragmentIn.leafUV.x >= 0f && fragmentIn.leafUV.x < 3.5f;
    let uBlade = fragmentIn.leafUV.x - step(1.5f, fragmentIn.leafUV.x) * 2f;
    let tx = 2f * uBlade - 1f;
    let rx = abs(tx);
    let ty = fragmentIn.leafUV.y;
    let fineLeaf = 1f - smoothstep(0.133f, 0.961f, fwidth(tx) + 1.36f * fwidth(ty));
    let lobePhase = 6.57f * ty - 0.369f * rx - 0.169f * tx;
    let pairs = abs(fract(lobePhase) - 0.5f);
    if (leaflet) {
        var outside = (0.237f + 0.763f * smoothstep(0f, 0.169f, ty)) * (1f - 0.962f * smoothstep(0.451f, 1.037f,
                ty));
        let dent = smoothstep(0.221f, 0.49f, pairs);
        outside *= 0.983f - 0.351f * mix(0.327f, dent, fineLeaf);
        if (rx > outside) {
            discard;
        }
    }
    let fragCoordZ = 0.5f * fragmentIn.vHighPrecisionZW.x / fragmentIn.vHighPrecisionZW.y + 0.5f;
    fragmentColor = vec4f(vec3(1f - fragCoordZ), scene.opacity);
    return fragmentColor;
}
`

export const treeLaminaDepth=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var diffuseColor = vec4f(1f);
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        var h = fract(floor(fragmentIn.position.xyx) * 0.1031f);
        h += vec3(dot(h, h.yzx + vec3(33.33f)));
        let transition = fract((h.x + h.y) * h.z + fragmentIn.foliagePhase);
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    diffuseColor.w = scene.opacity;
    if (fragmentIn.leafUV.x >= 0f) {
        diffuseColor.w *= textureSample(mapMap, mapSampler, fragmentIn.vMapUv).w;
    }
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let fragCoordZ = 0.5f * fragmentIn.vHighPrecisionZW.x / fragmentIn.vHighPrecisionZW.y + 0.5f;
    fragmentColor = vec4f(vec3(1f - fragCoordZ), scene.opacity);
    return fragmentColor;
}
`

export const marinaCollarDepth=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var diffuseColor = vec4f(1f);
    diffuseColor.w = scene.opacity;
    diffuseColor.w *= textureSample(alphaMapTexture, alphaMapSampler, fragmentIn.vAlphaMapUv).y;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let fragCoordZ = 0.5f * fragmentIn.vHighPrecisionZW.x / fragmentIn.vHighPrecisionZW.y + 0.5f;
    fragmentColor = vec4f(vec3(1f - fragCoordZ), scene.opacity);
    return fragmentColor;
}
`

export const treeLaminaDepthLow=`
@fragment
fn main(fragmentIn: FragmentInput) -> @location(0) vec4f {
    var fragmentColor: vec4f;
    var diffuseColor = vec4f(1f);
    if (fragmentIn.foliageLevel.x > 0.0001f || fragmentIn.foliageLevel.y < 0.9999f) {
        var h = fract(floor(fragmentIn.position.xyx) * 0.1031f);
        h += vec3(dot(h, h.yzx + vec3(33.33f)));
        let transition = fract((h.x + h.y) * h.z + fragmentIn.foliagePhase);
        if (transition < fragmentIn.foliageLevel.x || transition >= fragmentIn.foliageLevel.y) {
            discard;
        }
    }
    diffuseColor.w = scene.opacity;
    if (diffuseColor.w < scene.alphaTest) {
        discard;
    }
    let fragCoordZ = 0.5f * fragmentIn.vHighPrecisionZW.x / fragmentIn.vHighPrecisionZW.y + 0.5f;
    fragmentColor = vec4f(vec3(1f - fragCoordZ), scene.opacity);
    return fragmentColor;
}
`
