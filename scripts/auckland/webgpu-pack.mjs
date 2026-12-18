// Deduplicate the stages. The packed WGSL is part of the published app.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {join} from 'node:path'

const [folder,output='public/assets/webgpu']=process.argv.slice(2)
const manifest=JSON.parse(readFileSync(join(folder,'manifest.json')))
const byCode=new Map(),stages=[],programs={}
function stage(id,pass){
  const text=readFileSync(join(folder,id+'.'+pass+'.wgsl'),'utf8')
  if(!byCode.has(text))byCode.set(text,stages.push(text)-1)
  return byCode.get(text)
}
for(const {id,vert,frag,key} of manifest.sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0)){
  if(programs[key])continue
  vert.code=stage(id,'vert')
  frag.code=stage(id,'frag')
  programs[key]=[vert,frag]
}
const gz=gzipSync(JSON.stringify({programs,stages}),{level:9})
mkdirSync(output,{recursive:true})
writeFileSync(join(output,'programs.bin'),gz)
console.log('WebGPU programs',Object.keys(programs).length,'stages',stages.length,'bytes',gz.length)
