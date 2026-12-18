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
SAMPLE = """
import {CatmullRomCurve3} from './vendor/three/three.module.js'
function timber({limbs}){
  const children=new Map()
  for(const {path,r} of limbs)children.set(path[0],Math.max(children.get(path[0])||0,r[0]))
  return limbs.flatMap(({path,r,root,phase,rank})=>{
    if(rank>1)return []
    const steps=4
    const points=new CatmullRomCurve3(path).getPoints((path.length-1)*steps)
    const profile=points.map((p,j)=>{
      const k=Math.min(r.length-2,Math.floor(j/steps))
      return [...p.toArray(),r[k]+(r[k+1]-r[k])*(j/steps-k)]
    })
    const leader=!root&&rank===0
    const anchor=leader?path.findIndex((p,i)=>i>0&&children.has(p))*steps:0
    const end=children.get(path.at(-1))||0
    return [{base:root&&rank===0,root,phase,leader,anchor,end,profile}]
  })
}
"""
SKELETON = SAMPLE+"""
import {vaultedCrown} from './src/auckland/vegetation-pollards.js'
import {patterns} from './src/auckland/vegetation-clusters.js'
console.log(JSON.stringify(patterns.map((_,i)=>timber(vaultedCrown(i)))))
"""
SURVEY = SAMPLE+"""
import {scaffoldTree} from './src/auckland/vegetation-ramification.js'
import {canopies} from './src/auckland/vegetation-canopies.js'
const models={}
for(const name of Object.keys(canopies))models[name]=timber(scaffoldTree(name))
console.log(JSON.stringify(models))
"""


def leaders(branches):
    """Retain the measured ends while growing the pollard out in tiers.

    Project the crown demand onto the strongest, most separated leaders.
    Endpoints of each branch and its descendant network stay registered.
    The woody centre of a fork carries area for both children until they
    diverge, then tapers to the radius of the continuing leader.
    """
    stems = [b for b in branches if b.get("leader")]
    axis = np.asarray(branches[0]["profile"])
    hub = axis[-5, :3]
    p = np.array([b["profile"] for b in stems])
    directions = p[:, -1, :3] - hub
    directions /= np.linalg.norm(directions, axis=1)[:, None]
    demand = p[:, 0, 3]
    basal = directions[:, 1] < .408
    strength = demand * (.617 + directions[:, 1]) * ~basal
    parents = []
    # Angular separation avoids a single umbrella of mutually parallel
    # stems. A low lateral with room to extend remains on the old head.
    for _ in range(3 if len(stems) <= 8 else 4):
        j = np.argmax(strength)
        if strength[j] < .037:
            break
        parents.append(j)
        strength = np.minimum(strength, demand * (1 - directions@directions[j]) * 3.8)
    if not parents:
        return
    owners = np.asarray(parents)
    home = owners[np.argmax(directions@directions[owners].T, axis=1)]
    for j in range(len(stems)):
        if directions[j]@directions[home[j]] < .423:
            basal[j] = True
    # Offset the first unions over the upper knuckle; don't lower the
    # clearance under a cut limb extending towards the road.
    indices = np.arange(p.shape[1])
    freeze = [b["anchor"] if b["anchor"] > 0 else len(indices)-1 for b in stems]
    for j in range(len(stems)):
        phase = stems[j]["phase"]
        if basal[j] or j in parents:
            lift = (.196 if j in parents else .126)*(.46+.51*np.sin(phase-1.439*j))
            p[j, :, 1] += lift*np.maximum(0., 1-indices/freeze[j])**2
    for j in parents:
        host = p[j]
        children = [k for k in range(len(p)) if k != j and home[k] == j and not basal[k]]
        children.sort(key=lambda k: directions[k]@directions[j])
        distance = np.r_[0, np.cumsum(np.linalg.norm(np.diff(host[:, :3],axis=0),axis=1))]
        area = host[:, 3]**2
        for k, child in enumerate(children):
            limb = p[child]
            phase = stems[child]["phase"]
            tie = freeze[child]
            end = limb[tie, :3]
            reach = np.linalg.norm(end-hub)
            rise = max(.349, (end[1]-hub[1])*.723)
            join = min(.552 + k*.348 + .162*np.cos(phase+1.81*k),
                       reach*.611, distance[-1]*.546, rise/max(.36, directions[j,1]))
            start = np.array([np.interp(join, distance, a) for a in host[:, :3].T])
            # Span a fork with continuous tangents, reaching the first
            # side shoot precisely. Keep the irregularity of the original
            # curve but not the donor's slope at its far end.
            length = np.linalg.norm(end-start)
            old = limb[:tie+1, :3]
            f = np.r_[0, np.cumsum(np.linalg.norm(np.diff(old,axis=0),axis=1))]
            f = (f/f[-1])[:, None]
            along = end-start
            entry = (.612*along + .438*length*directions[j])
            tangent = end-limb[tie-1, :3]
            tangent *= length/max(1e-6, np.linalg.norm(tangent))
            bend = old-(old[0]+f*(end-old[0]))
            profile = start+f*along+f*(1-f)*((1-f)*(entry-along)+f*(along-tangent))
            old[:-1] = (profile+bend*(.378*f+.141))[:-1]
            limb[:tie, 3] *= 1+.129*np.exp(-((f[:-1,0]-.172)/.195)**2)
            blend = np.clip(.507+(join-distance)/.591, 0., 1.)
            area += (demand[child]*.782)**2 * blend*blend*(3-2*blend)
        host[:, 3] = np.minimum(host[:, 3]*1.678, np.sqrt(area))
    for b, profile in zip(stems, p):
        b["profile"] = profile.tolist()


