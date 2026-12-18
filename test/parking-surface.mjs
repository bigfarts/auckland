// Check the packed, post-processed survey, including duplicate edge collars.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import table,{sites} from '../src/auckland/parking-data.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {parkingSurface,bayDividers} from '../src/auckland/parking-surface.js'
import {within} from '../src/auckland/world.js'
import {district} from './district.mjs'
import {roadLayers} from '../src/auckland/paving.js'

const urls=key=>new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url)
const ids=new Set(),seals=new Set(),spaces=new Set(),compounds=new Set()
let holes=0,steep=0,visible=0,centres=0
function expand(row,length){
  const seq=[]
  for(const t of row){
    const start=seq.at(-1)||0
    assert.ok(Math.abs(t)>start&&Math.abs(t)<=length)
    if(t<0)for(let i=start+1;i<=-t;i++)seq.push(i)
    else seq.push(t)
  }
  return seq.map(i=>i-1)
}
const paints=[]
const pen={beginPath(){},stroke(){},moveTo(x,z){this.first=[x,z]},lineTo(x,z){
  paints.push(Math.hypot(x-this.first[0],z-this.first[1]))
}}
for(const key of new Set([...Object.keys(table),...Object.keys(sites)])){
  const s=unpackSheet(gunzipSync(Buffer.from(readFileSync(urls(key),'utf8').split('"')[3],'base64')))
  const roles=parkingSurface(s)
  assert.equal(parkingSurface(s),roles)
  const {areas,aisles,sites:outlines}=roles
  const [lots,bays,access]=table[key]||[[],[],[]]
  for(const i of expand(lots,s.a.length)){
    assert.equal(areas[i],1)
    assert.equal(s.a[i][0],7)
    const ring=s.a[i][2]
    seals.add(ring.map((n,j)=>n+10*(j%2?s.z:s.x)).join())
  }
  for(const i of expand(access,s.r.length)){
    const [fid,k,,,flags]=s.r[i]
    assert.equal(k,21)
    assert.equal(flags&6,0)
    assert.equal(aisles[i],1)
    ids.add(fid)
  }
  for(const i of expand(bays,s.a.length)){
    const [kind,,p]=s.a[i]
    assert.equal(kind,7)
    assert.equal(p.length,10)
    assert.deepEqual(p.slice(0,2),p.slice(-2))
    const x=s.x+(p[0]+p[2]+p[4]+p[6])/40
    const z=s.z+(p[1]+p[3]+p[5]+p[7])/40
    spaces.add(p.map((n,j)=>n+10*(j%2?s.z:s.x)).join())
    if(Math.floor(x/1200)!==s.i||Math.floor(z/1200)!==s.j)continue
    centres++
    if(areas[i]===1){steep++;continue}
    assert.equal(areas[i],2)
    const before=paints.length
    bayDividers(pen,[{x:s.x,z:s.z,p}],'white')
    assert.equal(paints.length,before+2)
    visible++
  }
  for(const [id,type,p,cuts] of outlines){
    assert.equal(Math.abs(type),1)
    compounds.add(id)
    holes+=cuts.length
    for(const ring of [p,...cuts]){
      assert.ok(ring.length>=8&&ring.length%2===0)
      assert.deepEqual(ring.slice(0,2),ring.slice(-2))
      assert.ok(ring.every(n=>n>=-50&&n<=12050))
    }
  }
}
assert.ok(paints.every(v=>v>=3.41&&v<=7.52))
assert.equal(seals.size,9220)
assert.equal(centres,26134)
assert.equal(spaces.size,26134)
assert.equal(ids.size,15153)
assert.equal(compounds.size,51)
assert.equal(holes,43)
assert.ok(visible>22000&&steep>100)
const {get,sheet}=district()
const s=get('0_-1')
const {areas}=roadLayers(sheet('0_-1'))
assert.ok(areas.some(a=>a.parking===1&&a.holes?.length&&within(a.p,663,-680-s.z,.1)))
assert.equal(parkingSurface(s).areas[201],1,'Stripe must not climb a retaining face')
console.log({seals:seals.size,spaces:spaces.size,aisles:ids.size,compounds:compounds.size,holes,visible,steep})
