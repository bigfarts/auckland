// Join disjoint regional fits by source identity. Conflicting calibrations
// must be resolved in the survey, before presentation or AKV2 registration.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const [out,keys,...dirs]=process.argv.slice(2)
if(!dirs.length)throw Error('Specify output JS, output sheet list, then regional fit directories')
const survey=new Map(),pages=new Map()
for(const dir of dirs){
  const {surveyFacets}=await import(pathToFileURL(resolve(dir,'src/auckland/architecture-roof-survey-data.js')))
  const region=JSON.parse(readFileSync(join(dir,'roof-fids.json')))
  for(const [k,ids] of Object.entries(region)){
    for(const id of ids){
      if(!surveyFacets[id])throw Error('Missing roof '+id)
      if(survey.has(id))throw Error('Duplicate fit '+id)
      survey.set(id,surveyFacets[id])
      if(!pages.has(k))pages.set(k,[])
      pages.get(k).push(id)
    }
  }
}
const numeric=(a,b)=>a-b
const rows=[...survey.keys()].sort(numeric).map(id=>'  "'+id+'":'+JSON.stringify(survey.get(id))+',')
writeFileSync(out,'// Derived from LINZ building outlines and Auckland elevation surveys, CC BY 4.0.\nexport const surveyFacets={\n'+rows.join('\n')+'\n}\n')
writeFileSync(keys,JSON.stringify(Object.fromEntries([...pages.keys()].sort().map(k=>[k,pages.get(k).sort(numeric)])))+'\n')
console.log('Joined',survey.size,'surveys over',pages.size,'sheets')
