// Check the archive centrelines and the actual steering curves, including
// starboard passing offsets and both sides of each model, at <=1 m steps.
// node test/ferry-water.mjs --complete also requires every passenger pier.
// Add --vehicles to require the SeaLink vehicle ferries as well.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet,surfaceAt,SPAN} from '../src/auckland/archive.js'
import {atPort,channel,quayGrade} from '../src/auckland/quay-profile.js'
import {FerrySchedule} from '../src/auckland/ferry-schedule.js'
import {FerryService} from '../src/auckland/ferry-service.js'
import {along} from '../src/auckland/ferry-motion.js'
import {edgeAt} from '../src/auckland/quay-ferries.js'

function read(path){
  const file=new URL('../Auckland-data/'+path+'.js',import.meta.url)
  if(!existsSync(file))return null
  return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}
const table=await new FerrySchedule(JSON.parse(read('ferries'))).ready
const vehicles=process.argv.includes('--vehicles')
const sim=await new FerryService(table,undefined,{vehicles}).ready
assert.ok(sim)
const tiles=new Map(),tracks=new Set(),covered=new Set()
const corners=new Map()
// End-on pivots turn the whole boat through the channel. Check the stern,
// gangway, centre and both bow shoulders, even when going astern.
function pose(key,p){
  const f=p.f
  const limit=Math.min(p.total*.5,Math.max(184,(p.from.pivot||0)+60,(p.to.pivot||0)+60))
  for(let s=0;s<limit;s++)for(const at of [s,p.total-s]){
    const {x,z,r}=along(p,at),dx=Math.sin(r),dz=-Math.cos(r)
    for(const u of [.33,f.gate,.5*f.l,f.l-3.181,f.l-.25])for(const side of [-1,1]){
      const w=side*edgeAt(f,u)
      const a=x+(u-f.l*.5)*dx-w*dz,b=z+(u-f.l*.5)*dz+w*dx
      const id=Math.floor(a/SPAN)+'_'+Math.floor(b/SPAN)
      if(!tiles.has(id))tiles.set(id,[])
      if(!corners.has(id))corners.set(id,[])
      corners.get(id).push(a,b,s,u,w,key)
    }
  }
}
function submit(key,p,half){
  if(half)pose(key,p)
  assert.ok(p.x.length>=2)
  let last
  for(let i=1;i<p.x.length;i++){
    const x=p.x[i-1],z=p.z[i-1],dx=p.x[i]-x,dz=p.z[i]-z
    const len=Math.hypot(dx,dz),start=p.s[i-1],total=p.total
    assert.ok(Number.isFinite(len)&&len>.001,key)
    const course=Math.atan2(dx,dz)
    if(!half&&i>1&&Math.min(start,total-start)>200){
      const delta=course-last
      assert.ok(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<.4,'Sharp turn '+key)
    }
    last=course
    // Group work by sheet. Retain just one native elevation grid at a time.
    const seg={key,x,z,dx,dz,len,half,start,total}
    const a=Math.floor((x+Math.min(0,dx)-half)/SPAN),b=Math.floor((x+Math.max(0,dx)+half)/SPAN)
    const c=Math.floor((z+Math.min(0,dz)-half)/SPAN),d=Math.floor((z+Math.max(0,dz)+half)/SPAN)
    for(let q=a;q<=b;q++)for(let r=c;r<=d;r++){
      const id=q+'_'+r
      if(!tiles.has(id))tiles.set(id,[])
      tiles.get(id).push(seg)
    }
  }
}
function vessel(leg){
  if(leg.vehicle&&!vehicles)return
  const p=sim.path(leg)
  if(!p||tracks.has(p))return p
  tracks.add(p)
  covered.add(leg.trackId)
  assert.ok(p.f.w>0)
  submit(leg.route+' '+leg.from.code+'/'+leg.fromSlot+' to '+leg.to.code+'/'+leg.toSlot,p,p.f.w)
  return p
}
for(const leg of table.paths){
  const key=leg.from.code+' to '+leg.to.code
  const x=leg.track.map(q=>q[0]),z=leg.track.map(q=>q[1]),s=[0]
  for(let i=1;i<x.length;i++)s.push(s.at(-1)+Math.hypot(x[i]-x[i-1],z[i]-z[i-1]))
  submit(key,{x,z,s,total:s.at(-1)},0)
  vessel(leg)
}
// Alternate gates and shared geometry can require a different hull.
const model=new Map()
for(let d=table.first;d<=table.last;d+=86400000){
  table.set(d,0)
  for(const leg of table.sailings){
    const path=vessel(leg)
    if(!path)continue
    if(model.has(leg.id))assert.equal(model.get(leg.id),path.f.l,'Hull length changed during a journey')
    model.set(leg.id,path.f.l)
  }
}
const total=table.paths.filter(l=>vehicles||!l.vehicle).length
if(process.argv.includes('--complete'))assert.equal(covered.size,total)
let surveyed=0,offshore=0,land=0
const problems=new Map()
for(const [id,rows] of tiles){
  const [i,j]=id.split('_').map(Number)
  const raw=read('sheets/'+id)
  const field=raw?unpackSheet(raw,false,null,read('earth/'+id)):null
  const sweep=corners.get(id)||[]
  for(let k=0;k<sweep.length;k+=6){
    const x=sweep[k],z=sweep[k+1],d=sweep[k+2],u=sweep[k+3],w=sweep[k+4],key=sweep[k+5]
    const port=atPort(x,z),wet=!port||channel(x,z)
    const h=surfaceAt(field,x,z),floor=port?quayGrade(x,z,h):h
    if(field||port)surveyed++
    else offshore++
    if(wet&&floor<-.07)continue
    land++
    const code='pose '+key
    if(!problems.has(code))problems.set(code,[+x.toFixed(2),+z.toFixed(2),+floor.toFixed(2),d,+u.toFixed(2),+w.toFixed(2)])
  }
  for(const {key,x,z,dx,dz,len,half,start,total} of rows){
    const n=Math.ceil(len)
    for(let k=0;k<n;k++){
      const t=k/n,d=start+t*len
      // A GTFS stop pin may be on a pier. Verify the entire final
      // steering path including docking, and the open-water part of GTFS.
      if(!half&&Math.min(d,total-d)<=200)continue
      for(const side of (half?[0,-half,half]:[0])){
        const a=x+t*dx-dz/len*side,b=z+t*dz+dx/len*side
        if(Math.floor(a/SPAN)!==i||Math.floor(b/SPAN)!==j)continue
        const port=atPort(a,b),water=!port||channel(a,b)
        const h=surfaceAt(field,a,b),floor=port?quayGrade(a,b,h):h
        if(field||port)surveyed++
        else offshore++
        if(water&&floor<-.07)continue
        land++
        if(!problems.has(key))problems.set(key,[+a.toFixed(2),+b.toFixed(2),+floor.toFixed(2),side])
      }
    }
  }
}
console.log('Ferry water check.',covered.size,'of',total,vehicles?'ferry paths,':'passenger paths,',tracks.size,'steering curves,',surveyed,'survey samples,',offshore,'open sea samples.')
assert.equal(land,0,JSON.stringify([...problems]))
