// Surveyed parking courts and the smaller concrete pours beside shops
// and loading areas. Geometry stays in the same public ground atlas.
import {campbell,campbellSteps,stepPoint} from './architecture-campbell-plan.js'
import {retailEntrances} from './architecture-lobby-entry.js'
import entrances from './streetscape-shop-data.js'
import survey from './streetscape-hardstand-data.js'
import {noise,hash} from './world.js'

const styles=new WeakMap()
const empty=[]
export function hardstandTypes(tile){
  let types=styles.get(tile)
  if(!types){
    const list=survey[tile.i+'_'+tile.j]
    types=list?new Int8Array(tile.a.length):empty
    if(list)for(const n of list)types[Math.abs(n)-1]=Math.sign(n)
    styles.set(tile,types)
  }
  return types
}

const colour=Array.from({length:45},(_,i)=>'rgb('+i+',196,0)')
// Cast bays have joints perpendicular to the sill, including on a slope.
// Use the same low red channel as sidewalk scores. The finest pass leaves
// a thin incision inside a broader, less pronounced bevel.
function bays(g,b,x,z,tx,tz,left,back,width,depth,retail,wall){
  const key=hash(x,z,181)
  const dx=b.cx-x,dz=b.cz-z
  const reach=(b.size*.5+2)*(Math.abs(tx)+Math.abs(tz))+.21
  const u=dx*tx+dz*tz-left,v=dz*tx-dx*tz-back
  if(u+reach<0||v+reach<0||u-reach>width||v-reach>depth)return
  const base=retail?1.497+.493*noise(key,5):3.218+.98*noise(key,5)
  const cols=Math.max(1,Math.round(width/base))
  const rows=Math.max(1,Math.round(depth/(base*(.884+.312*noise(key,194)))))
  const w=width/cols,d=depth/rows
  const tint=retail?4:6
  const a=Math.max(0,Math.floor((u-reach)/w)),c=Math.min(cols,Math.ceil((u+reach)/w))
  const f=Math.max(0,Math.floor((v-reach)/d)),h=Math.min(rows,Math.ceil((v+reach)/d))
  g.save()
  g.translate(left,back)
  g.beginPath()
  for(let i=a;i<c;i++){
    const l=i*w
    if(i>0)g.moveTo(l,f*d),g.lineTo(l,h*d)
    const strip=tint+Math.round(3.46*noise(key,i,147))
    for(let j=f;j<h;j++){
      const mix=noise(i,j,key)
      const tone=mix<.062?3:Math.round(strip+mix*3.715)
      g.fillStyle=colour[tone]
      g.fillRect(l,j*d,w,d)
    }
  }
  for(let j=Math.max(1,f);j<h;j++){
    g.moveTo(a*w,j*d)
    g.lineTo(c*w,j*d)
  }
  if(wall&&f===0){
    // Damp and dirt accumulate in the first band against the wall.
    const dist=Math.min(depth,.375)
    const wear=g.createLinearGradient(0,0,0,dist)
    wear.addColorStop(0,'rgba(32,196,0,.84)')
    wear.addColorStop(.24,'rgba(21,196,0,.59)')
    wear.addColorStop(1,'rgba(13,196,0,0)')
    g.fillStyle=wear
    g.fillRect(a*w,0,(c-a)*w,dist)
  }
  for(const [tone,cut] of [[15,.064],[42,.014]]){
    g.lineWidth=cut
    g.strokeStyle=colour[tone]
    g.stroke()
  }
  g.restore()
}

export function apronFinish(g,b,{cx,cz,nx,nz,w,depth,shop}){
  bays(g,b,cx,cz,nz,-nx,-w*.5-.53,0,w+1.06,depth,shop,true)
}


