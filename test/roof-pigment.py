"""Compare the isolated WGSL hue operation against local RGB controls.

Values are linear RGB divided by luminance before the sRGB conversion.
This tests pigment, independently of daylight, shadows and tone mapping.
"""

import numpy as np

weights = np.array([0.225, 0.680, 0.095])


def linear(rgb, packed):
    q = np.asarray(rgb) / 255.0
    return q**2.2 if packed else np.where(q < 0.04045, q / 12.92, ((q + 0.055) / 1.055)**2.4)


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def normalized(rgb):
    q = np.clip(rgb * (0.18 / (rgb @ weights)[:, None]), 0, 1)
    return 255 * np.where(q < 0.0031308, 12.92 * q, 1.055 * q**(1/2.4) - 0.055)


def controls(rows, packed, split, validate):
    source, tone, target = [], [], []
    for q, ref in rows:
        sample = q['observations'][3 if q['reason'] == 'narrow' else 4]
        if sample[1] >= 5:
            source.append(sample[2:5])
            tone.append(q['tone'])
            target.append(ref)
    compare(source, tone, target, packed, split, validate)


def unchanged(path, report, split, validate):
    rows = np.loadtxt(path, dtype='i8')
    keep = rows[~np.isin(rows[:, 0], list(report))]
    for packed in (False, True):
        compare(keep[:, 2:5], keep[:, 1], keep[:, 5:8], packed, split, validate)


def compare(source, tone, target, packed, split, validate):
    value = linear(source, False)
    paint = linear(split(np.asarray(tone)), packed)
    observed = normalized(linear(target, False))
    luma, point = (v @ weights for v in (paint, value))
    green = ((value[:, 1] - value[:, 0])*0.71 + (value[:, 1] - value[:, 2])*0.63) / (point + 0.049)
    clear = (1 - smooth(0.057, 0.196, green)) * smooth(0.023, 0.103, point)
    clear *= smooth(0.127, 0.562, (point + 0.009) / (luma*1.29 + 0.061))
    old_dye = np.clip((value + 0.03) / (point[:, None] + 0.03), 0.641, 1.371)
    old_colour = 1 + (old_dye - 1) * (0.519 * clear[:, None])
    exposed = (point + 0.02) / (luma*1.21 + 0.04)
    support = clear * (1 - smooth(1.76, 3.42, exposed)) * (1 - smooth(0.84, 0.99, point))
    ratio = (value + 0.03)*(luma[:, None] + 0.03) / ((paint + 0.03) * (point[:, None] + 0.03))
    new_colour = 1 + np.clip(ratio - 1, -0.36, 0.40) * (0.62 * support[:, None])

    def tinted(dye, confidence, key):
        # Sample warm and cool endpoints plus their neutral midpoint.
        # sheetKey depends on floating point and is not the observation.
        a = np.array([1.039, 0.991, 0.953])
        b = np.array([0.93, 0.986, 1.053])
        variation = a + key * (b - a)
        varied = 1 + (variation - 1) * (1 - 0.8*confidence)
        base = luma[:, None] + (paint - luma[:, None]) * (1.149 - 0.149*confidence)
        return normalized(np.maximum(0.009, base) * varied * dye)

    for key in (0.0, 0.5, 1.0):
        prior = tinted(old_colour, 0, key)
        current = tinted(new_colour, support[:, None], key)
        print('Packed' if packed else 'Walking', 'variation', key)
        validate(np.stack([np.abs(v - observed).mean(axis=1) for v in (prior, current)], axis=1))
