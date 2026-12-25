// node test/vegetation-conductors.mjs [--all]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {supportData} from '../src/auckland/streetscape-power.js'
import {forest} from '../src/auckland/outlook-build.js'
import {falsePeak} from '../src/auckland/vegetation-returns.js'
import {conductorPeak,conductorStems} from '../src/auckland/vegetation-conductors.js'
import {whorledCrowns} from '../src/auckland/vegetation-norfolk.js'
import records from '../src/auckland/vegetation-conductor-data.js'

function raw(key){
  const url=new URL('../Auckland-data/'+key+'.js',import.meta.url)
  return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}
function outlook(i,j){
  const bytes=raw('outlook/'+i+'_'+j)
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const count=view.getUint32(8,true)
  return {view,count,packet:forest(i,j,count,view)}
}

const {world,area}=district()
function inspect(x,z,id,present,dx=0,dz=0){
  area(x,z,200)
  const t=[...world.trees(x,z,.2)].find(q=>q.key===id)
  assert.ok(t,'Missing original return '+id)
  assert.equal(falsePeak(t),!present)
  assert.ok(!falsePeak({...t,h:t.h+.2}))
  assert.ok(!falsePeak({...t,x:t.x+.1}))
  for(const field of ['tagged','reference','inferred','whorlProfile']){
    assert.ok(!falsePeak({...t,[field]:true}))
  }
  const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  treesIn(b)
  assert.equal(b.crowns.some(q=>q.key===id),present,'Walking crown '+id)
  const {packet}=outlook(Math.floor(x/1200),Math.floor(z/1200))
  let found=false
  for(let k=0;k<packet.stem.length;k+=4){
    if(Math.hypot(packet.stem[k]-x-dx,packet.stem[k+2]-z-dz)<.015&&
      packet.stem[k+3]===Math.round(4*t.h)*.25)found=true
  }
  assert.equal(found,present,'Horizon crown '+id)
}

// A measured high wire, an offset stem on a roadside and a podocarp proxy.
inspect(-13904.5,-11940.5,3037662517,false)
inspect(-16613.5,-9059.5,697513895,false,.86,2.54)
inspect(13923.5,15323.5,3602176479,false)
// At both sites the former trunk grew through the actual steel frame.
// Reject only the crown. Keep the support, its foundation and lines.
for(const [x,z,id,u,v] of [
  [-2810.5,8033.5,1282535131,-2809.4,8034.2],
  [-14972.5,-4611.5,2247041158,-14972.1,-4611.5],
]){
  inspect(x,z,id,false)
  const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  const p=supportData(b,u,v)
  assert.ok(p?.tower&&p.major&&Math.hypot(p.x-x,p.z-z)<p.base)
}
// Branching crowns near the same alignments and true tall conifers.
inspect(-13860.5,-11934.5,2426538769,true)
inspect(-2809.5,8020.5,1441465223,true)
inspect(-5325.5,7299.5,1118019933,true)
inspect(3190.5,4590.5,4037976805,true)
for(const [x,z,h] of whorledCrowns)assert.ok(!conductorPeak({x:x+.5,z:z+.5,h:h/5,kind:3}))
console.log('3 wire returns, 2 tower returns and 4 retained crowns checked at both viewing ranges')

if(process.argv.includes('--all')){
  let sum=0
  for(const key of Object.keys(records)){
    const [i,j]=key.split('_').map(Number)
    const sheet=raw('sheets/'+key)
    const start=20+301*301*2+225000
    let walking=0,horizon=0
    for(let p=start;p<start+sheet.readUInt32LE(12);p+=9){
      const t={x:i*1200+sheet.readUInt16LE(p)+.5,z:j*1200+sheet.readUInt16LE(p+2)+.5,
        h:sheet[p+4]/5,kind:sheet[p+8]&7}
      if(conductorPeak(t))walking++
    }
    const {view,count,packet}=outlook(i,j)
    const match=conductorStems(i,j)
    for(let p=16;p<16+count*14;p+=14){
      const x=i*1200-24+view.getUint16(p,true)*.02,z=j*1200-24+view.getUint16(p+2,true)*.02
      const height=view.getUint8(p+6)*.25,form=view.getUint8(p+11)
      if(!match(x,z,height,form))continue
      horizon++
      assert.ok(!match(x+.02,z,height,form)&&!match(x,z,height+.25,form)&&!match(x,z,height,5))
    }
    assert.equal(walking,horizon,key+' near/far mismatch')
    if(packet){
      const {stem,kind,spread}=packet
      assert.equal(stem.length,kind.length)
      assert.equal(stem.length,spread.length)
      for(let k=0;k<stem.length;k+=4)assert.ok(!match(stem[k],stem[k+2],stem[k+3],kind[k]))
    }
    sum+=walking
  }
  assert.equal(sum,5716)
  console.log(sum+' overhead returns checked on '+Object.keys(records).length+' sheets')
}
