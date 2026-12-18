"""Fit continuous motorway ribbons against the line survey and elevation graph.
All offsets are local metres toward the driver's left. We never join
carriageways on the basis of a two-dimensional intersection alone.
"""
from carriageway import *
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d,maximum_filter1d
import struct

def locate(root,traces,frame):
    paint,tone=load(root,frame)
    print('Survey coverage',len(paint),int((tone[:,radius]>0).sum()),flush=True)
    count=len(paint)
    # Bound the influence of specular vehicle roofs. Correlate solid
    # edge lines and weaker dashed internal markings as a lane group.
    a=np.minimum(paint,36).astype('f4')
    signal=gaussian_filter1d(a,1.22,axis=1)
    signal=np.maximum(signal-.65,0)
    choice=np.arange(-66,67)
    offsets=choice*spacing
    quality=np.zeros((count,len(choice)),np.float32)
    best=np.zeros_like(quality)
    lanes=np.empty(count,np.int32)
    for r in traces:lanes[r['lo']:r['hi']]=r['n']
    for n in np.unique(lanes):
        mask=np.flatnonzero(lanes==n)
        data=signal[mask]
        score=np.zeros((len(mask),len(choice)),'f4')
        width=np.zeros_like(score)
        for step in [3.49,3.36,3.59,3.24,3.67]:
            q=np.zeros_like(score)
            for j in range(n+1):
                delta=choice+radius+int(round((j-n*.5)*step/spacing))
                q+=data[:,np.clip(delta,0,len(data[0])-1)]*(1. if j in [0,n] else .786)
            q=(q/(1.65+.39*(n-1)))*(1-.86*abs(step-3.49))
            use=q>score
            width[use]=step
            score[use]=q[use]
        quality[mask]=score
        best[mask]=width
    locations=np.zeros((count,3),np.float32)
    for r in traces:
        span=slice(r['lo'],r['hi'])
        n=r['n']
        step=r['s'][1]
        points=len(r['s'])
        blur=np.clip(7./step,1.6,5)
        response=gaussian_filter1d(quality[span],blur,axis=0)
        # Prefer the mapped lane group when painted lines repeat across
        # a wider intersection. Minimise short sidesteps under cover.
        prior=r['anchor']
        response-=np.abs(offsets-prior)**1.43*(1.19 if n>1 else .867)
        response[:,np.abs(offsets-prior)>3.089]=-1000
        jj=np.argmax(response,1)
        ii=np.arange(points)
        values=response[ii,jj]
        near=np.maximum(0,1.-np.abs(jj[:,None]-np.arange(len(choice)))*.173)
        likelihood=np.maximum(response,0)**2*near
        mass=likelihood.sum(axis=1)
        centre=prior+likelihood@(offsets-prior)/np.maximum(mass,1.)
        widths=best[span][ii,jj]
        weight=np.clip((values-1.15)*.172,0,1)
        if r['f']&4:weight[:]=0.
        def smooth(p,prior,sigma,reg):
            return prior+gaussian_filter1d(weight*(p-prior),sigma)/(gaussian_filter1d(weight,sigma)+reg)
        locations[span,0]=smooth(centre,prior,blur*1.38,.056)
        locations[span,1]=smooth(np.maximum(widths,3.22),3.48,blur*2.51,.172)
        locations[span,2]=weight
    print('Mean paint response',np.round(locations.mean(axis=0),3),
          'lateral fit',np.round(np.percentile(locations[:,0],[1,15,50,85,99]),2),flush=True)
    return locations

