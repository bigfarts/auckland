"""Auckland Transport geometry in the same local NZTM frame as the street survey.

Run after transit.py. The physical geometry remains static even where a
marked clearway or priority lane only operates during peak hours.
"""
from transit import records
from pack import DEST,pack,save_data,E,N
from pathlib import Path
from statistics import median
from collections import defaultdict,Counter
import sys,gzip,math,re
import shapely as shp

def point(g):
    return [round(10*(g['x']-E)),round(10*(N-g['y']))]

def simplify(p,error=.078):
    result=[]
    if len(p)<2:return result
    for x,y in shp.simplify(shp.LineString(p),error,preserve_topology=False).coords:
        a=round((x-E)*10);b=round((N-y)*10)
        if result[-2:]!=[a,b]:result.extend((a,b))
    return result

def labels(root,kind):
    return [point(g)+[int(a['STOPCODE']),a.get('STOPNAME') or ''] for a,g in records(root,kind)]

def lane_plan(root):
    rows=[]
    for a,g in records(root,'lane'):
        code=a['svl_type']
        day=a.get('operating_day') or ''
        time=a.get('operating_hours') or ''
        always=code=='BusOnly' or time=='24/7' and ('Sunday' in day or not day)
        for line in g['paths']:
            path=simplify(line)
            if len(path)<4:continue
            rows.append([a['OBJECTID'],code,a.get('corridor_name') or '',int(always),path])
    return rows

def restricted(root):
    zones=[]
    for group in ['loading','buspark','paid']:
        for a,g in records(root,group):
            for ring in g['rings']:
                poly=simplify(ring,.142)
                if len(poly)<6:continue
                zones.append([group,poly])
    return zones

def meters(root):
    # Only put an Area ID on a meter inside a unique paid area. A machine
    # can stand between zones, and the nearest road may use another ID.
    areas=[]
    for a,g in records(root,'paid'):
        zone=str(a.get('ZONEID') or '')
        for ring in g['rings']:
            polygon=shp.Polygon(ring).buffer(0)
            if not polygon.is_empty:areas.append((zone,polygon))
    tree=shp.STRtree([polygon for _,polygon in areas])
    rows=[]
    for a,g in records(root,'meters'):
        if a['STATUS']!='OK':continue
        p=shp.Point(g['x'],g['y'])
        ids={areas[j][0] for j in tree.query(p,predicate='within')}
        row=point(g)
        if len(ids)==1:
            zone=ids.pop()
            if len(zone)==6 and zone.isdigit():row.append(int(zone))
        rows.append(row)
    return rows

def counts(root):
    groups=defaultdict(list)
    for a,g in records(root,'adt'):
        n=a.get('adt') or 0
        name=a.get('road_name')
        if n<1 or not name or a.get('latest')!='Yes':continue
        key=re.sub(r'\s*\([^)]*\)','',name).strip()
        if key.endswith(' RAB'):continue
        # Counts are survey points, not vehicles to be animated literally.
        # Merge observations at a single same-street counting location.
        i,j=point(g)
        groups[key,round(i/200),round(j/200)].append([i,j,n,a.get('pcheavy') or 0,a.get('pcbus') or 0])
    out=defaultdict(list)
    for (name,i,j),rows in sorted(groups.items()):
        x,z,n,h,b=map(median,zip(*rows))
        out[name].extend([round(x/10),round(z/10),round(n),round(h),round(b)])
    return dict(out)

def lines(root,key):
    rows=[]
    for a,g in records(root,key):
        for p in g['paths']:
            path=simplify(p,.34 if key!='bus' else .66)
            if len(path)>=4:rows.append([a['ROUTENUMBER'],a['ROUTENAME'],path])
    return rows

def output(folder,filename,data):
    raw=gzip.compress(pack(data),compresslevel=8,mtime=0)
    save_data(folder,filename,raw)
    print(filename,len(raw),{k:len(a) for k,a in data.items()},flush=True)

def main(root,folder):
    asset=dict(
        stops=labels(root,'stops'),school=labels(root,'school'),
        lanes=lane_plan(root),zones=restricted(root),
        mobility=[point(g)+[int(a.get('MobilitySpaces') or 1),a.get('ParkingTypeAngle') or ''] for a,g in records(root,'mobility') if a['Status']=='Current'],
        taxi=[point(g) for a,g in records(root,'taxi')],
        meters=meters(root),
        counts=counts(root),
        berths=[point(g)+[round((a['M_LENGTH'] or 10)*10),round((a['M_DEPTH'] or 0)*10)] for a,g in records(root,'moor')],
        terminals=labels(root,'terminal'),
        platforms=labels(root,'station'))
    print('Count locations',sum(len(a)//5 for a in asset['counts'].values()))
    output(folder,'transport',asset)
    output(folder,'services',{name:lines(root,name) for name in ['bus','rail','ferry']})

if __name__=='__main__':main(Path(sys.argv[1]),DEST)
