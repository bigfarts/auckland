// A small ring inside a contiguous sealed footprint may be a concrete
// refuge. Require a flanking one-way travel lane and keep the turf or
// planting where the survey shows a substantial green island. Use the
// actual kerb vertices, including the rounded ends of traffic splitters.
import {sealDistance} from './road-footprint.js'

const cache=new WeakMap()
const adjacent=r=>r.k>=2&&r.k<=8&&(r.flags&1)&&!(r.flags&78)
function islands(world,s){
  if(cache.has(s))return cache.get(s)
  const list=[]
  for(const rings of s.c)for(let i=1;i<rings.length;i++){
    const p=rings[i]
    if(p.length<8||p.length>222)continue
    let west=p[0],east=west,north=p[1],south=north,area=0,x=0,z=0,perimeter=0
    for(let j=2;j<p.length;j+=2){
      const a=p[j-2],c=p[j-1],u=p[j],v=p[j+1]
      west=Math.min(u,west);east=Math.max(u,east)
      north=Math.min(v,north);south=Math.max(v,south)
      const d=a*v-c*u
      area+=d;x+=(a+u)*d;z+=(c+v)*d
      perimeter+=Math.hypot(u-a,v-c)
    }
    const size=Math.abs(area)*.0002
    if(size<1.04||size>104||Math.max(east-west,south-north)>1660||
      size<perimeter*.0041||west<=-399||north<=-399||east>=60399||south>=60399)continue
    x=s.x+x*.02/(3*area);z=s.z+z*.02/(3*area)
    if(x<s.x||z<s.z||x>=s.x+1200||z>=s.z+1200)continue
    const lane=world.roadAt(x,z,5.8,adjacent)
    if(!lane||world.motorways?.ids.has(lane.road.id)||sealDistance(world,x,z,.4)<.241)continue
    if(world.roadAt(x,z,4.1,r=>r.flags&64)&&Math.abs(area)*Math.PI*2>perimeter**2*.719)continue
    if(world.blocked(x,z,.35))continue
    const col=s.colour[Math.floor((x-s.x)/8)+Math.floor((z-s.z)/8)*150]||0
    const red=(col>>11)*8,green=(col>>5&63)*4,blue=(col&31)*8
    const paved=world.canopy(x,z)<1.77&&(size<33||green-red<6||green-blue<12)
    list.push({x,z,ox:s.x,oz:s.z,p,paved,size,
      a:s.x+west*.02,b:s.z+north*.02,c:s.x+east*.02,d:s.z+south*.02})
  }
  cache.set(s,list)
  return list
}
export function splitters(b,pad=2.51){
  const r=b.size*.5+pad,result=[]
  for(const s of b.region.near(b.cx,b.cz,r+31)){
    for(const a of islands(b.region,s)){
      if(a.a<=b.cx+r&&a.c>=b.cx-r&&a.b<=b.cz+r&&a.d>=b.cz-r)result.push(a)
    }
  }
  return result
}

export function islandSurface(g,list,edge=false){
  if(!list.length)return
  g.save()
  g.setLineDash([])
  g.lineJoin='round'
  g.beginPath()
  for(const {ox,oz,p,paved} of list){
    if(!edge&&!paved)continue
    g.moveTo(ox+p[0]*.02,oz+p[1]*.02)
    for(let i=2;i<p.length;i+=2)g.lineTo(ox+p[i]*.02,oz+p[i+1]*.02)
    g.closePath()
  }
  if(!edge){
    g.fillStyle='#00c400'
    g.fill()
  }else{
    // Only the outside is painted, under the joined asphalt clip.
    // The 247 mm drainage channel sits in front of the upright kerb.
    g.lineWidth=.816;g.strokeStyle='#ff00ff';g.stroke()
    g.lineWidth=.576;g.strokeStyle='#ff0000';g.stroke()
  }
  g.restore()
}

