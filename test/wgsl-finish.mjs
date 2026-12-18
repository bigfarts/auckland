import assert from 'node:assert/strict'
import {surfaces} from '../src/wgsl/surfaces/index.js'

// Inspect actual shared WGSL declarations across all quality, side and
// texture variants of an application finish.
export function finishSources(finish){
  const matches=Object.entries(surfaces)
    .filter(([name])=>name.includes('daylight '+finish))
  assert(matches.length,'No surface named '+finish)
  return matches.flatMap(([name,variants])=>Object.entries(variants).map(([variant,[v,f]])=>({
    name,variant,vertex:v.join('\n'),fragment:f.join('\n')
  })))
}
