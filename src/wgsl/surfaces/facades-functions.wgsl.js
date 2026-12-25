export const transformNormalByInverseViewMatrix=`
fn transformNormalByInverseViewMatrix(normal: vec3f, viewMatrix: mat4x4f) -> vec3f {
    return normalize((vec4f(normal.xyz, 0f) * viewMatrix).xyz);
}
`

export const perturbNormalArb=`
fn perturbNormalArb(surf_pos: vec3f, surf_norm: vec3f, dHdxy: vec2f, faceDirection: f32) -> vec3f {
    let vSigmaX = normalize(dpdx(surf_pos));
    let vSigmaY = normalize(dpdy(surf_pos));
    let vN = surf_norm;
    let R1_ = cross(vSigmaY, vN);
    let R2_ = cross(vN, vSigmaX);
    let fDet = dot(vSigmaX, R1_) * faceDirection;
    let vGrad = (R1_ * dHdxy.x + R2_ * dHdxy.y) * sign(fDet);
    return normalize(surf_norm * abs(fDet) - vGrad);
}
`

export const dHdxyFwd=`
fn dHdxy_fwd() -> vec2f {
    let dSTdx = dpdx(fragmentIn.vBumpMapUv);
    let dSTdy = dpdy(fragmentIn.vBumpMapUv);
    let Hll = scene.bumpScale * textureSample(bumpMapTexture, bumpMapSampler, fragmentIn.vBumpMapUv).x;
    let dBx = scene.bumpScale * textureSample(bumpMapTexture, bumpMapSampler, fragmentIn.vBumpMapUv + dSTdx).x
        - Hll;
    let dBy = scene.bumpScale * textureSample(bumpMapTexture, bumpMapSampler, fragmentIn.vBumpMapUv + dSTdy).x
        - Hll;
    return vec2f(dBx, dBy);
}
`

export const discEnergy=`
fn discEnergy() -> vec3f {
    return scene.solarFlux * (1f - 0.847f * scene.sunOcclusion) * smoothstep(-0.009f, 0.012f, scene.sunVector.y);
}
`

export const fresnelPower=`
fn fresnelPower(c: f32) -> f32 {
    let m = 1f - clamp(c, 0f, 1f);
    let n = m * m;
    return n * n * m;
}
`

export const lampPalette=`
fn lampPalette(choice: f32, house: bool) -> vec3f {
    let amber = mix(vec3f(1f, 0.382f, 0.128f), vec3f(1f, 0.765f, 0.512f),
        vec3(smoothstep(0.03f, 0.743f, choice)));
    let white = mix(vec3f(1f, 0.893f, 0.689f), vec3f(0.779f, 0.91f, 1f),
        vec3(smoothstep(0.523f, 0.987f, choice)));
    return mix(amber, white, vec3(smoothstep(select(0.197f, 0.839f, house), select(0.652f, 0.993f, house),
                choice)));
}
`

export const tenantRandom=`
fn tenantRandom(a: vec2f) -> f32 {
    var f = fract(a.xyx * vec3f(0.13791f, 0.11923f, 0.10339f));
    f += vec3(dot(f, f.zxy + vec3(33.33f)));
    return fract((f.y + f.z) * f.x);
}
`

export const tenancy=`
fn tenancy(form: f32, key: f32, panes: vec2f, footprint: f32) -> vec3f {
    let shop = (form >= 16f && form < 25f) || (form >= 26f && form < 32f);
    let house = form == 5f || form == 6f || (form >= 11f && form < 16f);
    let deck = form == 9f;
    let shed = form == 7f || form == 25f;
    let storey = max(0f, floor(panes.y));
    let row = tenantRandom(vec2f(storey, key + 16.27f));
    let cluster = tenantRandom(vec2f(12.73f, key + 0.22f));
    var widthChoice: f32;
    if (shop) {
        widthChoice = 96f;
    } else {
        if (house) {
            widthChoice = select(2f, 1f, form > 10f);
        } else {
            widthChoice = 2f + floor(5f * cluster);
        }
    }
    let width = widthChoice;
    let grouping = floor((panes.x + floor(width * row)) / width);
    let bay = vec2f(grouping + key * 3.275f, storey);
    let unit = tenantRandom(bay + vec2(1.6f));
    let value = tenantRandom(bay + vec2(17.68f));
    let choice = tenantRandom(bay + vec2(8.83f));
    let result = scene.localHours + 20f;
    let h = result - floor(result / 24f) * 24f + 4f;
    let breakfast = smoothstep(4.21f, 7.71f, h);
    let office = breakfast * (1f - smoothstep(17.65f, 22.82f, h));
    let trade = breakfast * (1f - smoothstep(19.37f, 23.49f, h));
    let evening = breakfast * (1f - smoothstep(21.21f, 25.38f, h));
    var choice2: f32;
    if (house) {
        choice2 = 0.044f + 0.621f * evening;
    } else {
        var choice3: f32;
        if (shop) {
            choice3 = 0.207f + 0.733f * trade;
        } else {
            var choice4: f32;
            if (deck) {
                choice4 = 0.963f;
            } else {
                if (shed) {
                    choice4 = 0.093f + 0.416f * office;
                } else {
                    choice4 = 0.121f + 0.383f * office + 0.195f * trade;
                }
            }
            choice3 = choice4;
        }
        choice2 = choice3;
    }
    let chance = choice2;
    let mixRow = select(0.387f, 0.187f, house);
    let range = 1f - mixRow;
    let cutoff = 0.5f * mixRow / range;
    var thresholdChoice: f32;
    if (chance < cutoff) {
        thresholdChoice = sqrt(2f * chance * range * mixRow);
    } else {
        if (chance > 1f - cutoff) {
            thresholdChoice = 1f - sqrt(2f * (1f - chance) * range * mixRow);
        } else {
            thresholdChoice = chance * range + 0.5f * mixRow;
        }
    }
    let threshold = thresholdChoice;
    let floorKey = mix(unit, row, mixRow);
    let on = 1f - smoothstep(threshold - 0.043f, threshold + 0.029f, floorKey);
    let detail = 1f - smoothstep(0.411f, 1.711f, footprint);
    let level = mix(chance * 0.64f, on, detail);
    var choice5: f32;
    if (house) {
        choice5 = 0.292f;
    } else {
        var choice6: f32;
        if (shop) {
            choice6 = 0.622f;
        } else {
            if (deck) {
                choice6 = 0.063f;
            } else {
                choice6 = select(0.368f, 0.157f, shed);
            }
        }
        choice5 = choice6;
    }
    let intensity = choice5 * (0.561f + 0.976f * value);
    var lamp = lampPalette(0.614f * choice + 0.214f * cluster + 0.172f * row, house);
    if (shop) {
        // Commercial strips give a more neutral white than domestic
        // lamps. Preserve the tint variation and warmer counter lighting.
        // Adjust before exposure compensation so it holds through dusk.
        let warm = form == 18f || form == 19f || form == 22f || form == 30f;
        let luma = dot(lamp, vec3f(0.2126f, 0.7152f, 0.0722f));
        let strip = vec3f(1.029f, 0.997f, 0.941f) * luma;
        lamp = mix(lamp, strip, vec3(select(0.913f, 0.654f, warm))) * 0.562f;
    } else if (deck) {
        lamp = vec3f(0.947f, 0.829f, 0.643f);
    }
    return luminous(lamp * level * intensity);
}
`

