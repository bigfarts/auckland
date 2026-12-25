import {Archive,payload,toRegion,toVilla} from './archive.js'
import {reliefRadius} from './horizon.js'
import {Stream} from './stream.js'
import {locations} from './viewpoints.js'
export {startMeshers} from './stream.js'

// Both maps enumerate the same survey sheets. The skyline is ~1/20
// the size of the full street atlas. Whichever is available first can
// start the street requests. Keep the original bytes for Outlook.
function coverage(archive,opts){
  if(opts.get('outlook')==='0')return archive.index('guide')
  archive.skyline=payload('skyline')
  const quick=archive.skyline.then(raw=>{
    if(archive.known)return
    const {cells}=JSON.parse(new TextDecoder().decode(raw))
    if(!Array.isArray(cells)||!cells.length||cells.some(k=>typeof k!=='string'||!/^-?\d+_-?\d+$/.test(k)))
      throw Error('Invalid Auckland skyline index')
    archive.known=new Set(cells)
  })
  return Promise.any([quick,archive.index('guide')])
}

export async function openSurvey(opts,quality=1){
  const archive=new Archive()
  if(opts.has('dem'))archive.native=opts.get('dem')==='1'
  // Start the outer terrain and harbour in parallel with the nearest
  // streets. On failure Stream and Marina retry these via the archive.
  const [x,z]=startPose(opts)
  const radius=reliefRadius(quality,opts)+108
  if(opts.get('marina')!=='0')archive.index('docks').catch(()=>{})
  try{
    const [,bridges,freeways,transport,journeys]=await Promise.all([
      coverage(archive,opts).then(()=>{
        const first=archive.around(x,z,510)
        // Queue the regional elevations after the immediate street,
        // alongside the motorway download. Horizon awaits the same
        // promise later and reports any error on the normal startup path.
        archive.distant=payload('distant')
        archive.distant.catch(()=>{})
        if(radius>510)archive.opening=archive.around(x,z,radius).then(()=>true,()=>false)
        return first
      }),
      archive.index('bridges'),payload('freeways'),
      payload('transport').catch(()=>null),payload('journeys')
    ])
    Object.assign(archive,{bridges,freeways,transport,journeys})
    return archive
  }catch(e){
    console.warn('Auckland survey unavailable',e)
    return null
  }
}

function cameraFrom(opts,key){
  const parts=opts.get(key)?.split(',')
  if(!parts||parts.length!==4&&(key!=='here'||parts.length!==6)||parts.some(v=>!v.trim()))return
  const pose=parts.map(Number)
  if(pose.every(Number.isFinite)&&Math.max(Math.abs(pose[0]),Math.abs(pose[1]))<180000)return pose
}
// Resolve the same arrival before the textures and before the first
// mesh request. This overlaps the initial survey transfer with the sky,
// surface materials and vehicle downloads, including for a shared link.
function startPose(opts){
  const here=cameraFrom(opts,'here')
  // Older shared links use the scene frame. All visits use the survey frame.
  const local=cameraFrom(opts,'pose')
  return here||(local?toRegion(...local):locations[Number(opts.get('at'))-1]||locations[0])
}

// Prepare the same worker queue while images are still decoding. An
// address lookup can change the starting block, so leave it to spawn().
// A failed outer survey still goes through the normal neighbourhood retry.
export function startDistrict(archive,quality,opts,meshers,signal){
  if(!archive||signal.aborted)return null
  const stream=new Stream(quality,archive,meshers)
  signal.addEventListener('abort',()=>archive.listeners.delete(stream.insert),{once:true})
  if(!opts.has('snap')){
    const [x,z]=startPose(opts)
    Promise.resolve(archive.opening??true).then(ready=>{
      if(ready&&!stream.view&&!signal.aborted)stream.prime(x,z,reliefRadius(quality,opts))
    }).catch(error=>{stream.failure=error})
  }
  return stream
}

export async function connect(view,catalogue,stream,progress,opts){
  progress(40,'Building the first view…')
  const here=cameraFrom(opts,'here')
  let where=startPose(opts)
  const snap=here&&opts.has('snap')&&{x:here[0],z:here[1],number:opts.get('snap')==='address',street:opts.get('road')||''}
  stream.attach(view,catalogue,opts)
  if(snap)where=stream.world.spawn(snap.x,snap.z,snap.number,snap.street)
  await stream.populate(where[0],where[1],n=>progress(43+55*Math.min(n,1)))
  if(snap)where=stream.landing(where,snap)
  view.info.stream=stream.stats
  view.region=stream
  stream.locality=here?opts.get('locality')||'':''
  const camera=[...toVilla(...where),...where.slice(4)]
  // A walking link can identify a surveyed lower deck. It never sets
  // eye height directly and cannot change an address jump or flight.
  const deck=opts.get('deck')?.trim()
  if(!snap&&here?.length===4&&deck&&Number.isFinite(+deck))camera.push(undefined,undefined,+deck)
  return camera
}
