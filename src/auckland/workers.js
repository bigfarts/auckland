// Standard module workers can run directly on any static web server.
export function LightingWorker(){
  return new Worker(new URL('./lighting-worker.js',import.meta.url),{type:'module'})
}
export function OutlookWorker(){
  return new Worker(new URL('./outlook-worker.js',import.meta.url),{type:'module'})
}
export function QuayWorker(){
  return new Worker(new URL('./quay-worker.js',import.meta.url),{type:'module'})
}
export function ReliefWorker(){
  return new Worker(new URL('./distance-worker.js',import.meta.url),{type:'module'})
}
function streetWorker(){
  return new Worker(new URL('./build-worker.js',import.meta.url),{type:'module'})
}
// One worker per document may begin native imports before the renderer
// is ready. It accepts no survey packets until the stream owns it.
let opening,started=false
export function prepareMesher(controller){
  if(started||opening||controller.signal.aborted)return controller.abort()
  const worker=streetWorker()
  opening={worker,controller}
  worker.onerror=event=>{event.preventDefault();controller.abort()}
  controller.signal.addEventListener('abort',()=>{
    if(opening?.worker!==worker)return
    opening=null
    worker.terminate()
  },{once:true})
}
export function SurveyWorker(){
  started=true
  if(!opening)return streetWorker()
  const {worker,controller}=opening
  opening=null
  worker.onerror=null
  controller.abort() // Detach the launch listeners after handoff.
  return worker
}
export function WaveWorker(){
  return new Worker(new URL('./wave-worker.js',import.meta.url),{type:'module'})
}