export const sunnyPane=`
fn sunnyPane(ray: vec3f, cosine: f32, distortion: f32, clear: f32) -> vec3f {
    if (scene.weatherMode < 0.5f || clear < 0.002f) {
        return vec3f(0f);
    }
    let d = clamp(dot(normalize(ray), scene.sunVector), 0f, 1f);
    if (d < 0.718f) {
        return vec3f(0f);
    }
    let rough = clamp(distortion, 0f, 1f);
    let power = mix(3807f, 594f, rough);
    let core = 0.0138f * power * exp2((d - 1f) * 1.443f * power);
    let glow = (1.53f + 2.27f * scene.twilightResponse) * exp2((d - 1f) * 129f);
    let haze = 1.936f * scene.twilightResponse * exp2((d - 1f) * 14.3f);
    let glass = 0.167f + 0.837f * fresnelPower(cosine);
    return discEnergy() * glass * (core + glow + haze) * clear;
}
`

export const stockOrigin=`
fn stockOrigin(i: f32) -> vec2f {
    return vec2f(i - floor(i / 5f) * 5f, 11f - floor(i / 5f));
}
`

export const homeLayer=`
fn homeLayer(id: f32, metres: vec2f, footprint: f32) -> vec4f {
    let scale = vec2f(0.1953125f, 0.390625f);
    let p = vec2f(0.5f, 0f) + metres * scale;
    let width = f32(vec2i(textureDimensions(shopStockMap, 0i)).x) * 0.2f;
    let lod = clamp(log2(max(1f, width * footprint * scale.x)), 0f, 3.26f);
    let padding = vec2f(1.39f, 2.78f) * exp2(ceil(lod)) / vec2(width);
    let q = clamp(p, padding, vec2(1f) - padding);
    let stockOriginResult = stockOrigin(id);
    return textureSampleLevel(shopStockMap, shopStockSampler, (stockOriginResult + q) * vec2f(0.2f, 0.083333336f),
        lod);
}
`

// The last five tiles of the inventory hold three walls and two
// alpha-matted furniture layers. The offices use their existing joinery
// and reception desks from the same atlas. All planes are in metres.
export const roomSurfaces=`
fn roomSurfaces(origin: vec2f, slope: vec2f, extent: vec3f, stop: f32, vertical: bool,
        apartment: bool, classroom: bool, tenant: f32, pixel: f32) -> vec4f {
    // A partition turns the ray onto a side wall. Reproject along depth
    // there so that shelves stay attached as the camera passes the pane.
    let flip = select(-1f, 1f, tenant < 0.531f);
    let offset = fract(tenant * 19.317f) - 0.5f;
    let suite = floor(tenant * 3f);
    var finish = vec4f(0f);
    if (vertical) {
        let hit = origin + stop * slope;
        let side = stop < extent.z;
        let across = select(hit.x / extent.x, 2f * stop / extent.z - 1f, side);
        var x = 2.31f * flip * across + 0.379f * offset;
        let y = hit.y / extent.y;
        let office = select(0f, 5f, tenant > 0.357f);
        var plan = select(office, 55f + suite, apartment);
        // Keep screens and cabinetry on one wall. One side return is
        // painted; the other has a doorway or the narrow bookcase only.
        var coverage = 1f;
        if (classroom) {
            // The board occupies a single wall. Scale it in metres so
            // the clock remains round in narrow or angled openings.
            plan = 16f;
            let onSide = tenant < 0.468f;
            let visible = side == onSide && (!side || hit.x * flip > 0f);
            let span = select(extent.x, 0.5f * extent.z, side);
            x = 2.56f * flip * across * span / extent.y + 0.17f * offset;
            coverage = select(0f, 1f - smoothstep(2.31f, 2.54f, abs(x)), visible);
        } else if (side) {
            if (hit.x * flip < 0f) {
                coverage = 0f;
            } else if (apartment) {
                let bookcase = suite == 1f;
                let local = stop - 0.57f * extent.z;
                let span = select(0.893f, 1.029f, bookcase);
                plan = select(56f, 57f, bookcase);
                x = select(1.432f, -1.3f, bookcase) + local * flip;
                coverage = 1f - smoothstep(span - 0.118f, span + pixel, abs(local));
            } else {
                plan = 5f - office;
            }
        }
        var colour = mix(vec3f(0.262f, 0.233f, 0.217f), vec3f(0.422f, 0.444f, 0.43f), vec3(tenant));
        if (coverage > 0f) {
            let v = select(0.518f + 1.94f * y, 2.51f * y, apartment);
            let sampleM = vec2f(x, select(v, 2.56f * y, classroom));
            let rear = homeLayer(plan, sampleM, pixel);
            colour = mix(colour, rear.xyz, vec3(coverage));
        }
        let corner = select(extent.x - abs(hit.x), extent.z - stop, side);
        let join = smoothstep(0f, 0.43f, min(corner, min(hit.y, extent.y - hit.y)));
        finish = vec4f(colour * (0.513f + 0.487f * join), 1f);
    }

    // A second depth, between the occupant and the back wall, is visible
    // only through open blinds. Keep its base on the same floor plane.
    let front = 1.16f + 0.827f * fract(tenant * 7.402f);
    // Leave study floors open. Kitchens have a dining table, lounges
    // either a table or upholstered seating at different scales.
    if (front < stop && pixel < 0.127f && (!apartment || suite < 2f)) {
        let at = origin + front * slope;
        let width = select(1f, 0.931f + 0.183f * fract(tenant * 13.129f), apartment);
        let x = at.x * flip * width - 1.031f * offset;
        let y = at.y * (2.56f / extent.y);
        // Some suites have the seat without the tall plants at the ends.
        let span = select(2.47f, 1.432f, apartment && offset < 0.118f);
        if (abs(x) < span && y < 2.38f) {
            let office = select(select(8f, 13f, tenant > 0.357f), 17f, classroom);
            let sofa = apartment && suite == 1f && tenant < 0.579f;
            let plan = select(office, select(59f, 58f, sofa), apartment);
            let seat = homeLayer(plan, vec2f(x, y), pixel);
            let edge = min(span - abs(x), 2.38f - y);
            let visible = smoothstep(0f, 0.171f, min(edge, stop - front));
            let mask = seat.w * visible * (1f - smoothstep(0.081f, 0.127f, pixel));
            // Carry coverage separately where the ray ends on the floor.
            var surface = vec3f(0.014f) + seat.xyz * 1.272f;
            if (sofa) {
                let dye = mix(vec3f(0.52f, 0.621f, 0.716f), vec3f(1.517f, 0.951f, 0.672f),
                    vec3(fract(tenant * 27.194f)));
                let seatMask = 1f - smoothstep(1.311f, 1.566f, abs(x));
                surface = mix(surface, dye * dot(surface, vec3f(0.21f, 0.715f, 0.075f)), vec3(0.843f * seatMask));
            }
            let tint = select(surface, mix(finish.xyz, surface, vec3(mask)), vec3(vertical));
            finish = vec4f(tint, max(finish.w, mask));
        }
    }
    return finish;
}
`

