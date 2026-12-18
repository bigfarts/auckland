// node scripts/auckland/rail_light.mjs --write
// Add --changed for a geometry-only edit to reuse identical models.
// Recompute when train geometry changes. The single native worker is
// built in a disposable directory. No native code ships with the app.
import {fileURLToPath} from 'node:url'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {gzipSync,gunzipSync} from 'node:zlib'
import {railTransfer} from '../../src/auckland/train-light.js'
import {Finish as f,Animation as a} from '../../src/auckland/train-body.js'
import {geometrySignature,railModel,trainModels} from '../../src/auckland/train-model.js'

const source=fileURLToPath(new URL('./rail_light.cpp',import.meta.url))
const target=new URL('../../Auckland-data/rail-light.js',import.meta.url)
const folder=mkdtempSync(join(tmpdir(),'rail-light-'))
const app=join(folder,'trace')
const samples=96
const aperture={
  cab:[.944,3.133,-11.736,9.699],trailer:[.944,3.133,-11.316,11.316],
  coach:[.947,2.981,-9.708,9.708],cafe:[.947,2.981,-9.708,9.708],
  driving:[.947,2.981,-7.492,5.665]
}
const panels=new Set([f.floor,f.ceiling,f.tread,f.lining,f.rail,f.cloth,f.moquette])
const ignored=new Set([f.light,f.lamp,f.number,f.decal,f.sideboard,f.headboard,f.passenger])
const moving=new Set([a.wiper,a.blade,a.dieselWiper])
function run(file,args,input){
  const r=spawnSync(file,args,{input,maxBuffer:16*1024*1024})
  if(r.status)throw Error(r.stderr?.toString()||file+' returned '+r.status)
  if(r.error)throw r.error
  return r.stdout
}
function trace(type,g){
  const {position:p,normal:n,surface:s}=g.attributes
  const radius=type==='reader'||type==='rider'?.236:type.includes('ogie')?.45:.694
  const buffer=Buffer.alloc(32+p.count*28)
  buffer.writeUInt32LE(p.count)
  buffer.writeUInt32LE(g.index.count/3,4)
  buffer.writeUInt32LE(samples,8)
  const config=[...aperture[type]||[0,0,0,0],radius]
  config.forEach((value,i)=>buffer.writeFloatLE(value,12+i*4))
  for(let k=0;k<p.count;k++){
    const offset=32+28*k
    for(const [j,value] of [p.getX(k),p.getY(k),p.getZ(k),n.getX(k),n.getY(k),n.getZ(k)].entries())
      buffer.writeFloatLE(value,offset+4*j)
    const code=s.getX(k),motion=s.getW(k)
    const skip=ignored.has(code)
    buffer.writeUInt32LE((skip?3:moving.has(motion)?1:0)|(panels.has(code)?4:0),offset+24)
  }
  const data=Buffer.concat([buffer,Buffer.from(g.index.array.buffer)])
  return run(app,[],data)
}
try{
  run(process.env.CXX||'c++',['-O3','-std=c++17',source,'-o',app])
  const old=process.argv.includes('--changed')?
    railTransfer(gunzipSync(Buffer.from(readFileSync(target,'utf8').split('"')[3],'base64'))):new Map()
  const entries=[],parts=[]
  let total=0
  for(const type of trainModels){
    const start=performance.now()
    const g=railModel(type,0).opaque
    const entry=old.get(type),id=geometrySignature(g)
    const value=entry?.id===id?entry.data:trace(type,g)
    if(value.length!==g.attributes.position.count*3)throw Error('Short bake '+type)
    entries.push([type,id,total,value.length])
    total+=value.length
    parts.push(value)
    console.log(type,value.length/3,'vertices',((performance.now()-start)/1000).toFixed(2)+'s')
  }
  const header=Buffer.from(JSON.stringify(entries)+'\n')
  const raw=Buffer.concat([header,...parts])
  const packed=gzipSync(raw,{level:9}).toString('base64')
  const body='globalThis.loadAuckland("rail-light","'+packed+'");\n'
  console.log('Rail illumination',raw.length,'bytes before compression,',body.length,'on disk')
  if(process.argv.includes('--write'))writeFileSync(target,body)
  else if(readFileSync(target,'utf8')!==body)throw Error('Regenerate with --write')
}finally{
  rmSync(folder,{recursive:true,force:true})
}
