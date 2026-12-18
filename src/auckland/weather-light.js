import * as T from '../../vendor/three/three.module.js'
import {sunDir} from '../materials.js'

const fixedAxis=sunDir.clone()
const {clamp,smoothstep:ramp}=T.MathUtils
export function celestialLighting(view,sun,skyLight){
  const w=view.weather
  const spare=new T.Vector3()
  const daylight=sun.color.clone(),hemisphere=skyLight.color.clone(),ground=skyLight.groundColor.clone()
  const sunEnergy=sun.intensity,diffuse=skyLight.intensity
  let dynamic=false,lastUpdate=-1e6
  return function update(force){
    const active=w.weatherMode.value>.5
    const changed=active!==dynamic
    dynamic=active
    const flux=w.solarFlux.value,bounce=w.diffuseFlux.value
    if(!active){
      if(!changed)return false
      sunDir.copy(fixedAxis)
      sun.color.copy(daylight)
      sun.intensity=sunEnergy
      skyLight.color.copy(hemisphere)
      skyLight.groundColor.copy(ground)
      skyLight.intensity=diffuse
      flux.setScalar(1)
      bounce.setScalar(1)
      return true
    }
    const night=w.nightLevel.value
    const s=w.sunVector.value,moon=w.moonVector.value
    const moonlit=ramp(moon.y,.012,.31)*clamp(.5-.5*s.dot(moon),0,1)
    const cloud=ramp(w.cloudCover.value,.557,.988)
    const overcast=cloud*(.92+.08*w.rainLevel.value)
    const altitude=Math.asin(clamp(s.y,-1,1))*180/Math.PI
    // Kasten–Young optical air mass, referred to the source hemisphere.
    // The shortest wavelengths lose much more energy at a low sun angle.
    const m=1/(Math.max(0,s.y)+.50572*Math.pow(6.07995+Math.max(0,altitude),-1.6364))
    const mass=Math.max(-.3,m-1.09)
    const rim=ramp(altitude,-.4,1.46)
    // Inverse-square solar irradiance. Leave the lunar term and night
    // ambient as independent sources when the sun has set.
    const irradiance=w.solarScale.value**2
    const direct=(1-.96*overcast)*rim*irradiance
    const moonbeam=(.049+.286*moonlit)*night*(1-.78*overcast)
    flux.set(
      Math.exp(-.047*mass)*direct+moonbeam*.697,
      Math.exp(-.088*mass)*direct+moonbeam*.832,
      Math.exp(-.157*mass)*direct+moonbeam
    )
    const sky=(1+overcast*.713-night*.186+.18*rim*(1-ramp(s.y,.024,.281)))*(1+(irradiance-1)*(1-night))
    bounce.set(sky*(1-.074*cloud),sky*(1-.025*cloud),sky*(1+.048*cloud))
    skyLight.color.setRGB(hemisphere.r*bounce.x,hemisphere.g*bounce.y,hemisphere.b*bounce.z)
    skyLight.groundColor.setRGB(ground.r*bounce.x,ground.g*bounce.y,ground.b*bounce.z)
    sun.color.setRGB(daylight.r*flux.x,daylight.g*flux.y,daylight.b*flux.z)
    // At civil dusk control of the directional shadow maps transfers to
    // the moon. Keep the camera above the map while neither light is up.
    if(s.y>-.018)spare.copy(s)
    else if(moon.y>.036)spare.copy(moon)
    else spare.copy(fixedAxis)
    spare.y=Math.max(spare.y,.033)
    spare.normalize()
    const now=performance.now()
    if(changed||force||now-lastUpdate>=121&&spare.distanceToSquared(sunDir)>7e-7){
      const repaint=changed||spare.distanceToSquared(sunDir)>5e-10
      if(repaint){
        lastUpdate=now
        sunDir.copy(spare)
      }
      return repaint
    }
    return false
  }
}
