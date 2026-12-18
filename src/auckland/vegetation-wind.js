// One moving gust field for trunks, shoot tips, fronds and the sward.
// Root and branch coordinates are in world metres, so changing between
// instanced branch and individual leaf geometry does not restart a sway.
import * as T from '../../vendor/three/three.module.js'

const zero={value:0}
const still={value:new T.Vector2()}
export function treeWind(s,mat){
  const weather=mat.weather
  s.uniforms.groveWeather=weather?.weatherMode||zero
  s.uniforms.groveClock=weather?.weatherTime||zero
  s.uniforms.groveWind=weather?.windVector||still
  s.uniforms.groveFetch=weather?.windOffset||still
}
export {treeWind as lawnWind}
