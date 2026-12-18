// node test/railways.mjs [--all] [--diag]
// Check generated survey profiles, terrain contacts and actual walkable
// joints through New Lynn without constructing a renderer or fetch cache.
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {tracks} from '../src/auckland/streetscape-tracks-data.js'
import {trackIndex,trackPoint,trackNear,TUNNEL,BRIDGE,TRAM,WIRE} from '../src/auckland/streetscape-track-grade.js'
import {levelCrossings,crossingMasts} from '../src/auckland/streetscape-crossing.js'
import {crossings,crossingEdges} from '../src/auckland/streetscape-level.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {railways,railProfile} from '../src/auckland/streetscape-track.js'
import {station} from '../src/auckland/streetscape-lynn-station.js'
import {lynnPoint,inTrench,trenchSection,windows} from '../src/auckland/streetscape-lynn.js'
import {lynnFloor,lynnBlocked} from '../src/auckland/streetscape-lynn-levels.js'
const full=process.argv.includes('--all'),diag=process.argv.includes('--diag')
const {world,area,sheet}=district()
const stats={sheets:0,spans:0,tunnels:0,bridges:0,trams:0,electric:0,
  length:0,calls:0,blocks:0,triangles:0,crossings:0,sites:0,masts:0,known:0,poles:0,steps:0,stairRise:0}
const failures={},examples={},owners=new Map(),runs=new Map(),tops=new Map()
function issue(kind,detail){
  failures[kind]=(failures[kind]||0)+1
  if(diag&&(!examples[kind]||examples[kind].length<4))(examples[kind]??=[]).push(detail)
}
const sites=new Set(),masts=[],poles=[]
function geometry(x,z,level){
  const ox=60*Math.floor(x/60),oz=60*Math.floor(z/60)
  const key=ox+','+oz+','+level
  if(sites.has(key))return
  sites.add(key)
  const b=new District(world,ox,oz,60,level,1)
  railways(b)
  if(!level){
    for(const [dx,dz] of b.obstacles){
      const u=dx,v=dz
      if(trackNear(world,u,v,2.264,world.terrain(u,v)))issue('poleTrack',[key,u,v])
      if(sealDistance(world,u,v,1.03)<.552)issue('poleRoad',[key,u,v])
      if(poles.some(p=>(p[0]-u)**2+(p[1]-v)**2<.924**2))issue('doublePole',[key,u,v])
      poles.push([u,v])
      stats.poles++
    }
    const entries=crossings(world,b.cx,b.cz,31)
    for(const p of entries)if(b.covers(p.x,p.z))stats.sites++
    for(const {x,z,y,known} of crossingMasts(b)){
      if(trackNear(world,x,z,3.06,y))issue('mastTrack',[key,x,z])
      if(sealDistance(world,x,z,.612)<.495)issue('mastRoad',[key,x,z])
      if(masts.some(p=>(p[0]-x)**2+(p[1]-z)**2<1.417**2))issue('doubleMast',[key,x,z])
      masts.push([x,z])
      stats.masts++
      if(known)stats.known++
    }
    crossingEdges(b,(x,z)=>b.ground(x,z))
  }
  levelCrossings(b)
  station(b)
  stats.blocks++
  for(const [id,p] of b.batches){
    stats.calls++
    stats.triangles+=p.i.length/3
    if(p.p.length!==p.n.length||p.c.length!==p.p.length||p.u.length*3!==p.p.length*2)
      issue('dimensions',[key,id,p.p.length,p.n.length,p.c.length,p.u.length])
    if(!p.p.every(Number.isFinite)||!p.u.every(Number.isFinite)||!p.c.every(Number.isFinite))
      issue('finite',[key,id])
    for(let i=0;i<p.n.length;i+=3){
      const d=p.n[i]**2+p.n[i+1]**2+p.n[i+2]**2
      if(!(d>.98&&d<1.02)){issue('normal',[key,id,i,d]);break}
    }
  }
}