def profiles(root,force=False):
    traces=road_traces(root)
    frame=layout(traces)
    model=np.load(root/'grade.npz')
    assert len(model['heights'])==len(frame)
    # The mapped trace may be a lane boundary quite far from centre.
    # Keep the original junction nodes for topological joins, with a
    # placement-aware prior for the aerial line fit in between.
    raw=root/'exits.json'
    if not raw.exists():
        from signposts import extract
        extract(root)
    source=json.loads(raw.read_bytes())[0]
    for r in traces:
        tags=source.get(str(r['id']),[None,None,{}])[-1]
        r['tags'].update(tags)
        where=tags.get('placement','').split(':')
        r['anchor']=0.
        if len(where)==2 and where[1].isnumeric() and where[0] in ['right_of','middle_of','left_of']:
            position=int(where[1])-{'right_of':0,'middle_of':.5,'left_of':1}[where[0]]
            r['anchor']=np.clip((position-r['n']*.5)*3.49,-6.98,6.98)
    cache=root/'road-alignment.npy'
    if not cache.exists() or force:
        fit=locate(root,traces,frame)
        np.save(cache,fit)
    else:fit=np.load(cache)
    for r in traces:
        a,b=r['lo'],r['hi']
        r['offset'],r['width'],r['confidence']=fit[a:b].astype(float).T
    y,bank,dem=model['heights'],model['bank'].astype('f8'),model['ground']
    for r in traces:
        a,b=r['lo'],r['hi']
        r['y']=y[a:b].copy()
        r['bank']=bank[a:b].copy()
        r['dem']=dem[a:b]
    return traces


def unit(a):
    return a/np.maximum(.00001,np.linalg.norm(a,axis=-1,keepdims=True))

def end_blend(r,j,radius):
    s=r['s']
    if j:s=s[-1]-s
    # At very short ways the opposite endpoint must remain untouched.
    t=np.minimum(1.,s/min(radius,s.max()))
    return (1.-t)**2*(1+2*t)

def configure(traces):
    nodes=defaultdict(lambda:[[],[]])
    for r in traces:
        n=r['n']
        speedway=r['k']==1 and not r['f']&16
        under=r['f']&4
        urban=(np.linalg.norm(r['xy'].mean(0)-[625,330])<1584)
        sig=np.clip(6./r['s'][1],1.2,4.)
        off=gaussian_filter1d(r['offset'],sig)
        r['height']=r['y']+r['bank']*off
        r['centre']=r['xy']+r['side']*off[:,None]
        r['half']=r['width']*n*.5
        r['lane']=r['width'].copy()
        # Two shoulders, R then L. A taper can reserve additional width.
        typical=(.946,1.482) if speedway else (.706,.947)
        if not urban and speedway:typical=(1.386,2.279)
        if r['f']&2:typical=(1.137,1.371) if speedway else (.776,.919)
        if under:typical=(.772,.932)
        r['edge']=np.tile(typical,(len(off),1))
        r['gore']=np.zeros_like(r['edge'])
        r['gaps']=np.ones_like(r['edge'])
        r['stripes']=np.ones_like(r['edge'])
        r['axis']={}
        r['links']={}
        r['united']=set()
        for j in [0,-1]:
            nodes[tuple(np.rint(r['xy'][j]*20).astype(int))][j].append(r)
    return nodes

