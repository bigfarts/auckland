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
function timber({limbs,cfg}){
  const children=new Map(),outward=new Map()
  for(const {path,r,rank} of limbs){
    children.set(path[0],Math.max(children.get(path[0])||0,r[0]))
    if(rank<2||(outward.get(path[0])?.r??0)>=r[0])continue
    outward.set(path[0],{r:r[0],direction:path[1].clone().sub(path[0]).normalize().toArray()})
  }
  return limbs.flatMap(({path,r,root,phase,rank})=>{
    if(rank>1)return []
    const steps=4
    const points=new CatmullRomCurve3(path).getPoints((path.length-1)*steps)
    const profile=points.map((p,j)=>{
      const k=Math.min(r.length-2,Math.floor(j/steps))
      return [...p.toArray(),r[k]+(r[k+1]-r[k])*(j/steps-k)]
    })
    const leader=!root&&rank===0
    const anchor=!root?path.findIndex((p,i)=>i>0&&children.has(p))*steps:0
    const end=children.get(path.at(-1))||0
    const direction=outward.get(path.at(-1))?.direction
    const base=root&&rank===0
    return [{base,root,phase,leader,anchor,end,profile,direction,girth:base?cfg.trunk:undefined}]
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


# Deciduous and evergreen garden crowns with a single stem and several
# long radial branches. Pollards, coastal arches, emergent forest trees
# and measured avenue forms have their own branching patterns.
OPEN_CROWNS = {'lime', 'plane', 'verge', 'young', 'standard', 'poplar', 'broad', 'bush', 'thicket'}


def open_crown(name, branches):
    """Redistribute the wood between fixed shoots for an open-grown crown.

    Leave the survey and the control points shared with the outer twigs
    alone. The spine of the trunk, its buttresses, and the inner arms are
    all part of one solid. A smaller arm can grow from the shoulder of a
    stronger one.
    """
    trunk = branches[0]
    stem = np.array(trunk["profile"])
    roots = [m for m in branches[1:] if m["root"]]
    arms = [m for m in branches if not m["root"]]
    if not all(m.get("direction") and m.get("end") for m in arms):
        raise ValueError(f"Missing outgoing shoot on {name}")
    source = np.array([m["profile"] for m in arms])
    p = source.copy()
    n = len(p)
    juvenile = name in {"young", "standard"}
    upright = name == "poplar"
    phase = np.array([m["phase"] for m in arms])
    lean = trunk["phase"]
    start = source[:, 0, 1]
    bare = start[0]

    # The first shared attachment is a hard constraint. In a dormant
    # tree these sockets remain visible even without the terminal leaves.
    fixed = np.array([m["anchor"] if m["anchor"] > 0 else len(p[0])-1 for m in arms])
    tips = p[np.arange(n), fixed, :3]
    # The supported cross section follows the measured bud groups,
    # adjusted for the extra load carried at the base of a long arm.
    size = trunk["girth"]
    width = p[:, 0, 3]*(1.063 if juvenile or upright else 1.222)
    width *= .987 + .145*np.cos(phase+np.arange(n)*1.718)
    width[-1] = max(size*.423, width[-1])

    # Separate neighbouring collars over the crown. Keep enough room
    # for an elbow before reaching a fixed lateral, including a short
    # junction with a nested shoot on a recently planted standard.
    rise = start[-1]-bare
    f = np.arange(n)/(n-1)
    sites = bare+rise*f**.846
    sites += np.minimum(.178, .094*rise)*np.sin(phase+f*11.613)*np.sin(np.pi*f)
    sites[0] += (.018 if juvenile or upright else .114)
    sites[:-1] = np.maximum(start[:-1], np.minimum(sites[:-1], tips[:-1, 1]-.318))

    # Blend the abrupt offsets of the lower leaders over a physical
    # distance. Leave the epiphyte anchors on the bole and the base
    # registered to the original root point.
    top = sites[-1]
    heights = np.unique(np.r_[stem[stem[:, 1]<.22, 1], sites,
                              np.linspace(.213, top, max(21, round(top/.101)))])
    xz = np.array([np.interp(heights, stem[:, 1], u) for u in stem[:, [0, 2]].T]).T
    distance = heights[:, None]-heights[None, :]
    weights = np.exp(-(distance/(.153+size*.84))**2)
    curve = (weights@xz)/weights.sum(axis=1)[:, None]
    mix = np.clip((heights-.19)/.364, 0., 1.)
    error = np.maximum(1.e-5, np.linalg.norm(curve-xz, axis=1))
    adjust = (curve-xz)*np.minimum(1., .216*size/error)[:, None]
    xz += adjust*mix[:, None]
    u = np.clip((heights-.19)/(bare+.12), 0., 1.)
    arch = np.sin(np.pi*u)**2
    direction = np.array([np.cos(lean), np.sin(lean)])
    xz += size*.234*arch[:, None]*direction
    xz += size*.146*(arch*np.sin(u*6.15+lean))[:, None]*np.array([-direction[1], direction[0]])
    middle = np.column_stack([xz[:, 0], heights, xz[:, 1]])
    origins = middle[np.searchsorted(heights, sites)]

    # A weight-bearing limb turns away from the trunk before its
    # upturned outer end. Use the arc length of the original segment,
    # retaining its growing tip tangent and any outward-facing spur.
    def bend(i, base, offshoot=False):
        end = tips[i]
        arm = source[i, :fixed[i]+1, :3]
        k = np.r_[0, np.cumsum(np.linalg.norm(np.diff(arm, axis=0), axis=1))]
        f = (k/k[-1])[:, None]
        direction = end-base
        length = np.linalg.norm(direction)
        t = direction.copy()
        t[1] = 0
        t /= max(.01, np.linalg.norm(t))
        side = np.array([-t[2], 0., t[0]])
        phi = phase[i]+2.117*i
        offset = (arm-arm[0])-f*(end-arm[0])
        # Limit the bend of an upright or recently clipped tree.
        scale = min(.209, length*.138)
        shape = min(1., np.linalg.norm(direction[[0, 2]])/.582)
        growth = np.clip(direction[1]/length, .03, .89)
        elbow = np.array([t[0]*growth, 0., t[2]*growth])
        force = (.872 if i < 2 else .638)*(1+.37*np.sin(phi))
        swing = .785*np.cos(phi)+.298*np.sin(3*phi)
        weight = (.982 if not juvenile else .616)*shape
        # Turn gently out of the collar, sharing the elbow between
        # the original arc and the receiving branch. The curvature
        # dies away through the hard attachment at the last control.
        hook = np.sin(f*np.pi)**1.62*(1.106-.52*f+.16*np.cos(phase[i]+f*3.47))
        shift = elbow*(force*weight*hook) + side*(swing*hook+.277*np.sin(phase[i]+f*6.78)*np.sin(f*np.pi))
        # Long laterals flatten under their own weight. Do not droop
        # under the original supporting curve at a road or footway.
        shift[:, 1] = -(.447+.294*np.cos(phi))*shape*hook[:, 0]
        delta = offset*(.427+.482*f) + scale*shift
        delta += .267*scale*np.sin(np.pi*f)*np.sin(phi+.33+f*9.14)*np.array([t[0], 1., t[2]])
        result = base + f*direction + delta
        # Reduce deflection at a secondary fork.
        if offshoot:
            result -= offset*.277*(1-f)+scale*.492*shift
        # Limit the extra reach from the outward bend above a road.
        if not offshoot:
            ahead = np.maximum(0., (result-arm)@t-.069)
            result -= ahead[:, None]*t
        result[:, 1] = np.maximum(arm[:, 1]+.028*np.sin(f[:, 0]*np.pi), result[:, 1])
        # Ease the transition back to the undisturbed tip tangent.
        hold = np.sin(np.clip(f-.57, 0., .43)*(np.pi/.86))**2
        result += hold*.56*(arm-result)
        for _ in range(2):
            result[1:-1] = .62*result[1:-1]+.19*(result[2:]+result[:-2])
        p[i, :fixed[i], :3] = result[:-1]

    for i in range(n):
        bend(i, origins[i])

    # Prefer a neighbour that already carries wood towards the same
    # patch of sky. It must have room for a junction, and a child must
    # leave it at a visible angle without turning back through the stem.
    laterals = {}
    candidates = []
    if not juvenile and not upright:
        for i in range(n-2):
            for j in range(i+1, n-1):
                for k in range(4, min(11, fixed[i]-1)):
                    base = p[i, k, :3]
                    outward = tips[j]-base
                    reach = np.linalg.norm(outward)
                    axis = p[i, k+1, :3]-p[i, k-1, :3]
                    if (base[1]<start[j]-.045 or outward[1]<.377
                            or np.linalg.norm(base-origins[i])<2.619*size
                            or reach<.612):
                        continue
                    tangent = axis/max(1.e-8, np.linalg.norm(axis))
                    dot = outward@tangent/reach
                    radial = (base-origins[i])[[0, 2]]
                    horizontal = np.linalg.norm(radial)
                    if horizontal < size:
                        continue
                    direct = np.dot(outward[[0, 2]], radial)/(reach*horizontal)
                    forward = (tips[j]-origins[j])/np.linalg.norm(tips[j]-origins[j])
                    if not .194<dot<.878 or direct<-.259 or outward@forward<.814*reach:
                        continue
                    # Prefer a fork of about 53 degrees within the
                    # stronger half of the receiving arm.
                    score = .869-abs(dot-.608)+.262*direct+.212*width[i]/width[j]-.048*abs(k-6)
                    candidates.append((score, i, j, k))
        for score, i, j, k in sorted(candidates, reverse=True):
            if score < .701:
                break
            if i in laterals or j in laterals or any(j == host for host, _ in laterals.values()):
                continue
            laterals[j] = (i, k)
            bend(j, p[i, k, :3], True)
            if len(laterals)>=n//3:
                break

    def transition(x):
        t = np.clip(.5+.5*x, 0., 1.)
        return t*t*(3-2*t)

    # Carry the required sectional area across each union. The wider
    # arm bears a share of its offspring's area until the axes separate.
    area = np.zeros(len(heights))
    for i, arm in enumerate(p):
        arc = np.r_[0., np.cumsum(np.linalg.norm(np.diff(arm[:, :3], axis=0), axis=1))]
        f = arc/arc[-1]
        taper = .818*f+.182*f*f
        radius = width[i] + (arm[-1, 3]-width[i])*taper
        radius *= 1+.117*np.exp(-((arc-width[i]*1.814)/(.113+width[i]))**2)
        radius += .019*np.exp(-((arc[-1]-arc-.58*width[i])/(.166+width[i]))**2)*np.sin(f*np.pi)
        radius *= 1+.049*np.sin(f*9.113+phase[i])*np.sin(f*np.pi)
        strength = width[i]**2
        for j, (host, k) in laterals.items():
            if host != i:
                continue
            gain = (.766*width[j])**2
            strength += gain
            radius = np.sqrt(radius**2+gain*transition((arc[k]+.061-arc)/(.182+width[j])))
        arm[:, 3] = np.maximum(radius, arm[:, 3]*.944)
        if i not in laterals:
            area += strength*(1 if i==n-1 else transition((sites[i]+size*.857-heights)/(.204+size*.717)))
        # Guide the end cap along the continuing shoot. A sphere about
        # a narrow branch point shrinks too readily at the middle LOD.
        # The sleeve tapers underneath the live wood before its first
        # control, supporting small sockets after decimation.
        cap = arm[-1].copy()
        distal = arms[i]['end']
        cap[:3] += (distal*1.747+.017)*np.array(arms[i]['direction'])
        cap[3] = max(.029, distal*.796)
        arm[-1, 3] = max(arm[-1, 3], distal*1.153, .041)
        arms[i]["profile"] = arm.tolist()+[cap.tolist()]
        arms[i]["end"] = 0
        arms[i]["fluted"] = True
    radius = size*np.sqrt(area/area[0])
    # A consistent taper above the root flare, with an uninterrupted
    # continuation into the highest living leader.
    skirt = np.maximum(0., heights)
    radius *= .971+.069*np.clip(1-heights/bare, 0., 1.)
    radius += size*.532*np.exp(-skirt/(size*1.227))
    radius = np.maximum(radius, p[-1, 0, 3]*transition((heights-top+.326)/.247))
    trunk["profile"] = np.column_stack([middle, radius]).tolist()
    trunk["scars"] = [] if juvenile else pruning_scars(bare, size, lean)

    # Continue the asymmetric root channels up the trunk and turn
    # them back into soil. The tips stay inside the old root plate.
    for root in roots:
        b = np.array(root["profile"])
        a = np.arctan2(b[-1, 2], b[-1, 0])
        weight = .482+.329*np.cos(3*a+lean)+.149*np.sin(root["phase"])
        f = np.linspace(0., 1., len(b))
        length = .638 if name in {"verge", "standard", "young"} else 1.01
        # Leave the outer toe of each root at its original position.
        # The clearance solver uses this span against footpaths.
        flare = transition((.391-f)/.204)
        b[:, 1] += length*size*(.231+.96*weight)*np.exp(-((f-.187)/.31)**2)*flare
        # Tall planes are widely planted in paved pits. Let their
        # shoulders turn down before the root reaches the ironwork.
        if name == 'plane':
            b[:, 1] -= size*.134*np.exp(-((f-.49)/.193)**2)
        b[:, 3] *= 1+(.372*weight-.259)*flare
        root["profile"] = b.tolist()


def pruning_scars(bare, size, angle):
    """Old pruned laterals leave an oblique raised margin around
    the wound. The lower edge is thinner than the upper pressure ridge.
    """
    knots = []
    for j in range(max(0, round((bare-.481)/.716))):
        phase = 2.406*j+angle
        h = (.612+.664*j)+.124*np.sin(phase)
        r = (.354+.133*np.sin(phase+1.71))*size
        knots.append((phase, h, r))
    return knots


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
    # The garden model follows the inclined axis through the upper
    # fork. Only this stem carries pruning scars, possibly an empty list.
    garden = "scars" in branch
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
        if base and not garden:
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
            if garden:
                # A pruning scar adds wood along its sides.
                for bearing, level, width in branch["scars"]:
                    if level+width*2 < a[1] or level-width*2 > b[1]:
                        continue
                    up = (h-level)/width
                    ang = a0-bearing
                    across = 2*np.sin(.5*ang)*radius/width+.283*up
                    d = np.sqrt(across*across+.549*up*up)
                    rim = np.exp(-((d-.891)/.347)**2)
                    ridge = np.exp(-((d-.432)/.962)**2)
                    factor += (.13+.046*up)*rim+.061*ridge-.121*np.exp(-1.22*d*d)
                signed = np.sqrt(dx*dx+dy*dy+dz*dz)-radius*factor
            else:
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


def lod(tree, surface, count, precision, garden=False):
    field, origin, vertices, faces = surface
    # Fit the decimation metric to a person walking close to the trunk.
    # Keep a denser mesh around low forks and spend fewer facets at the
    # outer canopy. This is invertible and needs no additional vertices.
    center = np.array([0.,.82,0.])
    # Slim street trunks need a narrow, taller region of detail to
    # include the pruning scars and the first raised fork.
    scale = np.array([1.387,2.52,1.387] if garden and count > 1200 else [2.34,2.08,2.34])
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
        garden = args.canopies and key in OPEN_CROWNS
        if args.canopies:
            count = (2684 if key in {'young','standard'} else
                     4188 if key in {'fig','coast','plane','kauri','rock'} else 3396)
            # Keep a few more facets on the thin lateral attachments
            # of garden trees when reducing to the middle distance.
            targets = [count, round(count*(.244 if garden else .23))]
        else:targets = [13448,2520]
        if args.canopies and key in {'coast','rock'}:
            for branch in tree:
                branch['fluted'] = True
        if garden:
            open_crown(key, tree)
        if not args.canopies:
            leaders(tree)
            buttress(tree)
        surf = extract(tree, not args.canopies or key == 'avenue' or garden)
        lods = [lod(i, surf, n, precision, garden) for n in targets]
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
