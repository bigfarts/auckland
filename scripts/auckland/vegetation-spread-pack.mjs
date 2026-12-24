// Eight bytes per confirmed correction. An amended or rebaked canopy
// must still match the original stem, height and both source radii.
import {readFileSync} from 'node:fs'

const alto=process.argv.includes('--alto')
const groups=new Map(),rows=readFileSync(process.argv[2],'utf8').trim().split('\n').map(JSON.parse)
const totals=()=>Array.from({length:3},()=>[0,0,0,0])
const before=totals(),after=totals(),roads=new Set()
let count=0,gain=0,loss=0
for(const t of rows){
  const i=Math.floor(t.x/1200),j=Math.floor(t.z/1200)
  const x=Math.round((t.x-i*1200+24)*50)-1200,z=Math.round((t.z-j*1200+24)*50)-1200
  if(x<0||z<0||x>=60000||z>=60000)continue
  if(Math.floor(t.source[0]/1200)!==i||Math.floor(t.source[1]/1200)!==j)continue
  const shape=['road-verge','road-plane','road-lime'].indexOf(t.form)
  if(shape<0||!([.8,.9].includes(t.scale)||alto&&t.scale===.7))throw Error('Unexpected shape')
  // Leave the walking collision threshold and root contact intact.
  if(Math.min(t.rx,t.rz)*t.scale*[.081,.11,.104][shape]<=.2)continue
  const id=i+'_'+j
  if(!groups.has(id))groups.set(id,new Map())
  const key=x*65536+z
  const group=groups.get(id)
  if(group.has(key))throw Error('Overlapping stem')
  const record=Buffer.alloc(8)
  record.writeUInt32LE(key)
  record.writeUInt8(Math.round(t.h*4),4)
  record.writeUInt8(Math.round(t.rx*10),5)
  record.writeUInt8(Math.round(t.rz*10),6)
  record.writeUInt8(shape+(t.scale===.7?8:t.scale===.9?4:0),7)
  group.set(key,record)
  count++
  if(t.road)roads.add(t.road)
  if(t.prior[2][1]>t.next[2][1])gain++
  if(t.prior[2][1]<t.next[2][1])loss++
  for(let m=0;m<3;m++)for(let k=0;k<4;k++){
    before[m][k]+=t.prior[m][k]
    after[m][k]+=t.next[m][k]
  }
}
console.error({count,roads:roads.size,pages:groups.size,before,after,gain,loss})
if(alto)console.log('// ALTO 6.5 (CC BY 4.0), Better Places Lab, University of Auckland. https://alto.org.nz/')
console.log('// LINZ Auckland 2024 DSM. Regenerate with vegetation-spread-pack.mjs.')
console.log(alto?'export const altoPages={':'export const spreadPages={')
for(const id of [...groups.keys()].sort()){
  const records=[...groups.get(id)].sort(([a],[b])=>a-b).map(([,b])=>b)
  console.log('  "'+id+'":"'+Buffer.concat(records).toString('base64')+'",')
}
console.log('}')
