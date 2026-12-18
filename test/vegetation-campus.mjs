// node test/vegetation-campus.mjs
// Confirm every walk mesh uses a single measured stem per tree and the
// skyline stores the same positions. Check the underpass and bandstand
// walk surfaces independently of a particular WebGL renderer.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {amendedCanopy,readCanopyChanges} from '../src/auckland/canopy-changes.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {inWellesleyCut} from '../src/auckland/vegetation-campus-paths.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {rotunda,slab} from '../src/auckland/vegetation-rotunda-plan.js'
import {bandstand} from '../src/auckland/vegetation-rotunda.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'

const {area,world}=district()
area(1800,-600,725)
const page=readFileSync(new URL('../Auckland-data/outlook/1_-1.js',import.meta.url),'utf8')
const raw=gunzipSync(Buffer.from(page.split('"')[3],'base64'))
const edits=gunzipSync(readFileSync(new URL('../public/assets/groves/changes.bin',import.meta.url)))
const view=amendedCanopy(new DataView(raw.buffer,raw.byteOffset,raw.byteLength),readCanopyChanges(edits))
const records=Buffer.from(view.buffer,view.byteOffset,view.byteLength)
const n=records.readUInt32LE(8),lookup=new Map()
function key(x,z){return Math.round((x-1176)*50)*65536+Math.round((z+1224)*50)}
for(let i=0;i<n;i++){
  const k=16+i*14
  lookup.set(records.readUInt16LE(k)*65536+records.readUInt16LE(k+2),k)
}
const canopy=new Map()
for(let z=-960;z< -120;z+=60)for(let x=1440;x<2100;x+=60){
  const b=new District(world,x,z,60,0,1)
  for(const t of correctedTrees(b)){
    assert(!inWellesleyCut(t.x,t.z,.203),'crown in road cut')
    if(!t.campus)continue
    assert(!canopy.has(t.key),'duplicate campus stem')
    const k=lookup.get(key(t.x,t.z))
    assert.ok(k,'missing skyline tree at '+[t.x,t.z])
    assert(Math.abs(records[k+6]*.25-t.h)<.126,'skyline height')
    canopy.set(t.key,t)
  }
}
const values=[...canopy.values()]
const pine=values.find(t=>Math.hypot(t.x-1885.47,t.z+714.52)<.142)
assert.equal(pine.form,'norfolk')
assert(Math.abs(pine.h-44.52)<.05)
const palms=values.filter(t=>t.form==='fan'&&t.x>1565&&t.x<1600&&t.z> -666&&t.z< -645)
assert.equal(palms.length,8)
const over=values.find(t=>Math.hypot(t.x-1881.56,t.z+532.32)<.351)
assert(over.shallow)
assert(treePacket([over],1)[0].data[17]<-152)

const [x,z,a]=rotunda
const entrance=[x-1.2*Math.sin(a),z+1.2*Math.cos(a)]
const m=[...world.houses(x,z,9)].find(t=>t.id===3973018)
assert(insideArcade(m,...entrance,.22,world))
for(const level of [0,1,2]){
  const b=new District(world,1560,-540,60,level,1)
  bandstand(b)
  for(const g of b.batches.values()){
    assert(g.p.every(Number.isFinite)&&g.u.every(Number.isFinite))
    for(let k=0;k<g.n.length;k+=3)assert(Math.hypot(g.n[k],g.n[k+1],g.n[k+2])>.9)
  }
  if(level===2)continue
  const grid=new GardenSteps()
  grid.rebuild([b])
  assert.equal(grid.at(x,z),slab)
  let last
  for(let d=4.88;d>=0;d-=.037){
    const u=x-d*Math.sin(a),v=z+d*Math.cos(a)
    const h=Math.max(world.terrain(u,v)+.132,grid.at(u,v))
    if(last!=null)assert(Math.abs(h-last)<.193,'bandstand stair height')
    last=h
  }
}
console.log({canopy:canopy.size,skyline:n,steps:true,levels:3})