export const furnitureBox=`
fn furnitureBox(
    p: vec2f,
    d: vec2f,
    slope: vec2f,
    edges: vec4f,
    front: f32,
    rear: f32,
    hit: ptr<function, vec4f>,
) {
    let deltaA = (edges.xy - p) * slope;
    let deltaB = (edges.zw - p) * slope;
    let nearFace = min(deltaA, deltaB);
    let farFace = max(deltaA, deltaB);
    let reach = max(front, max(nearFace.x, nearFace.y));
    if (reach < min((*hit)[2u], min(farFace.x, farFace.y)) && reach < rear) {
        var sideCodeChoice: f32;
        if (reach == front) {
            sideCodeChoice = 1f;
        } else {
            if (reach == nearFace.x) {
                sideCodeChoice = 2f;
            } else {
                sideCodeChoice = select(4f, 3f, d.y < 0f);
            }
        }
        let sideCode = sideCodeChoice;
        let surface = clamp(p + d * reach, edges.xy + vec2(0.039f), edges.zw - vec2(0.039f));
        (*hit) = vec4f(surface, reach, sideCode);
    }
}
`

export const fitWall=`
fn fitWall(plan: f32, p: vec2f, slope: vec2f, depth: f32, limit: f32) -> vec4f {
    let invSlope = vec2(1f) / (slope + mix(vec2f(-0.00001f), vec2f(0.00001f), step(vec2f(0f), slope)));
    var hit = vec4f((p + slope * depth), limit + 0.001f, 0f);
    if (plan == 0f) {
        furnitureBox(p, slope, invSlope, vec4f(-2.56f, 0.02f, 1.72f, 0.897f), depth - 0.553f, depth, &hit);
        furnitureBox(p, slope, invSlope, vec4f(-2.56f, 1.499f, 1.72f, 2.35f), depth - 0.331f, depth, &hit);
        furnitureBox(p, slope, invSlope, vec4f(1.733f, 0.025f, 2.54f, 2.1f), depth - 0.618f, depth, &hit);
    } else {
        if (plan == 1f) {
            furnitureBox(p, slope, invSlope, vec4f(-2.29f, 0.082f, 0.578f, 0.666f), depth - 0.432f, depth, &hit);
            furnitureBox(p, slope, invSlope, vec4f(-1.646f, 0.799f, -0.095f, 1.704f), depth - 0.153f, depth,
                &hit);
            furnitureBox(p, slope, invSlope, vec4f(0.215f, 1.515f, 0.881f, 2.304f), depth - 0.203f, depth, &hit);
        } else {
            furnitureBox(p, slope, invSlope, vec4f(-2.443f, 0.002f, 0.002f, 2.339f), depth - 0.372f, depth, &hit);
            furnitureBox(p, slope, invSlope, vec4f(1.772f, 0.016f, 2.291f, 0.684f), depth - 0.604f, depth, &hit);
            furnitureBox(p, slope, invSlope, vec4f(0.841f, 0.917f, 1.594f, 1.383f), depth - 0.397f, depth, &hit);
        }
    }
    return hit;
}
`

export const wire=`
fn wire(x: f32, width: f32, stepSize: f32, pixel: f32) -> f32 {
    let d = abs(fract(x / stepSize + 0.5f) - 0.5f) * stepSize;
    let coverage = 1f - smoothstep(width * 0.5f - pixel, width * 0.5f + pixel, d);
    return mix(coverage, width / stepSize, smoothstep(stepSize * 0.12f, stepSize * 0.53f, pixel));
}
`

export const garageHash=`
fn garageHash(x: f32) -> f32 {
    var p = fract(vec2(x) * vec2f(0.1031f, 0.0973f));
    p += vec2(dot(p, p.yx + vec2(19.91f)));
    return fract(p.x * p.y);
}
`

export const clipPanel=`
fn clipPanel(interval: ptr<function, vec2f>, distanceToPanel: f32, slope: f32) {
    let edge = distanceToPanel / select(0.00001f, slope, abs(slope) > 0.00001f);
    if (slope < -0.00001f) {
        (*interval)[0u] = max((*interval)[0u], edge);
    } else {
        if (slope > 0.00001f) {
            (*interval)[1u] = min((*interval)[1u], edge);
        } else {
            if (distanceToPanel < 0f) {
                (*interval)[1u] = -1f;
            }
        }
    }
}
`

export const vehicleTone=`
fn vehicleTone(h: f32) -> vec3f {
    if (h < 0.171f) {
        return vec3f(0.044f, 0.042f, 0.045f);
    }
    if (h < 0.364f) {
        return vec3f(0.291f, 0.314f, 0.317f);
    }
    if (h < 0.621f) {
        return vec3f(0.645f, 0.641f, 0.617f);
    }
    if (h < 0.712f) {
        return vec3f(0.408f, 0.041f, 0.025f);
    }
    if (h < 0.87f) {
        return vec3f(0.085f, 0.102f, 0.127f);
    }
    if (h < 0.94f) {
        return vec3f(0.366f, 0.351f, 0.284f);
    }
    return vec3f(0.026f, 0.082f, 0.141f);
}
`

