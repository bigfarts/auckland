import {Archive,payload,toRegion,toVilla} from './archive.js'
import {Stream} from './stream.js'
import {locations} from './viewpoints.js'

export async function openSurvey(opts){
  const archive=new Archive()
  if(opts.has('dem'))archive.native=opts.get('dem')==='1'
  try{
    const [,bridges,freeways,transport,journeys]=await Promise.all([
      archive.index('guide').then(()=>archive.around(...startPose(opts).slice(0,2),510)),
      archive.index('bridges'),payload('freeways'),
      payload('transport').catch(()=>null),payload('journeys')
    ])
    Object.assign(archive,{bridges,freeways,transport,journeys,distant:payload('distant')})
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

export async function connect(view,catalogue,quality,archive,progress,opts){
  progress(40,'Building the first view…')
  const here=cameraFrom(opts,'here')
  let where=startPose(opts)
  const snap=here&&opts.has('snap')&&{x:here[0],z:here[1],number:opts.get('snap')==='address',street:opts.get('road')||''}
  const stream=new Stream(view,catalogue,quality,archive,await catalogue.vehicles,opts)
  if(snap)where=stream.world.spawn(snap.x,snap.z,snap.number,snap.street)
  await stream.populate(where[0],where[1],n=>progress(43+55*Math.min(n,1)))
  if(snap)where=stream.landing(where,snap)
  view.info.stream=stream.stats
  view.region=stream
  stream.locality=here?opts.get('locality')||'':''
  return [...toVilla(...where),...where.slice(4)]
}
