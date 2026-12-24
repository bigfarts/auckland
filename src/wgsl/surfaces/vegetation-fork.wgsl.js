// The lower scaffold has a measured profile only for well supported
// avenue stems. Its packed field is separate from the two kerb codes.
export const forkProfile=`
    let forkCode = floor(max(0f, vertexIn.instanceColor.x + 4f) / 320f);
    let woodData = vertexIn.instanceColor - vec3f(320f * forkCode, 0f, 0f);`

// The existing trunk scale shortens the pollard's first forks on taller
// trees. Measure the stretch against that compressed scale. The curve
// vanishes with zero slope at the root collar and before the first leaves.
export function lowerFork(shade){
  return `
        let level = vertexIn.position.y;
        if (forkCode > 0.5f && level > 0.544f && level < 2.55f) {
            let kind = floor(forkCode / 3f);
            let lengthen = forkCode - 3f * kind;
            let lean = select(kind, -1f, kind > 1.5f);
            let unit = treeFrame[1].y - 0.74f * max(0f, treeFrame[1].y - 1.244f);
            let t = min((level - 0.544f) / 0.826f, (2.55f - level) / 1.18f);
            let weight = t * t * (3f - 2f * t);
            let waist = lengthen * 0.104f;
            let reach = tangent * (lean * 0.174f) - waist * delta.xz;
            let rise = lengthen * (0.236f * unit);
            windShift += vec3f(reach.x, rise, reach.y) * weight;${shade?`
            // Inverse transpose of the local bend, up to a positive scalar.
            let slope = 6f * t * (1f - t) * select(-1f / 1.18f, 1f / 0.826f, level < 1.37f) / unit;
            let n = (vec4f(vertexOut.vNormal, 0f) * scene.viewMatrix).xyz;
            let xz = n.xz * (1f + rise * slope);
            let y = n.y * (1f - waist * weight) - dot(n.xz, reach) * slope;
            vertexOut.vNormal = normalize((scene.viewMatrix * vec4f(xz.x, y, xz.y, 0f)).xyz);`:''}
        }`
}