export const vehicle=`
fn vehicle(
    hit: ptr<function, vec3f>,
    origin: vec2f,
    ray: vec2f,
    stall: f32,
    row: f32,
    farZ: f32,
    aa: vec2f,
) -> f32 {
    var adjustedFarZ = farZ;
    let token = row + stall * 13.124f;
    let seed = garageHash(token);
    if (seed < 0.212f) {
        return adjustedFarZ;
    }
    let hue = garageHash(token + 72f);
    let tall = step(0.663f, seed);
    let wide = 0.867f + seed * 0.087f;
    let nose = 0.598f + hue * 0.393f;
    let waist = 0.874f + 0.13f * tall + 0.048f * seed;
    let roof = 1.394f + 0.244f * tall + 0.079f * seed;
    let u = origin.x - (stall + 0.5f) * 2.57f;
    let p = vec2f(u, origin.y);
    let inverse = vec2(1f) / max(vec2f(0.0002f), abs(ray));
    let zMax = nose + 4.507f;
    let rear = seed > 0.479f && seed < 0.826f;
    let body = vehicleTone(hue);
    let glass = vec3f(0.012f, 0.022f, 0.028f);
    var j = 0i;
    loop {
        if (j < 2i) {
            let upper = j == 1i;
            var halfExtent: vec2f;
            if (upper) {
                halfExtent = vec2f(wide - 0.032f, (roof - waist) * 0.5f);
            } else {
                halfExtent = vec2f(wide, (waist - 0.149f) * 0.5f);
            }
            var mid: f32;
            if (upper) {
                mid = (waist + roof) * 0.5f;
            } else {
                mid = (waist + 0.149f) * 0.5f;
            }
            let rel = p - vec2f(0f, mid);
            let signRay = sign(ray);
            let entry = (-halfExtent - rel * signRay) * inverse;
            let leave = (halfExtent - rel * signRay) * inverse;
            var firstChoice: f32;
            if (upper) {
                var choice: f32;
                if (rear) {
                    choice = 0.128f;
                } else {
                    choice = 0.765f + 0.291f * seed;
                }
                firstChoice = nose + choice;
            } else {
                firstChoice = nose;
            }
            let first = firstChoice;
            var interval = vec2f(max(first, max(entry.x, entry.y)), min(min(leave.x, leave.y),
                    min(zMax, adjustedFarZ)));
            if (interval.x >= interval.y) {
                continue;
            }
            var rake: f32;
            if (rear) {
                rake = 0.397f + 0.472f * hue;
            } else {
                rake = 1.017f + 0.461f * hue - 0.334f * tall;
            }
            if (upper) {
                clipPanel(&interval, waist * rake - first - p.y * rake, ray.y * rake - 1f);
                let shoulder = wide - 0.042f;
                clipPanel(&interval, shoulder - p.x - (p.y - waist) * 0.289f, ray.x + 0.289f * ray.y);
                clipPanel(&interval, shoulder + p.x - (p.y - waist) * 0.289f, -ray.x + 0.289f * ray.y);
                clipPanel(&interval, wide - 0.126f - p.x - (p.y - roof + 0.1f), ray.x + ray.y);
                clipPanel(&interval, wide - 0.126f + p.x - (p.y - roof + 0.1f), -ray.x + ray.y);
            } else {
                clipPanel(&interval, wide - 0.107f - p.x - (p.y - waist) * 0.848f, ray.x + 0.848f * ray.y);
                clipPanel(&interval, wide - 0.107f + p.x - (p.y - waist) * 0.848f, -ray.x + 0.848f * ray.y);
                clipPanel(&interval, wide - 0.16f - p.x - first, ray.x - 1f);
                clipPanel(&interval, wide - 0.16f + p.x - first, -ray.x - 1f);
            }
            let d = interval.x;
            if (d >= interval.y) {
                continue;
            }
            let q = p + ray * d;
            let ax = abs(q.x);
            let h = q.y;
            let lateral = d - first;
            var choice2: f32;
            if (upper) {
                choice2 = (h - waist) * rake + 0.003f;
            } else {
                choice2 = 0.147f;
            }
            let side = lateral > choice2 && ax > wide - 0.247f;
            let sideValue = !side;
            let condition = sideValue && abs(d - entry.y) < 0.0002f;
            var colour: vec3f;
            if (condition) {
                if (h > mid) {
                    colour = body * 0.643f;
                } else {
                    colour = vec3f(0.007f);
                }
            } else {
                if (upper) {
                    let glassY = (h - waist) / (roof - waist);
                    let rim = wide - 0.092f - 0.175f * glassY;
                    let windshield = step(0.047f, glassY) * step(glassY, 0.889f);
                    var post: f32;
                    if (side) {
                        post = 1f - wire(lateral - 0.065f, 0.127f, 1.193f, max(0.007f, aa.x));
                    } else {
                        post = step(ax, rim);
                    }
                    let glint = exp(-19f * abs(glassY - 0.822f - ax * 0.047f));
                    var reflection = vec3f(0.094f, 0.132f, 0.176f) * glassY * glassY;
                    reflection += vec3f(0.062f, 0.079f, 0.086f) * glint + vec3f(0.013f) * sin(11f * q.x + 7f * h);
                    colour = mix(body * 0.871f, glass + reflection, vec3(post * windshield));
                    if (side) {
                        colour *= 0.478f;
                    }
                    if (glassY > 0.912f) {
                        colour = mix(colour, body + vec3f(0.09f), vec3(0.671f));
                    }
                    colour *= 1f - 0.27f * smoothstep(rim - 0.079f, rim, ax);
                } else {
                    if (side) {
                        let wheel = min(length(vec2f(lateral - 0.783f, h - 0.323f)),
                            length(vec2f(lateral - 3.598f, h - 0.323f)));
                        colour = body * (0.145f + 0.193f * smoothstep(0.146f, waist, h));
                        colour *= 1f - 0.36f * wire(lateral - 0.793f, 0.029f, 1.277f, aa.x);
                        colour += vec3f(0.065f) * exp(-24f * abs(h - waist + 0.037f));
                        if (wheel < 0.337f) {
                            colour = select(vec3f(0.163f), vec3f(0.008f), vec3(wheel > 0.213f));
                        }
                        if (lateral < 0.397f && h > waist - 0.19f) {
                            colour = select(vec3f(0.411f, 0.412f, 0.397f), vec3f(0.461f, 0.036f, 0.018f),
                                vec3(rear));
                        }
                    } else {
                        let edge = wide - ax;
                        if (edge < 0.077f && h < 0.228f) {
                            continue;
                        }
                        colour = body * (0.243f + 0.704f * smoothstep(0.238f, waist, h));
                        let contour = exp(-53f * abs(h - waist + 0.192f - 0.106f * ax * ax));
                        colour += vec3f(0.136f, 0.143f, 0.149f) * contour;
                        colour *= 0.514f + 0.486f * smoothstep(0.01f, 0.216f, edge);
                        let grill = step(ax, 0.413f + 0.114f * h) * step(abs(h - 0.491f), 0.174f);
                        let trim = wire(h, 0.012f, 0.056f, aa.y);
                        if (!rear) {
                            colour = mix(colour, vec3(0.012f + 0.029f * trim), vec3(grill));
                        }
                        if (ax < 0.194f && abs(h - 0.527f) < 0.059f) {
                            colour = vec3f(0.627f, 0.614f, 0.551f);
                        }
                        if (ax < 0.029f && abs(h - 0.637f) < 0.023f) {
                            colour = vec3f(0.519f);
                        }
                        let lead = 0.087f * (ax - 0.42f) + 0.083f * ax * ax;
                        let gap = abs(h - waist + 0.224f - lead);
                        var edgeY: f32;
                        if (rear) {
                            edgeY = 0.087f;
                        } else {
                            edgeY = 0.061f + 0.081f * max(0f, ax - 0.453f);
                        }
                        if (ax > 0.426f && ax < wide - 0.044f && gap < edgeY) {
                            let tip = 1f - gap / edgeY;
                            colour = select(vec3f(0.718f, 0.766f, 0.754f), vec3f(0.646f, 0.032f, 0.017f),
                                vec3(rear));
                            colour *= 0.39f + 0.57f * tip;
                            if (tip > 0.66f && ax < 0.594f) {
                                colour += vec3f(0.262f);
                            }
                        }
                        if (abs(h - 0.357f + ax * 0.056f) < 0.014f) {
                            colour += vec3f(0.105f);
                        }
                        if (h > waist - 0.032f) {
                            colour += vec3f(0.089f);
                        }
                        if (h < 0.24f + 0.063f * smoothstep(0.541f, 0.786f, ax)) {
                            colour = vec3f(0.008f);
                        }
                    }
                }
            }
            (*hit) = colour * (0.47f + 0.29f * seed);
            adjustedFarZ = d;
            continue;
        } else {
            break;
        }
        continuing {
            j += 1i;
        }
    }
    return adjustedFarZ;
}
`

