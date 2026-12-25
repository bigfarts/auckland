// Ground-level returns and a smooth image are both required before
// challenging an inferred isolated panel. Use the active worker to
// validate each physical span and letterbox separately.
import {readFileSync,writeFileSync} from 'node:fs'
import {checkPanels} from './panel-check.mjs'

const [input,table,report]=process.argv.slice(2)
function candidate(q){
  if(!['timber','slat','steel','picket'].includes(q.k))return
  const [n,low,high,rise,count,total,light,contrast,delta,spread,shade]=q.measure
  return n>=5&&low>-.22&&high<.32&&rise<.36&&count>=2&&total>=8&&
    light>62&&contrast<.33&&delta<.37&&spread<.32&&shade>.57
}
const seen=new Set(),repeated=new Set()
const proposals=readFileSync(input,'utf8').trim().split('\n').map(JSON.parse).filter(candidate)
for(const {id}of proposals){
  if(seen.has(id))repeated.add(id)
  seen.add(id)
}
const evidence=JSON.parse(readFileSync(new URL('./panel-review.json',import.meta.url)))
const reviewed=new Map(evidence.map(item=>[item[0],item]))
const ready=[]
for(const q of proposals){
  if(!reviewed.has(q.id)||repeated.has(q.id))continue
  const [,stamp,,,,,,,,kind,post,,,green]=reviewed.get(q.id)
  if(q.stamp!==stamp||!['lawn','paved'].includes(kind)||green==null)continue
  if(post&&(kind==='lawn'?green<120:green>110))continue
  ready.push({...q,paved:kind==='paved'})
}
const rows=checkPanels(ready)
const lines=rows.map(q=>'  ['+q.id+',['+q.stamp+','+Number(q.paved)+']],')
writeFileSync(table,'// register-panel-gaps.mjs. Auckland surveys and OpenStreetMap, ODbL 1.0.\n'+
  '// Owner, short generated span signature and clear pavement bit.\n'+
  'export default new Map([\n'+lines.join('\n')+'\n])\n')
if(report)writeFileSync(report,JSON.stringify(rows))
console.log({proposals:proposals.length,reviewed:ready.length,owners:rows.length,post:rows.filter(q=>q.post).length})