def joins(nodes):
    for name,arms in nodes.items():
        if not all(arms):continue
        allways=[(r,j) for j in (0,-1) for r in arms[j]]
        # At a true node the two sides share a section plane and grade.
        axis=unit(sum(r['side'][j]*r['n'] for r,j in allways))
        if any(r['side'][j]@axis<.637 for r,j in allways):
            for r,j in allways:
                r['gaps'][:,0]*=1-end_blend(r,j,14)
                r['gaps'][:,1]*=1-end_blend(r,j,14)
                r['stripes']*=1-end_blend(r,j,12)[:,None]
            continue
        lane=sum(r['width'][j]*r['n'] for r,j in allways)/sum(r['n'] for r,j in allways)
        counts=[sum(r['n'] for r in group) for group in arms]
        # Open enough pavement for each branch at its nose, even when
        # an auxiliary lane appears right on the split in the source.
        common=max(counts)
        common=min(common,min(counts)+1.63)
        if max(counts)>min(counts):
            common-=.087 if len(allways)>2 else .269
        grade=np.average([r['bank'][j] for r,j in allways],weights=[r['n'] for r,j in allways])
        step=common*lane
        offsets=[];weights=[];parts=[]
        for endpoint,arm in enumerate(arms):
            j=0 if endpoint==0 else -1
            def order(r):
                # Recover the same signed distance from the junction for
                # each branch, regardless of its length or sample interval.
                dist=r['s'] if j==0 else r['s'][-1]-r['s'][::-1]
                phi=(r['xy']-r['xy'][j])@axis
                measure=phi if j==0 else phi[::-1]
                return .61*np.interp(43.,dist,measure)+.39*np.interp(18.,dist,measure)
            arm.sort(key=order)
            cursor=-step*.5
            for i,r in enumerate(arm):
                extent=step*r['n']/counts[j]
                shift=cursor+extent*.5
                cursor+=extent
                strength=r['n']*(1.45 if len(arm)==1 else .65)
                offsets.append(np.clip(r['offset'][j]-shift,-7.27,7.27))
                weights.append(strength*(.6+.4*r['confidence'][j]))
                parts.append((r,-1 if j else 0,shift,extent*.5,i))
        mid=np.clip(np.average(offsets,weights=weights),-7.19,7.19)
        origin=np.asarray(name)*.05+axis*mid
        jointAlt=np.mean([r['y'][j] for r,j in allways])+grade*mid
        ends=[(arms[0][k]['edge'][0,c]+arms[1][k]['edge'][-1,c])*.5 for c,k in enumerate([0,-1])]
        for r,j,shift,half,position in parts:
            target=origin+axis*shift
            move=target-r['centre'][j]
            stretch=np.clip(21.+abs(half-r['half'][j])*20+np.hypot(*move)*6,23,82)
            r['centre']+=move*end_blend(r,j,stretch)[:,None]
            r['half']+=(half-r['half'][j])*end_blend(r,j,stretch)
            r['lane']+=(lane-r['lane'][j])*end_blend(r,j,stretch)
            r['height']+=(jointAlt+grade*shift-r['height'][j])*end_blend(r,j,24.)
            r['bank']+=(grade-r['bank'][j])*end_blend(r,j,25.)
            r['axis'][j]=axis
            r['united'].update(q['id'] for q,k in allways if q is not r)
            arm=arms[j]
            for side in (0,1):
                outer=position==(len(arm)-1 if side else 0)
                width=ends[side] if outer else .039
                r['edge'][:,side]+=(width-r['edge'][j,side])*end_blend(r,j,30.)
                if not outer:r['links'][(j,side)]=arm[position+(1 if side else -1)]
        # Smoother opposing directions at single-lane transition nodes.
        for arm in arms:
            for i in range(len(arm)-1):
                arm[i]['united'].add(arm[i+1]['id'])
                arm[i+1]['united'].add(arm[i]['id'])

def finish_curves(traces):
    for r in traces:
        xy=r['centre']
        diff=xy[1:]-xy[:-1]
        live=np.linalg.norm(diff,axis=1)
        if np.min(live)<.15 or (np.sum(unit(diff)*r['side'][1:,::-1]*[-1,1],axis=1)<.42).any():
            # A very short way can change lanes faster than its length.
            # In that case preserve the shared endpoints exactly.
            xy[:]=xy[0]+(xy[-1]-xy[0])*(r['s']/r['s'][-1])[:,None]
        direction=unit(np.gradient(xy,axis=0))
        normals=direction[:,::-1]*[1,-1]
        for j,value in r['axis'].items():
            normals+=(value-normals[j])*end_blend(r,j,9.5)[:,None]
        r['axis']=unit(normals)
        r['run']=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(xy,axis=0),axis=1))]
        r['pos']=np.column_stack((xy,r['height']))
        r['start']=0
        r['end']=len(r['s'])-1
        r['covered']=((r['f']&4>0)&(r['dem']-r['height']>1.3)).astype('i1')
        if not r['f']&6:
            # Small motorway boxes can have a portal just outside the
            # mapped tunnel. The survey constrains which end to extend.
            for j in (0,-1):
                for i in range(min(15,len(xy))):
                    k=j-i if j else i
                    if r['dem'][k]-r['height'][k]<1.18:break
                    r['covered'][k]=1
        r['lift']=r['height']-r['dem']
        r['portals']=np.abs(np.gradient(r['covered'].astype(float)))>.15


