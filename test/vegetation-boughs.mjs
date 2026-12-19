// Exercise the assembled worker transforms against the surveyed avenue
// envelopes and all three levels of their actual branch geometry.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {measuredStems} from '../src/auckland/vegetation-measured.js'
import {stemSurvey} from '../src/auckland/vegetation-stem-survey.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {treeForm,treePacket} from '../src/auckland/vegetation-packet.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {patterns} from '../src/auckland/vegetation-clusters.js'

const near=(a,b)=>assert(Math.abs(a-b)<.00002,[a,b].join(' vs '))
const shapes=new Map(),arms=new Map()
for(let id=0;id<patterns.length;id++){
  const form='vault'+id
  const low=[]
  for(const level of [0,1,2]){
    for(const [g] of crown(form,level,shapes)){
      const p=g.attributes.position.array
      for(let k=0;k<p.length;k+=3)if(p[k+1]>=.55&&p[k+1]<4.2)low.push(p[k],p[k+1],p[k+2])
    }
  }
  arms.set(form,low)
}

const {world,area}=district()
const used=new Set(),headings=new Set(),streets=new Set()
let total=0,fitted=0
function verify(t){
  const form=treeForm(t)
  assert.equal(form,'vault'+t.branchForm)
  const [{data:m}]=treePacket([t],2)
  assert(m.every(Number.isFinite))
  const [{data:w}]=treePacket([{...t,branchAngle:0}],2)
  // In any road frame the projection of the original ellipse has the
  // same radius. Height, lean and root position are never rotated.
  for(const k of [1,3,4,5,6,7,9,11,12,13,14,15])near(m[k],w[k])
  for(const [u,v] of [[1,0],[0,1],[.6,.8],[-.8,.6]]){
    const radius=a=>Math.hypot(a[0]*u+a[2]*v,a[8]*u+a[10]*v)
    near(radius(m),radius(w))
  }
  assert(m[0]*m[10]-m[2]*m[8]>0)
  const hit=world.roadAt(t.x,t.z,6,r=>r.k>2&&r.k<9&&!(r.flags&6))
  assert(hit)
  const {road,side}=hit
  const nx=-Math.sign(side)*road.tz,nz=Math.sign(side)*road.tx
  const a=m[0]*nx+m[2]*nz,b=m[4]*nx+m[6]*nz,c=m[8]*nx+m[10]*nz
  const gap=hit.d-road.half
  const p=arms.get(form)
  for(let k=0;k<p.length;k+=3){
    const height=p[k+1]*m[5]
    if(height>=4.198)continue
    const over=a*p[k]+b*p[k+1]+c*p[k+2]-gap
    if(over>1.92||over>0&&height<2.291)assert.fail('Low bough at '+[t.x,t.z,height,over])
  }
  streets.add(road.id)
  headings.add(t.branchAngle)
  fitted++
}
for(const key of Object.keys(stemSurvey)){
  const [i,j]=key.split('_').map(Number)
  area((i+.5)*1200,(j+.5)*1200,865)
  const blocks=new Set()
  for(const t of measuredStems((i+.5)*1200,(j+.5)*1200,600)){
    if(t.branchForm===undefined)continue
    assert(Number.isInteger(t.branchForm)&&t.branchForm>=0&&t.branchForm<patterns.length)
    assert(Math.abs(t.branchAngle)<Math.PI/2)
    total++
    blocks.add(Math.floor(t.x/120)+'_'+Math.floor(t.z/120))
  }
  for(const id of blocks){
    const [x,z]=id.split('_').map(Number)
    for(const t of correctedTrees(new District(world,x*120,z*120,120,0,2))){
      if(t.branchForm===undefined)continue
      assert(!used.has(t.key))
      used.add(t.key)
      verify(t)
    }
  }
}
assert.equal(fitted,total)
assert(fitted>100&&headings.size>=12&&streets.size>20)
console.log({fitted,streets:streets.size,rotations:headings.size})
