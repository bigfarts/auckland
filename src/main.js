import {commuterData} from './auckland/commuters.js'
import {connect,openSurvey} from './auckland/walk.js'
import {cityMaterials} from './auckland/materials.js'
import {homeFurnishings} from './auckland/architecture-interiors.js'
import {rendererFor} from './render.js'
import {materials} from './materials.js'
import {controls} from './control.js'

const opts=new URLSearchParams(location.search)
const mark=name=>{if(opts.has('debug'))performance.mark('walk/'+name)}
const canvas=document.getElementById('walk')
const quality=['0','1','2'].includes(opts.get('q'))?+opts.get('q'):matchMedia('(pointer:coarse)').matches?0:1
function progress(n,text){
  document.querySelector('#track div').style.width=n+'%'
  document.getElementById('percentage').textContent=Math.round(n)+'%'
  if(text)document.getElementById('status').textContent=text
}
function interrupted(message,retry){
  window.dispatchEvent(new CustomEvent('walk-load-failure',{detail:{message,retry}}))
}
async function main(){
  mark('init')
  const survey=openSurvey(opts)
  const view=rendererFor(canvas,quality)
  const [mat,vehicles,archive,furnishings]=await Promise.all([
    materials(view.scene,quality,n=>progress(Math.min(n*1.87,54)),opts.get('relief')!=='0'),
    commuterData(),survey,homeFurnishings()
  ])
  if(!archive){
    interrupted(location.protocol==='file:'?'Keep the Auckland-data folder beside Auckland.html.':'Unable to reach the survey. Check your connection.',true)
    return
  }
  mark('assets')
  mat.weather=view.weather
  mat.compact=true
  const catalogue=cityMaterials(mat,quality,furnishings)
  catalogue.vehicles=vehicles
  progress(72,'Preparing the streets…')
  view.startAtmosphere(opts)
  const start=await connect(view,catalogue,quality,archive,progress,opts)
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
  console.error(error)
  const webgl=/WebGL|context lost/i.test(String(error))
  interrupted(webgl?'This walk needs a browser with WebGL 2 enabled.':'The walk could not start. Check your connection.',!webgl)
})
