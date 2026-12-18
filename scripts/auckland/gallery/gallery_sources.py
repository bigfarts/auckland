"""Serial, cached *metadata-only* public reference collector. See README.md."""
import argparse
from collections import defaultdict
import hashlib
import json
from pathlib import Path
import re
import sys
import time
from urllib.parse import unquote, urlsplit
import requests

WD = "https://query.wikidata.org/sparql"
COMMONS = "https://commons.wikimedia.org/w/api.php"
QUERY = """SELECT ?item ?name ?loc ?img ?class ?school ?commons ?osm WHERE {
 SERVICE wikibase:box {
  ?item wdt:P625 ?loc.
  bd:serviceParam wikibase:cornerSouthWest "Point(174.15 -37.38)"^^geo:wktLiteral;
                  wikibase:cornerNorthEast "Point(175.35 -36.06)"^^geo:wktLiteral.
 }
 ?item wdt:P18 ?img; rdfs:label ?name; wdt:P31 ?class.
 FILTER(LANG(?name)="en")
 OPTIONAL { ?item wdt:P9360 ?school. }
 OPTIONAL { ?item wdt:P373 ?commons. }
 OPTIONAL { ?item wdt:P402 ?osm. }
} LIMIT 8000"""
DETAILS = """SELECT DISTINCT ?item ?prop ?value ?label WHERE {
 SERVICE wikibase:box {
  ?item wdt:P625 ?loc.
  bd:serviceParam wikibase:cornerSouthWest "Point(174.15 -37.38)"^^geo:wktLiteral;
                  wikibase:cornerNorthEast "Point(175.35 -36.06)"^^geo:wktLiteral.
 }
 ?item wdt:P18 ?img.
 VALUES ?prop { wdt:P149 wdt:P186 wdt:P1101 wdt:P1619 wdt:P576 }
 ?item ?prop ?value.
 OPTIONAL { ?value rdfs:label ?label FILTER(LANG(?label)="en") }
} LIMIT 12000"""
USER_AGENT = "AucklandFacadeGallery/0.1 (research into civic building architecture in Auckland; metadata only)"
FIELDS = ("ObjectName|Categories|ImageDescription|GPSLatitude|GPSLongitude|GPSImgDirection|"
          "DateTimeOriginal|Attribution|Artist|Credit|Restrictions|LicenseUrl|LicenseShortName|"
          "AttributionRequired|Copyrighted|License|Permission|UsageTerms|LicenseType")
LAST_REQUEST = 0
SESSION = requests.Session()
SESSION.headers.update({"User-Agent": USER_AGENT})
JSON = dict(ensure_ascii=False, separators=(',', ':'))


def cached(path, url, params, fetch=False):
    if path.exists():
        return json.loads(path.read_text())
    if not fetch:
        raise FileNotFoundError(f'Missing {path}, refresh it first')
    global LAST_REQUEST
    for attempt in range(4):
        time.sleep(max(0, LAST_REQUEST + (10 if url == COMMONS else 2) - time.monotonic()))
        try:
            res = SESSION.get(url, params=params, timeout=(10, 54))
            LAST_REQUEST = time.monotonic()
            if res.status_code == 429:
                retry = res.headers.get('Retry-After','')
                if attempt or not retry.isdigit() or int(retry)>300:
                    raise RuntimeError('Rate limited. Stop and retry later. Retry-After: '+retry)
                delay = max(90, int(retry))
                print('HTTP 429, pausing for', delay, 'seconds', flush=True)
                time.sleep(delay)
                continue
            if res.status_code in (502, 503, 504):
                time.sleep(6 * 2**attempt)
                continue
            res.raise_for_status()
            data = res.json()
            if 'error' in data:
                if data['error'].get('code') == 'maxlag':
                    time.sleep(10)
                    continue
                raise ValueError(data['error'])
            if 'warnings' in data:
                print(str(data['warnings'])[:250], file=sys.stderr, flush=True)
            if url == COMMONS:
                # Keep only technical metadata that can help position an exterior camera.
                for p in data.get("query", {}).get("pages", {}).values():
                    for i in p.get("imageinfo", []):
                        i["metadata"] = [v for v in i.get("metadata", []) if v.get("name", "") in
                                         {"GPSImgDirection", "GPSImgDirectionRef", "FocalLength",
                                          "FocalLengthIn35mmFilm", "DateTimeOriginal", "Orientation"}]
            path.parent.mkdir(parents=True, exist_ok=True)
            tmp = path.with_suffix('.tmp')
            tmp.write_text(json.dumps(data, **JSON))
            tmp.replace(path)
            return data
        except (requests.Timeout, requests.ConnectionError):
            if attempt == 3:
                raise
            time.sleep(5 * 2**attempt)
    raise RuntimeError('Endpoint unavailable after backoff. Re-run to reuse completed batches.')