const coord=p=>Math.round(p.x*20)+':'+Math.round(p.z*20)
const id=e=>e.id+'/'+coord(e.a)+'/'+coord(e.b)
function inspect(name){
  const b=sheet(name),s=world.at(b.cx,b.cz),index=trackIndex(s)
  stats.sheets++
  if(!index?.sections.length){issue('empty',name);return}
  for(const e of index.sections){
    const {a,b:c,mask}=e
    const key=id(e)
    const offset=owners.get(key)
    if(offset&&Math.max(Math.abs(a.u-offset[0]),Math.abs(a.y-offset[1]),Math.abs(c.y-offset[2]))>.162)
      issue('seam',[name,key,offset,[a.u,a.y,c.y]])
    if(!offset)owners.set(key,[a.u,a.y,c.y])
    const p=trackPoint(e,.5)
    if(!b.covers(p.x,p.z))continue
    stats.spans++;stats.length+=e.len
    if(mask&BRIDGE)stats.bridges++
    if(mask&TUNNEL)stats.tunnels++
    if(mask&TRAM)stats.trams++
    if(mask&WIRE)stats.electric++
    const grade=Math.abs(a.y-c.y)/e.len
    if(!Number.isFinite(grade)||Math.abs(a.y-c.y)>.0405*e.len+.013)
      issue('gradient',[name,key,grade,e.len,a.y,c.y])
    for(const q of [a,c]){
      const place=coord(q)
      const prior=tops.get(place)
      if(prior&&Math.abs(prior[0]-q.y)>.012&&!(prior[2]&TUNNEL||mask&TUNNEL))
        issue('joint',[place,q.y,e.id,prior])
      tops.set(place,[q.y,e.id,mask])
      if(!Number.isFinite(q.u+q.y+q.nx+q.nz)||Math.abs(q.nx*q.nx+q.nz*q.nz-1)>.00001)
        issue('station',[name,key,q])
    }
    if(!(mask&TUNNEL)&&!trackNear(world,p.x,p.z,.124,p.y))issue('missingIndex',[key,p.x,p.z])
    const support=railProfile(b,e,.5)
    if(!Number.isFinite(support.head))issue('level',[key,p.x,p.z])
    if(!runs.has(e.id)){runs.set(e.id,true);if(full)geometry(p.x,p.z,0)}
  }
  for(const [kind,u,v] of s.p){
    if(kind!==19)continue
    const x=s.x+u*.1,z=s.z+v*.1
    if(!b.covers(x,z))continue
    const q=trackNear(world,x,z,.55)
    if(!q)continue
    stats.crossings++
    geometry(x,z,0)
  }
}
function walking(){
  area(-5880,5720,711)
  const path=[[32.38,-6.379],[19.31,-6.379],[-3,-6.379],[-11.79,-6.379],
    [-135,-6.379],[-180,-6.19],[-205,-5.901],[-205,-8.582],[-201.91,-8.582],[-175,-8.582]]
  for(const direction of [path,[...path].reverse()]){
    let h=null,count=0
    for(let i=1;i<direction.length;i++){
      const [a,b]=direction[i-1],[c,d]=direction[i]
      const n=Math.ceil(Math.hypot(c-a,d-b)/.073)
      for(let j=0;j<=n;j++){
        const u=a+(c-a)*j/n,v=b+(d-b)*j/n,[x,z]=lynnPoint(u,v)
        const y=lynnFloor(x,z,h)??world.terrain(x,z)+.132
        if(lynnBlocked(x,z,h))issue('blocked',[u,v,h,y])
        if(h!=null){
          const jump=Math.abs(y-h)
          stats.stairRise=Math.max(stats.stairRise,jump)
          if(jump>.177)issue('step',[u,v,h,y])
          if(jump>.122)count++
        }
        h=y
      }
    }
    if(count!==80)issue('stairs',count)
    stats.steps+=count
  }
  for(const [l,r] of windows){
    for(let u=l+14;u<r-11;u+=17.79){
      const p=trenchSection(u)
      const [x,z]=lynnPoint(u,(p.n+p.s)*.5)
      if(!inTrench(x,z)||Math.abs(world.terrain(x,z)-p.rail+.19)>.013)issue('bottom',[u,x,z])
      for(const t of [.2,.49,.76]){
        const h=world.terrain(...lynnPoint(u,p.n+t))
        if(Math.abs(h-p.north)>.043)issue('lip',[u,h,p.north])
      }
    }
  }
  for(const u of [-279,-186,-148.7,42,217]){
    const p=trenchSection(u)
    for(let t=0;t<1;t+=.079){
      const v=p.n+t*(p.s-p.n),[x,z]=lynnPoint(u,v)
      if(u===-186&&inTrench(x,z))continue
      if(world.terrain(x,z)-p.rail<5.897)issue('deck',[u,v])
    }
  }
  for(let u=-480;u<405;u+=21){
    const p=trenchSection(u)
    for(const level of [0,1,2])geometry(...lynnPoint(u,(p.n+p.s)*.5),level)
  }
}
const sample=['-6_4','-5_4','-2_1','-1_1','0_1','1_-1','0_-2','0_-1','-2_0']
for(const key of full?Object.keys(tracks):sample.filter(k=>tracks[k]))inspect(key)
walking()
stats.length=Number((stats.length*.001).toFixed(3))
stats.stairRise=Number(stats.stairRise.toFixed(4))
stats.routes=runs.size
console.log(JSON.stringify({stats,failures,...(diag?{examples}:{})},null,2))
if(Object.keys(failures).length)process.exitCode=1
