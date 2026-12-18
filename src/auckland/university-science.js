// Symonds Street campus between Princes Street and Grafton Road. Each
// current building plan is owned by one record of the LINZ survey.
import {site,local} from './university-science-parts.js'
import {hiwa} from './university-science-310.js'
import {hallFloor,hallBlocked} from './university-science-hiwa-plan.js'
import {science301,block301} from './university-science-301.js'
import {science302,labFloor,labInside} from './university-science-302.js'

import {science303,lectureWing} from './university-science-303.js'
import {scienceSouth,westBlocked} from './university-science-303s.js'
import {plazaBlocked} from './university-science-plaza.js'
import {princesFloor} from './university-science-princes.js'
import {engineering,engineeringBlocked,theatreFloor} from './university-science-engineering.js'
import {steelMaterials} from './university-science-metal.js'
import {theatreMaterials} from './university-science-foyer.js'

const plans={
  3973026:engineering,
  3973028:hiwa,
  [-165254786273]:()=>{}, // Pre-redevelopment shed inside Hiwa
  3973030:science301,
  3973032:scienceSouth,
  3973034:lectureWing,
  3973036:science303,
  3973038:science302
}
export function scienceBuilding(b,m){
  const build=plans[m.id]
  if(!build)return false
  build(site(b))
  return true
}
export function scienceArcade(id,x,z,r=.218){
  if(!plans[id])return false
  return !scienceBlocked(x,z,r)
}

const nearby=(x,z)=>x>=1562&&x<=1854&&z>=-476&&z<=-250
export function scienceFloor(x,z,current){
  if(!nearby(x,z))return null
  const [u,v]=local(x,z)
  if(u< -95)return princesFloor(u,v)
  return u>=29?theatreFloor(u,v):v< -67?hallFloor(u,v):labFloor(u,v)
}

export function scienceBlocked(x,z,r=.218){
  if(!nearby(x,z))return false
  const [u,v]=local(x,z)
  if(u>=29-r)return engineeringBlocked(u,v,r)
  if(u< -50+r&&(westBlocked(u,v,r)||plazaBlocked(u,v,r)))return true
  if(v< -65)return hallBlocked(u,v,r)
  return labInside(u,v,r)||block301(u,v,r)
}

// Keep the measured street trees while excluding returns on the folded
// curtain, projecting roofs, bridges and the entrance aprons below them.
export function scienceGardenClear(x,z,r=0){
  if(x<1555-r||x>1860+r||z< -487-r||z> -233+r)return true
  const [u,v]=local(x,z)
  const under=(a,b,c,d)=>u>=a-r&&u<=c+r&&v>=b-r&&v<=d+r
  return !(under(-45.89,-43.32,1.5,15.66+.298*u)||
    under(-71.93,-61,.88,-42)||under(-50,-146.8,1.56,-70.04)||
    under(-117.53,-93.41,-52.67,-17.6)||under(-110.2,-23.9,-53.92,13.84+.28*u)||
    under(36,-195.53,62.36,-56.76)||under(61,-187.1,76.54,-79.44)||
    under(75.93,-158.7,105.14,-66.56)||under(83,-164.58,94.94,-62.22)||
    under(29.31,-82.66,48.41,-52.66)||under(45,-57.63,61.13,-40.6)||
    under(62,-56.81,102.93,-20.13)||under(66.56,-23.79,84,-3.12))
}

// Faculty façades share the city's occupied glazing and public sign atlas.
export function scienceMaterials(mat){
  theatreMaterials(mat)
  steelMaterials(mat)
}
