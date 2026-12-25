// Store both original and new AKV2 lean components in twelfths of a metre.
import {readFileSync} from 'node:fs'
const areas=new Map(),streets=new Set()
const rows=readFileSync(process.argv[2],'utf8').trim().split('\n').map(JSON.parse)
for(const t of rows){
  const i=Math.floor(t.x/1200),j=Math.floor(t.z/1200),id=i+'_'+j
  const x=(t.x-i*1200)*50,z=(t.z-j*1200)*50,key=x*65536+z
  if(!areas.has(id))areas.set(id,new Map())
  const cells=areas.get(id)
  if(cells.has(key))throw Error('Duplicate stem on '+id)
  const record=Buffer.alloc(12)
  record.writeUInt32LE(key)
  record.set(t.old,4)
  record[10]=128+12*t.dx
  record[11]=128+12*t.dz
  cells.set(key,record)
  if(t.road)streets.add(t.road)
}
console.error(rows.length,'trees on',areas.size,'sheets near',streets.size,'named roads')
for(let j=0;j<3;j++){
  const sums=['before','after'].map(k=>rows.reduce((s,t)=>s.map((v,i)=>v+t[k][j][2][i]),[0,0,0,0,0]))
  console.error(j,sums)
}
console.log('// Auckland 2024 LiDAR via LINZ and ALTO 6.5. CC BY 4.0.')
console.log('// Better Places Lab, University of Auckland. https://alto.org.nz/')
console.log('export const leanPages={')
for(const id of [...areas.keys()].sort()){
  const entries=[...areas.get(id)].sort(([a],[b])=>a-b).map(([,b])=>b)
  console.log('  "'+id+'":"'+Buffer.concat(entries).toString('base64')+'",')
}
console.log('}')
