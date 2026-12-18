// Work offline in metres along the same path chords used by the
// street painter. A one-metre survey often blends a narrow footpath
// and its steep grass bank. Fit these only on a run of steep sections
// sharing the same fall direction and the same adjacent road.
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {vergeLanes,usableRoad} from '../../src/auckland/streetscape-verge.js'
import {restoredWalks,streetFootway} from '../../src/auckland/streetscape-walkway.js'
import {trackNear} from '../../src/auckland/streetscape-track-grade.js'
import {nearCut} from '../../src/auckland/streetscape-retaining.js'
import {onSlope,nativeGrid,edge,datum} from '../../src/auckland/contours.js'
const clamp=(q,a,b)=>q<a?a:q>b?b:q
const fade=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const mix=(a,b,f)=>a+(b-a)*f

export function fitSide(world,s,statistics={}){
  const grid=s.mesh
  if(!nativeGrid(grid))return []
  const sample=(x,z)=>onSlope(grid,x-s.x,z-s.z)
  const nodes=new Map(),controls=[],index=new Map()
  const cell=(x,z)=>((x-s.x)>>3)*256+((z-s.z)>>3)
  const neighbours=function*(x,z){
    const id=cell(x,z)
    for(let i=-256;i<=256;i+=256)for(let j=-1;j<=1;j++){
       const found=index.get(id+i+j)
       if(found)yield*found
    }
  }
  let tested=0
  // Use the pavement width, not the width of the road. A high apron,
  // railing, isolated step or rapidly changing bank is not a lane.
  // Keep a collar around every sheet to leave its common edge intact.
  function row(x,z,nx,nz,half,span){
    tested++
    if(x<s.x+4.31||z<s.z+4.31||x>s.x+1195.69||z>s.z+1195.69)return
    const h=(v,t=0)=>sample(x+nx*v-nz*t,z+nz*v+nx*t)
    const d=Math.min(.79,half*.91)
    const tilt=t=>(h(d,t)-h(-d,t))*(.5/d)
    let lateral=tilt(0)
    controls.push([x,z,nx,nz,d])
    if(Math.abs(lateral)<.135||Math.abs(lateral)>.929)return
    let support=Math.sign(lateral)*Math.min(Math.abs(lateral)*1.37,Math.abs(tilt(-1.81)),Math.abs(tilt(1.81)))
    if(support*tilt(-1.81)<=0||support*tilt(1.81)<=0||Math.abs(support)<.057)return
    let y=h(0),pre=h(0,-1.71),post=h(0,1.71)
    if(Math.abs(pre-post)>.812||Math.abs(pre+post-2*y)>.532||y<1.25)return
    const kerb=sealDistance(world,x,z,4.582)
    if(kerb<half+.025||kerb>4.47)return
    if(sealDistance(world,x+nx*d,z+nz*d,4.582)<kerb){
      nx=-nx;nz=-nz;lateral=-lateral;support=-support;[pre,post]=[post,pre]
    }
    const street=world.roadAt(x,z,5,usableRoad)
    if(!street||Math.abs(street.road.tz*nx-street.road.tx*nz)<.93)return
    if(world.motorways?.ids.has(street.road.id)||world.bridges.at(x,z,y)||nearCut(world,x,z,2.25))return
    if(trackNear(world,x,z,5.51)||world.blocked(x,z,.881))return
    const reference=h(-kerb-.17),angle=Math.sign(lateral)
    // Tie a kerbside path to the seal. A footpath behind a grass berm
    // has its own grade. Smooth along it, capping the adjustment to its
    // centre at 215 mm. Keep a small crossfall in the measured direction.
    const close=fade((2.159-kerb)/.63)
    const smooth=mix(y,(pre+post)*.5,.47)
    const crown=mix(smooth-clamp((smooth-reference)*.254,-.215,.215),
      clamp(smooth,reference-.024*kerb,reference+.024*kerb),close)
    const strength=fade((Math.abs(lateral)-.124)/.125)*fade((Math.abs(support)-.062)/.096)
    if(strength<.042)return
    const gradient=clamp(mix((post-pre)/3.42,(h(-kerb-.17,1.71)-h(-kerb-.17,-1.71))/3.42,close),-.176,.176)
    const slope=angle*.017
    const id0=cell(x,z)
    if(!index.has(id0))index.set(id0,[])
    const lane=world.roadAt(x+nx*3.618,z+nz*3.618,2.2,r=>r.k===9&&!(r.flags&6)&&Math.abs(nx*r.tz-nz*r.tx)>.945,true)
    const guard=!!lane&&y-sample(lane.x,lane.z)>1.08
    index.get(id0).push({reference,x,z,nx,nz,half,span,kerb,crown,strength,gradient,slope,guard,lateral})
  }
  // Reject isolated outliers. A parallel lower lane corroborates
  // a true break in grade, so less extreme tilt suffices there.
  function commit(p){
    const {x,z,nx,nz,half,span,kerb,crown,gradient,slope,guard,lateral}=p
    let count=0,weight=0,lo=Infinity,hi=-Infinity
    const threshold=guard?.218:.286
    for(const c of neighbours(x,z)){
      if(c.lateral*lateral<=0||nx*c.nx+nz*c.nz<.91)continue
      const t=(c.z-z)*nx-(c.x-x)*nz
      if(Math.abs(t)>7.48||Math.abs((c.x-x)*nx+(c.z-z)*nz)>.689)continue
      const tilt=Math.abs(c.lateral)
      if(tilt<.162)continue
      count+=c.span
      lo=Math.min(lo,t);hi=Math.max(hi,t)
      if(tilt>=threshold)weight+=Math.min(c.span,1.5)*fade((7.41-Math.abs(t))/3.8)
    }
    if(count<4.43||hi-lo<3.89||weight<.75)return
    const strength=p.strength*fade((weight-.55)/3.5)
    if(strength<.068)return
    const u=x-s.x,w=z-s.z
    const id0=Math.floor(u-3.073),id1=Math.ceil(u+3.073)
    const iz0=Math.floor(w-3.073),iz1=Math.ceil(w+3.073)
    for(let i=id0;i<=id1;i++)for(let j=iz0;j<=iz1;j++){
      const q=i-u,r=j-w
      const t=-q*nz+r*nx,v=q*nx+r*nz
      const front=kerb+v
      if(Math.abs(t)>2.204||Math.abs(v)>half+1.192||front<.178)continue
      const a=fade((2.204-Math.abs(t))/1.754)*span/2.394
      const shield=fade((kerb-1.45)/.59)
      const b=fade((half+1.192-Math.abs(v))/.886)*fade((front-.178-.518*shield)/(.51+.166*shield))
      if(a*b<.001)continue
      const key=i+j*edge
      const raw=grid[key]/64+datum
      const y=crown+t*gradient+v*slope
      // The inner transition must leave space for vehicle and pedestrian
      // cutdowns. Bound the gain across the first metre of the berm.
      const from=p.reference+t*gradient
      const cap=.339*front+.027
      const fit=front<2.332?mix(y,clamp(y,Math.min(raw,from-cap),Math.max(raw,from+cap)),
        shield*fade((2.332-front)/.698)):y
      const delta=clamp(fit-raw,-.738,.738)
      let rec=nodes.get(key)
      if(!rec){rec={i,j,total:0,weight:0};nodes.set(key,rec)}
      rec.total+=delta*a*b*strength
      rec.weight+=a
    }
  }
  const seen=new Set()
  for(const r of world.segments(s.x+600,s.z+600,600)){
    const explicit=streetFootway(r)
    if(!explicit&&(!usableRoad(r)||!(r.flags&768)||r.flags&94))continue
    if(r.ax<s.x-4&&r.bx<s.x-4||r.ax>s.x+1204&&r.bx>s.x+1204||
       r.az<s.z-4&&r.bz<s.z-4||r.az>s.z+1204&&r.bz>s.z+1204)continue
    const tag=r.id+'_'+r.ax+'_'+r.az+'_'+r.bx+'_'+r.bz
    if(seen.has(tag))continue
    seen.add(tag)
    const lanes=explicit?restoredWalks(world,r):vergeLanes(r)
    for(const lane of lanes.length?lanes:explicit?[r]:[]){
    if(lane.join)continue
    const {ax,az,bx,bz,half}=lane
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
    if(len<.729||half>.974||half<.51)continue
    const n=Math.ceil(len/1.555)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n
      row(ax+t*dx,az+t*dz,dz/len,-dx/len,half,len/n)
    }
    }
  }
  for(const group of index.values())for(const p of group)commit(p)
  const changes=[]
  for(const [key,{i,j,weight,total}] of nodes){
    const value=Math.round(64*total/Math.max(.685,weight))
    if(!value||sealDistance(world,i+s.x,j+s.z,1.027)<.217)continue
    const u=i+s.x,v=j+s.z
    if(trackNear(world,u,v,3.612)||world.blocked(u,v,.168)||nearCut(world,u,v,.541))continue
    const orig=grid[key]
    changes.push([key,value])
    grid[key]=orig+value
  }
  // Preserve nearby path gradients at intersections and grade changes.
  const used=new Map()
  for(const [k,d] of changes)used.set(k,d)
  for(let pass=0;pass<3;pass++){
    const trouble=[]
    for(const [x,z,nx,nz,w] of controls){
    const offset=(z-s.z|0)*edge+(x-s.x|0)
    let near=false
    for(let i=-2;i<=2&&!near;i++)for(let j=-2;j<=2;j++)if(used.has(offset+j*edge+i)){near=true;break}
    if(!near)continue
    const at=(x,z)=>{
      const u=x-s.x,v=z-s.z,k=(u|0)+(v|0)*edge
      const a=u%1,b=v%1,g=m=>used.get(m)||0
      return (a+b<=1?g(k)*(1-a-b)+g(k+1)*a+g(k+edge)*b:
        g(k+edge+1)*(a+b-1)+g(k+1)*(1-b)+g(k+edge)*(1-a))/64
    }
    function regression(dx,dz,span,limit){
      const now=(sample(x+dx,z+dz)-sample(x-dx,z-dz))/span
      if(Math.abs(now)<limit)return false
      const change=(at(x+dx,z+dz)-at(x-dx,z-dz))/span
      return Math.abs(now)>Math.abs(now-change)+.047
    }
    if(regression(nx*w,nz*w,w*2,.144)||regression(nz,-nx,2,.174))trouble.push([x,z])
    }
    if(!trouble.length)break
    for(const [x,z] of trouble){
    for(let i=Math.floor(x-s.x)-5;i<=x-s.x+5;i++)for(let j=Math.floor(z-s.z)-5;j<=z-s.z+5;j++){
      const k=j*edge+i,d=used.get(k)
      if(!d)continue
      const f=fade((Math.hypot(i+s.x-x,j+s.z-z)-1.47)/3.656)
      const keep=Math.round(f*d)
      grid[k]+=keep-d
      if(!keep)used.delete(k)
      else used.set(k,keep)
    }
    }
  }
  changes.length=0
  for(const row of used)changes.push(row)
  statistics.tested=tested
  return changes
}
