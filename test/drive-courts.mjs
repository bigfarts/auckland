// The actual driveway remains narrow. The registered strip beside
// it changes only the ground finish and inferred planting clearance.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {raw} from './terrace-rays.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {nearSegment,within} from '../src/auckland/world-math.js'
import {mappedAccess} from '../src/auckland/access-surface.js'
import {driveFinish} from '../src/auckland/streetscape-drive-finish.js'
import {driveCourts,courtMargins,paintHouseCourts} from '../src/auckland/streetscape-house-courts.js'
import {rebuiltCourtStamp} from '../src/auckland/streetscape-rebuilt-courts.js'
import pages from '../src/auckland/streetscape-drive-court-data.js'

const manifest=JSON.parse(readFileSync(new URL('../scripts/auckland/drive-courts.json',import.meta.url)))
const {area,world,get}=district()
const owners=new Set()
let ways=0,parts=0,seams=0,worst=0,tapers=0
function probe(){
  return {
    save(){},restore(){},closePath(){},setLineDash(){},
    beginPath(){this.path=[]},
    moveTo(x,z){this.path.push([x,z])},lineTo(x,z){this.path.at(-1)?.push(x,z)},
    fill(){this.active=this.path[0]},stroke(){this.drawn.push([this.active,this.path,this.strokeStyle])},
    drawn:[]
  }
}
assert.deepEqual(Object.keys(manifest),Object.keys(pages))
for(const [key,page] of Object.entries(pages)){
  const s=get(key),list=driveCourts(s)
  assert.equal(list,driveCourts(s))
  assert.deepEqual(list,driveCourts(unpackSheet(raw('sheets',key))),key)
  const reversed={...s}
  for(const f of ['b','r','l','d'])reversed[f]=s[f].slice().reverse()
  assert.deepEqual(driveCourts(reversed),list,key)
  assert.deepEqual(list.map(q=>q.way).sort(),manifest[key].map(Math.abs).sort(),key)
  for(const [ids,stamp,quads,way] of page){
    assert.equal(rebuiltCourtStamp(s,ids,quads,way),stamp)
    const lane=s.r.find(r=>r[0]===way)
    assert.equal(lane[1],21)
    assert.equal(lane[2],287)
    const active=list.filter(q=>q.way===way)
    assert.equal(active.length,quads.length)
    const trace=probe(),finish=driveFinish(way,lane[1],lane[4],false)
    mappedAccess(trace,{x:s.x,z:s.z,id:way,w:2.87,p:lane[7],flags:lane[4]},false,finish)
    const [,joints,tone]=trace.drawn.at(-1)
    for(const [j,q] of active.entries()){
      const {p}=q,x=q.x+s.x,z=q.z+s.z
      assert.deepEqual(p,quads[j].map(v=>v*.1))
      assert(q.joints.lines.every(Number.isFinite))
      const dx=p[2]-p[0],dz=p[3]-p[1],length=Math.hypot(dx,dz)
      for(const i of [0,2]){
        const k=6-i,shift=((p[k]-p[i])*dx+(p[k+1]-p[i+1])*dz)/length
        if(Math.abs(shift)>.2)tapers++
      }
      assert.equal(tone,'rgb(41,219,'+(q.chip?18:8)+')')
      area(x,z,174)
      const b=new District(world,x-30,z-30,60,0,1)
      assert(courtMargins(b,3).some(r=>within(r,x,z)),way)
      assert(!world.blocked(x,z,.1),way)
      const g=probe()
      paintHouseCourts(g,s,'',b,3)
      const hit=g.drawn.find(([path])=>path.length===8&&path.every((t,k)=>t===p[k]+(k%2?s.z:s.x)))
      assert(hit&&hit[1].length>=2,way)
      for(const [a,b,c,d] of hit[1]){
        const error=Math.sqrt(Math.min(...joints.map(line=>
          Math.min(nearSegment(a,b,...line),nearSegment(c,d,...line)))))
        assert(error<.001,way+' joint error '+error)
        worst=Math.max(worst,error)
        seams++
      }
      parts++
    }
    const mismatch=fields=>assert(!driveCourts({...s,...fields}).some(q=>q.way===way),way)
    for(const id of ids){
      owners.add(id)
      mismatch({b:s.b.filter(r=>r[0]!==id)})
    }
    const rest=s.r.filter(r=>r[0]!==way)
    mismatch({r:rest})
    mismatch({r:[...rest,lane,lane]})
    for(const i of [1,2,4,7]){
      const changed=structuredClone(lane)
      if(i===7)changed[7][0]++
      else changed[i]++
      mismatch({r:[...rest,changed]})
    }
    mismatch({l:[...s.l,[4,0,0,quads[0].slice(0,4)]]})
    mismatch({d:[...s.d,[quads[0][0]*.1,quads[0][1]*.1,'A','']]})
    ways++
  }
}
assert.deepEqual([ways,parts,owners.size,Object.keys(pages).length,tapers],[38,44,121,30,16])
// This neighbouring lane has a prominent divider in the centre of the
// source trace. Leave the measured terrace sites to their own layer.
for(const [key,way] of [['12_3',1012638118],['-8_0',1424760524]]){
  const s=get(key)
  assert(s.r.some(r=>r[0]===way))
  assert(!driveCourts(s).some(q=>q.way===way))
}
const paired=driveCourts(get('4_4')).filter(q=>q.way===303402019)
assert.equal(paired.length,2)
assert.equal(paired[0].id,paired[1].id)
console.log({ways,parts,plans:owners.size,tapers,seams,worst})