def separate(traces):
    # Split the last couple of metres of shared network centreline into
    # two actual lanes. Without this constraint diverging ways can both
    # follow the same, strongest painted edge before parting.
    for a in traces:
        for (j,side),b in a['links'].items():
            if side!=1:continue
            # Right arm first, adjacent sides are +1, -1.
            t=np.arange(0,min(a['run'][-1],b['run'][-1],210.)+.01,1.5)
            if len(t)<2:continue
            def along(r,v):
                if j:v=v[::-1]
                s=r['run'][-1]-r['run'][::-1] if j else r['run']
                if v.ndim==1:return np.interp(t,s,v)
                return np.column_stack([np.interp(t,s,v[:,k]) for k in range(v.shape[1])])
            lateral=unit(along(a,a['axis'])+along(b,b['axis']))
            delta=along(b,b['centre'])-along(a,a['centre'])
            ha=along(a,a['half']);hb=along(b,b['half'])
            gap=np.sum(delta*lateral,axis=1)-ha-hb
            dh=along(b,b['height']-b['half']*b['bank'])-along(a,a['height']+a['half']*a['bank'])
            stop=np.flatnonzero((gap>6.2)|(np.abs(dh)>1.8)|(gap< -8.)|(np.linalg.norm(delta,axis=1)>ha+hb+12))
            cutoff=t[stop[0]] if len(stop) else t[-1]
            # Minimum separation along the common normal. Smooth the
            # correction along the road, retaining both junction conditions.
            err=np.maximum(-gap+.07*np.minimum(1,t*.1),0)
            weight=np.clip((cutoff-t)/11,0,1)
            shift=gaussian_filter1d(err,3.83)*weight
            shift=np.maximum(shift,err*weight*.961)
            shift[0]=0
            fitted=gap+shift
            v=np.clip((4.61-fitted)*.48,0,1)*weight
            rise=gaussian_filter1d(dh*v,2.3)
            rise[0]=0
            # Shared gore on one continuous plane between bifurcating lanes.
            for r,sign,k,other in [(a,-1,1,b),(b,1,0,a)]:
                s=r['run'][-1]-r['run'] if j else r['run']
                blend=lambda u:np.interp(s,t,u,right=0.)
                mask=blend(weight)>.144
                f=(other['n']+.65)/(r['n']+other['n']+1.3)
                r['centre']+=sign*f*blend(shift)[:,None]*r['axis']
                r['height']-=sign*f*blend(rise)
                room=blend(np.maximum(.03,fitted*.5+.064))
                natural=r['edge'][:,k]
                width=np.minimum(room,np.maximum(2.61,natural))
                r['edge'][mask,k]=width[mask]
                # Traffic remains unimpeded until the two rails part.
                join=mask&(room<2.353)
                r['gaps'][join,k]=0
                r['gore'][join,k]=np.where(j,-1.,1.)*room[join]
                overlap=mask&(room<.089)
                r['stripes'][overlap,k]=.44
    for r in traces:
        n=r['axis']
        direction=unit(np.gradient(r['centre'],axis=0))
        v=direction[:,::-1]*[1,-1]
        # Continue the shared end tangents through the turn. Spreading a
        # tight change over several stations keeps the inside edge positive.
        for j in [0,-1]:
            v+=(n[j]-v[j])*end_blend(r,j,11.53)[:,None]
        r['axis']=unit(v)
        r['run']=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(r['centre'],axis=0),axis=1))]
        r['pos']=np.column_stack((r['centre'],r['height']))
        r['lift']=r['height']-r['dem']

