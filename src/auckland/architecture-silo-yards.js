// Auckland 2024–25 imagery, traced in metres relative to the laser sites.
// Keep a single area list for the local terrain and the far road texture.
// These are loading aprons, independent of parking stalls and aisle IDs.
import {siloSites,siloSurvey} from './architecture-silo-plan.js'

const yards={
  '11_16':[
    [1,[-14.5,39, -30.7,-13.6, -31,-19.8, -27.8,-24.7, -14.4,-29.2, -5.1,-33.5, 11.1,-35.1,
      27.1,-30.9, 26.9,-14.6, 16.1,1.3, 10.6,7.2, 20.5,29.3, 11.9,31.9, 2.1,33.9, -7.2,37.8, -10.4,37.7]]],
  '1_-2':[
    [1,[-14.8,-32.4, 8.9,-30.2, 19.2,-26.4, 28.6,-11.3, 30.6,-2.1, 25.4,15.2, 16.6,24.8,
      3.5,28.5, -8.5,26.3, -20.9,19.6, -26.7,12.2, -28.6,-.2, -21.3,-23.1]]],
  '8_14':[
    [1,[-22.9,36.8, -38.8,.7, -45.7,-16, -49.8,-29.4, -50.5,-48.7, -45,-51.1, -43.4,-47.4,
      -.3,-66, 5,-56.3, 11.3,-56.9, 40.9,-26.1, 49.6,-21.1, 56.8,-6.8, 58.8,2.9]],
    [-1,[34.3,-21, 36.9,-23, 41,-23, 43.2,-20.6, 42.8,-15.8, 39.9,-11, 37.8,-8.2,
      35.1,-8.5, 30.6,-10.6, 28.4,-13, 27.6,-16.1, 28.5,-20.9]]],
  '2_7':[
    [1,[-112,-49, 66,-49, 67,25, 56,26, 46,38, 31,46, -44,52, -98,52, -112,38]],
    [-1,[38,-29, 62,-31, 67,25, 54,27, 46,37, 31,45, 6,48, 13,42, 29,34, 31,14, 19,-7]],
    [-1,[-97,52, 5,48, 7,76, -97,84]]],
  '0_12':[
    [-1,[-85,-39, -64,-70, -5,-27, 10,-19, 35,-6, 44,11, 32,34, -6,13, -37,-8, -82,-29]]],
  '-4_-10':[
    [1,[-17,-18, 18,8, 14,19, -20,-7]]]
}

export function siloYards(s,sites){
  const key=s.i+'_'+s.j
  const page=siloSites[key]
  if(!page||!yards[key])return sites
  const id=page.rings[0][0],anchor=s.b.find(r=>r[0]===id)
  if(!siloSurvey(anchor))return sites
  const offsets=[page.origin[0]-s.x,page.origin[1]-s.z]
  return sites.concat(yards[key].map(([finish,path])=>{
    const ring=path.map((v,k)=>Math.round(10*(v+offsets[k%2])))
    ring.push(ring[0],ring[1])
    return [id,finish,ring,[]]
  }))
}
