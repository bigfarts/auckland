// Intersect the actual shutter approach with occupied wall and garden
// evidence. Validation counts do not participate in candidate selection.
import {readFileSync,writeFileSync} from 'node:fs'
import {closedCrossings} from './closed-drives.mjs'

function candidate(q){
  const [,,overlap,height,colour,relief]=q.measure
  const [n,green,paving,near,edge,,centre,quartile,level]=colour
  const [cells,standing,lawn,roof]=relief
  // Keep a known alternative lane only where it meets the door.
  if(q.lane){
    if(q.foot||q.centre>1.18||overlap<-.32||q.near<4.22||q.lane[2]>1.03)return
  }else if(!q.foot||overlap<.65||q.near<5.3)return
  return height>=.8&&n>=14&&green>=.88&&paving<=.08&&near>=.8&&edge>=0&&edge<=.22&&
    centre>=.16&&quartile>=.13&&level>=48&&cells>=3&&standing>=.5&&lawn>=.68&&roof>=.88
}
const [input,output,index,log]=process.argv.slice(2)
const offers=readFileSync(input,'utf8').trim().split('\n').map(JSON.parse).filter(candidate)
const byID=new Map(offers.map(q=>[q.id,q]))
const pages=new Map(),rows=new Map()
for(const q of offers){
  if(!pages.has(q.key))pages.set(q.key,[])
  pages.get(q.key).push(q.id)
  rows.set(q.id,q.lane?[q.stamp,...q.lane.slice(0,2)]:[q.stamp])
}
const pass=closedCrossings(pages,rows)
for(const [key,ids]of pages){
  const good=ids.filter(id=>pass.has(id))
  if(good.length)pages.set(key,good)
  else pages.delete(key)
}
const selected=[...pass.keys()].map(id=>byID.get(id))
const lines=selected.map(q=>'  ['+q.id+',['+rows.get(q.id)+']],')
writeFileSync(output,'// Observations from Auckland surveys and OpenStreetMap (ODbL 1.0).\n'+
  '// register-closed-drives.mjs. Owner, frontage stamp, optional retained lane and its stamp.\n'+
  'export default new Map([\n'+lines.join('\n')+'\n])\n')
writeFileSync(index,'{\n'+[...pages].map(([key,ids])=>'  "'+key+'":['+ids+']').join(',\n')+'\n}\n')
if(log)writeFileSync(log,JSON.stringify(selected.map(q=>({...q,...pass.get(q.id)}))))
const counters=[0,0,0,0,0]
for(const q of selected){
  const [,,,,,,[n,v,p],[h,b]]=q.measure
  for(const [i,val]of [n,n*v,n*p,h,h*b].entries())counters[i]+=Math.round(val)
}
console.log({offers:offers.length,selected:selected.length,sheets:pages.size,held:counters})
