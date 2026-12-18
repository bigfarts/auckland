// AT's ferry clock uses civil seconds since Auckland midnight, including
// service-day times beyond 24:00. dateUTC labels the local calendar date,
// e.g. Date.UTC(2027,1,15) for 15 February in Aotearoa.
import {readIndex} from './archive.js'

const DAY=86400000

function expand(data){
  if(data.version!==1)throw Error('Unknown ferry timetable version')
  const stops=data.stops.map(([id,code,name,platform,parent,x,z])=>({id,code,name,platform,parent,x,z}))
  const paths=data.tracks.map(([a,b,deltas],trackId)=>{
    const from=stops[a],to=stops[b],track=[[from.x,from.z]]
    let x=Math.round(from.x*10),z=Math.round(from.z*10)
    for(let k=0;k<deltas.length;k+=2){
      x+=deltas[k];z+=deltas[k+1]
      track.push([x/10,z/10])
    }
    track.push([to.x,to.z])
    return {from,to,track,trackId,fromSlot:0,toSlot:0}
  })
  // BIRK's loop and the direct BAYS service share a leg. Keep the path
  // cache geometric while retaining the correct line on individual runs.
  for(const [route,agency,vehicle,,ids] of data.routes)
    for(const i of ids)Object.assign(paths[i],{route,agency,vehicle:!!vehicle})
  const routes=data.routes.map(([route,agency,vehicle,shapeId,ids])=>{
    const info={route,agency,vehicle:!!vehicle}
    const legs=ids.map(i=>({...paths[i],...info}))
    const track=legs.flatMap((leg,i)=>i?leg.track.slice(1):leg.track)
    const stops=[legs[0].from,...legs.map(leg=>leg.to)]
    return {...info,shapeId,legs,track,stops}
  })
  for(const [r,calls] of data.runs)routes[r].name??=data.names[calls[0][2]]
  return {stops,paths,routes}
}

// The feed supplies calls, not individual vessel assignments. Within a
// service day link short turns with the same operator at the same berth.
// Keep a brief hold even where a public call has no printed dwell time.
function connect(a,b){
  const mid=(a.scheduledArrival+b.scheduledDeparture)*.5
  a.end=b.start=mid
  a.arrival=Math.min(a.scheduledArrival,mid-12)
  b.departure=Math.max(b.scheduledDeparture,mid+13)
  a.nextLeg=b.legId
  b.prevLeg=a.legId
}
function canTurn(a,b){
  if(!a||a.agency!==b.agency||a.vehicle!==b.vehicle)return false
  const wait=b.scheduledDeparture-a.scheduledArrival
  return wait>=0&&wait<=900&&(a.route===b.route||a.agency==='EXPNZ'||a.vehicle)
}
function berth(calls){
  calls.sort((a,b)=>a.at-b.at||a.type-b.type)
  let last
  const stops=[]
  for(const p of calls){
    if(p.type===2&&canTurn(last?.inbound,p.outbound)){
      connect(last.inbound,p.outbound)
      last.outbound=p.outbound
      last=null
    }else{
      if(p.type===1)connect(p.inbound,p.outbound)
      stops.push(p)
      last=p.type===0?p:null
    }
  }
  // Simultaneous calls can share a GTFS pier code. Keep the vessel on
  // one side throughout a layover, including a return on a new run.
  for(const p of stops){
    p.begin=p.inbound?.arrival??p.outbound.start
    p.finish=p.outbound?.departure??p.inbound.end
    p.small=(p.inbound||p.outbound).route==='PHKP'
  }
  stops.sort((a,b)=>a.begin-b.begin||a.small-b.small)
  const free=[]
  for(const p of stops){
    let slot=0
    while(free[slot]>p.begin)slot++
    free[slot]=p.finish
    if(p.inbound)p.inbound.toSlot=slot
    if(p.outbound)p.outbound.fromSlot=slot
  }
}
function serviceDay(schedule,date,offset){
  const {data,first,routes}=schedule
  const indices=data.calendars[data.days[(date-first)/DAY]]
  if(!indices)return []
  const result=[],calls=new Map()
  function add(stop,at,type,inbound,outbound){
    if(!calls.has(stop))calls.set(stop,[])
    calls.get(stop).push({at,type,inbound,outbound})
  }
  for(const index of indices){
    const [pattern,times]=data.runs[index]
    const {legs}=routes[pattern],tripId=(date/DAY)*2048+index+1
    let prev
    for(let i=0;i<legs.length;i++){
      const [at,leave,name,pickup]=times[i],[arrive,,,,dropOff]=times[i+1]
      const departure=leave+offset,arrival=arrive+offset
      const leg={...legs[i],tripId,legId:tripId*8+i,id:tripId,name:data.names[name],
        departure,arrival,scheduledDeparture:departure,scheduledArrival:arrival,
        start:departure-180,end:arrival+90,pickup:pickup!==1,dropOff:dropOff!==1,
        fromDropOff:times[i][4]!==1,toPickup:times[i+1][3]!==1}
      add(leg.from,at+offset,prev?1:2,prev,leg)
      result.push(leg)
      prev=leg
    }
    add(prev.to,prev.scheduledArrival,0,prev,null)
  }
  for(const group of calls.values())berth(group)
  // Resolve the vessel identity after every pier has connected its own
  // arrivals and departures. No circular references on the public rows.
  result.sort((a,b)=>a.start-b.start)
  const ids=new Map()
  for(const leg of result){
    if(leg.prevLeg)leg.id=ids.get(leg.prevLeg)
    ids.set(leg.legId,leg.id)
  }
  return result
}

