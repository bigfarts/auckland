"""Optional material, age and opening metadata. No photographs are loaded here."""
from collections import defaultdict
from functools import lru_cache
import gzip
import json
import math
from pathlib import Path
import re

import shapely as shp
from auckland_gallery import E,N,JSON,clean
from gallery_sources import details

# Keep explicit painted surfaces apart from substrate or whole-building material.
TAGS={'building:material','building:facade:material','building:levels','roof:colour',
      'building:colour','building:cladding','roof:shape','roof:levels','roof:material',
      'facade:material','windows','window:shape','building:windows','building:roof:shape'}
CARDINALS=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW']
POINT=r'(?:[nsew]{1,3}|north(?:[- ]?(?:east|west))?|south(?:[- ]?(?:east|west))?|east|west)'


def caption_direction(title,page):
    """Subject seen from NW means a camera looking SE. Precision is ordinal only."""
    cap=clean(page['imageinfo'][0]['extmetadata'].get('ImageDescription',{}).get('value'))
    for source,text in [('title',title),('caption',cap)]:
        # Limit "from" to the end of a clause. Do not mistake "from North Road"
        # or "east facade" for a recorded camera orientation.
        pats=[('from',r'\bfrom\s+(?:the\s+)?('+POINT+r')(?=\s*(?:[.,;:()]|$))',180),
              ('looking',r'\blooking\s+(?:towards?\s+)?(?:the\s+)?('+POINT+r')(?:wards?)?\b',0)]
        for origin,pat,delta in pats:
            m=re.search(pat,text,re.I)
            if not m:
                continue
            c=m[1].upper()
            for cardinal in ['NORTH','EAST','SOUTH','WEST']:
                c=c.replace(cardinal,cardinal[0])
            c=c.replace('-','').replace(' ','')
            if c in CARDINALS:
                return dict(source=source,phrase=origin,point=c,
                            approximateAzimuth=(CARDINALS.index(c)*22.5+delta)%360)


def waycache(a):
    fp=a.cache/'way-attributes.json'
    if not fp.exists() or a.rebuild:
        rows=[]
        keys=tuple(b'"'+k.encode()+b'"' for k in TAGS)
        with gzip.open(a.survey/'ways.gz','rb') as f:
            for raw in f:
                if b'"building"' not in raw or not any(k in raw for k in keys):
                    continue
                key,pts,attrs=json.loads(raw)
                if len(pts)<4 or pts[0]!=pts[-1] or attrs['building'] in (
                        'house','apartments','residential','terrace','detached','garage','shed','carport','no'):
                    continue
                tags={k:attrs[k] for k in sorted(TAGS) if attrs.get(k)}
                if not tags:
                    continue
                rows.append([key,[[round(x-E,2),round(N-z,2)] for x,z in pts],tags])
        fp.write_text(json.dumps(rows,**JSON))
    return json.loads(fp.read_text())


class Cues:
    def __init__(self,a):
        self.props=details(a.cache) if (a.cache/'attributes.json').exists() else {}
        self.ways=waycache(a)
        self.shapes=[]
        for wid,pts,props in self.ways:
            p=shp.Polygon(pts)
            self.shapes.append(p if p.is_valid else p.buffer(0))
        self.tree=shp.STRtree(self.shapes)

    def locate(self,p,subject):
        ways=[]
        for j in self.tree.query(p,predicate='intersects'):
            w=self.shapes[j]
            wid,_,props=self.ways[j]
            if w.area<10:
                continue
            intersect=w.intersection(p).area
            share=intersect/p.area
            coverage=intersect/w.area
            if coverage<.66 or share<.23 or (share<.62 and coverage<.88):
                continue
            ways.append(dict(ref='way/'+str(wid),buildingFraction=round(share,3),
                             wayFraction=round(coverage,3),scope='wing' if share<.62 else 'outline',
                             tags=props))
        return dict(wikidata=self.props.get(subject['qid'],[]),
                    osm=sorted(ways,key=lambda w:(-w['buildingFraction'],w['ref'])))
