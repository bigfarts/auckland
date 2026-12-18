"""Build compact platform diagrams from the active station GTFS feed."""
from station_platforms import LABELS, source
from collections import Counter, defaultdict
from csv import DictReader
from io import TextIOWrapper
from zipfile import ZipFile
import argparse, json


def diagrams(feed):
    trips=defaultdict(list)
    with ZipFile(feed) as archive:
        def records(name):
            with archive.open(name+'.txt') as stream:
                yield from DictReader(TextIOWrapper(stream,encoding='utf-8-sig'))
        routes={r['route_id']:r['route_short_name'] for r in records('routes') if r['route_type']=='2'}
        services={r['trip_id']:routes[r['route_id']] for r in records('trips') if r['route_id'] in routes}
        calls={r['stop_id']:(r['stop_name'].split(' Train Station')[0],r['platform_code'] or '1')
               for r in records('stops') if 'Train Station' in r['stop_name']}
        for r in records('stop_times'):
            if r['trip_id'] in services and r['stop_id'] in calls:
                trips[r['trip_id']].append((int(r['stop_sequence']),*calls[r['stop_id']]))
    signs=defaultdict(Counter)
    for uid,calls in trips.items():
        listed=sorted(calls)
        for i,(_,name,platform) in enumerate(listed[:-1]):
            route=tuple(LABELS.get(n,n) for _,n,_ in listed[i+1:])
            signs[LABELS.get(name,name)+' '+platform][(services[uid],route)]+=1
    keys=sorted({station for counter in signs.values() for line,stops in counter for station in stops})
    rows={}
    for k,counts in sorted(signs.items()):
        # Prefer the common full pattern over an occasional short run.
        (line,calls),_=max(counts.items(),key=lambda p:p[1]*min(1.,len(p[0][1])/12))
        rows[k]=[line,[keys.index(n) for n in calls]]
    return keys, rows


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('gtfs')
    args=p.parse_args()
    names,data=diagrams(args.gtfs)
    dump=lambda v:json.dumps(v,separators=(',',':'),ensure_ascii=False)
    (source/'station-diagrams.js').write_text(
        '// Auckland Transport GTFS, produced by scripts/auckland/station_signs.py.\n'
        'export const stops='+dump(names)+'\nexport const diagrams='+dump(data)+'\n')
    print(len(data),'platform diagrams')

