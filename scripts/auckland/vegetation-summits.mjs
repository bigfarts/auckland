// Secondary garden crowns, stage 2. See vegetation-summits.py.
// Run node scripts/auckland/vegetation-summits.mjs /tmp/peaks [--check]
// Test occupants against the walking resolver before saving a shared
// placement. The survey is additive. Never move an existing stem.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {PlantingSite,resolvedTrees} from '../../src/auckland/vegetation-sites.js'
import {fittedTree} from '../../src/auckland/forest.js'
import {touchesFurniture} from '../../src/auckland/vegetation-furniture.js'
import {occupiesRail} from '../../src/auckland/vegetation-rail.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {sidePath} from '../../src/auckland/streetscape-verge.js'
import {clamp,nearSegment} from '../../src/auckland/world.js'

const [folder,...options]=process.argv.slice(2)
const dest=options.find(a=>a.startsWith('--output='))?.slice(9)
const file=dest??new URL('../../src/auckland/vegetation-summit-data.js',import.meta.url)
const files=readdirSync(folder).filter(p=>/^-?\d+_-?\d+\.json$/.test(p))
const {world,get,area}=district()
const stats={input:0,interior:0,clear:0,walls:0,unique:0,saved:0}
const began=performance.now()

function parcels(s){
  const out=new Map()
  if(!s.parcels)return out
  const d=new DataView(s.parcels.buffer,s.parcels.byteOffset,s.parcels.byteLength)
  for(let p=0;p<d.byteLength;p+=10){
    const u=s.x+d.getInt16(p,true)*.05,v=s.z+d.getInt16(p+2,true)*.05
    const x=s.x+d.getInt16(p+4,true)*.05,z=s.z+d.getInt16(p+6,true)*.05
    for(let i=Math.floor((Math.min(u,x)-1)/60);i<=Math.floor((Math.max(u,x)+1)/60);i++)
    for(let j=Math.floor((Math.min(v,z)-1)/60);j<=Math.floor((Math.max(v,z)+1)/60);j++){
      const k=i*4096+j
      if(!out.has(k))out.set(k,[])
      out.get(k).push([u,v,x,z])
    }
  }
  return out
}

function accepted(site,t,fences){
  const [x,z,top,width,depth,green]=t
  const y=site.block.ground(x,z)
  const h=clamp(Math.round(top*4),20,83)*.25
  if(y<.341||y>1023||!site.clear(x,z,.873,1.71)||site.paved(x,z)||
    fences?.some(p=>nearSegment(x,z,...p)<.536**2))return
  stats.interior++
  if(touchesFurniture(site,x,z,.721)||sealDistance(world,x,z,2)<.875)return
  const path=world.roadAt(x,z,2,sidePath)
  if(path&&path.d-path.road.half<.841)return
  if(occupiesRail(world,x,z,y,h,2.36)||world.bridges.at(x,z,y,null,4.9)||
     world.motorways?.obscures(x,z,y,h,4.9))return
  stats.clear++
  // Stop both the bark and leaves clear of walls, including when a
  // worker is waiting for a neighbouring roof sheet. The upper radius
  // is the maximum envelope of plane, broad, verge or lime foliage.
  let r=Math.min(21,Math.floor(h*3.07))
  while(r>=6&&!site.clearOfWalls(x,z,.197+1.23*r*.2))r--
  const rx=Math.min(r,Math.floor(width*5))*.2,rz=Math.min(r,Math.floor(depth*5))*.2
  if(Math.min(rx,rz)<1.19||rx*rz<.207*width*depth||Math.sqrt(rx*rz)<h*.173)return
  stats.walls++
  return {x,z,y,h,rx,rz,light:clamp(Math.round((green-25)*.169),5,13)}
}

