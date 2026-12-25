// All survey-plane draws use the same wood displacement, including
// the detached tips and shadow passes. Keep the weather offset out of
// the bearing calculation so a limb can't migrate between survey lobes.
export const pollardPose=`
        let delta = branchSite - treeFrame[3].xyz;
        let girth2 = treeFrame[1][1u];
        let branchY = max(0f, delta.y / girth2);
        let lower = 1f - smoothstep(4.42f, 9.13f, branchY);
        let age2 = max(0f, girth2 - 1.244f);
        windShift.y -= min(4.48f, branchY) * lower * age2 * 0.74f;
        let tangent = normalize(treeFrame[0].xz);
        let phase2 = dot(treeFrame[3].xz, vec2f(2.341f, 1.697f));
        let along = dot(delta.xz, tangent);
        let bend = sin(0.611f * along + phase2 + 0.831f * branchY);
        let shift = 0.404f * bend * smoothstep(0.476f, 3.163f, branchY) * lower;
        let side2 = vec2f(-tangent.y, tangent.x);
        let across = dot(delta.xz, side2);
        let span = length(delta.xz);
        let lift2 = 0.439f * smoothstep(1.46f, 3.57f, span) + 0.881f * smoothstep(4.56f, 8.21f, span)
            + 0.61f * smoothstep(2.41f, 4.73f, span) * (1f - smoothstep(1.22f, 1.42f, girth2));
        let armY = delta.y + windShift.y;
        windShift.y += lift2 * (1f - smoothstep(3.584f, 7.972f, armY)) * smoothstep(1.06f, 2.02f, armY);
        let freeEnd = smoothstep(4.437f, 6.44f, delta.y + windShift.y) * lower;
        let wave = sin(0.463f * along + phase2 * 1.267f - 0.389f * across);
        let scaffold = tangent * shift + side2 * (0.388f * wave * freeEnd);
        let ripple = freeEnd * (0.316f * sin(0.367f * across + phase2 * 0.763f) + 0.166f * wave);
        windShift += vec3f(scaffold.x, ripple, scaffold.y);

        // The two upright-axis slots hold four six-bit bearings apiece.
        // Interpolate the nearest cardinal and diagonal without atan2.
        let slopes = vec2f(treeFrame[0].y, treeFrame[2].y);
        if (branchY > 1.4f && all(slopes < vec2f(0f)) && all(slopes >= vec2f(-0.00000095367431640625f))) {
            // Model matrices put a streamed block in the viewer frame.
            // Recover the survey bearing before selecting a lobe.
            let offset = delta.xz + scaffold;
            let p = mat2x2f(0.9240774f, -0.38220546f, 0.38220546f, 0.9240774f) * offset;
            let a = abs(p);
            let neg = select(vec2u(0u), vec2u(1u), p < vec2f(0f));
            let axis = select(2u * neg.x, 1u + 2u * neg.y, a.y > a.x);
            let corner = neg.x + 2u * neg.y;
            let raw = vec2u(-slopes * 17592186044416f) - vec2u(1u);
            let codes = raw >> (6u * vec2u(axis, corner));
            let radial = vec2f(codes & vec2u(3u));
            let reach = select(0.144f * radial, vec2f(0.368f) - 0.301f * radial, radial > vec2f(1.5f));
            let low = vec2f((codes >> vec2u(2u)) & vec2u(3u)) * 0.864f;
            let high = vec2f((codes >> vec2u(4u)) & vec2u(3u));
            let shoulder = select(high, vec2f(-1f), high > vec2f(2.5f)) * 0.66f;
            let crown = shoulder * (1f - smoothstep(8.12f, 10.31f, branchY));
            let rise = mix(low, crown, smoothstep(4.9f, 9.08f, branchY));
            let radius = max(a.x, a.y);
            let t = min(a.x, a.y) / max(0.01f, radius);
            let sideShift = offset * mix(reach.x, reach.y, t) * smoothstep(2.55f, 4.15f, branchY);
            let up = mix(rise.x, rise.y, t) * smoothstep(0.46f, 2.18f, radius);
            // Long low limbs can overhang a roof well before reaching
            // the main crown. Preserve the measured inner 2.17 m fork.
            let lever = smoothstep(2.55f, 4.15f, max(branchY, 0.91f * length(p)));
            windShift += vec3f(sideShift.x, up * lever, sideShift.y);
        }`