def buttress(branches):
    """Vary the exposed lengths of structural roots under each leader."""
    trunk = branches[0]
    phase = trunk["phase"]
    axis = np.array(trunk["profile"])
    # A rounded knuckle, with a curved transition into the stem.
    axis[:,3] = gaussian_filter(axis[:,3], 1.373, mode='nearest')
    trunk["profile"] = axis.tolist()
    for b in branches[1:]:
        if b.get("leader"):
            break
        root = np.array(b["profile"])
        x, _, z, _ = root[-1]
        angle = np.arctan2(z, x)
        weight = .487+.325*np.cos(3*angle-phase)+.163*np.cos(b["phase"])
        u = np.linspace(0., 1., len(root))
        root[:,1] += .103*weight*np.cos(u*3.3)-.093*(1-weight)*u
        root[:,3] *= .749+.354*weight
        root[:, [0, 2]] *= (1-.217*(1-weight)*u**2)[:, None]
        b["profile"] = root.tolist()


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
    # Account for the thickness lost when a thin terminal knob is
    # filtered on the voxel lattice. Support the widest outgoing shoot
    # at its actual socket, then ease the swell back into the arm.
    if not branch.get("root") and branch.get("end"):
        arc = np.r_[0., np.cumsum(np.linalg.norm(np.diff(points[::-1], axis=0),axis=1))][::-1]
        reach = max(radii[-1], branch["end"]*1.072)
        radius = np.hypot(reach, STEP*1.191)
        collar = np.exp(-np.square(arc/(.107+2.127*radius)))
        radii = radii + np.float32(radius-radii[-1])*collar.astype("f4")
    # The lower pōhutukawa limbs have a few deep, winding ribs that
    # continue the buttresses out into the secondary stems. Measure angle
    # around the long axis of each limb so oblique ribs remain aligned.
    fluted = not base and radii.max() > .048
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
    blend = np.float32(.013+(.619 if branch.get("leader") else .452)*radii.max())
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
            split = .041*np.cos(2*a0+phase-.74*h) + .023*np.sin(7*a0-2.1*h+phase)
            grain += split+.027*np.cos(4*a0-.971*h)*np.cos(3*a0-1.19*h-phase)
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
                along = (a[0]+x)*axis[0] + h*axis[1] + (a[2]+z)*axis[2]
                u = angle + .159*np.sin(2.107*along+phase)
                grain = ((.851 if branch.get("fluted") else .316)*grain
                         + .052*np.cos(2*u+phase-.857*along)
                         + .033*np.sin(3*u+.68*along-phase)
                         + .018*np.sin(6*u-1.731*along+phase))
                grain *= np.clip((radius-.033)*14, 0., 1.)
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
    field[:, 0, :] = .067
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


