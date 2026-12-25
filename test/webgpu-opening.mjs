// CPU-only replay of initial, dirty and orphaned static geometry uploads.
import assert from 'node:assert/strict'
import {buffers} from '../src/webgpu/gpu-buffers.js'

const ARRAY=34962,INDEX=34963,STATIC=35044
const bound=[],live=new Set(),pending=new Set(),maps=[],writes=[]
let submits=0
const gpu={
  limits:{maxVertexBuffers:8},
  createBuffer({size,usage,mappedAtCreation}){
    assert.equal(usage,0x38)
    const b={bytes:new Uint8Array(size),mapped:mappedAtCreation,
      getMappedRange(){
        assert.ok(b.mapped)
        maps.push(size)
        return b.bytes.buffer
      },
      unmap(){
        assert.ok(b.mapped)
        const src=b.bytes.buffer
        b.bytes=new Uint8Array(structuredClone(src,{transfer:[src]}))
        b.mapped=false
      },
      destroy(){
        assert.ok(!b.mapped&&!pending.has(b))
        assert.ok(live.delete(b))
      }}
    live.add(b)
    return b
  },
  queue:{writeBuffer(b,dest,src,from=0,n=src.length-from){
    assert.ok(!b.mapped&&!pending.has(b))
    const unit=src.BYTES_PER_ELEMENT
    b.bytes.set(new Uint8Array(src.buffer,src.byteOffset+unit*from,n*unit),dest)
    writes.push([dest,n*unit])
  }}
}
const use=b=>{assert.ok(live.has(b)&&!b.mapped);pending.add(b)}
const pass={
  setVertexBuffer(slot,b){use(b);bound[slot]=b},
  setIndexBuffer(b,format){use(b);assert.equal(format,'uint16');bound.index=b}
}
const gl={getAttribLocation:(program,key)=>program[key]}
const api=buffers(gl,gpu,()=>{pending.clear();submits++},assert.fail)
const h=api.hooks
const program={position:0,normal:1,color:2}
const attrs=Object.keys(program).map((name,location)=>({name,location,type:'vec3',count:1}))
function input(id,src,type,usage=STATIC){
  const handle={}
  h.bindBuffer(ARRAY,handle)
  h.bufferData(ARRAY,src,usage)
  h.vertexAttribPointer(id,3,type,type===5120,0,0)
  h.enableVertexAttribArray(id)
  return handle
}
function run(){
  const layout=api.layout(program,attrs,3,1,5121)
  api.bind(pass,layout,true)
}
const count=5501
const pos=Float32Array.from({length:count*3},(_,i)=>(i-122.25)/89)
const normals=Int8Array.from({length:count*3},(_,i)=>i*157-128)
const colours=Uint16Array.from({length:count*3},(_,i)=>i*53)
const index=Uint8Array.from({length:32769},(_,i)=>i)
const position=input(0,pos,5126)
const normal=input(1,normals,5120)
input(2,colours,5131)
h.bindBuffer(INDEX,{})
h.bufferData(INDEX,index,STATIC)
run()
run()
assert.deepEqual(maps,[count*12,count*12,65540])
assert.deepEqual(writes,[])
assert.deepEqual(bound[0].bytes,new Uint8Array(pos.buffer))
const shorts=new Uint16Array(bound.index.bytes.buffer)
for(let i=0;i<index.length;i++)assert.equal(shorts[i],index[i]===255?65535:index[i])
assert.equal(shorts.at(-1),0)
const pairs=new DataView(bound[1].bytes.buffer)
const little=new Uint8Array(new Uint16Array([1]).buffer)[0]===1
function check(){
  for(let i=0;i<count;i++){
    for(let k=0;k<3;k++){
      assert.equal(pairs.getInt8(12*i+k),normals[3*i+k])
      assert.equal(pairs.getUint16(12*i+4+2*k,little),colours[3*i+k])
    }
    assert.equal(pairs.getInt8(12*i+3),127)
    assert.equal(pairs.getUint16(12*i+10,little),0x3c00)
  }
}
check()
h.bindBuffer(ARRAY,normal)
normals.set([-128,-1,127,91],29)
h.bufferSubData(ARRAY,29,normals,29,4)
run()
assert.deepEqual(writes,[[9*12,2*12]])
assert.equal(submits,1)
check()

// Reallocating a static source may map again. Dynamic and tiny arrays
// still upload on the queue, even on a device supporting initial mapping.
h.bindBuffer(ARRAY,position)
h.bufferData(ARRAY,new Float32Array(22000).fill(11),STATIC)
run()
assert.equal(maps.at(-1),88000)
assert.equal(new Float32Array(bound[0].bytes.buffer).at(-1),11)
h.bufferData(ARRAY,new Float32Array(23000).fill(19),35048)
run()
h.bufferData(ARRAY,Float32Array.of(7,8,9),STATIC)
run()
assert.equal(maps.length,4)
assert.deepEqual(writes.slice(-2),[[0,92000],[0,12]])
api.dispose()
assert.equal(live.size,0)
console.log('Opening vertex bytes, initial mappings, dirty rows, queue order and disposal passed')
