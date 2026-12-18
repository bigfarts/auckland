// Off-line traffic assignment on the *same* lane graph the app drives.
// Usage: node scripts/auckland/journeys.mjs <survey cache> [output folder]
// Fit off-peak demand to the NZTA directional counts. Conserve cars all
// the way to another surface-road gate and respect merge time windows.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {Freeways} from '../../src/auckland/freeways.js'
import {linkGraph} from '../../src/auckland/flow.js'
import {timetable,install,timeAt,cycle,headway,period} from '../../src/auckland/motorway-jobs.js'
import {clamp,noise} from '../../src/auckland/world.js'

const root=process.argv[2],base=fileURLToPath(new URL('../../Auckland-data',import.meta.url))
const destination=process.argv[3]||base
const read=id=>gunzipSync(Buffer.from(readFileSync(join(base,id+'.js'),'utf8').split('"')[3],'base64'))
const fw=new Freeways(read('freeways')),links=linkGraph(fw)
const lanes=[...links.values()].flatMap(r=>r.lanes)
const fixed=[...lanes]
const {vertices,signature}=timetable(links,lanes)
for(const l of lanes){l.avoid=[];l.taken=new Uint16Array(period);l.mask=0;l.goal=0}
const volume=JSON.parse(readFileSync(join(root,'highway-demand.json')))
const step=cycle*.046/3600
const population=[...links.values()]
function weight(){
  for(const r of population){
    r.samples=0;r.sum=0;r.people=0
    r.ramp=!!(r.route?.flags&16)
    r.neighbours=new Set()
    const a=r.lanes[0]
    r.middle=a.start
    r.radius=Math.hypot(r.middle.x,r.middle.z)
  }
  for(const r of population){
    for(const l of r.lanes)for(const x of l.from.in){
      if(x.road.ramp!==r.ramp)continue
      x.road.neighbours.add(r)
      r.neighbours.add(x.road)
    }
  }
  for(const [id,count,heavy,q] of volume){
    const r=links.get(id)
    if(!r||q<.18)continue
    const target=count*step
    const use=q*q*(id<0&&id>=-7?5:id===204746304?4:1)
    r.samples+=use
    r.sum+=target*use
  }
  for(const r of population){
    const urban=clamp(1-(r.radius-18000)/37650,0,1)
    r.prior=(r.ramp?3.6+urban*3:5.3+urban*8.7)*r.count
    r.data=r.samples?r.sum/r.samples:r.prior
    r.target=clamp(r.data,1.1,r.count*22)
  }
  // Unobserved sections borrow a density from their neighbours, without
  // propagating mainline counts across an exit or attributing them to it.
  for(let i=0;i<41;i++)for(const r of population){
    let prior=r.prior*.047,factor=.047
    for(const n of r.neighbours){
      const share=Math.min(n.count,r.count)/Math.max(n.count,r.count)
      prior+=n.target*r.count/n.count*share
      factor+=share
    }
    const direct=r.samples*19
    r.target=clamp((r.data*direct+prior)/(direct+factor),1.2,r.count*21)
  }
  for(const r of population){
    const lengthWeight=.16+Math.min(2,r.length/410)
    r.weight=(r.samples*6+.052*lengthWeight)/Math.sqrt(r.count)
    for(const l of r.lanes){
      const f=r.count===1?1:.933+.134*l.ix/(r.count-1)
      l.rate=clamp(r.target/r.count*f,2.16,21)
      l.weight=lengthWeight*(r.ramp?.078:.121)
      l.goal=0
    }
  }
}
weight()
// A lane change must have a gap in *both* traffic streams. Project the
// duration and lateral position of both paths onto the stretch and record
// forbidden differences in entry phase. Include drift, body and mirrors.
function position(l,s){
  if(!l.fromLane)return l.ix
  const t=clamp((s-.5*l.length)/l.blend+.5,0,1)
  return l.ix+(l.toLane.ix-l.ix)*t*t*(3-2*t)
}
function limits(r){
  const choice=r.choices
  for(let i=0;i<choice.length;i++)for(let j=0;j<i;j++){
    const a=choice[i],b=choice[j]
    if(!a.fromLane&&!b.fromLane||Math.abs(a.ix-b.ix)>2)continue
    const offsets=new Set(),n=Math.ceil(r.length/7)
    const clearance=9.42/Math.min(a.v0,a.v1,b.v0,b.v1)+.681
    for(let k=0;k<=n;k++){
      const x=r.length*k/n
      if(Math.abs(position(a,x)-position(b,x))>.914)continue
      const shift=(a.from.phase-b.from.phase)*headway+timeAt(a,x)-timeAt(b,x)
      for(let m=Math.ceil((shift-clearance)/headway);m<=(shift+clearance)/headway;m++){
        offsets.add((m%period+period)%period)
      }
    }
    for(const off of offsets){
      a.avoid.push([b,off])
      b.avoid.push([a,(period-off)%period])
    }
  }
}
for(const r of links.values())if(r.choices.length>r.lanes.length)limits(r)

