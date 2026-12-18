// Refit the low road spans against their LiDAR returns, constrained by
// the physical train envelope. Rebuild terrain-spans and terrain-wires
// afterwards, in that order.
//   PYTHON=... node scripts/auckland/terrain-rail.mjs /path/to/city --write
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {Bridges} from '../../src/auckland/bridges.js'
import {WIRE} from '../../src/auckland/streetscape-track-grade.js'
import {nearTrack,projected,gauge} from './terrain-clearance.mjs'

const {world}=district(),fw=world.motorways
const archive=new URL('../../Auckland-data/bridges.js',import.meta.url)
const bytes=Buffer.from(readFileSync(archive,'utf8').split('"')[3],'base64')
const bridges=new Bridges(JSON.parse(gunzipSync(bytes)),fw,false)
const ways=new Map(),links=new Map()
const key=p=>Math.round(p.x*20)+'_'+Math.round(p.z*20)
// The station galleries are supplied separately during the station rebuild.
const skip=new Set([121641637,1548342963,1548273776,1548273777,353382147,353379215,353379213,1343720878,1020828495,1548342955,1548342956,1020828380,90522012,23948920,636700944,1108472145,1122845280,719089220,37790416,705614864,989762083,376319920,82008942,348833812,118781205,1000659758])
for(const group of bridges.owners.values())for(const {route:r,a,b,end} of group){
  if(skip.has(r.id))continue
  if(!ways.has(r.id))ways.set(r.id,{id:r.id,k:r.k,ramp:r.ramp,half:r.half,points:[],limits:[]})
  const way=ways.get(r.id)
  way.points.push(a)
  if(end)way.points.push(b)
}
for(const w of ways.values()){
  w.points.sort((a,b)=>a.len-b.len)
  // One source way can contribute two disconnected approach stubs.
  w.split=w.points[1].len===0
  for(const p of w.points){
    if(!links.has(key(p)))links.set(key(p),new Set())
    links.get(key(p)).add(w.id)
  }
}

const spans=new Map(),fit=new Set()
for(const {s,e,motorway} of nearTrack(bridges,fw)){
  const {a,b,route:r}=s
  const w=ways.get(r.id)
  if(!motorway&&(!w||w.split))continue
  const road=r.k<=9
  const sample=(p,f,side)=>{
    const d=motorway?(side<0?-p.right:p.left):side*(r.half+(road?.25:.04))
    const rise=motorway?p.bank*d+(p.blend?.[side<0?0:1]||0):0
    return [p.x+p.nx*d,p.z+p.nz*d,p.y+.052+rise,f]
  }
  const q=[sample(a,0,-1),sample(b,1,-1),sample(b,1,1),sample(a,0,1)]
  const margin=(e.mask&WIRE)?5.024:4.673
  // The strip and its underside may have opposite triangulation diagonals.
  for(const tri of [[0,1,2],[2,3,0],[1,2,3],[3,0,1]]){
    for(const [,,h,f] of gauge(projected(e,tri.map(i=>q[i])),1.57)){
      if(h<1.15||h>8.35)continue
      if(!spans.has(r.id))spans.set(r.id,{r,motorway,cuts:[]})
      const cuts=spans.get(r.id).cuts
      const z=a.y+(b.y-a.y)*f+margin-h
      cuts.push([a,b,f,z])
      if(motorway)continue
      const depth=road?.348:.287
      if(h<margin+depth+.23)fit.add(w.id)
      w.limits.push([w.points.indexOf(a),f,z+depth])
    }
  }
}
// Preserve the separately measured station landing and rail soffit.
for(const id of [91374195,91374197,623889392,732510411,740629477,740629478,1510780267,1510780268,1510780269]){
  fit.delete(id)
  spans.delete(id)
}
// Remuera has two landings shared with the independently built station
// stairs. Point Resolution has a transverse stair at an interior node.
for(const id of [1000659755,1000659757,223210051,1377088767])fit.add(id)
const selected=new Set(fit)
for(let i=0;i<2;i++)for(const id of [...selected]){
  for(const p of ways.get(id)?.points||[])for(const other of links.get(key(p)))if(!ways.get(other).split)selected.add(other)
}
const rows=[...selected].sort((a,b)=>a-b).map(id=>{
  const w=ways.get(id)
  return {...w,fit:fit.has(id),points:w.points.map(p=>({
    x:p.x,z:p.z,y:p.y,nx:p.nx,nz:p.nz,u:p.len,
    seat:!!p.seat,fixed:[...links.get(key(p))].some(other=>!selected.has(other))
  }))}
})

const root=process.argv.slice(2).find(a=>!a.startsWith('--'))
if(!root)throw Error('Expected the cached city directory')
const py=fileURLToPath(new URL('./terrain-rail.py',import.meta.url))
const response=spawnSync(process.env.PYTHON||'python3',[py,root],{
  input:JSON.stringify(rows),encoding:'utf8',maxBuffer:8*1024*1024
})
if(response.status!==0)throw response.error||Error(response.stderr)
const fitted=JSON.parse(response.stdout)
const profiles=[]
for(const {id,points} of rows){
  const heights=fitted[id]
  if(heights.length!==points.length)throw Error('Malformed profile '+id)
  if(!heights.some((h,i)=>Math.abs(h-points[i].y*1000)>.5))continue
  profiles.push([id,heights])
  ways.get(id).points.forEach((p,i)=>p.y=heights[i]*.001)
}

// Where the measured clearance will not accommodate the usual deep
// girders, use the available depth for a continuous plate instead.
const slabs=[]
for(const [id,{r,cuts,motorway}] of spans){
  if(r.k>9)continue
  const depth=Math.min(...cuts.map(([a,b,f,z])=>a.y+(b.y-a.y)*f-z))
  const normal=motorway?Math.min(1.496,.752+.165*r.lanes):Math.min(1.5,.27+r.half*.161)
  if(depth>normal+.41)continue
  if(depth<.33)throw Error('Insufficient soffit depth at '+id+': '+depth)
  slabs.push([id,Math.floor(Math.min(normal,depth-.012)*1000)])
}
slabs.sort(([a],[b])=>a-b)
function entries(data,group){
  let out=''
  data.forEach((row,i)=>{
    if(i%group===0)out+='\n  '
    out+=JSON.stringify(row)+','
  })
  return out.slice(0,-1)+'\n'
}
const text='// Generated by scripts/auckland/terrain-rail.mjs from LINZ DSM and rail geometry.\n'+
  '// OSM way to vertex heights in mm (NZVD2016), then plate depths in mm.\n'+
  'export const railProfiles=new Map(['+entries(profiles,1)+'])\n'+
  'export const railDepth=new Map(['+entries(slabs,6)+'])\n'
const target=new URL('../../src/auckland/terrain-rail-data.js',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(target,text)
else if(readFileSync(target,'utf8')!==text)throw Error('Regenerate terrain-rail-data.js with --write')
console.log({crossings:spans.size,profiles:profiles.length,slabs:slabs.length})
