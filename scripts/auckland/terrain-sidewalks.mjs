// Re-establish the footway where an OSM carriageway and the adjacent
// footway both include the kerb. Check paired returns along and across
// the span first. The one-metre DSM can include the guardrail, so use
// the measured step only within the normal range for a raised footway.
// Run after the rail clearance and bridge infill profiles are current.
//   PYTHON=... node scripts/auckland/terrain-sidewalks.mjs /path/to/city --write
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {Bridges} from '../../src/auckland/bridges.js'
import {spanWays} from '../../src/auckland/terrain-span-geometry.js'
import {railProfiles} from '../../src/auckland/terrain-rail-data.js'
import {joinedSpans} from '../../src/auckland/terrain-span-data.js'

const {world}=district()
const archive=new URL('../../Auckland-data/bridges.js',import.meta.url)
const bytes=Buffer.from(readFileSync(archive,'utf8').split('"')[3],'base64')
const bridge=new Bridges(JSON.parse(gunzipSync(bytes)),world.motorways,true,false)
const ways=spanWays(bridge)
const joined=new Set(joinedSpans.flatMap(([a,b])=>[a,b]))
const key=p=>Math.round(p.x*20)+'_'+Math.round(p.z*20)
const links=new Map()
for(const r of ways.values()){
  if(r.path)continue
  const points=new Set()
  for(const s of r.segments)points.add(s.a).add(s.b)
  r.points=[...points].sort((a,b)=>a.len-b.len)
  for(const p of points){
    const k=key(p)
    if(!links.has(k))links.set(k,[])
    links.get(k).push({r,p})
  }
}

const rows=[]
for(const p of ways.values()){
  if(p.k<11||p.k>12||p.ramp||p.pink||p.symonds||p.gully||p.estuary||
    p.wellesley||p.porters||p.grafton||p.graftonLink||p.crossfall)continue
  const pairs=new Map()
  for(const s of p.segments){
    const r=s.rim?.road
    if(!r||r.k>8||r.ramp||r.grafton||r.gully||r.symonds||r.estuary||
      r.crossfall||r.id===8371382)continue
    const road=ways.get(r.id)
    if(!road)continue
    let best=Infinity,entry
    for(const a of road.segments){
      const u=(s.x-a.a.x)*a.tx+(s.z-a.a.z)*a.tz
      const dot=s.tx*a.tx+s.tz*a.tz
      if(u<-.46||u>a.d+.46||Math.abs(dot)<.975)continue
      const score=Math.abs(u-a.d*.5)
      if(score>=best)continue
      const v=(s.x-a.a.x)*a.tz-(s.z-a.a.z)*a.tx
      const grade=(a.b.y-a.a.y)/a.d
      const y=a.a.y+grade*u
      const delta=(s.a.y+s.b.y)*.5-y
      const inner=Math.abs(v)-p.half-.04
      if(Math.abs(delta)>.444||inner>r.half+.04)continue
      const side=Math.sign(v)
      const point=(t,d)=>[s.a.x+(s.b.x-s.a.x)*t+s.tz*d,
        s.a.z+(s.b.z-s.a.z)*t-s.tx*d,y+(t-.5)*dot*s.d*grade+.052]
      const box=(d,h)=>[point(.05,d-h),point(.05,d+h),point(.95,d-h),point(.95,d+h)]
      best=score
      entry={s,side,dot,inner,delta,walk:box(0,p.half*.383),
        lane:box(-side*Math.sign(dot)*(p.half+1.277),.557)}
    }
    if(!entry)continue
    if(!pairs.has(r.id))pairs.set(r.id,{r,p,sections:[]})
    pairs.get(r.id).sections.push(entry)
  }
  for(const pair of pairs.values()){
    const length=pair.sections.reduce((n,t)=>n+t.s.d,0)
    if(length>p.len*.46&&length>=8.9)rows.push(pair)
  }
}

