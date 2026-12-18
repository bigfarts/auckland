// Compare every generated source key and retained scene against the
// library the viewer actually reads. Optionally compare a clean WGSL
// translation byte-for-byte, including its reflection layout.
import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {isDeepStrictEqual} from 'node:util'
import {gunzipSync} from 'node:zlib'

function detail(rows){
  return rows.slice(0,12).join('\n')+(rows.length>12?'\n  ... '+(rows.length-12)+' more':'')
}

export function checkTable(names,{programs,stages},compiled,adapt=source=>source){
  const missing=[],stale=[],families=new Set()
  for(const [key,name] of names){
    if(!Object.hasOwn(programs,key)){
      missing.push('  missing '+key+'  '+name)
      families.add(name.match(/^[a-z]+/)?.[0]||name.split(' ')[0])
    }
  }
  for(const key of Object.keys(programs)){
    if(!names.has(key))stale.push('  stale   '+key)
  }
  if(missing.length||stale.length){
    const lines=[missing,stale].filter(rows=>rows.length).map(detail)
    if(missing.length>12)lines.unshift('  affected '+Array.from(families).join(', '))
    throw Error('WebGPU library mismatch, '+missing.length+' missing and '+stale.length+' stale\n'+lines.join('\n'))
  }
  const used=new Set()
  for(const [key,pair] of Object.entries(programs)){
    if(!Array.isArray(pair)||pair.length!==2)throw Error('Invalid stage pair '+key)
    for(const [index,stage] of pair.entries()){
      const slot=stage?.code,tag=index?'@fragment':'@vertex'
      const code=stages[slot]
      if(!Number.isInteger(slot)||typeof code!=='string'||!code.includes(tag)||
          !stage.entry||!code.includes('fn '+stage.entry+'(')){
        throw Error('Invalid '+tag+' module for '+key+'  '+names.get(key))
      }
      used.add(slot)
    }
  }
  if(used.size!==stages.length)throw Error('Unreferenced WGSL modules in the WebGPU library')
  if(compiled){
    const rows=JSON.parse(readFileSync(join(compiled,'manifest.json'),'utf8'))
    const checked=new Set()
    for(const row of rows){
      const {key,id}=row
      if(!/^\d+$/.test(id)||!names.has(key))throw Error('Unexpected WGSL record '+key)
      for(const [index,stage] of ['vert','frag'].entries()){
        const packed=programs[key][index]
        const raw=readFileSync(join(compiled,id+'.'+stage+'.wgsl'),'utf8')
        // Publication rewrites both depth sampling and its binding metadata.
        const source=adapt(raw,row[stage].textures)
        if(!isDeepStrictEqual({...row[stage],code:packed.code},packed)||source!==stages[packed.code]){
          throw Error('WGSL or binding mismatch for '+key+' '+stage+'  '+names.get(key))
        }
      }
      checked.add(key)
    }
    if(checked.size!==names.size)throw Error('Incomplete reference WGSL translation')
  }
}

export async function verify({root,programsSeen,report,runtime,library,compiled}){
  const {readLibrary,sourceKey}=runtime
  const names=new Map()
  for(const {key,id,quality,relief} of report){
    if(!names.has(key))names.set(key,id+' q'+quality+(relief?' relief':''))
  }
  const count=names.size
  for(const [key,{vert,frag}] of programsSeen){
    if(sourceKey(vert)+'-'+sourceKey(frag)!==key)throw Error('Source key differs from the viewer for '+names.get(key))
  }
  const file=join(root,'scripts/auckland/wgsl/scenes.gz')
  const archived=JSON.parse(gunzipSync(readFileSync(file)))
  let overlap=0
  for(const [index,[vert,frag]] of archived.entries()){
    const key=sourceKey(vert)+'-'+sourceKey(frag)
    const known=programsSeen.get(key)
    if(known){
      if(known.vert!==vert||known.frag!==frag)throw Error('Conflicting archived source '+key)
      overlap++
    }else{
      if(names.has(key))throw Error('Repeated archived source '+key)
      names.set(key,'archived scene '+index)
    }
  }
  const packed=readLibrary(readFileSync(library||join(root,'public/assets/webgpu/programs.bin')))
  const helper=join(root,'scripts/auckland/webgpu-depth.mjs')
  const adapt=compiled&&existsSync(helper)?(await import(pathToFileURL(helper).href)).sampledDepth:undefined
  checkTable(names,packed,compiled,adapt)
  console.log('Verified',names.size,'WebGPU programs,',count,'generated,',names.size-count,
    'archived and',packed.stages.length,'WGSL modules'+(compiled?' including source and bindings':''))
  if(overlap)console.log('The archive still contains',overlap,'regenerable pairs. Prune these once before editing.')
}
