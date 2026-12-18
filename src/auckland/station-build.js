import {southernExtension} from './station-drury.js'
import {campus} from './station-campus.js'
import {manukauStation} from './station-manukau.js'
import {hubBridges} from './station-hub-build.js'
import {strand} from './station-strand.js'
import {otahuhu} from './station-otahuhu.js'
import {panmure} from './station-panmure.js'
import {mainLineBridges} from './station-main-build.js'
import {accessBridges} from './station-crossing-build.js'
import {westernBridges} from './station-western-build.js'
import {southernBridges} from './station-southern-build.js'
import {nearbyPlatforms} from './station-index.js'
import {platformDeck} from './station-deck.js'
import {canopies} from './station-canopy.js'
import {furnishings} from './station-furniture.js'

import {stationInterior} from './station-chambers.js'
import {stationHalls} from './station-halls.js'
import {stationPassages} from './station-passages.js'
import {maungawhau} from './station-maungawhau.js'
import {lynnBoards} from './station-lynn.js'
import {heritage} from './station-heritage.js'
import {puhinui} from './station-puhinui.js'
import {newmarket} from './station-newmarket.js'
import {britomartEntrance} from './station-britomart.js'
import {cityEntries} from './station-city-entries.js'

import {stationLenses} from './night-lamps-station.js'

function stationStructures(b){
  stationPassages(b)
  southernBridges(b)
  westernBridges(b)
  accessBridges(b)
  mainLineBridges(b)
  panmure(b)
  otahuhu(b)
  strand(b)
  manukauStation(b)
  campus(b)
  hubBridges(b)
  southernExtension(b)
  lynnBoards(b)
  newmarket(b)
  puhinui(b)
  maungawhau(b)
  britomartEntrance(b)
  cityEntries(b)
}

export function stationMeshes(b){
  stationHalls(b)
  stationStructures(stationLenses(b))
  const radius=b.size*.5+22
  for(const s of nearbyPlatforms(b.cx,b.cz)){
    const [l,n,r,a]=s.bounds
    if(b.cx+radius<l||b.cx-radius>r||b.cz+radius<n||b.cz-radius>a)continue
    const group=s.enclosed?stationInterior(b,s.name):b
    group.at(s.x,0,s.z,s.yaw,()=>{
      platformDeck(group,s)
      heritage(group,s)
      canopies(group,s)
      furnishings(group,s)
    })
  }
}
