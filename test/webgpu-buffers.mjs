import assert from 'node:assert/strict'
import {buffers} from '../src/webgpu/gpu-buffers.js'

const ARRAY=34962, INDEX=34963, STATIC=35044
const B=5120, UB=5121, S=5122, US=5123, UI=5125, F=5126, H=5131
const attr=(name,location,type='vec3',count=1)=>({name,location,type,count})
const gl={getAttribLocation:(p,name)=>p[name]??-1}
function setup(limit=8) {
  let submits=0
  const live=new Set(), writes=[], pending=new Set(), bindings=[], failures=[]
  const flush=()=>{submits++;pending.clear()}
  const device={
    limits:{maxVertexBuffers:limit},
    createBuffer({size,usage}) {
      assert.ok(size%4===0&&size>0)
      assert.ok(usage&8)
      const b={bytes:new Uint8Array(size),usage,destroy(){
        assert.ok(!pending.has(b),'destroyed a live buffer')
        assert.ok(live.delete(b),'double destroy')
      }}
      live.add(b)
      return b
    },
    queue:{writeBuffer(b,dest,data,from=0,n=data.length-from){
      assert.ok(live.has(b))
      assert.ok(!pending.has(b),'overwrite before flush')
      assert.equal(dest%4,0)
      const bytes=new Uint8Array(data.buffer,data.byteOffset+from*data.BYTES_PER_ELEMENT,n*data.BYTES_PER_ELEMENT)
      assert.equal(bytes.length%4,0)
      b.bytes.set(bytes,dest)
      writes.push([dest,bytes.length])
    }}
  }
  const pass={
    setVertexBuffer(i,b,o) {
      assert.ok(live.has(b)&&b.usage&32)
      assert.equal(o,0)
      bindings[i]=b.bytes
      pending.add(b)
    },
    setIndexBuffer(b,f,o){
      assert.ok(live.has(b)&&b.usage&16)
      assert.equal(o,0)
      bindings.index=b.bytes
      bindings.format=f
      pending.add(b)
    }
  }
  const {hooks:h,layout,bind,submitted,dispose}=buffers(gl,device,flush,m=>failures.push(m))
  function data(array,target=ARRAY,first,length) {
    const key={}
    h.bindBuffer(target,key)
    h.bufferData(target,array,STATIC,first,length)
    return key
  }
  function ptr(id,n,type,norm=false,stride=0,offset=0,d=0) {
    h.vertexAttribPointer(id,n,type,norm,stride,offset)
    h.enableVertexAttribArray(id)
    h.vertexAttribDivisor(id,d)
  }
  function run(p,a,t) {
    const d=layout(p,a,3,2,t)
    assert.ok(d,failures.join('; '))
    assert.ok(d.buffers.length<=limit)
    const loc=[]
    for(const b of d.buffers) {
      assert.equal(b.arrayStride%4,0)
      for(const field of b.attributes) {
        const [,unit,n]=field.format.match(/(8|16|32)(?:x([234]))?$/)
        const width=Number(unit)*(n||1)/8
        assert.ok(!b.arrayStride||field.offset+width<=b.arrayStride)
        assert.equal(field.offset%Math.min(4,width),0)
        loc.push(field.shaderLocation)
      }
    }
    assert.deepEqual(loc.sort((x,y)=>x-y),a.flatMap(e=>Array.from({length:e.count},(_,i)=>i+e.location)).sort((x,y)=>x-y))
    bind(pass,d,!!d.indexFormat)
    return d
  }
  function read(d,location,at=0) {
    const i=d.buffers.findIndex(b=>b.attributes.some(a=>a.shaderLocation===location))
    const b=d.buffers[i], f=b.attributes.find(a=>a.shaderLocation===location)
    const [,name,n]=f.format.match(/^([a-z]+\d+)(?:x([234]))?$/)
    const Type={unorm8:Uint8Array,snorm8:Int8Array,sint8:Int8Array,uint8:Uint8Array,
      unorm16:Uint16Array,snorm16:Int16Array,sint16:Int16Array,uint16:Uint16Array,
      float16:Uint16Array,float32:Float32Array,uint32:Uint32Array,sint32:Int32Array}[name]
    return Array.from(new Type(bindings[i].buffer,f.offset+b.arrayStride*at,n||1))
  }
  function done(expected=0) {
    assert.equal(failures.length,expected,failures.join('; '))
    dispose()
    dispose()
    assert.equal(live.size,0,'GPU buffers leaked')
  }
  return {h,data,ptr,run,read,done,writes,bindings,layout,failures,live,submits:()=>submits,frame(){pending.clear();submitted()}}
}

