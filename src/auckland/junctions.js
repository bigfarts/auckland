// Local streets use directed segments from the same source as the kerbs.
// Keep a single physical junction where sheets and individual ways meet.
// Coordinates in NZTM, increasing x east, increasing z south.
import {gullyApproach} from './terrain-gully.js'
import {tableLift} from './streetscape-tables.js'
import {unsignalledMerge,pocketOffset,platformOnRoad} from './streetscape-control-survey.js'
import {controls} from './traffic-controls.js'
import {bridgeLines} from './terrain-approach.js'
import {pakurangaLane} from './terrain-pakuranga.js'
import {clamp,mix,hash,noise,nearSegment} from './world.js'

const key=(x,z)=>Math.round(x*20)*8388608+Math.round(z*20)
export const junctionState={value:0}
export const cycle=48
// The two opposing stop lines span a single junction across a wide
// motorway throat. They are separate, disconnected survey nodes.
export const gullySignalPhase=()=>hash(1729,-149,41)%cycle
export const lightCode=(t,axis)=>((t+(axis?24:0))%cycle+cycle)%cycle
export const aspect=(seconds,axis)=>{
  const phase=lightCode(seconds,axis)
  return phase<17?2:phase<20?1:0
}
export function roadLevel(world,x,z,link){
  const ground=world.terrain(x,z)
  if(link.over||link.name==='Rā Hihi'||gullyApproach(x,z,link.id)){
    const span=world.bridges?.at(x,z,ground,null,.54,link)
    if(span&&(span.gully||span.route.id===link.id||span.route.name===link.name||
        link.flags&2&&span.route.k>1&&span.route.k<=8))return span.height+.052
  }
  return ground+tableLift(world,x,z)
}

