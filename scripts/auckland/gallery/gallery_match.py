"""Reproducible Auckland reference shortlist. Nothing is applied to a building."""
from collections import Counter,defaultdict
from functools import lru_cache
import csv
import json
import math
import re

import numpy as np
import shapely as shp
from auckland_gallery import (WGS, SPAN, JSON, ROLE, TYPES, local, geo, catalogue,
                              similar, photo, clean)
from gallery_cues import Cues,caption_direction


# Text-only hints, never assertions about individual walls.
CUES = {
    'timber':r'\b(?:wooden|timber|weatherboards?|weatherboarded|wood[- ]framed)\b',
    'brick':r'\b(?:bricks?|brickwork|brick[- ]built)\b',
    'concrete':r'\b(?:concrete|precast|cast[- ]in[- ]place)\b',
    'stone':r'\b(?:stone|masonry|bluestone|limestone|sandstone|basalt|scoria)\b',
    'stucco':r'\b(?:stucco|plastered|rendered walls?)\b',
    'metal':r'\b(?:corrugated iron|corrugated steel|metal cladding)\b',
    'glazing':r'\b(?:glazing|glazed|glass curtain|curtain wall)\b',
    'arches':r'\b(?:arch|arches|arched|arcade|arcaded|colonnade)\b',
    'sashes':r'\b(?:sash|double hung)\b',
    'verandah':r'\b(?:verandahs?|verandas?|awnings?|portico)\b',
    'tower':r'\b(?:clock tower|steeple|spire|belfry|bell tower)\b',
    'gable':r'\b(?:gable|gables|gabled)\b',
    'art deco':r'\bart deco\b',
    'gothic':r'\b(?:gothic|gothick)\b',
    'neoclassical':r'\b(?:neo[- ]?classical|classical revival)\b',
    'mission':r'\b(?:spanish mission|mission revival)\b',
    'modernism':r'\b(?:modernism|modernist|international style)\b',
}
EXTERIOR=re.compile(r'\b(?:facades?|façades?|main entrance|front elevations?|front view|frontage|exterior)\b',re.I)
LIMITED=re.compile(r'\b(?:signage|wayfinding|road sign|stop sign|school sign|close[- ]up|commemorative|'
                   r'under repair|reconstruction|aerial|through (?:the )?trees|looking up|view through|'
                   r'band performance|christmas tree|concert at|marching band|being built|parade at|'
                   r'demolition|rescue helicopter|sports team|strike at|performing at|crowd at)\b',re.I)


def annotations(page, t):
    ext=page['imageinfo'][0]['extmetadata']
    caption=clean(ext.get('ImageDescription',{}).get('value'))
    categories=clean(ext.get('Categories',{}).get('value'))
    cues={}
    sources={'caption':caption, 'title':t['title'], 'commonsCategories':categories,
             'entityTypes':' '.join(t['types'])}
    for k,pat in CUES.items():
        match=next((key for key,value in sources.items() if re.search(pat,value,re.I)),None)
        if match:
            cues[k]=match
    txt=' '.join(sources.values())
    return cues,bool(EXTERIOR.search(txt)),bool(LIMITED.search(t['title']+' '+caption))


def xy(v):
    return [round(float(x),2) for x in v]


def angle(a,b):
    return abs((a-b+180)%360-180)


def confidence(score, margin):
    if score>=74 and margin>=10:
        return 'strong'
    if score>=53 and margin>=4:
        return 'plausible'
    return 'review'


