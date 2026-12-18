import {platforms} from './station-index.js'
import {layout} from './station-layout.js'
import {azimuth,lynnPoint} from './streetscape-lynn.js'
import {platform} from './streetscape-lynn-levels.js'
import {druryMasts} from './station-drury-bays.js'

// Each record is [east, south, lamp elevation, height above platform,
// heading from south, optional strip length, indirect flag]. Match the
// positions as the fixtures, including the trench at New Lynn.
export const stationLights=platforms.flatMap(s=>layout(s).lights)
for(const mast of druryMasts())stationLights.push(...mast.heads)
for(let i=0;i<12;i++){
  const u=-125.965+i*9.594
  const floor=platform(u),v=(floor.n+floor.s)*.5
  const y=(platform(u-4.797).y+platform(u+4.797).y)*.5+3.216
  for(const side of [-1,1]){
    const [x,z]=lynnPoint(u+side*1.4825,v)
    stationLights.push([x,z,y,y-floor.y,azimuth+(side>0?Math.PI:0),2.965])
  }
}
