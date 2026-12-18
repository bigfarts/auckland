// Read the interface declared by an Auckland WGSL module. This deliberately
// covers just our data types and binding conventions. Shader code goes to
// GPUDevice unchanged. The interface is read once per distinct module.
//
// Group 0 contains a uniform struct per stage. Group 1 contains textures,
// each followed by its sampler unless the shader only uses textureLoad.
const align=(n,a)=>Math.ceil(n/a)*a
const scalarTypes={
  f32:['float',4,4],i32:['int',4,4],u32:['bool',4,4],
  vec2f:['vec2',8,8],vec3f:['vec3',16,12],vec4f:['vec4',16,16],
  mat3x3f:['mat3',16,48],mat4x4f:['mat4',16,64]
}
const textureTypes={
  texture_2d:'sampler2D',texture_2d_array:'sampler2DArray',texture_3d:'sampler3D',
  texture_cube:'samplerCube',texture_depth_2d:'sampler2D',texture_depth_cube:'samplerCube'
}
const typeName=t=>t.replace(/\s/g,'').replace(/<f32>/g,'f')
const groupBinding=/@group\((\d+)\)\s*@binding\((\d+)\)\s*var(<uniform>)?\s+(\w+)\s*:\s*(\w+)/g
const member=/\s*(?:@align\((\d+)\)\s*)?(?:@size\((\d+)\)\s*)?(\w+)\s*:\s*(array\s*<[^,]+,\s*\d+\s*>|\w+(?:<\w+>)?)\s*(?:,|$)/y

function blockLayout(structs,structName,prefix=''){
  const members=structs.get(structName)
  if(members===undefined)throw Error('Unknown uniform struct '+structName)
  let cursor=0,size=0,alignment=1
  const fields=[]
  while(cursor<members.length){
    member.lastIndex=cursor
    const match=member.exec(members)
    if(!match)throw Error('Unknown field in '+structName+' '+members.slice(cursor,cursor+60))
    cursor=member.lastIndex
    const [,extraAlign,extraSize,field,decl]=match
    const array=/^array<(.+),(\d+)>$/.exec(typeName(decl))
    const element=array?array[1]:typeName(decl)
    const name=prefix+field+(array?'[0]':'')
    const count=array?Number(array[2]):1
    const nested=structs.has(element)?blockLayout(structs,element,name+'.'):null
    const type=scalarTypes[element]
    if(!type&&!nested)throw Error('Unknown uniform type '+element+' on '+name)
    const baseAlign=nested?nested.alignment:type[1]
    const occupied=nested?nested.byteLength:type[2]
    const arrayStride=array?align(occupied,baseAlign):0
    const a=Math.max(baseAlign,Number(extraAlign||0))
    alignment=Math.max(alignment,a)
    size=align(size,a)
    if(nested){
      for(const f of nested.fields)fields.push({...f,offset:size+f.offset,count,arrayStride})
    }else{
      fields.push({name,type:type[0],offset:size,count,arrayStride,matrixStride:element.startsWith('mat')?16:0})
    }
    size+=Math.max(Number(extraSize||0),array?arrayStride*count:occupied)
  }
  return {fields,byteLength:align(size,alignment),alignment}
}

function inputs(code,structs,aliases){
  const args=/@vertex\s+fn\s+main\s*\(([\s\S]*?)\)\s*->/.exec(code)?.[1]
  if(!args)throw Error('Missing WGSL vertex input')
  const fields=args.replace(/\b\w+\s*:\s*(\w+)/g,(declaration,kind)=>structs.get(kind)??declaration)
  const result=[]
  for(const [,index,id,kind] of fields.matchAll(/@location\((\d+)\)\s+(\w+)\s*:\s*(\w+(?:<\w+>)?)/g)){
    // Three stores instance transforms as one interleaved matrix attribute.
    if(/^instanceMatrix_col_[0-3]_$|^column[0-3]$/.test(id)){
      if(id==='instanceMatrix_col_0_'||id==='column0')result.push({name:'instanceMatrix',location:+index,type:'mat4',count:4})
      continue
    }
    const t=scalarTypes[typeName(kind)]
    if(!t)throw Error('Unknown attribute '+kind+' '+id)
    result.push({name:aliases[id]??id,type:t[0],location:+index,count:1})
  }
  return result.sort((a,b)=>a.location-b.location)
}

export function reflectStage(code,vertex,aliases={}){
  const clean=code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g,'')
  const structs=new Map()
  for(const [,name,fields] of clean.matchAll(/\bstruct\s+(\w+)\s*\{([^}]+)\}/g))structs.set(name,fields.trim())
  const attributes=vertex?inputs(clean,structs,aliases):[]
  let block=null
  const resources=new Map(),textures=[]
  for(const [,group,slot,uniform,id,type] of clean.matchAll(groupBinding)){
    const binding=+slot
    if(uniform){
      if(block||+group!==0||binding!==(vertex?0:1))throw Error('Invalid WGSL uniform slot '+id)
      const {fields,byteLength}=blockLayout(structs,type)
      block={group:0,binding,byteLength,fields}
    }else{
      if(+group!==1||resources.has(binding))throw Error('Invalid WGSL resource slot '+id)
      resources.set(binding,{id,type})
    }
  }
  for(const [binding,{id,type}] of resources){
    if(type.startsWith('sampler'))continue
    const paired=resources.get(binding+1)?.type
    const comparison=paired==='sampler_comparison'
    const kind=comparison?'sampler2DShadow':textureTypes[type]
    if(!kind)throw Error('Unknown texture format '+type)
    const sampler=comparison||paired==='sampler'?binding+1:null
    const name=aliases[id]??id
    textures.push({name,kind,comparison,group:1,binding,sampler,depth:type.startsWith('texture_depth_')})
  }
  textures.sort((a,b)=>a.binding-b.binding)
  return {entry:'main',code,block,attributes,textures}
}
