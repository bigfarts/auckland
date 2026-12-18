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
  const {hooks:h,layout,bind,dispose}=buffers(gl,device,flush,m=>failures.push(m))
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
  return {h,data,ptr,run,read,done,writes,bindings,layout,failures,live,submits:()=>submits}
}


// Deterministic CPU-vs-GPU-fetch checks. Reuse each program across unrelated
// VAOs, interleaved and separate buffers, instanced and vertex streams, and
// different synthetic device limits.
let seed=958127, comparisons=0
function random(max) {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return Math.floor(seed*max/4294967296)
}
const specs=[
  [Int8Array,B,127],[Uint8Array,UB,255],[Int16Array,S,32767],[Uint16Array,US,65535],
  [Int32Array,5124,2147483647],[Uint32Array,UI,4294967295],
  [Float32Array,F],[Uint16Array,H]
]
const realHalf=value=>new Float16Array(new Uint16Array([value]).buffer)[0]
function decoded(values,fmt) {
  if(fmt.startsWith('float16'))return values.map(realHalf)
  const norm=fmt.match(/^([su])norm(8|16)/)
  if(!norm)return values
  const factor=2**(+norm[2]-(norm[1]==='s'?1:0))-1
  return values.map(value=>Math.max(-1,value/factor))
}
for(let runNo=0;runNo<200;runNo++){
  const {h,ptr,data,run,read,done}=setup(runNo%2?4:8)
  const p={},a=[],spec=[]
  const total=4+random(9), vaos=[]
  for(let i=0;i<total;i++){
    const [Type,kind,scale]=specs[random(specs.length)]
    const integer=!!scale&&random(5)===0
    const shaderN=1+random(4), signed=Type.name[0]==='I'
    const prefix=integer?signed?'i':'u':''
    const shader=shaderN===1?integer?(signed?'int':'uint'):'float':prefix+'vec'+shaderN
    const n=1+random(4), stride=n*Type.BYTES_PER_ELEMENT
    const normalized=!!scale&&!integer&&random(2)>0, rate=random(3)
    p['a'+i]=total-1-i
    a.push(attr('a'+i,i,shader))
    spec.push({Type,kind,scale,integer,normalized,shaderN,n,rate,stride})
  }
  function check(q){
    h.bindVertexArray(q.vao)
    const layout=run(p,a)
    const forms=Object.fromEntries(layout.buffers.flatMap(b=>b.attributes.map(f=>[f.shaderLocation,f.format])))
    for(let i=0;i<total;i++) {
      const s=spec[i], col=q.values[i], factor=s.rate||1
      for(let at=0;at<6;at++) {
        const row=col[Math.floor(at/factor)]
        const actual=decoded(read(layout,i,at),forms[i])
        for(let lane=0;lane<s.shaderN;lane++) {
          const value=actual[lane]??(lane===3?1:0)
          const want=row[lane]??(lane===3?1:0)
          if(Math.fround(value)!==Math.fround(want)&&!(Number.isNaN(value)&&Number.isNaN(want)))
            assert.fail(JSON.stringify({runNo,i,at,lane,s,value,want,actual,row,format:forms[i]}))
          comparisons++
        }
      }
    }
  }
  for(let variant=0;variant<4;variant++) {
    const q={vao:{},values:[]};vaos.push(q)
    h.bindVertexArray(q.vao)
    const together=variant>=2, count=6
    const stride=spec.reduce((bytes,s)=>bytes+Math.ceil(s.stride/4)*4,0)
    const all=new Uint8Array(stride*count)
    let offset=0
    const sets=[]
    for(let i=0;i<total;i++) {
      const s=spec[i],src=together?new s.Type(all.buffer):new s.Type(s.n*count)
      const shift=together?offset:0,pitch=together?stride:s.stride
      const index=p['a'+i]
      const expect=q.values[i]=[]
      for(let k=0;k<count;k++) {
        const arr=expect[k]=[]
        for(let c=0;c<s.n;c++){
          const idx=(k*pitch+shift)/s.Type.BYTES_PER_ELEMENT+c
          src[idx]=s.kind===F?(random(8192)-4096)/128:s.kind===H?random(0x7c00):random(0x100000000)
          const x=src[idx]
          arr.push(s.kind===H?realHalf(x):s.normalized?Math.max(-1,x/s.scale):x)
        }
      }
      sets.push(()=>{
        if(!together)data(src)
        ptr(index,s.n,s.kind,s.normalized,pitch,shift,s.rate)
        if(s.integer)h.vertexAttribIPointer(index,s.n,s.kind,pitch,shift)
      })
      offset+=Math.ceil(s.stride/4)*4
    }
    if(together)data(all)
    for(const assign of sets)assign()
    check(q)
  }
  for(const q of vaos.reverse())check(q)
  done()
}
console.log('Compared',comparisons,'vertex components across 800 VAOs')
