// WebGL2 capture for the native WebGPU render pass. GL pointers are byte
// offsets against the ARRAY_BUFFER current at vertexAttrib[ I ]Pointer.
// ELEMENT_ARRAY_BUFFER belongs to the VAO; generic attribute values do not.
const ARRAY=34962, ELEMENT=34963, READ=36662, WRITE=36663
const U8=5121, U16=5123, U32=5125, F32=5126, HALF=5131
const align=n=>Math.ceil(n/4)*4
const formats={
  5120:[Int8Array,'sint8','snorm8',127],
  5121:[Uint8Array,'uint8','unorm8',255],
  5122:[Int16Array,'sint16','snorm16',32767],
  5123:[Uint16Array,'uint16','unorm16',65535],
  5124:[Int32Array,'sint32',null,2147483647],
  5125:[Uint32Array,'uint32',null,4294967295],
  5126:[Float32Array,'float32','float32',1],
  5131:[Uint16Array,'float16','float16',0x3c00]
}

function unhalf(n) {
  const sign=n&32768?-1:1, exp=(n>>10)&31, f=n&1023
  return sign*(exp===31?(f?NaN:Infinity):exp?(1024+f)*2**(exp-25):f*2**-24)
}

function inputBytes(data,first=0,length=0) {
  const unit=data.BYTES_PER_ELEMENT||1, offset=first*unit
  return new Uint8Array(data.buffer||data,(data.byteOffset||0)+offset,length?length*unit:data.byteLength-offset)
}

function field(p,location,type) {
  const {src,size,offset,stride,divisor,integer,normalized}=p
  const [Input,intFormat,normFormat,one]=formats[p.type], unit=Input.BYTES_PER_ELEMENT
  const floating=p.type===F32||p.type===HALF
  const shaderInt=type[0]==='u'||type[0]==='i'
  if(shaderInt!==integer||integer&&intFormat[0]!== (type[0]==='u'?'u':'s'))
    throw Error('attribute type mismatch at @location('+location+') '+type+' from '+p.type)
  // WebGPU has no 3x8 or 3x16 format. Store four channels (w=1), never
  // promote the entire normal/colour atlas to floats. Vertex fetch drops
  // surplus channels and fills missing channels with 0,0,0,1 as in GL.
  const cast=unit<4&&size===1||!integer&&!floating&&(!normalized||!normFormat)
  const lanes=!cast&&size===3&&unit<4?4:size
  const Output=cast?(integer?type[0]==='u'?Uint32Array:Int32Array:Float32Array):Input
  const name=cast?(integer?type[0]==='u'?'uint32':'sint32':'float32'):integer?intFormat:normFormat
  const width=lanes*Output.BYTES_PER_ELEMENT, format=name+(lanes>1?'x'+lanes:'')
  const direct=!cast&&size===lanes&&divisor<=1&&stride%4===0&&offset%Math.min(4,width)===0&&offset+width<=stride
  return {src,size,offset,stride,divisor,location,format,width,direct,Input,Output,
    one:integer?1:one,lanes,unit,cast,half:cast&&p.type===HALF,scale:cast&&normalized&&!floating?one:0}
}

function pack(f,source,bytes,start,end,step,dest) {
  const {Input,Output,size,offset,stride,unit,lanes,divisor}=f
  const src=new Input(source.data.buffer), dst=new Output(bytes.buffer)
  const inc=stride/unit, pitch=step/Output.BYTES_PER_ELEMENT
  let j=dest/Output.BYTES_PER_ELEMENT
  // Fast, lossless path for the batch renderer's packed normals and half colours.
  if(size===3&&lanes===4&&divisor<=1) {
    let i=offset/unit+start*inc
    for(let row=start;row<end;row++,i+=inc,j+=pitch) {
      dst[j]=src[i];dst[j+1]=src[i+1];dst[j+2]=src[i+2];dst[j+3]=f.one
    }
    return
  }
  for(let row=start;row<end;row++,j+=pitch) {
    const i=offset/unit+inc*(divisor>1?Math.floor(row/divisor):row)
    for(let c=0;c<size;c++) {
      const x=src[i+c]
      dst[j+c]=f.half?unhalf(x):f.scale?Math.max(-1,x/f.scale):x
    }
    if(lanes>size)dst[j+size]=f.one
  }
}

