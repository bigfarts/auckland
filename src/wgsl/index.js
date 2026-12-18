import {passes} from './passes.js'
import {surfaces} from './surfaces/index.js'
import {aliases} from './aliases.js'
import {reflectStage} from '../webgpu/layout.js'
import {programName,variantName} from '../webgpu/selection.js'

// One draw can share a stage with several materials. A walk only creates
// modules for the subset used by the visible districts and active effects.
export function createLibrary(){
  const vertex=new Map(),fragment=new Map(),pairs=new Map()

  function stage(source,isVertex){
    const cache=isVertex?vertex:fragment
    let known=cache.get(source)
    if(!known){
      const code=typeof source==='string'?source:source.join('\n\n')
      known=reflectStage(code,isVertex,aliases)
      cache.set(source,known)
    }
    return known
  }

  function select(parameters){
    const name=programName(parameters)
    const variant=variantName(parameters)
    const key=name+' | '+variant
    let pair=pairs.get(key)
    if(!pair){
      const pass=passes[name]
      if(pass){
        const code=pass(parameters.defines||{},parameters.outputColorSpace==='srgb')
        pair=[stage(code.vertex,true),stage(code.fragment,false)]
      }else{
        const surface=surfaces[name]?.[variant]
        if(surface)pair=[stage(surface[0],true),stage(surface[1],false)]
      }
      if(pair)pairs.set(key,pair)
    }
    return {key,pair}
  }

  return {select}
}
