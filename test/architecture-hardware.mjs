// node test/architecture-hardware.mjs
// Exercise the real workshop, skylight and surveyed cover paths together.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {workshopVents} from '../src/auckland/architecture-works.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {hallRoof} from '../src/auckland/architecture-podium.js'
import {surveyedEaves} from '../src/auckland/architecture-eaves.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {pathBounds} from '../src/auckland/world.js'
import {coverTypes} from '../src/auckland/roof-levels.js'
import {roofCowl} from '../src/auckland/roof-cowl.js'

const {world,get,area}=district()
function site(key,id){
  const s=get(key),r=s.b.find(row=>row[0]===id)
  const m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)}
  area(m.x,m.z,160)
  const outline=corners(r[1],s),walls=edges(outline)
  const low=r[2]*.1,eaves=surveyedEaves(s,r)
  const skin=hallRoof(new District(world,0,0,60,2,1),m,outline,[],walls,
    low+eaves[3]*.1,low+eaves[4]*.1,r[8],0xffffff)
  function draw(level){
    const b=new District(world,0,0,60,level,1)
    commercial(b,m,outline,walls,low,null,0xffffff)
    return b
  }
  return {m,draw,skin}
}
function points(b,x,z,radius){
  const hits=[]
  for(const [key,g] of b.batches){
    for(let i=0;i<g.p.length;i+=3){
      const u=g.p[i]-x,v=g.p[i+2]-z
      if(Math.hypot(u,v)<radius)hits.push({u,v,h:g.p[i+1],key})
    }
  }
  return hits
}

// The panels on the rusted roof in Onehunga survive at their own measured
// positions. The former workshop array crosses a ridge with no such units.
for(const id of [3972411,3972418,3972765]){
  const {m,draw,skin}=site('4_6',id)
  const keepOut=[]
  workshopVents(m,skin,profile(m).seed,(x,z)=>keepOut.push([x,z]))
  assert(keepOut.length>=2)
  for(const level of [0,1]){
    const b=draw(level)
    for(const [x,z] of keepOut){
      const hits=points(b,x,z,1.1)
      assert(!hits.some(q=>q.h>skin(x+q.u,z+q.v)+.32),'Unsupported workshop unit '+id)
    }
    if(id!==3972411)continue
    const units=m.r[13]
    assert.equal(units.length,21)
    for(let k=1;k<units.length;k+=5){
      const x=m.s.x+units[k]*.1,z=m.s.z+units[k+1]*.1
      assert.equal(units[k+4],0)
      const hits=points(b,x,z,2.2)
      assert(hits.some(p=>p.key==='metal'&&p.h>skin(x+p.u,z+p.v)+.06),'Missing daylight panel')
    }
  }
}

// Real mixed covers and the two rows on an elevated deck. The cap apex
// and the top of the closed folded lid retain the laser measurement.
for(const [sheet,id,deck] of [['6_6',4090924,15.5],['2_12',4101089,24.4]]){
  const {m,draw}=site(sheet,id)
  const units=m.r[13],covers=coverTypes(m.s,m.r)
  assert(covers.includes('r'))
  if(id===4090924)assert(covers.includes('w')&&covers.includes('t'))
  for(const level of [0,1,2]){
    const b=draw(level)
    for(let i=0;i<covers.length;i++){
      const kind=covers[i]
      if(kind==='.')continue
      const k=1+5*i
      const x=m.s.x+units[k]*.1,z=m.s.z+units[k+1]*.1
      const radius=units[k+2]*.05,h=units[k+4]*.1
      const pointsAbove=points(b,x,z,radius*1.55).filter(p=>p.h>deck+.003)
      assert(pointsAbove.length>0)
      assert(!pointsAbove.some(q=>q.key==='ventilation'))
      const top=Math.max(...pointsAbove.map(q=>q.h))
      assert(Math.abs(deck+h-top)<1e-5,'Unregistered cap elevation '+id)
      if(kind!=='w'){
        assert(pointsAbove.some(q=>q.h===top&&Math.hypot(q.u,q.v)<1e-6))
        assert(pointsAbove.some(q=>Math.abs(Math.hypot(q.u,q.v)-radius)<1e-6))
      }
    }
  }
}

// A pitched boot and a ridge crossing at the shortest surveyed height.
for(const level of [0,1,2,3])for(const [curve,h] of [[0,.4],[.085,.4],[0,1.7]]){
  const b=new District(world,0,0,60,level,1)
  const q={point:(u,h,v)=>[u,h,v],surface:(u,v,h)=>[u,.4*u+h,v],center:0,a:-.16,b:.16,curve}
  roofCowl(b,q,.8,h,true)
  if(level===3){assert.equal(b.batches.size,0);continue}
  let count=0
  for(const [key,{p,n,c,i}] of b.batches){
    assert(['paint','metal'].includes(key))
    count+=i.length/3
    assert(c.every(a=>a>0&&a<=1))
    for(let j=0;j<p.length;j+=3){
      assert(Math.abs(Math.hypot(n[j],n[j+1],n[j+2])-1)<1e-6)
      assert(Math.max(Math.abs(p[j]),Math.abs(p[j+2]))<=.40001)
      assert(p[j+1]<=h+1e-5)
    }
  }
  assert(count>0&&count<=[840,260,88][level],'Roof hardware triangle budget')
}
console.log('Workshop roofs, daylight panels and registered rooftop covers verified')
