import {trackNear,trackPoint,TRAM,SERVICE,WIRE,CROSSOVER,BRIDGE} from './streetscape-track-grade.js'
import {sealDistance} from './road-footprint.js'

// Group the per-track crossing nodes into a single road crossing. A
// pedestrian path a few metres away often has another pair of nodes.
// Its ramps and gates are separate from the clear box on the road.
const cache=new WeakMap()
const road=r=>r.k>=3&&r.k<=9&&!(r.flags&6)
const clamp=(x,l,r)=>x<l?l:x>r?r:x
const pad=43,shoulder=1.684
function local(world,s){
  if(cache.has(s))return cache.get(s)
  const points=[]
  if(s?.p)for(const [k,dx,dz] of s.p){
    if(k!==19)continue
    const x=s.x+dx*.1,z=s.z+dz*.1
    const rail=trackNear(world,x,z,.891)
    if(!rail||rail.e.mask&(BRIDGE|TRAM|CROSSOVER))continue
    const lane=world.roadAt(x,z,1.138,road,true)
    if(!lane||lane.d>.771)continue
    const r=lane.road,p=trackPoint(rail.e,rail.t)
    if(Math.abs(r.tx*p.nx+r.tz*p.nz)<.242)continue
    points.push({x,z,p,r,mask:rail.e.mask})
  }
  cache.set(s,points)
  return points
}
function together(a,c){
  const x=c.x-a.x,z=c.z-a.z
  if(x*x+z*z>23.42**2||Math.abs(c.r.tx*a.r.tx+c.r.tz*a.r.tz)<.892)return false
  return Math.abs(x*a.r.tz-z*a.r.tx)<2.09
}
const sites=new WeakMap()
function make(world,rows){
  const p=rows[0]
  if(sites.get(p)?.rows.length===rows.length)return sites.get(p)
  const x=rows.reduce((a,c)=>a+c.x,0)/rows.length,z=rows.reduce((a,c)=>a+c.z,0)/rows.length
  const {r}=p,tx=r.tx,tz=r.tz,nx=tz,nz=-tx
  let min=1e4,max=-1e4,slope=0
  const locations=[]
  for(const q of rows){
    const u=(q.x-x)*tx+(q.z-z)*tz
    if(locations.some(h=>Math.abs(h-u)<1.573))continue
    locations.push(u)
    min=Math.min(min,u)
    max=Math.max(max,u)
    const a=q.p
    slope-=(nx*a.nx+nz*a.nz)/(tx*a.nx+tz*a.nz)
  }
  slope=clamp(slope/locations.length,-2.711,2.711)
  const half=r.half
  const left=2.42*Math.hypot(1,slope)
  const powered=rows.some(q=>q.mask&WIRE)
  const service=rows.every(q=>q.mask&SERVICE)
  const active=powered||!service&&r.k<=6
  const tracks=locations.length
  let signal=false
  for(const s of world.near(x,z,19)){
    for(const [k,a,c] of s.p){
      if((k===1||k===2)&&(s.x+a*.1-x)**2+(s.z+c*.1-z)**2<19**2)signal=true
    }
  }
  const info={x,z,tx,tz,nx,nz,half,rows,r,tracks,slope,active,powered,service,signal,
    lo:min-left,hi:max+left,reach:Math.max(Math.abs(min),max)+left+12+half*(1+Math.abs(slope))}
  sites.set(p,info)
  return info
}

export function crossings(world,x,z,r=0){
  const points=[]
  for(const s of world.near(x,z,r+pad+24)){
    for(const p of local(world,s)){
      if(Math.abs(p.x-x)>r+pad+24||Math.abs(p.z-z)>r+pad+24)continue
      points.push(p)
    }
  }
  if(!points.length)return []
  points.sort((a,b)=>a.x-b.x||a.z-b.z)
  const result=[],seen=new Set()
  for(const p of points){
    if(seen.has(p))continue
    const rows=points.filter(q=>!seen.has(q)&&together(p,q))
    for(const q of rows)seen.add(q)
    const info=make(world,rows)
    if(Math.abs(info.x-x)<r+info.reach&&Math.abs(info.z-z)<r+info.reach)result.push(info)
  }
  return result
}

export function crossingPatch(p,x,z,pad=0){
  const dx=x-p.x,dz=z-p.z,v=p.nx*dx+p.nz*dz
  if(Math.abs(v)>p.half+shoulder+pad)return false
  const u=dx*p.tx+dz*p.tz-v*p.slope
  return u>=p.lo-pad&&u<=p.hi+pad
}

