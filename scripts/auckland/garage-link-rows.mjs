// Existing lane joins require the garage to face the usual building
// frontage. Check the lane by the opening itself, including back lots.
import {readFileSync,existsSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {frontagePlan,vehicleAccess,usableRoad} from '../../src/auckland/streetscape-access.js'
import {laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {yardStamp} from '../../src/auckland/architecture-yard-opening.js'
import {directApron} from '../../src/auckland/architecture-garage-grade.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import {commercialUse} from '../../src/auckland/architecture-retail-use.js'
import {publicShell} from '../../src/auckland/architecture-public-data.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {garageRow} from '../../src/auckland/architecture-garage-rows.js'
import {corners} from '../../src/auckland/roofs.js'
import {lotLines} from '../../src/auckland/streetscape-lot-lines.js'
import {nearSegment} from '../../src/auckland/world.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import sides from '../../src/auckland/architecture-garage-data.js'
import bays from '../../src/auckland/architecture-driveway-data.js'
import entries from '../../src/auckland/architecture-entry-bays.js'
import aprons from '../../src/auckland/architecture-lane-apron-data.js'
import doors from '../../src/auckland/architecture-yard-doors.js'

const {world,get,keys}=district()
const omit=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]]of JSON.parse(readFileSync(process.argv[2]+'/'+name+'.json')))omit.add(id)
}
const stats={},count=k=>stats[k]=(stats[k]||0)+1

function approach(b,m){
  const {r,id,x,z,s}=m
  if(r[6]!==9||id<=0||r[7]!==1||r[9]||r[1].length!==8||r[3]<19||r[3]>37||r[4]>52||
    omit.has(id)||r[10]?.length||r[11]?.length||r[13]?.length||serviceRole(id)||garageRow(r)||
    doors.has(id)||sides.has(id)||bays.has(id)||entries.has(id)||aprons.has(id)||hasEntry(m)||publicShell(r)||
    commercialUse(r)||Math.min(x-s.x,z-s.z,s.x+1200-x,s.z+1200-z)<54)return
  const f=frontage(b,m)
  if(!f?.garage||f.period!=='shed'||f.service||f.wing||f.shutters||f.court||f.door||f.approach)return
  const g=f.garage,e=f.front
  const raw=corners(m.r[1],m.s),depth=Math.max(...raw.map(([a,b])=>(e.cx-a)*e.nx+(e.cz-b)*e.nz))
  if(g.w<2.23||depth<4.8||depth>9.5||e.w>6.81)return
  if(!world.houses(x,z,24).some(o=>o.r[6]===1&&dwelling(o.r)))return
  count('residential')
  const p=frontagePlan(b,m)
  if(p?.drive||p?.foot||p?.shared||p?.observed||p?.lane)return
  if(!p&&f.near&&directApron(world,m,g,f.near.road))return
  count('unserved')
  if(world.roadAt(g.x,g.z,1.67,vehicleAccess)||schoolBuilding(m,world))return
  const {nx,nz,x:ax,z:az}=g
  const half=Math.ceil(g.w*50+8)*.01
  let stop=18.1,road
  for(const a of world.segments(ax,az,25)){
    if(!vehicleAccess(a)||a.flags&80||a.half<1.07||a.half>2.5||a.speed>60)continue
    const dot=nx*a.tz-nz*a.tx
    if(Math.abs(dot)<.94)continue
    const along=((a.ax-ax)*a.tz-(a.az-az)*a.tx)/dot
    const v=along-(a.half-.71)/Math.abs(dot)
    if(v<2.36||v>=stop)continue
    const t=(ax+v*nx-a.ax)*a.tx+(az+v*nz-a.az)*a.tz
    if(t<-.38||t>a.len+.38)continue
    stop=v
    road=a
  }
  if(!road)return
  count('possible')
  stop=Math.round(stop*100)*.01
  const bx=ax+nx*stop,bz=az+nz*stop
  const way=r=>r.id===road.id&&vehicleAccess(r)&&laneStamp(r.r)===laneStamp(road.r)
  for(const u of [-half,0,half]){
    if(!world.roadAt(bx+u*nz,bz-u*nx,-.02,way))return
  }
  const lines=[]
  for(let i=0;i<3;i++)lines.push(...lotLines(world,ax,az,46,i))
  const y=world.terrain(ax,az),rise=world.terrain(bx,bz)-y
  if(Math.abs(rise)>stop*.18||trunkInPath(ax,az,bx,bz,half,world))return
  const n=Math.ceil(stop/.29)
  for(let i=0;i<=n;i++){
    const v=stop*i/n,x=ax+nx*v,z=az+nz*v
    if(world.blocked(x,z,half+.025,a=>a.id!==id))return
    if(lines.some(a=>nearSegment(x,z,a.ax,a.az,a.bx,a.bz)<(half+.06)**2))return
    if(Math.abs(world.terrain(x,z)-y-rise*i/n)>Math.max(.21,stop*.026))return
    if(world.roadAt(x,z,half,r=>usableRoad(r)||r.k>=10&&r.k<=17&&!(r.flags&6)||
      vehicleAccess(r)&&r.id!==road.id))return
  }
  count('clear')
  console.log(JSON.stringify({id,key:s.i+'_'+s.j,x:ax,z:az,nx,nz,half,depth,stop,
    record:[yardStamp(m,f),road.id,laneStamp(road.r),Math.round(stop*100)]}))
}

for(const key of keys.sort()){
  if(key==='-7_-7'||!existsSync('Auckland-data/detail/'+key+'.js'))continue
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const b=new District(world,s.x,s.z,1200,0,1)
  for(const m of world.houses(s.x+600,s.z+600,600))approach(b,m)
  count('sheet')
  if(stats.sheet%250===0)console.error(stats)
}
console.error(stats)
