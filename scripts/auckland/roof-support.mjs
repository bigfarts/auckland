// Rebuild from exact historical positions. See roof-support.md.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {supports,supportedRanges} from '../../src/auckland/architecture-support-data.js'
import {plateStamp} from '../../src/auckland/architecture-plate-plan.js'
import {packRoofs} from './packed-roofs.mjs'
import {measureSheet} from './mesh-heights.mjs'
const read=(folder,key)=>gunzipSync(Buffer.from(
  readFileSync('Auckland-data/'+folder+'/'+key+'.js','utf8').split('"')[3],'base64'))

// Require a unique match across all three coordinates of every vertex.
// Store the same position hash as the worker's stale-page guard.
function locate(block,p,n){
  const count=block.readUInt32LE(0)
  if(!count)return
  const coords=block.subarray(8)
  let start=-1
  outer:for(let k=0;k+count<=n;k++){
    if(p[k]!==coords[0]||p[k+n]!==coords[count])continue
    for(let a=0;a<6;a++){
      if(!p.subarray(k+a*n,k+a*n+count).equals(coords.subarray(a*count,(a+1)*count)))continue outer
    }
    if(start!==-1)throw Error('Ambiguous skyline sequence')
    start=k
  }
  if(start>=0)return [start,count,shapeHash(p,n,start,count)]
}


function pair(first,count,digest,prior,next){
  if(next.length!==prior.length||!next.subarray(8+count*16).equals(prior.subarray(8+count*16)))return
  const y=new Map(),v=[]
  const word=(p,k,lane)=>p[8+count*lane+k]+((p[8+count*(lane+1)+k]<<24)>>16)
  for(let k=0;k<count;k++){
    for(const a of [0,1,4,5,6,7,8,9,10,11,12,13]){
      const offset=8+a*count+k
      if(next[offset]!==prior[offset])return
    }
    const old=word(prior,k,2),target=word(next,k,2)
    if(y.has(old)&&y.get(old)!==target)return
    y.set(old,target)
    if(word(prior,k,14)!==word(next,k,14))v.push(k,word(next,k,14))
  }
  const levels=[...y].filter(([a,b])=>a!==b).flat()
  if(levels.length)return [first,count,digest,levels,v]
}

const file=path=>readFileSync(path,'utf8').trim().split('\n').map(line=>JSON.parse(line))
const table=object=>'{\n'+Object.entries(object).map(([key,value])=>
  '  '+JSON.stringify(key)+':'+JSON.stringify(value)).join(',\n')+'\n}\n'
for(const tab of [supports,supportedRanges])for(const id in tab)delete tab[id]
const atlas=district()
if(process.argv[2]==='before'){
  for(const q of file(process.argv[3]))process.stdout.write(JSON.stringify(measureSheet(atlas,[q])[0])+'\n')
}else{
  const [, ,input,out,samples]=process.argv,plans={},pages={},rows=[]
  for(const q of file(input)){
    const s=atlas.get(q.key),r=s.b.find(row=>row[0]===q.id)
    if(plateStamp(r)!==q.hash)throw Error('Stale support '+q.id)
    const change=[q.hash,q.tier,q.seat,q.sizes,q.more]
    if(!q.direct){
      const raw=read('outlook',q.key)
      if(raw.toString('ascii',0,4)!=='AKV2')continue
      const offset=16+14*raw.readUInt32LE(8),n=raw.readUInt32LE(offset),len=raw.readUInt32LE(offset+4)
      const before=packRoofs(s.i,s.j,[r])
      const where=locate(before,raw.subarray(offset+8),n)
      if(!where){console.error('Missing range',q.id);continue}
      supports[q.id]=change
      const after=packRoofs(s.i,s.j,[r])
      delete supports[q.id]
      const links=pair(...where,before,after)
      if(!links){console.error('Changed topology',q.id);continue}
      const sheet=pages[q.key]??=[n,len]
      sheet.push(links)
    }
    plans[q.id]=change
    rows.push(JSON.stringify(q))
  }
  writeFileSync(out,'// See scripts/auckland/roof-support.md\nexport const supports='+table(plans)+
    'export const supportedRanges='+table(pages))
  writeFileSync(samples,rows.join('\n')+'\n')
}
