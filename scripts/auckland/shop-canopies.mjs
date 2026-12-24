// Recreate the shop and street selection from the packed viewing data.
// Restrict the elevation check to real public rows and their unsigned returns.
// No tenant name from this intermediate scan is needed in the output.
import {district} from '../../test/district.mjs'
import {arcades} from '../../src/auckland/architecture-arcades.js'
import {markedStreet} from '../../src/auckland/architecture-shop-street.js'
import {profile} from '../../src/auckland/architecture-elevation.js'
import {retailWalk} from '../../src/auckland/architecture-walk.js'
import {addresses} from '../../src/auckland/architecture-front.js'
import {publicShell} from '../../src/auckland/architecture-public-data.js'
import {registeredFront} from '../../src/auckland/architecture-survey-plan.js'
import {corners,edges} from '../../src/auckland/roofs.js'
import {pathBounds,within} from '../../src/auckland/world.js'
import {eaveStamp,surveyedEaves} from '../../src/auckland/architecture-eaves.js'
import {surveyRoof} from '../../src/auckland/architecture-roof-survey.js'
import {measuredRow} from '../../src/auckland/architecture-row-pitch.js'
import {floorCount,firstFloor,highStreet} from '../../src/auckland/architecture-mall.js'

function frontage(e,a,sites){
  const street=a.street?a.streetName:a.court
  if(!street||!a.retail)return false
  const close=q=>{
    const dx=q.x-e.cx,dz=q.z-e.cz,t=dx*e.nz-dz*e.nx,d=dx*e.nx+dz*e.nz
    return d> -25&&d<1.1&&Math.abs(t)<e.w*.5
  }
  const tenants=[]
  for(const u of a.units){
    if(!u.label?.k||!close(u.label))continue
    const mark=markedStreet(u.label)
    if(mark&&mark.street===street&&!mark.level)tenants.push(mark)
  }
  if(!tenants.length)return false
  const points=sites.filter(q=>q.street===street&&close(q)&&/^[1-9]\d{0,3}[a-z]?$/i.test(q.number))
  const paired=tenants.some(t=>points.some(q=>!t.number||t.number===parseInt(q.number,10)))
  return (paired||tenants.length>1)&&{street,suburb:points[0]?.suburb,paired,count:tenants.length}
}

const {world,get,keys,sheet}=district()
const order=(a,b)=>{
  const [x,z]=a.split('_').map(Number),[u,v]=b.split('_').map(Number)
  return x-u||z-v
}
function observe(key,b,m){
  const {x,z,r,s,id}=m
  const p=profile(m),walk=retailWalk(m,world)
  if(Math.max(m.c-m.a,m.d-m.b)>95.6||walk.cover||p.special||p.name||p.residential||
    p.hall||publicShell(r)||registeredFront(r)||surveyRoof(m)||measuredRow(m))return
  const original=edges(corners(r[1],s))
  const lines=walk.lines||original,fronts=arcades(b,m,lines,p)
  const sites=[...addresses(world,x,z,80)].filter(q=>within(r[1],q.x-s.x,q.z-s.z,.1))
  const main=new Map()
  for(const [e,a] of fronts){
    const q=frontage(e,a,sites)
    if(q)main.set(e,q)
  }
  if(!main.size)return
  const low=r[2]*.1,roof=surveyedEaves(s,r),wall=roof[3]*.1
  const floors=floorCount(p,wall,r[7])
  const fixed=walk.lines&&!walk.fronts&&highStreet(fronts,wall,low,floors)
  const candidates=[]
  for(const [e,a] of fronts){
    if(!a.retail||a.clear<2.29||e.w<4.14||walk.fronts?.has(e))continue
    const i=lines.indexOf(e),o=original[i]
    if(!o||Math.hypot(e.x-o.x,e.z-o.z)>.055||Math.hypot(e.u-o.u,e.v-o.v)>.055)continue
    const primary=main.get(e)
    if(!primary){
      if(e.w<6.2||a.court||a.street||a.units.some(u=>u.number||u.label||u.above))continue
      if([...main.keys()].some(f=>f.nx*e.nx+f.nz*e.nz>.38))continue
    }
    const cap=(fixed||firstFloor(a,floors,wall,low))*wall/floors
    const grade=Math.max(...a.units.map(q=>q.grade))-low
    if(cap-grade<2.38)continue
    const initial=Math.min(a.clear,p.podium===4||p.podium===8?2.58:2.318)
    candidates.push({i,x:e.cx,z:e.cz,nx:e.nx,nz:e.nz,w:e.w,grade,cap,initial,
      clear:a.clear,units:a.units.length,primary:!!primary})
  }
  if(candidates.length)console.log(JSON.stringify({id,key,stamp:eaveStamp(r),base:low,wall,peak:roof[4]*.1,
    fronts:[...main.values()],candidates}))
}

function eligible(r){
  return (r[6]===4||r[6]===5)&&r[3]>=32&&r[3]<=162&&!r[10]?.length&&!r[11]?.length
}
const requested=process.argv.slice(2)
for(const key of (requested.length?requested:keys).sort(order)){
  const s=get(key)
  const records=s.b.filter(eligible)
  if(!records.length)continue
  const b=sheet(key)
  for(const r of records)observe(key,b,{id:r[0],r,s,...pathBounds(r[1],.1,s.x,s.z)})
}