{
  const {h,data,ptr,run,read,done,writes,bindings,submits}=setup()
  const p={normal:1,color:2,gray:4,position:3,defaultColor:6}
  const a=[attr('position',2),attr('normal',0),attr('color',1),attr('gray',3,'float'),attr('defaultColor',5,'vec4')]
  const idA={}, idB={}
  h.bindVertexArray(idA)
  const pos=new Float32Array([999,2,3,4,5,6,7,8,9,10,999])
  const pk=data(pos,ARRAY,1,9);ptr(3,3,F)
  pos.fill(0)
  const normal=data(new Int8Array([-128,0,127,1,0,-1,0,105,-87]));ptr(1,3,B,true)
  data(new Uint16Array([0x3800,0,0x4100,0x3800,0x3800,0x3800,0x3800,0,0]));ptr(2,3,H)
  data(new Uint8Array([128,255,0]));ptr(4,1,UB,true)
  h.vertexAttrib4fv(6,[.25,.5,.75,1])
  data(new Uint16Array([0,1,2]),INDEX)
  const d=run(p,a)
  assert.deepEqual(d.buffers.flatMap(b=>b.attributes.map(a=>a.format)),['float32x3','snorm8x4','float16x4','float32','float32x4'])
  assert.deepEqual(read(d,2,1),[5,6,7]);assert.deepEqual(read(d,0),[-128,0,127,127])
  assert.deepEqual(read(d,1),[0x3800,0,0x4100,0x3c00])
  assert.deepEqual(read(d,3),[Math.fround(128/255)])
  assert.deepEqual(read(d,5,359),[.25,.5,.75,1]);assert.equal(d.buffers[3].arrayStride,0)
  assert.deepEqual(Array.from(new Uint16Array(bindings.index.buffer)),[0,1,2,0])
  assert.equal(bindings.format,'uint16')
  assert.equal(submits(),0)
  assert.equal(writes.length,5)
  assert.equal(run(p,a),d);assert.equal(writes.length,5)
  h.bindBuffer(ARRAY,normal)
  h.bufferSubData(ARRAY,4,new Int8Array([11,-7,13]),1,1)
  h.bindBuffer(ARRAY,pk)
  h.bufferSubData(ARRAY,24,new Float32Array([40,41,42,43]).subarray(1),2,0)
  h.bufferSubData(INDEX,2,new Uint16Array([2,0]))
  assert.equal(submits(),0)
  assert.equal(run(p,a),d)
  assert.equal(submits(),1)
  assert.deepEqual(writes.slice(-3),[[24,4],[12,12],[0,8]])
  assert.deepEqual(read(d,2,2),[43,9,10]);assert.deepEqual(read(d,0,1),[1,-7,-1,127])
  assert.deepEqual(Array.from(new Uint16Array(bindings.index.buffer)),[0,2,0,0])
  h.bindVertexArray(idB)
  data(new Float32Array(9));ptr(3,3,F)
  data(new Int8Array(9));ptr(1,3,B,true)
  data(new Uint16Array(9));ptr(2,3,H)
  data(new Uint8Array(3));ptr(4,1,UB,true)
  data(new Uint32Array([65535,65536,3]),INDEX)
  h.vertexAttrib3fv(6,[.5,.25,.75])
  const d2=run(p,a,UI)
  assert.equal(d2.key,d.key);assert.equal(d2.buffers,d.buffers);assert.equal(d2.indexFormat,'uint32')
  assert.equal(new Uint32Array(bindings.index.buffer)[1],65536)
  h.bindVertexArray(idA)
  assert.equal(run(p,a,US),d)
  assert.deepEqual(read(d,5,23),[.5,.25,.75,1])
  assert.deepEqual(read(d,2,2),[43,9,10])
  h.deleteBuffer(normal);h.deleteVertexArray(idA)
  done()
}
{
  const {h,data,ptr,run,read,done,writes}=setup()
  const p={instanceMatrix:1,instanceColor:5,position:0,normal:6,uv:7,color:8,standLayer:9,leafOrder:10,shootRoot:11}
  const a=[attr('instanceMatrix',0,'mat4',4),attr('instanceColor',4),attr('position',5),
     attr('normal',6),attr('uv',7,'vec2'),attr('color',8),attr('standLayer',9,'float'),
     attr('leafOrder',10,'vec2'),attr('shootRoot',11,'vec4')]
  data(Float32Array.from({length:32},(_,i)=>i))
  for(let i=0;i<4;i++)ptr(1+i,4,F,false,64,16*i,1)
  data(new Float32Array([1,2,3,4,5,6]));ptr(5,3,F,false,0,0,1)
  data(new Float32Array(9));ptr(0,3,F)
  data(new Int16Array([0,0,32767,1,2,3,1,2,3]));ptr(6,3,S,true)
  data(new Uint16Array([10,15,20,25,30,35]));ptr(7,2,H)
  data(new Uint8Array([255,128,0,5,6,7,0,1,2]));ptr(8,3,UB,true)
  data(new Uint8Array([31,29,9]));ptr(9,1,UB)
  data(new Uint8Array([5,7,9,10,12,41]));ptr(10,2,UB)
  data(new Float32Array([1,2,3,4,5,6,7,8,9]));ptr(11,3,F)
  const d=run(p,a)
  assert.equal(d.buffers.length,8);assert.equal(writes.length,8)
  assert.equal(d.buffers[0].stepMode,'instance');assert.equal(d.buffers[0].arrayStride,64)
  assert.deepEqual(d.buffers[0].attributes.map(f=>f.offset),[0,16,32,48])
  assert.deepEqual(read(d,2,1),[24,25,26,27]);assert.deepEqual(read(d,4,1),[4,5,6])
  assert.deepEqual(read(d,6),[0,0,32767,32767]);assert.deepEqual(read(d,7,1),[20,25])
  assert.deepEqual(read(d,8),[255,128,0,255]);assert.deepEqual(read(d,9,1),[29])
  assert.deepEqual(read(d,10,2),[12,41]);assert.deepEqual(read(d,11,1),[4,5,6])
  h.disableVertexAttribArray(8)
  h.vertexAttrib4fv(8,[0,0,0,1])
  const e=run(p,a)
  assert.deepEqual(read(e,8,20),[0,0,0,1])
  done()
}
{
  const {h,data,run,read,done,layout}=setup()
  const p={id:3},a=[attr('id',0,'uvec4')]
  const key=data(new Uint8Array([9,17,51,82,3,149]))
  h.vertexAttribIPointer(3,3,UB,0,0);h.enableVertexAttribArray(3)
  const d=run(p,a)
  assert.deepEqual(read(d,0,1),[82,3,149,1])
  h.deleteBuffer(key)
  assert.equal(layout(p,a),null)
  done(1)
}
{
  // HALF scalar, integer inputs, 8-bit index upcasting, and divisors > 1.
  const {h,ptr,data,run,read,done,bindings,writes}=setup()
  const p={half:0,vec:1,bits:2,instances:3,shift:4}
  const a=[attr('half',0,'float'),attr('vec',1,'vec2'),attr('bits',2,'uvec4'),attr('instances',3,'vec3'),attr('shift',4,'ivec4')]
  data(new Uint16Array([0x3e00,0,0xb800]));ptr(0,1,H)
  data(new Int8Array([-128,0,127,-64,32,63]));ptr(1,2,B,true)
  data(new Uint8Array([17,2,3,4,0,0,0,0,32,8,93,164]))
  h.vertexAttribIPointer(2,4,UB,0,0);h.enableVertexAttribArray(2)
  data(new Float32Array([1,2,3,4,5,6]));ptr(3,3,F,false,0,0,3)
  h.vertexAttribI4i(4,8,-19,57,-92)
  data(new Uint8Array([0,1,2,255,2]),INDEX)
  const d=run(p,a)
  assert.deepEqual(read(d,0),[1.5]);assert.deepEqual(read(d,0,2),[-.5])
  assert.deepEqual(read(d,1,1),[127,-64])
  assert.deepEqual(read(d,2,2),[32,8,93,164])
  assert.deepEqual(read(d,3,2),[1,2,3]);assert.deepEqual(read(d,3,3),[4,5,6])
  assert.deepEqual(read(d,4,182),[8,-19,57,-92])
  assert.deepEqual(Array.from(new Uint16Array(bindings.index.buffer)),[0,1,2,65535,2,0])
  h.bufferSubData(ARRAY,12,new Float32Array([38,7,2]))
  run(p,a)
  assert.deepEqual(writes.at(-1),[36,36])
  assert.deepEqual(read(d,3,5),[38,7,2])
  done()
}
{
  // Repacking a six-byte stride and combining it with one compatible stream.
  const {h,ptr,data,run,read,done,live}=setup(1)
  const p={ab:0,r:1,s:2}
  const a=[attr('ab',0,'vec2'),attr('r',1,'float'),attr('s',2,'uint')]
  const bytes=data(new Uint16Array([4,99,10,20,30,40,50,60,70]))
  ptr(0,2,US,false,6,0);ptr(1,1,US,true,6,4)
  const k=data(new Uint32Array([4,2147483648,125]))
  h.vertexAttribIPointer(2,1,UI,0,0);h.enableVertexAttribArray(2)
  const d=run(p,a)
  assert.equal(d.buffers.length,1)
  assert.deepEqual(read(d,0),[4,99]);assert.deepEqual(read(d,0,1),[20,30])
  assert.deepEqual(read(d,1,2),[Math.fround(70/65535)])
  assert.deepEqual(read(d,2,1),[2147483648])
  h.bindBuffer(ARRAY,bytes);h.bufferSubData(ARRAY,14,new Uint16Array([671,59]))
  run(p,a);assert.deepEqual(read(d,0,2),[50,671])
  h.deleteBuffer(k)
  assert.equal(live.size,0)
  done()
}
{
  // Native interleaving, target aliases, orphaning, zero-filled stores.
  const {h,ptr,data,run,read,done,writes,live}=setup()
  const p={ab:4,c:6,constant:1}
  const a=[attr('ab',6,'vec2'),attr('c',2,'float'),attr('constant',3,'vec3')]
  const origin=data(new Float32Array([1,2,3,4,5,6,7,8,9]))
  const dest=data(36)
  ptr(4,2,F,false,12,0);ptr(6,1,F,false,12,8)
  const d=run(p,a)
  assert.equal(d.buffers.length,2)
  assert.deepEqual(read(d,6,2),[0,0]);assert.deepEqual(read(d,3,71),[0,0,0,1])
  h.bindBuffer(36662,origin);h.bindBuffer(36663,dest)
  h.copyBufferSubData(36662,36663,12,24,12)
  assert.equal(run(p,a),d)
  assert.deepEqual(read(d,6,2),[4,5]);assert.deepEqual(read(d,2,2),[6]);assert.deepEqual(writes.at(-1),[24,12])
  h.bufferData(ARRAY,new Float32Array(18).fill(14),STATIC)
  run(p,a)
  assert.equal(live.size,2);assert.deepEqual(read(d,6,5),[14,14])
  h.bindBuffer(ARRAY,origin);ptr(4,2,F,false,12,0);ptr(6,1,F,false,12,8)
  const other=run(p,a)
  assert.equal(other.key,d.key);assert.deepEqual(read(other,6,2),[7,8])
  done()
}
{
  const {data,ptr,layout,failures,done}=setup()
  const p={a:0},a=[attr('a',0)]
  data(new Float32Array(9));ptr(0,3,12345)
  assert.equal(layout(p,a),null)
  assert.match(failures[0],/vertex component/)
  assert.equal(layout(p,a),null)
  done(1)
}
{
  const {h,data,ptr,run,read,done,frame,submits}=setup()
  const p={position:3},a=[attr('position',0)]
  data(new Float32Array(9));ptr(3,3,F)
  run(p,a)
  frame()
  h.bufferSubData(ARRAY,12,new Float32Array([2,3,4]))
  const d=run(p,a)
  assert.deepEqual(read(d,0,1),[2,3,4])
  assert.equal(submits(),0,'adapter resubmitted an already presented frame')
  h.bufferSubData(ARRAY,12,new Float32Array([4,5,6]))
  run(p,a)
  assert.equal(submits(),1,'in-flight overwrite was not ordered')
  frame()
  done()
  assert.equal(submits(),1)
}
console.log('Passed packed, native, interleaved, matrix, generic, overflow, indexed and dynamic WebGPU buffer tests')

