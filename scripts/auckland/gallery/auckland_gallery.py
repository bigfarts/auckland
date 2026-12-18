"""Offline image-to-survey matching, preserving attribution and uncertainty."""
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from fractions import Fraction
from functools import lru_cache
from pathlib import Path
import argparse
import base64
import csv
import gzip
import html
import json
import math
import re
import struct
import unicodedata
import urllib.parse

from pyproj import Geod, Transformer
import shapely as shp

from gallery_sources import JSON, filename, labels, metadata, wd_query

# The pedestrian worker uses NZTM metres relative to a local origin, +Z south.
E, N, SPAN = 1756000, 5919600, 1200
project = Transformer.from_crs(4326, 2193, always_xy=True)
geodetic = Transformer.from_crs(2193, 4326, always_xy=True)
WGS = Geod(ellps='WGS84')
RULES = {
    'school': r'\b(school|kindergarten|college|educational institution|schoolhouse)\b',
    'university': r'\b(university|polytechnic|tertiary institution|tertiary education)\b',
    'worship': r'\b(temple|church|cathedral|chapel|mosque|synagogue|basilica|abbey|convent|monastery|religious building|place of worship)\b',
    'library': r'\blibrar(?:y|ies)\b',
    'arts': r'\b(museum|gallery|arts? cent(?:re|er)|aquarium|exhibition hall|cultural cent(?:re|er))\b',
    'theatre': r'\b(theatre|theater|cinema|opera|playhouse|auditorium|concert hall)\b',
    'medical': r'\b(hospital|clinic|medical cent(?:er|re)|health cent(?:re|er))\b',
    'transport': r'\b((?:railway|train|bus|tram|subway|ferry|transit|metro|rapid transit) (?:terminus|terminal|station|stop|depot|port)|terminal building|station building)\b',
    'service': r'\b(fire station|firehouse|post office|police station|courthouse|court house|chambers|government building|public administration|public building|public amenity|town hall|city hall)\b',
    'community': r'\b(hall|community cent(?:re|er)|marae|meeting house|civic cent(?:re|er)|convention cent(?:re|er)|clubhouse|clubrooms?)\b',
    'leisure': r'\b(gymnasium|sports? cent(?:re|er)|stadium|pavilion|pool|swimming baths?|baths|sports? hall|arena|recreation cent(?:re|er))\b',
    'hospitality': r'\b(hotel|hostel|pub|restaurant|cafe|café|tavern|inn|motel)\b',
    'retail': r'\b(shop|retail|shopping|store|supermarket|bank|market hall|commercial building|mixed-use building|bakery|pharmacy|shopping mall)\b',
    'office': r'\b(skyscraper|office building|office block|offices|business cent(?:re|er))\b',
}
PRIVATE = re.compile(r'^(?:(?:proposed )?(?:residential building|apartment building)|apartment|house|historic house|farmhouse|sod house|cottage|villa|terrace house|clergy house|double house|group of houses|terrace of houses|retirement home|revenue house|destroyed building or structure|historic ruin|ruins)$')
PICS = re.compile(r'\.(?:jpe?g|png|webp|tiff?)$', re.I)
REJECT = re.compile(r'\b(?:portrait|portraiture|students?|staff photo|team photo|people|headshot|students? waiting|headmaster|pupils?|class photo|choir|children|logo|emblem|coat of arms|map|illustration|drawing|watercolou?r|blueprint|interior|inside|from within|aerial|panorama|cemetery|plaque|graveyard|memorial stone|war memorial|sculpture|statue|murals?|stained glass|altar|sanctuary|font|organ|grave|tombstone|headstone|carving|stained-glass|ruins?)\b', re.I)


def local(lon, lat):
    e, n = project.transform(lon, lat)
    return e-E, N-n


def sheet(x, z):
    return f'{math.floor(x/SPAN)}_{math.floor(z/SPAN)}'


def geo(x, z):
    lng, lat = geodetic.transform(E+x, N-z)
    return [round(lat, 7), round(lng, 7)]


def clean(s):
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', s or '')).split())


@lru_cache(maxsize=60000)
def words(s):
    s = unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode()
    s = re.sub(r"['’]s\b", 's', s)
    s = re.sub(r'\bsaint\b', 'st', s.replace('&', ' and '))
    return tuple(w for w in re.findall('[a-z0-9]+', s) if w not in
                 {'and','the','a','of','te','former','building','buildings','new','zealand','auckland'})


def number(value):
    try:
        return round(float(Fraction(str(value))), 6)
    except (ValueError, ZeroDivisionError, OverflowError):
        return None


