"""Build portable, independently decompressible terrain and street sheets."""
import os, sys, base64, time, traceback, struct
from buildings import *
from canopy import find_trees
from roadbed import detail,paint,contours,unique_signs,segment_pattern

DEST=Path(__file__).resolve().parents[2]/'Auckland-data'
MAGIC=b'AKL2'
PAD=80

def down(a,step):
    n=a.shape[0]//step
    return cv2.resize(a,(n,n),interpolation=cv2.INTER_AREA)

def coded_dem(ground):
    # Bicell means at exact sheet/grid boundaries. A second difference
    # across the two axes compresses well and integrates without any loss.
    pad=PAD//2
    d=np.zeros((301,301),np.float32)
    for j in (pad-1,pad):
        for i in (pad-1,pad):
            d+=ground[j:j+601:2,i:i+601:2]*.25
    h=np.rint(d*32).clip(-32768,32767).astype('<i2')
    h[1:]-=h[:-1];h[:,1:]-=h[:,:-1]
    return h
def pixels(ground,rgb,zone,cover):
    dem=coded_dem(ground)
    forest=np.rint(down(cover[PAD:-PAD,PAD:-PAD],4)/2).astype('u1')
    usage=zone[PAD+2:-PAD:4,PAD+2:-PAD:4]
    color=down(rgb[PAD//2:-PAD//2,PAD//2:-PAD//2],4)
    c=color.astype('<u2')
    tint=((c[:,:,0]>>3)<<11)+((c[:,:,1]>>2)<<5)+(c[:,:,2]>>3)
    return dem.tobytes()+usage.tobytes()+forest.tobytes()+tint.astype('<u2').tobytes()
def ground_areas(v):
    out=[]
    for p,k,title in v.areas:
        if not in_frame(p,12):continue
        if k in (1,2,6,16,14) and not title:continue
        a=qpath(p)
        if len(a)<8:continue
        tail=[v.beach[id(p)]] if k==8 and v.beach.get(id(p)) else []
        out.append([k,title,a,*tail])
    return out
def missing_shore(root,key,dem):
    # Very small tidal rocks without a height sample still have a coast
    # polygon. Only use an approximate low relief on otherwise empty tiles.
    if np.max(dem[PAD//2:-PAD//2,PAD//2:-PAD//2])>.24:return False
    x,y=origin(*key)
    clip=shp.clip_by_rect(land(root),x-PAD,y-SPAN-PAD,x+SPAN+PAD,y+PAD)
    field=np.zeros(dem.shape,'u1')
    for part in shp.get_parts(clip):
        if part.geom_type=='Polygon':
            p=np.array(part.exterior.coords)
            p[:,0]=p[:,0]-x+PAD
            p[:,1]=y-p[:,1]+PAD
            cv2.fillPoly(field,[np.rint(p*.5).astype('i4')],1)
    if not field.any():return False
    h=cv2.distanceTransform(field,cv2.DIST_L2,3)
    dem[field>0]=np.maximum(dem[field>0],.46+.24*h[field>0])
    return True

def sheet_data(root,key,strict=True):
    dem,surface,rgb=gather(root,key,PAD,strict)
    shoal=missing_shore(root,key,dem)
    v=Vector(root,key,PAD)
    zone=v.zone_mask()
    mask=np.zeros_like(surface,'u1')
    buildings=footprint_info(v,dem,surface,rgb,zone,mask)
    detail(v)
    road=paint(v,mask)
    trees,cover=find_trees(v,dem,surface,rgb,zone,mask,road)
    curb=contours(v)
    roads=segment_pattern(v)
    objects=dict(b=buildings,r=roads,a=ground_areas(v),p=v.points,l=v.lines,
                 c=curb,s=unique_signs(v),n=v.labels,u=v.places,d=v.addresses,
                 e=round(float(dem.max())*10),f=int(shoal))
    if v.outcrops:objects['cliffs']=v.outcrops
    field=pixels(dem,rgb,zone,cover)
    return objects,field,trees

def encode(key,objects,field,trees):
    data=pack(objects)
    binary=struct.pack('<4siiII',MAGIC,*key,len(trees),len(data))+field+trees+data
    return gzip.compress(binary,compresslevel=5,mtime=0)
def save_data(folder,name,raw):
    store(b'globalThis.loadAuckland("'+name.encode()+b'","'+base64.b64encode(raw)+b'");\n',folder/(name+'.js'))
def read_data(path):
    compressed=base64.b64decode(path.read_bytes().split(b'"')[3])
    return gzip.decompress(compressed)
def decode(path,unpack_vectors=True):
    raw=read_data(path)
    magic,i,j,l,n=struct.unpack_from('<4siiII',raw)
    assert magic==MAGIC
    end=20+301*301*2
    dem=np.frombuffer(raw,'<i2',301*301,20).reshape(301,301)
    dem=dem.cumsum(1,dtype='<i2').cumsum(0,dtype='<i2')
    cover=np.frombuffer(raw,'u1',90000,end+90000).reshape(300,300)
    tint=np.frombuffer(raw,'<u2',22500,end+180000).reshape(150,150)
    trees=np.frombuffer(raw,'u1',l,end+225000).reshape(-1,9)
    assert end+225000+l+n==len(raw)
    return dem,cover,tint,trees,(json.loads(raw[-n:]) if unpack_vectors else None)
def build(root,folder,k,strict=True):
    obj,field,trees=sheet_data(root,k,strict)
    data=encode(k,obj,field,trees)
    save_data(folder,tag(k),data)
    info=[len(data),len(trees)//9,len(obj['b']),len(obj['r']),len(obj['d']),len(obj['s']),
          sum(1 for a in obj['b'] if a[0]>0),len(obj['p']),len(obj['c']),obj['f']]
    store(pack(info),root/'status'/(tag(k)+'.json'))
    return info

def list_keys(root,args):
    if args:return [tuple(map(int,t.split(','))) for t in args]
    return sorted(all_cells(root),key=lambda k:(((k[0]//4)*4+2)**2+(((k[1]+22)//6)*6-19)**2,k[1],k[0]))
def start(root,args):
    folder=Path(os.getenv('DEST',str(DEST))) / 'sheets'
    folder.mkdir(exist_ok=True,parents=True)
    force=os.getenv('FORCE')=='1'
    ignore=os.getenv('PARTIAL')=='1'
    total=np.zeros(10,'i8')
    t=time.monotonic()
    missing=errors=cnt=0
    keys=list_keys(root,args)
    threads=int(os.getenv('TASKS',1));job=int(os.getenv('SLOT',0))
    selected=[k for j,k in enumerate(keys) if j%threads==job]
    print('Building',len(selected),'sheets',folder,'job',job)
    for key in selected:
        if not force and (folder/(tag(key)+'.js')).exists() and (root/'status'/(tag(key)+'.json')).exists():continue
        try:
            info=build(root,folder,key)
        except FileNotFoundError as e:
            if not ignore:raise
            missing+=1
            layer.cache_clear();photo.cache_clear()
            if missing<3:print(e)
            continue
        except Exception as e:
            print('ERROR',key);traceback.print_exc()
            errors+=1
            if errors>=4:raise
            continue
        cnt+=1
        total+=info
        if cnt<=4 or not cnt%50 or args:print(cnt,tag(key),info[:6],round(time.monotonic()-t,1),'s')
    print('Built',cnt,'cache',len(selected)-cnt-errors-missing,'missing',missing,'failures',errors)
    print('bytes trees buildings roads addresses signs LINZ points curbs tidal',total.tolist())
    if errors:raise RuntimeError(errors)

if __name__=='__main__':start(Path(sys.argv[1]),sys.argv[2:])
