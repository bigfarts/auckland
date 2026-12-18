"""Rebuild the shared, continuous timber shells on the mature crown models.

Run python3 scripts/auckland/vegetation-carve.py from the repository.
Needs node, NumPy, SciPy, scikit-image and fast-simplification. The client
reads the packed geometry only. All coordinates are relative to the root
of a normalised crown. There are no scene positions, camera positions or
street-specific dimensions in the shapes.
"""
from pathlib import Path
import argparse
import base64
import subprocess
import json
import struct
import time

import fast_simplification
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes

ROOT = Path(__file__).resolve().parents[2]
STEP = .021
SKELETON = """
import {CatmullRomCurve3} from './vendor/three/three.module.js'
import {vaultedCrown} from './src/auckland/vegetation-pollards.js'
import {patterns} from './src/auckland/vegetation-clusters.js'
console.log(JSON.stringify(patterns.map((_,i)=>{
  const {limbs}=vaultedCrown(i)
  return limbs.flatMap(({path,r,root,phase,rank})=>{
    if(rank>1)return []
    const steps=4
    const points=new CatmullRomCurve3(path).getPoints((path.length-1)*steps)
    const profile=points.map((p,j)=>{
      const k=Math.min(r.length-2,Math.floor(j/steps))
      return [...p.toArray(),r[k]+(r[k+1]-r[k])*(j/steps-k)]
    })
    return [{base:root&&rank===0,phase,profile}]
  })
})))
"""


SURVEY = """
import {CatmullRomCurve3} from './vendor/three/three.module.js'
import {scaffoldTree} from './src/auckland/vegetation-ramification.js'
import {canopies} from './src/auckland/vegetation-canopies.js'
const models={}
for(const name of Object.keys(canopies)){
  const {limbs}=scaffoldTree(name)
  models[name]=limbs.flatMap(({path,r,root,phase,rank})=>{
    if(rank>1)return []
    const steps=4
    const points=new CatmullRomCurve3(path).getPoints((path.length-1)*steps)
    const profile=points.map((p,j)=>{
      const k=Math.min(r.length-2,Math.floor(j/steps))
      return [...p.toArray(),r[k]+(r[k+1]-r[k])*(j/steps-k)]
    })
    return [{base:root&&rank===0,phase,profile}]
  })
}
console.log(JSON.stringify(models))
"""

def extent(samples, pad, origin, shape):
    lo = (samples.min(axis=0)-pad-origin)/STEP
    hi = (samples.max(axis=0)+pad-origin)/STEP
    return (np.floor(lo).astype(int).clip(0, shape),
            np.ceil(hi).astype(int).clip(0, shape))


def block(a, b):
    return tuple(slice(lo, hi) for lo, hi in zip(a, b))