export class FerrySchedule{
  constructor(source){
    this.stops=[];this.routes=[];this.paths=[]
    this.lookup=new Map();this.sailings=[];this.upcoming=new Map()
    this.ready=Promise.resolve(source??readIndex('ferries')).then(data=>{
      this.data=data
      Object.assign(this,expand(data))
      for(const p of this.stops)this.lookup.set(p.id,p).set(p.code,p)
      const d=data.first
      this.first=Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6))
      this.last=this.first+(data.days.length-1)*DAY
      return this
    })
  }
  stop(id){return this.lookup.get(String(id))}
  prepare(date){
    this.date=date
    this.upcoming.clear()
    this.sailings=[]
    for(let i=-1;i<=1;i++){
      for(const leg of serviceDay(this,date+i*DAY,i*86400)){
        if(leg.end<=0)continue
        if(leg.start<86400&&date>=this.first)this.sailings.push(leg)
        if(leg.pickup&&leg.scheduledDeparture>=0&&date>=this.first){
          if(!this.upcoming.has(leg.from))this.upcoming.set(leg.from,[])
          this.upcoming.get(leg.from).push(leg)
        }
      }
    }
    this.sailings.sort((a,b)=>a.start-b.start)
    for(const rows of this.upcoming.values())rows.sort((a,b)=>a.scheduledDeparture-b.scheduledDeparture)
  }
  set(dateUTC,second){
    if(!this.data||!Number.isFinite(+dateUTC)||!Number.isFinite(second))return []
    const carry=Math.floor(second/86400),date=(Math.floor(dateUTC/DAY)+carry)*DAY
    if(this.date!==date)this.prepare(date)
    this.second=second-carry*86400
    const active=[]
    for(const leg of this.sailings){
      if(leg.start>this.second)break
      if(leg.end>this.second)active.push(leg)
    }
    return active
  }
  departures(id,second=this.second,n=3){
    const rows=this.upcoming.get(this.stop(id))
    if(!rows||n<=0)return []
    const index=rows.findIndex(q=>q.scheduledDeparture>=second)
    return index<0?[]:rows.slice(index,index+n)
  }
}
