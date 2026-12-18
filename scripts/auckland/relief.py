"""Progressive 1 m ground in NZTM coordinates, with protected formed grades.

Input: the native 2024 survey exported by metre.py, the 4 m scaffold and
the crossfalls from formation.py. First correct every second vertex and
then predict the intermediate heights from the corrected ones. Elevation
is signed 1/64 m, centred at 192 m to include the top of the Hunua Range.
Only residuals, not a second copy of the DEM, ship to the browser.
"""
import os,sys,time,base64,gzip,struct,zlib
from common import *
from sample import catalog
from metre import blank,decode_page
import cv2
cv2.setNumThreads(1)
dest=Path(__file__).resolve().parents[2]/'Auckland-data'
base=192*64

def read(path):
    return gzip.decompress(base64.b64decode(path.read_bytes().split(b'"')[3]))
def datum(key):
    payload=read(dest/'sheets'/(tag(key)+'.js'))
    assert struct.unpack_from('<4sii',payload)==(b'AKL2',*key)
    a=np.frombuffer(payload,'<i2',301*301,20).reshape(301,301)
    return a.cumsum(1,dtype='<i2').cumsum(0,dtype='<i2').astype('i4')

@lru_cache(maxsize=45)
def engineering(key):
    path=dest/'grades'/(tag(key)+'.js')
    if not path.is_file():return None
    data=read(path)
    if not data:return None
    n=601*601
    a=np.frombuffer(data,'u1')
    mask=np.unpackbits(a[:(n+7)//8],count=n,bitorder='little')
    values=np.ascontiguousarray(a[(n+7)//8:].reshape(2,-1).T).view('<i2')
    grid=np.zeros(n,'i2')
    grid[mask!=0]=values.flatten()
    return grid.reshape(601,601)

def protection(key):
    """Keep the calibrated road profiles, caps and cut edges. The same
    four-metre apron is assembled on either side of every sheet seam."""
    a=np.zeros((605,605),'i2')
    for y in range(-1,2):
        for x in range(-1,2):
            e=engineering((key[0]+x,key[1]+y))
            if e is None:continue
            j=2+600*y;i=2+600*x
            left=max(0,i);right=min(605,i+601)
            top=max(0,j);bottom=min(605,j+601)
            a[top:bottom,left:right]=e[top-j:bottom-j,left-i:right-i]
    # A single isolated correction is not a reason to flatten the slope.
    # A covered cell has full authority with a soft shoulder on its verge.
    valid=(a!=0).astype('f4')
    field=cv2.boxFilter(valid,-1,(3,3),normalize=False)
    rim=cv2.dilate(valid,np.ones((5,5),'u1'))
    amount=np.clip(field*.394+rim*.093,0,1)
    amount=np.maximum(amount,valid)
    return a[2:-2,2:-2].copy(),amount[2:-2,2:-2].copy()

@lru_cache(maxsize=36)
def tile(root,key):
    cells=None
    for p in [1,2]:
        path=root/'bare'/str(p)/(tag(key)+'.z')
        if not path.is_file():continue
        values=decode_page(path)
        if cells is None:cells=values
        else:np.copyto(cells,values,where=values!=blank)
    return cells
def ready(root,key):
    sources=catalog(root)
    for j in range(key[1]-1,key[1]+2):
        for i in range(key[0]-1,key[0]+2):
            for src,name,x,z,w,h in sources.get((i,j),[]):
                if src.startswith('part') and not (root/'bare'/src[-1]/(name+'.json')).exists():return False
    return True

def survey(root,key):
    # Pixel centres are (u + .5, v + .5); grid vertices sit on the
    # integer NZTM metres. Include the native pixels over each boundary
    # instead of repeating or extrapolating the last row.
    earth=np.full((1202,1202),blank,np.int16)
    for y in range(-1,2):
        for x in range(-1,2):
            e=tile(root,(key[0]+x,key[1]+y))
            if e is None:continue
            j=1+1200*y;i=1+1200*x
            left=max(0,i);right=min(1202,i+1200)
            top=max(0,j);bottom=min(1202,j+1200)
            earth[top:bottom,left:right]=e[top-j:bottom-j,left-i:right-i]
    valid=earth!=blank
    earth[~valid]=0
    def four(grid):
        return grid[:-1,:-1]+grid[1:,:-1]+grid[:-1,1:]+grid[1:,1:]
    count=four(valid.view('u1'))
    total=four(earth.astype('i4'))
    h=np.rint(total*(64/50)/np.maximum(1,count)).clip(-32768+base,32767+base).astype('i4')
    return h,count

def upper(h):
    m=h.shape[0]*2-1
    p=np.empty((m,m),'i4')
    p[::2,::2]=h
    p[1::2,::2]=(h[:-1,:]+h[1:,:]+1)>>1
    p[::2,1::2]=(h[:,:-1]+h[:,1:]+1)>>1
    p[1::2,1::2]=(h[:-1,:-1]+h[1:,:-1]+h[:-1,1:]+h[1:,1:]+2)>>2
    return p

def refine(key,source,count):
    original=datum(key)*2
    grade,protection2=protection(key)
    has_grade=grade!=0
    prediction=upper(original)
    formed=prediction+((grade.astype('i4')+1)>>1)
    target=source[::2,::2]
    mask=count[::2,::2]
    protected=protection2
    use=np.where(mask>=3,1-protected,0.)
    change=target-formed
    detail=np.rint(change*use*.25).astype('i4')*4
    coarse=formed+detail
    # First band. On an engineered street, preserve the centimetre-grade
    # correction without quantising it to the wider contour interval.
    residual=coarse-prediction
    interpolated=upper(coarse)
    # Second band. Predict ordinary slopes and leave the significant
    # local curvature, retaining walls, cut faces, dunes and steep banks.
    st=upper(np.rint(protection2*64).astype('i4'))
    fine=np.where(count>=3,np.rint((source-interpolated)*(64-st)*(1/256)),0).astype('i4')
    fine[::2,::2]=0
    result=interpolated+(fine<<2)
    encoded=fine
    encoded[::2,::2]=residual
    return encoded,result,st

def compress(field):
    # Four parity bands improve locality. An escape byte is followed by
    # its two byte signed replacement in a separate stream.
    blocks=(field[::2,::2],field[::2,1::2],field[1::2,::2],field[1::2,1::2])
    main=np.concatenate([a.ravel() for a in blocks])
    overflow=(main<-127)|(main>127)
    big=main[overflow]
    if len(big) and abs(big).max()>32767:raise ValueError('Height residual out of range')
    main[overflow]=-128
    return b'AKH1'+main.astype('i1').tobytes()+big.astype('<i2').tobytes()

def single(root,key,folder):
    if not ready(root,key):return None
    source,count=survey(root,key)
    encoded,height,protected=refine(key,source,count)
    data=compress(encoded)
    raw=gzip.compress(data,compresslevel=3,mtime=0)
    name=tag(key)
    store(b'globalThis.loadAuckland("'+name.encode()+b'","'+base64.b64encode(raw)+b'");\n',folder/(name+'.js'))
    return height,len(raw),source,count,protected
def run(root,folder,keys,force=False):
    diagnostic=bool(keys)
    keys=keys or [tuple(map(int,f.stem.split('_'))) for f in (dest/'sheets').glob('*.js')]
    keys.sort(key=lambda k:(k[1]//6,k[0],k[1]))
    before=time.monotonic()
    missing=written=total=0
    for key in keys:
        if not force and (folder/(tag(key)+'.js')).exists():continue
        data=single(root,key,folder)
        if data is None:
            if diagnostic:print('waiting on native survey',key)
            missing+=1
            continue
        h,n,y,count,mask=data;written+=1;total+=n
        if diagnostic:
            d=np.abs(y-h)[(count==4)&(mask==0)]/64
            old=upper(upper(datum(key)*2))
            e=np.abs(y-old)[(count==4)&(mask==0)]/64
            print(key,n,'free vertices',len(d),'errors before and after',
                  *[np.round(np.percentile(x,[50,90,99,99.99]),3) if len(x) else [] for x in (e,d)],flush=True)
        if written%100==0:print(written,key,round(total/2**20,1),'MiB',round(time.monotonic()-before,1),'s',flush=True)
    print('completed',written,'waiting',missing,round(total/2**20,1),'MiB',round(time.monotonic()-before,1),'s',flush=True)
if __name__=='__main__':
    keys=[tuple(map(int,k.split('_'))) for k in sys.argv[3:] if k!='--force']
    run(Path(sys.argv[1]),Path(sys.argv[2]),keys,'--force' in sys.argv)