// The 60 cm survey can resolve the end of a terrace or a driveway
// even when there is no mapped path immediately outside the shop.
// Keep these polygons in forecourts() so foliage, walk masks and the
// close surface pass all use the exact same footprint.
export function shopAprons(id,pads,areas=entrances.get(id)){
  if(!areas)return
  for(const [cx,cz,nx,nz,...rings] of areas)for(const ring of rings){
    const points=[]
    let left=Infinity,back=Infinity,right=-Infinity,front=-Infinity
    for(let j=1;j<ring.length;j+=2){
      const u=ring[j]*.01,v=ring[j+1]*.01
      points.push([cx+nz*u+nx*v,cz-nx*u+nz*v])
      left=Math.min(left,u);back=Math.min(back,v)
      right=Math.max(right,u);front=Math.max(front,v)
    }
    pads.push({points,entrance:id,cx,cz,nx,nz,left,back,width:right-left,depth:front-back,
      sealed:ring[0]===1,oxide:ring[0]===2,lot:ring[0]===3})
  }
}

// A shop above a sloping podium can face a different street from the
// lower building. Coordinates along and across the fitted wall, in cm.
// The end points lie on the mapped walks. Campbell House includes the
// paved court above the retaining wall and its route to the Lorne steps.
const elevated=new Map([
  [3919944,[0,-372,-21,371,-21,371,389,-264,192,-372,113]], // 927596408, 433774639
  [3961032,[0,-1028,-22,1028,-22,1028,309,-1028,269]], // 1214237323
  [3987707,[0,-1186,-22,1186,-22,1186,254,-1186,323]], // 1024876179
  [3961768,[0,-794,-26,794,-26,794,358,-794,399]], // 1214657254
  [3972549,[0,-1378,-22,944,-22,472,541,226,849,-719,1931,
    -1156,1992,-1347,1992,-1513,238]] // 335302055, 1460689700
])
export function upperApproach(world,m){
  const ring=elevated.get(m.id)
  if(!ring)return
  const door=retailEntrances(world,m)[0]
  if(!door)return
  const {cx,cz,nx,nz}=door.e,pads=[]
  shopAprons(m.id,pads,[[cx,cz,nx,nz,ring]])
  if(m.id===campbell.id){
    const {half,apron,landing}=campbellSteps,h=half+.146
    pads.push({points:[stepPoint(apron,-h),stepPoint(landing,-h),stepPoint(landing,h),stepPoint(apron,h)]})
  }
  return {pads,stalls:[]}
}

export function thresholdFinish(g,b,e){
  const {cx,cz,nx,nz,left,back,width,depth}=e
  g.save()
  g.clip()
  g.transform(nz,-nx,nx,nz,cx,cz)
  bays(g,b,cx,cz,nz,-nx,left,back,width,depth,!e.lot,true)
  g.restore()
}

// Align large mapped slabs with the longest measured edge, never the
// axes of the 120 m render tile. Clip to the actual surveyed outline.
export function courtFinish(g,b,x,z,p){
  let a,c,tx,tz,length=0
  for(let i=2;i<p.length;i+=2){
    const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1]
    const len=dx*dx+dz*dz
    if(len<=length)continue
    a=p[i-2];c=p[i-1];tx=dx;tz=dz;length=len
  }
  if(length<49)return
  tx/=Math.sqrt(length);tz/=Math.sqrt(length)
  let left=0,right=0,back=0,front=0
  for(let i=0;i<p.length;i+=2){
    const dx=(p[i]-a)*.1,dz=(p[i+1]-c)*.1
    const u=dx*tx+dz*tz,v=dz*tx-dx*tz
    left=Math.min(left,u);right=Math.max(right,u)
    back=Math.min(back,v);front=Math.max(front,v)
  }
  if(right-left<1||front-back<1)return
  x+=a*.1;z+=c*.1
  g.save()
  g.clip()
  g.transform(tx,tz,-tz,tx,x,z)
  bays(g,b,x,z,tx,tz,left,back,right-left,front-back,false,false)
  g.restore()
}
