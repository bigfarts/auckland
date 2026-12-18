"""Preview guarded NZTM centreline adjustments without installing them.

After roadwidth.py, run either mode against the same width archive and
CSV. The first mode reviews long, strongly displaced ways. The second
reviews only confirmed seal transitions beneath continuous canopy.

    python roadwidth_axis.py CACHE WIDTHS.npz REPORT.csv PLAN.json --long
    python roadwidth_axis.py CACHE WIDTHS.npz REPORT.csv PLAN.json --canopy LAS_FOLDER

Supply --detail Auckland-data/detail if the original width survey used
the additional aerial pages. The output is for offline review. Each
whole-way before/after path is stored once as integer pairs in the
city frame (5 cm steps, east and south positive). Pinned entries pair
original and proposed vertex indices. Signed offsets are positive left.

Do not apply these as width-only updates. A future build must feed the
same accepted whole-way path to split.py, formation.py and the packer
before clipping. Recalculate contours, road masks and grades, then
regenerate relief with neighbouring grades in its apron. Check complete
terrain seams against retained neighbours, shared street vertices and
observed stem clearance. The plan leaves every source file untouched.
"""
import argparse
import csv
import hashlib
import json
from collections import defaultdict
from functools import lru_cache
from pathlib import Path

import numpy as np

from common import E, N, SPAN, lines
from roadbed import widths
from roadwidth import affected, apply, batches, locate, patch, sections, segments
from roadwidth_laser import ground_cloud, sections as laser_sections
from roadwidth_survey import SPACING, STEP, _anchors, frame, survey, ways
from split import sheet


def protection(root,roads):
    """Freeze all existing road, rail and control links by 5 cm key."""
    vertices = defaultdict(list)
    locks = {}
    for fid,r in roads.items():
        pinned = np.zeros(len(r.xy),bool)
        pinned[[0,-1]] = True
        vec = np.diff(r.xy,axis=0)
        tangent = vec/np.maximum(np.linalg.norm(vec,axis=1)[:,None],.01)
        pinned[1:-1] |= np.sum(tangent[1:]*tangent[:-1],axis=1) < .91
        locks[fid] = pinned
        for j,(x,z) in enumerate(r.xy):
            vertices[round(x*20),round(z*20)].append((fid,j))
    def protect(x,y,owner=None):
        for other,j in vertices.get((round((x-E)*20),round((N-y)*20)),()):
            if owner != other:
                locks[other][j] = True
    for fid,line,t in lines(root/'ways.gz'):
        if 'highway' in t or 'railway' in t:
            for x,y in line:
                protect(x,y,fid)
    for _,x,y,_ in lines(root/'nodes.gz'):
        protect(x,y)
    return locks


@lru_cache(maxsize=6)
def transport(root,key):
    paths = [np.asarray(p) for kind,_,p,_ in sheet(root,key,'road') if kind==1]
    return _anchors(paths,np.array(key)*SPAN)


def external_axis(root,points):
    """Intersect the independent AT centreline and each street normal."""
    keys = defaultdict(list)
    for i,xy in enumerate(points[:,:2]):
        keys[tuple(np.floor(xy/SPAN).astype(int))].append(i)
    out = np.full(len(points),np.nan)
    for key,idx in keys.items():
        lines = transport(root,key)
        if not lines:
            continue
        tree,tangent,length = lines
        normal = points[idx,None,2:].astype('f8')
        along = normal[:,:,[1,0]]*[-1,1]
        xy = points[idx,:2]
        dist,index = tree.query(xy,k=8,distance_upper_bound=5.)
        target = np.minimum(index,len(tangent)-1)
        v = tangent[target]
        delta = tree.data[target]-xy[:,None,:]
        cos = np.sum(along*v,axis=2)
        run = -np.sum(delta*along,axis=2)/np.where(abs(cos)>.75,cos,1.)
        offset = np.sum((delta+run[:,:,None]*v)*normal,axis=2)
        valid = (np.isfinite(dist) & (abs(cos)>.963) &
                 (abs(run)<.5*length[target]+.07) & (abs(offset)<3.25))
        pick = np.argmin(np.where(valid,abs(offset),np.inf),axis=1)
        signed = offset[np.arange(len(idx)),pick]
        ambiguous = np.any(valid & (abs(offset-signed[:,None])>.35),axis=1)
        out[idx] = np.where(valid.any(axis=1) & ~ambiguous,signed,np.nan)
    return out


