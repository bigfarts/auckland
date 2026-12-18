import {bogie,pantograph} from './train-running.js'
import {emu} from './train-emu.js'
import {teHuia} from './train-huia.js'
import {traveller} from './train-people.js'

export const trainModels=['cab','trailer','rider','reader','bogie','collector',
  'driving','diesel','dieselBogie','coach','cafe']

export function railModel(type,lod){
  if(type==='bogie'||type==='dieselBogie')return bogie(lod,type==='dieselBogie')
  if(type==='collector')return pantograph(lod)
  if(type==='reader'||type==='rider')return traveller(lod,type==='reader')
  if(type==='cab'||type==='trailer')return emu(lod,type==='trailer')
  return teHuia(lod,type)
}

// Ignore submillimetre differences between JS math libraries. A changed
// vertex layout simply falls back to the analytic light until rebaked.
export function geometrySignature(g){
  let hash=2166136261
  const p=g.attributes.position.array
  for(let i=0;i<p.length;i++)hash=Math.imul(hash^Math.round(p[i]*1000),16777619)
  return hash>>>0
}
