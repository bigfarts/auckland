// Audit isolated cabinets against the actual deck in both archives.
// Run from the project root. See roof-plant-check.md.
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {surveyBuildings} from '../../src/auckland/architecture-registration.js'
import {district} from '../../test/district.mjs'
import {bridgeClearances} from '../../src/auckland/archive.js'
import {profile} from '../../src/auckland/architecture-elevation.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {stationRoof} from '../../src/auckland/station-plans.js'
import {crownProfiles} from '../../src/auckland/architecture-roof-crowns.js'
import {identitySite} from '../../src/auckland/architecture-identity.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {plateStamp,plateEnvelope,plateSurvey} from '../../src/auckland/architecture-plate-plan.js'
import {publicShell} from '../../src/auckland/architecture-public-data.js'
import {upperFloors} from '../../src/auckland/architecture-towerlines.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {pathBounds,within} from '../../src/auckland/world.js'
import {corners} from '../../src/auckland/roofs.js'

import {coverTypes,roofPages} from '../../src/auckland/roof-levels.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'

function read(name){
  return gunzipSync(Buffer.from(readFileSync('Auckland-data/'+name+'.js','utf8').split('"')[3],'base64'))
}

function broad(g){
  for(let i=1;i<g.length;i+=5){
    const w=g[i+2],d=g[i+3]
    if(g[i+4]>=8&&Math.min(w,d)>=31&&Math.max(w,d)>=48)return true
  }
  return false
}

function catalogue(){
  const far=new Map(),atlas=district()
  for(const [i,j,rows] of JSON.parse(read('skyline')).skyline)
    for(const row of surveyBuildings(i,j,rows))far.set(row[0],row)
  for(const key of atlas.keys){
    // The vast majority of roof sheets contain only small chimney
    // returns and skylights. Skip those before opening the street plan.
    const raw=existsSync('Auckland-data/roofs/'+key+'.js')?JSON.parse(read('roofs/'+key)):{}
    if(!Object.values(raw.plant||{}).some(broad)&&
       !roofPages[key]?.some((q,i)=>i>1&&q[2]&&broad(q[2])))continue
    const s=atlas.get(key)
    for(const r of s.b){
      const id=r[0],direct=far.get(id),group=r[13]
      if(r[6]<3||r[6]>8||!group?.length||!broad(group)||r[3]!==r[4]||r[8]||
         r[11]?.length||r[12]?.length||r[14]?.length||bridgeClearances.has(id)||
         stationRoof(id)||identitySite(r)||publicShell(r)||crownProfiles(r))continue
      const hash=plateStamp(r)
      if(direct&&plateStamp(direct)!==hash)continue
      const m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)},p=profile(m)
      if(p.special||p.hall||landmark(m.x,m.z,id)||terrace(m))continue
      const envelope=plateEnvelope(r),levels=envelope[10]||[]
      const layers=upperFloors(s,p,envelope[3]*.1,levels)
      if(layers.length!==levels.length)continue
      const ring=path=>corners(path,s).flatMap(([x,z])=>[Math.round((x-s.x)*10),Math.round((z-s.z)*10)])
      const q=envelope.slice()
      q[1]=ring(q[1])
      q[10]=levels.map(([rise,path])=>[rise,ring(path)])
      const blocked=[]
      for(let k=1;k<group.length;k+=5){
        const x=group[k],z=group[k+1]
        if(s.b.some(a=>a!==r&&within(a[1],x,z)&&!a[11]?.some(hole=>within(hole,x,z))))
          blocked.push((k-1)/5)
      }
      const row={id,key,r:q,hash,stamp:structureStamp(r),direct:!!direct,blocked,
        covers:coverTypes(s,r),plates:plateSurvey(r)}
      process.stdout.write(JSON.stringify(row)+'\n')
    }
  }
}


