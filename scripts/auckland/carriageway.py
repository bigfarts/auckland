"""Metric centreline stations for Auckland's divided roads & ramps.

Sample transverse profiles of the aerial survey over the mapped network.
The intermediate cache contains line likelihood and road colour, not the
actual imagery. Inputs remain reproducible on the same LINZ collections.
"""
from pack import *
from roadbed import widths
from source import RGB,raster
from concurrent.futures import ThreadPoolExecutor,as_completed
from collections import defaultdict, Counter
from scipy.interpolate import CubicHermiteSpline
from scipy.ndimage import gaussian_filter1d

def network(root):
    path=root/'highway-cache.gz'
    if not path.exists():
        road=widths(root)
        rows=[[ident,coords,tags] for ident,coords,tags in lines(root/'ways.gz')
              if ident in road and tags.get('highway','').startswith(('motorway','trunk'))]
        store(gzip.compress(pack(rows)),path)
    return json.loads(gzip.decompress(path.read_bytes()))

def road_traces(root,spacing=3.125):
    road=widths(root)
    traces=[]
    for fid,p,tags in network(root):
        desc=route(tags,p,True)
        if desc is None:continue
        k,w,lanes,flags,speed,name=desc
        w,flags=road[fid]
        # A single full-width, two-way country highway stays in the
        # joined road masks. Keep its bridges as separate walking levels.
        if k==2 and not flags&1:continue
        pts=np.array(p,dtype='f8')-[E,N]
        pts[:,1]*=-1
        if flags&8192:pts=pts[::-1].copy()
        dist=np.hypot(*np.diff(pts,axis=0).T)
        live=np.r_[True,dist>.011]
        pts=pts[live]
        dist=dist[dist>.011]
        if len(pts)<2 or dist.sum()<.17:continue
        delta=np.diff(pts,axis=0)/dist[:,None]
        slopes=np.vstack((delta[:1],(delta[1:]+delta[:-1])*.5,delta[-1:]))
        t=np.r_[0,np.cumsum(dist)]
        curve=CubicHermiteSpline(t,pts,slopes)
        # Store every junction and quantise arc-length increments rather
        # than equal point counts on straights and short-radius turns.
        n=math.ceil(t[-1]/spacing)
        s=np.linspace(0,t[-1],n+1)
        xy=curve(s)
        tangent=curve(s,1)
        tangent/=np.maximum(np.linalg.norm(tangent,axis=1,keepdims=True),.001)
        direction=np.column_stack([tangent[:,1],-tangent[:,0]])
        traces.append(dict(id=fid,k=k,w=w*.01,n=lanes,f=flags,speed=speed,name=name,
                           s=s,xy=xy,side=direction,lane=tags.get('lanes',''),tags=tags))
    return traces

def layout(traces):
    sections=[]
    count=0
    for row in traces:
        sections.append(np.column_stack([row['xy'],row['side']]))
        row['lo']=count
        count+=len(row['xy'])
        row['hi']=count
    return np.vstack(sections).astype('f4')

def sheets(root,rows):
    index=catalog(root)
    choices=defaultdict(list)
    for n,(x,z,_,_) in enumerate(rows):
        for i,j in hashes((x+E,N-z,x+E,N-z),21):
            for src,code,a,c,w,h in index.get((i,j),[]):
                if src!='urban' or x<a-21 or x>=a+w+21 or z<c-21 or z>=c+h+21:continue
                choices[(code,a,c)].append(n)
    return [(key,np.unique(v)) for key,v in sorted(choices.items(),key=lambda x:x[0][1]**2+x[0][2]**2)]
radius=165
spacing=.1125
def survey(root,frame,entry):
    (code,a,c),ids=entry
    save=root/'lines'/(code+'.npz')
    if save.exists():return 0
    im,n,_,_=raster(RGB.format('0.075')+'/'+code+'.tiff',2,6200000)
    g=cv2.cvtColor(im[:3].transpose(1,2,0),cv2.COLOR_RGB2GRAY)
    # Thin longitudinal retroreflective paint, compared with the
    # neighbourhood in the same exposure. Keep a confidence value so
    # cars and road furniture can be rejected during line fitting.
    small=cv2.GaussianBlur(g,(3,3),.49)
    local=cv2.GaussianBlur(g,(13,13),2.324)
    prob=cv2.subtract(small,local)
    valid=(im[3]>60).astype('u1') if len(im)==4 else np.ones(g.shape,'u1')
    x,z,tx,tz=frame[ids].T
    offset=np.arange(-radius,radius+1,dtype='f4')*spacing
    u=(x[:,None]-a+tx[:,None]*offset)/.15-.5
    v=(z[:,None]-c+tz[:,None]*offset)/.15-.5
    # Integrate along the road to reduce noise from the coarse
    # aggregate surface and short shadows across a single white line.
    profiles=[]
    for shift in np.arange(-6,7,2,dtype='f4'):
        profiles.append(cv2.remap(prob,u+shift*tz[:,None],v-shift*tx[:,None],cv2.INTER_LINEAR))
    levels=np.stack(profiles).astype('f4')
    paint=np.rint(np.mean(levels,axis=0)*.68+np.partition(levels,2,axis=0)[2]*.32).astype('u1')
    tone=cv2.remap(local,u,v,cv2.INTER_LINEAR)
    good=cv2.remap(valid,u,v,cv2.INTER_NEAREST)
    tone*=good
    paint*=good
    save.parent.mkdir(parents=True,exist_ok=True)
    with save.with_suffix('.part').open('wb') as stream:
        np.savez_compressed(stream,ids=ids,paint=paint,tone=tone)
    save.with_suffix('.part').replace(save)
    return n

def load(root,frame):
    n=len(frame)
    profiles=np.zeros((n,2*radius+1),'u1')
    tone=np.zeros_like(profiles)
    for (code,x,z),ids in sheets(root,frame):
        path=root/'lines'/(code+'.npz')
        if not path.exists():continue
        with np.load(path) as page:
            assert np.array_equal(page['ids'],ids)
            profiles[ids]=np.maximum(profiles[ids],page['paint'])
            tone[ids]=np.maximum(tone[ids],page['tone'])
    return profiles,tone

def collect(root,workers,subset=None):
    segments=road_traces(root)
    frame=layout(segments)
    start=time.monotonic()
    jobs=sheets(root,frame)
    print('Roads',len(segments),'profiles',len(frame),'sheets',len(jobs),flush=True)
    total=failed=0
    with ThreadPoolExecutor(max_workers=workers) as pool:
        f={pool.submit(survey,root,frame,job):job[0][0] for job in jobs[:subset]}
        for i,k in enumerate(as_completed(f)):
            try:total+=k.result()
            except Exception as e:
                failed+=1
                print(f[k],e,flush=True)
                if failed>4:os._exit(1)
            if i<3 or i%40==0:
                print('Tile',i+1,f[k],round(total/1e6,1),'MB',round(time.monotonic()-start,1),'s',flush=True)
    print('Failures',failed)
    if failed:raise RuntimeError

if __name__=='__main__':
    collect(Path(sys.argv[1]),int(sys.argv[2]) if len(sys.argv)>2 else 2,int(sys.argv[3]) if len(sys.argv)>3 else None)