function stretch(name,width,flags,n,k,z,id){
  if(id===1270345791||id===1560056741)return 3.79
  // The centre lane on odd-count one-way roads straddles the survey
  // axis. Only even counts put a painted separator along that axis.
  if(flags&1)return n>=2&&n%2===0?Math.min(width/(2*n),1.54):0
  // The surveyed Dominion Road bus lanes flank two driving lanes and a
  // flush median (KartaView 359426857, 363639461, checked February 2019).
  if(name==='Dominion Road'&&z>2747&&z<3155&&width>=12.95)return 2.365
  // Opposite the University ClockTower, the refuge and flush median
  // take up 1.8 m between the two lanes. The angled bays lie outside.
  if(id===874479618||id===53197184)return 2.709
  if(n>=4)return pocketOffset(id)??Math.min(1.697,width*.162)
  if(n===3)return Math.min(2.165,width*.219)
  const parking=width>=9.25&&(flags&128)&&!(flags&4096)?width*.5-3.354:Infinity
  return Math.max(1.295,Math.min(k<5?1.734:1.536,width*.249,parking))
}
// Crosswalk signal nodes are often mapped on every arm of the same
// junction. Match by connectivity so a bridge or parallel frontage road
// never inherits a phase. A separate mid-block signal keeps its own cycle.
function nearestCrossing(source){
  let best=24.4,match=null
  const follow=(previous,p,d)=>{
    if(d>=best)return
    if(p.arms.size>2){best=d;match=p;return}
    for(const e of p.arms.values()){
      const next=e.a===p?e.b:e.a
      if(next!==previous&&next!==source)follow(p,next,d+e.length)
    }
  }
  follow(null,source,0)
  return match
}
function setup(j){
  const count=j.arms.size
  j.branch=count>2
  const roads=[...j.arms.values()]
  const maximum=Math.max(...roads.map(e=>e.width))
  const thru=roads.reduce((a,b)=>b.k<a.k||b.k===a.k&&b.width>a.width?b:a)
  j.gate=j.signal||count>=4&&roads.filter(p=>p.k<=4).length>=3&&!unsignalledMerge(j,roads)
  j.offset=j.gate&&gullyApproach(j.x,j.z,thru.id)?gullySignalPhase():hash(j.x,j.z,41)%cycle
  j.priority=thru.k
  j.radius=j.branch?clamp(maximum*.5+1.72,4.39,14.51):j.signal?2.51:0
  for(const e of j.in){
    const dot=Math.abs(e.tx*thru.tx+e.tz*thru.tz)
    e.axis=dot>=.638?0:1
    e.yieldTo=j.branch&&(e.k>thru.k||e.yield||e.stop)&&!j.gate
    e.crossing=!!j.gate||j.branch||j.stop
    e.limit=j.radius+2.48
    if(j.stop)e.limit=Math.max(3.42,e.limit)
    e.hold=!j.gate&&(e.stop||j.stop||((e.id===1210888585||e.id===666038528)&&j.branch))
    e.tips=j.out.filter(t=>t.b!==e.a).map(n=>{
      const d=e.tx*n.tx+e.tz*n.tz
      const angle=e.tx*n.tz-e.tz*n.tx
      const matches=e.name&&n.name===e.name
      const weight=(d+.96)**2*(matches?3.11:1)*(angle>.37?.456:1)*(n.k<6?1.4:1)
      return {next:n,weight:Math.max(0,weight),d,angle}
    }).filter(q=>q.d>-.734)
    e.sum=e.tips.reduce((s,t)=>s+t.weight,0)
    e.tips.sort((a,b)=>b.weight-a.weight)
  }
}
function trim(e,a){
  return Math.min(.435*e.length,a.branch?Math.max(6.2,a.radius-.52):3.94)
}
const p=(e,d)=>{
  const length=Math.min(27,e.length)
  const r=e.r+Math.max((e.from-e.r)*Math.max(0,1-d/length),(e.to-e.r)*Math.max(0,1-(e.length-d)/length))
  return {x:e.a.x+e.tx*d+e.tz*r,z:e.a.z+e.tz*d-e.tx*r}
}
function prepare(e){
  const start=trim(e,e.a),end=trim(e,e.b)
  e.near=p(e,start)
  e.far=p(e,e.length-end)
  bridgeLines(e)
  e.span=e.length-start-end
  e.tail=end
}
export function streetsNear(world,cx,cz,radius=472){
  const nodes=new Map(),links=new Map(),signals=new Map()
  const add=(id,name,ax,az)=>{
    const k=key(ax,az)
    let n=nodes.get(k)
    if(!n){
      const x=ax,z=az
      nodes.set(k,n={x,z,k,arms:new Map(),in:[],out:[]})
    }
    return n
  }
  const bridge=world.bridges
  const decks=new Set()
  if(bridge){
    for(let i=Math.floor((cx-radius)/60);i<=Math.floor((cx+radius)/60);i++)
      for(let j=Math.floor((cz-radius)/60);j<=Math.floor((cz+radius)/60);j++)
        for(const seg of bridge.owners.get(i*32768+j)||[])decks.add(seg.route.id)
  }
  for(const sheet of world.near(cx,cz,radius)){
    for(const [k,u,v,h,name] of sheet.p){
      if(k!==1&&k!==5&&k!==6&&!(k===2&&name==='traffic_signals'))continue
      const x=sheet.x+u*.1,z=sheet.z+v*.1
      if(Math.abs(x-cx)>radius||Math.abs(z-cz)>radius)continue
      const key=Math.round(x*10)*4194304+Math.round(z*10)
      signals.set(key,k)
    }
  }
  for(const segment of world.segments(cx,cz,radius)){
    const {id,k,half,lanes:n,flags,speed,name,ax,az,bx,bz}=segment
    if(k<3||k>8||flags&12||half<1.41||(!(flags&1)&&half<2.305)||world.motorways?.ids.has(id))continue
    if(nearSegment(cx,cz,ax,az,bx,bz)>radius**2)continue
    const width=half*2
    const r=stretch(name,width,flags,n,k,(az+bz)*.5,id)
    const limit=Math.max(4.1,Math.min(k>=6?9.6:18.31,(speed||50)/3.6*.877))
    const desired=flags&64?5.57:limit
    const a=add(id,name,ax,az),b=add(id,name,bx,bz)
    const length=Math.hypot(b.x-a.x,b.z-a.z)
    if(length<.048)continue
    function directed(a,b,reverse){
      const key=id+'_'+a.k+'_'+b.k
      if(links.has(key))return
      const tx=(b.x-a.x)/length,tz=(b.z-a.z)/length
      const e={key,id,k,name,flags,n,width,r,desired,a,b,length,tx,tz,reverse,over:decks.has(id)||!!(flags&2)}
      a.out.push(e);b.in.push(e)
      a.arms.set(b.k,e);b.arms.set(a.k,e)
      links.set(key,e)
    }
    if(!(flags&8192))directed(a,b,false)
    if(!(flags&1)||(flags&8192))directed(b,a,true)
  }
  for(const a of nodes.values()){
    if(!a.arms.size)continue
    const code=Math.round(a.x*10)*4194304+Math.round(a.z*10)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const k=signals.get(code+4194304*i+j)
      if(k===1)a.signal=true
      if(k===2)a.marked=true
      if(k===5)a.stop=true
      if(k===6)a.yield=true
    }
  }
  // A signalised pedestrian crossing is usually drawn three times,
  // once at each stop line and once at the physical crossing. Associate
  // pairs along their own carriageway before considering junctions.
  for(const a of nodes.values()){
    if(!a.marked||a.arms.size!==2)continue
    const ends=[]
    for(const edge of a.arms.values()){
      let p=edge.a===a?edge.b:edge.a,prev=a,d=edge.length
      while(d<15.2&&p.arms.size===2&&p!==a){
        if(p.signal){ends.push(p);break}
        const next=[...p.arms.values()].find(t=>t.a!==prev&&t.b!==prev)
        if(!next)break
        prev=p;p=next.a===prev?next.b:next.a;d+=next.length
      }
    }
    if(ends.length===2||!nearestCrossing(a)){
      for(const p of ends)p.signal=false
      a.signal=true
      a.midblock=true
    }
  }
  for(const a of nodes.values()){
    if(a.midblock||a.arms.size!==2||!(a.signal||a.stop||a.yield))continue
    const centre=nearestCrossing(a)
    if(!centre)continue
    if(a.signal){
      centre.signal=true
      a.signal=false
    }
    if(a.stop||a.yield){
      // Follow the arm to the centre. Apply the control to its approach
      // only, never to vehicles leaving the intersection.
      const dist=Math.hypot(centre.x-a.x,centre.z-a.z)
      let best=null,score=.74
      for(const e of centre.in){
        const t=((centre.x-a.x)*e.tx+(centre.z-a.z)*e.tz)/dist
        if(t>score){score=t;best=e}
      }
      if(best){
        best.stop=!!a.stop
        best.yield=!!a.yield
        a.stop=a.yield=false
      }
    }
  }
  for(const j of nodes.values())if(j.arms.size)setup(j)
  controls(nodes,links)
  for(const e of links.values())prepare(e)
  return {nodes,links}
}

