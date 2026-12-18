// Resolve coincident use of a single track or a turnout in the feed.
// Run once in the compiler, never while exploring. Importing the exact
// runtime movement law keeps the check consistent with the renderer.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {Timetable} from '../../src/auckland/train-schedule.js'

const limit=100,spacing=10,margin=2.841
const square=(x,z)=>x*x+z*z
const cell=(i,j)=>i*8192+j
const marker=(x,z,y)=>Math.round(1000*x)+' '+Math.round(1000*z)+' '+Math.round(1000*y)

function railSites(routes){
  // Stations and bends are always sampled. Between them use short
  // spans, attaching every nearby swept path to the same occupancy
  // marker. The height test separates flyovers from actual switches.
  const sites=new Map(),grid=new Map()
  for(const route of routes){
    const d=route.chain
    for(let i=0;i<d.length-1;i++){
      const a=route.path[i],b=route.path[i+1],length=d[i+1]-d[i]
      const n=Math.ceil(length/spacing)
      for(let j=0;j<n;j++){
        const u=j/n
        const x=a.x+u*(b.x-a.x),z=a.z+u*(b.z-a.z),y=a.y+u*(b.y-a.y)
        const id=marker(x,z,y)
        if(sites.has(id))continue
        const s={x,y,z,paths:new Map()}
        sites.set(id,s)
        const k=cell(Math.floor(x/20),Math.floor(z/20))
        if(!grid.has(k))grid.set(k,[])
        grid.get(k).push(s)
      }
    }
  }
  for(const route of routes){
    const d=route.chain
    for(let k=0;k<d.length-1;k++){
      const a=route.path[k],b=route.path[k+1],len=d[k+1]-d[k]
      const dx=b.x-a.x,dz=b.z-a.z
      for(let i=Math.floor((Math.min(a.x,b.x)-margin)/20);i<=Math.floor((Math.max(a.x,b.x)+margin)/20);i++)
        for(let j=Math.floor((Math.min(a.z,b.z)-margin)/20);j<=Math.floor((Math.max(a.z,b.z)+margin)/20);j++){
          const nearby=grid.get(cell(i,j))
          if(!nearby)continue
          for(const p of nearby){
            const v=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.z-a.z)*dz)/(len*len)))
            const s=d[k]+v*len
            if(s< -route.half-1||s>route.end+route.half+1||Math.abs(p.y-a.y-v*(b.y-a.y))>4.15)continue
            const error=square(p.x-a.x-v*dx,p.z-a.z-v*dz)
            if(error>margin*margin||p.paths.has(route)&&p.paths.get(route).error<=error)continue
            p.paths.set(route,{s,error,x:a.x+v*dx,z:a.z+v*dz})
          }
        }
    }
  }
  return sites.values()
}
function conflicts(table){
  if(table.schedules.length>32)throw Error('More than 32 daily rail calendars')
  const n=table.services.length,masks=new Uint32Array(n),routes=new Map()
  for(const trip of table.services){
    if(!routes.has(trip.route))routes.set(trip.route,[])
    routes.get(trip.route).push(trip)
  }
  table.schedules.forEach((list,i)=>{for(const id of list)masks[id]|=1<<i})
  const pairs=new Map(),slots=[]
  let sites=0,checks=0
  for(const site of railSites(table.routes)){
    let k=0
    sites++
    for(const [route,{s,x,z}] of site.paths){
      // Add half a site interval to the train length so consecutive
      // tested sections cover the whole swept volume.
      const half=route.half+spacing*.5+1
      for(const trip of routes.get(route)){
        const row=slots[k++]??={}
        row.id=trip.id;row.x=x;row.z=z
        row.first=trip.when(s-half)-.6
        row.last=trip.when(s+half,true)+.6
      }
    }
    slots.length=k
    slots.sort((a,b)=>a.first-b.first)
    for(let i=0;i<k;i++){
      const a=slots[i]
      for(let j=i+1;j<k;j++){
        const b=slots[j]
        if(b.first-a.last>2*limit)break
        if(!(masks[a.id]&masks[b.id])||square(a.x-b.x,a.z-b.z)>margin*margin)continue
        const p=a.id<b.id?a:b,q=p===a?b:a
        const id=p.id*n+q.id
        let e=pairs.get(id)
        if(!e){
          e={a:p.id,b:q.id,windows:[]}
          pairs.set(id,e)
        }
        const low=Math.ceil(p.first-q.last),high=Math.floor(p.last-q.first)
        const windows=e.windows
        let merged=false
        for(const interval of windows){
          if(interval[0]<=high+1&&interval[1]>=low-1){
            interval[0]=Math.min(interval[0],low)
            interval[1]=Math.max(interval[1],high)
            merged=true
            break
          }
        }
        if(!merged)windows.push([low,high])
        if(low<=0&&high>=0&&!e.site)e.site=[Math.round(site.x),Math.round(site.z)]
        checks++
      }
    }
  }
  return {pairs:[...pairs.values()],sites,checks}
}

function adjust(table,pairs){
  const links=table.services.map(()=>[])
  for(const e of pairs){
    links[e.a].push(e);links[e.b].push(e)
  }
  const shift=new Int16Array(links.length)
  const weight=table.services.map(t=>1+t.times.length*.011)
  for(const day of Object.values(table.calendar))for(const id of table.schedules[day])weight[id]+=.064
  const blocked=(pair,diff)=>pair.windows.some(([lo,hi])=>lo<=diff&&diff<=hi)
  const options=(id,skip)=>{
    const choices=[]
    outer:for(let s=-limit;s<=limit;s++){
      for(const e of links[id]){
        if(e===skip)continue
        if(blocked(e,e.a===id?shift[e.b]-s:s-shift[e.a]))continue outer
      }
      choices.push(s)
    }
    return choices
  }
  const needs=pairs.filter(e=>blocked(e,0))
  for(const e of needs){
    const {a,b}=e
    if(!blocked(e,shift[b]-shift[a]))continue
    const first=options(a,e),second=options(b,e)
    let best=Infinity
    for(const u of first)for(const v of second){
      const cost=weight[a]*u*u+weight[b]*v*v
      if(cost>=best||blocked(e,v-u))continue
      best=cost;shift[a]=u;shift[b]=v
    }
  }
  const remaining=pairs.filter(e=>blocked(e,shift[e.b]-shift[e.a]))
  return {needs,remaining,shift}
}

export function evaluate(data){
  const table=new Timetable(data)
  const {pairs,sites,checks}=conflicts(table)
  const {needs,remaining,shift}=adjust(table,pairs)
  return {sites,checks,needs,remaining,offsets:[...shift]}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const data=JSON.parse(readFileSync(process.argv[2]||0,'utf8'))
  process.stdout.write(JSON.stringify(evaluate(data)))
}