def camera_edge(ring,cam,tree,rows,info):
    """Find a plausible, unblocked outer edge, preserving the original ring index.

    Screen width uses the 35 mm equivalent if present. No FOV is assumed.
    A 2D plan can overreject over-roof views and miss trees or embankments.
    """
    cx,cz=cam
    lat,lon=info['camera']
    heading=info['heading'] if info['headingRef']=='T' else None
    described=(info.get('captionDirection') or {}).get('approximateAzimuth')
    sense=1 if shp.is_ccw(shp.LinearRing(ring)) else -1
    candidates=[]
    for i,j in enumerate(range(1,len(ring)+1)):
        ax,az=ring[i]
        bx,bz=ring[j%len(ring)]
        dx,dz=bx-ax,bz-az
        length=math.hypot(dx,dz)
        if length<2.65:
            continue
        mx,mz=ax+dx*.5,az+dz*.5
        dist=math.hypot(cx-mx,cz-mz)
        if dist<2:
            continue
        cos=sense*((cx-mx)*dz-(cz-mz)*dx)/(length*dist)
        if cos<.22:
            continue
        mlat,mlon=geo(mx,mz)
        bearing=WGS.inv(lon,lat,mlon,mlat)[0]%360
        delta=angle(heading,bearing) if heading is not None else None
        merit=length*cos/dist*(1 if delta is None else max(.14,1-delta/96))
        if described is not None and heading is None:
            merit*=max(.28,1-angle(described,bearing)/125)
        candidates.append((-merit,i,length,dist,cos,bearing,delta,(ax,az),(bx,bz)))
    choices=[]
    for merit,i,length,dist,cos,bearing,delta,a,b in sorted(candidates)[:8]:
        rays=[]
        for t in (.2,.5,.8):
            ex,ez=a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t
            size=math.hypot(cx-ex,cz-ez)
            if size<.5:
                continue
            rays.append(shp.LineString([cam,(ex+.14*(cx-ex)/size,ez+.14*(cz-ez)/size)]))
        if len(rays)!=3:
            continue
        ids, hit=tree.query(rays,predicate='intersects')
        blocked=len(set(ids))
        merit*=1 if not blocked else (.53,.21,.042)[blocked-1]
        edge=dict(index=i,start=xy(a),end=xy(b),lengthM=round(length,2),
                  rangeM=round(dist,1),obliquityDeg=round(math.degrees(math.acos(min(cos,1))),1),
                  estimatedBearingTrue=round(bearing,1)%360,clearSamples=3-blocked,
                  occluders=sorted({rows[k][1] for k in hit})[:6])
        if delta is not None:
            edge['trueHeadingDeltaDeg']=round(delta,1)
        if described is not None:
            edge['captionDeltaDeg']=round(angle(described,bearing),1)
        f=info['focal35']
        if f and 7<=f<=650:
            edge['approxPixelsPerM']=round(max(info['width'],info['height'])*f*cos/(36*dist),1)
        choices.append((merit,i,edge))
        if not blocked and min(choices)[1]==i and all(k[0]>=merit for k in candidates if k[1]!=i):
            break
    return min(choices)[2] if choices else None


def geometry(data):
    ring=[]
    for s,_,xy,*_ in data:
        x,z=(SPAN*int(n) for n in s.split('_'))
        ring.append([(x+a/10,z+b/10) for a,b in zip(xy[::2],xy[1::2])])
    sizes=[len(r) for r in ring]
    pts=np.asarray([q for r in ring for q in r],dtype='float64')
    polygons=shp.polygons(shp.linearrings(pts, indices=np.repeat(np.arange(len(ring)),sizes)))
    invalid=~shp.is_valid(polygons)
    polygons[invalid]=shp.buffer(polygons[invalid],0)
    return ring,polygons


def osm_geom(points):
    if len(points)==1:
        return shp.Point(points[0])
    p=shp.Polygon(points)
    return p if p.is_valid else p.buffer(0)


