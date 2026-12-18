import {computeWaves,n} from './wave-spectrum.js'
import {ShoreGrid,foamCells} from './water-shore-grid.js'

// The spectrum is integrated once. Reuse the same worker for the
// near-shore distance transform when the view crosses a local cell.
let coast
self.onmessage=({data})=>{
  if(data===true){
    const spectrum=computeWaves()
    const waves=new Uint8Array(spectrum.length+n*n*4)
    waves.set(spectrum)
    waves.set(foamCells(n),spectrum.length)
    self.postMessage(waves,[waves.buffer])
    return
  }
  const {x,z,bed,types,exposed}=data
  const pixels=(coast??=new ShoreGrid()).draw(data)
  const buffers=[bed.buffer,types.buffer]
  if(pixels)buffers.push(pixels.buffer)
  self.postMessage({x,z,bed,types,pixels,exposed,active:coast.active},buffers)
}
