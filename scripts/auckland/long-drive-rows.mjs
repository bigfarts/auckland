// Unserved small shed openings aligned with a public road beyond
// normal frontage reach. Survey supplies use and paving evidence.
import {readFileSync,existsSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {frontagePlan,vehicleAccess,usableRoad} from '../../src/auckland/streetscape-access.js'
import {laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {yardStamp} from '../../src/auckland/architecture-yard-opening.js'
import {schoolBuilding} from '../../src/auckland/architecture-schools.js'
import {commercialUse} from '../../src/auckland/architecture-retail-use.js'
import {publicShell} from '../../src/auckland/architecture-public-data.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {garageRow} from '../../src/auckland/architecture-garage-rows.js'
import {corners} from '../../src/auckland/roofs.js'
import {lotLines} from '../../src/auckland/streetscape-lot-lines.js'
import {survey} from '../../src/auckland/streetscape-survey.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {nearSegment} from '../../src/auckland/world.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {garageLinks} from '../../src/auckland/architecture-turnout-data.js'
import sides from '../../src/auckland/architecture-garage-data.js'
import bays from '../../src/auckland/architecture-driveway-data.js'
import entries from '../../src/auckland/architecture-entry-bays.js'
import aprons from '../../src/auckland/architecture-lane-apron-data.js'
import doors from '../../src/auckland/architecture-yard-doors.js'
import storage from '../../src/auckland/architecture-storage-data.js'

const {world,get,keys}=district()
const omit=new Set()
for(const name of ['bad','empty']){
  for(const [,[id]]of JSON.parse(readFileSync(process.argv[2]+'/'+name+'.json')))omit.add(id)
}
const stats={},count=k=>stats[k]=(stats[k]||0)+1
const look=process.argv[3]
function approach(b,m){
  const {r,id,x,z,s}=m
  if(r[6]!==9||id<=0||r[7]!==1||r[9]||r[1].length>14||r[3]<19||r[3]>37||r[4]>52||
    omit.has(id)||r[10]?.length||r[11]?.length||r[13]?.length||serviceRole(id)||garageRow(r)||
    doors.has(id)||sides.has(id)||bays.has(id)||entries.has(id)||aprons.has(id)||garageLinks.has(id)||
    storage.has(id)||hasEntry(m)||publicShell(r)||commercialUse(r)||
    Math.min(x-s.x,z-s.z,s.x+1200-x,s.z+1200-z)<60)return
  count('plain')
  const f=frontage(b,m)
  if(!f?.garage||f.period!=='shed'||f.service||f.wing||f.shutters||f.court||f.door||f.approach)return
  const g=f.garage,e=f.front,road=f.near?.road
  if(!road||!usableRoad(road)||road.flags&80||road.speed>60||!road.name)return
  const {nx,nz,x:ax,z:az}=g
  const dot=nx*road.tz-nz*road.tx
  if(Math.abs(dot)<.967)return
  const cross=((road.ax-ax)*road.tz-(road.az-az)*road.tx)/dot
  const stop=cross-road.half/Math.abs(dot)
  if(stop<=27.7||stop>41.9)return
  const t=(ax+cross*nx-road.ax)*road.tx+(az+cross*nz-road.az)*road.tz
  if(t<4.5||t>road.len-4.5)return
  const raw=corners(m.r[1],m.s),depth=Math.max(...raw.map(([a,b])=>(e.cx-a)*e.nx+(e.cz-b)*e.nz))
  if(g.w<2.2||g.w>3.42||depth<4.8||depth>9.9||e.w>5.95)return
  if(!world.houses(x,z,26).some(o=>o.r[6]===1&&dwelling(o.r)))return
  count('residential')
  if(frontagePlan(b,m)||schoolBuilding(m,world))return
  const half=Math.ceil(g.w*50+8)*.01
  const bx=ax+stop*nx,bz=az+stop*nz
  if(Math.abs(sealDistance(world,bx,bz,2))>.56||trunkInPath(ax,az,bx,bz,half,world))return
  count('possible')
  const lines=[]
  for(let type=0;type<3;type++)for(const p of lotLines(world,ax,az,62,type)){
    if(!type&&Math.abs((p.x-ax)*nx+(p.z-az)*nz-stop)<7)continue
    lines.push(p)
  }
  const local=new District(world,x-44,z-44,88,0,1)
  for(const wall of survey(local,8).lines)if(wall.k!==15&&wall.k!==14)lines.push(wall)
  const y=world.terrain(ax,az),rise=world.terrain(bx,bz)-y
  if(Math.abs(rise)>stop*.18)return
  let previous=y
  for(let i=0,n=Math.ceil(stop/.389);i<=n;i++){
    const d=stop*i/n,u=ax+nx*d,v=az+nz*d
    if(world.blocked(u,v,half+.026,a=>a.id!==id))return
    if(lines.some(a=>nearSegment(u,v,a.ax,a.az,a.bx,a.bz)<(half+.045)**2))return
    const h=world.terrain(u,v)
    if(Math.abs(h-previous)>.104)return
    previous=h
    if(world.roadAt(u,v,half,r=>usableRoad(r)&&r.id!==road.id||vehicleAccess(r)||
      r.k>=10&&r.k<=17&&!(r.flags&6)&&(d<stop-7||Math.abs(r.tx*nx+r.tz*nz)>.319)))return
  }
  count('clear')
  console.log(JSON.stringify({id,key:s.i+'_'+s.j,x:ax,z:az,nx,nz,half,depth,stop,road:road.name,
    record:[yardStamp(m,f),road.id,laneStamp(road.r),Math.round(stop*100)]}))
}
for(const key of keys.sort()){
  if(look&&key!==look||key==='-7_-7'||!existsSync('Auckland-data/detail/'+key+'.js'))continue
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const b=new District(world,s.x,s.z,1200,0,1)
  for(const m of world.houses(s.x+600,s.z+600,600))approach(b,m)
  count('sheet')
  if(stats.sheet%250===0)console.error(stats)
}
console.error(stats)