class Survey:
    def __init__(self, a, data):
        self.rows=data['blocks']
        self.rings,self.poly=geometry(self.rows)
        self.tree=shp.STRtree(self.poly)
        self.names=data['osm']
        self.opoly=[osm_geom(q[1]) for q in self.names]
        self.ost=shp.STRtree(self.opoly)
        self.public=catalogue(a.project)
        self.links={(q[0],q[1]):q for q in json.loads(a.matches.read_text())} if a.matches else {}
        self.cues=Cues(a) if a.cues else None

    @lru_cache(maxsize=15000)
    def evidence(self, i):
        s,fid,_,_,_,_,k,label=self.rows[i]
        poly=self.poly[i]
        # Keep campus agreement separate from evidence for a specific building.
        found=[]
        if label:
            found.append(('sheet',label,None,None,'label'))
        if fid in self.public:
            r,x,y=self.public[fid]
            for n in set((x,y,'')):
                if n or not (x or y):
                    found.append(('public',n,ROLE.get(r,r),None,'outline'))
        link=self.links.get((s,fid))
        if link:
            _,_,r,ids,method,frac,_,_,name=link
            for way in ids:
                kind='campus' if 'campus' in method else 'outline'
                found.append(('surveyJoin',name or '',ROLE.get(r,r),'way/'+str(way),kind))
        for j in self.ost.query(poly,predicate='intersects'):
            oid,_,labels,role,bld=self.names[j]
            op=self.opoly[j]
            typ='node'
            if not isinstance(op,shp.Point):
                share=poly.intersection(op).area/poly.area
                if share<.48:
                    continue
                typ='outline' if bld and op.area<poly.area*1.95 else 'campus'
            found.extend(('osm',n,role,oid,typ) for n in labels)
        return tuple(sorted(set(found),key=str))

    def rank(self, t):
        loc=shp.Point(t['x'],t['z'])
        role=t['role']
        campus=role in {'school','university','medical','leisure'} and not any(
            name.endswith(' building') and name not in ('historic building','heritage building') for name in t['types'])
        near=125 if campus else 52
        candidates=[]
        for i in self.tree.query(loc,predicate='dwithin',distance=near):
            p=self.poly[i]
            s,fid,_,base,eave,high,k,_=self.rows[i]
            if k>8 or p.area<35:
                continue
            d=p.distance(loc)
            ev=self.evidence(i)
            good=[(similar(t['name'],name),src,name,r,oid,typ) for src,name,r,oid,typ in ev]
            good=[q for q in good if q[0]>=.5]
            # Names copied to several school outlines do not identify a particular wing.
            best=max((q[0] for q in good if q[5]!='campus'),default=0)
            direct=max((q[0] for q in good if q[5] in ('outline','node')),default=0)
            grounds=max((q[0] for q in good if q[5]=='campus'),default=0)
            specific=any(r==role and typ in ('outline','node') for src,name,r,oid,typ in ev)
            compatible=k in TYPES.get(role,())
            if (k in (1,2) and best<.78 and not specific) or (k==3 and best<.7 and not specific and role!='hospitality'):
                continue
            if d>25 and max(best,grounds)<.7:
                continue
            if d>11 and not (good or specific or compatible):
                continue
            # Distance to the actual polygon, never just its label point or centroid.
            pin=34 if d==0 else max(0,27-(.52 if campus else 1.23)*d)
            namepts=max(37*direct,31*best,16*grounds)
            agreement=15 if specific else (10 if compatible else 0)
            if not specific and any(r is not None and r!=role and typ=='outline' for _,_,r,_,typ in ev):
                agreement-=5
            scale=min(13,max(0,math.log2(p.area/120)*2.8)) if campus else min(6,p.area/130)
            if d>45:
                pin-=min(14,(d-45)/6)
            score=pin+namepts+agreement+scale
            if d==0 and not campus:
                score+=10
            if max(direct,best)<.7 and not specific and not compatible:
                score=min(score,43)
            if p.area<70 and role in ('school','university','worship','office','leisure','medical'):
                score-=9
            if score<25:
                continue
            evidence=[]
            for sim,src,name,r,oid,typ in sorted(good,key=str):
                evidence.append(dict(source=src,name=name,ref=oid,scope=typ,similarity=round(sim,2)))
            refs=sorted({oid for src,name,r,oid,typ in ev if oid and r==role and typ!='campus'})
            score=round(min(score,99),1)
            candidates.append(dict(index=int(i),sheet=s,fid=fid,score=score,kind=k,
                centre=xy(p.centroid.coords[0]),areaM2=round(p.area,1),baseM=base/10,
                eaveM=eave/10,peakM=high/10,pinDistanceM=round(d,2),pinInside=d==0,
                roleAgreement='mapped' if specific else 'inferred' if compatible else None,
                roleRefs=refs,matchedNames=evidence))
        ranked=sorted(candidates,key=lambda q:(-q['score'],q['pinDistanceM'],q['fid']))
        if not ranked:
            return None
        result=ranked[0]
        score=result['score']
        margin=round(score-ranked[1]['score'],1) if len(ranked)>1 else score
        result.update(margin=margin,confidence=confidence(score,margin),campus=campus,
                      alternatives=[{k:item[k] for k in ('sheet','fid','score','pinDistanceM')} for item in ranked[1:4]])
        return result

    def attach(self, t, info, page):
        b=self.rank(t)
        if not b:
            return
        i=b.pop('index')
        p=self.poly[i]
        flags=[]
        hints,exterior,limited=annotations(page,t)
        info=dict(info,captionDirection=caption_direction(info['title'],page))
        attrs=self.cues.locate(p,t) if self.cues else None
        if attrs and any(q['property']=='P576' for q in attrs['wikidata']):
            flags.append('historical_use')
        if info['shotDate'] and int(info['shotDate'][:4])<2018:
            flags.append('older_view')
        if 'moved building' in t['types']:
            flags.append('relocated_structure')
        if t.get('link')=='P373':
            flags.append('category_photo')
        if limited:
            flags.append('limited_subject')
        if b['margin']<10:
            flags.append('competing_footprints')
        if b['campus']:
            flags.append('multi_building_site')
        if not b['matchedNames']:
            flags.append('no_matching_name')
        if not info['shotDate']:
            flags.append('date_unknown')
        if not b['pinInside'] and b['pinDistanceM']>15:
            flags.append('entity_pin_offset')
        if info['headingRef']=='M':
            flags.append('magnetic_heading')
        if info['heading'] is not None and not info['headingRef']:
            flags.append('heading_reference_unknown')
        cam=info['camera']
        edge=None
        view=dict(confidence='unknown')
        if not cam:
            flags.append('camera_unknown')
        else:
            origin=local(cam[1],cam[0])
            d=p.distance(shp.Point(origin))
            view.update(localXZ=xy(origin),distanceM=round(d,2))
            if d<1:
                flags.append('camera_on_footprint')
            elif math.dist(origin,(t['x'],t['z']))>260:
                flags.append('distant_or_uncertain_gps')
            else:
                edge=camera_edge(self.rings[i],origin,self.tree,self.rows,info)
                if edge:
                    view['edge']=edge
                    if edge['clearSamples']<2:
                        flags.append('possible_obstruction')
                    if edge['obliquityDeg']>62:
                        flags.append('grazing_angle')
                    if edge.get('trueHeadingDeltaDeg',0)>55:
                        flags.append('heading_disagreement')
                    if edge.get('captionDeltaDeg',0)>60:
                        flags.append('caption_disagreement')
                    # Magnetic north varies. Flag only very large discrepancies, without correction.
                    if info['headingRef']=='M' and angle(info['heading'],edge['estimatedBearingTrue'])>82:
                        flags.append('magnetic_heading_outlier')
                    if edge['rangeM']>140:
                        flags.append('distant_view')
                    if edge.get('approxPixelsPerM',20)<8:
                        flags.append('low_pixel_density')
                    poor={'possible_obstruction','grazing_angle','heading_disagreement',
                          'magnetic_heading_outlier','distant_view','low_pixel_density','limited_subject',
                          'caption_disagreement','historical_use'}
                    view['confidence']='review' if poor.intersection(flags) else (
                        'clear_plan' if edge['clearSamples']==3 and edge['obliquityDeg']<=52 else 'partial_plan')
                else:
                    flags.append('no_visible_side')
        ready=view['confidence'] in ('partial_plan','clear_plan') and info['shotDate']
        quality='review'
        if ready and b['confidence'] in ('strong','plausible'):
            quality='priority' if (b['confidence']=='strong' and view['confidence']=='clear_plan') else 'candidate'
        if t.get('link')=='P373' and quality=='priority':
            quality='candidate'
        subject={k:t[k] for k in ('qid','name','role','types','school','relation','category')}
        subject.update(pin=geo(t['x'],t['z']),localXZ=xy([t['x'],t['z']]),link=t.get('link','P18'))
        return dict(confidence=quality,flags=flags,target=subject,building=b,photo=info,
                    view=view,exteriorCaption=exterior,textHints=hints,attributes=attrs)


