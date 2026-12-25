// node scripts/auckland/dormer-sites.mjs [CACHE/*.laz] > sites.jsonl
import {readFileSync} from 'node:fs'
import {basename} from 'node:path'
import {district} from '../../test/district.mjs'
import {pathBounds} from '../../src/auckland/world.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
import {solarPage,roofArrays,solarStamp} from '../../src/auckland/architecture-solar.js'
import {measuredRow} from '../../src/auckland/architecture-row-pitch.js'
import {attachedCandidate} from '../../src/auckland/architecture-attached.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import {corners,eaveDrop} from '../../src/auckland/roofs.js'
import {placement} from '../../src/auckland/architecture-placement.js'

const {get}=district()
const tiles=process.argv.slice(2)
if(!tiles.length){
  const inventory=new URL('./dormer-tiles.json',import.meta.url)
  tiles.push(...Object.keys(JSON.parse(readFileSync(inventory,'utf8'))))
}
for(const file of tiles){
  const [code,rc]=basename(file,'.laz').split('_')
  const group=['AY','AZ','BA','BB','BC'].indexOf(code.slice(0,2))
  if(group<0||!/^[A-Z]{2}\d{2}$/.test(code)||!/^\d{4}$/.test(rc))throw Error('Expected e.g. BA31_4125.laz')
  const x=(+code.slice(2)-32)*24000+(+rc.slice(2)-1)*480
  const z=(group-2)*36000-26400+(+rc.slice(0,2)-1)*720
  for(let a=Math.floor(x/1200);a<=Math.floor((x+480)/1200);a++)
    for(let b=Math.floor(z/1200);b<=Math.floor((z+720)/1200);b++){
      const key=a+'_'+b,s=get(key)
      if(!s)continue
      const panels=solarPage(s.x,s.z)
      for(const r of s.b){
        if(!r[12]?.length||r[8]===3||r[9]||r[10]?.length||r[11]?.length||
           r[13]?.length||r[14]?.length||!dwelling(r)||attachedCandidate(r)||!r[8])continue
        const m={id:r[0],r,s,...pathBounds(r[1],.1,s.x,s.z)}
        if(m.a<x||m.b<z||m.c>x+480||m.d>z+720)continue
        if(!r[12].some((k,i)=>i%5===1&&Math.abs(k)>=45&&r[12][i+1]>=16))continue
        const ring=corners(r[1],s)
        if(bandSurvey(r)||measuredRow(m)||setbackRecord(m,ring)||tierRecord(m,ring)||
           roofArrays(panels,r)||placement(r))continue
        console.log(JSON.stringify([code+'_'+rc,key,solarStamp(r),eaveDrop(r),r.slice(0,13)]))
      }
    }
}
