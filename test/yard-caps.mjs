// The paint hint belongs to one exact surveyed chord and cannot move
// the chord itself. A mismatched checksum leaves the normal finish.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import coats from '../src/auckland/streetscape-lot-caps.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
let loaded=0,secondary=0,metres=0,stale=false
for(const [key,packed] of Object.entries(coats)){
  const path=new URL('../Auckland-data/parcels/'+key+'.js',import.meta.url)
  const bytes=readFileSync(path,'utf8').split('"')[3]
  const parcels=gunzipSync(Buffer.from(bytes,'base64'))
  const [i,j]=key.split('_').map(Number)
  const tile={parcels,i,j,x:i*1200,z:j*1200}
  const world={near:()=>[tile]}
  const caps=()=>Array.from(lotLines(world,tile.x+600,tile.z+600,601,0)).filter(p=>p.coping)
  const rows=caps(),raw=atob(packed)
  assert.equal(4*rows.length,raw.length,'Cap no longer matches a survey line in '+key)
  loaded+=rows.length
  for(const p of rows){
    assert.equal(p.k,1)
    assert.ok(p.length>5.99&&p.length<51)
    assert.ok(p.coping>>6<3)
    assert.ok((p.coping&63)>=15&&(p.coping&63)<=57)
    metres+=p.length
    if(p.height)secondary++
  }
  if(!stale&&rows.length>1){
    const k=10*(raw.charCodeAt(0)+256*raw.charCodeAt(1))
    const altered=Buffer.from(parcels)
    altered[k]^=1
    world.near=()=>[{...tile,parcels:altered}]
    assert.equal(caps().length,rows.length-1)
    stale=true
  }
}
assert.ok(loaded>700&&secondary>100&&stale)
console.log({sheets:Object.keys(coats).length,loaded,metres:Math.round(metres),secondary})