def priority(q):
    b,p=q['building'],q['photo']
    return (('priority','candidate','review').index(q['confidence']),
            ('strong','plausible','review').index(b['confidence']),
            p['licence'] not in ('pd','cc0'),not q['exteriorCaption'],
            b['campus'],-b['score'],-b['margin'],-min(p['width'],p['height']),p['id'],q['target']['qid'])


def table(q):
    b,t,p,v=q['building'],q['target'],q['photo'],q['view']
    edge=v.get('edge',{})
    lat,lon=p['camera'] or ('','')
    return dict(confidence=q['confidence'],name=t['name'],use=t['role'],fid=b['fid'],sheet=b['sheet'],
                buildingConfidence=b['confidence'],score=b['score'],margin=b['margin'],
                pinDistanceM=b['pinDistanceM'],qid=t['qid'],schoolID=t['school'],pageID=p['id'],
                title=p['title'],source=p['source'],url=p['url'],licence=p['licence'],
                licenceUrl=p['licenceUrl'],author=p['author'],credit=p['credit'],attribution=p['attribution'],
                revision=p['revision'],sha1=p['sha1'],date=p['shotDate'],lat=lat,lon=lon,
                heading=p['heading'],headingReference=p['headingRef'],side=edge.get('index'),
                captionDirection=(p.get('captionDirection') or {}).get('approximateAzimuth'),link=t['link'],
                estimatedBearingTrue=edge.get('estimatedBearingTrue'),rangeM=edge.get('rangeM'),
                estimatedPixelsPerM=edge.get('approxPixelsPerM'),obliquity=edge.get('obliquityDeg'),
                clearPlanSamples=edge.get('clearSamples'),width=p['width'],height=p['height'],
                textHints='|'.join(q['textHints']),flags='|'.join(q['flags']))


