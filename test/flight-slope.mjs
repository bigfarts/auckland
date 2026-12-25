// Exercise the published lookup including negative coordinates, cold
// page boundaries, missing pages and arbitrary gaps in the imagery.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import data from '../src/auckland/flight-slope-data.js'
import {flightSlope,flightSupport} from '../src/auckland/flight-slope.js'

if(process.argv.includes('--samples')){
  const rows=JSON.parse(readFileSync(0,'utf8'))
  const output=rows.map(([x,z])=>{
    const p=flightSlope(x,z)
    return p?[...p,flightSupport(x,z)]:null
  })
  process.stdout.write(JSON.stringify(output))
}else{
  let accepted=0,missing=0,seams=0
  for(const [key,text] of Object.entries(data)){
    const [i,j]=key.split('_').map(Number)
    const page=Buffer.from(text,'base64')
    assert(page.length>0&&page.length%5===0)
    const rows=new Map()
    for(let k=0;k<page.length;k+=5){
      const row=page.readUInt16LE(k),index=row&511
      const dx=page.readInt8(k+2)/240,dz=page.readInt8(k+3)/240
      const c=page[k+4]/255,n=row>>>9
      assert(index<400&&!rows.has(index))
      assert(c>.45&&n>=4&&Math.hypot(dx,dz)<.486)
      rows.set(index,[dx,dz,c,n])
    }
    for(let k=0;k<400;k++){
      const x=i*1200+30+(k%20)*60,z=j*1200+30+Math.floor(k/20)*60
      const p=flightSlope(x,z),record=rows.get(k)
      if(!record||Math.hypot(record[0],record[1])<.043){
        assert.equal(p,null)
        assert.equal(flightSupport(x,z),0)
        missing++
        continue
      }
      assert.equal(p.length,3)
      for(let axis=0;axis<3;axis++)assert(Math.abs(p[axis]-record[axis])<1e-10)
      assert.equal(flightSupport(x,z),record[3])
      accepted++
      const next=k%20<19&&rows.get(k+1)
      if(next&&Math.hypot(p[0]-next[0],p[1]-next[1])>.15){
        assert.equal(flightSlope(x+30,z),null)
        seams++
      }
    }
  }
  for(const [x,z] of [[NaN,0],[0,Infinity],[1e6,-1e6]])assert.equal(flightSlope(x,z),null)
  assert(accepted>1000&&missing>1000)
  console.log({sheets:Object.keys(data).length,accepted,missing,seams})
}
