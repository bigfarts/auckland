// node scripts/auckland/canopy-changes.mjs
// Reconcile every measured tree in a single survey pass. A small revision
// can select e.g. --cells=1_-1,-1_-1 and retain the other updates. Use
// --out=/tmp/trees or --dry to review it without altering the viewer.
// Always compare against the unmodified AKV2 sheets. Repeating a revision
// is safe, including after an ordinary outlook.mjs --trees-only refresh.
import {existsSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {gzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {amendedCanopy} from '../../src/auckland/canopy-changes.js'
import {plants} from './canopy-records.mjs'
import {treeEdits,encodeChanges} from './canopy-delta.mjs'
import {groves,pages,treePage,loadChanges,seasonalTable} from './canopy-tables.mjs'

const args=process.argv.slice(2)
const value=name=>args.find(x=>x.startsWith(name+'='))?.slice(name.length+1)
const out=resolve(value('--out')||groves)
const selected=value('--cells')?.split(',')
const only=selected&&new Set(selected)
if(only)for(const id of only)if(!pages.includes(id))throw Error('Unknown canopy sheet '+id)
const existing=existsSync(join(out,'changes.bin'))?out:groves
const updates=only?loadChanges(existing):new Map()
const atlas=district(),season=seasonalTable()
// Keep each group of nine neighbouring survey sheets warm in the LRU.
const order=id=>{
  const [i,j]=id.split('_').map(Number)
  return i*65536+(i%2?j:-j)
}
const started=performance.now()
const elapsed=()=>Math.round((performance.now()-started)/100)/10
let done=0,revised=0
for(const id of [...pages].sort((a,b)=>order(a)-order(b))){
  const base=treePage(id)
  if(only&&!only.has(id)){
    season.record(id,amendedCanopy(base,updates))
    continue
  }
  const s=atlas.get(id)
  atlas.area(s.x+600,s.z+600,758)
  const original=Buffer.from(base.buffer,base.byteOffset+16,base.byteLength-16)
  const expected=plants(s,atlas.world)
  const edit=treeEdits(original,expected)
  if(edit){
    updates.set(id,edit)
    revised++
  }else updates.delete(id)
  // Use the actual worker reader and compare every resulting byte with
  // a native bake before allowing either asset to be replaced.
  const page=amendedCanopy(base,updates)
  if(page.getUint32(8,true)*14!==expected.length||
    !Buffer.from(page.buffer,page.byteOffset+16,page.byteLength-16).equals(expected))
    throw Error('Canopy update verification failed on '+id)
  season.record(id,page)
  if(++done%100===0)console.log(done,'checked',revised,'revised',elapsed(),'s')
}
const changes=gzipSync(encodeChanges(updates),{level:9,mtime:0})
const seasons=season.finish()
console.log({done,revised,updatedPages:updates.size,bytes:changes.length,seconds:elapsed()})
if(!args.includes('--dry')){
  mkdirSync(out,{recursive:true})
  const ready=[]
  for(const [name,bytes] of [['changes.bin',changes],['seasons.bin',seasons]]){
    const path=join(out,name)
    if(existsSync(path)&&bytes.equals(readFileSync(path)))continue
    writeFileSync(path+'.part',bytes)
    ready.push(path)
  }
  for(const path of ready)renameSync(path+'.part',path)
}