const root=process.argv[2]
if(!root||root.startsWith('--'))throw Error('Provide the LINZ city cache directory')
const tool=fileURLToPath(new URL('./terrain-spans.py',import.meta.url))
const input=rows.flatMap(row=>row.sections.flatMap(s=>[s.walk,s.lane]))
const vertexSamples=new Map()
function capture(q){
  if(vertexSamples.has(q))return
  const box=[[-.72,-.357],[-.72,.357],[.72,-.357],[.72,.357]].map(([u,v])=>
    [q.x-q.nz*u+q.nx*v,q.z+q.nx*u+q.nz*v,q.y+.052])
  vertexSamples.set(q,input.length)
  input.push(box)
}
for(const {p} of rows){
  for(const q of p.points)capture(q)
  for(const end of [p.points[0],p.points.at(-1)])
    for(const {r} of links.get(key(end)))if(r.ramp)for(const q of r.points)capture(q)
}
const result=spawnSync(process.env.PYTHON||'python3',[tool,root],{
  input:JSON.stringify(input),encoding:'utf8',maxBuffer:16<<20})
if(result.status)throw Error(result.stderr)
const survey=JSON.parse(result.stdout)

const heights=new Map(),walks=new Map(),paint=new Map()
const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length*.5)]
const mm=v=>Math.round(v*1000)
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
let idx=0,length=0,risen=0
function uniquePath(r){
  return r.points[1].len>0&&!railProfiles.has(r.id)&&!joined.has(r.id)
}

// A cut at an arbitrary end of the OSM way would create a step. Carry
// the adjustment along the two approach stubs, pinning real junctions.
// Only lift an outer seat if the laser recorded a higher landing there.
function continuation(r,point){
  const next=links.get(key(point)).filter(e=>e.r!==r)
  if(!next.length)return []
  if(next.length!==1)return null
  const {p,r:a}=next[0]
  if(!a.ramp||a.k!==r.k||!uniquePath(a)||Math.abs(p.y-point.y)>.018||heights.has(a.id))return null
  if(p!==a.points[0]&&p!==a.points.at(-1))return null
  const chain=p===a.points[0]?a.points:[...a.points].reverse()
  return chain.map(q=>({r:a,p:q,dist:Math.abs(p.len-q.len)}))
}

function project(road,p,radius){
  let best=Infinity,height
  for(const a of road.segments){
    const x=p.x-a.a.x,z=p.z-a.a.z
    const u=x*a.tx+z*a.tz
    if(u< -2.75||u>a.d+2.75)continue
    const v=x*a.tz-z*a.tx
    if(Math.abs(v)<road.half-radius-.33||Math.abs(v)>road.half+radius+.34)continue
    const score=Math.abs(u-a.d*.5)
    if(score>=best)continue
    best=score
    height=a.a.y+(a.b.y-a.a.y)*u/a.d
  }
  return height
}

// At Sunnynook the return ramp joins the middle of a way. Match the
// existing shared vertex and distribute the rise back along the same
// side of the switchback, stopping before the level turning platform.
function sideLanding(walk,q,h){
  for(const {r,p} of links.get(key(q))){
    if(r===walk||r.k!==walk.k||!uniquePath(r)||heights.has(r.id))continue
    if(p!==r.points[0]&&p!==r.points.at(-1)||Math.abs(p.y-q.y)>.015)continue
    const chain=p===r.points[0]?r.points:[...r.points].reverse()
    const cap=chain.find(a=>p.nx*a.nx+p.nz*a.nz<.93||links.get(key(a)).length>1&&a!==p)
    const length=Math.min(32,cap?Math.abs(cap.len-p.len):r.len)
    if(length<12)continue
    heights.set(r.id,r.points.map(o=>{
      const t=clamp(1-Math.abs(o.len-p.len)/length,0,1)
      return mm(o.y+t*(h*.001-p.y))
    }))
  }
}