export const fittingRow=`
fn fittingRow(x: f32, h: f32, z: vec3f, n: vec3f, reflected: vec3f, radius: f32, count: i32) -> vec2f {
    let inverseR = inverseSqrt(z * z + vec3(x * x + h * h + radius * radius));
    let cosine = max(vec3f(0f), inverseR * h);
    let facing = max(vec3f(0f), (vec3(x * n.x + h * n.y) + z * n.z) * inverseR);
    var flux = facing * cosine * cosine * inverseR * inverseR;
    if (count < 3i) {
        flux.z = 0f;
    }
    if (count < 2i) {
        flux.y = 0f;
    }
    let alignment = (vec3(x * reflected.x + h * reflected.y) + z * reflected.z) * inverseR;
    let lobe = vec3(1f) / (vec3(1f) + max(vec3f(0f), vec3(1f) - alignment) * 163f);
    return vec2f(dot(flux, vec3f(1f)), dot(flux, lobe * lobe));
}
`

export const foyerAxes=`
fn foyerAxes(P: vec3f) -> vec3f {
    return vec3f(dot(P.xz, vec2f(0.029855661f, 0.9995542f)), P.y, dot(P.xz, vec2f(0.9995542f, -0.029855661f)));
}
`

export const foyerLocal=`
fn foyerLocal(P: vec3f) -> vec3f {
    return foyerAxes(P - vec3f(1584.8424f, -55.54f, 227.95766f));
}
`

