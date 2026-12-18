// New 18-level UniLodge, 70 Lorne Street. The original survey contains
// the older excavation, a shell and two thin diagonal tiers. Fit the
// architect's published levels 0, 1 and 2 to the retained brick edge and
// the cadastral boundary. Floor heights above the new foyer are estimates
// from the west elevation, not a construction survey.
// https://www.ashtonmitchell.com/project/unilodge-auckland-central/
// https://architecturenow.co.nz/articles/student-rooming/
import {campbell,campbellPoint} from './architecture-campbell-plan.js'

const old=[1726,7835,1519,7374,1542,7323,1543,7280,1734,7261,1736,7298,
  1789,7294,1787,7251,1932,7242,1955,7448,1873,7456,1984,7731]
const base=[
  [0,0],[50.41,0],[50.41,4.26],[60.99,4.26],[60.99,6.99],[63.66,6.99],
  [63.66,15.42],[63.25,16.24],[53.53,27.75],[49.68,31.82],[41.98,39.4],
  [40.79,38.23],[39.6,34.81],[37.93,35.24],[37.53,34.18],[39.71,32.2],
  [36.28,28.08],[35.42,26.43],[10.2,24.24],[3.4,26.77],[-3.08,4.07]
]
const high=[
  [8.38,6.62],[13.42,6.62],[50.37,6.62],[54.1,6.62],[66.74,6.62],
  [66.74,11.79],[65.17,14.54],[42.12,39.69],[38.38,36.02],[37.92,34.45],
  [39.95,32.55],[36.35,29.34],[43.88,21.55],[40.74,18.34],
  [39.7,19.66],[38,18.34],[37.04,19.66],[35.28,18.34],[34.32,19.66],
  [32.59,18.34],[31.57,19.66],[29.74,18.34],[8.38,18.34]
]
const points=ring=>ring.map(([u,v])=>campbellPoint(u,v))
const quantise=ring=>ring.flatMap(([x,z])=>[Math.round((x-1200)*10),Math.round((z+1200)*10)])
export const podium=points(base)
export const tower=points(high)
export const legacyRoof=points([[0,0],[50.41,0],[50.41,7.21],[8.38,7.21],
  [8.38,25.46],[3.4,26.77],[-3.08,4.07]])
export const lowerShape=quantise(podium)
const upperShape=quantise(tower)
const matches=(path,mask)=>path.length===mask.length&&path.every((n,i)=>n===mask[i])
export function completedCampbell(r){
  return r[0]===campbell.id&&r[2]===194&&r[3]===143&&r[10]?.length===1&&
    r[10][0][0]===557&&matches(r[1],lowerShape)
}
export function replaceExcavation(r){
  if(r[0]!==campbell.id||r[2]!==228||r[3]!==34||r[10]?.length!==3||
    r[10][0][0]!==132||r[10][1][0]!==480||r[10][2][0]!==743||!matches(r[1],old))return r
  return [r[0],lowerShape.slice(),194,143,143,r[5],3,18,0,r[9],[[557,upperShape.slice()]],[]]
}
export const glTop=33.71,apex=75.1,brickTop=35.13
export const plant=points([[42.31,12.18],[49.13,12.18],[49.13,17.27],[42.31,17.27]])