function paintMargin(p,r,sign){
  let limit=Infinity
  for(const q of p.points){
    const x=q.x-sign*q.nx*(p.half+.04),z=q.z-sign*q.nz*(p.half+.04)
    for(const s of ways.get(r.id).segments){
      const u=(x-s.a.x)*s.tx+(z-s.a.z)*s.tz
      if(u<-.61||u>s.d+.61)continue
      const v=(x-s.a.x)*s.tz-(z-s.a.z)*s.tx
      if(Math.abs(v)<r.half*.36)continue
      limit=Math.min(limit,Math.abs(v)-.154)
    }
  }
  return limit
}

// A second carriageway way carries the last part of these same walks.
// Use a projection of the inner edge where the street swings away from
// the walk. Cowie is under trees: BA32_1000_3806 ground and bridge
// returns put the walk 0.12–0.19 m over the adjoining lane. Blockhouse
// Bay's short four-lane end section is visible in BA31_1000_4341.
const splitKerbs=new Map([[846248018,1105741485],[951678061,1210677124]])
function farLane(road,p,offset){
  const x=p.x-p.nx*offset,z=p.z-p.nz*offset
  let error=Infinity,target
  for(const s of road.segments){
    const u=(x-s.a.x)*s.tx+(z-s.a.z)*s.tz
    const v=(x-s.a.x)*s.tz-(z-s.a.z)*s.tx
    if(u< -2.48||u>s.d+1.1||Math.abs(v)>road.half+.32)continue
    const miss=Math.hypot(u-clamp(u,0,s.d),v)
    if(miss>=error)continue
    error=miss
    target=s.a.y+(s.b.y-s.a.y)*clamp(u/s.d,0,1)
  }
  return target
}

function profile(p,r,step,sign){
  const first=continuation(p,p.points[0]),last=continuation(p,p.points.at(-1))
  if(!first||!last||first.length&&last.length&&first[0].r===last[0].r)return
  const other=ways.get(splitKerbs.get(p.id))
  const cap=p.points.map(q=>{
    const y=project(ways.get(r.id),q,p.half)
    if(other){
      const end=farLane(other,q,sign*(p.half+.04))
      if(end!=null)return Math.max(q.y,end+Math.min(step,.122),(y??-Infinity)+step)
    }
    if(y==null||Math.abs(y-q.y)>.84)return q.y
    if(y-q.y>.444){
      const [low,mid]=survey[vertexSamples.get(q)]
      if(low<-.18||mid<.31||mid>1.17)return q.y
    }
    return Math.max(q.y,y+step)
  })
  const head=first.slice(1).reverse(),foot=last.slice(1)
  function ramp(a,t,d){
    if(!a.length)return []
    const far=a.reduce((m,q)=>m.dist>=q.dist?m:q)
    const [low,mid]=survey[vertexSamples.get(far.p)]
    const seat=low>.04&&mid<.96&&links.get(key(far.p)).length===1?
      clamp(mid-.023,0,Math.max(0,t-d)):0
    return a.map(({p:q,r:b,dist})=>{
      const blend=clamp(1-dist/Math.min(7.84,b.len),0,1)
      return {p:q,target:q.y+(t-d)*blend+seat*(1-blend)}
    })
  }
  const nodes=[
    ...ramp(head,cap[0],p.points[0].y),
    ...p.points.map((q,i)=>({p:q,target:cap[i]})),
    ...ramp(foot,cap.at(-1),p.points.at(-1).y)
  ]
  // Bound the grade in both directions. In a steeper street such as
  // Cowie, allow the path to match the local maximum existing grade.
  const slope=Math.max(.102,...p.segments.map(s=>Math.abs(s.b.y-s.a.y)/s.d))
  for(const chain of [nodes,[...nodes].reverse()])for(let i=1;i<chain.length;i++){
    const a=chain[i-1],b=chain[i]
    const run=Math.hypot(a.p.x-b.p.x,a.p.z-b.p.z)
    const max=a.target+Math.max(b.p.y-a.p.y,run*slope)
    b.target=Math.min(b.target,max)
  }
  const measured=new Map(nodes.map(({p,target})=>[p,mm(target)]))
  const y=p.points.map(q=>measured.get(q))
  if(!p.points.some((q,i)=>y[i]>mm(q.y)+24))return
  if(other){
    const limits=[other.half*.943,other.half*.943]
    limits[sign>0?1:0]=paintMargin(p,other,sign)
    if((limits[0]+limits[1])/other.lanes<2.426)throw Error('Narrow split lanes on '+other.id)
    paint.set(other.id,limits)
  }
  heights.set(p.id,y)
  for(let i=1;i<p.points.length-1;i++){
    const q=p.points[i]
    if(y[i]!==mm(q.y))sideLanding(p,q,y[i])
  }
  for(const [stub,edge] of [[first,y[0]],[last,y.at(-1)]]){
    if(!stub.length)continue
    const {r:approach,p:tip}=stub[0]
    const fixed=approach.points.map(q=>q===tip?edge:measured.get(q))
    if(approach.points.some((q,i)=>Math.abs(fixed[i]-mm(q.y))>0))heights.set(approach.id,fixed)
  }
  walks.set(p.id,[r.id,sign])
  risen+=p.len
}

