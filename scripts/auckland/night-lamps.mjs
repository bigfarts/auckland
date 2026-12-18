// Capture the luminaires from the same sixty-metre sections as the live
// street workers. Includes measured OSM columns and the host pole chosen
// for every secondary bracket. Infill remains an estimated placement.
// Usage: node scripts/auckland/night-lamps.mjs [--limit=N] [--output=file]
// For a local revision add --cells=1_-1,-1_0. This starts with the
// viewer's current survey and recomputes these 1200 m sheets. Include
// adjacent sheets when moving a road or junction across a boundary.
import {gzipSync,gunzipSync} from 'node:zlib'
import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {survey,junctions} from '../../src/auckland/streetscape-survey.js'
import {signposts} from '../../src/auckland/streetscape-signs.js'
import {utilities} from '../../src/auckland/streetscape-power.js'
import {princesPosts} from '../../src/auckland/night-lamps-campus-sites.js'
import {motorwayMeshes} from '../../src/auckland/viaduct.js'

const option=k=>process.argv.slice(2).find(x=>x.startsWith('--'+k+'='))?.split('=')[1]
const cache=option('cache')
if(cache)mkdirSync(cache,{recursive:true})
const limit=Number(option('limit'))||Infinity
const baseline=fileURLToPath(new URL('../../public/assets/light/night-lamps.bin',import.meta.url))
const file=option('output')??baseline
if(isFinite(limit)&&!option('output'))throw Error('Use --output=... for a subset')
const {world,sheet,keys}=district()
const cells=option('cells')?.split(',')
const revised=cells&&new Set(cells)
const existing=new Map()
if(revised){
  const available=new Set(keys)
  for(const k of revised)if(!available.has(k))throw Error('Unknown lamp sheet '+k)
  const {decodeLamps}=await import('../../src/auckland/night-lamps-data.js')
  const raw=gunzipSync(readFileSync(baseline))
  const {pages,count}=decodeLamps(raw)
  // Same completeness checks as test/night-lamps.mjs. An unlit sheet
  // has no record in the binary, so a subset is unsafe as a base.
  if(count<=100000||pages.length<=800)throw Error('Incomplete baseline lamp survey')
  for(const {ox,oz,start,length} of pages){
    const key=ox/1200+'_'+oz/1200
    if(!available.has(key)||existing.has(key))throw Error('Invalid baseline lamp sheet '+key)
    existing.set(key,raw.subarray(start-6,start+length*9))
  }
}
const start=performance.now()
const report={n:0,sitesScanned:0,blocksScanned:0,cached:0,sections:0,park:0,arterial:0,local:0,tunnel:0,express:0}
const types=['local','arterial','park','express','tunnel']
const stats=()=>console.log({...report,seconds:Math.round((performance.now()-start)/10)/100})

class Meter extends District{
  constructor(world,x,z,out){
    super(world,x,z,60,0,1)
    this.out=out
  }
  hit(){}
  face(){}
  pipe(){}
  label(){}
  beam(){}
  disc(){}
  box(x,y,z,w,h,d,col){
    // Surveyed and inferred columns have the same individual LED lens.
    // Capture its exposed bottom face, not the centre of the mast.
    if(col!==0xd5d9ce||h!==.016)return
    const e=this.m.elements
    const q=this.worldPoint(x,y-h*.5,z)
    const height=y+.063
    const type=height<5.85?2:height>11?3:height>=9?1:0
    this.record(q.x,q.y,q.z,Math.atan2(e[8],e[10]),height,type)
  }
  line(x,y,z,u,v,w,width,depth,col){
    if(col!==0xd0cdc0)return
    this.record(.5*(x+u),.5*(y+v-width),.5*(z+w),Math.atan2(u-x,w-z),11.72,3)
  }
  tunnelLight(x,y,z,yaw){
    this.record(x,y,z,yaw,5.348,4)
  }
  record(x,y,z,yaw,height,type){
    if(!Number.isFinite(x+y+z+yaw+height))throw Error('Invalid lamp head')
    this.out.push({x,y,z,yaw,height,type})
    report[types[type]]++
    report.n++
  }
}

