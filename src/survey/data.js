import {SPAN,keyOf,payload,readIndex,unpackSheet,orthoPage} from '../auckland/archive.js'
import {pathBounds} from '../auckland/world-math.js'
import {pageGeometry} from './geometry.js'
import {evidencePage} from './evidence.js'

function overview({cells,coast,open,roads,roadNames}){
  return {
    known:new Set(cells.map(([i,j])=>keyOf(i,j))),
    coast:coast.map(path=>({path,...pathBounds(path)})),
    parks:open.map(([k,path])=>({k,path,...pathBounds(path)})),
    roads:roads.map(([k,path,id])=>({k,path,name:roadNames[id],...pathBounds(path)}))
  }
}

async function readSheet(i,j){
  const id=keyOf(i,j)
  const [raw,roofs]=await Promise.all([payload('sheets/'+id),payload('roofs/'+id)])
  const sheet=unpackSheet(raw,false,roofs)
  if(sheet.i!==i||sheet.j!==j)throw Error('Mismatched sheet')
  const data=pageGeometry(sheet)
  return {...data,i,j,buildings:data.buildings.map(({f,raw})=>Object.assign(f,{raw}))}
}

// Only the visible area is queued. A pan drops work which has not yet
// started. Old bitmaps are explicitly closed when a page is evicted.
export class Atlas{
  constructor(changed){
    this.changed=changed
    this.entries=new Map()
    this.active=0
    this.queue=[]
  }
  get(key,load,rank=0){
    let job=this.entries.get(key)
    if(!job){
      job={key,load}
      this.entries.set(key,job)
    }
    job.rank=rank
    job.used=true
    if(!job.started)this.queue.push(job)
    return job
  }
  pump(){
    while(this.active<4&&this.queue.length){
      const q=this.queue.shift()
      if(q.started)continue
      this.active++
      q.started=true
      q.load().then(value=>{q.value=value}).catch(error=>{
        q.error=error
        console.warn('Atlas',q.key,error)
      }).finally(()=>{
        this.active--
        q.done=true
        this.changed()
        this.pump()
      })
    }
  }
  retry(){
    for(const [key,q] of this.entries)if(q.error)this.entries.delete(key)
    this.changed()
  }
  trim(){
    const spare={sheet:2,photo:1}
    const old=[...this.entries.values()].filter(q=>!q.used)
    for(const q of old.reverse()){
      if(q.started&&!q.done)continue
      const type=q.key.split('/')[0]
      if(q.done&&spare[type]>0){spare[type]--;continue}
      if(type==='photo')q.value?.close()
      this.entries.delete(q.key)
    }
  }
  sheet(i,j,priority){
    const id=keyOf(i,j)
    const job=this.get('sheet/'+id,()=>readSheet(i,j),priority)
    const s=job.value
    if(!s)return
    if(!s.complete){
      const check=this.get('checks/'+id,()=>evidencePage(i,j),priority-.34)
      s.failed=!!check.error
      if(check.value){
        for(const f of s.buildings){
          f.evidence=check.value(f.raw)
          f.raw=null
        }
        s.complete=true
      }
    }
    return s
  }
  read(v,aerial,owner){
    this.queue=[]
    const pages=[],photos=[]
    for(const q of this.entries.values())q.used=false
    const index=this.get('texture',async()=>new Set((await readIndex('texture')).map(([i,j])=>keyOf(i,j))),-10)
    const wide=()=>this.get('guide',async()=>overview(await readIndex('guide')),-1).value
    let guide=this.entries.get('guide')?.value
    if(guide||!v.close||!aerial||index.error)guide=wide()
    if(v.close&&(guide||index.value)){
      // The owner of a large building can fall on the next sheet. Use the
      // same directional spill margins as Region.houses in the viewer.
      for(let i=Math.floor((v.left-164)/SPAN);i<=Math.floor((v.right+360)/SPAN);i++){
        for(let j=Math.floor((v.top-140)/SPAN);j<=Math.floor((v.bottom+140)/SPAN);j++){
          const id=keyOf(i,j)
          const x=i*SPAN,z=j*SPAN
          const visible=x<v.right&&x+SPAN>v.left&&z<v.bottom&&z+SPAN>v.top
          const high=index.value?.has(id)
          if(!high&&!guide)guide=wide()
          if(!high&&!guide?.known.has(id))continue
          const priority=Math.hypot(x+.5*SPAN-v.x,z+.5*SPAN-v.z)/SPAN
          if(aerial&&visible){
            const fine=high&&v.scale>=1.17
            const standard=()=>this.get('photo/'+id,()=>orthoPage(i,j),priority)
            let image=fine?this.get('photo/detail/'+id,()=>orthoPage(i,j,true),priority):standard()
            if(image.error&&fine)image=standard()
            if(image.value)photos.push({x,z,image:image.value})
          }
          const s=this.sheet(i,j,priority+(visible?.06:2))
          if(s)pages.push(s)
        }
      }
    }
    // A shared selection may be just off screen or at regional scale.
    // Never turn a URL parameter directly into a request.
    let pin
    if(owner&&(index.value||guide)&&/^-?\d{1,3}_-?\d{1,3}$/.test(owner)){
      const [i,j]=owner.split('_').map(Number)
      if(!index.value?.has(owner)&&!guide)guide=wide()
      if(index.value?.has(owner)||guide?.known.has(owner))pin=this.sheet(i,j,-1)
    }
    this.trim()
    this.queue.sort((a,b)=>a.rank-b.rank)
    this.pump()
    const used=[...this.entries.values()].filter(q=>q.used)
    return {pages,photos,guide,pin,loading:used.some(q=>!q.done),
      failed:used.some(q=>q.error&&!q.key.startsWith('photo/detail/'))}
  }
}
