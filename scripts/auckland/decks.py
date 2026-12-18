"""Fit grade-separated road and footbridge profiles to the surface survey.

The bare-earth DEM deliberately omits bridges. At the same XY there may be
two walkable surfaces. Sample along the complete, unsplit bridge, rejecting
cars, trees and trusses where possible. Join heights at common road nodes.
"""
from pack import *
from roadbed import widths
from scipy.sparse import coo_matrix,diags
from scipy.sparse.linalg import spsolve
from collections import defaultdict, Counter

def sparse_points(root):
    full=widths(root)
    decks=[]
    ends=Counter()
    for fid,p,tags in lines(root/'ways.gz'):
        if 'highway' not in tags or tags.get('bridge','no')=='no' or fid not in full:continue
        path=np.asarray(p)
        if len(path)<2:continue
        r=route(tags,p,True)
        if r is None:continue
        k,w,n,flags,speed,name=r
        w,flags=full[fid]
        if flags&4 or not flags&2:continue
        a=shp.LineString(path)
        if a.length<.2:continue
        start=tuple(p[0]);end=tuple(p[-1])
        ends[start]+=1
        ends[end]+=1
        # Densify before projection. Neighbouring sections retain the same
        # samples, including short fillets and curved off-ramps.
        coords=shp.get_coordinates(shp.segmentize(a,5.2))
        decks.append([fid,k,w,n,flags,speed,name,coords])
    print('decks',len(decks),'endpoints',len(ends),flush=True)
    connections=defaultdict(list)
    for fid,p,tags in lines(root/'ways.gz'):
        if 'highway' not in tags or fid not in full:continue
        w,flags=full[fid]
        if flags&6:continue
        if tuple(p[0]) not in ends and tuple(p[-1]) not in ends:continue
        r=route(tags,p,True)
        if not r:continue
        for v in [p,p[::-1]]:
            key=tuple(v[0])
            if key not in ends:continue
            path=shp.LineString(v)
            if path.length<1:continue
            n=max(2,math.ceil(min(path.length,54)/4))
            pts=shp.get_coordinates(shp.line_interpolate_point(path,np.linspace(0,min(path.length,54),n+1)))
            connections[key].append([fid,r[0],w,r[2],flags,r[4],r[5],pts])
    ramps=[]
    for deck in decks:
        fid,k,w,n,flags,speed,name,p=deck
        for i,j in [(0,1),(-1,-2)]:
            key=tuple(p[i])
            if ends[key]!=1:continue
            dx=p[i]-p[j]
            dx/=max(.1,np.linalg.norm(dx))
            candidates=[]
            for alt in connections.get(key,[]):
                if (alt[1]>9)!=(k>9):continue
                a=alt[-1]
                v=a[1]-a[0]
                cos=np.dot(v,dx)/max(.1,np.linalg.norm(v))
                if cos<.5:continue
                score=cos+(alt[6]==name)*.13-abs(k-alt[1])*.13
                candidates.append((score,alt))
            if candidates:ramps.append(max(candidates,key=lambda x:x[0])[1])
    print('approaches',len(ramps))
    return decks+ramps

