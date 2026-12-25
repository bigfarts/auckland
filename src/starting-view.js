export function requestedQuality(opts){
  const value=opts.get('q')
  return ['0','1','2'].includes(value)?+value:matchMedia('(pointer:coarse)').matches?0:1
}

// Only Pages starts the surfaces early. Retain progress until the main
// loader takes over. If the main graph wins the race, never start a second
// set of requests. Keep the sky out of the scene until the same handoff.
export function surfaceLoader(readMaterials){
  let opening,started=false
  function prepareMaterials(opts){
    if(started||opening)return
    const quality=requestedQuality(opts),relief=opts.get('relief')!=='0'
    const job=opening={quality,relief,count:0}
    job.ready=readMaterials(quality,n=>{
      job.count=n
      job.progress?.(n)
    },relief)
    job.ready.catch(()=>{}) // The normal load path reports a failure.
    return ()=>{if(opening===job)opening=null}
  }
  async function materials(scene,quality,progress,relief=true){
    started=true
    const job=opening
    opening=null
    const reuse=job&&job.quality===quality&&job.relief===relief
    if(reuse){
      job.progress=progress
      if(job.count)progress(job.count)
    }
    const {sky,mat}=await (reuse?job.ready:readMaterials(quality,progress,relief))
    scene.add(sky)
    return mat
  }
  return {prepareMaterials,materials}
}