export const foyerLight=`
fn foyerLight(P: vec3f, N: vec3f, V: vec3f, albedo: vec3f) -> vec3f {
    let p = foyerLocal(P);
    let n = foyerAxes(N);
    let reflected = foyerAxes(reflect(-V, N));
    let side = p + n * 0.136f;
    let sideValue = side.z < 4.26f;
    var condition = sideValue;
    if (!sideValue) {
        condition = side.x > 60.965f && side.z < 6.993f;
    }
    let exterior = condition || side.x > 63.638f;
    var light: vec3f;
    var specular: vec3f;
    if (exterior) {
        var cans = vec2f(0f);
        if (p.y < 30.444f) {
            if (p.z < 9.51f) {
                let fittingRowResult = fittingRow(3.608f - p.z, 30.443f - p.y, vec3f(51.291f, 52.757f, 54.223f)
                    - vec3(p.x), n.zyx, reflected.zyx, 0.124f, 3i);
                let fittingRowResult2 = fittingRow(3.608f - p.z, 30.443f - p.y, vec3f(55.689f, 57.155f, 58.621f)
                    - vec3(p.x), n.zyx, reflected.zyx, 0.124f, 3i);
                cans = fittingRowResult + fittingRowResult2 + fittingRow(3.608f - p.z, 30.443f - p.y,
                    vec3f(60.087f, 61.553f, 61.553f) - vec3(p.x), n.zyx, reflected.zyx, 0.124f, 2i);
            }
            if (p.x > 57.19f) {
                let fittingRowResult3 = fittingRow(64.036f - p.x, 30.444f - p.y, vec3f(7.52f, 8.881f, 10.242f)
                    - vec3(p.z), n, reflected, 0.124f, 3i);
                let fittingRowResult4 = fittingRow(64.036f - p.x, 30.444f - p.y, vec3f(11.603f, 12.964f, 12.964f)
                    - vec3(p.z), n, reflected, 0.124f, 2i);
                cans += fittingRowResult3 + fittingRowResult4;
            }
        }
        let cover = (1f - smoothstep(30.46f, 30.697f, p.y)) * smoothstep(1.061f, 3.409f, p.z);
        let door = 1f - smoothstep(0.722f, 2.632f, abs(p.x - 55.735f));
        let spill = door * (1f - smoothstep(0.136f, 3.018f, abs(p.z - 4.267f)));
        light = vec3f(0.988f, 0.957f, 0.931f) * (0.033f * cover + 0.304f * cans.x) + vec3f(1f, 0.764f, 0.528f)
            * (0.063f * spill * cover);
        specular = vec3f(0.988f, 0.957f, 0.931f) * (0.169f * cans.y);
    } else {
        if (side.x < 50.417f && side.y < 30.041f) {
            let desk = fittingRow(49.4f - p.x, 29.561f - p.y, vec3f(5.91f, 7.5f, 8.97f) - vec3(p.z), n, reflected,
                0.216f, 3i);
            light = vec3f(0.988f, 0.957f, 0.931f) * (0.201f + 0.636f * desk.x);
            specular = vec3f(0.229216f, 0.222024f, 0.215992f) * desk.y;
        } else {
            let fittingRowResult5 = fittingRow(5.808f - p.z, 33.564f - p.y, vec3f(51.449f, 54.717f, 57.786f)
                - vec3(p.x), n.zyx, reflected.zyx, 0.214f, 3i);
            let fittingRowResult6 = fittingRow(5.808f - p.z, 33.564f - p.y, vec3f(60.024f) - vec3(p.x), n.zyx,
                reflected.zyx, 0.214f, 1i);
            let fittingRowResult7 = fittingRow(8.697f - p.z, 33.564f - p.y, vec3f(51.449f, 54.717f, 57.786f)
                - vec3(p.x), n.zyx, reflected.zyx, 0.214f, 3i);
            let fittingRowResult8 = fittingRow(8.697f - p.z, 33.564f - p.y, vec3f(60.024f) - vec3(p.x), n.zyx,
                reflected.zyx, 0.214f, 1i);
            let fittingRowResult9 = fittingRow(11.424f - p.z, 33.564f - p.y, vec3f(51.449f, 54.717f, 57.786f)
                - vec3(p.x), n.zyx, reflected.zyx, 0.214f, 3i);
            var spots = fittingRowResult5 + fittingRowResult6 + fittingRowResult7 + fittingRowResult8
                + fittingRowResult9 + fittingRow(11.424f - p.z, 33.564f - p.y, vec3f(60.024f) - vec3(p.x), n.zyx,
                reflected.zyx, 0.214f, 1i);
            var pendants = fittingRow(56.45f - p.x, 31.211f - p.y, vec3f(7.877f, 9.082f, 10.298f) - vec3(p.z), n,
                reflected, 0.288f, 3i);
            let cafe = smoothstep(58.91f, 59.479f, side.x) * smoothstep(10.157f, 10.865f, side.z);
            if (cafe > 0f) {
                let cone = fittingRow(61.33f - p.x, 30.91f - p.y, vec3f(11.81f) - vec3(p.z), n, reflected, 0.194f,
                    1i);
                spots = mix(spots, cone * 0.683f, vec2(cafe));
                pendants *= 1f - cafe;
            }
            var reception = 1f - smoothstep(50.41f, 52.613f, p.x);
            reception *= 1f - smoothstep(1.841f, 2.706f, abs(p.z - 7.484f));
            light = vec3f(0.988f, 0.957f, 0.931f) * (0.128f + 0.014f * n.y + 1.124f * spots.x
                + 0.089f * reception) + vec3f(0.693f, 0.529452f, 0.365904f) * pendants.x;
            specular = vec3f(0.667888f, 0.646932f, 0.629356f) * spots.y + vec3f(0.713f, 0.544732f, 0.376464f)
                * pendants.y;
        }
    }
    if (!exterior) {
        let opening = vec3f(55.692f, 30.318f, 4.26f) - p;
        let radius2_ = dot(opening, opening);
        let facing = max(0f, dot(n, opening) * inverseSqrt(radius2_ + 0.761f));
        let window = 36.612f / (36.612f + radius2_);
        let screen = mix(0.386f, 1f, smoothstep(49.872f, 50.682f, p.x));
        let gap = window * screen * (0.278f + 0.887f * facing);
        light += vec3f(0.418f, 0.608f, 0.874f) * scene.sceneGrade * gap;
    }
    let floorTile = (1f - smoothstep(27.016f, 27.042f, p.y)) * smoothstep(0.954f, 0.996f, n.y);
    let grazing = 1f - max(0f, dot(N, V));
    return albedo * light + specular * (0.032f + floorTile * (0.711f + 1.496f * grazing * grazing));
}
`

export const boxDistance=`
fn boxDistance(p: vec2f, limits: vec4f) -> f32 {
    let q = max(limits.xy - p, p - limits.zw);
    return length(max(q, vec2f(0f))) + min(0f, max(q.x, q.y));
}
`

export const soles=`
fn soles(q: vec2f) -> f32 {
    var d = min(min(q.x - 50.427f, 63.61f - q.x), min(q.y - 4.274f, 12.778f - q.y));
    d = max(d, min(min(q.x - 54.83f, 56.628f - q.x), 5.362f - q.y));
    d = min(d, boxDistance(q, vec4f(61f, 4.262f, 63.7f, 7.04f)));
    d = min(d, boxDistance(q, vec4f(59.2f, 10.61f, 63.69f, 13.64f)));
    let foot = boxDistance(q, vec4f(59.769f, 7.742f, 60.593f, 10.027f));
    let rug = boxDistance(q, vec4f(54.116f, 4.413f, 57.337f, 5.739f));
    var pot = min(length(q - vec2f(50.927f, 9.522f)) - 0.271f, length(q - vec2f(51.039f, 10.11f)) - 0.214f);
    pot = min(pot, length(q - vec2f(54.43f, 12.145f)) - 0.384f);
    let wall = 1f - 0.385f * exp(-15.5f * max(0f, d)) - 0.114f * exp(-3.6f * max(0f, d));
    let edge = 1f - 0.319f * exp(-89f * abs(rug));
    let chair = 1f - 0.761f * exp(-7.77f * max(foot, 0f));
    let channel = boxDistance(q, vec4f(61.177f, 11.676f, 63.62f, 12.634f));
    let cafe = 1f - 0.647f * exp(-10.7f * max(0f, channel));
    let office = 1f - 0.317f * exp(-10.2f * abs(q.y - 10.615f)) * smoothstep(59.1f, 59.225f, q.x);
    let timber = 1f - 0.423f * exp(-8.7f * max(0f, 12.674f - q.y)) * smoothstep(53.73f, 54.113f, q.x);
    return wall * edge * chair * cafe * office * timber * (1f - 0.741f * exp(-16f * max(pot, 0f)));
}
`

export const mineral=`
fn mineral(p: vec2f) -> f32 {
    var r = fract(p.xyx * vec3f(0.11369f, 0.13787f, 0.15173f));
    r += vec3(dot(r, r.yzx + vec3(19.19f)));
    return fract((r.x + r.y) * r.z);
}
`