// Condense unbranched stretches into one allocation decision. Use a
// distinct time offset for each individual lane inside a stretch.
const junctions=[...vertices].filter(v=>v.in.length!==1||v.out.length!==1||v.in[0].avoid.length||v.out[0].avoid.length)
const segments=[],sources=[],sinks=[]
for(const [i,v] of junctions.entries()){
  v.pos=i;v.edges=[]
  if(!v.in.length)sources.push(v)
  if(!v.out.length)sinks.push(v)
}
for(const v of junctions)for(const first of v.out){
  const run=[]
  let k=0,l=first
  while(l){
    run.push(l);k+=l.step
    if(l.to.edges)break
    l=l.to.out[0]
  }
  const part={u:v,v:l.to,step:k%period,run,cost:0,index:segments.length}
  if(run.length>1&&run.some(l=>l.avoid.length))throw Error('Unindexed reservation in condensed stretch')
  segments.push(part)
  v.edges.push(part)
}
// Prevent a low-demand ring road from being counted repeatedly by a
// single trip. Keep the through lanes and discard only the optional
// transfers which close a loop.
const switches=segments.filter(s=>s.run[0].fromLane)
for(const v of junctions)v.edges=v.edges.filter(s=>!s.run[0].fromLane)
let check=0
function reaches(a,b){
  if(a===b)return true
  if(a.visit===check)return false
  a.visit=check
  for(const s of a.edges)if(reaches(s.v,b))return true
  return false
}
let omit=0
for(const s of switches){
  check++
  if(reaches(s.v,s.u)){omit++;continue}
  s.u.edges.push(s)
}
const ordered=[],returns=[]
function visit(v){
  if(v.mark)return
  v.mark=1
  for(const e of v.edges){
    if(e.v.mark===1){e.wrap=true;returns.push(e)}
    else visit(e.v)
  }
  v.mark=2
  ordered.push(v)
}
sources.forEach(visit)
junctions.forEach(visit)
console.log({roads:population.length,lanes:lanes.length,portals:sources.length,exits:sinks.length,
  nodes:junctions.length,segments:segments.length,omit,returns:returns.length,sampled:population.filter(r=>r.samples).length})

const n=junctions.length*period
const prev=new Int32Array(n*2),score=new Float64Array(n*2)
const unavailable=1e8
function cost(run){
  let value=0
  for(const l of run){
    const r=l.road
    const dr=r.people-r.target
    value+=(dr+.5)*r.weight
    for(const p of l.fromLane?[l.fromLane,l.toLane]:[l]){
      const w=l.fromLane?.5:1
      if(p.goal>=24)return unavailable
      const dl=p.goal-p.rate
      value+=(dl+.5*w)*w*p.weight
      if(!p.goal)value-=89*w
      else if(p.goal<3)value-=1.83*w
    }
    if(l.fromLane)value+=1.14
  }
  return value
}

