#!/usr/bin/env python3
"""Build the WebGPU program table from one or more Three shader captures."""

import argparse
import hashlib
import json
from pathlib import Path
import struct
import sys
import tempfile

import layout
import translate

HERE = Path(__file__).resolve().parent
STAGES = ("vert", "frag")


def fnv(source):
    """The browser hashes JavaScript UTF-16 code units, including CR/LF."""
    h = 2166136261
    for (c,) in struct.iter_unpack("<H", source.encode("utf-16-le")):
        h = ((h ^ c) * 16777619) & 0xFFFFFFFF
    return f"{h:08x}"


def read(file, default=None):
    return json.loads(file.read_bytes()) if file.exists() else default


def write(file, data):
    if not isinstance(data, str):
        data = json.dumps(data, separators=(",", ":"))
    encoded = data.encode("utf-8")
    if file.exists() and file.read_bytes() == encoded:
        return
    file.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=file.parent, delete=False) as stream:
        stream.write(encoded)
        source = Path(stream.name)
    source.chmod(0o644)
    source.replace(file)


def captures(folders):
    for folder in folders:
        if (folder / "manifest.json").is_file():
            yield folder
        else:
            files = sorted(folder.glob("*/manifest.json"))
            if not files:
                raise ValueError(f"No capture manifests under {folder}")
            for file in files:
                yield file.parent


def discover(folders, cache, out):
    """Compare the full sources before allowing identical runtime keys."""
    seen = {}
    first = []
    keys = read(cache / "hashes.json", {})
    for i, folder in enumerate(captures(folders)):
        for name, *_ in read(folder / "manifest.json"):
            if not isinstance(name, str) or not name.isdigit():
                raise ValueError(f"Expected a numeric pair ID in {folder}")
            source = {stage: (folder / f"{name}.{stage}").read_bytes() for stage in STAGES}
            digest = hashlib.sha256(b"\0".join(source.values())).hexdigest()
            if digest not in keys:
                keys[digest] = "-".join(fnv(s.decode("utf-8")) for s in source.values())
            key = keys[digest]
            if key in seen and seen[key][0] != digest:
                raise ValueError("Program hash collision: " + key)
            seen.setdefault(key, (digest, folder, name))
            if i == 0:
                first.append(key)
    if not seen:
        raise ValueError("Empty capture")
    write(cache / "hashes.json", keys)

    # Retain the first capture's numeric order for reviewing a frame.
    # Later captures append only unseen programs. Preserve assigned IDs
    # on incremental runs even if the order of the input folders changes.
    previous = read(out / "manifest.json", [])
    if previous:
        ids = {row["id"]: row["key"] for row in previous if row["key"] in seen}
        nxt = max(int(row["id"]) for row in previous) + 1
    else:
        ids = {f"{i:03}": key for i, key in enumerate(first)}
        nxt = len(ids)
    existing = set(ids.values())
    for key in seen:
        if key not in existing:
            ids[f"{nxt:03}"] = key
            nxt += 1
    for id0, key in ids.items():
        if not id0.isdigit():
            raise ValueError("Invalid cached program ID")
        digest, folder, name = seen[key]
        yield id0, key, digest, folder, name


def stamp(validator):
    sha = hashlib.sha256()
    for file in sorted(HERE.glob("*.py")):
        sha.update(file.read_bytes())
    for name in ("glslang", "spirv-val", "naga"):
        sha.update(translate.run(name, "--version").encode())
    if validator:
        sha.update(validator.read_bytes())
    return sha.hexdigest()


def emit(stage, src, slots, cache, validator):
    # Fragment inputs depend on the locations assigned by the vertex stage.
    sha = hashlib.sha256(stage.encode() + src + json.dumps(slots).encode()).hexdigest()
    file = cache / (sha + ".json")
    result = read(file)
    if result is None:
        text = translate.preprocess(src.decode("utf-8"), stage)
        adapted, attributes, textures = translate.prepare(text, stage, slots)
        wgsl = translate.compile_stage(adapted, stage)
        data = layout.stage_data(wgsl, text, attributes, textures)
        if validator:
            with tempfile.TemporaryDirectory(prefix="layout-") as folder:
                stage_path = Path(folder) / f"{stage}.wgsl"
                stage_path.write_text(wgsl, encoding="utf-8")
                layout.verify_layout(validator, data, stage_path)
        result = dict(slots=slots, source=wgsl, data=data)
        write(file, result)
    else:
        slots.update(result["slots"])
    return result["source"], result["data"]


def build(folders, out, cache, validator=None):
    if out.resolve() in {p.resolve() for p in captures(folders)}:
        raise ValueError("The output must be separate from capture folders")
    programs = list(discover(folders, cache, out))
    build_cache = cache / stamp(validator)
    ready = []
    for i, (id0, key, digest, folder, name) in enumerate(programs):
        slots = {}
        code = {}
        record = dict(id=id0, key=key)
        try:
            sources = {stage: (folder / f"{name}.{stage}").read_bytes() for stage in STAGES}
            if hashlib.sha256(b"\0".join(sources.values())).hexdigest() != digest:
                raise ValueError("Capture changed during conversion")
            for stage in STAGES:
                code[stage], record[stage] = emit(stage, sources[stage], slots, build_cache, validator)
            layout.link(code)
            ready.append((record, code))
        except Exception as error:
            raise RuntimeError(f"{folder / name} ({key})\n{error}") from error
        if (i + 1) % 50 == 0:
            print("Validated", i + 1, "of", len(programs), "pairs", flush=True)
    # Do not replace any output until all pairs have passed. Publish the
    # manifest last so consumers never discover an incomplete new record.
    for record, code in ready:
        id0 = record["id"]
        for stage, text in code.items():
            write(out / f"{id0}.{stage}.wgsl", text)
        write(out / f"{id0}.json", record)
    rows = [item[0] for item in ready]
    write(out / "manifest.json", rows)
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--captures",
        nargs="+",
        type=Path,
        required=True,
        help="Capture folders or a parent containing them",
    )
    parser.add_argument("--out", type=Path, required=True, help="Generated WGSL and manifest folder")
    parser.add_argument("--cache", type=Path, help="Optional incremental cache folder")
    parser.add_argument(
        "--validator", type=Path, help="Optional independently compiled Naga 30 checker"
    )
    args = parser.parse_args()
    cache = args.cache or args.out.with_name("." + args.out.name + ".compile")
    if not args.validator:
        print(
            "Using Naga CLI. Supply --validator for the independent WGSL layout check.", file=sys.stderr
        )
    rows = build(args.captures, args.out, cache, args.validator)
    print(
        "Published",
        len(rows),
        "rows with",
        len(set(r["key"] for r in rows)),
        "unique programs to",
        args.out,
    )


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RuntimeError) as exc:
        sys.exit(str(exc))
