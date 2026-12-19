import {archRecess} from './architecture-panes.wgsl.js'
import {canopyContact} from './canopy-contact.wgsl.js'
import {city} from './city.wgsl.js'
import {carContact, conductorShadow, trainContact, walkerContact} from './contact.wgsl.js'
import {cube, filter, integrate} from './environment.wgsl.js'
import {adapt, aperture, meter, meterByteAdapt} from './exposure.wgsl.js'
import {ferrySpray} from './ferry-spray.wgsl.js'
import {ferryWake} from './ferry-wake.wgsl.js'
import {forest} from './forest.wgsl.js'
import {fountainSpray} from './fountain.wgsl.js'
import {groves} from './groves.wgsl.js'
import {horizonGround, horizonRoads, horizonTowers} from './horizon.wgsl.js'
import {lampBulb, lampDistant, lampPool, lampRail, lampReflection, lampRoom, lampScatter, lampVehicle, lampWash} from './lamps.wgsl.js'
import {photoDevelop, photoDisplay, photoFocus} from './photograph.wgsl.js'
import {pond} from './pond.wgsl.js'
import {process} from './process.wgsl.js'
import {rainDrops} from './rain-drops.wgsl.js'
import {rainBasin, rainCache, rainGround} from './rain.wgsl.js'
import {history, prefilter, present, resolve} from './resolve.wgsl.js'
import {ridge} from './ridge.wgsl.js'
import {diode} from './signals.wgsl.js'
import {skyAir, skyClouds, skyDome, skyMultiple, skyShadow, skyTransmittance, stars} from './sky.wgsl.js'
import {ocean} from './water.wgsl.js'

// Pass options contain quality and feature switches set by the scene.
export const passes={
  'architecture/recess':archRecess,
  'conductor/cast':conductorShadow,
  'contact/receiver':carContact,
  'contact/walker':walkerContact,
  'environment/cube':cube,
  'environment/filter':filter,
  'environment/integrate':integrate,
  'exposure/adaptByte':meterByteAdapt,
  'exposure/adaptHalf':adapt,
  'exposure/read':meter,
  'ferry/spray':ferrySpray,
  'ferry/wake':ferryWake,
  'horizon/ground':horizonGround,
  'horizon/hills':horizonGround,
  'horizon/road':horizonRoads,
  'horizon/towers':horizonTowers,
  'lamps/train':lampRail,
  'night-lamps/bulb':lampBulb,
  'night-lamps/distance':lampDistant,
  'night-lamps/mirror':lampReflection,
  'night-lamps/pool':lampPool,
  'night-lamps/room':lampRoom,
  'night-lamps/scatter':lampScatter,
  'night-lamps/vehicle':lampVehicle,
  'night-lamps/wash':lampWash,
  'outlook/canopy':groves,
  'outlook/cast':groves,
  'outlook/town':city,
  'photograph/develop':(flags,display)=>display?photoDisplay(flags):photoDevelop(flags),
  'photograph/focus':photoFocus,
  'rain/basin':rainBasin,
  'rain/cache':rainCache,
  'rain/cover':rainGround,
  'rain/precipitation':rainDrops,
  'reflections/street':resolve,
  'resolve/post':process,
  'resolve/prefilter':prefilter,
  'resolve/present':present,
  'resolve/temporal':history,
  'sky/atmosphere':skyAir,
  'sky/clouds':skyClouds,
  'sky/glare':aperture,
  'sky/multiple':skyMultiple,
  'sky/shade':skyShadow,
  'sky/stars':stars,
  'sky/transmittance':skyTransmittance,
  'sky/weather':skyDome,
  'terrain/ridge':ridge,
  'traffic/signals':diode,
  'train/contact':trainContact,
  'vegetation/contact':canopyContact,
  'vegetation/local':forest,
  'vegetation/pond':pond,
  'vegetation/regional':forest,
  'vegetation/spray':fountainSpray,
  'water/coast':ocean,
}
