"""Adapt captured Three r187 GLSL ES to WebGPU with glslang and Naga.

The substitutions operate on glslang's macro-expanded source. They target
the scene's actual declarations and sampler helpers, not arbitrary GLSL.
"""

import re
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory


def run(*args, stdin=None):
    result = subprocess.run(list(map(str, args)), input=stdin, text=True, capture_output=True)
    if result.returncode:
        raise RuntimeError(f"{args[0]} failed\n" + (result.stdout + result.stderr).strip()[:1800])
    return result.stdout


def preprocess(source, stage):
    # Some CLI versions reserve the name of Three's average() helper.
    source = source.replace("#version 300 es", "#version 300 es\n#define average akuAverage", 1)
    text = run("glslang", "--stdin", "-S", stage, "-E", stdin=source)
    text = re.sub(r"\b(?:highp|mediump|lowp)\s+", "", text)
    return "\n".join(
        line.strip()
        for line in text.splitlines()
        if line.strip()
        and not line.strip().startswith(("precision ", "#version ", "#line ", "#extension "))
    )


# Vulkan forbids sampled-image constructors outside immediate calls to
# texture operations. Specialise only the sampler arguments of helpers.
def specialise(s):
    helpers = {}
    pattern = r"\b(\w+)\s+(\w+)\(\s*(?:in\s+)?([iu]?sampler\w+)\s+(\w+)\s*,\s*([^)]*)\)\s*\{"
    for m in list(re.finditer(pattern, s)):
        ret, name, kind, arg, params = m.groups()
        if name in helpers:
            raise ValueError("sampler overload: " + name)
        depth = 1
        for pos in range(m.end(), len(s)):
            if s[pos] == "{":
                depth += 1
            if s[pos] == "}":
                depth -= 1
            if depth == 0:
                break
        else:
            raise ValueError("Incomplete sampler helper")
        helpers[name] = (s[m.start() : pos + 1], ret, kind, arg, params, s[m.end() : pos])
    if not helpers:
        return s
    for name, info in helpers.items():
        s = s.replace(info[0], "//specialised_" + name + "\n")
    instances = {name: {} for name in helpers}
    call = r"\b(" + "|".join(helpers) + r")\(\s*(\w+)(?:\[0\])?\s*,"

    def inject(m):
        name, image = m.groups()
        _, ret, kind, arg, params, body = helpers[name]
        key = "aku_" + name + "_" + image
        if image not in instances[name]:
            instances[name][image] = ""
            body = re.sub(r"\b" + arg + r"\b", image, body)
            body = re.sub(call, inject, body)
            instances[name][image] = f"{ret} {key}({params})" + "{" + body + "}\n"
        return key + "("

    s = re.sub(call, inject, s)
    for key, variants in instances.items():
        s = s.replace("//specialised_" + key + "\n", "".join(variants.values()))
    return s


IO = r"(?m)(?:^|(?<=;))\s*(flat\s+)?(in|out)\s+(\w+)\s+(\w+(?:\[1\])?(?:\s*,\s*\w+(?:\[1\])?)*)\s*;"


def prepare(s, stage, slots):
    """Assign locations by common varying name, and split matrix IO into columns.
    Convert GL clip depth and texture row order once, even for early returns.
    """
    vert = stage == "vert"
    samplers = []
    attributes = []
    setup = []
    finish = []
    arrays = []
    s = specialise(s)

    def io(m):
        flat, mode, ty, elements = m.groups()
        is_varying = vert == (mode == "out")
        if not vert and not is_varying:
            return m.group(0)
        block = ""
        for item in re.split(r",\s*", elements):
            name = item.split("[")[0]
            if item != name:
                arrays.append(name)
            if is_varying:
                if ty.startswith("mat"):
                    columns = int(ty[3])
                    cols = []
                    block += f"{ty} {name};\n"
                    for j in range(columns):
                        col = f"aku_{name}_v{j}"
                        slot = slots.setdefault(col, len(slots))
                        cols.append(col)
                        block += f'layout(location={slot}) {flat or ""}{mode} vec{columns} {col};\n'
                        if vert:
                            finish.append(f"{col}={name}[{j}];")
                    if not vert:
                        setup.append(name + "=" + ty + "(" + ",".join(cols) + ");")
                    continue
                slot = slots.setdefault(name, len(slots))
            else:
                slot = sum(i["count"] for i in attributes)
                count = int(ty[3]) if ty.startswith("mat") else 1
                attributes.append(dict(name=name, type=ty, location=slot, count=count))
                if count > 1:
                    cols = []
                    for c in range(count):
                        col = f"{name}_col_{c}"
                        cols.append(col)
                        block += f"layout(location={slot+c}) in vec{count} {col};\n"
                    block += f"{ty} {name};\n"
                    setup.append(name + "=" + ty + "(" + ",".join(cols) + ");")
                    continue
            block += f'layout(location={slot}) {flat or ""}{mode} {ty} {name};\n'
        return "\n" + block

    s = re.sub(IO, io, s)
    for name in arrays:
        s = re.sub(r"\b" + name + r"\[0\]", name, s)

    # A fixed binding range per stage allows either shader to be reused.
    # Group 0 contains both stage UBOs. Group 1 has consecutive texture pairs.
    def sampler(m):
        kind, defs = m.groups()
        for elem in defs.split(","):
            elem = elem.strip()
            name = elem.split("[")[0]
            if name != elem and not elem.endswith("[1]"):
                raise ValueError("sampler array:" + elem)
            slot = 2 * len(samplers) + (0 if vert else 32)
            samplers.append(
                dict(
                    name=name + ("[0]" if name != elem else ""),
                    kind=kind,
                    comparison=kind.endswith("Shadow"),
                    group=1,
                    binding=slot,
                    sampler=slot + 1,
                )
            )
        if len(samplers) > 16:
            raise ValueError("More than 16 texture pairs in a stage")
        return ""

    s = re.sub(r"\buniform\s+([iu]?sampler\w+)\s+([^;]+);", sampler, s)
    hdr = "#version 450\n"
    for tex in samplers:
        name = tex["name"].split("[")[0]
        kind = tex["kind"]
        ty = kind.replace("sampler", "texture").replace("Shadow", "")
        smp = "samplerShadow" if tex["comparison"] else "sampler"
        hdr += f'layout(set=1,binding={tex["binding"]}) uniform {ty} aku_{name}_tex;\n'
        hdr += f'layout(set=1,binding={tex["sampler"]}) uniform {smp} aku_{name}_smp;\n'
        s = re.sub(
            r"\b((?:texture\w*|texelFetch\w*)\s*\(\s*)" + name + r"(?:\[0\])?(?=\s*[,\)])",
            r"\1" + kind + "(aku_" + name + "_tex,aku_" + name + "_smp)",
            s,
        )
    if vert or setup:
        s, n = re.subn(r"\bvoid\s+main\s*\(\s*(?:void)?\s*\)", "void sceneMain()", s)
        if n != 1:
            raise ValueError("Expected one stage main()")
        if vert:
            finish.append(
                "gl_Position.y=-gl_Position.y;gl_Position.z=.5*(gl_Position.z+gl_Position.w);"
            )
        s += "\nvoid main(){" + "".join(setup) + "sceneMain();" + "".join(finish) + "}\n"
    s = re.sub(r"\bgl_VertexID\b", "gl_VertexIndex", s)
    s = re.sub(r"\bgl_InstanceID\b", "gl_InstanceIndex", s)
    return lower_math(hdr + s), attributes, samplers


