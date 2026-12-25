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

const {get,keys}=district()
const tiles=process.argv.slice(2)
const region=tiles[0]==='--priority'
const zones=['AY','AZ','BA','BB','BC']
const row=k=>String(1+k-50*Math.floor(k/50)).padStart(2,'0')

function plans(key,filter){
  const s=get(key)
  if(!s)return
  const panels=solarPage(s.x,s.z)
  for(const r of s.b){
    if(!r[12]?.length||r[8]===3||r[9]||r[10]?.length||r[11]?.length||
       r[13]?.length||r[14]?.length||!dwelling(r)||attachedCandidate(r)||!r[8])continue
    if(!r[12].some((k,i)=>i%5===1&&Math.abs(k)>=(region?80:45)&&r[12][i+1]>=(region?30:16)))continue
    const m={id:r[0],r,s,...pathBounds(r[1],.1,s.x,s.z)}
    const i=Math.floor(m.x/480),j=Math.floor((m.z+26400)/720)
    const x=i*480,z=j*720-26400
    if(m.a<x||m.b<z||m.c>x+480||m.d>z+720)continue
    const code=zones[2+Math.floor(j/50)]+String(32+Math.floor(i/50))
    const tile=code+'_'+row(j)+row(i)
    if(filter&&tile!==filter)continue
    const ring=corners(r[1],s)
    if(bandSurvey(r)||measuredRow(m)||setbackRecord(m,ring)||tierRecord(m,ring)||
       roofArrays(panels,r)||placement(r))continue
    console.log(JSON.stringify([tile,key,solarStamp(r),eaveDrop(r),r.slice(0,13)]))
  }
}

if(!tiles.length)for(const group of ['tiles','selected']){
  const inventory=new URL('./dormer-'+group+'.json',import.meta.url)
  tiles.push(...Object.keys(JSON.parse(readFileSync(inventory,'utf8'))))
}
if(region){
  for(const key of keys)plans(key)
}else for(const file of tiles){
  const [code,rc]=basename(file,'.laz').split('_')
  const group=zones.indexOf(code.slice(0,2))
  if(group<0||!/^[A-Z]{2}\d{2}$/.test(code)||!/^\d{4}$/.test(rc))throw Error('Expected e.g. BA31_4125.laz')
  const x=(+code.slice(2)-32)*24000+(+rc.slice(2)-1)*480
  const z=(group-2)*36000-26400+(+rc.slice(0,2)-1)*720
  for(let a=Math.floor(x/1200);a<=Math.floor((x+480)/1200);a++)
    for(let b=Math.floor(z/1200);b<=Math.floor((z+720)/1200);b++)plans(a+'_'+b,code+'_'+rc)
}
