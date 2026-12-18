"""Vertical constraints where the survey measures streets over the CRL.

These are approximate rails on the mapped centre-lines. The Britomart
datum and shallow station gradients follow the published AT long sections
(technicalconceptdesignreportappendixa.pdf, sheets 1–4), re-stationed on
the built alignment. The two through platforms at Maungawhau replace
the Newton stop in that early report. At Karanga-a-Hape the measured
65 m ridge and CRL's 33 m depth constrain the platform elevation.
The rail renderer adds 328 mm above the stored sleeper datum.
"""
import numpy as np


def length(points):
    return np.r_[0.,np.cumsum(np.linalg.norm(np.diff(points,axis=0),axis=1))]


def ramp(s,run,y0,y1,start_slope,end_slope,left,right):
    """Two parabolic vertical curves connected by a constant grade."""
    mid=(y1-y0-.5*(left*start_slope+right*end_slope))/(run-.5*(left+right))
    l=np.minimum(left,np.maximum(s,0.))
    r=np.maximum(0.,s-run+right)
    return y0+start_slope*l+(mid-start_slope)*l*l/(2*left)+mid*np.maximum(0.,s-left)+(end_slope-mid)*r*r/(2*right)


def city_rail_link(routes,xy,raw,weight):
    path={k:ids for k,ids,_ in routes}
    def tie(ids,values,strength=7.):
        raw[ids]=values
        weight[ids]=strength

    # East of the CPO, the four station tracks share one slab and the
    # throat drops under the paved plaza. The climb out past the ferry
    # terminal ends at the opening beside Quay Park.
    for uid,ids,mask in routes:
        if not mask&2:continue
        x,z=xy[ids].mean(axis=0)
        if not (1628<x<2330 and -1364<z< -1090):continue
        # The existing portal survey is about 2.5 m below NZVD2016.
        s=(xy[ids,0]-1998.)*.944+(xy[ids,1]+1219.)*.33
        tie(ids,ramp(np.maximum(0.,s+21.),336.,-7.828,-2.521,0.,.023,116.,64.))
    for legs in [(445431017,1133767919,445431018,261493934),
                 (-261493937,-1133767920,-445431019,-825530313)]:
        ids=[]
        for k in legs:
            way=path[abs(k)][::1 if k>0 else -1]
            if ids and ids[-1]!=way[0]:raise ValueError('Disconnected City Rail Link')
            ids.extend(way[1:] if ids else way)
        p=xy[ids]
        distance=length(p)
        te,ka=[distance[np.argmin(np.abs(p[:,1]-z))] for z in [-776.,140.]]
        # Each line has a slightly different length around the outside of
        # bends. Use platform centres to keep opposite edges at one level.
        anchors=[(0.,-7.828,0.),(111.,-7.828,0.),
                 (te-95.,8.607,.00465),(te+95.,9.4905,.00465),
                 (ka-88.,30.187,.008),(ka+88.,31.595,.008),
                 (distance[-1]-36.,61.274,-.002),(distance[-1],61.202,-.002)]
        y=np.full(len(p),np.nan)
        for ((a,lo,k),(b,hi,q)),(l,r) in zip(zip(anchors,anchors[1:]),
                [(1.,1.),(98.,81.),(1.,1.),(101.,83.),(1.,1.),(68.,75.),(1.,1.)]):
            mask=(distance>=a)&(distance<=b)
            y[mask]=ramp(distance[mask]-a,b-a,lo,hi,k,q,l,r)
        if not np.isfinite(y).all():raise ValueError('Incomplete City Rail Link grade')
        tie(ids,y)
    # The two eastern spurs leave the grade-separated junction at
    # different heights. Pin their common ends before smoothing.
    for uid,target in [(825530316,65.56),(-314221906,58.17)]:
        ids=path[abs(uid)][::1 if uid>0 else -1]
        d=length(xy[ids])
        tie(ids,ramp(d,d[-1],raw[ids[0]],target,.032,.018,40.,65.))
    # Central platform and entry trench at Maungawhau. DTM returns on
    # temporary works extend through part of the station.
    for uid in [261493932,261493933,1562749324]:
        ids=path[uid]
        tie(ids,61.202+.002*(800.-xy[ids,0])/.90,3.)


def interchanges(routes,xy,raw,weight):
    # The Newmarket concourse and canopy interrupt ground returns.
    # Interpolate through the obstruction from the clear approaches
    # instead of following the concourse deck up then back down.
    u,v=((xy-[2560.95,1434.37])@np.array([[-.22146,-.97517],[.97517,-.22146]])).T
    k=(u>=-117)&(u<=126)&(v>=-21)&(v<=7.6)
    raw[k]=np.interp(u[k],[-117,-95,-62,-20,0,86,107,126],
                     [52.105,52.192,52.249,52.297,52.314,52.379,52.396,52.437])
    weight[k]=4.
    # The third main through Middlemore postdates this DTM's railway
    # formation. Use the adjacent main as the local level reference.
    for uid,ids,_ in routes:
        if uid!=1178755055:continue
        ids=np.asarray(ids)
        d=(xy[ids]-[7725.12,11945.65])@[.44491,.89557]
        use=(d>-170)&(d<179)
        raw[ids[use]]=np.interp(d[use],[-171,-136,-82,-41,-10,26,65,94,132,179],
                                [10.01,9.85,9.72,9.64,9.646,9.719,9.747,9.588,9.514,9.471])
        weight[ids[use]]=4.

