import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {inflateSync} from 'node:zlib'
import {negative} from '../src/negative.js'

export function checkGainMap(file){
  function headers(start){
    const tags=[]
    assert.equal(file.readUInt16BE(start),0xffd8)
    for(let p=start+2;file[p]===255;){
      const id=file[p+1]
      if(id===218)break
      const size=file.readUInt16BE(p+2)
      assert.ok(size>1&&p+size+2<=file.length)
      tags.push({id,at:p+4,body:file.subarray(p+4,p+2+size)})
      p+=2+size
    }
    const find=key=>tags.find(entry=>entry.body.subarray(0,key.length).toString()===key)
    const iso=find('urn:iso:std:iso:ts:21496:-1\0')
    const xml=find('http://ns.adobe.com/xap/1.0/\0')
    assert.ok(iso&&xml)
    const stream=tags.find(t=>[192,193,194].includes(t.id)).body
    const dim=[stream.readUInt16BE(3),stream.readUInt16BE(1)]
    return {find,xml:xml.body.toString(),iso:iso.body.subarray(28),dim}
  }
  const sdr=headers(0)
  assert.ok(sdr.find('ICC_PROFILE\0'))
  const mpf=sdr.find('MPF\0')
  assert.equal(mpf.body.toString('ascii',4,6),'MM')
  const length=mpf.body.readUInt32BE(58),aux=mpf.body.readUInt32BE(74)
  assert.equal(length,mpf.at+4+mpf.body.readUInt32BE(78))
  assert.equal(length+aux,file.length)
  assert.equal(file.readUInt16BE(length-2),0xffd9)
  assert.equal(file.readUInt16BE(file.length-2),0xffd9)
  assert.ok(sdr.xml.includes('Item:Length="'+aux+'"'))
  const directory=sdr.xml.replace(/&#(?:47|x2[fF]);/g,'/')
  const items=Array.from(directory.matchAll(/<Container:Item\s+([^>]+)>/g),m=>m[1])
  assert.equal(items.length,2)
  for(const item of items)assert.ok(item.includes('Item:Mime="image/jpeg"'))
  assert.ok(items[0].includes('Item:Semantic="Primary"'))
  assert.ok(items[1].includes('Item:Semantic="GainMap"'))
  const high=headers(length)
  assert.deepEqual(sdr.dim,high.dim)
  assert.ok(high.xml.includes('hdrgm:GainMapMax="2"'))
  assert.ok(high.xml.includes('hdrgm:OffsetSDR="0.015625"'))
  assert.equal(high.iso.length,61)
  assert.equal(high.iso[4],64)
  assert.equal(high.iso.readUInt32BE(13),2)
  assert.equal(high.iso.readUInt32BE(29),2)
  assert.equal(high.iso.readUInt32BE(57),64)
  return sdr.dim
}

export function checkEXR(file,known=false){
  assert.equal(file.readUInt32LE(0),20000630)
  assert.equal(file.readUInt32LE(4),2)
  const tags=new Map()
  let offset=8
  const name=()=>{
    const end=file.indexOf(0,offset)
    assert.ok(end>=offset)
    const s=file.toString('ascii',offset,end)
    offset=end+1
    return s
  }
  for(let key=name();key;key=name()){
    const type=name(),bytes=file.readUInt32LE(offset)
    assert.ok(type&&bytes)
    tags.set(key,file.subarray(offset+4,offset+4+bytes))
    offset+=4+bytes
  }
  assert.equal(tags.get('compression')[0],3)
  assert.equal(tags.get('chromaticities').length,32)
  const dim=tags.get('dataWindow')
  assert.deepEqual(dim,tags.get('displayWindow'))
  const w=dim.readInt32LE(8)+1,h=dim.readInt32LE(12)+1
  let start=offset+8*Math.ceil(h/16)
  let peak=0
  for(let y=0;y<h;y+=16){
    assert.equal(Number(file.readBigUInt64LE(offset)),start)
    offset+=8
    assert.equal(file.readInt32LE(start),y)
    const size=file.readUInt32LE(start+4)
    const pixels=file.subarray(start+8,start+8+size)
    const n=3*w*Math.min(16,h-y)
    const coded=n*2>size
    const data=coded?inflateSync(pixels):pixels
    assert.equal(data.length,n*2)
    if(coded)for(let i=1;i<data.length;i++)data[i]+=data[i-1]-128
    for(let i=0;i<n;i++){
      const half=coded?data[i]+(data[n+i]<<8):data.readUInt16LE(2*i)
      if((half&0x7c00)===0x7c00)throw Error('Non-finite HDR sample')
      if(half<32768)peak=Math.max(peak,half)
      if(known){
        const x=i%w,row=y+Math.floor(i/(3*w))
        assert.equal(half,[0x3555,0x4000+row,0x3c00+x][Math.floor(i/w)%3])
      }
    }
    start+=8+size
  }
  assert.equal(start,file.length)
  assert.ok(peak>0x3c00)
  return [w,h]
}

if(import.meta.main){
  const w=769,h=513
  const n=negative(w,h,15.5,44.85)
  for(const top of [0,269])for(const left of [0,350]){
    const u=left?w-left:350,v=top?h-top:269
    const rgba=new Uint16Array(u*v*4)
    for(let y=0;y<v;y++)for(let x=0;x<u;x++)
      rgba.set([0x3c00+left+x,0x4000+top+v-y-1,0x3555,0x3c00],(x+u*y)*4)
    await n.append(left,top,u,v,rgba,()=>{})
  }
  const test=Buffer.from(await n.finish().arrayBuffer())
  assert.deepEqual(checkEXR(test,true),[w,h])
  console.log('Half-float tile and strip boundaries passed')
  for(const path of process.argv.slice(2)){
    const data=await readFile(path)
    console.log(path,path.endsWith('.exr')?checkEXR(data):checkGainMap(data))
  }
}
