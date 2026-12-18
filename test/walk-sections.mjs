// node test/walk-sections.mjs [path/to/audit.json]
// With the generator's full audit, replay every overlap against the
// delivered road, kerb, path and terrain APIs. The ordinary test checks a
// street with two verge widths and several changes of survey coverage.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {sectionKey} from '../src/auckland/streetscape-section-key.js'
import {walkSection,surveyedPortion,strokeWalk} from '../src/auckland/streetscape-sections.js'
import {nearSegment} from '../src/auckland/world.js'
import {widthWalk} from '../src/auckland/streetscape-widths.js'
import {streetFootway,restoredWalks} from '../src/auckland/streetscape-walkway.js'
import {footwayOffset,vergeLanes} from '../src/auckland/streetscape-verge.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'

const {world,area,get}=district()
const stats={keys:0,sections:0,metres:0,samples:0,joins:0,probes:0,starts:0}
const failures={}
function issue(reason,x,z,key){
  const q=failures[reason]??={count:0,examples:[]}
  q.count++
  if(q.examples.length<4)q.examples.push([key,+x.toFixed(3),+z.toFixed(3)])
}

// A resurveyed width can move a portion of the walk off the kerb.
// Check the rendered panel in addition to the native centreline. Retain
// the original tolerance, way, alignment and side requirements.
function onPath(key,x,z,radius,test=()=>true){
  if(world.roadAt(x,z,radius,r=>streetFootway(r)&&test(r),true))return true
  if(!widthWalk(key))return false
  for(const r of world.segments(x,z,3)){
    if(!streetFootway(r)||!test(r))continue
    for(const p of restoredWalks(world,r)){
      if(nearSegment(x,z,p.ax,p.az,p.bx,p.bz)<=radius*radius)return true
    }
  }
  return false
}

const checked=new Set()
function inspect(r,sign){
  const code=sectionKey(r.bx,r.bz),key=r.id*sign
  const id=key+'_'+code
  const gap=footwayOffset(r,sign),q=walkSection(r,sign,gap)
  if(!q||checked.has(id))return q
  checked.add(id)
  let prior=-1
  for(const {lo,hi} of q.cuts){
    if(lo<prior-.11||lo>hi||hi>r.len+.001)issue('overlap',r.bx,r.bz,key)
    prior=hi
  }
  for(const p of q.lines){
    const {ax,az,bx,bz}=p
    if(!p.join)continue
    for(const [x,z] of [[ax,az],[bx,bz]]){
      const k=Math.floor(x/1200)+'_'+Math.floor(z/1200)
      if(!world.tiles.has(k))world.tiles.set(k,get(k))
    }
    const trail=onPath(key,bx,bz,.072)
    if(!trail)issue('missed trail',bx,bz,key)
    if(trunkInPath(ax,az,bx,bz,.623,world))issue('tree',ax,az,key)
    const n=Math.max(1,Math.ceil(Math.hypot(ax-bx,az-bz)/.384))
    for(let j=0;j<=n;j++){
      const x=ax+(bx-ax)*j/n,z=az+(bz-az)*j/n
      if(sealDistance(world,x,z)<.133)issue('join in traffic',x,z,key)
      if(world.blocked(x,z,.339))issue('join in wall',x,z,key)
      stats.probes++
    }
    stats.joins++
  }
  return q
}

function benbow(){
  area(9772,-299,394)
  const seen=new Set()
  for(const r of world.segments(9772,-299,336)){
    if(r.id!==28316821)continue
    assert.equal(r.flags&768,768)
    for(const sign of [1,-1]){
      const q=inspect(r,sign)
      if(q?.cuts.length)seen.add(sign)
      if(!q)continue
      const coords=[],mock={moveTo:(x,z)=>coords.push([x,z]),lineTo:(x,z)=>coords.at(-1).push(x,z)}
      const p=r.r[7],ox=r.bx-p[r.vertex]*.05,oz=r.bz-p[r.vertex+1]*.05
      assert(strokeWalk(mock,r.id,p,ox,oz,sign*(r.half+footwayOffset(r,sign))))
      for(const a of q.lines){
        const same=([x,z,u,v])=>Math.hypot(a.ax-x,a.az-z,a.bx-u,a.bz-v)<1e-5
        assert(coords.some(same))
      }
    }
  }
  assert.equal(seen.size,2)
  const r=world.roadAt(9772,-299,20,a=>a.id===28316821,true)
  for(const sign of [1,-1])assert(surveyedPortion(r.road,sign,r.t,footwayOffset(r.road,sign)))
}

function replay(file){
  const rows=JSON.parse(readFileSync(file,'utf8')),sheets=new Map(),keys=new Set()
  for(const {key,samples,length} of rows){
    keys.add(key)
    stats.sections++
    stats.metres+=length
    for(const p of samples){
      const grid=Math.floor(p[1]/1200)+'_'+Math.floor(p[2]/1200)
      if(!sheets.has(grid))sheets.set(grid,[])
      sheets.get(grid).push([key,p])
    }
  }
  stats.metres=+stats.metres.toFixed(2)
  stats.keys=keys.size
  for(const [grid,list] of sheets){
    world.tiles.clear()
    const load=k=>{
      if(!world.tiles.has(k))world.tiles.set(k,get(k))
    }
    load(grid)
    if(list.some(([key])=>widthWalk(key))){
      const [i,j]=grid.split("_").map(Number)
      area(i*1200+600,j*1200+600,616)
    }
    for(const [key,[way,kx,kz,x,z,depth,grade,gap,code]] of list){
      const sign=Math.sign(key)
      load(Math.floor(x/1200)+'_'+Math.floor(z/1200))
      const a=world.roadAt(kx,kz,16,r=>r.id===Math.abs(key)&&sectionKey(r.bx,r.bz)===code,true)
      if(!a){issue('missing source',kx,kz,key);continue}
      const r=a.road
      if(!(r.flags&(sign>0?256:512)))issue('unused side',kx,kz,key)
      const q=inspect(r,sign)
      if(!q||!q.cuts.some(p=>p.lo-.06<=a.t&&p.hi+.06>=a.t))issue('not replaced',kx,kz,key)
      // At a polyline vertex both adjoining segments have distance
      // zero. Select the parallel one, keeping the published ID.
      const b=onPath(key,x,z,.003,c=>c.id===way&&
        Math.abs(r.tx*c.tx+r.tz*c.tz)>=.91)
      if(!b){issue('no mapped path',x,z,key);continue}
      const side=sign*((x-kx)*r.tz-(z-kz)*r.tx)
      if(side<.209||Math.abs(side-depth)>.003)issue('wrong side',x,z,key)
      const y=world.terrain(x,z)-world.terrain(kx,kz)
      if(!Number.isFinite(y)||Math.abs(y)>.435+.135*depth)issue('grade',x,z,key)
      const seal=sealDistance(world,x,z,7)
      if(seal<.127||seal<depth-2.203)issue('median or road',x,z,key)
      stats.samples++
    }
  }
}
benbow()
if(process.argv[2])replay(process.argv[2])
console.log(JSON.stringify({stats,failures}))
assert.deepEqual(failures,{})