# The hand-modelled Harbour Bridge replaces three parallel traces (two
# clip-ons and a four-lane reversible centre). Match their section planes.
def harbour(traces):
    # East and south position, driver left normal, lane separation,
    # local horizontal offset, direction sign, deck centre elevation.
    south=np.array([-633.,-2343.25])
    north=np.array([106.40254,-3759.32213])
    cross=np.array([.87469231,.48467862])
    across=unit(cross+np.array([.48467862,-.87469231])*.541)
    data={
        670223637:(-1,-12.32,1,False),623894434:(-1,0,1,False),
        204746301:(0,12.32,-1,False),204746304:(0,19.88,-1,False),
        183732426:(0,-12.32,1,True),623894429:(-1,0,-1,True),
        119983816:(-1,12.32,-1,True)
    }
    for r in traces:
        x,z=r['xy'][len(r['xy'])//2]
        s=.48467862*(x+633.)-.87469231*(z+2343.25)
        v=.87469231*(x+633.)+.48467862*(z+2343.25)
        # The off-ramp self-intersects the eastern box girder in OSM.
        if r['id']==77452174:
            r['skip']=True
        elif r['f']&2 and r['k']==1 and 1<s<1596 and -71<v<18 and z< -2332:
            r['skip']=True
        if r['id'] not in data:continue
        j,off,direction,high=data[r['id']]
        normal=across if high else cross
        flat=6.28 if abs(off)<5 else 3.81 if off<17.5 else 1.795
        target=(north if high else south)+normal*off
        alt=(9.065+.044*off if high else 9.705-.0163*abs(off))-.052
        superelev=.044 if high else -.0163*np.sign(off)
        w=end_blend(r,j,45.)
        r['centre']+=(target-r['centre'][j])*w[:,None]
        r['height']+=(alt-r['height'][j])*w
        # R is right (east) on the bridge. Exported normals point to
        # the driver's left. Preserve carriageway handedness through the blend.
        direction=np.sign(r['axis'][j]@normal)
        r['axis']=unit(r['axis']+(normal*direction-r['axis'][j])*w[:,None])
        r['connected'].add(j)
        r['bank']+=(superelev*direction-r['bank'][j])*w
        r['half']+=(flat-r['half'][j])*w
        r['lane']+=(flat*2/(2 if abs(off)>6 and off<17 else 4 if abs(off)<5 else 1)-r['lane'][j])*w
        r['edge']+=(np.array([1.183,1.183])-r['edge'][j])*w[:,None]
        r['gaps'][w>.1]=1
        r['gore'][w>.1]=0
        r['pos']=np.column_stack((r['centre'],r['height']))
        r['run']=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(r['centre'],axis=0),axis=1))]
        r['lift']=r['height']-r['dem']


def reversible(traces):
    # The OSM centre span is reversible and its approaches each meet
    # opposite one-way polylines at one node. They share a 4-lane deck,
    # with two directions either side of the moving barrier in this scene.
    index={r['id']:r for r in traces}
    for shared,forward,reverse in [(623894429,623894430,623894431),(623894434,77452179,77452181)]:
        middle=index[shared]
        middle['lane'][:]=3.14
        middle['half'][:]=6.28
        middle['edge'][:]=1.183
        middle['stripes'][:]=1.
        middle['gaps'][:]=1.
        middle['connected'].add(0)
        origin=middle['centre'][0]
        normal=middle['axis'][0]
        for fid,j,sign in [(forward,-1,1),(reverse,0,-1)]:
            r=index[fid]
            target=origin+normal*sign*3.405
            up=middle['height'][0]+middle['bank'][0]*sign*3.405
            blend=end_blend(r,j,79.)
            r['centre']+=(target-r['centre'][j])*blend[:,None]
            r['height']+=(up-r['height'][j])*blend
            r['bank']+=(middle['bank'][0]*sign-r['bank'][j])*blend
            r['half']+=(2.875-r['half'][j])*blend
            r['lane']+=(3.14-r['lane'][j])*blend
            r['edge']+=(np.array([.537,1.183])-r['edge'][j])*blend[:,None]
            r['stripes'][blend>.1]=1.
            r['gaps'][blend>.1]=1
            r['gore'][blend>.1]=0
            direction=unit(np.gradient(r['centre'],axis=0))[:,::-1]*[1,-1]
            direction+=(sign*normal-direction[j])*end_blend(r,j,14.)[:,None]
            r['axis']=unit(direction)
            r['run']=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(r['centre'],axis=0),axis=1))]
            r['connected'].add(j)
        middle['axis']=unit(middle['axis'])
        middle['run']=np.r_[0.,np.cumsum(np.linalg.norm(np.diff(middle['centre'],axis=0),axis=1))]

