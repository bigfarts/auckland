// Pages serves the viewer. The same checked-in survey files are larger
// than a Pages site, so get the requested files directly from this repo.
// Cross-origin responses are read only as data and never executed.
export function hosted(){
  return globalThis.location?.hostname==='bigfarts.github.io'&&location.pathname.startsWith('/auckland/')
}
const source='https://raw.githubusercontent.com/bigfarts/auckland/main/Auckland-data/'
// A single stalled raw file used to hold every neighbouring street
// and the distant scene for 28 seconds before the first retry. Bound
// time without progress, not the duration of a large, active transfer.
async function surveyText(response,arm){
  if(!response.body?.getReader)return response.text()
  const reader=response.body.getReader(),decoder=new TextDecoder()
  const chunks=[]
  try{
    for(;;){
      const {done,value}=await reader.read()
      if(done)break
      chunks.push(decoder.decode(value,{stream:true}))
      arm()
    }
    chunks.push(decoder.decode())
    return chunks.join('')
  }finally{reader.releaseLock()}
}

// Only the source viewer on Pages has a separate survey host. Wait for
// its small coverage index before opening at most two larger requests.
// A slow or unavailable host gets no speculative retry or extra fan-out.
let opening,packets
export function prepareSurvey(opts,optional){
  if(!hosted()||opening)return
  packets=optional
  if(navigator.connection?.saveData)return
  const controller=new AbortController()
  const group=opening={controller,pending:new Map(),started:false}
  const stop=()=>{
    if(opening===group)opening=null
    group.pending.clear()
    controller.abort()
  }
  const signal=controller.signal
  window.addEventListener('walk-load-failure',stop,{signal})
  window.addEventListener('pagehide',stop,{signal})
  function prime(path){
    const task=attempt(path,0,signal)
    group.pending.set(path,task)
    // Errors are handed to the regular reader, including its retry budget.
    task.catch(()=>{})
    return task
  }
  const skyline=opts.get('outlook')!=='0'
  prime(skyline?'skyline':'guide').then(()=>{
    if(group.started||opening!==group)return
    prime('freeways')
    if(skyline)prime('guide')
  },()=>{})
}

// Both early and ordinary survey reads use the same envelope checks,
// retry count, transfer progress timeout and credential policy.
async function attempt(path,index,signal){
  const prefix='globalThis.loadAuckland("'+path.split('/').at(-1)+'","'
  const controller=new AbortController()
  const wait=path.startsWith('footways/')?2950:[7950,14500,28000][index]
  const abort=()=>controller.abort()
  let timer
  const arm=()=>{
    clearTimeout(timer)
    timer=setTimeout(abort,wait)
  }
  signal?.throwIfAborted()
  signal?.addEventListener('abort',abort)
  arm()
  try{
    // Pages alone opts into the compact copies. The coverage request
    // normally gives their small reader time to arrive. Never wait on
    // an optional module for a slow connection or a subsequent retry.
    let packed
    if(!index&&packets&&/^(guide|freeways|iron)$/.test(path)){
      let limit
      try{
        const mod=await Promise.race([packets,new Promise(done=>{limit=setTimeout(done,225)})])
        packed=mod?.packet(path)
      }finally{clearTimeout(limit)}
      controller.signal.throwIfAborted()
    }
    const response=await fetch(source+(packed?.file||path+'.js'),{signal:controller.signal,
      cache:index?'reload':'default',credentials:'omit',referrerPolicy:'no-referrer'})
    if(!response.ok){
      response.body?.cancel().catch(()=>{})
      const error=Error('Survey response '+response.status+' for '+path)
      if(response.status===429){
        const after=response.headers?.get('Retry-After')
        error.retryAt=Number(after)?Date.now()+1000*Number(after):Date.parse(after)
      }
      throw error
    }
    arm()
    if(packed)return await packed.read(response,arm,controller.signal)
    const data=(await surveyText(response,arm)).trim()
    if(!data.startsWith(prefix)||!data.endsWith('");'))throw Error('Invalid Auckland data for '+path)
    return data.slice(prefix.length,-3)
  }finally{
    clearTimeout(timer)
    signal?.removeEventListener('abort',abort)
  }
}

export async function published(path){
  const group=opening
  // The first on-demand request takes over scheduling. Never start a
  // second load if the coverage check completes after this handoff.
  if(group)group.started=true
  const early=group?.pending.get(path)
  if(early){
    group.pending.delete(path)
    if(!group.pending.size)opening=null
  }
  const signal=early?group.controller.signal:null
  for(let i=0;;i++){
    try{
      return await (i===0&&early?early:attempt(path,i,signal))
    }catch(error){
      const after=(error.retryAt||0)-Date.now()
      if(i>=2||signal?.aborted||path.startsWith('footways/')||after>5000)throw error
      await new Promise(done=>setTimeout(done,Math.max(after,413*3**i+Math.random()*185)))
    }
  }
}
