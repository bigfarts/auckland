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
export function SurveyWorker(){
  return new Worker(new URL('./build-worker.js',import.meta.url),{type:'module'})
}
export function WaveWorker(){
  return new Worker(new URL('./wave-worker.js',import.meta.url),{type:'module'})
}
