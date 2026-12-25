// Supply current footprints intersecting tagged building envelopes. Keep
// adjacent parcels, custom shells and sheds as negative spatial controls.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet,bridgeClearances} from '../../src/auckland/archive.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {pathBounds,hash} from '../../src/auckland/world.js'
import {dwelling,housePeriod} from '../../src/auckland/architecture-front.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {corners} from '../../src/auckland/roofs.js'

function read(layer,key){
  const url=new URL('../../Auckland-data/'+layer+'/'+key+'.js',import.meta.url)
  if(existsSync(url))return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}
// The inspector can report a mapped finish even for a non-domestic shell.
const allShells=process.argv.includes('--all-shells')
const pages=new Map()
for(const q of JSON.parse(readFileSync(0,'utf8'))){
  const [w,a,b,c,d]=q
  for(let i=Math.floor((a-40)/1200);i<=Math.floor((c+40)/1200);i++)
    for(let j=Math.floor((b-40)/1200);j<=Math.floor((d+40)/1200);j++){
      const key=i+'_'+j
      if(!pages.has(key))pages.set(key,[])
      pages.get(key).push(q)
    }
}
for(const [key,boxes] of pages){
  const raw=read('sheets',key)
  if(!raw)continue
  const s=unpackSheet(raw,false,read('roofs',key))
  const ring=q=>corners(q,s).flatMap(([x,z])=>[Math.round((x-s.x)*10),Math.round((z-s.z)*10)])
  for(const r of s.b){
    const bounds=pathBounds(r[1],.1,s.x,s.z)
    const keys=boxes.filter(([,a,b,c,d])=>c>=bounds.a&&a<=bounds.c&&d>=bounds.b&&b<=bounds.d)
    if(!keys.length)continue
    const id=r[0],m={...bounds,id,r,s},p=appearanceFor(id)
    const {x,z}=m
    const eligible=dwelling(r)&&!r[10]?.length&&!r[11]?.length&&!bridgeClearances.has(id)&&
      !landmark(x,z,id)&&!measuredSides(m)
    const info=allShells?[id,structureStamp(r),r[6],s.i,s.j]:eligible?[id,structureStamp(r),r[6],r[7],p?.wall,p?.finish,
      Math.floor(x/60),Math.floor(z/60),(hash(x,z,id+91)&1023)%59,housePeriod(null,m)]:null
    process.stdout.write(JSON.stringify([keys.map(q=>q[0]),s.x,s.z,ring(r[1]),r[11]?.map(ring),info])+'\n')
  }
}