def sweep(volume, origin, branch):
    ring = np.asarray(branch["profile"], dtype="f4")
    points, radii = ring[:, :3], ring[:, 3]
    base = branch["base"]
    # The lower pōhutukawa limbs have a few deep, winding ribs that
    # continue the buttresses out into the secondary stems. Measure angle
    # around the long axis of each limb so oblique ribs remain aligned.
    fluted = branch.get("fluted") and not base and radii.max() > .075
    if fluted:
        axis = points[-1]-points[0]
        axis /= np.linalg.norm(axis)
        ref = np.array([1,0,0] if abs(axis[0]) < .8 else [0,0,1], dtype="f4")
        tangent = np.cross(axis, ref)
        tangent /= np.linalg.norm(tangent)
        side = np.cross(tangent, axis)
    phase = np.float32(branch["phase"])
    # Smooth-union only across distinct limbs. Successive samples of
    # one curve use nearest-distance to avoid inflating a sinuous elbow.
    blend = np.float32(.012+.424*radii.max())
    pad = blend + STEP*4
    low, high = extent(points, radii.max()+pad, origin, volume.shape)
    own = np.full(high-low, 1., dtype="f4")
    for i, (a, b) in enumerate(zip(points, points[1:])):
        v = b-a
        r, end = radii[i:i+2]
        start, finish = extent(points[i:i+2], max(r, end)+pad, origin, volume.shape)
        coord = [np.arange(lo, hi, dtype="f4")*STEP+offset-c
                 for lo, hi, offset, c in zip(start, finish, origin, a)]
        x, y, z = coord[0][:, None, None], coord[1][None, :, None], coord[2][None, None, :]
        if base:
            # The bole is described by horizontal sections. A spherical
            # underground end would inflate the visible buttresses.
            t = np.clip(y/max(v[1], .0001), 0., 1.)
        else:
            t = np.clip((v[0]*x+v[1]*y+v[2]*z)/max(v@v, 1.e-9), 0., 1.)
        dx, dy, dz = x-t*v[0], y-t*v[1], z-t*v[2]
        radius = r+t*(end-r)
        if base:
            h = a[1]+y
            a0 = np.arctan2(dz, dx)
            grain = (.057*np.sin(5*a0+phase+h*.94)+.032*np.cos(3*a0-phase+h*.58)
                     +.018*np.cos(9*a0+1.13*h))
            factor = 1+grain*(.77+1.27*np.exp(-np.maximum(h, 0)*3.29))
            signed = np.sqrt(dx*dx+dz*dz)-radius*factor+1.31*np.abs(dy)
        else:
            if fluted:
                angle = np.arctan2(side[0]*dx+side[1]*dy+side[2]*dz,
                                   tangent[0]*dx+tangent[1]*dy+tangent[2]*dz)
                h = a[1]+y
                grain = (.078*np.cos(3*angle+phase+.924*h)
                         + .074*np.sin(5*angle-phase+.873*h)
                         + .033*np.cos(8*angle-.816*h))
                radius = radius*(1+grain)
            signed = np.sqrt(dx*dx+dy*dy+dz*dz)-radius
        slab = own[block(start-low, finish-low)]
        np.minimum(slab, signed, out=slab)
    parent = volume[block(low, high)]
    junction = np.maximum(0., blend-np.abs(parent-own))
    parent[:] = np.minimum(parent, own)-junction*junction*(.25/blend)


def extract(branches, boles=False):
    nodes = np.concatenate([np.asarray(m["profile"])[:, :3] for m in branches])
    origin = (nodes.min(axis=0)-.244).astype("f4")
    origin[1] = -.513
    shape = np.ceil((nodes.max(axis=0)+.317-origin)/STEP).astype(int)
    field = np.full(shape, 1., dtype="f4")
    for m in branches:
        sweep(field, origin, m)
    # A buttress touching a footpath cannot taper back into air
    # under the soil. Extend the outer cambium down to its burrow,
    # restricting this correction to the basal quarter metre.
    if boles:
        top = int((.304-origin[1])/STEP)
        foot = int((-.193-origin[1])/STEP)
        at = field[:, foot:top, :]
        np.minimum.accumulate(at[:, ::-1, :], axis=1, out=at[:, ::-1, :])
    field[:, 0, :] = .067
    gaussian_filter(field, .589, output=field)
    vertices, faces, _, _ = marching_cubes(field, level=0, gradient_direction="ascent",
                                            allow_degenerate=False)
    return field, origin, vertices, faces


def zigzag(indices):
    diff = np.diff(indices.ravel().astype(int), prepend=0)
    out = bytearray()
    for n in ((diff << 1) ^ (diff >> 31)).tolist():
        while n >= 128:
            out.append(128+(n & 127))
            n >>= 7
        out.append(n)
    return out


