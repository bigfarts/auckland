"""CPU tests for the captured WebGL2 to WGSL build. No GPU or browser required."""

import json
import os
from pathlib import Path
import shutil
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

WGSL = Path(__file__).resolve().parents[1] / "scripts" / "auckland" / "wgsl"
sys.path.insert(0, str(WGSL))

import build
import layout
import translate

VERTEX = """#version 300 es
precision highp float;
in vec3 position;
in mat4 instanceMatrix;
in vec2 uv;
out vec2 tc;
flat out mat3 frame;
uniform mat4 projectionMatrix;
uniform bool hidden;
void main() {
    tc = uv;
    frame = mat3(instanceMatrix);
    if (hidden) {
        gl_Position = vec4(2., 2., 2., 1.);
        return;
    }
    gl_Position = projectionMatrix * instanceMatrix * vec4(position, 1.);
}"""

FRAGMENT = """#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec2 tc;
flat in mat3 frame;
layout(location = 0) out vec4 pc_fragColor;
struct Light {
   float power;
   float bias;
   vec2 direction;
   vec2 offset;
};
uniform Light lights[1];
uniform vec4 colorBands[2];
uniform sampler2DShadow sun[1];
uniform sampler2D terrain;
float shadowPart(sampler2DShadow map, vec3 uv) {
    return texture(map, uv);
}
float lightTest(sampler2DShadow map, vec3 uv) {
    return shadowPart(map, uv);
}
void main() {
    Light src = lights[0];
    vec3 normal = frame * vec3(tc, 1.);
    float lit = lightTest(sun[0], vec3(tc + src.offset * src.direction, src.bias));
    pc_fragColor = vec4(normal * src.power, 1.) * lit * colorBands[int(tc.x > .5)]
        + texelFetch(terrain, ivec2(tc * 128.), 0);
}"""


def capture(folder, frag=FRAGMENT):
    folder.mkdir(exist_ok=True)
    (folder / "manifest.json").write_text('[["000"]]', encoding="utf-8")
    (folder / "000.vert").write_text(VERTEX, encoding="utf-8")
    (folder / "000.frag").write_text(frag, encoding="utf-8")


class BuildTests(unittest.TestCase):
    def test_browser_hash(self):
        self.assertEqual(build.fnv("hello"), "4f9f2cab")
        self.assertEqual(build.fnv("Aᴥ🚉\n"), "4c7ce701")
        self.assertNotEqual(build.fnv("a\r\n"), build.fnv("a\n"))

    def test_interstage(self):
        source = {
            "vert": "struct VertexOutput { @location(1) @interpolate(flat) a: vec3<f32>, }",
            "frag": "@fragment fn main(@location(1) @interpolate(flat) b: vec3<f32>) { }",
        }
        layout.link(source)
        for wrong in ["vec2<f32>", "vec3<u32>"]:
            with self.assertRaisesRegex(ValueError, "varying mismatch"):
                layout.link(dict(source, frag=source["frag"].replace("vec3<f32>", wrong)))
        with self.assertRaisesRegex(ValueError, "varying mismatch"):
            layout.link(dict(source, frag=source["frag"].replace("@interpolate(flat)", "")))

    def test_unsupported_sources_fail(self):
        with self.assertRaisesRegex(ValueError, "sampler array"):
            translate.prepare("uniform sampler2D maps[4];", "frag", {})
        with self.assertRaisesRegex(ValueError, "Invalid uniform stride"):
            layout.wgsl_layout(
                "struct Scene {\n    values: array<f32, 2>,\n}\n"
                "@group(0) @binding(1) var<uniform> fields: Scene;",
                "",
            )

    @unittest.skipUnless(
        all(shutil.which(tool) for tool in ("glslang", "spirv-val", "naga")),
        "Offline shader compilers are not installed",
    )
    def test_actual_conversion(self):
        with TemporaryDirectory() as temp:
            root = Path(temp)
            first, second = root / "first", root / "second"
            out, cache = root / "generated", root / "cache"
            checker = os.environ.get("AKL_WGSL_CHECKER")
            validator = Path(checker) if checker else None
            capture(first)
            capture(second)
            folders = [first, second]
            rows = build.build(folders, out, cache, validator)
            self.assertEqual(len(rows), 1)
            row = rows[0]
            self.assertEqual(row["id"], "000")
            self.assertEqual(row["key"], "-".join(map(build.fnv, (VERTEX, FRAGMENT))))
            vert = row["vert"]
            frag = row["frag"]
            self.assertEqual(vert["block"]["binding"], 0)
            self.assertEqual(frag["block"]["binding"], 1)
            attrs = {i["name"]: i for i in vert["attributes"]}
            self.assertEqual(attrs["instanceMatrix"]["count"], 4)
            self.assertEqual(attrs["uv"]["location"], 5)
            vfields = {i["name"]: i for i in vert["block"]["fields"]}
            self.assertEqual(vfields["projectionMatrix"]["matrixStride"], 16)
            self.assertEqual(vfields["hidden"]["type"], "bool")
            ffields = {i["name"]: i for i in frag["block"]["fields"]}
            self.assertEqual(ffields["colorBands[0]"]["arrayStride"], 16)
            self.assertEqual(ffields["colorBands[0]"]["count"], 2)
            self.assertEqual(ffields["lights[0].direction"]["arrayStride"], 32)
            self.assertEqual(ffields["lights[0].offset"]["offset"], 16)
            samplers = {i["name"]: i for i in frag["textures"]}
            self.assertIsNone(samplers["terrain"]["sampler"])
            self.assertTrue(samplers["sun[0]"]["depth"])
            self.assertTrue(samplers["sun[0]"]["comparison"])
            self.assertEqual(samplers["sun[0]"]["sampler"], 33)
            code = (out / "000.frag.wgsl").read_text()
            self.assertTrue(code.startswith("diagnostic(off, derivative_uniformity);"))
            self.assertIn("textureSampleCompareLevel(", code)
            self.assertIn("textureLoad(", code)

            def snapshot():
                return {
                    path.name: (path.stat().st_mtime_ns, path.read_bytes()) for path in out.iterdir()
                }

            generated = snapshot()
            with patch.object(
                translate, "compile_stage", side_effect=AssertionError("unexpected cache miss")
            ):
                self.assertEqual(build.build(folders, out, cache, validator), rows)
            self.assertEqual(snapshot(), generated)
            capture(second, FRAGMENT.replace("128.", "256."))
            appended = build.build(list(reversed(folders)), out, cache, validator)
            self.assertEqual(len(appended), 2)
            self.assertEqual(appended[0], row)
            self.assertEqual(appended, json.loads((out / "manifest.json").read_bytes()))
            generated = snapshot()
            capture(second, FRAGMENT.replace("128.", "invalidGLSL"))
            with self.assertRaisesRegex(RuntimeError, "glslang failed"):
                build.build(folders, out, cache, validator)
            self.assertEqual(snapshot(), generated)


if __name__ == "__main__":
    unittest.main()