def observations(root,group,blocks,points,data):
    """Recover local offsets and corroboration at the original stations."""
    split = segments(blocks,data)
    if split is None:
        return {}
    owners,_,means = split
    prior = np.array([r.width*.01 for r in group],'f4')[owners]
    width,offset,level,mapped = locate(means,prior)
    zero = np.zeros_like(means[0])
    grade = locate((means[0],zero,zero,zero),prior)[1]
    indices = [rows for _,rows in sections(blocks,data)]
    middle = np.array([np.median(v) for v in indices])
    nearest = [row[np.argmin(abs(row-mid))] for row,mid in zip(indices,middle)]
    external = external_axis(root,points[nearest])
    checked = (abs(offset-external)<.44) | (mapped>.51)
    valid = (level>.68) & ((abs(grade-offset)<.38) | (mapped>.50)) & (abs(offset)<1.45)
    result = {}
    for k,(r,(i,j)) in enumerate(zip(group,blocks)):
        st = r.length*.5+(middle-.5*(i+j-1))*SPACING
        mask = owners==k
        result[r.fid] = tuple(col[mask] for col in (st,width,offset,level,checked,valid))
    return result


def intensity_observations(r,cloud):
    samples = list(laser_sections(r,cloud))
    if len(samples) < 3:
        return
    st,width,offset,score = np.asarray(samples).T
    valid = (score>.43) & (abs(width-np.median(width))<.62)
    if valid.sum() >= 3:
        return st,width,offset,np.full(len(st),.94),valid,valid


def ease(x):
    x = np.clip(x,0.,1.)
    return x*x*(3.-2.*x)


def target(st,observed,seal):
    """Blend at least two nearby supported sections. All data must agree
    on the seal width and the local offsets must change gradually."""
    sample,width,offset,level,checked,valid = observed
    distance = abs(st[:,None]-sample)
    good = valid & (abs(width-seal)<.72)
    weight = np.exp(-.5*(distance/23.)**2)*(distance<58.)*good*level**2
    total = weight.sum(axis=1)
    repeated = ((distance<=54.) & good).sum(axis=1)>=2
    scale = weight/np.maximum(total[:,None],.0001)
    shift = scale@offset
    scatter = np.sqrt(np.sum(scale*(offset-shift[:,None])**2,axis=1))
    trust = ease((.35-scatter)/.14)*ease((total-.51)/.47)*repeated
    trust *= ease((abs(shift)-.16)/.19)*ease((scale@checked-.45)/.35)
    return np.clip(shift,-.70,.70)*trust


