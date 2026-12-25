import {commuterData} from './auckland/commuters.js'
import {connect,openSurvey,startMeshers,startDistrict} from './auckland/walk.js'
import {cityMaterials} from './auckland/materials.js'
import {loadTreeForks} from './auckland/vegetation-callus.js'
import {homeFurnishings} from './auckland/architecture-interiors.js'
import {backend} from './webgpu/backend.js'
import {rendererFor} from './render.js'
import {materials} from './materials.js'
import {controls} from './control.js'

const opts=new URLSearchParams(location.search)
const mark=name=>{if(opts.has('debug'))performance.mark('walk/'+name)}
const canvas=document.getElementById('walk')
const quality=['0','1','2'].includes(opts.get('q'))?+opts.get('q'):matchMedia('(pointer:coarse)').matches?0:1
// The browser does not know how many source imports remain. Leave
// the track indeterminate until the first measured loading event.
let completed=0
function progress(n,text){
  if(text)document.getElementById('status').textContent=text
  const percent=Math.round(n)
  if(percent<=completed)return
  completed=percent
  const track=document.getElementById('track')
  track.removeAttribute('data-starting')
  track.firstElementChild.style.width=percent+'%'
  document.getElementById('percentage').textContent=percent+'%'
}
function interrupted(message,retry){
  window.dispatchEvent(new CustomEvent('walk-load-failure',{detail:{message,retry}}))
}
async function main(){
  mark('init')
  progress(0,'Loading the landscape…')
  const survey=openSurvey(opts,quality)
  const gpu=await backend(canvas,opts,quality)
  const view=rendererFor(canvas,quality,gpu)
  const meshers=startMeshers(quality)
  const opening=new AbortController()
  try{
    const district=survey.then(archive=>startDistrict(archive,quality,opts,meshers,opening.signal))
    await loadView(view,district)
  }finally{
    if(!view.region){
      opening.abort()
      for(const worker of meshers)worker?.terminate()
    }
  }
}
async function loadView(view,district){
  const [mat,vehicles,stream,furnishings]=await Promise.all([
    materials(view.scene,quality,n=>progress(Math.min(n,28)),opts.get('relief')!=='0'),
    commuterData(),district,homeFurnishings(),loadTreeForks()
  ])
  if(!stream){
    interrupted(location.protocol==='file:'?'Keep the Auckland-data folder beside Auckland.html.':'Unable to reach the survey. Check your connection.',true)
    return
  }
  mark('assets')
  mat.weather=view.weather
  mat.compact=true
  const catalogue=cityMaterials(mat,quality,furnishings)
  catalogue.vehicles=vehicles
  progress(34,'Preparing the streets…')
  view.startAtmosphere(opts)
  const start=await connect(view,catalogue,stream,progress,opts)
  if(view.compiling){
    mark('geometry')
    await view.compiling
    if(!view.gpu.stats.active)return
    mark('pipelines')
  }
  const control=controls(view,quality,start)
  mark('first')
  if(opts.has('debug')){
    window.go=control.arrive
    window.capture=control.capture
    window.view=view
    window.region=view.region
    window.pilot=control
    Object.defineProperty(window,'solids',{configurable:true,get:()=>
      Array.from(view.region.groups.values(),g=>g.solids||[]).flat()})
  }
}
main().catch(error=>{
  if(error.unavailable){
    interrupted(isSecureContext?'This walk needs WebGPU. Open it in a WebGPU-enabled browser with hardware acceleration turned on.':'WebGPU requires HTTPS or localhost. Open the secure version of the walk.',false)
  }else{
    console.error(error)
    interrupted('The walk could not start. Check your connection.',true)
  }
})