// The common street format has one normal and one half-float colour per
// vertex. Copy both input triplets into the same row while it is hot.
// Use the original bits, including -128 normals and the half-float sign.
function district(v,bytes,start,end) {
  if(v.stride!==12||v.fields.length!==2)return false
  const [n,c]=v.fields
  if(n.format!=='snorm8x4'||n.size!==3||n.stride!==3||n.offset||n.divisor||
     c.format!=='float16x4'||c.size!==3||c.stride!==6||c.offset||c.divisor)return false
  const normals=v.sources[n.source].data
  const colours=new Uint16Array(v.sources[c.source].data.buffer)
  const half=new Uint16Array(bytes.buffer)
  for(let i=3*start,j=0,k=2;i<3*end;i+=3,j+=12,k+=6){
    bytes[j]=normals[i]
    bytes[j+1]=normals[i+1]
    bytes[j+2]=normals[i+2]
    bytes[j+3]=127
    half[k]=colours[i]
    half[k+1]=colours[i+1]
    half[k+2]=colours[i+2]
    half[k+3]=0x3c00
  }
  return true
}

function grouping(fields,limit,maxStride) {
  const groups=[]
  for(const f of fields) {
    const rate=f.src.constant?-1:f.divisor
    let g=groups.find(s=>s.rate===rate&&(rate<0||s.src===f.src&&s.stride===f.stride))
    if(!g) {
      g={rate,src:f.src,stride:f.stride,direct:rate>=0&&f.stride<=maxStride,width:0,fields:[]}
      groups.push(g)
    }
    g.direct&&=f.direct
    g.width+=align(f.width)
    g.fields.push(f)
  }
  // Static district batches ship both packed normals and half colours.
  // Neither input can bind directly. Expand them into one 12-byte row.
  const normal=groups.find(g=>g.rate===0&&!g.direct&&g.src.usage===35044&&g.fields.length===1&&g.fields[0].size===3&&g.fields[0].format==='snorm8x4')
  if(normal&&maxStride>=12) {
    const colour=groups.find(g=>g.rate===0&&!g.direct&&g.src.usage===35044&&g.fields.length===1&&g.fields[0].size===3&&g.fields[0].format==='float16x4')
    if(colour) {
      normal.width+=colour.width
      normal.fields.push(colour.fields[0])
      groups.splice(groups.indexOf(colour),1)
    }
  }
  // Some near-vegetation shaders use nine source arrays. Merge only the
  // narrowest compatible inputs, leaving matrices and shared meshes alone.
  while(groups.length>limit) {
    let cost=Infinity, a, b
    for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++) {
      const x=groups[i], y=groups[j], w=x.width+y.width
      if(x.rate===y.rate&&w<cost&&w<=maxStride) {cost=w;a=x;b=y}
    }
    if(!a)throw Error('more independent streams than maxVertexBuffers')
    a.width=cost;a.direct=false;a.fields.push(...b.fields)
    groups.splice(groups.indexOf(b),1)
  }
  return groups
}

function vao() {return {element:null,ptr:[],cache:new Map()}}
function store(id,constant=false) {return {id,constant,views:new Map(),size:0,unit:0,data:null}}

