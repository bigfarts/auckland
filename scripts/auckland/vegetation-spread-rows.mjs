// Candidate index for vegetation-spread.py. Source peaks in NZTM metres.
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Region} from '../../src/auckland/world.js'
import {rawGrade,unpackSheet} from '../../src/auckland/archive.js'

const data='Auckland-data/sheets/',world=new Region()
const keys=readdirSync(data).filter(k=>k.endsWith('.js')).map(k=>k.slice(0,-3)).sort()
const filter=r=>r.k>=3&&r.k<=8&&!(r.flags&6)
for(const key of keys){
  const raw=gunzipSync(Buffer.from(readFileSync(data+key+'.js','utf8').split('"')[3],'base64'))
  const s=unpackSheet(raw,false),x=s.x,z=s.z
  world.tiles.clear()
  world.tiles.set(key,s)
  const list=[]
  for(const t of world.trees(x+600,z+600,600)){
    if(t.kind||t.h<4.9||t.h>=13||t.grove||Math.min(t.rx,t.rz)<2.05)continue
    const hit=world.roadAt(t.x,t.z,4.13,filter)
    if(!hit||hit.d<hit.road.half-.71)continue
    list.push([t.x,t.z,t.key,t.h,t.rx,t.rz,+rawGrade(s,t.x,t.z).toFixed(3)])
  }
  if(list.length)console.log(JSON.stringify([key,list]))
}
