// Register only placements that the near and middle house meshes can
// support without losing an entrance, flight of steps or foot connection.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {district} from '../../test/district.mjs'
import {verify} from '../../test/entry-aperture-check.mjs'
import approaches from '../../src/auckland/architecture-entry-bays.js'

const {world,area}=district()
const path=process.argv[2]
const rows=JSON.parse(readFileSync(join(path,'proposed.json')))
const discover=process.argv.includes('--discover')
const review=discover?null:JSON.parse(readFileSync(new URL('./entry-review.json',import.meta.url)))
const keys=new Set(review?.map(a=>JSON.stringify(a)))
const input=discover?rows:rows.filter(q=>keys.has(JSON.stringify(
  [q.id,q.stamp,q.way,q.lane,q.index,Math.round(q.width*100),Math.round(q.t*100)])))
if(!discover&&input.length!==review.length)throw Error('Changed registration or evidence. Review the affected driveways.')
approaches.clear()
function record(q){
  const old=q.old?Math.round(q.old[5]*100)*1000+Math.round(q.old[4]*100):0
  return [q.stamp,q.way,q.lane,q.face,q.index,Math.round(q.t*100),Math.round(q.width*100),old]
}
for(const q of input)approaches.set(q.id,record(q))
const valid=[],reasons={},stats={}
for(const q of input){
  area(q.x,q.z,109)
  const why=verify(world,q)
  if(why)reasons[why]=(reasons[why]||0)+1
  else{
    valid.push(q)
    stats[q.change]=(stats[q.change]||0)+1
  }
}
valid.sort((a,b)=>a.id-b.id)
console.log({input:input.length,reasons,valid:valid.length,stats})
if(!discover&&valid.length!==input.length)throw Error('House geometry changed. Recheck the affected approaches.')
const data=valid.map(q=>'  '+JSON.stringify([q.id,record(q)])).join(',\n')
writeFileSync(join(path,'architecture-entry-bays.js'),
  '// From scripts/auckland/register-entry-bays.mjs. © OpenStreetMap contributors, LINZ and Auckland Council.\n'+
  '// ID → [structure stamp, way, lane stamp, old wall, opening wall, centre cm, width cm, former opening signature]\n'+
  'export default new Map([\n'+data+'\n])\n')
writeFileSync(join(path,'approved.json'),JSON.stringify(valid))
function short(v){return v&&v.slice(0,2).map(a=>Number(a.toFixed(3)))}
const audit=valid.map(q=>[q.id,q.change,...short([q.x,q.z]),...short([q.gx,q.gz]),q.dx,q.dz,
  short(q.old),short(q.door),q.foot,q.support,q.earlier,q.roofSupport,q.returns,q.edge])
writeFileSync(join(path,'entry-bay-references.json'),'[\n'+audit.map(q=>'  '+JSON.stringify(q)).join(',\n')+'\n]\n')
