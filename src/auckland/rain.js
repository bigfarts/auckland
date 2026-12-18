import {rainCover} from './rain-cover.js'
import {rainCache} from './rain-surface.js'
import {precipitation} from './rain-drops.js'
import {vesselCover} from './rain-vessel.js'
import {paneWeather} from './rain-glass.js'
import {rainMaterials} from './rain-tags.js'
export {rainGLSL} from './rain-surface.js'
export {rainMaterials}

export function createRain(view,quality){
  const {weather,uniforms}=view
  const cover=rainCover(view,quality)
  const cache=rainCache(view,quality)
  Object.assign(uniforms,cover.uniforms,cache.uniforms)
  const vessels=vesselCover(view)
  const drops=precipitation(view,quality,{...cover.uniforms,...vessels.uniforms})
  paneWeather(weather,cover.uniforms,cache.uniforms)
  view.scene.traverse(object=>{
    if(object.material?.userData?.window)rainMaterials({weather,windscreen:object.material})
  })
  let fleet,trainGlass,harbour
  function update(force){
    const marine=view.region?.marina?.mat
    if(marine&&harbour!==marine){
      rainMaterials({weather,ferryGlass:marine.ferryGlass,pierGlass:marine.pierGlass})
      harbour=marine
    }
    const bins=view.region?.traffic?.bins
    if(bins&&bins!==fleet){
      for(const bin of bins)if(bin.glass)rainMaterials({weather,windscreen:bin.glass.material})
      fleet=bins
    }
    const panes=view.region?.trains?.fleet?.glass
    if(panes&&panes!==trainGlass){
      rainMaterials({weather,coachPane:panes})
      trainGlass=panes
    }
    const rain=weather.weatherMode.value>.5&&weather.rainLevel.value>.001
    const wet=weather.weatherMode.value>.5&&weather.wetness.value>.001
    vessels.update(rain||wet)
    if(rain||wet)cover.update(force)
    drops.update(rain)
  }
  return {update,afterScene:cache.capture}
}
