// Read the one-metre raw survey, before any inferred or promoted trees.
// node scripts/auckland/site-peaks.mjs manifest.json peaks.json
import {readFileSync,writeFileSync} from 'node:fs'
import {basename} from 'node:path'
import {district} from '../../test/district.mjs'

const [input,output]=process.argv.slice(2)
if(!output)throw Error('Specify manifest JSON and output JSON')
const {world,area}=district()
const result={}
for(const {bounds:[x,z,e,s],path} of JSON.parse(readFileSync(input,'utf8'))){
  const cx=(x+e)/2,cz=(z+s)/2
  const radius=Math.max(e-x,s-z)/2
  area(cx,cz,radius+20)
  result[basename(path)]=[...world.trees(cx,cz,radius+8)]
    .filter(t=>t.x>=x&&t.z>=z&&t.x<e&&t.z<s&&t.h>=7&&t.h<=42&&t.rx>1.45&&t.rz>1.45)
    .map(t=>[t.x,t.z,Math.round(t.h*100)/100,t.rx,t.rz,t.kind,t.dx,t.dz,t.light,t.key])
}
writeFileSync(output,JSON.stringify(result))
console.log(Object.keys(result).length,'sheets,',Object.values(result).reduce((n,q)=>n+q.length,0),'peaks')
