import * as T from '../../vendor/three/three.module.js'
import {WaveWorker} from './workers.js'
import {n} from './wave-spectrum.js'
import {startE,startS,cosA,sinA} from './crossing.js'
import {toVilla,home} from './archive.js'

export function surfaceMotion(view,coast){
  const angle=home.angle+Math.atan2(sinA,cosA)
  const [x,z]=toVilla(startE,startS)
  const alignment={value:new T.Vector4(x,z,Math.cos(angle),Math.sin(angle))}
  const isChoppy={value:false},spectrum={value:null}
  const worker=new WaveWorker()
  if(coast)coast.worker=worker
  worker.onmessage=({data})=>{
    if(data.bed){
      if(coast?.complete(data))view.invalidate()
      return
    }
    const tex=new T.DataArrayTexture(data,n,n,data.length/(n*n*4))
    tex.generateMipmaps=true
    tex.minFilter=T.LinearMipmapLinearFilter
    tex.magFilter=T.LinearFilter
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.needsUpdate=true
    spectrum.value=tex
    isChoppy.value=true
    view.invalidate()
  }
  worker.postMessage(true)
  return {alignment,isChoppy,spectrum}
}
