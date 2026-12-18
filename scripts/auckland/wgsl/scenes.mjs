// Archive the small subset of renderer-generated stage pairs which the
// material sweep cannot construct. These inputs are for offline translation
// only. The viewer downloads a compact table of compiled WGSL programs.
import {readFileSync,writeFileSync,readdirSync,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gzipSync,gunzipSync} from 'node:zlib'
import {sourceKey,readLibrary} from '../../../src/webgpu/programs.js'

const file=fileURLToPath(new URL('scenes.gz',import.meta.url))
const [task,out,...sources]=process.argv.slice(2)
const hash=pair=>pair.map(sourceKey).join('-')
const known=new Map()
function add(pair){
  const id=hash(pair),old=known.get(id)
  if(old&&(old[0]!==pair[0]||old[1]!==pair[1]))throw Error('Conflicting sources for '+id)
  known.set(id,pair)
  return id
}
function archive(){
  return JSON.parse(gunzipSync(readFileSync(file)))
}
function input(dir){
  if(!existsSync(join(dir,'manifest.json'))){
    const folders=readdirSync(dir).map(k=>join(dir,k)).filter(path=>existsSync(join(path,'manifest.json')))
    if(!folders.length)throw Error('Input needs shader pairs under '+dir)
    for(const folder of folders)input(folder)
    return
  }
  for(const [n] of JSON.parse(readFileSync(join(dir,'manifest.json')))){
    if(!/^\d+$/.test(n))throw Error('Invalid stage number')
    add(['vert','frag'].map(stage=>readFileSync(join(dir,n+'.'+stage),'utf8')))
  }
}
if(task==='--expand'&&out){
  mkdirSync(out,{recursive:true})
  const rows=archive().map((pair,i)=>{
    const id=String(i).padStart(3,'0')
    add(pair)
    writeFileSync(join(out,id+'.vert'),pair[0])
    writeFileSync(join(out,id+'.frag'),pair[1])
    return [id,pair[0].length,pair[1].length,1,'scene']
  })
  writeFileSync(join(out,'manifest.json'),JSON.stringify(rows)+'\n')
  console.log(rows.length,'archived program pairs')
}else if(task==='--verify'&&out){
  input(out)
  for(const pair of archive())add(pair)
  const {programs}=readLibrary(readFileSync(new URL('../../../public/assets/webgpu/programs.bin',import.meta.url)))
  for(const id of known.keys())if(!Object.hasOwn(programs,id))throw Error('Missing program '+id)
  for(const id of Object.keys(programs))if(!known.has(id))throw Error('Unexpected program '+id)
  console.log(known.size,'exact program keys')
}else if(task==='--update'&&out&&sources.length){
  input(out)
  const generated=new Set(known.keys())
  if(existsSync(file))for(const pair of archive())add(pair)
  for(const dir of sources)input(dir)
  const ids=[...known.keys()].filter(k=>!generated.has(k)).sort()
  const scenes=ids.map(k=>known.get(k))
  writeFileSync(file,gzipSync(JSON.stringify(scenes),{level:9}))
  console.log(scenes.length,'renderer pairs and',generated.size,'generated programs')
}else throw Error('Use --verify GENERATED, --expand DIRECTORY or --update GENERATED CAPTURES…')
