// Read simple street-facing rectangles from the same delivered sheets as the
// viewer. Give priority to a surveyed garage use, otherwise the fit must find
// both a clear paved opening and a level roof at garage height.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Region,within} from '../../src/auckland/world.js'
import {edges,corners} from '../../src/auckland/roofs.js'
import {structureStamp,laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {recoverRoof} from '../../src/auckland/architecture-recovery.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import driveways from '../../src/auckland/architecture-driveway-data.js'
import garageSides from '../../src/auckland/architecture-garage-data.js'

const args=process.argv.slice(2)
if(!args.length)throw new Error('Pass BASELINE and optionally sheet keys')
const root=resolve(args.shift())
const {unpackSheet}=await import(pathToFileURL(resolve(root,'src/auckland/archive.js')).href)
const raw=(part,key)=>{
  const path=resolve(root,'Auckland-data',part,key+'.js')
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
const keys=args.length?args:
  readdirSync(resolve(root,'Auckland-data/sheets')).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3))
const region=new Region()
let count=0
for(const key of keys){
  const s=unpackSheet(raw('sheets',key),false,raw('roofs',key))
  region.tiles.clear()
  region.tiles.set(key,s)
  for(const r of s.b){
    const [id,path,,wall,peak,tone,kind,levels,form]=r
    if(kind!==1&&kind!==2&&kind!==9||id<=0||levels!==1||wall>37||peak>54)continue
    if(r.length!==9||path.length!==8||recoverRoof(r)!==r||surveyFacets[id]||kind!==9&&!dwelling(r))continue
    if(hasEntry({id,r,s})||driveways.has(id)||garageSides.has(id))continue
    const role=serviceRole(id)
    if(role&&role!=='garage'||tone&&form!==0)continue
    const outline=corners(path,s),lines=edges(outline)
    if(lines.length!==4||tierRecord({s,r},outline))continue
    const x=outline.reduce((v,p)=>v+p[0],0)/4,z=outline.reduce((v,p)=>v+p[1],0)/4
    if(s.d?.some(([x,z])=>within(path,x,z,.1)))continue
    const road=region.roadAt(x,z,20,t=>t.k>=3&&t.k<=9&&!(t.flags&6),true)
    if(!road)continue
    const a=road.road
    const front=lines.findIndex(e=>e.nx*(road.x-x)+e.nz*(road.z-z)>road.d*.937)
    if(front<0)continue
    const e=lines[front],side=lines[(front+1)%4],back=lines[(front+2)%4],other=lines[(front+3)%4]
    if(e.w<2.71||e.w>28||Math.abs(back.w-e.w)>.33||Math.abs(side.w-other.w)>.33||
      Math.abs(e.nx*side.nx+e.nz*side.nz)>.09||side.w<4.73||side.w>7.35)continue
    if(tone&&(e.w<7.93||peak>34))continue
    const dist=(road.x-e.cx)*e.nx+(road.z-e.cz)*e.nz-a.half
    if(dist<1.53||dist>8.3||Math.abs(e.nx*a.tx+e.nz*a.tz)>.323)continue
    if([.15,.5,.85].some(f=>[.33,.75].some(t=>region.blocked(
      e.x+(e.u-e.x)*f+e.nx*dist*t,e.z+(e.v-e.z)*f+e.nz*dist*t,.1,m=>m.id!==id))))continue
    const q={key,id,stamp:structureStamp(r),r,front,edge:[e.cx,e.cz,e.nx,e.nz,e.w,side.w,dist],
      way:a.id,lane:laneStamp(a.r),street:a.name,role}
    process.stdout.write(JSON.stringify(q)+'\n')
    count++
  }
}
console.error(keys.length,count)