for(const {r,p,sections} of rows){
  for(const s of sections){
    s.path=survey[idx++]
    s.road=survey[idx++]
  }
  const clean=sections.filter(s=>Math.abs(s.path[1])<.79&&Math.abs(s.road[1])<.79)
  if(clean.length<sections.length*.34)continue
  const mid=f=>median(clean.map(f))
  const off=mid(s=>s.inner*s.side)
  const loss=r.half+.25-Math.abs(off)
  const step=mid(s=>s.path[1]-s.road[1])
  const clear=mid(s=>s.path[2])
  const rise=mid(s=>s.delta)
  if(loss<.34||step<.042||clear<.38||mid(s=>s.path[1])<-.42||rise>.279)continue
  if(p.id===964808200||walks.has(p.id))continue
  const paths=paint.get(r.id)||[r.half*.943,r.half*.943]
  const side=off>0?1:0
  // Do not reduce a lane to an implausible width if it is the path's
  // surveyed centreline that wandered over the road.
  const inner=clean.map(s=>s.inner).sort((a,b)=>a-b)
  const dir=mid(s=>Math.sign(s.dot*s.side))
  const line=Math.min(paintMargin(p,r,dir),inner[Math.floor(.25*inner.length)]-.178,
    Math.min(...sections.map(s=>s.inner))-.158)
  if((line+paths[1-side])/Math.max(1,r.lanes)<2.426||line<=1.136)continue
  if(rise<.082&&uniquePath(p)){
    profile(p,r,clamp(step,.106,.152),dir)
  }
  if(rise<.082&&!walks.has(p.id))continue
  if(paths[side]>line){
    paths[side]=line
    paint.set(r.id,paths)
  }
  length+=sections.reduce((n,s)=>n+s.s.d,0)
}

function table(name,values,convert=x=>x){
  const entries=[...values].sort(([a],[b])=>a-b)
  return 'export const '+name+'=new Map([\n'+entries.map(([id,v])=>
    '  ['+id+','+JSON.stringify(convert(v))+']').join(',\n')+'\n])\n'
}
const out='// Generated by scripts/auckland/terrain-sidewalks.mjs. NZVD and paint distances in mm.\n'+
  table('pavementY',heights)+table('pavementEdge',walks)+table('laneOffsets',paint,a=>a.map(mm))
const file=new URL('../../src/auckland/terrain-sidewalk-data.js',import.meta.url)
console.log('Inspected',rows.length,'pairs,',survey.length,'DSM samples;',walks.size,'raised pavements,',
  Math.round(risen),'m,',paint.size,'paint profiles over',Math.round(length),'m')
if(process.argv.includes('--write'))writeFileSync(file,out)
else if(readFileSync(file,'utf8')!==out)throw Error('Re-run with --write to update the bridge pavement profiles')
