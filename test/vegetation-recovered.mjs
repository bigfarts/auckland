// node test/vegetation-recovered.mjs --all
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {forest} from '../src/auckland/outlook-build.js'
import {hash} from '../src/auckland/world.js'
import {crowns} from '../src/auckland/architecture-crowns.js'
import {missingCanopies} from '../src/auckland/vegetation-recovery.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {sidePath} from '../src/auckland/streetscape-verge.js'

const {world,area}=district()
const full=process.argv.includes('--all')
const focus=new Set([1986.02,19407.79,15500.5,13824.09,14194.99,8563.55,-442.6])
let checked=0,shifted=0
const errors=[]
for(const [x,z,h,rx,rz] of crowns){
  if(!full&&!focus.has(x))continue
  area(x,z,180)
  const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  const site=new PlantingSite(b,5)
  const key=hash(x,z,77671)
  const match=[...resolvedTrees(site,5)].filter(t=>t.key===key)
  const verify=(ok,issue)=>{if(!ok)errors.push([x,z,issue])}
  verify(match.length===1,'Missing or duplicate trunk')
  if(match.length!==1)continue
  const [t]=match
  const drift=Math.hypot(x-t.x,z-t.z)
  if(drift>.025)shifted++
  const stem=Math.max(t.rx,t.rz)*.055
  verify(drift<1.39&&t.h===h,'Survey extent')
  verify(t.rx<=rx+.001&&t.rz<=rz+.001,'Observed footprint')
  verify(!world.blocked(t.x,t.z,stem),'Wall')
  verify(sealDistance(world,t.x,t.z,2)>stem+.139,'Kerb')
  const path=world.roadAt(t.x,t.z,2,sidePath)
  verify(!path||path.d-path.road.half>stem+.039,'Sidewalk')

  const i=Math.floor(t.x/1200),j=Math.floor(t.z/1200)
  const file=new URL('../Auckland-data/outlook/'+i+'_'+j+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
  const count=view.getUint32(8,true)
  const {stem:packed}=forest(i,j,count,view)
  let n=0
  for(let k=0;k<packed.length;k+=4)if(Math.hypot(packed[k]-t.x,packed[k+2]-t.z)<.035){
    verify(Math.abs(packed[k+3]-t.h)<.14,'Far tree height')
    n++
  }
  verify(n===1,'Missing or duplicate regional tree')
  const extra=missingCanopies(i,j,count,view)
  const rebuilt=new DataView(new ArrayBuffer(16+14*(count+extra.length)))
  new Uint8Array(rebuilt.buffer).set(raw.subarray(0,16+14*count))
  extra.forEach((q,k)=>{
    const p=16+14*(count+k)
    rebuilt.setUint16(p,Math.round((q.x-1200*i+24)*50),true)
    rebuilt.setUint16(p+2,Math.round((q.z-1200*j+24)*50),true)
  })
  verify(!missingCanopies(i,j,count+extra.length,rebuilt).length,'Duplicate after repack')
  checked++
}
assert.deepEqual(errors,[])
assert.ok(checked>5)
console.log({checked,shifted})
