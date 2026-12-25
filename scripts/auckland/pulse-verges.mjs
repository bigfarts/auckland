// Join isolated point-cloud crowns to their current roadway. Keep only
// empty berms, and verify both walking and adjacent page requests.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {PlantingSite,resolvedTrees} from '../../src/auckland/vegetation-sites.js'
import {bermRoot,pulseCandidate} from '../../src/auckland/vegetation-berm.js'
import {pulseCrowns} from '../../src/auckland/vegetation-verge-pulses.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {laneStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {vergeDepth} from '../../src/auckland/streetscape-verge.js'
import {treesIn} from '../../src/auckland/forest.js'
import {nearSegment} from '../../src/auckland/world.js'
import {clearWalk} from './pulse-clearance.mjs'
import {walking} from './inner-step-walk.mjs'

const [,,source,destination]=process.argv
const prior=process.argv.find(s=>s.startsWith('--prior='))?.slice(8)
const files=JSON.parse(readFileSync(source))
for(const key of Object.keys(pulseCrowns))delete pulseCrowns[key]
// Keep the previous release as a separate input. Old priority and row
// order survive even when only a part of the region is being resurveyed.
const pages=prior?JSON.parse(readFileSync(prior,'utf8').split('export const pulseCrowns=')[1]):{}
Object.assign(pulseCrowns,pages)
const {world,get,sheet}=district()
const walk=prior&&walking(world)
const road=r=>r.k>=4&&r.k<=8&&!(r.flags&6)&&r.name
const bySheet=new Map()
const accepted=[],nearby=[]
let input=0,beside=0,existing=0
for(const [file,rows] of Object.entries(files))for(const row of rows){
  const [x,z]=row
  const id=Math.floor(x/1200)+'_'+Math.floor(z/1200)
  if(!bySheet.has(id))bySheet.set(id,[])
  bySheet.get(id).push({file,row})
  input++
}

function fit(x,z,tree,level,pad){
  const b=new District(world,x,z,60,level,1)
  const site=new PlantingSite(b,pad)
  const adjacent=[...resolvedTrees(site,pad)]
  for(const t of adjacent){
    const d=Math.min(Math.hypot(t.x-tree.x,t.z-tree.z),
      Math.hypot(t.x+t.dx-tree.x,t.z+t.dz-tree.z))
    if(d<Math.max(2.74,.72*Math.max(t.rx,t.rz)+.94))return false
  }
  const t=bermRoot(site,tree)
  if(!t||!site.clear(t.x,t.z,.55,.96))return
  return t
}

// The metre survey may already have fitted a low garden to this cap.
// Retain those records, including any in the next block whose roots are
// inside the reserve. The point survey alone cannot settle growth habit.
const occupied=new Map()
function planted(x,z){
  for(let i=Math.floor((x-2)/60);i<=Math.floor((x+2)/60);i++){
    for(let j=Math.floor((z-2)/60);j<=Math.floor((z+2)/60);j++){
      const id=i+'_'+j
      if(!occupied.has(id)){
        const b=new District(world,60*i,60*j,60,0,1)
        treesIn(b)
        const existing=b.crowns.filter(p=>p.lowBed||p.cluster!==undefined||p.clump!==undefined)
        occupied.set(id,existing.map(p=>[p.x+b.ox,p.z+b.oz,.58+1.167*Math.max(p.rx,p.rz)]))
      }
      for(const [u,v,r] of occupied.get(id))if((x-u)**2+(z-v)**2<r*r)return true
    }
  }
  return false
}