if(process.argv[2]) {
  // Replay actual translated program metadata with synthetic geometry bytes.
  const {readdirSync,readFileSync}=await import('node:fs')
  const dir=process.argv[2]
  let count=0,multi=0,merged=0
  for(const file of readdirSync(dir).filter(f=>/^\d+\.json$/.test(f))) {
    const a=JSON.parse(readFileSync(dir+'/'+file)).vert.attributes
    const p={}, {h,ptr,data,run,read,done}=setup()
    let id=0
    // Location remapping is deliberate, like Three's nonsequential native assignments.
    for(const e of a.slice().reverse()) {
      const k=p[e.name]=id
      id+=e.count
      if(e.type==='mat4') {
        multi++
        data(Float32Array.from({length:32},(_,i)=>k+i))
        for(let i=0;i<4;i++)ptr(k+i,4,F,false,64,16*i,1)
      } else {
        const n=e.type==='float'?1:+e.type.at(-1)
        const [Type,t,norm]=({
          normal:[Int8Array,B,true], color:[Uint16Array,H,false],
          uv:[Uint16Array,H,false], standLayer:[Uint8Array,UB,false],
          leafOrder:[Uint8Array,UB,false], exterior:[Uint8Array,UB,false],
          groundColour:[Uint8Array,UB,true]
        })[e.name]||[Float32Array,F,false]
        data(new Type(n*3).fill(k+1))
        ptr(k,n,t,norm,0,0,e.name==='instanceColor'?1:0)
      }
    }
    data(new Uint16Array([0,2,1]),INDEX)
    const d=run(p,a)
    for(const e of a) {
      if(e.type==='mat4')assert.equal(read(d,e.location+2,1)[0],p[e.name]+24)
      else assert.equal(read(d,e.location,2)[0],p[e.name]+1)
    }
    if(a.length>8)merged++
    count++
    done()
  }
  console.log({programs:count,withInstanceMatrix:multi,merged})
}