function page(s){
  const rows=[]
  // The paired road/path brackets and zebra poles use a measured
  // street section. Include them in both the near and distant fields.
  for(const post of princesPosts){
    if(post.x<s.x||post.x>=s.x+1200||post.z<s.z||post.z>=s.z+1200)continue
    const meter=new Meter(world,s.x,s.z,rows)
    for(const {x,y,z,angle,h,type} of post.heads)meter.record(x,y,z,angle,h,types.indexOf(type))
  }
  const lit=s.r.some(([id,k,w,lanes,f,v])=>k>=3&&k<=8&&(f&128)&&!(f&94)&&v<=65&&w>532)
  const points=s.p.filter(p=>p[0]===4||p[0]===15)
  report.sitesScanned+=points.reduce((n,p)=>n+(p[0]===4),0)
  const hasService=points.length||lit
  for(let z=s.z;z<s.z+1200;z+=60)for(let x=s.x;x<s.x+1200;x+=60){
    const motorway=world.motorways.owned(x+30,z+30)
    if(!hasService&&!motorway)continue
    const b=new Meter(world,x,z,rows)
    if(hasService){
      const all=survey(b,31)
      if((lit&&world.segments(b.cx,b.cz,51).some(r=>r.k>=3&&r.k<=8&&(r.flags&128)&&!(r.flags&94)&&r.speed<=65&&r.half>=2.663))||all.points.some(p=>(p.k===4||p.k===15)&&b.covers(p.x,p.z))){
        all.nodes=junctions(b)
        signposts(b,all)
        utilities(b,all)
        report.blocksScanned++
      }
    }
    if(motorway)motorwayMeshes(b)
  }
  if(!rows.length)return
  report.sections++
  const data=Buffer.alloc(6+rows.length*9)
  data.writeInt16LE(s.i)
  data.writeInt16LE(s.j,2)
  data.writeUInt16LE(rows.length,4)
  let off=6
  for(const {x,y,z,yaw,height,type} of rows){
    data.writeUInt16LE(Math.round((x-s.x+55)*50),off)
    data.writeUInt16LE(Math.round((z-s.z+55)*50),off+2)
    data.writeInt16LE(Math.round(y*32),off+4)
    data[off+6]=Math.round(yaw*128/Math.PI)&255
    data[off+7]=Math.round(height*10)
    data[off+8]=type
    off+=9
  }
  return data
}
const score=k=>{
  const [i,j]=k.split('_').map(Number)
  return (i+.5)**2+(j+.5)**2
}
const selected=keys.slice().sort((a,b)=>score(a)-score(b)).slice(0,limit)
const order=k=>{
  const [i,j]=k.split('_').map(Number)
  return Math.floor(i/4)*1e6+128*j+i
}
const sections=[]
const local=selected.slice(0,80).sort((a,b)=>order(a)-order(b))
const others=selected.slice(80).sort((a,b)=>order(a)-order(b))
for(const [i,key] of local.concat(others).entries()){
  const dest=cache&&join(cache,key+'.bin')
  const reuse=revised ? !revised.has(key) : dest&&existsSync(dest)
  if(reuse){
    const data=revised?existing.get(key):readFileSync(dest)
    report.cached++
    if(data?.length){
      if(data.length<6||data.length!==6+data.readUInt16LE(4)*9)throw Error('Invalid cached lighting page: '+key)
      report.sections++
      report.n+=data.readUInt16LE(4)
      for(let at=14;at<data.length;at+=9)report[types[data[at]]]++
      sections.push(data)
    }
  }else{
    sheet(key)
    const data=page(world.tiles.get(key))
    if(data)sections.push(data)
    if(dest){
      writeFileSync(dest+'.part',data??Buffer.alloc(0))
      renameSync(dest+'.part',dest)
    }
  }
  if(!revised&&(i===0||i%80===79))console.log('Processed',i+1,selected.length,report.n,Math.round((performance.now()-start)/1000),'s')
}
stats()
const header=Buffer.alloc(12)
header.write('AKL1')
header.writeUInt32LE(sections.length,4)
header.writeUInt32LE(report.n,8)
const compressed=gzipSync(Buffer.concat([header,...sections]),{level:9})
writeFileSync(file+'.part',compressed)
renameSync(file+'.part',file)
console.log(compressed.length,'bytes',file)
