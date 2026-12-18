// Offline only. Each worker has its own bounded district cache and at
// most one small batch of completed tree pages outstanding. The parent
// owns the calendar, sparse edit index and both output files.
import {once} from 'node:events'
import {Worker,parentPort,workerData} from 'node:worker_threads'
import {district} from '../../test/district.mjs'
import {amendedCanopy} from '../../src/auckland/canopy-changes.js'
import {plants} from './canopy-records.mjs'
import {treeEdits} from './canopy-delta.mjs'
import {treePage} from './canopy-tables.mjs'

function rebuild(atlas,id){
  const base=treePage(id)
  const s=atlas.get(id)
  atlas.area(s.x+600,s.z+600,758)
  const original=Buffer.from(base.buffer,base.byteOffset+16,base.byteLength-16)
  const expected=plants(s,atlas.world)
  const edit=treeEdits(original,expected)
  // Reapply through the viewer's reader and check every byte against
  // the native bake before allowing either asset to be replaced.
  const page=edit?amendedCanopy(base,new Map([[id,edit]])):base
  if(page.getUint32(8,true)*14!==expected.length||
    !Buffer.from(page.buffer,page.byteOffset+16,page.byteLength-16).equals(expected))
    throw Error('Canopy update verification failed on '+id)
  return {id,edit,page}
}

if(workerData==='canopy-survey'){
  const atlas=district()
  parentPort.on('message',ids=>{
    const transfer=[]
    const batch=ids.map(id=>{
      const row=rebuild(atlas,id)
      // An unmodified page may share a backing buffer with a building
      // section or the Node pool. Transfer only a dedicated tree view.
      const {page}=row
      if(page.byteOffset||page.byteLength!==page.buffer.byteLength||!row.edit)
        row.page=new DataView(page.buffer.slice(page.byteOffset,page.byteOffset+page.byteLength))
      transfer.push(row.page.buffer)
      return row
    })
    parentPort.postMessage(batch,transfer)
  })
}

export async function bakeTrees(ids,jobs,record){
  if(!Number.isInteger(jobs)||jobs<1||jobs>3)throw Error('Use --jobs=1, --jobs=2 or --jobs=3')
  if(jobs===1||ids.length<2){
    const atlas=district()
    for(const id of ids)record(rebuild(atlas,id))
    return
  }

  // Process small contiguous runs to retain adjacent terrain in the
  // cache. Faster workers can pick up the next run after a rural sheet.
  const workers=[]
  const size=Math.min(8,Math.max(1,Math.floor(ids.length/(4*jobs))))
  let cursor=0
  async function consume(worker){
    while(cursor<ids.length){
      const start=cursor
      cursor+=size
      worker.postMessage(ids.slice(start,cursor))
      const [batch]=await once(worker,'message')
      for(const row of batch)record(row)
    }
  }
  try{
    for(let i=0;i<Math.min(jobs,ids.length);i++){
      workers.push(new Worker(new URL(import.meta.url),{
        workerData:'canopy-survey',
        // A dense inner-city window retains adjacent roofs, garden returns
        // and street plans in the survey cache during the ray checks.
        resourceLimits:{maxOldGenerationSizeMb:768,maxYoungGenerationSizeMb:48}
      }))
    }
    await Promise.all(workers.map(consume))
  }finally{
    await Promise.all(workers.map(worker=>worker.terminate()))
  }
}