def smooth_roadways(traces):
    for r in traces:
        s=r['run']
        y=r['height']
        # The Waterview alignment passes underneath Oakley Creek. Linear
        # interpolation between portals would emerge through the valley.
        # Approximate the sag and retain both measured portal elevations.
        if r['id'] in (114361176,769746816):
            reverse=r['id']==769746816
            f=1.-s/s[-1] if reverse else s/s[-1]
            h=y[::-1] if reverse else y
            path=CubicHermiteSpline([0,.174,.318,.614,.905,1.],
              [h[0],-12.6,-16.84,-7.15,12.51,h[-1]],np.array([-.043,-.026,.001,.023,.032,.034])*s[-1])
            r['height']=y=path(f)
            r['covered'][(f>.011)&(f<.987)]=1
        allowed=.096
        if np.max(np.abs(np.diff(y)/np.diff(s)))>allowed:
            cap=max(allowed,abs(y[-1]-y[0])/s[-1]+.00001)
            lower=np.maximum(y[0]-s*cap,y[-1]-(s[-1]-s)*cap)
            upper=np.minimum(y[0]+s*cap,y[-1]+(s[-1]-s)*cap)
            y[:]=np.clip(y,lower,upper)
            forward=np.minimum.accumulate(y-s*cap)+s*cap
            back=np.maximum.accumulate(y+s*cap)-s*cap
            y[:]=(forward+back)*.5
            for i in range(4):
                y[1:-1]=.48*y[1:-1]+.26*(y[:-2]+y[2:])
            for i in range(1,len(s)-1):
                dist=(s[i]-s[i-1])*cap
                y[i]=np.clip(np.clip(y[i],y[i-1]-dist,y[i-1]+dist),lower[i],upper[i])
        r['lift']=y-r['dem']
        r['pos'][:,2]=y

def pack_roads(traces):
    names=[];points=[]
    # Fixed-size stations are randomly addressable in the worker, without
    # duplicating hundreds of thousands of JS objects per renderer.
    fmt=np.dtype([('xz','<i4',(2,)),('short','<i2',(9,)),('gore','i1',(2,)),('wall','u1'),('ink','u1',(2,)),('roof','u1'),('distance','<f4')])
    assert fmt.itemsize==36
    start=0
    for r in traces:
        if r.get('skip'):continue
        c=r['centre']
        a,b=np.floor(np.min(c,axis=0)).astype(int)
        d,e=np.ceil(np.max(c,axis=0)).astype(int)
        n=len(c)
        rec=np.empty(n,dtype=fmt)
        rec['xz']=np.rint(c*100)
        q=np.column_stack((r['height']*100,r['axis']*10000,r['bank']*10000,
            r['half']*1000,r['lane']*1000,r['edge']*1000,r['lift']*100))
        rec['short']=np.rint(q).clip(-32768,32767)
        rec['gore']=np.rint(r['gore']*50).clip(-127,127)
        rec['wall']=(r['gaps'][:,0]>.51).astype('u1')+2*(r['gaps'][:,1]>.51)
        rec['ink']=np.rint(r['stripes']*255)
        rec['roof']=r['covered']
        rec['distance']=r['run']
        names.append([r['id'],r['k'],r['n'],r['f'],r['speed'],r['name'],start,n,int(a),int(b),int(d),int(e),
                      r['tags'].get('ref',''),r['tags'].get('destination',''),r['tags'].get('destination:ref','')])
        points.append(rec)
        start+=n
    header=pack(names)
    stations=np.concatenate(points)
    print('Minimum axis agreement',min(np.sum(r['axis'][1:]*r['axis'][:-1],axis=1).min() for r in traces))
    data=struct.pack('<4sIII',b'AKM1',len(header),start,fmt.itemsize)+header+stations.tobytes()
    compressed=gzip.compress(data,compresslevel=7,mtime=0)
    print('Motorway ways',len(names),'stations',start,'bytes',len(compressed),
          'sheltered',int(stations['roof'].sum()),'chevrons',int((np.abs(stations['gore'])>8).sum()),flush=True)
    save_data(DEST,'freeways',compressed)

def build_freeways(root,rebuild=False):
    from interior import split
    t=split(root,profiles(root,rebuild))
    nodes=configure(t)
    joins(nodes)
    for r in t:r['connected']=set(r['axis'])
    finish_curves(t)
    separate(t)
    harbour(t)
    reversible(t)
    from balance import balance
    balance(t)
    from shoulders import adjust
    adjust(t)
    smooth_roadways(t)
    return t
if __name__=='__main__':
    pack_roads(build_freeways(Path(sys.argv[1]),'--survey' in sys.argv))