function mark(it,sign){
  let k=it.start,last
  for(const s of it.path){
    const mask=1<<k
    if((s.u.mask&mask)!==0&&sign>0)throw Error('Duplicate departure gate')
    s.u.mask^=mask
    for(const l of s.run){
      if(l.fromLane){
        l.fromLane.goal+=sign*.5
        l.toLane.goal+=sign*.5
      }else l.goal+=sign
      l.road.people+=sign
      for(const [q,m] of l.avoid){
        const gate=(k+m)%period
        q.taken[gate]+=sign
        if(q.taken[gate])q.mask|=1<<gate
        else q.mask&=~(1<<gate)
      }
    }
    k=(k+s.step)%period
    last=s.v
  }
  last.mask^=1<<k
}

function reserve(){
  // Two traversals let a driver take a connector that returns to an
  // earlier branch of the network. No repeated circuits or U-turns.
  for(const s of segments)s.cost=cost(s.run)
  score.fill(unavailable)
  for(let pass=returns.length?0:1;pass<2;pass++){
    for(const q of ordered){
      const base=q.pos*period+pass*n,mask=q.mask
      if(!q.edges.length){
        for(let k=0;k<period;k++)if(!(mask&(1<<k)))score[base+k]=0
        continue
      }
      for(const e of q.edges){
        if((!pass&&e.wrap)||e.cost>=unavailable)continue
        const busy=mask|e.run[0].mask
        const next=e.v.pos*period+(e.wrap?0:pass*n)
        let j=e.step
        for(let k=0;k<period;k++){
          if(!(busy&(1<<k))){
            const t=score[next+j]+e.cost
            if(t<score[base+k]){score[base+k]=t;prev[base+k]=e.index}
          }
          if(++j===period)j=0
        }
      }
    }
  }
  let best=-.055,chosen,slot=0
  for(const q of sources){
    const base=q.pos*period+n
    for(let k=0;k<period;k++){
      const c=score[base+k]
      if(c>=best+.041)continue
      const x=c+.04*noise(k,q.pos)
      if(x<best){best=x;slot=k;chosen=q}
    }
  }
  if(!chosen)return null
  const it={start:slot,path:[]}
  let v=chosen,pass=1
  while(v.edges.length){
    const seg=segments[prev[pass*n+v.pos*period+slot]]
    if(seg.wrap)pass=0
    it.path.push(seg)
    v=seg.v
    slot=(slot+seg.step)%period
  }
  mark(it,1)
  return it
}

let people=[]
function fill(){
  for(let i=0;i<4800;i++){
    const p=reserve()
    if(!p)break
    people.push(p)
  }
}
function audit(){
  const sections=population.filter(r=>r.samples>.3)
  const expected=sections.reduce((a,r)=>a+r.target,0),err=sections.reduce((a,r)=>a+Math.abs(r.people-r.target),0)
  const unused=fixed.filter(l=>!l.goal).length
  return {people:people.length,unused,error:(100*err/expected).toFixed(2)+'%',
    bridge:[-7,-6,-5,-4,204746304].map(k=>links.get(k).people).join(' ')}
}
console.time('itineraries')
fill()
console.log('initial',audit())
for(let round=0;round<+(process.env.ROUNDS||12);round++){
  const kept=[]
  for(const [i,p] of people.entries()){
    if(noise(i,round,9853)<.17)mark(p,-1)
    else kept.push(p)
  }
  people=kept
  fill()
  if(round%4===3)console.log('refit',round+1,audit())
}
console.timeEnd('itineraries')
console.log('final',audit())
const plan=[signature&65535,signature>>>16]
for(const it of people){
  const lines=it.path.flatMap(s=>s.run.map(l=>l.index))
  plan.push(it.start,lines.length,...lines)
}
for(const v of vertices)v.mask=0
const binary=new Uint16Array(plan)
const result=Buffer.from(binary.buffer)
const all=install(lanes,signature,result)
console.log('active',Math.round(lanes.reduce((s,l)=>s+l.duration*l.load,0)/cycle),
  'max distance km',Math.max(...all.map(j=>j.length*.001)).toFixed(2))
const zip=gzipSync(result,{level:9}).toString('base64')
writeFileSync(join(destination,'journeys.js'),'globalThis.loadAuckland("journeys","'+zip+'");\n')
