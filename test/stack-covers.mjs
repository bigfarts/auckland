// node test/stack-covers.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds} from '../src/auckland/world.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {roofFixtures} from '../src/auckland/outlook-roof-fixtures.js'
import {facadeModel} from '../src/auckland/architecture-primary.js'
import {stackSites,stackCover} from '../src/auckland/architecture-stack-covers.js'

const {world,get}=district()
const inferred=new Map([
  [3978989,[-771.5707,-145.6740]],
  [3979000,[-771.1079,-195.6080]],
  [3979004,[-803.1369,-174.9658]]
])
const ids=new Set(),counts={}
let last,city,packed=0
for(const [id,i,j,,kind,angle] of stackSites){
  assert(!ids.has(id))
  ids.add(id)
  const key=i+'_'+j,s=get(key),r=s.b.find(r=>r[0]===id)
  const m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)}
  const [x,z]=inferred.get(id)??[s.x+r[13][1]*.1,s.z+r[13][2]*.1]
  assert.equal(stackCover(m,x,z)?.kind,kind)
  const source=facadeModel(m)
  if(source.r!==r)assert.equal(stackCover(source,x,z),undefined,id+' superseded envelope')
  assert.equal(stackCover(m,x+.03,z),undefined)
  assert.equal(stackCover({...m,s:{x:s.x+1200,z:s.z}},x+1200,z),undefined)
  assert.equal(stackCover({...m,id:id+100},x,z),undefined)
  for(const k of [1,2,3,4,12,13]){
    const edit=r.slice()
    edit[k]=[2,3,4].includes(k)?r[k]+1:[...(r[k]??[]),1]
    assert.equal(stackCover({...m,r:edit},x,z),undefined)
  }
  assert.equal(Number.isFinite(angle),kind==='aerial')
  assert.equal(!r[13],inferred.has(id))
  const pots=kind==='twin'?2:kind==='single'?1:0
  const pin=kind==='pin'||kind==='aerial',flue=kind==='flue'
  const width=pin?.081:flue?.272:pots?.843:0
  world.tiles.clear()
  world.tiles.set(key,s)
  let height
  for(const level of [2,1,0]){
    let w=0,h=0,aerials=0,lips=0
    class Inspect extends District{
      hit(x1,y,z1,size){
        const p=this.worldPoint(x1,y,z1)
        if(Math.hypot(p.x-x,p.z-z)<.01){w=size;h=p.y}
      }
      box(px,py,pz,b,d,e,...args){
        if((b===.843&&e===.651)||(b===e&&[.081,.272].includes(b)))this.hit(px,py+d*.5,pz,b)
        if((b===1.62&&e===.033)||(b===.029&&e===1.817))aerials++
        super.box(px,py,pz,b,d,e,...args)
      }
      pipe(a,b,r,c,mat,...rest){
        if(mat==='metal'){
          if(r===.037&&rest[0]===.024)this.hit(...b,.081)
          if(r===.103)this.hit(b[0],b[1]+.145,b[2],.272)
        }
        super.pipe(a,b,r,c,mat,...rest)
      }
      disc(x,y,z,r,c,...rest){
        if(c===0x211d1b||c===0x49322b){
          lips++
          const lip=this.worldPoint(x,y,z).y+(level?0:.054)
          assert(Math.abs(lip-height)<.001)
        }
        super.disc(x,y,z,r,c,...rest)
      }
    }
    const b=new Inspect(world,m.x-.005,m.z-.005,.01,level,1)
    homes(b)
    const {parts}=b.finish()
    assert(parts.length>0&&parts.every(({p,u})=>p.every(Number.isFinite)&&u.every(Number.isFinite)))
    assert.equal(w,width,id+' level '+level)
    assert.equal(lips,level===2?0:pots)
    assert.equal(aerials,Number(kind==='aerial'&&level===0))
    if(level===2)height=h
    if(pin||flue)assert(Math.abs(h-height)<.001,id+' inconsistent tip height')
  }
  if(last!==key){
    const file=new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url)
    const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
    city=outlook(raw,false).city
    last=key
  }
  const shell=roofFixtures({x:s.x,z:s.z,b:[r]},city)
  if(kind==='clear')assert.equal(shell,null)
  else if(shell){
    const p=shell.position
    assert.equal(p.length,36)
    assert(Math.abs(Math.hypot(p[3]-p[0],p[5]-p[2])/32-width)<.045)
    assert(Math.hypot(s.x+600+(p[0]+p[6])/64-x,s.z+600+(p[2]+p[8])/64-z)<.025)
    packed++
  }
  counts[kind]=(counts[kind]??0)+1
}
assert.equal(packed,ids.size-counts.clear)
console.log({counts,packed})
