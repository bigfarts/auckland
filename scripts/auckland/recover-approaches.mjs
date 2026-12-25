// One-time migration from the original publication snapshots. Read each
// row using its own historical district solver before joining by ID.
// See approach-identity.md for snapshots, supplementary checks and replay.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
import {approachPacket} from './approach-packet.mjs'
import gardens from '../../src/auckland/streetscape-side-gardens.js'
import paving from '../../src/auckland/streetscape-side-paving.js'
import revisions from './approach-lawn-revisions.json' with {type:'json'}

const [drive,foot,output]=process.argv.slice(2)
if(!output)throw Error('Pass the two publication roots and a destination directory')
mkdirSync(output,{recursive:true})
const load=(root,file)=>import(pathToFileURL(resolve(root,file)))
const lawns=new Map(revisions.map(([id,old,stamp])=>[id,{old,stamp}]))
const current=file=>new URL('../../src/auckland/'+file,import.meta.url)
async function migrate(root,tables){
  const {district}=await load(root,'test/district.mjs')
  const {get}=district()
  for(const [name,stride,total] of tables){
    const file='streetscape-'+name+'.js',path='src/auckland/'+file
    const {default:rows}=await load(root,path)
    const seen=new Set(),lines=[]
    let superseded=0
    for(const [key,payload] of Object.entries(rows)){
      const s=get(key),src=Buffer.from(payload,'base64'),out=[]
      assert.equal(src.length%stride,0)
      for(let i=0;i<src.length;i+=stride){
        const id=s.b[src.readUInt16LE(i)][0],original=src.readUInt32LE(i+2)
        const code=stride===8?src.readUInt16LE(i+6):undefined
        assert(Number.isSafeInteger(id)&&!seen.has(id),key+' '+id)
        seen.add(id)
        if(name==='vehicle-data'){
          // Later, individually signed side surveys already handle the
          // same geometry. Preserve their precedence and surface tone.
          const newer=gardens.get(id)||paving.get(id)
          if(newer){
            assert.equal(newer[0],original)
            assert.equal(newer[1],key)
            superseded++
            continue
          }
        }
        const revision=name==='entrance-lawns'&&lawns.get(id)
        if(revision){
          assert.equal(original,revision.old)
          lawns.delete(id)
        }
        out.push(approachPacket(id,revision?revision.stamp:original,code))
      }
      if(out.length)lines.push('  "'+key+'":"'+Buffer.concat(out).toString('base64')+'",')
    }
    assert.equal(seen.size,total,file)
    const header=readFileSync(resolve(root,path),'utf8').split('export default {')[0]
    const body=header+'export default {\n'+lines.join('\n')+'\n}\n'
    writeFileSync(resolve(output,file),body)
    if(process.argv.includes('--check'))assert(readFileSync(current(file),'utf8')===body,file)
    console.log(file,{total,superseded,kept:total-superseded})
  }
}

await migrate(drive,[['vehicle-data',8,3212]])
await migrate(foot,[['entrance-data',8,895],['entrance-lawns',6,1009]])
assert.equal(lawns.size,0)
