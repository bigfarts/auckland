"""Construct bounded-speed stopping curves and realistic station dwells.

Feed stop_times are minute-resolution estimates with zero dwell, so they
cannot directly animate a passenger service. First construct a coast/brake
envelope on the actual alignment. Then fit seconds between neighbouring
published calls without negative dwell or a teleport to meet a timestamp.
All timings, accelerations and switch speed choices are for visual use.
"""
import math
import numpy as np
from rail_align import CROSSOVER, SERVICE, TUNNEL, BORDER

def speed_profile(path,regional=False,enter=False,leave=False):
    """Centimetres/second at equal-distance knots for a fastest run.
    Runtime stretches the curve to the published inter-stop duration."""
    xy=np.array([e.a[:2] for e in path]+[path[-1].b[:2]])
    d=np.r_[0,np.cumsum([e.length for e in path])]
    count=max(12,round(d[-1]/16))
    step=d[-1]/count
    chain=np.linspace(0,d[-1],count+1)
    # Broad support removes small survey kinks. On a sharp bend, the
    # transverse acceleration envelope limits the speed below line speed.
    x=np.interp(chain,d,xy[:,0])
    z=np.interp(chain,d,xy[:,1])
    tx=np.gradient(x);tz=np.gradient(z)
    curve=np.abs(tx*np.gradient(tz)-tz*np.gradient(tx))
    radii=(tx**2+tz**2)**1.5/np.maximum(curve,.001)
    ceiling=np.sqrt(np.maximum(40,1.42*radii))
    for j,e in enumerate(path):
        speed=e.speed or (45 if e.mask&SERVICE else 80 if e.mask&TUNNEL else 99)
        if e.mask&CROSSOVER:speed=min(speed,40)
        # A service can chain through the new through platforms at
        # Waitematā. Older OSM speeds there still describe a dead end.
        if speed<25 and not e.mask&SERVICE:speed=25
        # The last 326 m of Te Huia's inbound run are a separate yard
        # road. A slow final approach spends the terminal allowance here
        # after clearing the Eastern main for the next urban service.
        if regional and e.way==37021676 and path[-1].way==e.way:speed=min(speed,7.0)
        speed=min(speed,100 if regional else 110)
        a=math.floor(d[j]/step);b=math.ceil(d[j+1]/step)
        ceiling[a:b+1]=np.minimum(ceiling[a:b+1],speed/3.6)
    # Power-limited above the initial constant-tractive-force region.
    # At the regional border Te Huia remains in motion towards Waikato.
    accel,power,brake=(.51,5.18,.643) if regional else (1.076,10.88,.954)
    if not enter:ceiling[0]=0.
    if not leave:ceiling[-1]=0.
    for j in range(count):
        v=ceiling[j]
        limit=min(accel,power/max(.01,v))
        ceiling[j+1]=min(ceiling[j+1],math.sqrt(v*v+2*limit*step))
    for j in reversed(range(count)):
        v=ceiling[j+1]
        ceiling[j]=min(ceiling[j],math.sqrt(v*v+2*brake*step))
    # Round speed changes over several neighbouring samples in energy
    # space. Retain the launch and stopping slopes at the endpoints.
    square=ceiling**2
    for _ in range(4):
        square[1:-1]=np.minimum(square[1:-1],.23*(square[:-2]+square[2:])+.54*square[1:-1])
    velocity=np.rint(np.sqrt(square)*100).astype(int)
    seconds=float((200*step/(velocity[:-1]+velocity[1:])).sum())
    return velocity.tolist(),seconds

def increasing(values):
    """Least-squares isotonic regression for offset from earliest arrival."""
    groups=[]
    for i,value in enumerate(values):
        groups.append([i,i,value])
        while len(groups)>1 and groups[-2][2]>groups[-1][2]:
            b,c,right=groups.pop()
            a,_,left=groups.pop()
            groups.append([a,c,(left*(b-a)+right*(c-b+1))/(c-a+1)])
    return [round(x) for a,b,x in groups for _ in range(a,b+1)]

def fit(codes,calls,minimum,regional=False):
    """Approach times are stored as published departure, adjusted
    departure, and seconds with brakes held. Terminal layovers are linked
    later against the other active departures of the selected day."""
    n=len(codes)
    dwell=[0 if code in BORDER else 30 if regional or code.startswith('900') else 18 for code in codes]
    dwell[-1]=0
    early=[0]
    for j,t in enumerate(minimum):
        early.append(early[-1]+math.ceil(t)+dwell[j+1])
    offset=increasing([p-e for p,e in zip(calls,early)])
    fitted=[e+o for e,o in zip(early,offset)]
    for j in range(1,n-1):
        rest=fitted[j]-fitted[j-1]-math.ceil(minimum[j-1])-dwell[j]
        desired=70 if regional else 49 if codes[j].startswith('900') else 34 if codes[j] in ('9100','9103','9104','9291','9292') else 28
        dwell[j]+=min(desired-dwell[j],round(rest*.495))
    dwell[0]=0 if codes[0] in BORDER else 35
    return fitted,dwell