def lower_math(src):
    # Preserve the original nonfinite guard even on Naga versions without
    # isNan/isInf output. IEEE-754 exponent all ones indicates either.
    src = re.sub(
        r"any\(isnan\((\w+)\)\) \|\| any\(isinf\(\1\)\)",
        r"any(greaterThanEqual(floatBitsToUint(\1)&uvec3(0x7fffffffu),uvec3(0x7f800000u)))",
        src,
    )
    src = re.sub(
        r"isnan\((\w+)\) \|\| isinf\(\1\)", r"((floatBitsToUint(\1)&0x7fffffffu)>=0x7f800000u)", src
    )

    if re.search(r"\binverse\(", src):
        vars2 = set(re.findall(r"\bmat2\s+(\w+)\b", src))
        src = re.sub(
            r"\binverse\((\w+)\)",
            lambda m: ("akuInverse2(" + m[1] + ")") if m[1] in vars2 else m[0],
            src,
        )
        src = src.replace(
            "#version 450\n",
            "#version 450\nmat2 akuInverse2(mat2 m) { return mat2(m[1].y,-m[0].y,-m[1].x,m[0].x)/(m[0].x*m[1].y-m[1].x*m[0].y); }\n",
        )
    return src


def finalise(source):
    # WGSL gives an array of some shadow records a natural stride of 24.
    # Uniform-space arrays need a multiple of 16. Apply it to the member
    # that establishes struct alignment and read back the final offsets.
    source = re.sub(
        r"(^struct (?!VertexOutput|FragmentOutput|gl_PerVertex)\w+ \{\n    )",
        r"\1@align(16) ",
        source,
        flags=re.M,
    )
    # A sampled-image pair may survive optimisation when WGSL only loads
    # a texel or dimensions. Auto layout discards its unused sampler.
    dead = r"@group\(1\) @binding\(\d+\)\s+var (\w+): sampler(?:_comparison)?;\s*"
    source = re.sub(dead, lambda m: "" if source.count(m[1]) == 1 else m[0], source)
    # Shadow comparisons use single-level depth textures.
    return source.replace("textureSampleCompare(", "textureSampleCompareLevel(")


DIRECTIVE = "diagnostic(off, derivative_uniformity);\n"


def compile_stage(source, stage):
    with TemporaryDirectory(prefix="wgsl-") as folder:
        root = Path(folder)
        glsl = root / ("source." + stage)
        spv = root / "module.spv"
        wgsl = root / "module.wgsl"
        glsl.write_text(source, encoding="utf-8")
        run(
            "glslang",
            "-R",
            "-V",
            "--target-env",
            "vulkan1.1",
            "-Os",
            "--sdub",
            "Scene",
            0,
            int(stage == "frag"),
            glsl,
            "-o",
            spv,
        )
        run("spirv-val", "--target-env", "vulkan1.1", spv)
        run("naga", "--keep-coordinate-space", spv, wgsl)
        code = finalise(wgsl.read_text(encoding="utf-8"))
        wgsl.write_text(code, encoding="utf-8")
        run("naga", wgsl)
    # Naga CLI 0.20 predates WGSL diagnostics. Add the directive after its
    # check. The independent Naga 30 checker reads this exact final module.
    # Three samples mipmapped textures in non-uniform fragment branches.
    return (DIRECTIVE if stage == "frag" else "") + code
