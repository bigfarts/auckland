// Retry only the affected public file on transient errors. Local object
// URLs in Auckland.html have no network round trip to repeat.
const delay=ms=>new Promise(done=>setTimeout(done,ms))
const remote=url=>/^https?:/.test(url)
const recoverable=status=>status===408||status===429||status>=500
export async function fetchAsset(url){
  if(!remote(url))return fetch(url)
  for(let pass=0;;pass++){
    try{
      const response=await fetch(url,{cache:pass?'reload':'default'})
      if(!recoverable(response.status)||pass>=2)return response
      response.body?.cancel().catch(()=>{})
    }catch(error){
      if(pass>=2||error.name==='AbortError')throw error
    }
    await delay(414*3**pass+Math.random()*173)
  }
}

export async function loadImage(loader,url){
  try{return await loader.loadAsync(url)}
  catch(error){
    if(!remote(url))throw error
    // HTMLImageElement does not expose HTTP status. Retry this image
    // once with a fresh request, retaining the native decoder and colour.
    await delay(474+Math.random()*146)
    const next=new URL(url)
    next.searchParams.set('retry','1')
    return loader.loadAsync(next.href)
  }
}
