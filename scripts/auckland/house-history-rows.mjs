// Emit measured footprints without any generated period, material or house number.
// Re-run this when rebuilding against a different release of the walking survey.
import {readFileSync, existsSync, readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../../src/auckland/archive.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
import {planArea} from '../../src/auckland/architecture-epochs.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {corners} from '../../src/auckland/roofs.js'

const data=new URL('../../Auckland-data/',import.meta.url)
function read(folder,file){
  const p=new URL(folder+'/'+file,data)
  if(existsSync(p))return gunzipSync(Buffer.from(readFileSync(p,'utf8').split('"')[3],'base64'))
}
let total=0
for(const file of readdirSync(new URL('sheets/',data)).filter(n=>n.endsWith('.js')).sort()){
  const sheet=unpackSheet(read('sheets',file),false,read('roofs',file))
  const rows=[]
  for(const r of sheet.b){
    const [id,path,,wall,,,kind,n,form]=r
    if(id<=0||kind!==1||n>2||!n||form>2||wall<23||wall>76||r[11]?.length||r[10]?.length||!dwelling(r))continue
    const area=planArea(path)
    if(area<62||area>294)continue
    const known=appearanceFor(id)
    if(known?.finish||known?.wall!=null)continue
    if(tierRecord({s:sheet,r,id},corners(path,sheet)))continue
    rows.push([id,structureStamp(r),path])
  }
  rows.sort((a,b)=>a[0]-b[0])
  total+=rows.length
  if(rows.length)process.stdout.write(JSON.stringify([file.slice(0,-3),rows])+'\n')
}
console.error('Eligible dwelling outlines',total)
