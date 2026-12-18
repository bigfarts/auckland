// Material features shared by Three's program cache and the native WGSL
// registry. A name describes the pass, independent of the code it runs.
export function programName(p){
  if(p.wgslProgram)return p.wgslProgram
  if(!p.shaderID)throw Error('Missing WGSL pass for '+(p.shaderName||p.shaderType))
  const finish=p.customProgramCacheKey.trim().replace(/ +/g,' ')
  return finish?p.shaderID+'/'+finish:p.shaderID
}

// A single finish can have several layouts. For example, a tinted tree
// supplies an instance colour, while its depth pass only reads position.
export function variantName(p){
  const flags=[]
  if(p.instancing)flags.push(p.instancingColor?'tinted':'instanced')
  if(p.vertexColors)flags.push('colour')
  if(p.map)flags.push('mapped')
  if(p.alphaMap)flags.push('alpha')
  if(p.alphaTest)flags.push('cutout')
  if(p.alphaToCoverage)flags.push('coverage')
  if(p.normalMap)flags.push('normals')
  if(p.bumpMap)flags.push('bump')
  if(p.emissiveMap)flags.push('emission')
  if(p.doubleSided)flags.push('both')
  if(p.flipSided)flags.push('back')
  if(!p.opaque)flags.push('transparent')
  if(p.envMapSize)flags.push('sky'+p.envMapSize)
  if(p.outputColorSpace==='srgb')flags.push('display')
  if(p.vertexNormals)flags.push('smooth')
  if(p.defines)for(const name of Object.keys(p.defines).sort()){
    if(name==='STANDARD')continue
    const value=p.defines[name]
    if(value!==false)flags.push(value===1||value===''?name:name+'='+value)
  }
  return flags.join(' ')||'base'
}