// Match the packed 1/32 m vertices of the four side quads and top.
// Require isolated triangles in their original order and material.
function cabinet(q,raw){
  if(raw.toString('ascii',0,4)!=='AKV2')return
  const start=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(start),len=raw.readUInt32LE(start+4)
  const p=raw.subarray(start+8)
  const [bearing,x,z,w,d,h]=q.unit,t=bearing*Math.PI/720
  const c=Math.cos(t),s=Math.sin(t),base=.1*(q.base+q.wall)
  const ring=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[
    (.1*x-600+.05*(c*u*w-s*v*d))*32,(.1*z-600+.05*(c*v*d+s*u*w))*32])
  const lane=(i,k)=>p[i*n+k]+((p[(i+1)*n+k]<<24)>>16)
  const order=[0,1,1,0,1,2,2,1,2,3,3,2,3,0,0,3,0,1,2,3]
  const entries=[]
  next: for(let first=0;first+20<=n;first++){
    for(let i=0;i<20;i++){
      const k=first+i,[a,b]=ring[order[i]]
      const y=base+((i&2)||i>=16?h*.1:-.171)
      if(p[n*11+k]!==18||Math.abs(lane(0,k)-a)>.61||Math.abs(lane(4,k)-b)>.61||
         Math.abs(lane(2,k)-y*32)>.61)continue next
    }
    // Even an apparently exact position match cannot consume another
    // object's triangle, or a face absent in the current index stream.
    let pos=0,count=0
    for(let j=0;j<len;j++){
      pos+=p.readInt8(n*16+j)
      if(pos<first||pos>=first+20)continue
      const wanted=first+Math.floor(count/6)*4+[0,1,2,0,2,3][count%6]
      if(pos!==wanted||count%3!==j%3)continue next
      count++
    }
    if(count===30)entries.push([n,len,first,shapeHash(p,n,first,20)])
  }
  if(entries.length===1)return entries[0]
}

const file=path=>readFileSync(path,'utf8').trim().split('\n').map(line=>JSON.parse(line))
const table=object=>'{\n'+Object.entries(object).map(([key,value])=>
  '  '+JSON.stringify(key)+':'+JSON.stringify(value)).join(',\n')+'\n}\n'

function pack(input,dest,samples){
  const plans={},pages={},groups=new Map()
  let raw,last,accepted=0
  for(const q of file(input)){
    if(!q.direct){
      if(last!==q.key){
        raw=read('outlook/'+q.key)
        last=q.key
      }
      const bounds=cabinet(q,raw)
      if(!bounds){
        console.error('Unmatched cabinet',q.id,q.index)
        continue
      }
      const [n,len,first,stamp]=bounds
      const page=pages[q.key]??=[n,len]
      page.push([first,stamp,q.swatch])
    }
    const plan=plans[q.id]??=[q.hash]
    plan.push([q.index,q.wall,q.swatch])
    accepted++
    if(!groups.has(q.id))groups.set(q.id,{id:q.id,key:q.key,stamp:q.stamp,probes:[]})
    const entry=groups.get(q.id)
    entry.probes.push(...q.probes)
    entry.interior=entry.probes.length
  }
  writeFileSync(dest,'// See scripts/auckland/roof-plant-check.md\n'+
    'export const plantChecks='+table(plans)+'export const packedPlant='+table(pages))
  writeFileSync(samples,[...groups.values()].map(q=>JSON.stringify(q)+'\n').join(''))
  console.error(accepted,'fixtures on',groups.size,'plans and',Object.keys(pages).length,'packed sheets')
}

if(process.argv[2]==='pack')pack(...process.argv.slice(3))
else if(process.argv[2]==='before'){
  // Disable only this screen for the baseline in this process.
  const data=await import('../../src/auckland/architecture-plant-check-data.js')
  for(const table of [data.plantChecks,data.packedPlant])
    for(const key of Object.keys(table))delete table[key]
  const {measureSheet}=await import('./mesh-heights.mjs')
  const atlas=district(),pages=new Map()
  for(const row of file(process.argv[3])){
    if(!pages.has(row.key))pages.set(row.key,[])
    pages.get(row.key).push(row)
  }
  for(const rows of pages.values())for(const q of measureSheet(atlas,rows))
    process.stdout.write(JSON.stringify(q)+'\n')
}else catalogue()