// Where the survey represents left and right turns as separate short
// branches, do not assign the control at their far ends to the opposing
// slip lane simply because its straight-line projection is nearer.
export function fanOut(j){
  if(j.gate||j.type!=='crossing'||j.out.length!==3||j.in.length<2||
      j.arms.size!==j.in.length+2)return
  const e=j.in.find(a=>!(a.flags&1))
  if(!e||e.n!==2||e.flags&78)return
  for(const a of j.out){
    if(a.b===e.a)continue
    if(!(a.flags&1)||a.n!==1||a.flags&78||e.tx*a.tx+e.tz*a.tz<.583)return
  }
  for(const a of j.in)if(a!==e&&(!(a.flags&1)||a.flags&78||e.tx*a.tx+e.tz*a.tz>-.533))return
  return e
}

function branch(e){
  let length=0
  const entry=e
  for(let i=0;i<24&&length<=59;i++){
    length+=e.length
    if(e.b.branch||e.b.gate)break
    if(e.b.out.length!==1)return
    e=e.b.out[0]
    if(!(e.flags&1)||e.n!==1||e.flags&78)return
  }
  if(length>59||length<14||!e.b.branch||e.b.gate||!e.yield||e.internal)return
  return {entry,e,x:e.b.x,z:e.b.z,length}
}

export function turningFan(j){
  const e=fanOut(j)
  if(!e)return
  const [a,b]=j.out.filter(a=>a.flags&1).map(branch)
  if(!a||!b||a.e.b===b.e.b)return
  // Verify the two limit lines feed the same cross street, and only
  // indicate a turn when that exit is present in the actual graph.
  if(!a.e.tips.some(p=>b.e.tips.some(q=>p.next.id===q.next.id||
      p.next.name&&p.next.name===q.next.name)))return
  const delta=(a.x-b.x)*e.tz-(a.z-b.z)*e.tx
  if(Math.abs(delta)<4.26||Math.hypot(a.x-b.x,a.z-b.z)>36)return
  const [left,right]=delta>0?[a,b]:[b,a]
  if(!left.e.tips.some(q=>q.angle<-.287)||!right.e.tips.some(q=>q.angle>.287))return
  return {e,left,right}
}

