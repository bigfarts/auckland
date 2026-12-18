// node scripts/auckland/rail_envelope.mjs [output.json]
// Signed platform clearance of passing bodysides and opening doors.
// Horizontal offsets in metres, negative where the lip clips the train.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Matrix4} from 'three'
import {Timetable} from '../../src/auckland/train-schedule.js'
import {formation} from '../../src/auckland/train-layout.js'
import {carPose} from '../../src/auckland/train-position.js'
import {localPoint,platformAt,section,sideV} from '../../src/auckland/station-index.js'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const block=read('../../Auckland-data/rail.js').split('"')[3]
const table=new Timetable(JSON.parse(gunzipSync(Buffer.from(block,'base64'))))
const centres=JSON.parse(read('./station-centres.json'))
const world={near:()=>[]}
const pose=new Matrix4(),faces=new Map(),done=new Set()
const round=m=>Math.round(m*1e4)*1e-4
const spacing=.4,travel=.627
function face(code){
  if(faces.has(code))return faces.get(code)
  const c=centres[code]
  if(!c||c.name==='New Lynn')return
  const {strip}=platformAt(c.px,c.pz,c.y+.75)
  const side=strip.low==c.platform?-1:1
  const rows=[]
  for(let u=strip.left;u<strip.right+.5*spacing;u+=spacing){
    const point=Math.min(u,strip.right)
    rows.push({u:point,edge:sideV(section(strip,point),side),gap:100})
  }
  const value={strip,side,rows,code}
  faces.set(code,value)
  return value
}
// The longitudinal line on the side of a rigid car becomes a segment
// in the station frame. Intersect it with each sampled cross-section.
function sweep(f,car,service,side,stopped){
  const {strip,rows}=f
  carPose(world,service,car,pose)
  const m=pose.elements
  const x=m[12]-strip.x,z=m[14]-strip.z
  const tx=strip.tx,tz=strip.tz
  const u=x*tx+z*tz,v=z*tx-x*tz
  const du=m[8]*tx+m[10]*tz,dv=m[10]*tx-m[8]*tz
  if(Math.abs(du)<.85)return
  const across=side*car.sign
  const nu=(m[0]*tx+m[2]*tz)*across,nv=(m[2]*tx-m[0]*tz)*across
  const slope=dv/du
  function edge(a,b,r){
    const mid=u+r*nu
    const lo=mid+Math.min(a*du,b*du),hi=mid+Math.max(a*du,b*du)
    const start=Math.max(0,Math.floor((lo-strip.left)/spacing))
    for(let j=start;j<rows.length;j++){
      const p=rows[j]
      if(p.u<lo)continue
      if(p.u>hi)break
      const lateral=v+nv*r+(p.u-mid)*slope
      const gap=f.side*(lateral-p.edge)
      if(gap<p.gap)p.gap=gap
    }
  }
  const n=car.size*.5-.3
  if(car.type==='cab'){
    edge(-n,10.982,1.383)
    edge(10.982,11.427,1.23)
  }else if(car.type==='diesel'){
    // A platform lip is below the DLP floor. At that level the steps
    // are wider than the cut-away pilots at the two coupling ends.
    edge(-6.38,6.38,1.402)
    edge(-8.95,-6.38,1.33)
    edge(6.38,8.95,1.33)
  }else {
    const radius=car.type==='trailer'?1.383:car.type==='driving'?1.281:1.363
    edge(-n,n,radius)
  }
  if(stopped){
    const radius=car.type==='cab'||car.type==='trailer'?1.476:
      car.type==='driving'?1.378:1.456
    for(const d of car.doors)edge(d-1.545,d+1.545,radius)
  }
}
for(const route of table.routes){
  const cars=formation(route)
  for(let k=0;k<route.calls.length;k++){
    const f=face(route.calls[k])
    if(!f)continue
    const {strip}=f,side=route.sides[k],s=route.stops[k]
    const p=route.point(s)
    const [center]=localPoint(strip,p.x,p.z)
    const range=Math.max(Math.abs(strip.left-center),Math.abs(strip.right-center))+route.half+8
    const a=Math.max(0,s-range),b=Math.min(route.end,s+range)
    // Many timetables differ only far away from the current station.
    const key=[f.code,route.units,route.direction,round(s-a),round(b-s)]
    for(let chain=a;chain<b;chain+=8){
      const p=route.point(chain)
      key.push(Math.round(p.x*100),Math.round(p.z*100))
    }
    const token=key.join(',')
    if(done.has(token))continue
    done.add(token)
    const service={route,s}
    for(const car of cars)sweep(f,car,service,side,true)
    for(service.s=a;service.s<b+travel;service.s+=travel){
      service.s=Math.min(b,service.s)
      for(const car of cars)sweep(f,car,service,side,false)
      if(service.s>=b)break
    }
  }
}
const records=[]
for(const {strip,rows,side,code} of faces.values()){
  const min=Math.min(...rows.map(r=>r.gap))
  const c=centres[code]
  if(min<.035)console.log(c.name,c.platform,Math.round(min*1000)+' mm',rows.find(p=>p.gap===min).u.toFixed(2))
  const data=rows.filter(r=>r.gap<.55).map(r=>[+r.u.toFixed(3),+r.gap.toFixed(4)])
  records.push([strip.name,strip.order,side,data])
}
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(records))
console.log(faces.size+' platform faces, '+done.size+' independent approaches')