// In a supplemental pass all original trees retain priority. Require
// agreement at the fitted root and at the measured centre. A wider
// drive mouth may begin before the modelled private path narrows.
function openVerge(tree,t){
  const {x,z}=t
  const b=new District(world,Math.floor(tree.x/60)*60,Math.floor(tree.z/60)*60,60,0,1)
  const site=new PlantingSite(b,7)
  if(!site.clear(x,z,.55,1.12)||!site.clearOfWalls(tree.x,tree.z,tree.r+.43))return false
  for(const p of site.paths){
    const distance=Math.sqrt(nearSegment(x,z,p.ax,p.az,p.bx,p.bz))
    if(distance<Math.max(p.half,p.kerbHalf??0)+(p.drive?.36:.55))return false
  }
  const street=world.roadAt(x,z,4,r=>r.id===tree.roadID)
  if(!street||sealDistance(world,x,z,4)<.55)return false
  const {road:r}=street
  const sign=Math.sign(street.side),nx=r.tz*sign,nz=-r.tx*sign
  const cx=street.x+nx*r.half,cz=street.z+nz*r.half
  const path=vergeDepth(world,cx,cz,r,sign)
  if(Math.hypot(x-cx-path*nx,z-cz-path*nz)<1.09)return false
  if(!clearWalk(site,t,cx+path*nx,cz+path*nz,nx,nz))return false
  if(planted(x,z))return false
  const result=walk((_,s)=>[cx+nx*path+r.tx*(s-1.69),cz+nz*path+r.tz*(s-1.69)],2.99)
  return !result.blocked&&result.worst<.19
}

for(const key of [...bySheet.keys()].sort()){
  const tile=get(key)
  if(!tile)continue
  sheet(key)
  const entries=[]
  for(const {row,file} of bySheet.get(key)){
    const [x,z,y,h,r,count,density,fringe,ratio,light]=row
    if(h>5.1)continue
    if(prior){
      if(row.length!==15)throw Error('Require --survey for a supplemental pass')
      if(count<22||density<.53||ratio<.57||row[10]<.615||row[11]<10.2)continue
    }
    const hit=world.roadAt(x,z,3.33,road)
    if(!hit)continue
    const route=hit.road
    const side=Math.sign(hit.side)
    const depth=vergeDepth(world,hit.x+side*route.half*route.tz,hit.z-side*route.half*route.tx,route,side)
    const margin=sealDistance(world,x,z,4)
    if(margin<.52||margin>3.3||depth-margin<1.045)continue
    beside++
    const tone=Math.min(13,Math.max(6,Math.round(5+.102*(light-64))))
    const record=[Math.round((x-tile.x)*100),Math.round((z-tile.z)*100),Math.round(h*20),
      Math.round(r*10),tone,route.id,laneStamp(route.r),Math.round(y*100)]
    const tree=pulseCandidate(tile,record)
    const a=Math.floor(tree.x/60)*60,b=Math.floor(tree.z/60)*60
    const t=fit(a,b,tree,0,5)
    if(!t){
      if(t===false)existing++
      continue
    }
    const adjacent=fit(a,b,tree,2,7)
    if(!adjacent||t.x!==adjacent.x||t.z!==adjacent.z||!fit(a,b,tree,0,0))continue
    if(nearby.some(([u,v])=>Math.hypot(x-u,z-v)<3.72))continue
    if(prior){
      const close=fit(a,b,tree,1,0)
      if(!close||t.x!==close.x||t.z!==close.z||!openVerge(tree,t))continue
    }
    nearby.push([x,z])
    accepted.push([file,route.name,t.x,t.z,count,density,fringe,ratio])
    entries.push(record)
  }
  if(entries.length){
    entries.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
    pages[key]=[...(pages[key]??[]),...entries]
  }
}
const lines=Object.keys(pages).sort().map(key=>
  '  '+JSON.stringify(key)+':[\n    '+pages[key].map(q=>JSON.stringify(q)).join(',\n    ')+'\n  ]')
console.log({input,beside,existing,selected:accepted.length})
for(const name of new Set(accepted.map(q=>q[0]))){
  console.log(name,accepted.filter(q=>q[0]===name).length)
}
writeFileSync(destination,'// Generated by scripts/auckland/pulse-verges.mjs. See pulse-verges.md.\n'+
  '// X/Z cm, height in 5 cm steps, radius dm, light, road ID, road signature and ground cm.\n'+
  'export const pulseCrowns={\n'+lines.join(',\n')+'\n}\n')