def shot_date(date, exif):
    for value, source in ((date,'commons'),(exif,'exif')):
        if not value:
            continue
        s = re.sub(r'^(?:Taken on|Captured on|Created on)\s+', '', str(value).strip(), flags=re.I)
        for pat in ('%Y-%m-%d', '%Y:%m:%d', '%d %B %Y', '%B %d, %Y', '%d %b %Y', '%b %d, %Y'):
            try:
                d = datetime.strptime(s[:10] if pat.startswith('%Y') else s, pat)
                return d.date().isoformat(), source
            except ValueError:
                pass
        s=re.sub(r'(?:-\?\?){1,2}$','',s)
        if re.fullmatch(r'(?:1[89]|20)\d\d(?:-(?:0[1-9]|1[0-2]))?', s):
            return s, source
    return None, None


def photo(page):
    """No inference of a photo date from upload date or camera from entity coordinates."""
    i = page['imageinfo'][0]
    e = {k:clean(v['value']) for k,v in i['extmetadata'].items()}
    exif = {v['name']:v['value'] for v in i.get('metadata',[])}
    lic, author = e.get('License','').lower(), e.get('Artist','')
    title = page['title'][5:]
    lic_url = e.get('LicenseUrl','').replace('http://','https://')
    if lic == 'pd' and e.get('Copyrighted','').lower()=='false':
        lic_url = 'https://commons.wikimedia.org/wiki/Commons:Public_domain'
    elif lic=='cc0' and '/publicdomain/zero/' in lic_url:
        lic_url='https://creativecommons.org/publicdomain/zero/1.0/'
    elif not (re.fullmatch(r'cc-by-(1\.0|2\.0|2\.5|3\.0|4\.0)',lic) and
              lic_url.rstrip('/')=='https://creativecommons.org/licenses/by/'+lic[6:] and
              author and not re.search(r'(no machine-readable|unknown author|unattributed)',author,re.I)):
        return 'rights'
    if e.get('Restrictions') or re.search(r'copyright violations|disputed|permission pending|deletion request|personal(?:ity)? rights', e.get('Categories',''),re.I):
        return 'restrictions'
    date, source = shot_date(e.get('DateTimeOriginal'), exif.get('DateTimeOriginal'))
    # Commons timestamps are UTC. A local Auckland shot date may be one day later.
    if date and date>(datetime.fromisoformat(i['timestamp'][:10])+timedelta(days=1)).date().isoformat():
        return 'future date'
    if (date and int(date[:4])<2000) or (not date and re.search(r'\b(?:18|19)\d{2}\b', e.get('DateTimeOriginal','')+' '+title)):
        return 'historical'
    desc=e.get('ImageDescription','')
    if REJECT.search(title) or re.search(
            r'\b(?:military|naval base|defence|private residence|tomb|prison|helicopter view|cemetery|'
            r'under construction|demolished|wartime|residential villa|faculty portrait|facsimile)\b',
            title+' '+desc, re.I) or re.search(r'\b(?:view of the interior|interior of|inside (?:the|a)|aerial (?:photo|view)|inside a|people outside|class photo)\b',desc,re.I):
        return 'subject'
    if min(i['width'], i['height'])<420:
        return 'resolution'
    heading = number(exif.get('GPSImgDirection',e.get('GPSImgDirection')))
    if heading is not None and not 0<=heading<360:
        heading = None
    ref = exif.get('GPSImgDirectionRef') if heading is not None else None
    if ref not in ('M','T'):
        ref = None
    lat, lon = number(e.get('GPSLatitude')), number(e.get('GPSLongitude'))
    gps = [lat,lon] if lat and lon and -38<lat<-35 and 173<lon<177 else None
    url=i['url'].split('?')[0]
    if not url.startswith('https://upload.wikimedia.org/'):
        return 'unexpected source'
    return dict(id=page['pageid'], title=title, source=i['descriptionurl'].split('?')[0],
                url=url, sha1=i['sha1'], revision=i['timestamp'], width=i['width'], height=i['height'],
                author=author, credit=e.get('Credit',''), attribution=e.get('Attribution'),
                licence=lic, licenceUrl=lic_url, shotDate=date, shotDateSource=source,
                reportedDate=e.get('DateTimeOriginal'), camera=gps,
                heading=heading, headingRef=ref, focal35=number(exif.get('FocalLengthIn35mmFilm')))


def category(types, name, moe=None):
    if any(PRIVATE.fullmatch(t) for t in types) and 'historic house museum' not in types:
        return
    if moe:
        return 'school'
    txt = ' '.join(sorted(types)).lower()
    for role, pat in RULES.items():
        if re.search(pat, txt):
            return role
    if types & {'historic building', 'building', 'heritage building', 'historic site'}:
        for role, pat in RULES.items():
            if re.search(pat, name.lower()):
                return role
        if re.search(r'\b(?:buildings?|block|arcade|bank|lounge)\b', name, re.I):
            return 'civic'