def smooth_curve(r,fixed,observed,seal,sample,path):
    """Least-squares curve with fixed control points, bounded displacement
    and penalties on turn rate and curvature. Remove redundant new knots."""
    anchors = r.s[fixed]
    if max(np.diff(anchors)) < 45.:
        return
    extra = []
    for a,b in zip(r.s,r.s[1:]):
        n = max(1,round((b-a)/24.))
        if n>1:
            extra.extend(np.linspace(a,b,n+1)[1:-1])
    st = np.sort(np.r_[r.s,extra])
    original = np.zeros(len(st),bool)
    original[np.searchsorted(st,r.s)] = True
    span = np.searchsorted(anchors,st).clip(1,len(anchors)-1)-1
    distance = np.minimum(st-anchors[span],anchors[span+1]-st)
    free = (distance>3.) & (np.diff(anchors)[span]>45.)
    ideal = target(st,observed,seal)
    ideal[~free] = 0.
    gap = np.where(path>0,path-seal*.5-.48,np.inf)
    for j in np.flatnonzero(free):
        side = int(ideal[j]>0)
        limit = np.min(gap[abs(sample-st[j])<14.,side],initial=np.inf)
        ideal[j] = np.sign(ideal[j])*max(0,min(abs(ideal[j]),limit))
    if max(abs(ideal)) < .25:
        return

    segment = np.diff(st)
    middle = .5*(segment[1:]+segment[:-1])
    weights = np.r_[.5*segment[0],middle,.5*segment[-1]]
    slope = np.diff(np.eye(len(st)),axis=0)/segment[:,None]
    bend = np.diff(slope,axis=0)/middle[:,None]
    stiffness = 11.
    cost = np.diag(weights)+(.65*stiffness)**2*(slope.T*segment)@slope
    cost += stiffness**4*(bend.T*middle)@bend
    approach = slope[(~free[:-1]) | (~free[1:])]
    cost += stiffness**3*1.3*approach.T@approach
    shift = np.zeros_like(st)
    shift[free] = np.linalg.solve(cost[np.ix_(free,free)],(weights*ideal)[free])
    for i in range(len(anchors)-1):
        use = (span==i) & free
        if np.max(abs(shift[use]),initial=0)<.15:
            shift[use] = 0.

    keep = np.ones(len(st),bool)
    for _ in range(10):
        ix = np.flatnonzero(keep)
        a,b,c = ix[:-2],ix[1:-1],ix[2:]
        estimate = shift[a]+(shift[c]-shift[a])*(st[b]-st[a])/(st[c]-st[a])
        error = abs(shift[b]-estimate)
        can = (~original[b]) & (error<.07)
        if not can.any():
            break
        drop = can.copy()
        drop[1:] &= (~can[:-1]) | (error[1:]<error[:-1])
        drop[:-1] &= (~can[1:]) | (error[:-1]<=error[1:])
        keep[b[drop]] = False
    return st[keep],shift[keep]


def proposal(r,fixed,observed,seal,data,block,canopy=False):
    if observed is None:
        return
    a,b = block
    arc = r.length*.5 + (np.arange(b-a)-.5*(b-a-1))*SPACING
    path = data.path[a:b]
    solved = smooth_curve(r,fixed,observed,seal,arc,path)
    if solved is None:
        return
    st,shift = solved
    old = np.rint(20*r.xy).astype('i4')
    lock = np.flatnonzero(fixed)
    at = np.searchsorted(st,r.s[lock])
    base = np.column_stack([np.interp(st,r.s,v) for v in r.xy.T])
    normal = frame(r,st)[:,2:]
    reference = np.diff(base,axis=0)
    original = np.arctan2(reference[:,1],reference[:,0])
    gap = path - seal*.5 - .42
    profile = data.ground[a:b].astype('f4')*.02
    mid = profile.shape[1]//2
    for scale in (1.,.8,.6):
        # Evaluate the final quantized segments, including added bends
        # and swept sidewalk space between the fitted support stations.
        new = np.rint(20*(base+normal*(shift*scale)[:,None])).astype('i4')
        new[at] = old[lock]
        tangent = np.diff(new,axis=0)
        if np.any(np.all(tangent==0,axis=1)):
            continue
        angle = np.arctan2(tangent[:,1],tangent[:,0])-original
        turn = np.angle(np.exp(1j*angle))*180/np.pi
        kink = np.max(abs(np.diff(turn)),initial=0)
        if kink>1.5 or np.max(abs(turn))>1.65:
            continue
        delta = new*.05-base
        motion = np.column_stack([np.interp(arc,st,v) for v in delta.T])
        d = np.sum(frame(r,arc)[:,2:]*motion,axis=1)
        if np.any((path>0)&(gap>=0)&(gap+d[:,None]*[1,-1]<0)):
            continue
        length = SPACING*np.count_nonzero(abs(d)>.30)
        if length < (18. if canopy else 72.):
            continue
        # Compute a height check independent of the curve objective.
        # Keep the 1 m grade scaffold fixed at every locked vertex.
        used = (abs(d)>.15) & data.clear[a:b]
        if not used.any() or np.min(profile[used]) < -100.:
            continue
        x = mid+d/STEP
        j = np.floor(x).astype(int)
        row = np.arange(len(x))
        elevation = profile[row,j]*(j+1-x)+profile[row,j+1]*(x-j)
        error = abs(elevation-profile[:,mid])[used]
        if np.max(error) > .10:
            continue
        return dict(fid=r.fid,name=r.name,width=round(seal*100),
                    original=old.tolist(),candidate=new.tolist(),
                    pinned=np.column_stack([lock,at]).tolist(),
                    metresOver30cm=length,addedBendDegrees=round(float(kink),3),
                    heightP90=round(float(np.percentile(error,90)),4),
                    heightMax=round(float(np.max(error)),4))


