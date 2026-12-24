"""Fit gables on the Ngāpipi boatsheds against the 2024 1 m DSM (NZVD2016).

python3 scripts/auckland/boatshed-roofs.py BA32_10000_0402.tiff --check
The horizontal roof-edge observations and their original plans are immutable.
Keep one fifth of the projected samples entirely out of the fit.
"""
from pathlib import Path
import argparse
import json
import subprocess
import numpy as np
import rasterio as rio

root = Path(__file__).resolve().parents[2] / 'src/auckland'


def points(t, a, b, c, column):
    # Barycentric coordinates on the two spans of each uncut pitch.
    x, z = (t-a).T
    (u, v), (p, q) = b-a, c-a
    d = u*q-v*p
    s, f = (x*q-z*p)/d, (z*u-x*v)/d
    hit = (s >= -1e-8) & (f >= -1e-8) & (s+f <= 1.00000001)
    return np.where(hit, [1-s-f, s, f][column], np.nan)


def rendered(rows):
    # The actual WebGPU mesh cuts these pitches around rooflights. Check
    # its triangles independently, after centimetre rounding and cuts.
    code = """
      import {blocks} from './src/auckland/outlook-build.js'
      import {boathouses} from './src/auckland/coastal-boatshed-data.js'
      const out=[]
      for(const [,,,r] of boathouses){
        const c=blocks([[4,-1,[r]]]),tri=[]
        for(const k of c.index)if(c.colour[k*4+3]===19)tri.push(Array.from(c.position.subarray(3*k,3*k+3)))
        out.push([r[0],tri])
      }
      console.log(JSON.stringify(out))
    """
    text = subprocess.check_output(['node', '--single-threaded', '--input-type=module', '-e', code],
                                   cwd=root.parents[1])
    data = dict(json.loads(text))
    assert set(data) == {row[3][0] for row in rows}
    return data


def register(entry, coords, dsm, triangles):
    _, _, _, row, _, _, street, sea = entry
    ring = .1*np.array(row[1]).reshape(-1, 2)+[4800, -1200]
    if np.linalg.det(np.stack([ring, np.roll(ring, -1, 0)], axis=1)).sum() > 0:
        ring = ring[::-1]

    def edge(i):
        return ring[i], ring[(i+1) % len(ring)]

    a, b = edge(street)
    c, d = edge(sea)
    # The long side to the south meets a very short return on a bend.
    tip = edge(street-1)[0] if len(ring) == 5 else a
    f, h = (a+b)/2, (c+d)/2
    axis = (h-f)/np.linalg.norm(h-f)
    normal = np.array([-axis[1], axis[0]])
    t, u = ((coords-f) @ np.stack([axis, normal], axis=1)).T
    width = (np.linalg.norm(tip-b)+np.linalg.norm(c-d))/2
    length = np.linalg.norm(h-f)
    mask = ((t > .8) & (t < length-.8) & (abs(u) < width*.5-.22) &
            (dsm > 4.4) & (dsm < 7.8))
    xy, y = coords[mask], dsm[mask]
    test = ((np.floor(xy[:, 0])+3*np.floor(xy[:, 1])) % 5) == 0
    best = None
    for start in np.arange(-.9, .91, .1):
        ridge = f+(b-a)*start/np.linalg.norm(b-a)
        for end in np.arange(-.9, .91, .1):
            peak = h+(c-d)*end/np.linalg.norm(c-d)
            height = np.fmax(1-points(xy, a, ridge, peak, 0), points(xy, a, peak, d, 1))
            if len(ring) == 5:
                height = np.fmax(height, points(xy, a, d, tip, 1)*0)
            height = np.fmax(height, points(xy, ridge, b, c, 0))
            height = np.fmax(height, 1-points(xy, ridge, c, peak, 1))
            valid = np.isfinite(height)
            design = np.stack([np.ones_like(y), height], axis=1)
            keep = valid & ~test
            for _ in range(3):
                eave, rise = np.linalg.lstsq(design[keep], y[keep], rcond=None)[0]
                error = abs(eave+rise*height-y)
                keep = valid & ~test & (error < .347)
            if keep.sum() < .5*len(y) or not .25 < rise < 2.3:
                continue
            loss = np.minimum(.23, error[valid & ~test]).mean()
            score = loss+.003*(abs(start)+abs(end))
            if best is None or score < best[0]:
                best = score, [round(v*100) for v in [eave, eave+rise, start, end]], error[valid & test], valid & test
    if best is None:
        raise ValueError('Insufficient paired roof returns')
    errors = best[2]
    if triangles is not None:
        X = xy[best[3]]
        beam = np.full(len(X), np.nan)
        for vertices in np.array(triangles).reshape((-1, 3, 3)):
            a, b, c = vertices[:, [0, 2]]
            Y = sum(points(X, a, b, c, j)*v for j, v in enumerate(vertices[:, 1]))
            beam = np.fmax(beam, Y)
        assert np.isfinite(beam).all()
        errors = abs(y[best[3]]-beam)
    return best[1], errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dsm", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    rows = json.loads((root/'coastal-boatshed-data.js').read_text().split('export const boathouses=')[1])
    x0, z0 = 4945, -255
    with rio.open(args.dsm) as source:
        assert source.crs.to_epsg() == 2193 and source.res == (1, 1)
        j, i = source.index(1756000+x0+.5, 5919600-z0-.5)
        values = source.read(1, window=rio.windows.Window(i, j, 80, 115), masked=True).filled(np.nan)
    z, x = np.indices(values.shape)
    coords = np.column_stack([x.ravel()+x0+.5, z.ravel()+z0+.5])
    models, checks = [], []
    mesh = rendered(rows) if args.check else {}
    for entry in rows:
        q, error = register(entry, coords, values.ravel(), mesh.get(entry[3][0]))
        print(entry[3][0], *q, len(error), np.median(error).round(3))
        assert len(error) >= 6 and np.median(error) < .25
        models.append(q)
        checks.extend(error)
    print(len(checks), 'reserved cells, median and p90', np.percentile(checks, [50, 90]).round(3))
    output = root/'coastal-boatshed-roofs.js'
    text = ('// scripts/auckland/boatshed-roofs.py. Auckland 2024 DSM, CC BY 4.0.\n'
            '// Eave and ridge elevations, signed ridge offsets at street and bay, cm.\n'
            'export const gables='+json.dumps(models, separators=(',', ':'))+'\n')
    if args.check:
        if output.read_text() != text:
            raise SystemExit('Boatshed gables differ from the registered survey.')
    else:
        output.write_text(text)


if __name__ == '__main__':
    main()