def survey(root,ways):
    locations={};width=[]
    for row in ways:
        pts=[]
        for x,y in row[7]:
            point=(round((x-E)*20),round((N-y)*20))
            if point not in locations:
                locations[point]=len(locations)
                width.append(row[2])
            pts.append(locations[point])
        row[7]=pts
    xy=np.array(list(locations),float)/20
    terrain=np.full(len(xy),np.nan)
    high=terrain.copy()
    group=defaultdict(list)
    index=catalog(root)
    for i,(x,z) in enumerate(xy):
        for src,name,left,top,w,h in index.get((int(x//1200),int(z//1200)),[]):
            if src.startswith('part') and left<=x<left+w and top<=z<top+h:
                group[src,name,left,top].append(i)
    for k,((src,name,left,top),ids) in enumerate(sorted(group.items())):
        bounds,dem,dsm,_,_,_=layer(root/'heights'/(name+'-'+src[-1]+'.npz'))
        ids=np.array(ids)
        x,z=(xy[ids]-[left,top]).T
        u=np.floor(x).astype(int);v=np.floor(z).astype(int)
        view=[];bare=[]
        for a in range(-2,3):
            for b in range(-2,3):
                du=np.clip(u+a,0,4799);dv=np.clip(v+b,0,7199)
                h=dem[dv//2,du//2].astype(float)*.02
                h[h< -15]=-2.15
                rise=(dsm[dv,du].astype(float)**2)/128
                bare.append(h)
                view.append(h+rise)
        height=np.quantile(np.array(view)[:,:],.34,axis=0)
        low=np.median(bare,axis=0)
        valid=~np.isfinite(high[ids])|(height>high[ids])
        terrain[ids[valid]]=low[valid]
        high[ids[valid]]=height[valid]
        if not k%40:print('surface',k,len(group),flush=True)
    print('junctions',len(xy),'missing',np.isnan(high).sum())
    return dict(ways=ways,xy=xy.tolist(),high=np.nan_to_num(high,nan=.4).tolist(),bare=np.nan_to_num(terrain,nan=.37).tolist())

def fit(data):
    ways,xy,h,g=(data[key] for key in ['ways','xy','high','bare'])
    xy=np.array(xy);h=np.array(h);g=np.array(g)
    # Penalise grade and curvature, downweighting large positive residuals.
    i=[];j=[];values=[]
    neighbors=defaultdict(set)
    def constrain(index,row):
        n=i[-1]+1 if i else 0
        for a,b in zip(index,row):
            i.append(n);j.append(a);values.append(b)
    for r in ways:
        inds=r[7]
        for a,b in zip(inds,inds[1:]):
            if a==b:continue
            d=max(.64,np.linalg.norm(xy[a]-xy[b]))
            scale=(8 if r[1]>9 else 12.4)/d
            constrain([a,b],[-scale,scale])
            neighbors[a].add(b);neighbors[b].add(a)
    for a,pair in neighbors.items():
        if len(pair)!=2:continue
        b,c=pair
        l=99/max(1,np.linalg.norm(xy[b]-xy[a]))
        m=99/max(1,np.linalg.norm(xy[c]-xy[a]))
        constrain([b,a,c],[l,-l-m,m])
    C=coo_matrix((values,(i,j)),shape=(i[-1]+1,len(xy))).tocsr()
    penalty=C.T@C
    w=np.ones(len(h))
    for step in range(6):
        y=spsolve(penalty+diags(w),w*h)
        w=1/(1+((h-y)/1.32)**2)
        w[(h<.11)&(y>h+.54)]=.003
    deck=[];ramps=0
    for fid,k,width,n,flags,speed,name,pts in ways:
        profile=y[pts]
        ramp=not flags&2
        if ramp:
            if profile[0]<g[pts[0]]+.48:continue
            count=len(pts)
            for t in range(1,len(pts)):
                if profile[t]-g[pts[t]]<.28:
                    count=t+1;break
            pts=pts[:count];profile=profile[:count]
            ramps+=1
        points=np.column_stack([xy[pts]*20,profile*100]).round().astype(int)
        deck.append([fid,k,width,n,flags,speed,name,points.flatten().tolist()])
        if name=='Newton Road' or (k<=2 and -4000<xy[pts[0],1]<-1800 and abs(xy[pts[0],0])<1000):
            print(name, fid,'deck' if not ramp else 'ramp',xy[pts[0]],xy[pts[-1]],np.round(profile[::1+len(profile)//5],1))
    print('rendered',len(deck),'of which',ramps,'approaches')
    return deck

def main(root):
    temp=root/'deck-profiles.gz'
    if not temp.exists():
        data=survey(root,sparse_points(root))
        store(gzip.compress(pack(data)),temp)
    else:data=json.loads(gzip.decompress(temp.read_bytes()))
    a=fit(data)
    save_data(DEST,'bridges',gzip.compress(pack(a),compresslevel=9,mtime=0))
if __name__=='__main__':main(Path(sys.argv[1]))
