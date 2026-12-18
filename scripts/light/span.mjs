// Offline export directly from the live bridge layout. Positions are local
// to the crossing, so rotate the sun and environment into the same frame.
import {readFileSync,openSync,writeSync,closeSync,renameSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {crossingGeometry} from '../../src/auckland/harbour.js'
import {spanSignature} from '../../src/auckland/span-layout.js'
import {sunDir} from '../../src/materials.js'
import {unpackSky} from '../../src/skylight.js'

const work=process.argv[2]
if(!work)throw Error('Provide a lighting workspace')
const meta={bridgeSurf:{userData:{tile:4.65}},pierFace:{userData:{tile:3.81}},compact:true}
const mat=new Proxy(meta,{get:(obj,key)=>obj[key]||{userData:{}}})
const {group}=crossingGeometry(mat)
const pieces=group.children,total=pieces.reduce((n,m)=>n+m.geometry.attributes.position.count,0)
const signature=spanSignature(group)
console.log(pieces.length,'batches,',total,'vertices. Layout',signature)
if(process.argv[3]==='pack'){
  const header=new Uint32Array([0x31424841,signature])
  const stream=readFileSync(work+'/transport.rgba')
  if(stream.byteLength!==4*total||Number(readFileSync(work+'/span.id','utf8'))!==signature)throw Error('Bridge geometry changed during integration')
  const packed=gzipSync(Buffer.concat([Buffer.from(header.buffer),stream]),{level:9})
  const path='Auckland-data/iron.js'
  writeFileSync(path+'.partial','globalThis.loadAuckland("iron","'+packed.toString('base64')+'");\n')
  renameSync(path+'.partial',path)
  console.log('Installed',packed.byteLength,'compressed bytes')
}else{
  const fd=openSync(work+'/span.bin','w')
  const word=(...n)=>writeSync(fd,new Uint32Array(n))
  const floats=(...n)=>writeSync(fd,new Float32Array(n))
  const sun=sunDir.clone().applyQuaternion(group.quaternion.clone().invert()).normalize()
  const sky=unpackSky(gunzipSync(readFileSync('public/assets/daylight.bin')),4096,2048)
  word(0x41554b35,0,pieces.length,0,0)
  floats(...sun.toArray(),2437/4096-.5-Math.atan2(sun.z,sun.x)/(2*Math.PI))
  word(4096,2048)
  writeSync(fd,sky)
  for(const piece of pieces){
    const g=piece.geometry,{position:p,normal:n,color:c}=g.attributes
    const name=piece.name.split(' ').pop()
    const gain=name==='bridgeSurf'?.066:name==='pierFace'?.612:name==='bridgeBox'?.757:.633
    word(-1,1024,0,p.count,g.index.count,1)
    floats(gain,gain,gain)
    writeSync(fd,p.array)
    writeSync(fd,new Uint32Array(g.index.array))
    const colours=new Float32Array(p.count*3)
    for(let i=0;i<p.count;i++){
      colours[i*3]=c.getX(i)
      colours[i*3+1]=c.getY(i)
      colours[i*3+2]=c.getZ(i)
    }
    writeSync(fd,colours)
    const normal=n.normalized?n.array:Int8Array.from(n.array,x=>Math.round(x*127))
    writeSync(fd,normal)
  }
  closeSync(fd)
  writeFileSync(work+'/span.id',String(signature))
}
