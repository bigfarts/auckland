// Shared by the worker’s instance records and the viewer’s meshes.
// Keep the growth geometry and all materials out of this dependency.
import {clamp} from './world.js'

export const gardenBedding=['hydrangea','hebe','salvia','lobelia','alyssum','cypress','strelitzia','griselinia']
export const gardenForms=new Set([...gardenBedding,'camellia','citrus','dragon','fescue','raupo','pukio','karamu','horoeka','astelia','nest','creeper','basalt','stone','kiokio','kawakawa','fern','mamaku','nikau','nikauYoung','palm','plume','fan','fanTall','fanCompact','ti','tiRosette','tiYoung','tiTall','lily','iris','flax','korari','toetoe','sedge','hedge','flowers','scrub','shrub','sideShrub','topiary','manawa','manawaTree'])
export const groundHugging=new Set([...gardenBedding,'fescue','raupo','pukio','kiokio','sedge','astelia','flax','korari','iris','lily','toetoe'])
export const leafyShrub=new Set(['creeper','shrub','sideShrub','hedge','flowers','scrub','topiary','manawa','manawaTree'])

// Median modelled/meshed diameter was 0.73–0.76 in these two street
// forms against ALTO 6.5. Apply a smaller correction to the shared
// models. Short verge trees and measured avenue forms keep their girths.
export const streetGirth=form=>form==='plane'||form==='lime'?.8:1

// Resolve the many folds of small herbs closer to the camera than
// high branches. The two profiles meet at a plant height of about 4.6 m.
export const treeScale=(height,quality)=>
  clamp(Math.min(.289+.097*height,.51+.049*height),.31,1.48)*[.57,1,1.24][quality]

// Connected swathes read as one silhouette well beyond the distance
// at which a single shrub or clump can be resolved.
export const bankRange=219
// AKV2 stores the height in quarter metres. A 4.875 m tree rounds up
// to 5 m and joins the long-range crowns, first visible at 273 m.
export const tallTreeHeight=5-.25/2

// The contact fan follows the four cardinal terrain samples and
// the four intervening corners, in the same order as the packet.
export const contactStride=16
export const sampleOffsets=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]
