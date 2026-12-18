"""Optional capped corroboration pass. Every extra view needs exact category, name and GPS."""
import argparse
from collections import Counter,defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re

from auckland_gallery import PICS,REJECT,similar,photo,clean
from gallery_sources import cached,COMMONS,FIELDS,JSON

# Category membership does not imply the same level of certainty as Wikidata P18.
IGNORE=re.compile(r'\b(?:school gates?|archaeological|entrance gate|artwork|detail|scenery|interiors?|ceilings?|'
                  r'signs?|lecture|cropped|panoramic|stained glass|principal|staff|cricket|football|fountain|'
                  r'first day|jubilee|bust|lectern|people|opening ceremony|ceremonial|feature|train at|'
                  r'ceremony|kneeling|playing|playgrounds?|schoolyard|sports day|marching|graduation|'
                  r'group photo|former head|garden|car park|construction|demolition|redevelopment|'
                  r'commemoration|portraits?|wedding|entrance sign|cathedral organ)\b',re.I)


def classes(rows):
    cats=defaultdict(set)
    for q in rows:
        t=q['target']
        c=t['category']
        if q['building']['confidence']!='strong' or not c or re.search('[|"{}]',c):
            continue
        if similar(t['name'],c)<.73 or 'conflicting_entities' in q['flags']:
            continue
        cats[c].add(t['qid'])
    return {k:next(iter(v)) for k,v in sorted(cats.items()) if len(v)==1}


def supplements(root,cat,fetch=False,limit=None,size=16):
    """Single page of Commons results per group. No archive crawl or image transfer."""
    labels=list(sorted(cat))
    for i in range(0,len(labels),size):
        if limit is not None and i//size>=limit:
            break
        names=labels[i:i+size]
        query='filetype:bitmap incategory:"'+'|'.join(names)+'"'
        path=root/'views'/(sha256(query.encode()).hexdigest()[:16]+'.json')
        params=dict(action='query',format='json',maxlag=5,generator='search',gsrnamespace=6,
                    gsrsearch=query,gsrlimit=45,prop='imageinfo',iiprop='url|size|timestamp|sha1|extmetadata|metadata',
                    iiextmetadatafilter=FIELDS,iiextmetadatalanguage='en')
        data=cached(path,COMMONS,params,fetch)
        pages=data.get('query',{}).get('pages',{})
        kept=Counter()
        for pg in pages.values():
            title=pg['title'][5:]
            if not pg.get('imageinfo') or not PICS.search(title) or REJECT.search(title) or IGNORE.search(title):
                continue
            info=photo(pg)
            if not isinstance(info,dict) or not info['camera'] or not info['shotDate']:
                continue
            e=pg['imageinfo'][0]['extmetadata']
            if IGNORE.search(clean(e.get('ImageDescription',{}).get('value'))):
                continue
            matching=set(e.get('Categories',{}).get('value','').split('|')).intersection(names)
            if len(matching)!=1:
                continue
            c=next(iter(matching))
            stem=re.sub(r'\.[^.]+$','',title)
            stem=re.sub(r'^(?:NZ AK |[0-9]{8} [0-9]{6} )|(?:\(\d+\)|\b[A-Z]{1,3}\d{2}|\b\d{6,})$','',stem)
            if similar(c,stem)<.5:
                continue
            kept[c]+=1
            yield cat[c],title,pg
        if fetch:
            print(i//size+1,'of',(len(labels)+size-1)//size,len(pages),'pages',
                  sum(kept.values()),'matches',len(kept),'categories',flush=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path,default=Path('.'))
    parser.add_argument('--base',type=Path,default=Path('report/gallery.json'))
    parser.add_argument('--fetch',action='store_true',help='Permit unresolved categories to use public Commons search')
    parser.add_argument('--limit',type=int)
    a=parser.parse_args()
    cat=classes(json.loads(a.base.read_text()))
    print(len(cat),'precise categories')
    (a.cache/'categories.json').write_text(json.dumps(cat,**JSON))
    views=list(supplements(a.cache,cat,a.fetch,a.limit))
    print(len(views),'view candidates before duplicate and geometry checks')


if __name__=='__main__':
    main()