export function buffers(gl,device,flush,fail) {
  const limits=device.limits||{}, maxStride=limits.maxVertexBufferArrayStride||2048
  const records=new Map(), arrays=new Map(), globals=[], aliases=new Map(), programs=new WeakMap()
  const live=new Set(), standard=vao()
  let current=standard, nextId=1, epoch=1, stopped=false
  function stop(error) {
    if(!stopped) {
      stopped=true
      fail('Geometry replay: '+(error?.message||error))
    }
    return null
  }

  // The outer encoder can also submit for frame ends or texture changes.
  // Those commands are already ordered before subsequent queue writes.
  let lastPass=null,lastIndex=null,lastFormat
  const bound=[]
  function submitted() {
    epoch++
    lastPass=lastIndex=null
    bound.length=0
  }
  function writable(v) {
    if(v.used!==epoch)return
    const pending=epoch
    flush()
    if(epoch===pending)submitted()
  }
  function remove(v) {
    if(v.gpu) {writable(v);v.gpu.destroy();v.gpu=null}
    v.hi=-1
    for(const s of v.sources)s.views.delete(v.key)
    live.delete(v)
  }
  function view(sources,key,fields=null,stride=0,index8=false) {
    let v=sources[0].views.get(key)
    if(!v) {
      v={sources,key,fields,stride,index8,gpu:null,used:0,lo:0,hi:Infinity}
      for(const s of sources)s.views.set(key,v)
      live.add(v)
    }
    return v
  }
  function dirty(s,start,end) {
    for(const v of s.views.values()) {
      if(!v.fields){v.lo=Math.min(v.lo,start);v.hi=Math.max(v.hi,end);continue}
      // Packed views track complete dirty rows, even with several sources.
      for(const f of v.fields)if(v.sources[f.source]===s) {
        const repeat=Math.max(1,f.divisor)
        v.lo=Math.min(v.lo,Math.max(0,Math.floor((start-f.offset)/f.stride))*repeat)
        v.hi=Math.max(v.hi,Math.ceil((end-f.offset)/f.stride)*repeat)
      }
    }
  }
  function write(v) {
    if(v.hi<0)throw Error('deleted vertex or index buffer')
    const s=v.sources[0]
    let size=s.size, lo=v.lo, hi=Math.min(v.hi,size), begin=0, end=0
    if(v.fields) {
      end=Infinity
      for(const f of v.fields) {
        const rows=1+Math.floor((v.sources[f.source].size-f.offset-f.size*f.unit)/f.stride)
        end=Math.min(end,rows*Math.max(1,f.divisor))
      }
      size=end*v.stride
    } else if(v.index8)size*=2
    const capacity=Math.max(4,align(size))
    if(capacity>(limits.maxBufferSize||268435456)||size<0)throw Error('invalid buffer size '+size)
    writable(v)
    let initial
    if(!v.gpu||v.capacity!==capacity) {
      if(v.gpu)v.gpu.destroy()
      // COPY_DST | INDEX | VERTEX. A native array can have multiple VAOs.
      // Write large, new static views directly into their initial mapping.
      // Small buffers and all later updates keep their queue write ranges.
      const map=capacity>=65536&&v.sources.every(src=>src.usage===35044)
      v.gpu=device.createBuffer({size:capacity,usage:0x38,mappedAtCreation:map})
      if(map)initial=v.gpu.getMappedRange?.()
      v.capacity=capacity
      lo=0;hi=s.size;v.lo=0;v.hi=Infinity
    }
    try{
      if(v.fields) {
        begin=v.lo
        end=Math.min(end,v.hi)
        if(end>begin) {
          const bytes=new Uint8Array(initial||(end-begin)*v.stride)
          if(!district(v,bytes,begin,end)) {
            let dest=0
            for(const f of v.fields) {
              pack(f,v.sources[f.source],bytes,begin,end,v.stride,dest)
              dest+=align(f.width)
            }
          }
          if(!initial)device.queue.writeBuffer(v.gpu,begin*v.stride,bytes)
        }
      } else if(v.index8) {
        const shorts=new Uint16Array(initial||capacity/2)
        for(let i=0;i<s.size;i++)shorts[i]=s.data[i]===255?65535:s.data[i]
        if(!initial)device.queue.writeBuffer(v.gpu,0,shorts)
      } else if(initial) {
        new Uint8Array(initial).set(s.data)
      } else if(hi>lo) {
        lo-=lo%4
        device.queue.writeBuffer(v.gpu,lo,s.data,lo,align(hi)-lo)
      }
    }finally{if(initial)v.gpu.unmap()}
    v.lo=Infinity;v.hi=0
  }
  function generic(location) {
    let s=globals[location]
    if(!s) {
      s=globals[location]=store(nextId++,true)
      s.data=new Uint8Array(new Float32Array([0,0,0,1]).buffer)
      s.size=16
    }
    return s
  }
  function set(location,values,length,Type=Float32Array) {
    const s=generic(location), data=new Type(s.data.buffer)
    let changed=false
    for(let i=0;i<4;i++) {
      const value=i<length?values[i]:i===3?1:0
      if(data[i]!==value){data[i]=value;changed=true}
    }
    if(changed)dirty(s,0,16)
  }
  function plan(program,attributes) {
    let info=programs.get(program)
    if(!info||info.attributes!==attributes) {
      const columns=[]
      for(const a of attributes) {
        const base=gl.getAttribLocation(program,a.name)
        for(let c=0;c<(a.count||1);c++) {
          const location=a.location+c
          if(location>=(limits.maxVertexAttributes||16))throw Error('attribute location '+location+' beyond GPU limit')
          columns.push({id:base<0?-1:base+c,location,type:a.type})
        }
      }
      info={attributes,columns,plans:new Map()}
      programs.set(program,info)
    }
    return info
  }
  // Compile format details once for each native program and pointer layout.
  // A VAO contributes its own buffer identities, never its own copy of the
  // GPU vertex input signatures. Repeated tile batches all use this path.
  let stamp=0
  const sources=[], pointers=[]
  function recipe(info) {
    const tick=++stamp, columns=info.columns
    let key='', count=0
    for(let i=0;i<columns.length;i++) {
      const a=columns[i]
      let p=current.ptr[a.id]
      if(!p?.enabled) {
        const integer=a.type[0]==='u'||a.type[0]==='i'
        p=a.generic??={src:generic(a.id),size:4,offset:0,stride:16,divisor:0,integer,
          type:integer?a.type[0]==='u'?U32:5124:F32,tag:'constant'}
      }
      const s=p.src
      if(!s||s.deleted)throw Error('missing vertex data at location '+a.id)
      if(!formats[p.type])throw Error('unsupported vertex component '+p.type)
      if(s.stamp!==tick) {
        s.stamp=tick;s.slot=count
        sources[count++]=s
      }
      p.tag??=[p.type,p.size,p.stride,p.offset,+p.integer,+p.normalized,p.divisor].join(',')
      key+=s.slot+(s.usage===35044?':':'/')+p.tag+';'
      pointers[i]=p
    }
    let plan=info.plans.get(key)
    if(!plan) {
      const fields=columns.map((a,i)=>field(pointers[i],a.location,a.type))
      plan=describeFields(fields)
      info.plans.set(key,plan)
    }
    return plan
  }
  function describeFields(fields) {
    const buffers=[], streams=[]
    let format=''
    for(const g of grouping(fields,limits.maxVertexBuffers||8,maxStride)) {
      const stride=g.direct?g.stride:g.width, arrayStride=g.rate<0?0:stride
      if(stride>maxStride)throw Error('vertex stride '+stride+' beyond GPU limit')
      const attributes=[], stepMode=g.rate>0?'instance':'vertex'
      format+=stepMode[0]+arrayStride
      let at=0
      for(const f of g.fields) {
        const offset=g.direct?f.offset:at
        attributes.push({format:f.format,shaderLocation:f.location,offset})
        format+=':'+f.location+','+f.format+','+offset
        at+=align(f.width)
      }
      buffers.push({arrayStride,stepMode,attributes})
      if(g.direct)streams.push({slot:g.src.slot})
      else {
        const refs=[]
        for(const f of g.fields) {
          const slot=f.src.slot
          if(!refs.includes(slot))refs.push(slot)
          f.source=refs.indexOf(slot)
          f.src=null
        }
        const code=g.fields.map(f=>[f.source,f.offset,f.stride,f.size,f.Input.name,f.format,f.scale,f.divisor].join(',')).join(';')
        streams.push({refs,code,fields:g.fields,stride})
      }
    }
    return {buffers,key:format,streams}
  }

  // Predict only ordinary non-interleaved meshes. Use the same packing
  // rules as real draws, without allocating or uploading any GPU buffers.
  function preview(mesh,attributes) {
    const fields=[]
    for(const a of attributes){
      const src=mesh.geometry.attributes[a.name]??mesh[a.name]
      if(!src?.isBufferAttribute||src.isInterleavedBufferAttribute||src.meshPerAttribute>1)return
      const {array,itemSize,normalized}=src
      const type=src.isFloat16BufferAttribute?HALF:
        array instanceof Float32Array?F32:array instanceof Int8Array?5120:
        array instanceof Uint8Array?U8:array instanceof Int16Array?5122:array instanceof Uint16Array?U16:0
      if(!type||a.type.startsWith('i')||a.type.startsWith('u'))return
      const n=a.count||1,unit=array.BYTES_PER_ELEMENT
      if(itemSize%n)return
      const size=itemSize/n
      if(size<1||size>4)return
      const source={usage:src.usage,slot:fields.length}
      for(let k=0;k<n;k++){
        const p={src:source,size,normalized,type,integer:false,
          stride:itemSize*unit,offset:k*size*unit,divisor:src.isInstancedBufferAttribute?1:0}
        fields.push(field(p,a.location+k,a.type))
      }
    }
    if(fields.length>(limits.maxVertexAttributes||16))return
    return describeFields(fields).buffers
  }
  function describe(program,attributes,type) {
    const {buffers,key,streams}=recipe(plan(program,attributes)), slots=[]
    for(const s of streams) {
      if(s.slot!==undefined)slots.push(view([sources[s.slot]],'native'))
      else {
        const refs=s.refs.map(slot=>sources[slot])
        const code=refs.length===1?s.code:s.code+'|'+refs.map(r=>r.id).join(',')
        slots.push(view(refs,code,s.fields,s.stride))
      }
    }
    sources.length=pointers.length=0
    let index=null,indexFormat
    if(type) {
      if(![U8,U16,U32].includes(type))throw Error('unsupported index type '+type)
      if(!current.element||current.element.deleted)throw Error('missing index buffer')
      index=view([current.element],type===U8?'uint8-index':'native',null,0,type===U8)
      indexFormat=type===U32?'uint32':'uint16'
    }
    return {buffers,key,indexFormat,index,slots,type,attributes}
  }
  function layout(program,attributes,count=1,instances=1,type) {
    if(stopped)return null
    try {
      if(type==null)type=!current.element?0:current.element.unit===4?U32:current.element.unit===1?U8:U16
      let d=current.cache.get(program)
      if(!d||d.type!==type||d.attributes!==attributes) {
        d=describe(program,attributes,type)
        current.cache.set(program,d)
      }
      for(let i=0;i<d.slots.length;i++)if(d.slots[i].hi)write(d.slots[i])
      if(d.index?.hi)write(d.index)
      return d
    }catch(error){return stop(error)}
  }
  function bind(pass,d,indexed) {
    if(stopped||!d)return
    // Within one pass, changing pipeline does not reset vertex slots. A
    // street of identical meshes often changes only its instance matrix.
    if(pass!==lastPass) {
      lastPass=pass;lastIndex=null
      bound.length=0
    }
    for(let i=0;i<d.slots.length;i++) {
      const v=d.slots[i]
      if(bound[i]===v.gpu)continue
      pass.setVertexBuffer(i,v.gpu,0)
      bound[i]=v.gpu
      v.used=epoch
    }
    if(indexed) {
      if(!d.index)return stop('indexed draw without element buffer')
      if(lastIndex!==d.index.gpu||lastFormat!==d.indexFormat) {
        pass.setIndexBuffer(d.index.gpu,d.indexFormat,0)
        lastIndex=d.index.gpu;lastFormat=d.indexFormat
        d.index.used=epoch
      }
    }
  }

  function source(target){return target===ELEMENT?current.element:aliases.get(target)}
  function pointer(i){return current.ptr[i]??={enabled:false,divisor:0}}
  function point(i,size,type,normalized,stride,offset,integer) {
    const p=pointer(i), src=aliases.get(ARRAY)
    stride=stride||size*(formats[type]?.[0].BYTES_PER_ELEMENT||1)
    if(p.src===src&&p.size===size&&p.type===type&&p.normalized===normalized&&p.stride===stride&&p.offset===offset&&p.integer===integer)return
    Object.assign(p,{src,size,type,normalized,stride,offset,integer,tag:null})
    current.cache.clear()
  }
  function flag(i,key,value) {
    const p=pointer(i)
    if(p[key]!==value){p[key]=value;p.tag=null;current.cache.clear()}
  }
  const hooks={
    bindVertexArray(id) {
      if(!id){current=standard;return}
      current=arrays.get(id)
      if(!current)arrays.set(id,current=vao())
    },
    deleteVertexArray(id) {
      if(current===arrays.get(id))current=standard
      arrays.delete(id)
    },
    bindBuffer(target,id) {
      if(target!==ARRAY&&target!==ELEMENT&&target!==READ&&target!==WRITE)return
      let s=id?records.get(id):null
      if(id&&!s)records.set(id,s=store(nextId++))
      if(target===ELEMENT) {
        if(current.element!==s){current.element=s;current.cache.clear()}
      } else aliases.set(target,s)
    },
    deleteBuffer(id) {
      const s=records.get(id)
      if(!s)return
      for(const v of s.views.values())remove(v)
      s.data=null;s.deleted=true
      records.delete(id)
      if(current.element===s){current.element=null;current.cache.clear()}
      for(const [k,value] of aliases)if(value===s)aliases.delete(k)
    },
    bufferData(target,value,usage,first,length) {
      const s=source(target)
      if(!s||stopped)return
      try {
        const data=typeof value==='number'?null:inputBytes(value,first,length)
        s.usage=usage
        s.size=data?data.byteLength:value
        s.unit=value.BYTES_PER_ELEMENT||0
        if(!s.data||s.data.length!==align(s.size))s.data=new Uint8Array(align(s.size))
        else s.data.fill(0,data?s.size:0)
        if(data)s.data.set(data)
        dirty(s,0,Infinity)
      }catch(error){stop(error)}
    },
    bufferSubData(target,dest,value,first,length) {
      const s=source(target)
      if(!s||stopped)return
      try {
        const data=inputBytes(value,first,length)
        if(!data.length)return
        s.data.set(data,dest)
        dirty(s,dest,dest+data.length)
      }catch(error){stop(error)}
    },
    copyBufferSubData(read,write,from,to,size) {
      if(stopped||!size)return
      const src=source(read), dst=source(write)
      if(!dst)return
      if(!src)return stop('copy from an untracked buffer')
      dst.data.set(src.data.subarray(from,from+size),to)
      dirty(dst,to,to+size)
    },
    enableVertexAttribArray(i){flag(i,'enabled',true)},
    disableVertexAttribArray(i){flag(i,'enabled',false)},
    vertexAttribDivisor(i,d){flag(i,'divisor',d)},
    vertexAttribPointer(i,n,t,normalized,stride,offset){point(i,n,t,normalized,stride,offset,false)},
    vertexAttribIPointer(i,n,t,stride,offset){point(i,n,t,false,stride,offset,true)},
    vertexAttribI4i(i,...v){set(i,v,4,Int32Array)},
    vertexAttribI4ui(i,...v){set(i,v,4,Uint32Array)},
    vertexAttribI4iv(i,v){set(i,v,4,Int32Array)},
    vertexAttribI4uiv(i,v){set(i,v,4,Uint32Array)}
  }
  for(let n=1;n<=4;n++) {
    hooks['vertexAttrib'+n+'f']=(i,...v)=>set(i,v,n)
    hooks['vertexAttrib'+n+'fv']=(i,v)=>set(i,v,n)
  }
  function dispose() {
    stopped=true
    sources.length=pointers.length=0
    for(const v of live)remove(v)
    submitted()
    records.clear();arrays.clear();aliases.clear();globals.length=0
    current=standard;standard.cache.clear();standard.ptr.length=0;standard.element=null
  }
  return {hooks,preview,layout,bind,submitted,dispose}
}
