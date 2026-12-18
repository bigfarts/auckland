"""Fit the harbour edge to the coastal survey. The bare-earth interpolator
drops through the vertical quay at piers. Measure a little way inland,
following the normal to the mapped face, then restore that datum only on
the narrow lip. Keep the original slopes and road surfaces further inland.
"""
from common import *
from harbour_source import survey
from relief import tile,blank
import sys

def route(ways):
    coast={p[0]:(i,p) for i,p,t in ways if t.get("natural")=="coastline" and len(p)>1}
    chain=[]
    start=next(p[0] for i,p,t in ways if i==1001613845)
    for _ in range(30):
        i,p=coast[start]
        if i==287651923:
            chain.extend(p[:129])
            return chain
        chain.extend(p[:-1])
        start=p[-1]
    raise ValueError('Open waterfront chain')

def height(root,x,z):
    u=int(x//1200);v=int(z//1200)
    b=tile(root,(u,v))
    if b is None:return -100
    h=b[math.floor(z-1200*v),math.floor(x-1200*u)]
    return -100 if h==blank else float(h)*.02

def coast(root,line,land):
    # Densify for the height field without moving plan coordinates.
    poly=shp.segmentize(shp.simplify(shp.LineString(line),.11),5.4)
    data=np.array(poly.coords)
    dry=[]
    for i,(x,z) in enumerate(data):
        ax,az=data[max(0,i-1)]
        ux,uz=data[min(i+1,len(data)-1)]
        d=math.hypot(uz-az,ux-ax)
        nx=(uz-az)/d;nz=(ax-ux)/d
        measurements=[]
        for r in (2.9,4.2,5.6,7.4,9.5):
            for k in (-1.63,0,1.63):
                a=x+nx*r-nz*k;b=z+nz*r+nx*k
                if not shp.contains_xy(land,a,b):continue
                y=height(root,a,b)
                if 1.36<y<4.51:measurements.append(y)
        dry.append(np.median(measurements) if measurements else np.nan)
    valid=np.isfinite(dry)
    order=np.arange(len(data))
    wet=np.interp(order,order[valid],np.array(dry)[valid])
    out=[]
    for i,(x,z) in enumerate(data):
        # Keep the crest continuous across many short returns, preserving
        # the different levels of adjacent wharves.
        d=wet[max(0,i-2):i+3]
        rock=x< -8 and not (-311<x<-83 and -1900<z<-1766)
        target=min(3.88,max(1.96 if rock else 2.18,.4*wet[i]+.6*np.median(d)))
        out.append([x,z,target,0 if rock else 1])
    for direction in (1,-1):
        for prev,p in zip(out[::direction],out[::direction][1:]):
            grade=.088*math.hypot(p[0]-prev[0],p[1]-prev[1])
            p[2]=max(prev[2]-grade,min(prev[2]+grade,p[2]))
    print('Samples',len(dry),'measured',int(sum(valid)),'datum',np.percentile(np.array(out)[:,2],[0,10,50,90,100]))
    return [[round(x*20),round(z*20),round(h*100),k] for x,z,h,k in out]

def packed_ring(p):
    return [round(v*20) for point in p for v in point]

def planting(root):
    # Shortgrass areas and plant beds interrupt the hardstand around
    # Wynyard Quarter. Keep the digitised edges through the planter kerbs.
    for _,p,t in lines(root/'ways.gz'):
        if len(p)<4 or p[0]!=p[-1] or not -600<p[0][0]-E<3340 or not -2360<N-p[0][1]<-1150:continue
        if t.get('leisure') in ('garden','playground') or t.get('landuse') in ('grass','flowerbed') or t.get('natural') in ('grassland','scrub'):
            yield shp.make_valid(shp.Polygon(localize(p,E,N)))
    # Survey the missing lawns between the number six tank and gantry,
    # the planting at Karanga Plaza and the event green.
    for p in [
        [(452,-1911),(463,-1904),(473,-1895),(491,-1877),(489,-1864),(440,-1881)],
        [(379,-1868),(397,-1863),(402,-1859),(387,-1843),(371,-1849)],
        [(455,-1842),(479,-1833),(472,-1814),(451,-1821)],
        [(482,-1874),(497,-1870),(490,-1854),(477,-1859)],
        [(604,-1844),(622,-1862),(638,-1879),(678,-1921),(664,-1921),(592,-1850)],
        [(588,-1797),(606,-1791),(599,-1770),(581,-1776)]
    ]:yield shp.Polygon(p)

def main(root):
    ways,pts=survey(root)
    chain=route(ways)
    # The old line includes the steps next to Te Wharekura as land, up
    # to the tidal landing. Stop the wall at their head instead. The two
    # flights, landing and gate are rendered from the BA32 3503 survey.
    toe=chain.index((1436.15,-1535.85))
    chain[toe:chain.index((1428.0,-1526.6),toe)]=[(1432.25,-1525.1)]
    ring=chain+[(-790,-2350),(-875,-858),(3570,-858)]
    land=shp.Polygon(ring)
    assert land.is_valid,shp.is_valid_reason(land)
    shp.prepare(land)
    profile=coast(root,chain,land)
    # The mask follows the waterline, with its capped ends in open water.
    ocean=shp.Polygon(chain+[(chain[-1][0],-2780),(3600,-2780),(3600,-1520)])
    assert ocean.is_valid,shp.is_valid_reason(ocean)
    # Only paint the hardstand. Keep streets, promenades, parks and
    # planted strips as additional layers in their original positions.
    blocks=[
      [(-616,-2060),(-571,-2346),(-206,-2397),(73,-2335),(50,-2240),(-531,-2154),(-555,-2000),(-577,-1985)],
      [(239,-1891),(484,-1891),(537,-1650),(304,-1648)],
      [(358,-2350),(1002,-2360),(1002,-1657),(725,-1753),(679,-1787),(599,-1730),(319,-1864)],
      [(797,-1732),(864,-1710),(853,-1667),(835,-1661),(784,-1682)],
      [(826,-1916),(1166,-1934),(1163,-1648),(851,-1676)],
      [(1135,-1970),(1523,-1982),(1496,-1512),(1048,-1593)],
      # Granite promenade between the heritage shelters and cycleway.
      [(1374,-1544),(1507,-1501),(1505,-1480),(1373,-1526)],
      [(1445,-1527),(1791,-2046),(1814,-1728),(1731,-1438),(1481,-1467)],
      [(1755,-1492),(1928,-2063),(3376,-2104),(3388,-1127),(2797,-1092),(2756,-1165),(1746,-1464)],
      [(1832,-1518),(2457,-1507),(2795,-1434),(3105,-1351),(3430,-1520),(3443,-1454),
        (3422,-1302),(3400,-1259),(3403,-1206),(3358,-1041),(3334,-1030),
        (3267,-1018),(3266,-977),(3105,-972),(3021,-979),(3019,-966),
        (2958,-968),(2880,-992),(2703,-1049),(2433,-1134),(2108,-1236),(1907,-1317)]
    ]
    band=shp.buffer(shp.LineString(chain),6.181,join_style='mitre',mitre_limit=1.83)
    for p in blocks:assert shp.is_valid(shp.Polygon(p)),p
    hard=shp.union_all([band]+[shp.Polygon(p) for p in blocks])
    dry=shp.intersection(land,hard)
    paths=[]
    for poly in shp.get_parts(shp.make_valid(dry)):
        if poly.area<1:continue
        p=shp.simplify(poly,.12)
        paths.append(packed_ring(p.exterior.coords))
        for hole in p.interiors:paths.append(packed_ring(hole.coords))
    grass=[]
    areas=shp.intersection(hard,shp.union_all(list(planting(root))))
    for p in shp.get_parts(areas):
        if p.geom_type=='Polygon' and p.area>.941:
            grass.append(packed_ring(shp.simplify(p,.12).exterior.coords))
    print(len(grass),'garden and lawn rings')
    data=dict(wall=profile,sea=packed_ring(ocean.exterior.coords),pads=paths,grass=grass)
    target=Path(__file__).resolve().parents[2]/'src/auckland/quay-data.json'
    store(pack(data),target)
    print(target.stat().st_size,'bytes,',round(shp.length(shp.LineString(chain)),1),'m,',len(paths),'rings')
if __name__=='__main__':main(Path(sys.argv[1]))
