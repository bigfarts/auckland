"""Package the preferred public-domain reference manifest without any photo bytes."""
import argparse
from collections import Counter,defaultdict
from hashlib import sha256
from pathlib import Path
import gzip
import json
import math
from urllib.parse import quote

import numpy as np
import shapely as shp

from auckland_gallery import JSON
from gallery_match import camera_edge,geometry,angle,stats
from gallery_sources import details


def summary(vals):
    if not vals:
        return dict(n=0)
    return dict(n=len(vals),medianDeg=round(float(np.median(vals)),1),
                p75Deg=round(float(np.percentile(vals,75)),1),
                p90Deg=round(float(np.percentile(vals,90)),1),
                within30=sum(float(v)<=30 for v in vals),over60=sum(float(v)>60 for v in vals))


def references(q,details_by_id):
    t,p,b=q['target'],q['photo'],q['building']
    ref={'wikidata':'https://www.wikidata.org/wiki/'+t['qid'],
         'commons':'https://commons.wikimedia.org/?curid='+str(p['id'])}
    if t['category']:
        ref['category']='https://commons.wikimedia.org/wiki/Category:'+quote(t['category'].replace(' ','_'))
    if t['school'] and str(t['school']).isdigit():
        ref['educationCounts']='https://www.educationcounts.govt.nz/find-school/school/profile?school='+str(t['school'])
    o=set(b['roleRefs'])|{n['ref'] for n in b['matchedNames'] if n['ref']}
    if q['attributes']:
        o.update(t['ref'] for t in q['attributes']['osm'])
    if t['relation']:
        o.add('relation/'+str(t['relation']))
    ref['osm']=['https://www.openstreetmap.org/'+i for i in sorted(o)]
    for v in q.get('alsoDepicts',[]):
        v['wikidata']=details_by_id.get(v['qid'],[])
    return ref


def enrich(q,ring,blind):
    pos=q['view']['localXZ']
    e=q['view']['edge']
    i=e['index']
    a,b=ring[i],ring[(i+1)%len(ring)]
    if math.dist(a,e['start'])>.001 or math.dist(b,e['end'])>.001:
        raise ValueError('Outline changed since image matching. Re-run auckland_gallery.py first.')
    body=q['building']
    body['outlineSha256']=sha256(json.dumps([[round(x,3),round(z,3)] for x,z in ring],**JSON).encode()).hexdigest()
    e['blindIndex']=blind['index']
    e['blindEstimatedBearingTrue']=blind['estimatedBearingTrue']
    # Region coordinates are east/south. Azimuth is clockwise from projected grid north.
    az=lambda p:math.degrees(math.atan2(p[0]-pos[0],pos[1]-p[1]))%360
    e['gridAzimuthDeg']=round(az([(x+y)*.5 for x,y in zip(a,b)]),3)%360
    e['gridSpanDeg']=round(angle(az(a),az(b)),3)
    e['sensitivity5mDeg']=round(math.degrees(math.atan2(5,e['rangeM'])),1)
    e['heightM']=body['eaveM']


def release(a):
    rows=json.loads((a.report/'gallery.json').read_text())
    props=details(a.cache) if (a.cache/'attributes.json').exists() else {}
    with gzip.open(a.cache/'local-shapes.json.gz','rt') as f:
        data=json.load(f)
    recs=data['blocks']
    rings,poly=geometry(recs)
    tree=shp.STRtree(poly)
    index={(r[0],r[1]):k for k,r in enumerate(recs)}
    vals=defaultdict(list)
    out=[]
    for q in rows:
        photo,v,b=q['photo'],q['view'],q['building']
        eligible=photo['licence'] in ('pd','cc0') and q['confidence']!='review'
        if not eligible and not (photo['captionDirection'] or photo['headingRef']=='T'):
            continue
        if 'edge' not in v:
            continue
        i=index[b['sheet'],b['fid']]
        cam=v['localXZ']
        blind=camera_edge(rings[i],cam,tree,recs,
                          dict(photo,heading=None,headingRef=None,captionDirection=None))
        if not blind:
            continue
        if photo['captionDirection']:
            delta=angle(blind['estimatedBearingTrue'],photo['captionDirection']['approximateAzimuth'])
            vals['allCaptionedEdges'].append(delta)
            if b['confidence']=='strong' and blind['clearSamples']==3:
                vals['strongAndClearPlan'].append(delta)
            if eligible:
                vals['pdSelectedCaptioned'].append(delta)
        if photo['headingRef']=='T':
            vals['allTrueExifEdges'].append(angle(blind['estimatedBearingTrue'],photo['heading']))
        if not eligible:
            continue
        enrich(q,rings[i],blind)
        q['references']=references(q,props)
        out.append(q)
    # Prefer unique buildings before a second angle of one of the same buildings.
    key=lambda q:(q['building']['sheet'],q['building']['fid'])
    seen=set()
    extra=[]
    primary=[]
    for q in out:
        (extra if key(q) in seen else primary).append(q)
        seen.add(key(q))
    chosen=primary+extra
    report=dict(summary=stats(chosen),primary=len(primary),repeatViews=len(extra),
                tiers=Counter(q['confidence'] for q in chosen),
                residuals={k:summary(v) for k,v in sorted(vals.items())},
                sensitivity5m=summary([q['view']['edge']['sensitivity5mDeg'] for q in chosen]))
    a.dest.mkdir(parents=True,exist_ok=True)
    (a.dest/'exteriors.json').write_text(json.dumps(chosen,**JSON)+'\n')
    (a.dest/'calibration.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
    print(json.dumps(report,**JSON))


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--cache',type=Path,default=Path('.'))
    p.add_argument('--report',type=Path,default=Path('report'))
    p.add_argument('--dest',type=Path,default=Path('published'))
    release(p.parse_args())