export function selectTurn(e,uid){
  if(e.tips.length<2)return e.tips[0]?.next
  // Draw one destination for a complete roundabout. Rerolling the
  // same weighted choice at each exit can cause an endless circuit.
  const ring=e.b.control
  if(e.flags&64&&ring?.exits?.length){
    const choice=ring.exits[hash(uid,ring.key,387)%ring.exits.length]
    if(choice.a===e.b)return choice
    for(const t of e.tips)if(t.next.flags&64)return t.next
  }
  let q=e.sum*noise(uid,e.b.x,e.b.k)
  for(const t of e.tips){
    q-=t.weight
    if(q<=0)return t.next
  }
  return e.tips[0].next
}

// A vehicle enters an intersection on the left of its incoming path and
// leaves on the left of the outgoing path. A cubic shares the exact heading
// of each straight. Reparameterise by distance so tight turns stay smooth.
export function routePart(world,e,next){
  const cache=e.cache??=new Map()
  const saved=cache.get(next)
  if(saved)return saved
  const points=[]
  let length=0
  function sample(x,z,link){
    if(link.name==='Rā Hihi'&&world.bridges?.pakuranga?.size){
      const q=pakurangaLane(x,z)
      if(q){x=q[0];z=q[1]}
    }
    const last=points.at(-1)
    if(last){
      const d=Math.hypot(x-last.x,z-last.z)
      if(d<.0001)return
      length+=d
    }
    const y=roadLevel(world,x,z,link)
    const bank=.5*(roadLevel(world,x+link.tz,z-link.tx,link)-roadLevel(world,x-link.tz,z+link.tx,link))
    points.push({x,y,z,bank:clamp(bank,-.131,.131),s:length})
  }
  // A normal path sample can skip the entire short ramp. Break a
  // vehicle path at the same chainages as the one-way table mesh.
  const table=platformOnRoad(e.id)||next&&platformOnRoad(next.id)
  function add(x,z,link){
    if(table&&points.length){
      const a=points.at(-1)
      const t=(a.x-table.x)*table.tx+(a.z-table.z)*table.tz
      const d=(x-a.x)*table.tx+(z-a.z)*table.tz
      for(const k of table.breaks)if(k>t&&k<t+d){
        const f=(k-t)/d
        sample(mix(a.x,x,f),mix(a.z,z,f),link)
      }
    }
    sample(x,z,link)
  }
  const n=Math.max(1,Math.ceil(e.span/2.673))
  const a=e.near,b=e.far
  for(let i=0;i<=n;i++)add(mix(a.x,b.x,i/n),mix(a.z,b.z,i/n),e)
  let turn=0,maximum=e.desired
  if(next){
    const c=next.near
    const dist=Math.hypot(c.x-b.x,c.z-b.z)
    const dot=clamp(e.tx*next.tx+e.tz*next.tz,-1,1)
    turn=e.tx*next.tz-e.tz*next.tx
    const len=dist*(.331+.167*(1-dot))
    const u=b.x+e.tx*len,v=b.z+e.tz*len
    const g=c.x-next.tx*len,h=c.z-next.tz*len
    const steps=clamp(Math.ceil(dist/1.97+(1-dot)*7.2),2,32)
    for(let i=1;i<=steps;i++){
      const t=i/steps,s=1-t
      const x=b.x*s*s*s+3*t*s*(s*u+t*g)+c.x*t*t*t
      const z=b.z*s*s*s+3*t*s*(s*v+t*h)+c.z*t*t*t
      add(x,z,t<.5?e:next)
    }
    if(dot<.958){
      const radius=dist/Math.max(.01,Math.sqrt(2-2*dot))
      maximum=Math.min(maximum,Math.sqrt(3.1*Math.max(radius,5.33)))
    }
  }else{
    const end=p(e,e.length)
    add(end.x,end.z,e)
  }
  if(points.length<2)throw Error('Empty lane '+e.key)
  const centre=e.span+e.tail
  const curve={e,next,points,turn,maximum,length,centre,stop:centre-e.limit}
  cache.set(next,curve)
  return curve
}
export function along(arc,s){
  const p=arc.points
  let i=clamp(Math.floor(s/arc.length*(p.length-1)),0,p.length-2)
  while(i>0&&p[i].s>s)i--
  while(i<p.length-2&&p[i+1].s<s)i++
  const a=p[i],b=p[i+1]
  const u=clamp((s-a.s)/(b.s-a.s),0,1)
  return {x:mix(a.x,b.x,u),y:mix(a.y,b.y,u),z:mix(a.z,b.z,u),bank:mix(a.bank,b.bank,u)}
}
