import {forkProfile,lowerFork} from './vegetation-fork.wgsl.js'
import * as Projection from './projection.wgsl.js'

export const depth=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    let transformed = vertexIn.position;
    let mvPosition = scene.modelViewMatrix * vec4f(transformed, 1f);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`

export const depthBark=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformed = vertexIn.position;
    let mvPosition = scene.modelViewMatrix * vec4f(transformed, 1f);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`

export const depthTinted=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    var transformed = vertexIn.position;
    let result = vertexIn.instanceColor.y < 0f;
    var condition = result;
    if (result) {
        let result2 = vertexIn.position.y < 0.544f;
        var condition2 = result2;
        if (!result2) {
            condition2 = vertexIn.instanceColor.y < -456.5f && vertexIn.position.y
                * instanceMatrix[1][1u] < 0.741f;
        }
        var condition3 = condition2;
        if (!condition2) {
            condition3 = vertexIn.instanceColor.y < -1245640.5f && vertexIn.position.y
                * instanceMatrix[1][1u] < 2.829f;
        }
        condition = condition3;
    }
    if (condition) {
        let mode = floor((-1f - vertexIn.instanceColor.y) / 152f);
        let unit = instanceMatrix[1][1u];
        let axes = mat2x2f(vec2f(instanceMatrix[0].xz), vec2f(instanceMatrix[2].xz));
        let crossSection = axes * vertexIn.position.xz;
        let radial = crossSection + instanceMatrix[1].xz * vertexIn.position.y;
        var slide = vec2f(0f);
        var bury = 0f;
        var grade = vertexIn.instanceColor.xz;
        if (mode == 2f) {
            let taper = smoothstep(0.068f, 0.384f, -vertexIn.position.y);
            slide = radial * (-0.794f * taper);
            bury = 0.298f * taper;
        } else {
            if (mode >= 3f) {
                let modeValue = mode - 3f;
                let edge = modeValue - floor(modeValue / 8192f) * 8192f;
                let rail = floor((mode - 3f) / 8192f) * 0.348f;
                let bearing = (edge - floor(edge / 64f) * 64f) * 0.09817477f;
                let axis = vec2f(cos(bearing), sin(bearing));
                let room = floor(edge / 64f) * 0.016f;
                let reach = max(0f, dot(axis, radial) - 0.64f * room);
                slide = -axis * reach * reach / vec2(0.36f * room + reach) * (1f - smoothstep(0.177f, 0.741f,
                        vertexIn.position.y * unit - rail));
                if (grade.x > 6f) {
                    let code = floor(grade * 0.25f + vec2(0.5f));
                    grade -= code * 4f;
                    let turn = (code.x - 2f) * 0.09817477f;
                    let side = vec2f(cos(turn), sin(turn));
                    let limit = (code.y - 2f) * 0.016f;
                    let excess = max(0f, dot(side, radial + slide) - 0.64f * limit);
                    slide -= side * excess * excess / vec2(0.36f * limit + excess) * (1f - smoothstep(0.177f,
                            0.741f, vertexIn.position.y * unit));
                }
            }
        }
        let height = dot(grade, crossSection + slide);
        let anchor = smoothstep(-1.218f, -0.507f, vertexIn.position.y) * (1f - smoothstep(-0.021f, 0.544f,
                vertexIn.position.y));
        let rise = (anchor * clamp(height, -1.634f, 0.249f) - bury) / unit;
        transformed.y += rise;
        let transformedValue = transformed.xz + akuInverse2(axes) * (slide - instanceMatrix[1].xz * rise);
        transformed.x = transformedValue.x;
        transformed.z = transformedValue.y;
        if (mode == 1f) {
            transformed.y = max(transformed.y, -0.413f / unit);
        }
    }
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(false);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    var windShift = vec3f(0f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = 0f;
    let treeFrame = scene.modelMatrix * instanceMatrix;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`

export const treeWoodPlane0Depth=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
${forkProfile}
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    var transformed = vertexIn.position;
    let result = vertexIn.instanceColor.y < 0f;
    var condition = result;
    if (result) {
        let result2 = vertexIn.position.y < 0.544f;
        var condition2 = result2;
        if (!result2) {
            condition2 = vertexIn.instanceColor.y < -456.5f && vertexIn.position.y
                * instanceMatrix[1][1u] < 0.741f;
        }
        var condition3 = condition2;
        if (!condition2) {
            condition3 = vertexIn.instanceColor.y < -1245640.5f && vertexIn.position.y
                * instanceMatrix[1][1u] < 2.829f;
        }
        condition = condition3;
    }
    if (condition) {
        let mode = floor((-1f - vertexIn.instanceColor.y) / 152f);
        let unit = instanceMatrix[1][1u];
        let axes = mat2x2f(vec2f(instanceMatrix[0].xz), vec2f(instanceMatrix[2].xz));
        let crossSection = axes * vertexIn.position.xz;
        let radial = crossSection + instanceMatrix[1].xz * vertexIn.position.y;
        var slide = vec2f(0f);
        var bury = 0f;
        var grade = woodData.xz;
        if (mode == 2f) {
            let taper = smoothstep(0.068f, 0.384f, -vertexIn.position.y);
            slide = radial * (-0.794f * taper);
            bury = 0.298f * taper;
        } else {
            if (mode >= 3f) {
                let modeValue = mode - 3f;
                let edge = modeValue - floor(modeValue / 8192f) * 8192f;
                let rail = floor((mode - 3f) / 8192f) * 0.348f;
                let bearing = (edge - floor(edge / 64f) * 64f) * 0.09817477f;
                let axis = vec2f(cos(bearing), sin(bearing));
                let room = floor(edge / 64f) * 0.016f;
                let reach = max(0f, dot(axis, radial) - 0.64f * room);
                slide = -axis * reach * reach / vec2(0.36f * room + reach) * (1f - smoothstep(0.177f, 0.741f,
                        vertexIn.position.y * unit - rail));
                if (grade.x > 6f) {
                    let code = floor(grade * 0.25f + vec2(0.5f));
                    grade -= code * 4f;
                    let turn = (code.x - 2f) * 0.09817477f;
                    let side = vec2f(cos(turn), sin(turn));
                    let limit = (code.y - 2f) * 0.016f;
                    let excess = max(0f, dot(side, radial + slide) - 0.64f * limit);
                    slide -= side * excess * excess / vec2(0.36f * limit + excess) * (1f - smoothstep(0.177f,
                            0.741f, vertexIn.position.y * unit));
                }
            }
        }
        let height = dot(grade, crossSection + slide);
        let anchor = smoothstep(-1.218f, -0.507f, vertexIn.position.y) * (1f - smoothstep(-0.021f, 0.544f,
                vertexIn.position.y));
        let rise = (anchor * clamp(height, -1.634f, 0.249f) - bury) / unit;
        transformed.y += rise;
        let transformedValue = transformed.xz + akuInverse2(axes) * (slide - instanceMatrix[1].xz * rise);
        transformed.x = transformedValue.x;
        transformed.z = transformedValue.y;
        if (mode == 1f) {
            transformed.y = max(transformed.y, -0.413f / unit);
        }
    }
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(false);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    var windShift = vec3f(0f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = 0f;
    let treeFrame = scene.modelMatrix * instanceMatrix;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    }
    if (vertexIn.standLayer - floor(vertexIn.standLayer / 16f) * 16f > 12.5f) {
        let delta = branchSite - treeFrame[3].xyz;
        let girth = treeFrame[1][1u];
        let branchY = max(0f, delta.y / girth);
        let lower = 1f - smoothstep(4.42f, 9.13f, branchY);
        let age = max(0f, girth - 1.244f);
        windShift.y -= min(4.48f, branchY) * lower * age * 0.74f;
        let tangent = normalize(treeFrame[0].xz);
        let phase = dot(treeFrame[3].xz, vec2f(2.341f, 1.697f));
        let along = dot(delta.xz, tangent);
        let bend = sin(0.611f * along + phase + 0.831f * branchY);
        let shift = 0.404f * bend * smoothstep(0.476f, 3.163f, branchY) * lower;
        let windShiftValue = windShift.xz + tangent * shift;
        windShift.x = windShiftValue.x;
        windShift.z = windShiftValue.y;
        let side2 = vec2f(-tangent.y, tangent.x);
        let across = dot(delta.xz, side2);
        let span = length(delta.xz);
        let lift = 0.439f * smoothstep(1.46f, 3.57f, span) + 0.881f * smoothstep(4.56f, 8.21f, span)
            + 0.61f * smoothstep(2.41f, 4.73f, span) * (1f - smoothstep(1.22f, 1.42f, girth));
        let armY = delta.y + windShift.y;
        windShift.y += lift * (1f - smoothstep(3.584f, 7.972f, armY)) * smoothstep(1.06f, 2.02f, armY);
        let freeEnd = smoothstep(4.437f, 6.44f, delta.y + windShift.y) * lower;
        let wave = sin(0.463f * along + phase * 1.267f - 0.389f * across);
        let windShiftValue2 = windShift.xz + side2 * (0.388f * wave * freeEnd);
        windShift.x = windShiftValue2.x;
        windShift.z = windShiftValue2.y;
        windShift.y += freeEnd * (0.316f * sin(0.367f * across + phase * 0.763f) + 0.166f * wave);
${lowerFork(false)}
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`

export const treeWoodStone0Depth=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(false);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    mvPosition = scene.modelViewMatrix * mvPosition;
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`

export const treeBushDepth=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(false);
    let attachment = (scene.modelMatrix * instanceMatrix * vec4f(vertexIn.shootRoot.xyz, 1f)).xyz;
    let gap = distance(scene.plantEye, attachment);
    let tipRadius = mix(scene.innerRange, scene.tipRange, vertexIn.shootRoot.w);
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, gap);
    let close = smoothstep(0.696f, 1.567f, gap);
    let transformed = mix(vertexIn.shootRoot.xyz, vertexIn.position, vec3(mix(0.598f * close, 1f, fade)));
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.337f, length(vertexIn.position - vertexIn.shootRoot.xyz));
    let treeFrame = scene.modelMatrix * instanceMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`

export const depthTreeFlax0=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    var transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    var bloom = 1f;
    if (vertexIn.uv.x <= -32768f) {
        let habit = floor(-vertexIn.uv.x / 32768f);
        let result = -vertexIn.uv.x;
        let floorResult = floor(vertexIn.uv.y / 512f);
        let anchor = (vec3f(result - floor(result / 512f) * 512f, vertexIn.uv.y - floor(vertexIn.uv.y / 512f)
                * 512f, floorResult - floor(floorResult / 512f) * 512f) - vec3f(256f, 60f, 256f)) * 0.025f;
        let floorResult2 = floor(-vertexIn.uv.x / 512f);
        vertexOut.leafUV = vec2f((floorResult2 - floor(floorResult2 / 64f) * 64f - 1f) / 62f,
            floor(vertexIn.uv.y / 262144f) / 63f);
        let root = floor((scene.modelMatrix * instanceMatrix[3]).xz * 2f + vec2(0.5f));
        let phase = fract(dot(fract(root * vec2f(0.1031f, 0.11369f)), vec2f(6.731f, 8.731f)));
        let delay = fract(dot(anchor, vec3f(0.712f, 0.217f, 0.541f)));
        let offset = 24f * (phase - 0.5f) + 19f * (delay - 0.5f);
        let offsetValue = scene.gardenDay + 182.5f + offset;
        let d = offsetValue - floor(offsetValue / 365f) * 365f - 182.5f;
        if (habit == 1f) {
            bloom = gardenWindow(vec4f(-48f, -9f, 63f, 101f), d);
        } else {
            if (habit == 2f) {
                bloom = gardenWindow(vec4f(-67f, -18f, 132f, 169f), d);
            } else {
                if (habit == 3f) {
                    bloom = gardenWindow(vec4f(-117f, -76f, 112f, 155f), d);
                } else {
                    if (habit == 4f) {
                        bloom = gardenWindow(vec4f(-119f, -73f, 131f, 170f), d);
                    } else {
                        if (habit == 5f) {
                            let dValue = d + 109f;
                            let t = dValue - floor(dValue / 365f) * 365f;
                            if (delay < 0.32f) {
                                bloom = 0.786f;
                            } else {
                                bloom = mix(0.387f, 1f, gardenWindow(vec4f(0f, 49f, 317f, 365f), t));
                            }
                        } else {
                            if (habit == 6f) {
                            } else {
                                if (habit == 7f) {
                                    let dValue2 = d + 365f;
                                    bloom = gardenWindow(vec4f(96f, 146f, 277f, 316f),
                                        dValue2 - floor(dValue2 / 365f) * 365f);
                                } else {
                                    if (habit == 8f) {
                                        let dValue3 = d + 365f;
                                        let growing = dValue3 - floor(dValue3 / 365f) * 365f;
                                        if (delay < 0.194f) {
                                            bloom = 0.913f;
                                        } else {
                                            bloom = gardenWindow(vec4f(17f, 152f, 316f, 357f), growing);
                                        }
                                    } else {
                                        if (habit == 9f) {
                                            bloom = gardenWindow(vec4f(-64f, -21f, 39f, 76f), d);
                                        } else {
                                            if (habit == 10f) {
                                                let dValue4 = d + 365f;
                                                let growing2 = dValue4 - floor(dValue4 / 365f) * 365f;
                                                if (phase < 0.513f) {
                                                    bloom = gardenWindow(vec4f(41f, 78f, 145f, 199f), growing2);
                                                } else {
                                                    bloom = 0f;
                                                }
                                            } else {
                                                if (habit == 12f) {
                                                    let dValue5 = d - 49f;
                                                    bloom = gardenWindow(vec4f(124f, 173f, 353f, 399f),
                                                        dValue5 - floor(dValue5 / 365f) * 365f + 49f);
                                                } else {
                                                    if (habit == 13f) {
                                                        bloom = gardenWindow(vec4f(-112f, -69f, 39f, 94f), d);
                                                    } else {
                                                        let rose = smoothstep(0.592f, 0.691f, phase);
                                                        let summer = gardenWindow(vec4f(-78f, -42f, 14f, 47f),
                                                            d - 16f * rose);
                                                        let autumn = gardenWindow(vec4f(67f, 98f, 124f, 151f),
                                                            d - 7f * rose);
                                                        bloom = max(summer, select(0f, autumn, delay < 0.224f
                                                                + 0.294f * rose));
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        transformed = mix(anchor, transformed, vec3(bloom));
    }
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(false);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 1.861f, vertexIn.position.y);
    let treeFrame = scene.modelMatrix * instanceMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    if (bloom < 0.006f) {
        vertexOut.position = vec4f(0f, 0f, -2f, 1f);
    }
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`

export const depthTreeSilver0=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    let transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(false);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 1.861f, vertexIn.position.y);
    let treeFrame = scene.modelMatrix * instanceMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`

export const treeNeedles0Depth=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(false);
    let attachment = (scene.modelMatrix * instanceMatrix * vec4f(vertexIn.shootRoot.xyz, 1f)).xyz;
    let gap = distance(scene.plantEye, attachment);
    let tipRadius = mix(scene.innerRange, scene.tipRange, vertexIn.shootRoot.w);
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, gap);
    let close = smoothstep(0.696f, 1.567f, gap);
    let transformed = mix(vertexIn.shootRoot.xyz, vertexIn.position, vec3(mix(0.531f * close, 1f, fade)));
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.337f, length(vertexIn.position - vertexIn.shootRoot.xyz));
    let treeFrame = scene.modelMatrix * instanceMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`

export const depthTreeGarden1=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    vertexOut.position = vec4f(0f, 0f, 0f, 1f);
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    foliageCoverage(false);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 1.861f, vertexIn.position.y);
    let treeFrame = scene.modelMatrix * instanceMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`

export const treeSpinesDepth=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    var instanceMatrix: mat4x4f;
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    var transformed = vertexIn.position;
    vertexOut.leafUV = vertexIn.uv;
    vertexOut.foliagePhase = fract(dot(scene.projectionMatrix[2].xy, vec2f(847.293f, 1324.71f)));
    vertexOut.foliageLevel = vec2f(0f, 1f);
    let tipRadius = scene.tipRange;
    let fade = smoothstep(0.52f * tipRadius, tipRadius + 0.001f, distance(scene.plantEye,
            (scene.modelMatrix * instanceMatrix[3]).xyz));
    transformed *= sqrt(1f - fade);
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    let branchSite = (scene.modelMatrix * mvPosition).xyz;
    let anchored = smoothstep(0f, 0.361f, length(vertexIn.position));
    let treeFrame = scene.modelMatrix;
    var windShift: vec3f;
    if (scene.groveWeather > 0.5f) {
        windShift = bentShoot(treeFrame[3].xyz, treeFrame[1][1u] * 10f, branchSite, anchored);
    } else {
        let gust = sin(scene.windTime * 1.4f + dot(branchSite, vec3f(0.45f, 0.14f, 0.21f)));
        let ripple = sin(scene.windTime * 3.3f + dot(branchSite, vec3f(2.61f, 1.7f, 0.97f)));
        let intensity = 0.61f + 0.39f * sin(scene.windTime * 0.91f + branchSite.z * 0.28f);
        let drift = anchored * (gust * 0.031f + ripple * 0.008f) * intensity * smoothstep(0f, 1.35f,
            scene.windTime);
        windShift = vec3f(1f, 0.35f, 0.46f) * drift;
    }
    mvPosition = scene.modelViewMatrix * mvPosition;
    mvPosition = vec4f(mvPosition.xyz + mat3x3f(scene.viewMatrix[0].xyz, scene.viewMatrix[1].xyz,
            scene.viewMatrix[2].xyz) * windShift, mvPosition.w);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`

export const lampDepth=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    var instanceMatrix: mat4x4f;
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    let transformed = vertexIn.position;
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    mvPosition = scene.modelViewMatrix * mvPosition;
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`

export const marinaCollarDepth=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    vertexOut.vAlphaMapUv = (scene.alphaMapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformed = vertexIn.position;
    let mvPosition = scene.modelViewMatrix * vec4f(transformed, 1f);
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`

export const lampDepthTinted=`
@vertex
fn main(vertexIn: VertexInput) -> VertexOutput {
    var vertexOut: VertexOutput;
    var instanceMatrix: mat4x4f;
    instanceMatrix = mat4x4f(vec4f(vertexIn.instanceMatrix_col_0_), vec4f(vertexIn.instanceMatrix_col_1_),
        vec4f(vertexIn.instanceMatrix_col_2_), vec4f(vertexIn.instanceMatrix_col_3_));
    vertexOut.vMapUv = (scene.mapTransform * vec3f(vertexIn.uv, 1f)).xy;
    let transformed = vertexIn.position;
    var mvPosition = instanceMatrix * vec4f(transformed, 1f);
    mvPosition = scene.modelViewMatrix * mvPosition;
    vertexOut.position = scene.projectionMatrix * mvPosition;
    vertexOut.vHighPrecisionZW = vertexOut.position.zw;
${Projection.clipSpace}
}
`
