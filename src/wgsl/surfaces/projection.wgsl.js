export const clipSpace=`
    // Convert to the render target orientation and WebGPU clip depth.
    vertexOut.position.y = -vertexOut.position.y;
    vertexOut.position.z = 0.5f * (vertexOut.position.z + vertexOut.position.w);
    return vertexOut;
`

export const sunProjection=`
    let shadowWorldNormal = transformNormalByInverseViewMatrix(transformedNormal, scene.viewMatrix);
    let shadowWorldPosition = worldPosition
        + vec4f((shadowWorldNormal * scene.directionalLightShadows[0].shadowNormalBias), 0f);
    vertexOut.vDirectionalShadowCoord = scene.directionalShadowMatrix[0] * shadowWorldPosition;
`

export const vertexToView=`
    let mvPosition = scene.modelViewMatrix * vec4f(transformed, 1f);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vViewPosition = -mvPosition.xyz;
`