def close_seams(point, tri):
    """Weld the quantized seams instead of removing zero-area faces.

    Surface reduction occasionally produces two near-coincident vertices
    and a thin sliver between them. If both round to the same integer,
    dropping the sliver alone opens a seam on the adjacent triangles.
    """
    _, first, alias = np.unique(point, axis=0, return_index=True, return_inverse=True)
    tri = first[alias.ravel()[tri]]
    for _ in range(5):
        tri = tri[(tri[:,0] != tri[:,1]) & (tri[:,0] != tri[:,2]) & (tri[:,1] != tri[:,2])]
        _, ids, count = np.unique(np.sort(tri,axis=1),axis=0,return_inverse=True,return_counts=True)
        tri = tri[count[ids.ravel()] == 1]
        a, b, c = point[tri.T]
        flat = tri[~np.any(np.cross(b-a, c-a), axis=1)]
        if not len(flat):
            return tri
        for face in flat:
            length = np.sum(np.diff(point[face[[0,1,2,0]]],axis=0)**2,axis=1)
            i = np.argmin(length)
            tri[tri==face[i]] = face[(i+1)%3]
    raise ValueError("Unresolved quantized fork")


def lod(tree, surface, count, precision):
    field, origin, vertices, faces = surface
    # Fit the decimation metric to a person walking close to the trunk.
    # Keep a denser mesh around low forks and spend fewer facets at the
    # outer canopy. This is invertible and needs no additional vertices.
    center = np.array([0.,.82,0.])
    scale = np.array([2.34,2.08,2.34])
    metric = np.arcsinh((vertices*STEP+origin-center)/scale)*scale/STEP
    pos, tri = fast_simplification.simplify(metric, faces.copy(),target_count=count,agg=5.5)
    pos = (np.sinh(pos*STEP/scale)*scale+center-origin)/STEP

    # The volume gradient supplies continuous normals after reduction.
    def sample(at):
        return map_coordinates(field, at.T, order=1, mode="nearest")

    def unit(v):
        return v/np.maximum(1.e-12, np.linalg.norm(v, axis=1, keepdims=True))

    norm = unit(np.stack([sample(pos+axis)-sample(pos-axis) for axis in np.eye(3)], axis=1))
    pos -= norm * (.577*np.clip(sample(pos)/STEP, -.68, .68))[:, None]
    # Trace outwards along both the normal and an inclined cone to catch
    # the creases where several semi-parallel branches share a collar.
    crease = np.zeros(len(pos))
    for distance in [1.62, 3.625, 7.8, 13.2]:
        ray = pos+norm*distance
        crease += np.clip(1-sample(ray)/(distance*STEP), 0., 1.)*.25
    # Trace four low-angle rays around the joint as well. A single
    # normal ray cannot see a neighbouring leader at a narrow crotch.
    side = unit(np.cross(norm, np.eye(3)[np.abs(norm).argmin(axis=1)]))
    back = np.cross(norm, side)
    cavity = np.zeros(len(pos))
    for axis in [side, back]:
        for sign in [-1, 1]:
            direction = norm * .49 + sign * axis * .872
            for d in [3.9, 8.4, 14.6]:
                cavity += np.clip(1-sample(pos+d*direction)/(d*STEP*.49), 0., 1.)/12
    crease = np.clip(.914*crease+.793*cavity,0.,1.)
    pos0 = pos
    pos = pos*STEP+origin
    x, y, z = pos.T
    relief = (np.sin(19*x+6.1*y+10*z+tree)*np.cos(3*x-5*y+14*z)*.0064 +
              np.sin(31*x-3.4*y-36*z)*np.sin(51*z-14*x-7*y+tree)*.0037 +
              np.sin(3.5*x-3.2*y+9*z)*.0072)*np.clip(1-y*.201, .38, 1)
    # Limit displacement on narrow shoots. The root grain should never
    # shear a thin crown tip off the parent surface.
    curvature = np.abs(sample(pos0+side*1.9)+sample(pos0-side*1.9)-2*sample(pos0))/STEP
    relief *= np.clip(1.213-curvature*.63, .174, 1.)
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
    tri = close_seams(point, tri)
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
        if not args.canopies:
            leaders(tree)
            buttress(tree)
        surf = extract(tree, not args.canopies or key in {'avenue','verge','standard','young'})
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