def targets(root, sheets):
    rows = wd_query(root)
    cl = labels(root, rows)
    grouped = {}
    for row in rows:
        title = filename(row['img'])
        if not PICS.search(title) or REJECT.search(title):
            continue
        coords = re.search(r'Point\(([-\d.]+) ([-\d.]+)\)', row['loc'])
        if not coords:
            continue
        lon, lat = map(float, coords.groups())
        x, z = local(lon, lat)
        if not (sheets/(sheet(x,z)+'.js')).is_file():
            continue
        key = row['item'], title
        t = grouped.setdefault(key, dict(qid=row['item'], name=row['name'], x=x, z=z, types=set(),
                                         school=row.get('school'), category=row.get('commons'),
                                         relation=row.get('osm'), title=title))
        t['types'].add(cl.get(row['class'], ''))
    for t in grouped.values():
        role = category(t['types'], t['name'], t['school'])
        if role:
            t.update(role=role, types=sorted(t['types']))
            yield t


PUBLIC_TYPES = {
    'worship': ('place_of_worship', 'church', 'cathedral', 'chapel', 'temple', 'synagogue','mosque','gathering','monastery'),
    'school': ('school','college','kindergarten','secondary_school','primary_school'),
    'library': ('library',),
    'arts': ('museum','gallery','arts_centre','arts'),
    'medical': ('hospital','clinic'),
    'university': ('university',),
    'transport': ('train_station','station','station_building','ferry_terminal','bus_station','terminal'),
    'service': ('post_office','courthouse','fire_station','police','government','townhall'),
    'community': ('community_centre','public','hall','social_centre','civic','town_hall','club_house','marae'),
    'leisure': ('sports_centre','sports_hall','stadium','pavilion','swimming_pool','gymnasium','recreation'),
    'retail': ('retail','bank','commercial','shop','supermarket','mall','marketplace'),
    'hospitality': ('restaurant','hotel','hostel','cafe','pub','bar','motel'),
    'office': ('office',),
}
ROLE = {raw:role for role, values in PUBLIC_TYPES.items() for raw in values}
TYPES = {'worship':(8,), 'school':(7,), 'university':(7,), 'library':(5,7),
         'arts':(5,7), 'medical':(7,), 'service':(5,7), 'community':(5,7,8),
         'transport':(6,), 'leisure':(7,), 'retail':(4,), 'hospitality':(3,4), 'office':(5,)}
GENERIC = set(('centre center hall building station primary college school church high secondary senior '
               'chapel theatre library council offices house post police bank st baptist catholic '
               'presbyterian community anglican methodist old town').split())


def similar(a,b):
    left, right = set(words(a)), set(words(b))
    common = left & right
    if not common or (len(common)==1 and not common-GENERIC):
        return 0
    if left==right:
        return 1
    j = len(common)/len(left|right)
    if len(common)>=2 and (not left-right or not right-left):
        return .91 if common-GENERIC else min(j,.72)
    return j if j>.44 else 0


def catalogue(project):
    out={}
    for text in (project/'src/auckland/architecture-public-data.js').read_text().splitlines():
        if text.lstrip().startswith('['):
            fid, row=json.loads(text.strip().rstrip(','))
            out[fid] = row[0], row[2], row[3]
    return out


def outlines(project, subjects, halo=290):
    """Retain potential occluders, including unlabelled and residential blocks."""
    wanted=defaultdict(list)
    for o in subjects:
        x,z=o['x'],o['z']
        for i in range(math.floor((x-halo)/SPAN),math.floor((x+halo)/SPAN)+1):
            for j in range(math.floor((z-halo)/SPAN),math.floor((z+halo)/SPAN)+1):
                wanted[i,j].append((x,z))
    for (i,j),centers in sorted(wanted.items()):
        name=f'{i}_{j}'
        path=project/'Auckland-data/sheets'/(name+'.js')
        if not path.is_file():
            continue
        payload=gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
        if payload[:4]!=b'AKL2' or struct.unpack_from('<ii',payload,4)!=(i,j):
            raise ValueError('Unexpected sheet '+str(path))
        n,=struct.unpack_from('<I',payload,16)
        blocks=json.loads(payload[-n:])['b']
        tree=shp.STRtree(shp.points(centers))
        for r in blocks:
            q=r[1]
            if len(q)<6:
                continue
            x,z=q[::2],q[1::2]
            bound=shp.box(i*SPAN+min(x)*.1-halo,j*SPAN+min(z)*.1-halo,
                          i*SPAN+max(x)*.1+halo,j*SPAN+max(z)*.1+halo)
            if not len(tree.query(bound)):
                continue
            high=max([r[4]]+([t[0] for t in r[10]] if len(r)>10 and r[10] else []))
            yield name,r[0],q,r[2],r[3],high,r[6],r[9] if len(r)>9 else ''


