// Fit the surveyed tops to the same terrain used by the walk and the
// 60 m canopy bake. Refuse to publish an unreviewed scan or a new clash.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {PlantingSite} from '../../src/auckland/vegetation-sites.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {touchesFurniture} from '../../src/auckland/vegetation-furniture.js'

const [input,output]=process.argv.slice(2)
if(!input||!output)throw Error('Usage: node scripts/auckland/classified-crowns.mjs WORK.json WORK.js')
const reviewed=JSON.parse(readFileSync(new URL('./classified-crowns.json',import.meta.url)))
const measurements=JSON.parse(readFileSync(input))
assert.deepEqual(measurements.map(([x,z])=>[Math.floor(x),Math.floor(z)]),Object.values(reviewed).flat())
const {world,area}=district()
const cm=x=>+x.toFixed(2)
const rows=measurements.map(([x,z,top,rx,rz,ground])=>{
  area(x,z,180)
  const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  const site=new PlantingSite(b,5)
  const y=b.ground(x,z)
  assert(Math.abs(y-ground)<.30,'Ground discrepancy at '+[x,z])
  assert(site.clear(x,z,.35,.88)&&!site.paved(x,z)&&!touchesFurniture(site,x,z,.62)&&
    sealDistance(world,x,z,3)>.5,'Obstructed site at '+[x,z])
  return '  '+JSON.stringify([x,z,cm(top-y),rx,rz,cm(y)])+','
})
writeFileSync(output,'// Auckland 2024 classified LiDAR. NZTM offsets east and south, height,\n'+
  '// spread radii, NZVD at the checked root. See classified-crowns.md.\n'+
  'export const surveyCrowns=[\n'+rows.join('\n')+'\n]\n')