export const sediment=`
fn sediment(p: vec2f) -> f32 {
    let i = floor(p);
    var w = fract(p);
    w = w * w * (vec2(3f) - w * 2f);
    let mineralResult = mineral(i);
    let mineralResult2 = mineral(i + vec2f(0f, 1f));
    let mineralResult3 = mineral(i + vec2f(1f, 0f));
    let mineralResult4 = mineral(i + vec2f(1f));
    let a = mix(vec2f(mineralResult, mineralResult2), vec2f(mineralResult3, mineralResult4), vec2(w.x));
    return mix(a.x, a.y, w.y);
}
`

export const ceramic=`
fn ceramic(p: vec2f, px: f32, area: vec2f, joint: ptr<function, f32>) -> f32 {
    let cell = p / area;
    let fw = clamp(fwidth(p), vec2f(0.0005f), vec2f(0.23f));
    let d = abs(fract(cell + vec2(0.5f)) - vec2(0.5f)) * area;
    let chip = sediment(p * 178f) - 0.5f;
    let halfWidth = vec2(0.00245f + 0.00082f * chip);
    let brushWidth = fw * 0.441f + vec2f(0.00044f);
    var band = vec2(1f) - smoothstep(halfWidth - brushWidth, halfWidth + brushWidth, d);
    band *= min(vec2f(1f), halfWidth * 1.63f / brushWidth);
    (*joint) = max(band.x, band.y);
    let bevel = vec2(1f) - smoothstep(vec2f(0.002f), vec2f(0.0051f) + fw * 0.51f, d);
    let rim = max(bevel.x, bevel.y) * clamp(0.013f / px, 0f, 1f);
    let shade = mineral(floor(cell));
    let r = mat2x2f(vec2f(0.971f, 0.239f), vec2f(-0.239f, 0.971f)) * (p + vec2(shade * 12.734f));
    let coarse = sediment(r * vec2f(3.33f, 4.87f));
    let vein = r + vec2f(0.061f, 0.12f) * coarse;
    let growth = sediment(vein * vec2f(5.1f, 15.4f));
    let cloud = sediment(vein * vec2f(24f, 63f));
    let oxides = smoothstep(0.527f, 0.871f, growth + 0.091f * cloud);
    let fleck = mineral(floor(r * 312f));
    let fine = 1f - smoothstep(0.0024f, 0.019f, px);
    let grit = (0.51f - fleck) * 0.196f - 0.147f * step(fleck, 0.061f);
    return 0.832f + 0.091f * shade + 0.086f * coarse + 0.091f * cloud - 0.072f * oxides + 0.051f * growth
        + fine * grit - 0.628f * *joint + 0.114f * rim;
}
`

export const cabinetHit=`
fn cabinetHit(p: vec2f, ray: vec2f, available: f32, extents: vec3f, hit: ptr<function, vec3f>) {
    let bounds = extents.xy / vec2(512f);
    let head = 1f - extents.z / 256f;
    var x: f32;
    if (ray.x > 0f) {
        x = bounds.x;
    } else {
        x = bounds.y;
    }
    let reach = max(0.004f, 0.48f - min(0.35f, head * 0.38f));
    var tChoice: f32;
    if (abs(ray.x) > 0.0001f) {
        tChoice = ray.x;
    } else {
        tChoice = 0.0001f;
    }
    let t = (x - p.x) / tChoice;
    let y = p.y + t * ray.y;
    if (t > 0.0001f && t < min(available, (*hit)[2u]) && y > 0.017f && y < head) {
        var uChoice: f32;
        if (x == bounds.x) {
            uChoice = bounds.y;
        } else {
            uChoice = bounds.x;
        }
        let u = mix(x, uChoice, t * reach);
        (*hit) = vec3f(u, y, t);
    }
    if (ray.y < -0.001f && p.y > head) {
        let d = (head - p.y) / ray.y;
        let u2 = p.x + ray.x * d;
        if (d > 0.0001f && d < min(available, (*hit)[2u]) && u2 >= bounds.x && u2 <= bounds.y) {
            (*hit) = vec3f(u2, -head, d);
        }
    }
}
`

export const cabinetEnd=`
fn cabinetEnd(uv: vec2f, ray: vec2f, behind: f32, kind: f32, tile: f32, pixel: f32) -> vec4f {
    var hit = vec3f(0f, 0f, 1.5f);
    let p = vec2f(fract(uv.x), uv.y);
    let reach = min(0.622f, behind);
    if (kind == 1f || kind == 7f) {
        cabinetHit(p, ray, reach, vec3f(16f, 122f, 112f), &hit);
        cabinetHit(p, ray, reach, vec3f(369f, 487f, 131f), &hit);
    } else {
        if (kind == 2f) {
            cabinetHit(p, ray, reach, vec3f(54f, 191f, 127f), &hit);
        } else {
            if (kind == 10f) {
                cabinetHit(p, ray, reach, vec3f(36f, 145f, 142f), &hit);
                cabinetHit(p, ray, reach, vec3f(358f, 467f, 142f), &hit);
            } else {
                if (kind == 12f) {
                    cabinetHit(p, ray, reach, vec3f(0f, 166f, 164f), &hit);
                    cabinetHit(p, ray, reach, vec3f(326f, 512f, 180f), &hit);
                } else {
                    if (kind == 13f) {
                        cabinetHit(p, ray, reach, vec3f(13f, 200f, 165f), &hit);
                        cabinetHit(p, ray, reach, vec3f(298f, 485f, 165f), &hit);
                    } else {
                        if (kind == 14f) {
                            cabinetHit(p, ray, reach, vec3f(3f, 248f, 131f), &hit);
                            cabinetHit(p, ray, reach, vec3f(379f, 498f, 131f), &hit);
                        } else {
                            if (kind == 15f) {
                                cabinetHit(p, ray, reach, vec3f(38f, 177f, 184f), &hit);
                                cabinetHit(p, ray, reach, vec3f(314f, 453f, 184f), &hit);
                            }
                        }
                    }
                }
            }
        }
    }
    if (hit.z > 0.99f) {
        return vec4f(0f);
    }
    if (hit.y < 0f) {
        return vec4f((vec3f(0.174f, 0.139f, 0.101f) * (0.73f + 0.27f * smoothstep(0.037f, 0.314f, hit.z))), 1f);
    }
    let cell = stockOrigin(tile);
    let coords = clamp(hit.xy, vec2f(0.012f, 0.023f), vec2f(0.988f, 0.977f));
    let lod = clamp(log2(max(pixel * 181f, 1f)), 0.37f, 3.76f);
    let sampleM = textureSampleLevel(shopStockMap, shopStockSampler, (cell + coords) * vec2f(0.2f, 0.083333336f),
        lod);
    let lightM = (0.789f - 0.418f * hit.z) * (0.573f + 0.427f * smoothstep(0.024f, 0.129f, hit.y));
    let solidM = mix(vec3f(0.131f, 0.103f, 0.086f), sampleM.xyz, vec3(0.621f * sampleM.w));
    return vec4f((solidM * lightM), 1f);
}
`