def stats(rows):
    pics=[q['photo'] for q in rows]
    return dict(images=len(rows),buildings=len({q['building']['fid'] for q in rows}),
                sheets=len({q['building']['sheet'] for q in rows}),
                roles=Counter(q['target']['role'] for q in rows),
                licences=Counter(p['licence'] for p in pics),
                camera=sum(bool(p['camera']) for p in pics),dated=sum(bool(p['shotDate']) for p in pics),
                headings=Counter(p['headingRef'] or 'unlabelled' for p in pics if p['heading'] is not None),
                captionDirections=sum(bool(p.get('captionDirection')) for p in pics),
                additionalViews=sum(q['target']['link']=='P373' for q in rows),
                osmTags=Counter(k for q in rows if q['attributes'] for v in q['attributes']['osm'] for k in v['tags']),
                wikidataProps=Counter(v['property'] for q in rows if q['attributes'] for v in q['attributes']['wikidata']),
                named=sum(bool(q['building']['matchedNames']) for q in rows),
                educationIDs=len({q['target']['school'] for q in rows if q['target']['school']}),
                edge=sum('edge' in q['view'] for q in rows),
                textHints=Counter(k for q in rows for k in q['textHints']))


def export(root,rows,stats):
    root.mkdir(exist_ok=True,parents=True)
    for name,records in [('gallery',rows),('shortlist',[q for q in rows if q['confidence']!='review'])]:
        (root/(name+'.json')).write_text(json.dumps(records,**JSON)+'\n')
    (root/'summary.json').write_text(json.dumps(stats,ensure_ascii=False,indent=2)+'\n')
    credits=('title','author','source','licence','licenceUrl','credit','attribution','revision','sha1','pageID')
    for name,fields in [('gallery',list(table(rows[0])) if rows else []),('credits',credits)]:
        with (root/(name+'.csv')).open('w',newline='',encoding='utf-8') as f:
            writer=csv.DictWriter(f,fields,extrasaction='ignore')
            writer.writeheader()
            for q in rows:
                record=table(q)
                # Neutralise spreadsheet formulas in all external metadata.
                for k,v in record.items():
                    if isinstance(v,str) and v.lstrip().startswith(('=','+','-','@')):
                        record[k]="'"+v
                writer.writerow(record)


def match(a,subjects,pages,data):
    print('Building spatial index...',flush=True)
    survey=Survey(a,data)
    images={name:photo(p) for name,p in pages.items()}
    rejected=Counter(v for v in images.values() if isinstance(v,str))
    records=defaultdict(list)
    unmatched=0
    out_of_scope=0
    print('Correlating names, pins, survey outlines and camera views...',flush=True)
    for t in subjects:
        info=images.get(t['title'])
        if not isinstance(info,dict):
            continue
        if set(t['types']) & {'dwelling','food truck','digital display','sculpture','wall'}:
            out_of_scope+=1
            continue
        q=survey.attach(t,info,pages[t['title']])
        if not q:
            unmatched+=1
            continue
        records[info['sha1']].append(q)
    rows=[]
    for variants in records.values():
        q,*rest=sorted(variants,key=priority)
        if rest:
            q['alsoDepicts']=[dict(qid=r['target']['qid'],fid=r['building']['fid'],
                                   name=r['target']['name'],school=r['target']['school']) for r in rest]
            if any(r['building']['fid']!=q['building']['fid'] for r in rest):
                q['flags'].append('conflicting_entities')
                q['confidence']='review'
        rows.append(q)
    rows.sort(key=priority)
    selected=[q for q in rows if q['confidence']!='review']
    report=dict(subjectLinks=len(subjects),fileMetadata=len(images),rejectedFiles=rejected,
                unmatchedLinks=unmatched,nonBuildingOrPrivate=out_of_scope,duplicates=sum(len(v)-1 for v in records.values()),
                all=stats(rows),confidence=Counter(q['confidence'] for q in rows),
                shortlist=stats(selected),priority=stats([q for q in selected if q['confidence']=='priority']))
    export(a.output,rows,report)
    print(json.dumps(report,**JSON))