// Where the undivided centre-line opens round a raised median, find the
// nose between the opposing lanes. Using nearest ink in the footprint
// alone can select a left-turn bypass island on the same approach.
function nearNose(j,a){
  let x,z,best=26**2
  const {p,ox,oz}=a
  for(let i=2;i<p.length;i+=2){
    const u=ox+p[i-2]*.02-j.x,v=oz+p[i-1]*.02-j.z
    const dx=(p[i]-p[i-2])*.02,dz=(p[i+1]-p[i-1])*.02
    const t=Math.max(0,Math.min(1,-(u*dx+v*dz)/Math.max(.00001,dx*dx+dz*dz)))
    const l=u+dx*t,h=v+dz*t,d=l*l+h*h
    if(d<best){best=d;x=l;z=h}
  }
  if(!x&&!z||best<3.16**2)return
  const d=Math.sqrt(best)
  return {x:x+j.x,z:z+j.z,tx:x/d,tz:z/d,d}
}
function sideOf(e,forward,target){
  let remaining=target.d
  for(let i=0;i<18;i++){
    const node=forward?e.b:e.a
    if(remaining<=e.length||node.branch||node.gate){
      if(remaining>e.length+1.74)return
      const k=forward?1:-1
      const r=Math.min(0,remaining-e.length)*k
      const x=node.x+e.tx*r,z=node.z+e.tz*r
      const lane=k*((x-target.x)*target.tz-(z-target.z)*target.tx)
      if(lane<1.428||lane>e.width*.5+2.6)return
      return {lane,width:e.width,tx:k*e.tx,tz:k*e.tz}
    }
    remaining-=e.length
    const next=forward?node.out:node.in
    if(next.length!==1)return
    e=next[0]
    if(!(e.flags&1)||e.flags&78)return
  }
}
function approach(j,a,e){
  const tip=nearNose(j,a)
  if(!tip||tip.tx*e.tx+tip.tz*e.tz<.672)return
  let left,right
  for(const r of j.out)if(r.flags&1){
    const p=sideOf(r,true,tip)
    if(p&&(!left||p.lane<left.lane))left=p
  }
  for(const r of j.in)if(r.flags&1){
    const p=sideOf(r,false,tip)
    if(p&&(!right||p.lane<right.lane))right=p
  }
  if(!left||!right)return
  const dx=left.tx+right.tx,dz=left.tz+right.tz,len=Math.hypot(dx,dz)
  if(len<1.45||dx*tip.tx+dz*tip.tz<len*.64)return
  const tx=dx/len,tz=dz/len
  const width=left.lane+right.lane-(left.width+right.width)*.5
  const half=Math.min(1.26,Math.min(left.lane,right.lane)-1.312,.415+Math.max(0,width)*.36)
  if(half<.278)return
  const d=tip.d
  // A single Hermite arc meets the tangent on both measured ends.
  // The first tangent is the shared stem, the last bisects both lanes.
  const at=(s,offset)=>{
    const t=s/d,r=1-t
    const p=d*t*r*r,q=-d*r*t*t
    const k=t*t*(3-2*t)
    const dx=6*r*t*tip.tx+(r*r-2*r*t)*e.tx+(t*t-2*t*r)*tx
    const dz=6*r*t*tip.tz+(r*r-2*r*t)*e.tz+(t*t-2*t*r)*tz
    const h=offset/Math.max(.36,Math.hypot(dx,dz))
    return [j.x+tip.tx*d*k+e.tx*p+tx*q+h*dz,j.z+tip.tz*d*k+e.tz*p+tz*q-h*dx]
  }
  return {j,e,d,half,at,tip}
}

export function medianApproaches(nodes,islets){
  const list=[]
  if(!islets.length)return list
  for(const j of nodes){
    if(j.gate)continue
    const e=j.type==='split'?j.in.find(e=>!(e.flags&1)):fanOut(j)
    if(!e||e.over||e.flags&78||!(e.flags&128)||e.n<2||e.n>4)continue
    let best
    for(const a of islets){
      if(a.a>j.x+26||a.c<j.x-26||a.b>j.z+26||a.d<j.z-26)continue
      const q=approach(j,a,e)
      if(q&&(!best||q.d<best.d))best=q
    }
    if(best)list.push(best)
  }
  return list
}

// TCD Manual part 5, table 6-3 and figures 6-3/6-4. A 150 mm white
// urban centre-line continues into the tapered flush island. Hatching
// follows the curve and stops before the raised concrete.
export function medianGuide(g,p,from,axis){
  const {at,d,half}=p
  const n=Math.ceil(d/.92)
  const width=s=>from+(half-from)*(s/d)**1.56
  if(!from){
    const limit=Math.min(30,axis.length-.165)
    axis.path(g,0,limit,0,.312,'#ff0000')
    axis.path(g,0,limit,0,.15,'#ff00ff')
  }
  g.save()
  g.setLineDash([])
  g.strokeStyle='#ff00ff'
  g.lineJoin='round'
  g.lineWidth=.129
  g.beginPath()
  for(const side of [-1,1]){
    g.moveTo(...at(0,from*side))
    for(let i=1;i<=n;i++){
      const s=i*d/n
      g.lineTo(...at(s,width(s)*side))
    }
  }
  g.stroke()
  g.beginPath()
  for(let s=d-1.89;s>1.4;s-=4.91){
    const h=width(s)
    if(h<.243)continue
    const l=s-2*h,r=s+2*h
    if(l<.42||r>d-.458)continue
    g.moveTo(...at(l,-width(l)))
    g.lineTo(...at(r,width(r)))
  }
  g.lineWidth=.373
  g.stroke()
  g.restore()
}
