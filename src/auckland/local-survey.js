// The dev server sends compressed bytes. A reset can happen after the
// headers arrive, so keep the response body in the same retry budget.
// The archive holds one shared promise per path for the entire operation.
export function readLocal(pending,path,url){
  let read=pending.get(path)
  if(!read){
    read={users:0,promise:localSurvey(url,path).finally(()=>pending.delete(path))}
    pending.set(path,read)
  }
  // Once the read completes the entry is closed to new subscribers.
  // A single consumer takes the original buffer. With N concurrent
  // consumers take just N-1 copies before any worker can transfer it.
  read.users++
  return read.promise.then(bytes=>--read.users?bytes.slice():bytes)
}

export async function localSurvey(url,path){
  const signal=globalThis.AbortSignal?.timeout?.(45000)
  for(let attempt=0;;attempt++){
    let delay=125*3**attempt
    try{
      const response=await fetch(url,{signal,cache:attempt?'reload':'default'})
      // Keep this within the retry block. Reading survey grids into
      // response Blobs exhausted Chrome's blob capacity after extended
      // travel. Use a transferable buffer, including for aerial imagery.
      if(response.ok)return new Uint8Array(await response.arrayBuffer())
      response.body?.cancel().catch(()=>{})
      const error=Error('Survey response '+response.status+' for '+path)
      if(![408,429,500,502,503,504].includes(response.status))throw error
      const after=response.headers?.get('Retry-After')
      if(after){
        const wait=/^\d+$/.test(after)?Number(after)*1000:Date.parse(after)-Date.now()
        if(wait>5000)throw error
        if(Number.isFinite(wait))delay=Math.max(delay,wait)
      }
      if(attempt>=2)throw error
    }catch(error){
      // Fetch and interrupted Body reads reject with TypeError. Invalid
      // survey data and missing local files are not transient network errors.
      if(!(error instanceof TypeError)||attempt>=2||signal?.aborted)throw error
    }
    if(signal?.aborted)throw signal.reason
    await new Promise(done=>setTimeout(done,delay+Math.random()*83))
    if(signal?.aborted)throw signal.reason
  }
}