function encode(s,stems){
  const buf=Buffer.alloc(stems.length*7)
  for(let n=0,p=0;n<stems.length;n++,p+=7){
    const {x,z,y,h,rx,rz,light}=stems[n]
    const u=x-s.x-.5,v=z-s.z-.5
    if(!Number.isInteger(u)||!Number.isInteger(v)||u<0||u>=1200||v<0||v>=1200||
        !Number.isFinite(y+h+rx+rz+light))throw Error('Invalid summit')
    const data=u|v<<11|Math.round((h-5)*4)<<22|light<<28
    buf.writeUInt32LE(data>>>0,p)
    buf[p+4]=Math.round(rx*5)-6|(Math.round(rz*5)-6)<<4
    buf.writeInt16LE(Math.round(y*32),p+5)
  }
  return buf.toString('base64')
}

function page(id,raw){
  const s=get(id)
  area(s.x+600,s.z+600,771)
  const blocks=new Map(),fences=parcels(s)
  for(const p of raw){
    const k=Math.floor(p[0]/60)*4096+Math.floor(p[1]/60)
    if(!blocks.has(k))blocks.set(k,[])
    blocks.get(k).push(p)
  }
  const saved=[]
  for(const [k,rows] of blocks){
    const ox=Math.floor(rows[0][0]/60)*60,oz=Math.floor(rows[0][1]/60)*60
    const b=new District(world,ox,oz,60,0,1)
    const site=new PlantingSite(b,16)
    const tests=rows.map(t=>accepted(site,t,fences.get(k))).filter(Boolean)
    if(!tests.length)continue
    const existing=[]
    for(const original of resolvedTrees(site,16)){
      if(original.summit)continue
      existing.push(original.mast?original:fittedTree(site,original))
    }
    for(const t of tests){
      // Project the actual fitted offset, including woodland infill
      // and roadside trees that are absent in the original 9-byte pack.
      if(existing.some(q=>{
        const dx=t.x-q.x,dz=t.z-q.z
        if(dx*dx+dz*dz<3.5**2)return true
        if(q.h<t.h*.73||q.mast)return false
        const gap=(Math.hypot((dx-q.dx)/q.rx,(dz-q.dz)/q.rz)-1)*Math.min(q.rx,q.rz)
        return gap<.835
      }))continue
      stats.unique++
      // Only favour one distinct maximum if footprints are nearly
      // concentric. Field maxima are already at least four metres apart.
      if(saved.some(q=>Math.hypot(q.x-t.x,q.z-t.z)<.57*(Math.min(t.rx,t.rz)+Math.min(q.rx,q.rz))))continue
      saved.push(t)
    }
  }
  stats.saved+=saved.length
  return encode(s,saved)
}

if(!dest&&files.length!==readdirSync(new URL('../../Auckland-data/parcels/',import.meta.url)).filter(p=>p.endsWith('.js')).length)
  throw Error('Specify --output=/tmp/sample.js for a partial extraction')
const pos=name=>{
  const [i,j]=name.split('_').map(Number)
  return i*1024+(i%2?-j:j)
}
let count=0
const output=new Map()
const seconds=()=>Math.round((performance.now()-began)/100)/10
for(const id of files.map(f=>f.slice(0,-5)).sort((a,b)=>pos(a)-pos(b))){
  const raw=JSON.parse(readFileSync(join(folder,id+'.json')))
  if(!raw.length)continue
  stats.input+=raw.length
  const rows=page(id,raw)
  if(rows)output.set(id,rows)
  if(++count%50===0)console.log(count,'populated pages,',stats.saved,'crowns,',seconds(),'s')
}
const lines=['// Generated by scripts/auckland/vegetation-summits.mjs','export default {']
for(const id of [...output.keys()].sort())lines.push('  "'+id+'":"'+output.get(id)+'",')
const text=[...lines,'}',''].join('\n')
console.log({pages:output.size,...stats,bytes:text.length,seconds:seconds()})
if(options.includes('--check')){
  if(text!==readFileSync(file,'utf8'))throw Error('Garden crown measurements changed')
}else writeFileSync(file,text)