export const fittings=`
fn fittings(index: f32, uv: vec2f) -> vec4f {
    let tile = stockOrigin(index);
    let cell = vec2f(0.2f, 0.083333336f);
    let inset = clamp(fwidth(uv) * 0.67f, vec2f(0.0039f, 0.0078f), vec2f(0.127f));
    let inside = clamp(vec2f(fract(uv.x), uv.y), inset, vec2(1f) - inset);
    return textureSampleGrad(shopStockMap, shopStockSampler, (tile + inside) * cell,
        clamp(dpdx(uv), vec2(-0.142f), vec2(0.142f)) * cell, clamp(dpdy(uv), vec2(-0.142f), vec2(0.142f)) * cell);
}
`

export const band=`
fn band(delta: f32, pixel: f32) -> f32 {
    return smoothstep(-pixel, pixel, delta);
}
`

export const reveal=`
fn reveal(p: vec2f, pixel: vec2f) -> f32 {
    let m = smoothstep(-pixel, pixel, p);
    return m.x * m.y;
}
`

export const roomKey=`
fn roomKey(key: vec2f) -> f32 {
    var q = fract(key.xyx * vec3f(0.1031f, 0.103f, 0.0973f));
    q += vec3(dot(q, q.yzx + vec3(33.33f)));
    return fract((q.x + q.y) * q.z);
}
`

export const fixtureLight=`
fn fixtureLight(q: vec3f, n: vec3f, albedo: vec3f) -> vec3f {
    let h = q.y;
    let r = length(q.xz);
    let facing = dot(n.xz, q.xz) / max(r, 0.1f);
    let outward = 0.18f + 0.82f * max(facing, 0f);
    let reflectance = clamp(albedo.y * 2.387f, 0.023f, 1.16f);
    let a = atan2(q.x, q.z) + 0.343f;
    let flank = 0.57f + 0.43f * cos(a * 8f);
    let throwUp = max(h - 45f, 0f) / 47f;
    let throwDown = max(159f - h, 0f) / 37f;
    let uplight = 1f / (1f + throwUp * throwUp);
    let downlight = 1f / (1f + throwDown * throwDown);
    let white = vec3f(0.813f, 0.91f, 1f);
    let pearl = vec3f(1f, 0.86f, 0.698f);
    let plinth = smoothstep(4f, 12f, h) * (1f - smoothstep(37f, 46f, h));
    let base = (0.069f + 0.253f * smoothstep(17f, 42f, h)) * (0.422f + 0.578f * flank);
    var flood = pearl * plinth * base;
    let shoulder = smoothstep(43f, 48f, h) * (1f - smoothstep(157.7f, 160f, h));
    flood += white * shoulder * (0.621f * uplight + 0.667f * downlight) * (1f - 0.39f * flank * smoothstep(0.14f,
            0.984f, max(uplight, downlight)));
    let row = 0.817f + 0.183f * cos(a * 24f + 0.51f);
    var rings = max(0f, 1f - smoothstep(159f, 175f, h)) * smoothstep(158.56f, 159.45f, h);
    rings += 0.68f * smoothstep(181.85f, 182.3f, h) * (1f - smoothstep(183f, 184.3f, h));
    rings += 0.848f * smoothstep(202.1f, 202.7f, h) * (1f - smoothstep(202.5f, 216.32f, h));
    rings += 1.02f * smoothstep(218.9f, 219.64f, h) * (1f - smoothstep(220.6f, 231.93f, h));
    flood += white * (0.847f * rings * row + 0.056f * smoothstep(158f, 161f, h) * (1f - smoothstep(231f, 233f,
                h)));
    let restaurant = smoothstep(183.85f, 184.41f, h) * (1f - smoothstep(198.6f, 199.83f, h));
    flood += pearl * 0.251f * restaurant;
    let mast = smoothstep(231f, 233f, h) * (1f - smoothstep(291f, 327f, h));
    flood += white * mast * (0.071f + 0.481f * exp(-0.033f * max(0f, h - 232f)));
    return flood * reflectance * outward;
}
`

export const fixtureLightTowerPodGlass=`
fn fixtureLight(q: vec3f) -> vec3f {
    let h = q.y;
    if (h > 15f && h < 183.9f) {
        return vec3f(0.007f, 0.014f, 0.021f);
    }
    var choice: f32;
    if (h < 15f) {
        choice = floor(h / 4.15f);
    } else {
        var choice2: f32;
        if (h < 186.9f) {
            choice2 = 5f;
        } else {
            var choice3: f32;
            if (h < 190.6f) {
                choice3 = 6f;
            } else {
                if (h < 195.16f) {
                    choice3 = 7f;
                } else {
                    choice3 = select(9f, 8f, h < 199.1f);
                }
            }
            choice2 = choice3;
        }
        choice = choice2;
    }
    let floorId = choice;
    var panes: f32;
    if (h > 215f) {
        panes = 40f;
    } else {
        panes = select(40f, 64f, h > 183f);
    }
    let u = (atan2(q.x, q.z) * 0.15915494f + 0.5f) * panes;
    let id = floor(u) + floorId * 73f;
    let variety = fract(sin(id * 2.131f + 7.004f) * 1384.13f);
    let edge = abs(fract(u) - 0.5f);
    let pixel = min(0.48f, fwidth(u)) * 0.612f;
    let frame = 1f - smoothstep(0.442f - pixel, 0.487f + pixel, edge);
    let lit = 0.218f + 0.782f * smoothstep(0.06f, 0.48f, variety);
    let deck = select(0.191f, 0.645f, h > 183.9f);
    let detail = 1f - smoothstep(0.3f, 1.4f, fwidth(u));
    let warm = mix(vec3f(1f, 0.492f, 0.198f), vec3f(1f, 0.838f, 0.611f), vec3(variety));
    return mix(vec3f(0.693f, 0.51f, 0.327f), warm * lit * (0.31f + 0.69f * frame), vec3(detail)) * deck;
}
`
