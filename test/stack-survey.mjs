// node test/stack-survey.mjs [--all] [--mesh]
// Build the same house at all three street distances before and after
// applying the per-roof exclusion. Only the inferred chimney can change.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {corners,edges,ridge} from '../src/auckland/roofs.js'
import {noise,pathBounds} from '../src/auckland/world.js'
import {previousCentre} from '../src/auckland/architecture-placement.js'
import {clearRoofs} from '../src/auckland/architecture-stack-data.js'
import {extraRoofs} from '../src/auckland/architecture-stack-extra.js'
import {datedStyle} from '../src/auckland/architecture-interval.js'
import {stackRecords,continuousRoof} from '../src/auckland/architecture-stack-survey.js'
import {solarPage,roofArrays} from '../src/auckland/architecture-solar.js'
import {measuredSides} from '../src/auckland/architecture-street-cladding.js'
import {tierRecord} from '../src/auckland/architecture-tier-plan.js'
import {setbackRecord} from '../src/auckland/architecture-setback-plan.js'
import {bandSurvey} from '../src/auckland/architecture-band-plan.js'

const {get,world}=district()
const everyMesh=process.argv.includes('--mesh')
const all=everyMesh||process.argv.includes('--all')
const stats={sheets:0,sites:0,aerials:0,fixtures:0,meshed:0,stepped:0,trianglesSaved:[0,0,0]}
const saved=[0,0,0]
const ids=new Set()
const keys=Object.keys({...clearRoofs,...extraRoofs})
let added=0,attachments=0,negative=0
assert(!keys.includes('-7_-7'))
const step=Math.max(1,Math.round(keys.length/31))

function draw(m,x,z,level){
  let stacks=0,aerials=0
  class Inspector extends District{
    box(px,py,pz,w,h,d,colour,...args){
      if(w===.843&&d===.651&&colour===0x99563f){
        const centre=this.worldPoint(px,py,pz)
        if(Math.hypot(centre.x-x,centre.z-z)<.01)stacks++
      }
      if(w===.029&&h===.037&&d===1.817&&colour===0x767c7c)aerials++
      return super.box(px,py,pz,w,h,d,colour,...args)
    }
  }
  const b=new Inspector(world,m.x-.005,m.z-.005,.01,level,1)
  homes(b)
  const {parts,solids,labels}=b.finish()
  let triangles=0
  for(const part of parts){
    assert(part.p.every(Number.isFinite))
    triangles+=part.i.length/3
  }
  return {stacks,aerials,triangles,solids,labels}
}

function checkMesh(m,x,z,tv,extension,stepped){
  const page=stackRecords(m.s),stamp=page.get(m.id)
  for(let level=0;level<3;level++){
    page.delete(m.id)
    const before=draw(m,x,z,level)
    page.set(m.id,stamp)
    const after=draw(m,x,z,level)
    if(stepped||datedStyle(m)==='recent'){
      // A newer stepped survey or a documented change from open ground
      // already precludes the guessed stack without this older veto.
      assert.equal(before.stacks,0)
      assert.equal(before.aerials,0)
      assert(before.triangles>0)
      assert.deepEqual(after,before)
      continue
    }
    assert.equal(before.stacks,1,'original stack '+m.id+' level '+level)
    assert.equal(after.stacks,0)
    assert.equal(before.aerials,Number(tv&&!level))
    assert.equal(after.aerials,0)
    assert.deepEqual(after.solids,before.solids)
    assert.deepEqual(after.labels,before.labels)
    assert(before.triangles>after.triangles&&after.triangles>0)
    stats.trianglesSaved[level]+=before.triangles-after.triangles
    if(extension)saved[level]+=before.triangles-after.triangles
  }
  stats.meshed++
}

for(const [i,key]of keys.entries()){
  if(!all&&i%step)continue
  const s=get(key),page=stackRecords(s),panels=solarPage(s.x,s.z)
  const extra=extraRoofs[key]??[]
  assert(page?.size&&page.size===atob(clearRoofs[key]??'').length/8+extra.length)
  world.tiles.clear()
  world.tiles.set(key,s)
  stats.sheets++
  let seen=0
  for(const r of s.b){
    const id=r[0]
    if(r[13]?.length){
      assert(!page.has(id))
      stats.fixtures++
    }
    if(!page.has(id))continue
    assert(!ids.has(id))
    ids.add(id)
    const m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)}
    const shape=corners(r[1],s),lines=edges(shape)
    assert.notEqual(world.zone(m.x,m.z),10)
    assert(!measuredSides(m)&&!roofArrays(panels,r))
    const bands=bandSurvey(r)
    const stepped=bands?.volumes&&bands.stepped
    assert(!tierRecord(m,shape)&&!setbackRecord(m,shape)&&(!bands||stepped))
    if(stepped)stats.stepped++
    const centre=previousCentre(m)
    const seed=noise(centre.x,centre.z,id+82)
    const {c,s:sin,xmin,xmax,zmin,zmax}=ridge(shape,lines,r[8])
    const u=xmin+(xmax-xmin)*(seed<.348?.334:.683)
    const v=zmin+(zmax-zmin)*((id&2)?.362:.63)
    const x=u*c-v*sin,z=u*sin+v*c
    assert(continuousRoof(m,x,z),'signature '+id)
    assert(!continuousRoof(m,x+.02,z))
    assert(!continuousRoof(m,x,z-.02))
    assert(!continuousRoof({...m,id:id+1},x,z))
    for(const [k,value]of [[2,r[2]+1],[3,r[3]+1],[4,r[4]+1],[10,[[1]]],
        [12,[1,2,3,4,5,6]],[13,[0,20,20,9,7,11]]]){
      const q=r.slice()
      q[k]=value
      assert(!continuousRoof({...m,r:q},x,z))
    }
    const extension=extra.some(([fid])=>fid===id)
    if(extension){
      added++
      if(seed<.17)attachments++
      if(id<0){
        negative++
        const altered=r.slice()
        altered[0]=id-4294967296
        assert(!continuousRoof({...m,id:altered[0],r:altered},x,z))
      }
    }
    if(everyMesh||!seen&&!(i%step)||extension||stepped)checkMesh(m,x,z,seed<.17,extension,stepped)
    stats.sites++
    if(seed<.17)stats.aerials++
    seen++
  }
  assert.equal(seen,page.size,key)
}
assert(stats.fixtures&&stats.meshed&&stats.aerials<stats.sites)
if(all){
  assert.deepEqual([stats.sites-added,stats.aerials-attachments],[2500,1521])
  assert.equal(added,Object.values(extraRoofs).flat().length)
  assert(negative>0&&added>negative)
}
console.log(stats,{added,attachments,negative,saved})