def wd_query(root, fetch=False):
    obj = cached(root / 'wd.json', WD, dict(format='json', query=QUERY), fetch)
    rows = obj["results"]["bindings"]
    if len(rows) >= 8000:
        raise ValueError('SPARQL limit reached. Split the search extent before using the results.')
    return [{k: v["value"].split('/')[-1] if k in ('item', 'class') else v["value"]
             for k, v in q.items()} for q in rows]


def details(root, fetch=False):
    path=root/'attributes.json'
    data=cached(path,WD,dict(format='json',query=DETAILS),fetch)
    rows=data['results']['bindings']
    if len(rows)>=12000:
        raise ValueError('Split the extent of the optional property query.')
    props=defaultdict(list)
    for r in rows:
        entity=r['item']['value'].rsplit('/',1)[-1]
        prop=r['prop']['value'].rsplit('/',1)[-1]
        value=r['value']['value'].rsplit('/',1)[-1]
        if prop in ('P576','P1619'):
            value=value[:4]  # civic opening or closure year, never a photo date
        props[entity].append(dict(property=prop,value=value,label=r.get('label',{}).get('value')))
    return {k:sorted(v,key=lambda q:(q['property'],q['value'])) for k,v in props.items()}


def labels(root, rows, fetch=False):
    ids = sorted(set(r["class"] for r in rows))
    out = {}
    for start in range(0, len(ids), 205):
        classes = " ".join("wd:" + k for k in ids[start:start + 205] if re.fullmatch(r'Q\d+', k))
        q = ("SELECT ?q ?name WHERE {VALUES ?q {" + classes +
             '} ?q rdfs:label ?name. FILTER(lang(?name)="en")}')
        key = hashlib.sha256(q.encode()).hexdigest()[:16]
        doc = cached(root / 'classes' / f'{key}.json', WD, dict(format='json', query=q), fetch)
        for item in doc['results']['bindings']:
            out[item['q']['value'].rsplit('/', 1)[-1]] = item['name']['value']
    return out


def filename(uri):
    return unquote(uri.split('/Special:FilePath/')[-1]).replace('_', ' ')


def batches(titles):
    group, length = [], 0
    for name in sorted(set(titles)):
        if length + len(name) > 2350 or len(group) >= 45:
            yield group
            group, length = [], 0
        length += len(name)
        group.append(name)
    if group:
        yield group


def metadata(root, titles, fetch=False, limit=None):
    groups = list(batches(titles))
    for i, names in enumerate(groups):
        if limit is not None and i >= limit:
            break
        key = "|".join('File:' + n for n in names)
        path = root / 'info' / (hashlib.sha256(key.encode()).hexdigest()[:16]+'.json')
        params = dict(action='query', format='json', maxlag=5, prop='imageinfo',
                      iiprop='url|size|timestamp|sha1|extmetadata|metadata',
                      iiextmetadatafilter=FIELDS, iiextmetadatalanguage='en', redirects=1, titles=key)
        data = cached(path, COMMONS, params, fetch)
        pages = data["query"]["pages"]
        if 'continue' in data:
            raise ValueError(f'Truncated file metadata for {path}')
        if fetch:
            count = sum(1 for p in pages.values() if p.get("imageinfo"))
            print(f'Commons {i+1}/{len(groups)}   {count}/{len(names)} records', flush=True)
        aliases = {x['from']:x['to'] for k in ('normalized', 'redirects') for x in data['query'].get(k, [])}
        by_title = {p['title']:p for p in pages.values()}
        for n in names:
            title = 'File:' + n
            for _ in range(3):
                title = aliases.get(title, title)
            p = by_title.get(title)
            if p and p.get('imageinfo'):
                yield n, p

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--cache', type=Path, default=Path('.'))
    p.add_argument('--fetch', action='store_true', help='Permit cache misses to use the public endpoints')
    p.add_argument('--limit', type=int)
    p.add_argument('--titles', type=Path, help='JSON list of Commons filenames to resolve')
    p.add_argument('--details', action='store_true', help='Additional public material, style and floor metadata')
    args = p.parse_args()
    r = wd_query(args.cache, args.fetch)
    names = labels(args.cache, r, args.fetch)
    print(len(r), 'entity/class/photo rows,', len(names), 'class labels')
    if args.details:
        print(len(details(args.cache,args.fetch)),'subjects with additional building data')
    if args.titles:
        print(sum(1 for _ in metadata(args.cache, json.loads(args.titles.read_text()), args.fetch, args.limit)),
              'Commons file descriptions')