def osm(survey, subjects):
    """Only named public features close to an eligible Wikidata subject."""
    tree=shp.STRtree(shp.points([(t['x'],t['z']) for t in subjects]))
    for source in ('ways','nodes'):
        with gzip.open(survey/(source+'.gz'),'rb') as f:
            for raw in f:
                if b'"name"' not in raw and b'"name:mi"' not in raw:
                    continue
                if not any(k in raw for k in (b'"building"',b'"amenity"',b'"tourism"',b'"shop"',
                                              b'"leisure"',b'"railway"')):
                    continue
                row=json.loads(raw)
                attrs=row[-1]
                if attrs.get('building') in ('house','detached','apartments','residential','garage','shed'):
                    continue
                role = next((ROLE[attrs[k]] for k in ('amenity','tourism','railway','leisure','building')
                             if attrs.get(k) in ROLE), None)
                if 'shop' in attrs and not role:
                    role='retail'
                if not role and not attrs.get('building'):
                    continue
                if attrs.get('access') in ('no','private') and role!='school':
                    continue
                if source=='nodes':
                    x,z=row[1]-E,N-row[2]
                    points=[[x,z]]
                else:
                    if len(row[1])<4 or row[1][0]!=row[1][-1]:
                        continue
                    points=[[round(u-E,2),round(N-v,2)] for u,v in row[1]]
                    x,z=points[0]
                if not len(tree.query(shp.box(x-290,z-290,x+290,z+290))):
                    continue
                names=list(dict.fromkeys(attrs.get(k) for k in ('name','name:mi','name:en') if attrs.get(k)))
                yield source[:-1]+'/'+str(row[0]),points,names,role, bool(attrs.get('building'))


def snapshot(a,subjects):
    original=a.cache/'local-shapes.json.gz'
    if not a.rebuild and original.exists():
        with gzip.open(original,'rt') as fp:
            survey=json.load(fp)
        if survey['project']!=str(a.project.resolve()) or survey['subjects']!=len(subjects):
            raise ValueError('New project or subject list, use --rebuild.')
        return survey
    print('Reading release outlines near named subjects...',flush=True)
    blocks=list(outlines(a.project,subjects))
    print('Reading public OSM evidence for',len(blocks),'local outlines...',flush=True)
    data=dict(project=str(a.project.resolve()),subjects=len(subjects),blocks=blocks,
              osm=list(osm(a.survey,subjects)))
    with gzip.open(original.with_suffix('.tmp'),'wt',compresslevel=2) as fp:
        json.dump(data,fp,**JSON)
    original.with_suffix('.tmp').replace(original)
    return data


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('project', type=Path, help='Auckland release containing Auckland-data and src')
    p.add_argument('survey', type=Path, help='Survey cache containing ways.gz and nodes.gz')
    p.add_argument('--matches', type=Path, help='Optional shape-to-building links JSON')
    p.add_argument('--output', type=Path, default=Path('report'))
    p.add_argument('--cache', type=Path, default=Path('.'))
    p.add_argument('--titles-only', action='store_true')
    p.add_argument('--shapes-only', action='store_true')
    p.add_argument('--cues', action='store_true', help='Explicit OSM tags and optional Wikidata building attributes')
    p.add_argument('--categories', action='store_true', help='Include cached additional P373 category views')
    p.add_argument('--rebuild', action='store_true', help='Refresh the local shape subset after changing sources')
    a = p.parse_args()
    subjects = list(targets(a.cache, a.project/'Auckland-data/sheets'))
    names = sorted({t['title'] for t in subjects})
    print(len(names), 'candidate images', len(subjects), 'subject links', Counter(t['role'] for t in subjects))
    (a.cache/'titles.json').write_text(json.dumps(names, **JSON))
    if a.titles_only:
        return
    data=snapshot(a,subjects)
    if not a.shapes_only:
        from gallery_match import match
        pages=dict(metadata(a.cache, names))
        if a.categories:
            from gallery_categories import supplements
            by_id={t['qid']:t for t in subjects}
            seen={p['pageid'] for p in pages.values()}
            cat=json.loads((a.cache/'categories.json').read_text())
            for qid,title,p in supplements(a.cache,cat):
                if p['pageid'] in seen or title in pages:
                    continue
                if qid not in by_id:
                    raise ValueError('Category list predates the current subjects. Refresh categories first.')
                subjects.append(dict(by_id[qid],title=title,link='P373'))
                pages[title]=p
                seen.add(p['pageid'])
        match(a, subjects, pages,data)


if __name__ == '__main__':
    main()