def review(root,archive,report,detail=None,canopy=None):
    apply(widths(root).copy(),archive)
    rows,_ = patch(archive)
    baseline = {}
    seals = {}
    with report.open(newline='',encoding='utf-8') as file:
        stats = {int(item['fid']):item for item in csv.DictReader(file)}
    for fid,old,new,flags,_,_ in rows.astype('i8'):
        row = stats[int(fid)]
        if (int(row['prior']),int(row['proposed']),int(row['flags'])) != (old,new,flags):
            raise ValueError(f'Archive and report disagree on {fid}')
        if canopy:
            if row['reason']!='laser' or row.get('drainage')!='concealed':
                continue
        elif float(row['length'])<250 or abs(float(row['offset']))<.4:
            continue
        baseline[int(fid)] = int(old),int(flags)
        seals[int(fid)] = int(new)*.01
    roads = ways(root,ids=set(baseline),codes=baseline)
    if roads.keys()!=baseline.keys():
        raise ValueError('Road eligibility changed since the survey')
    frozen = protection(root,roads)
    print('Screening',len(roads),'ways',flush=True)
    if canopy:
        if not canopy.is_dir():
            raise FileNotFoundError(canopy)
        observed = {fid:intensity_observations(roads[fid],cloud)
                    for fid,cloud in ground_cloud(roads,canopy)}
    result = []
    for group,blocks,points in batches(roads):
        data = survey(root,points,detail)
        if not canopy:
            observed = observations(root,group,blocks,points,data)
        for r,pair in zip(group,blocks):
            fit = proposal(r,frozen[r.fid],observed.get(r.fid),seals[r.fid],data,pair,bool(canopy))
            if fit:
                result.append(fit)
    keys = affected(roads[item['fid']] for item in result)
    return dict(schema='AKAX1',widthSHA256=hashlib.sha256(archive.read_bytes()).hexdigest(),
                scope='canopy' if canopy else 'long',sheets=keys,ways=sorted(result,key=lambda v:v['fid']))


def main():
    cli = argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    cli.add_argument('root',type=Path)
    cli.add_argument('archive',type=Path)
    cli.add_argument('report',type=Path)
    cli.add_argument('output',type=Path)
    cli.add_argument('--detail',type=Path,help='Optional 60 cm aerial fallback pages')
    scope = cli.add_mutually_exclusive_group(required=True)
    scope.add_argument('--long',action='store_true',help='Ways ≥250 m with fitted offsets ≥40 cm')
    scope.add_argument('--canopy',type=Path,help='Classified LAS/LAZ folder for confirmed concealed swales')
    args = cli.parse_args()
    plan = review(args.root,args.archive,args.report,args.detail,args.canopy)
    args.output.write_text(json.dumps(plan,separators=(',',':'))+'\n',encoding='utf-8')
    print('Proposals',len(plan['ways']),'ways on up to',len(plan['sheets']),'sheets')


if __name__ == '__main__':
    main()
