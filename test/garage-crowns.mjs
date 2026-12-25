// Check the surveyed tree heights, open ground and common near/far lean.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {roofCrowns} from '../src/auckland/vegetation-roof-crowns.js'
import {fittedTree,originalTree} from '../src/auckland/forest.js'
import {surveyedLean} from '../src/auckland/vegetation-spread.js'
import {treePacket,treeForm} from '../src/auckland/vegetation-packet.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {touchesFurniture} from '../src/auckland/vegetation-furniture.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {archived} from '../scripts/auckland/roof-halls-mesh.mjs'
import {safe,raster} from '../scripts/auckland/vegetation-lean-profile.mjs'

const {area,world}=district(),pages=new Map()
function regional(x,z){
  const key=Math.floor(x/1200)+'_'+Math.floor(z/1200)
  if(!pages.has(key))pages.set(key,outlook(archived(key).raw).trees)
  const {stem,spread}=pages.get(key),hits=[]
  for(let k=0;k<stem.length;k+=4){
    if(Math.hypot(stem[k]-x,stem[k+2]-z)>.02)continue
    hits.push({h:stem[k+3],dx:(spread[k+2]-128)/12,dz:(spread[k+3]-128)/12})
  }
  assert.equal(hits.length,1,'Expected one regional stem '+[x,z])
  return hits[0]
}

const sites=new Map()
function find(x,z,level){
  const size=60<<level,u=Math.floor(x/size)*size,v=Math.floor(z/size)*size
  const id=[size,u,v].join('_')
  if(!sites.has(id)){
    area(x,z,size+122)
    const site=new PlantingSite(new District(world,u,v,size,level,2))
    sites.set(id,{site,stems:[...resolvedTrees(site)]})
  }
  const {site,stems}=sites.get(id)
  const hits=stems.filter(t=>Math.hypot(t.x-x,t.z-z)<.06)
  assert.equal(hits.length,1,'Unexpected base '+[x,z,level])
  return [site,hits[0]]
}
for(const [u,v,h,rx,rz,y,x,z,habit] of roofCrowns){
  const far=regional(x,z)
  assert(Math.abs(far.h-h)<=.126)
  assert(Math.hypot(far.dx+x-u,far.dz+z-v)<.061)
  for(const level of [0,1,2]){
    const [site,t]=find(x,z,level)
    assert(site.clear(x,z,.38,.75)&&!site.paved(x,z))
    assert(!touchesFurniture(site,x,z,.54)&&sealDistance(world,x,z,3)>.5)
    assert(t.recovered&&t.classified)
    assert(Math.abs(t.y-y)<.06&&Math.abs(t.h-h)<.015)
    assert(Math.hypot(t.dx+x-u,t.dz+z-v)<.04)
    assert.equal(t.rx,rx)
    assert.equal(t.rz,rz)
    assert.equal(t.form,habit)
    if(habit==='broad'&&Math.hypot(u-x,v-z)>.16*h){
      assert(t.raised)
      const tree=fittedTree(site,t)
      const [{form,data}]=treePacket([tree],2)
      assert(safe(site,tree,data,data,form))
      let sumX=0,sumZ=0,n=0
      for(const [i,height] of raster(form,data,level).entries()){
        if(height<=h*.405)continue
        sumX+=i%33-16
        sumZ+=Math.floor(i/33)-16
        n++
      }
      const offset=Math.hypot(sumX/n+x-u,sumZ/n+z-v)
      assert(offset<.8,'Missed upper crown '+[x,z,level,offset])
    }
  }
}

const x=-6427.5,z=3335.5
const far=regional(x,z)
for(const level of [0,1,2]){
  const [site,t]=find(x,z,level),next=fittedTree(site,t)
  const old=originalTree(site,t)
  const [{data:a,form}]=treePacket([old],2),[{data:b}]=treePacket([next],2)
  assert.equal(next.dx,-1.5)
  assert.equal(next.dz,.25)
  assert.equal(far.dx,next.dx)
  assert.equal(far.dz,next.dz)
  assert(safe(site,next,a,b,form))
  for(const k of ['x','z','h','dx','dz','rx','rz']){
    const changed={...t,[k]:t[k]+.5}
    assert.equal(surveyedLean(changed,treeForm),changed)
  }
}
console.log(roofCrowns.length,'profiles and one revised lean verified across four detail levels')
