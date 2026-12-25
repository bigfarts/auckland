// node test/vegetation-photo-beds.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {bandSurvey} from '../src/auckland/architecture-band-plan.js'
import {registeredBed} from '../src/auckland/vegetation-photo-beds.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {treeAxes} from '../src/auckland/vegetation-packet.js'

const {world,area}=district()
area(16906,4415,240)
const house=[...world.houses(16906,4415,70)].find(m=>m.id===4075727)
const [ox,oz,c,s]=bandSurvey(house.r).sections.base
const u=(x,z)=>c*(x-ox)+s*(z-oz)
const w=(x,z)=>s*(x-ox)-c*(z-oz)
const moved=structuredClone(house.r)
moved[1][0]++
assert.equal(registeredBed(null,{id:house.id,r:moved},assert.fail),false)
assert.equal(registeredBed(null,{id:-1},assert.fail),false)

const models=new Map(),meshes=new Map()
function checkSpread(t,x,z,margin){
  const axes=new Float32Array(16)
  treeAxes(axes,0,t,t.form)
  if(!meshes.has(t.form))meshes.set(t.form,[0,1,2].flatMap(l=>plant(t.form,l,models)))
  for(const [g] of meshes.get(t.form)){
    const p=g.attributes.position
    for(let j=0;j<p.count;j++){
      const a=p.getX(j),b=p.getY(j),d=p.getZ(j)
      const dx=axes[0]*a+axes[4]*b+axes[8]*d
      const dz=axes[2]*a+axes[6]*b+axes[10]*d
      assert(Math.hypot(dx,dz)<margin,'Leaf extends beyond clearance')
      assert(u(x+dx,z+dz)<4.4,'Leaf crosses the approach to the steps')
    }
  }
}
function stations(x,z,size,tier){
  const b=new District(world,x,z,size,tier,1)
  treesIn(b)
  const site=new PlantingSite(b),rows=[]
  for(const t of b.crowns){
    const a=b.ox+t.x,d=b.oz+t.z,i=u(a,d),j=w(a,d)
    if(i< -1||i>11.2||j>0||j< -5.02)continue
    assert(t.form==='shrub'||t.form==='lily','Unobserved transverse row')
    const margin=t.rx*(t.form==='shrub'?1.27:1.11)
    assert(site.clear(a,d,margin,margin+.073)&&!site.paved(a,d))
    assert(Math.abs(site.elevation(a,d)-t.y)<.001,'Root off the bank')
    assert(i+margin<4.4&&j+margin< -0.2,'Occupied steps or veranda')
    checkSpread(t,a,d,margin)
    rows.push({i,j,key:t.key,form:t.form,y:t.y})
  }
  return rows
}
const keys=rows=>rows.map(p=>p.key).sort()
const rows=stations(16860,4380,60,0)
assert.equal(new Set(keys(rows)).size,11)
assert.deepEqual(keys(rows),keys(stations(16860,4380,60,1)))
const split=[0,1].flatMap(i=>[0,1].flatMap(j=>stations(16890+20*i,4400+20*j,20,0)))
assert.deepEqual(keys(rows),keys(split),'Duplicate or missing plant across a block edge')
const groups=[rows.filter(p=>p.i>0),rows.filter(p=>p.i<0&&p.form==='shrub'),rows.filter(p=>p.form==='lily')]
assert.deepEqual(groups.map(group=>group.length),[4,4,3])
for(const group of groups){
  group.sort((a,b)=>b.j-a.j)
  for(let i=1;i<group.length;i++){
    const drop=group[i-1].y-group[i].y
    assert(drop>.07&&drop<.43,'Roots should descend this bank')
  }
}
console.log('Registered low plants',groups.map(group=>group.length))

// Two distinct shrub groups flank the broad court in Flat Bush.
// The public tree and narrower shrubs on the neighbour remain independent.
{
  area(14924,13356,196)
  const m=[...world.houses(14924,13356,41)].find(q=>q.id===4100409)
  const [x,z,c,s]=bandSurvey(m.r).sections.base
  function group(level){
    const b=new District(world,14880,13320,60,level,1)
    treesIn(b)
    const site=new PlantingSite(b),left=[],right=[]
    for(const t of b.crowns){
      if(t.form!=='shrub'||!t.hue)continue
      const a=t.x+b.ox,d=t.z+b.oz
      const u=(a-x)*c+(d-z)*s,w=(a-x)*s-(d-z)*c
      if(u< -1||u>13.4||w< -5||w>-.3)continue
      assert(Math.abs(site.elevation(a,d)-t.y)<.001&&!site.paved(a,d))
      assert(t.h>1.71&&t.h<2.4&&t.hue[0]>t.hue[1]&&t.hue[1]>t.hue[2])
      const axes=new Float32Array(16)
      treeAxes(axes,0,t,t.form)
      for(const [g] of meshes.get('shrub')){
        const p=g.attributes.position
        for(let i=0;i<p.count;i++){
          const A=p.getX(i),B=p.getY(i),D=p.getZ(i)
          const dx=axes[0]*A+axes[4]*B+axes[8]*D,dz=axes[2]*A+axes[6]*B+axes[10]*D
          const station=u+dx*c+dz*s
          assert(station<.821||station>11.16,'Leaves crossing the garage approach')
        }
      }
      ;(u<1?left:right).push(t)
    }
    assert.equal(left.length,4)
    assert.equal(right.length,3)
    return keys([...left,...right])
  }
  const near=group(0)
  assert.deepEqual(near,group(1))
  console.log('Shrubs beside a recessed garage',near.length)
}
