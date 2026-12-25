// No network. Optional final argument is the withheld return set emitted
// by scripts/auckland/silo-survey.py.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {within} from '../src/auckland/world.js'
import {roadLayers} from '../src/auckland/paving.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {siloYards} from '../src/auckland/architecture-silo-yards.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {footprint} from '../src/survey/geometry.js'
import {applySilos,siloRanges,siloSites,siloSurvey} from '../src/auckland/architecture-silo-plan.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {archived,indices,owner,distant} from '../scripts/auckland/roof-halls-mesh.mjs'

const controls=process.argv[2]&&JSON.parse(readFileSync(process.argv[2]))
const sky=gunzipSync(Buffer.from(readFileSync('Auckland-data/skyline.js','utf8').split('"')[3],'base64'))
const direct=JSON.parse(sky).skyline.find(([i,j])=>i===2&&j===7)
const tall=Buffer.from(JSON.stringify({skyline:[[2,7,direct[2].filter(q=>q[0]===3932394)]]}))
const prior=district(),now=district()
const totals={}
function stats(label,before,after){
  assert(after.every(Number.isFinite),'Missing revised surface '+label)
  const q=totals[label]??={points:0,common:0,old:0,next:0,all:0}
  for(let k=0;k<before.length;k++){
    q.points++
    q.all+=after[k]
    if(Number.isFinite(before[k])){
      q.common++
      q.old+=before[k]
      q.next+=after[k]
    }
  }
}

// Check the final decoded page contains each isolated replacement in
// exactly one location, and use only its referenced triangles for rays.
function linked(city,start,position){
  const p=city.position
  let found
  search:for(let i=start*3;i<=p.length-position.length;i+=3){
    for(let k=0;k<position.length;k++)if(p[i+k]!==position[k])continue search
    assert.equal(found,undefined)
    found=i/3
  }
  assert.notEqual(found,undefined)
  return found
}

function walk(world,s,rows,points,level){
  const ray=rays(points,true)
  const obstacles=[]
  for(const r of rows){
    const {x,z}=owner(s,r)
    const b=new District(world,x-.01,z-.01,.02,level,1)
    homes(b)
    const {parts,solids}=b.finish()
    assert(parts.length>0)
    for(const q of parts){
      assert(q.p.every(Number.isFinite)&&q.n.every(Number.isFinite)&&q.u.every(Number.isFinite))
      ray.mesh(q.p,q.i,b.ox,b.oz)
    }
    if(siloSurvey(r))obstacles.push(...solids)
  }
  return {errors:ray.error(),obstacles}
}

function blocked(world,obstacles,x,z){
  if(world.blocked(x,z,.22,m=>!insideArcade(m,x,z,.22,world)))return true
  return obstacles.some(([a,b,w,d,t])=>{
    const u=(x-a)*Math.cos(t)-(z-b)*Math.sin(t)
    const v=(x-a)*Math.sin(t)+(z-b)*Math.cos(t)
    return Math.hypot(Math.max(0,Math.abs(u)-w),Math.max(0,Math.abs(v)-d))<.201
  })
}
function closest(s,r,x,z){
  let best=Infinity
  for(let i=0,j=r[1].length-2;i<r[1].length;j=i,i+=2){
    const a=s.x+r[1][j]*.1,b=s.z+r[1][j+1]*.1
    const c=s.x+r[1][i]*.1-a,d=s.z+r[1][i+1]*.1-b
    const t=Math.max(0,Math.min(1,((x-a)*c+(z-b)*d)/(c*c+d*d)))
    best=Math.min(best,Math.hypot(x-a-t*c,z-b-t*d))
  }
  return best
}
function checkRoads(world,x0,z0,obstacles){
  let checks=0
  for(const r of world.segments(x0,z0,65)){
    if(r.flags&4)continue
    for(let l=0;l<r.len;l+=.33){
      const x=r.ax+l*r.tx,z=r.az+l*r.tz
      if(Math.hypot(x-x0,z-z0)>65)continue
      for(const d of [0,r.half-.4,.4-r.half]){
        const a=x-d*r.tz,b=z+d*r.tx
        if(blocked(prior.world,[],a,b))continue
        assert(!blocked(world,obstacles,a,b),'New obstruction at '+[r.k,a,b])
        checks++
      }
    }
  }
  return checks
}

