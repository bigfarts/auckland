"""Create metric reference sheets locally. See corner-lights.md for inputs and measurements."""

import argparse
import json
import runpy
from pathlib import Path

import cv2
import numpy as np
from scipy.signal import find_peaks

here = Path(__file__).resolve().parent
survey = runpy.run_path(here / 'panel-tints.py')
seq = '3595337'


def replay(photos, work):
    capture = json.loads((here / 'street-cladding.json').read_text())['sequences'][seq]
    frames = {
        **capture['frames'],
        **json.loads((here / 'panel-tints.json').read_text())['cameras'][seq]['extra'],
    }
    work.mkdir(parents=True, exist_ok=True)
    measurements = {}

    def views(name, indices, line, y, depth, left, right, scale):
        wall = survey['Wall'](dict(id=0, y=y, wall=6, lines=[[*line, 6]]), 0)
        u, v = np.meshgrid(np.arange(left, right, 1 / scale), np.arange(8, -1, -1 / scale))
        xyz = wall.positions(v, depth, u)
        grid = (abs(u - u.round()) < 0.009) | (abs(v - v.round()) < 0.009)
        result = []
        for f in indices:
            p = frames[str(f)]
            path = next((d / f'{p[0]}.jpg' for d in photos if (d / f'{p[0]}.jpg').is_file()), None)
            if not path:
                raise FileNotFoundError(f'Missing processed frame {p[0]}.jpg')
            img = cv2.imread(str(path))
            if img is None or img.shape[1] != 4000:
                raise ValueError(f'Expected a processed 4000 px frame at {path}')
            uv, z = survey['project'](p, xyz)
            crop = cv2.remap(img, (uv * 4000).astype('f4'), None, cv2.INTER_LINEAR)
            crop[z < 1] = 0
            result.append(crop[:, :, ::-1])
            review = crop.copy()
            review[grid] = review[grid] * 0.76 + np.array([75, 112, 236]) * 0.24
            if not cv2.imwrite(str(work / f'{name}-{f}.jpg'), review, [1, 97]):
                raise OSError(work)
        return result

    def sample(name, shots, centres, white, w=24, h=18):
        rgb = [
            np.median(im[y - h : y + h, x - w : x + w].reshape(-1, 3), axis=0)
            for im, (x, y) in zip(shots, centres, strict=True)
        ]
        body = np.mean(rgb, 0) * [233, 232, 226] / capture['white'][white]
        print(name, np.array(rgb).tolist(), 'scaled', body.round().tolist())
        measurements[name] = dict(rgb=np.array(rgb).tolist(), scaled=body.tolist())

    a, b = 16.1, 15.5
    views('stair', [34, 35, 36], [-7482.2, -7219.7, -7487.6, -7207.7], a, 0.45, 4, 14, 100)
    front = views('stack', [36, 37], [-7487.6, -7207.7, -7482.3, -7205.3], a, 0.63, -1, 8, 100)
    sample('spandrel', front, [(379, 543), (301, 541)], 'front')
    link = views('link', [35, 36, 37], [-7481.9, -7206.3, -7476.6, -7203.8], a, 0.2, -2, 7.86, 105)
    sample('boards', link[:2], [(850, 558), (824, 546)], 'front', 14, 36)
    pitch = []
    for im, x in zip(link[:2], [844, 829]):
        profile = np.median(im[325:555, x - 11 : x + 11].mean(2), 1)
        peaks, _ = find_peaks(-profile, prominence=8, distance=11)
        if len(peaks) < 9:
            raise ValueError('Insufficient course contrast')
        pitch.append(float(np.median(np.diff(peaks)) / 105))
    measurements['pitch'] = pitch
    print('Board repeat in metres', pitch)

    views('slot', [37, 39], [-7462.4, -7158.2, -7472.9, -7162.1], b, 0.36, -0.5, 12, 75)
    views('side', [51, 52], [-7462.4, -7158.2, -7472.9, -7162.1], b, 0.4, -3, 14.2, 68)
    views('entry', [37, 38, 39], [-7472.9, -7162.1, -7473.9, -7159.1], b, 0.17, -1.679, 10, 100)
    leg = views('return', [51, 52], [-7473.9, -7159.1, -7474.7, -7159.4], b, 0.01, -2, 3, 84)
    sample('return', leg, [(297, 309)] * 2, 'endW', 29, 59)
    wing = views('wing', [37, 39], [-7474.7, -7159.4, -7475.7, -7156.6], b, 0, -2, 6, 100)
    sample('wing', wing, [(109, 252), (166, 250)], 'end')
    far = views('rear', [37, 39], [-7473.9, -7155.9, -7475.2, -7152.5], b, 0, -2, 6, 100)
    sample('rear', far, [(275, 266), (334, 250)], 'end')
    (work / 'controls.json').write_text(json.dumps(measurements, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--work', type=Path, required=True)
    parser.add_argument('--photos', type=Path, nargs='+', required=True)
    args = parser.parse_args()
    replay(args.photos, args.work)
