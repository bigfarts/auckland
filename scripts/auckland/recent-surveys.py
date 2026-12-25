"""Acquire the older Auckland surface surveys for recent-roofs.py.

The catalogue keys and checksums are the public LINZ National Elevation
STAC item asset names and SHA-256 digests. The browser never fetches these.
"""
from argparse import ArgumentParser
import hashlib
import json
from pathlib import Path
import re
from tempfile import TemporaryDirectory
from urllib.request import urlopen


BASE = "https://nz-elevation.s3.ap-southeast-2.amazonaws.com/auckland/"
SURVEYS = {"old0": "auckland-north_2016-2018", "old1": "auckland-south_2016-2017"}


def checksum(path):
    digest = hashlib.sha256()
    with path.open("rb") as f:
        for data in iter(lambda: f.read(1 << 18), b""):
            digest.update(data)
    return digest.hexdigest()


def fetch(folder, band, name, expected, check):
    if not re.fullmatch(r"[A-Z]{2}\d{2}_10000_0[1-5]0[1-5]", name):
        raise ValueError(name)
    dst = folder / band / (name + ".tiff")
    if dst.is_file():
        if checksum(dst) != expected:
            raise ValueError(f"Different local file at {dst}")
        return
    if check:
        raise FileNotFoundError(dst)
    src = BASE + SURVEYS[band] + "/dsm_1m/2193/" + dst.name
    dst.parent.mkdir(exist_ok=True, parents=True)
    with TemporaryDirectory(dir=dst.parent) as tmp:
        local = Path(tmp) / dst.name
        with urlopen(src, timeout=100) as response, local.open("wb") as out:
            for buf in iter(lambda: response.read(1 << 18), b""):
                out.write(buf)
        if checksum(local) != expected:
            raise ValueError(f"Source file changed at {src}")
        local.replace(dst)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--check", action="store_true", help="only verify existing files")
    args = parser.parse_args()
    manifest = json.loads(Path(__file__).with_suffix(".json").read_text())
    for key in SURVEYS:
        for stem, digest in manifest[key].items():
            fetch(args.cache, key, stem, digest, args.check)
        print(key, len(manifest[key]), "verified")