let k=0
for(const [key,page] of Object.entries(siloSites)){
  const {n,size,p,raw}=archived(key)
  const [x0,z0]=page.origin
  const [i,j]=key.split('_').map(Number)
  delete siloSites[key]
  const old=outlook(raw,false).city
  const directBefore=i===2&&outlook(tall,true).city
  prior.area(x0,z0,325)
  const original=prior.get(key)
  const initial=original.b.filter(r=>page.rows.has(r[0]))
  assert.equal(initial.length,page.original.length)
  siloSites[key]=page
  now.area(x0,z0,325)
  const s=now.get(key)
  const farSheet=unpackSheet(gunzipSync(Buffer.from(readFileSync('Auckland-data/sheets/'+key+'.js','utf8').split('"')[3],'base64')))
  const yards=siloYards(s,[])
  assert(yards.length>0)
  assert.deepEqual(siloYards(farSheet,[]),yards)
  assert.deepEqual(siloYards(original,[]),[])
  const ground=roadLayers(new District(now.world,x0-84,z0-84,168,0,1))
  for(const [,finish,ring] of yards){
    assert(ground.areas.some(q=>q.finish===finish&&String(q.p)===String(ring)))
  }
  const current=s.b.filter(r=>page.rows.has(r[0]))
  assert.equal(current.length,page.rows.size)
  const city=outlook(raw,false).city
  const directAfter=i===2&&outlook(tall,true).city
  const spans=previous(i,j,p,n,size)
  const probes=controls?.[k++]
  const pts=probes?probes.flatMap(q=>q[2]).map(([a,b,y])=>[a+x0,b+z0,y]):
    page.rings.map(([,a,b,,,peak])=>[a*.01+x0,b*.01+z0,peak*.01])
  const earlier=rays(pts,true),later=rays(pts,true)
  if(i===2){
    earlier.mesh(directBefore.position,directBefore.index,0,0)
    later.mesh(directAfter.position,directAfter.index,0,0)
    assert(Math.max(...directAfter.position.filter((_,k)=>k%3===1))>43.1)
  }
  for(const [id,,,first,count] of page.original){
    if(first==null)continue
    const end=first+count
    const active=spans.filter(q=>q.first<end&&q.end>first)
    assert.equal(active.length,1)
    assert.equal(active[0].r[0],id)
    const used=indices(old,first,end)
    assert(used.length)
    earlier.mesh(old.position,used,s.x+600,s.z+600,1/32)
    assert.equal(indices(city,first,end).length,0)
    const clash=[{first,end}]
    assert.equal(siloRanges(i,j,p,n,size,clash),clash)
    const changed=Buffer.from(p)
    changed[first]^=1
    assert.equal(siloRanges(i,j,changed,n,size,null),null)
    assert.equal(siloRanges(i,j,p,n,size+1,null),null)
    assert.equal(siloRanges(i,j,p,n+1,size,null),null)
  }
  for(const r of current){
    const id=r[0]
    const before=initial.find(q=>q[0]===id)
    const bin=siloSurvey(r)
    const plan=footprint(r,s)
    if(before){
      assert.notEqual(plan.stamp,footprint(before,original).stamp)
      const stale=structuredClone(initial)
      stale.find(q=>q[0]===id)[1][0]++
      const copy=structuredClone(stale)
      applySilos(i,j,stale)
      assert.deepEqual(stale,copy)
    }else assert(id< -1e11)
    if(id===4073598){
      assert.deepEqual(r.slice(2),before.slice(2))
      const strip=q=>q[1].filter((_,k)=>k<32||k>=36)
      assert.deepEqual(strip(r),strip(before))
      const check=probes?.find(q=>q[0]===id)?.[1]
      if(check){
        const errors=row=>check.map(([x,z])=>closest(s,row,x+x0,z+z0))
        stats('warehouse',errors(before),errors(r))
      }
    }else{
      assert(bin)
      assert(yards.some(([,,ring])=>within(ring,bin.x-s.x,bin.z-s.z,.1)))
      assert(Math.abs(plan.base+plan.height-bin.peak)<.051)
      const copy=structuredClone(r)
      copy[1][0]++
      assert.equal(siloSurvey(copy),undefined)
      if(bin.mate)continue
    }
    const {position,count}=distant(s,r)
    const start=linked(city,n,position)
    const used=indices(city,start,start+count)
    assert(used.length)
    later.mesh(city.position,used,s.x+600,s.z+600,1/32)
  }
  for(const [id,a,b,radius] of page.rings){
    const row=initial.find(q=>q[0]===id)
    const q=probes?.find(h=>h[0]===id)
    if(!q||!q[1].length||id===3932394)continue
    const old=q[1].map(([x,z])=>row?closest(s,row,x0+x,z0+z):Infinity)
    const measured=q[1].map(([x,z])=>Math.abs(Math.hypot(x-a*.01,z-b*.01)-radius*.01))
    stats('radial',old,measured)
  }
  const far=later.error()
  if(controls)stats('skyline',earlier.error(),far)
  else assert(far.every(v=>v<.61))
  for(let level=0;level<3;level++){
    const {obstacles,errors}=walk(now.world,s,current,pts,level)
    if(controls)stats('LOD'+level,walk(prior.world,original,initial,pts,level).errors,errors)
    else assert(errors.every(v=>v<.64))
    for(const r of current)if(siloSurvey(r)){
      const bin=siloSurvey(r)
      assert.equal(blocked(now.world,obstacles,bin.x,bin.z),!!bin.mate)
      if(bin.mate)continue
      const offset=bin.port?bin.r-.22:bin.r*.581
      const a=bin.x-offset*Math.sin(bin.angle),b=bin.z+offset*Math.cos(bin.angle)
      assert(blocked(now.world,obstacles,a,b))
      for(let t=0;t<24;t++){
        const u=bin.x+Math.cos(t*Math.PI/12)*bin.r
        const v=bin.z+Math.sin(t*Math.PI/12)*bin.r
        assert(!now.world.blocked(u,v,.11,m=>m.id!==r[0]),'Adjacent wall '+r[0])
      }
    }
    if(!level)console.log(key,'control points',pts.length,'spans',page.original.filter(q=>q.length===6).length,
      'obstacles',obstacles.length,'road samples',checkRoads(now.world,x0,z0,obstacles))
  }
}
for(const [name,v] of Object.entries(totals)){
  const old=v.old/v.common,common=v.next/v.common,all=v.all/v.points
  console.log(name,v.points,v.common,old.toFixed(4),common.toFixed(4),all.toFixed(4))
  assert(v.common>0&&common<old)
}
