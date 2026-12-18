"""Synthetic controls for scripts/auckland/architecture-overhead.py. No survey required."""
from importlib import import_module
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'/'auckland'))
s=import_module("architecture-overhead")
np,sh=s.np,s.sh
def box(x,z,u,v):return [round(i*10)for i in [x,z,x,v,u,v,u,z]]
def check(yaw,dx,dz):
    n=130
    z,x=np.mgrid[:n,:n]+.5
    a,b=np.cos(yaw),np.sin(yaw)
    X,Z=x-65-dx,z-65-dz
    t,u=a*X+b*Z,-b*X+a*Z
    def path(half,width):
        return [round(value*10) for i,j in [(-1,-1),(-1,1),(1,1),(1,-1)] for value in (65+dx+a*half*i-b*width*j,65+dz+b*half*i+a*width*j)]
    F=(abs(t)<16)&(abs(u)<21)
    house=path(16,21)
    r=[0,house,500,135,135,0,3,4,0,'',[[194,path(15,20)],[431,path(15,1.15)]],[]]
    colour=np.full(x.shape+(3,),140,dtype='u1')
    def case(y,power=None):
        index=([],sh.STRtree([])) if power is None else ([(99,power)],sh.STRtree([power]))
        return s.assess(r,(0,0),index,x,z,y,colour,True)
    plane=np.where(F,19.4,0.)
    across=(abs(u)<1.25)&(abs(t)<43)
    wide=(abs(u)<6)&(abs(t)<43)
    positive=case(np.where(across,43.,plane))
    assert list(positive)==[1] and positive[1][0]=='horizontal',positive
    sloped=case(np.where(across,56+.9*t,plane))
    assert list(sloped)==[1] and sloped[1][0]=='inclined',sloped
    assert not case(np.where(wide,56+.9*t,plane))
    # A narrow legitimate roof mass finishes at the building edge.
    narrow=np.where(F&across,43.,plane)
    assert not case(narrow)
    assert not case(np.where(across&(t<16),43.,plane))
    centre=(65+dx,65+dz)
    span=lambda a,b:sh.LineString([(centre[0]-a*48,centre[1]-b*48),(centre[0]+a*48,centre[1]+b*48)])
    assert not case(narrow,span(-b,a))
    assert case(narrow,span(a,b))[1][0]=='wire'
    return 7
def tree():
    z,x=np.mgrid[:80,:80]+.5
    F=(x>=23)&(x<48)&(z>=26)&(z<49)
    Q=(x>=40)&(x<58)&(z>=32)&(z<44)
    green=np.full(x.shape+(3,),150,dtype='u1')
    green[Q]=[39,78,37]
    r=[0,box(23,26,48,49),100,39,39,0,1,1,0,'',[[169,box(40,32,48,44)]],[]]
    skyline=np.where(F,3.9,0.)
    roof=np.where(Q,16.9,skyline)
    crown=np.where(Q,16.9+1.5*np.sin(1.6*x)+.45*np.cos(1.4*z),skyline)
    def case(y,rgb,photo=True):
        return s.assess(r,(0,0),([],sh.STRtree([])),x,z,y,rgb,photo)
    assert not case(roof,green)
    assert not case(crown,green,False)
    assert not case(crown,np.full_like(green,135))
    assert not case(np.where(F,crown,0.),green)
    assert case(crown,green)[0][0]=='canopy'
    return 5
count=tree()
for angle in range(0,180,5):
    count+=check(np.deg2rad(angle),.23,-.15)
print(count,'controls passed')
