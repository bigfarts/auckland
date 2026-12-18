import {computeWaves} from './wave-spectrum.js'
self.onmessage=()=>{
  const data=computeWaves()
  self.postMessage(data,[data.buffer])
  self.close()
}