def lod(tree, surface, count, precision):
    field, origin, vertices, faces = surface
    pos, tri = fast_simplification.simplify(vertices.copy(), faces.copy(),
                                              target_count=count, agg=5.5)

    # The volume gradient supplies continuous normals after reduction.
    def sample(at):
        return map_coordinates(field, at.T, order=1, mode="nearest")

    def unit(v):
        return v/np.maximum(1.e-12, np.linalg.norm(v, axis=1, keepdims=True))

    norm = unit(np.stack([sample(pos+axis)-sample(pos-axis) for axis in np.eye(3)], axis=1))
    # Trace outwards along both the normal and an inclined cone to catch
    # the creases where several semi-parallel branches share a collar.
    crease = np.zeros(len(pos))
    for distance in [1.62, 3.625, 7.8, 13.2]:
        ray = pos+norm*distance
        crease += np.clip(1-sample(ray)/(distance*STEP), 0., 1.)*.25
    pos = pos*STEP+origin
    x, y, z = pos.T
    relief = (np.sin(19*x+6.1*y+10*z+tree)*np.cos(3*x-5*y+14*z)*.0064 +
              np.sin(31*x-3.4*y-36*z)*np.sin(51*z-14*x-7*y+tree)*.0037 +
              np.sin(3.5*x-3.2*y+9*z)*.0072)*np.clip(1-y*.201, .38, 1)
    pos += norm*relief[:, None]
    a, b, c = pos[tri.T]
    fn = unit(np.cross(b-a, c-a))
    if np.mean(np.sum(fn*norm[tri[:, 0]], axis=1)) < 0:
        fn *= -1
        tri = tri[:, ::-1]
    n = np.zeros_like(pos)
    for j in range(3):
        np.add.at(n, tri[:, j], fn)
    norm = unit(.682*norm+.318*unit(n))
    # Order by first use, then use delta coordinates, compact signed
    # normals and zigzag deltas between successive triangle indices.
    point = np.rint(pos*precision).astype("i4")
    assert np.max(np.abs(point)) < 32768
    a, b, c = point[tri.T]
    tri = tri[np.any(np.cross(b-a, c-a), axis=1)]
    used, first = np.unique(tri, return_index=True)
    order = used[np.argsort(first)]
    inverse = np.zeros(len(pos), dtype="i4")
    inverse[order] = np.arange(len(order))
    p = point[order].astype("<i2")
    p[1:] -= p[:-1].copy()
    shading = np.empty((len(order), 4), "i1")
    shading[:, :3] = np.rint(norm[order]*127).astype("i1")
    shading[:, 3] = np.rint(255*(1-.804*crease[order])).astype("u1").view("i1")
    blob = (struct.pack("<HH", len(order), len(tri))+p.tobytes()+shading.tobytes()
            +zigzag(inverse[tri]))
    return base64.b64encode(blob).decode("ascii")


def main():
    options = argparse.ArgumentParser()
    options.add_argument('--canopies',action='store_true',help='carve the distributed broadleaf crowns')
    options.add_argument('--out',type=Path)
    args = options.parse_args()
    start = time.monotonic()
    source = SURVEY if args.canopies else SKELETON
    skeletons = json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e", source], cwd=ROOT))
    data = {} if args.canopies else []
    if args.canopies:
        # Coordinates of some high leaders exceed eight local metres.
        precision = 3072
        file = 'vegetation-sapwood.js'
    else:
        precision = 4096
        file = 'vegetation-sculpture.js'
    for i, key in enumerate(skeletons if args.canopies else range(len(skeletons))):
        tree = skeletons[key]
        if args.canopies:
            count = (2684 if key in {'young','standard'} else
                     4188 if key in {'fig','coast','plane','kauri','rock'} else 3396)
            targets = [count, round(count*.23)]
        else:targets = [13448,2520]
        if args.canopies and key in {'coast','rock'}:
            for branch in tree:
                branch['fluted'] = True
        surf = extract(tree, key in {'avenue','verge','standard','young'})
        lods = [lod(i, surf, n, precision) for n in targets]
        if args.canopies:data[key] = lods
        else:data.append(lods)
        print(key, len(tree), len(surf[3]), sum(map(len, lods)), round(time.monotonic()-start, 2),
              flush=True)
        del surf
    dest = args.out or ROOT/"src/auckland"/file
    header = "// Continuous, shaded forks for the shared crown shapes.\n"
    header += "// Generated by scripts/auckland/vegetation-carve.py"
    if args.canopies:header += " --canopies"
    header += "\nexport const shells=\n"
    dest.write_text(header+json.dumps(data, indent=2)+"\n")
    print(dest.name, dest.stat().st_size)


if __name__ == "__main__":
    main()
