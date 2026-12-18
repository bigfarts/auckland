"""Read the final WGSL memory layout. SPIR-V offsets are intentionally
not reused: optimised-away fields can leave gaps that WGSL doesn't emit."""

import re
from translate import run


def up(x, a):
    return ((x + a - 1) // a) * a


def wgsl_layout(wg, glsl):
    structs = {
        k: re.findall(r"(?:@align\((\d+)\) )?(\w+): ([^,\n]+(?:, \d+>)?),", body)
        for k, body in re.findall(r"^struct (\w+) \{\n(.*?)^\}", wg, flags=re.M | re.S)
    }

    def element(ty):
        if ty in ("f32", "i32", "u32"):
            return 4, 4, {"f32": "float", "i32": "int", "u32": "uint"}[ty]
        m = re.fullmatch(r"vec(\d)<(\w+)>", ty)
        if m:
            n = int(m[1])
            return (16 if n > 2 else 8), 4 * n, dict(f32="", i32="i", u32="u")[m[2]] + "vec" + str(n)
        m = re.fullmatch(r"mat(\d)x(\d)<f32>", ty)
        if m:
            if m[1] != m[2] or m[1] == "2":
                raise ValueError("Unsupported uniform matrix " + ty)
            return 16, 16 * int(m[1]), "mat" + m[1]
        raise ValueError("Unknown WGSL type " + ty)

    def visit(st, prefix=""):
        fields = []
        cursor = 0
        align = 1
        for force, name, ty in structs[st]:
            count = 1
            arr = re.fullmatch(r"array<(.+), (\d+)>", ty)
            if arr:
                ty = arr[1]
                count = int(arr[2])
            path = prefix + name + ("[0]" if arr else "")
            if ty in structs:
                a, size, nested = visit(ty, path + ".")
            else:
                a, size, kind = element(ty)
                if kind == "uint" and re.search(r"\bbool\s+" + name + r"\b", glsl):
                    kind = "bool"
                nested = [
                    dict(
                        name=path,
                        type=kind,
                        offset=0,
                        count=1,
                        arrayStride=0,
                        matrixStride=16 if kind.startswith("mat") else 0,
                    )
                ]
            stride = 0
            if arr:
                stride = up(size, a)
                if stride % 16:
                    raise ValueError("Invalid uniform stride " + path)
                size = count * stride
            a = max(a, int(force or "1"))
            align = max(align, a)
            cursor = up(cursor, a)
            for n in nested:
                n["offset"] += cursor
                if arr:
                    if n["count"] != 1:
                        raise ValueError("Nested uniform array")
                    n.update(count=count, arrayStride=stride)
                fields.append(n)
            cursor += size
        return align, up(cursor, align), fields

    hit = re.search(r"@group\(0\) @binding\((\d+)\)\s+var<uniform> \w+: (\w+);", wg)
    if not hit:
        return None
    _, size, fields = visit(hit[2])
    return dict(group=0, binding=int(hit[1]), byteLength=size, fields=fields)


def stage_data(wg, glsl, attrs, textures):
    entry = re.search(r"@(?:vertex|fragment)\s+fn (\w+)\((.*?)\) (?:->|\{)", wg, flags=re.S)
    if not entry:
        raise ValueError("No WGSL entry point")
    slots = set(map(int, re.findall(r"@location\((\d+)\)", entry[2])))
    active = []
    for x in attrs:
        active_cols = [x["location"] + i in slots for i in range(x["count"])]
        if any(active_cols):
            if not all(active_cols):
                raise ValueError("Partially accessed input matrix " + x["name"])
            active.append(x)
    used = set(map(int, re.findall(r"@group\(1\) @binding\((\d+)\)", wg)))
    filtered = []
    for t in textures:
        if t["binding"] in used:
            if t["sampler"] not in used:
                t["sampler"] = None
            t["depth"] = bool(
                re.search(
                    r"@group\(1\) @binding\(" + str(t["binding"]) + r"\)\s+var \w+: texture_depth_", wg
                )
            )
            if t["comparison"] and not t["depth"]:
                raise ValueError("Comparison without depth texture: " + t["name"])
            filtered.append(t)
    if len(used) != len(filtered) + sum(t["sampler"] is not None for t in filtered):
        raise ValueError("Unmapped texture binding")
    if attrs and sum(x["count"] for x in attrs) > 16:
        raise ValueError("More than 16 vertex attributes")
    return dict(entry=entry[1], block=wgsl_layout(wg, glsl), attributes=active, textures=filtered)


def link(srcs):
    # WebGPU requires matching type and interpolation on all consumed IO.
    data = []
    for stage in ("vert", "frag"):
        text = srcs[stage]
        hit = (
            re.search(r"struct VertexOutput\s*\{([^}]+)\}", text)
            if stage == "vert"
            else re.search(r"@fragment\s+fn \w+\((.*?)\)\s*(?:->|\{)", text, re.S)
        )
        attrs = {}
        if hit:
            for slot, flat, t in re.findall(
                r"@location\((\d+)\)\s+(@interpolate\(\w+\)\s+)?\w+:\s*(\w+(?:<\w+>)?)", hit[1]
            ):
                attrs[int(slot)] = (flat, t)
        data.append(attrs)
    v, f = data
    for idx, attr in f.items():
        if v.get(idx) != attr:
            raise ValueError("Cross-stage varying mismatch: " + str((idx, v, f)))
    if any(i >= 16 for i in v):
        raise ValueError("More than 16 inter-stage slots: " + str(v))


def verify_layout(validator, data, path):
    """Check final emitted offsets with an independent WGSL parser."""
    block = data["block"]
    size = None
    fields = []
    for row in run(validator, path).splitlines():
        parts = row.split("\t")
        if parts[0] == "B":
            size = int(parts[1])
        if parts[0] == "F":
            fields.append((parts[1], *map(int, parts[2:])))
    if size != (block["byteLength"] if block else None):
        raise ValueError("WGSL block byte length differs from manifest")
    if block:
        expected = [(q["name"], q["offset"], q["count"], q["arrayStride"]) for q in block["fields"]]
        if fields != expected:
            raise ValueError("WGSL fields differ from manifest")