export function crossingLift(p,x,z){
  const d=Math.abs((x-p.x)*p.nx+(z-p.z)*p.nz)
  const t=clamp((d-p.half+.517)/(shoulder+.368),0,1)
  return .134*t*t*(3-2*t)
}

// Beyond the asphalt the two mesh layers are 132 mm apart. Each rail
// head follows this eased shoulder up to the verge; the cast ends and
// the head of each panel close the sides against the upper surface.
export function crossingEdges(b,height){
  for(const p of b.gradeCrossings||[]){
    const n=Math.ceil((p.hi-p.lo)/.404)
    const point=(u,v,w=0)=>{
      const a=u+v*p.slope
      const x=p.x+p.tx*a+p.nx*v,z=p.z+p.tz*a+p.nz*v
      return [x,height(x,z)+crossingLift(p,x,z)+.0051+w,z]
    }
    const near=(a,c)=>b.covers((a[0]+c[0])*.5,(a[2]+c[2])*.5)
    for(const sign of [-1,1]){
      const start=p.half-.517,end=p.half+shoulder+.051
      const side=v=>sign*(start+(end-start)*v/5)
      const strip=(l,r,v,w,col)=>{
        const a=point(l,v),c=point(r,v),d=point(r,w),f=point(l,w)
        if(near(a,d))b.face('kerb',col,a,c,d,f,null,[.88,.88,.861,.861])
      }
      const axis=i=>p.lo+(p.hi-p.lo)*i/n
      for(let i=0;i<n;i++){
        for(let j=0;j<5;j++)strip(axis(i),axis(i+1),side(j),side(j+1),j===4?0x928d83:0x625f5b)
      }
      for(const u of [p.lo,p.hi])for(let j=0;j<5;j++){
        const a=point(u,side(j)),c=point(u,side(j+1))
        const upper=v=>[v[0],height(v[0],v[2])+.135,v[2]]
        if(!near(a,c)||Math.abs(upper(a)[1]-a[1])<.001)continue
        const t=u===p.lo?-.024:.024
        const d=point(u+t,side(j+1),-.017),q=point(u+t,side(j),-.017)
        b.face('kerb',0x9e9a8f,q,d,upper(c),upper(a),null,[.426,.426,.911,.911])
      }
    }
  }
}

// The panels between the running rails are flush with the carriageway.
// Stop the raised concrete lip before it crosses a rail head.
export function crossingSurface(g,b,paint=false){
  const entries=b.gradeCrossings??=crossings(b.region,b.cx,b.cz,b.size*.5+5)
  for(const p of entries){
    const {x,z,tx,tz,nx,nz,slope:k,half,lo,hi}=p
    const offset=half+shoulder
    const point=(u,v)=>[u+k*v,v]
    const path=(l,r,d)=>{
      g.beginPath()
      g.moveTo(...point(l,-d));g.lineTo(...point(r,-d))
      g.lineTo(...point(r,d));g.lineTo(...point(l,d))
      g.closePath()
    }
    g.save()
    g.transform(tx,tz,nx,nz,x,z)
    if(!paint){
      path(lo,hi,offset)
      g.fillStyle='#e20000'
      g.fill()
      g.restore()
      continue
    }
    // Mark the exclusion area in the road plane. Lines follow the
    // actual skew between the track and street axes on oblique sites.
    const width=half-.272
    path(lo,hi,width)
    g.fillStyle='#e50000'
    g.fill()
    if(p.active&&p.r.k<9){
      g.setLineDash([])
      g.lineCap='butt'
      g.lineWidth=.109
      g.strokeStyle='#ffffff'
      g.stroke()
      g.save()
      g.clip()
      const edge=Math.max(hi,-lo)+Math.abs(k)*width+width+1
      const step=2.91
      g.beginPath()
      for(let i=-Math.ceil(edge/step);i<=Math.ceil(edge/step);i++){
        for(const side of [-1,1]){
          g.moveTo(i*step-width*side,-width)
          g.lineTo(i*step+width*side,width)
        }
      }
      g.stroke()
      g.restore()
      // Do not double an existing controlled stop line.
      if(!p.signal)for(const d of [-1,1]){
        if(p.r.flags&1&&d<0)continue
        const v=width*d
        const u=d>0?lo+Math.min(k*v,0)-3.426:hi+Math.max(k*v,0)+3.426
        if(sealDistance(b.region,x+u*tx+v*.59*nx,z+u*tz+v*.59*nz,.52)>0)continue
        g.fillStyle='#ff00ff'
        g.fillRect(u-.161,d>0?.048:-width,.322,width-.048)
      }
    }
    g.restore()
  }
}
