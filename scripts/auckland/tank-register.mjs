// Resolve the pre-fit walking record and its exact AKV2 vertex span.
// Reruns are independent of an already installed copy of the data page.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {pitchStamp} from '../../src/auckland/architecture-hips.js'
import {siloSurvey} from '../../src/auckland/architecture-silo-plan.js'
import {tankPages} from '../../src/auckland/architecture-tank-data.js'
import {tankRecord} from '../../src/auckland/architecture-tank-plan.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {surveyedEaves} from '../../src/auckland/architecture-eaves.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'
import {garageRow} from '../../src/auckland/architecture-garage-rows.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import bays from '../../src/auckland/architecture-driveway-data.js'
import added from '../../src/auckland/architecture-entry-bays.js'
import links from '../../src/auckland/architecture-lane-apron-data.js'
import {owner,archived} from './roof-halls-mesh.mjs'
import {packRoofs} from './packed-roofs.mjs'
import {previous} from './roof-spans.mjs'
import {outlookLayer} from './outlook-layer.mjs'

const [mode,work]=process.argv.slice(2)
const read=file=>JSON.parse(readFileSync(join(work,file)))
const save=(file,text)=>writeFileSync(join(work,file),text)
const atlas=district()
const pages={}
const sky=gunzipSync(Buffer.from(readFileSync('Auckland-data/skyline.js','utf8').split('"')[3],'base64'))
const direct=new Map(JSON.parse(sky).skyline.map(([i,j,q])=>[i+'_'+j,new Set(q.map(r=>r[0]))]))
for(const key in tankPages)delete tankPages[key]

function locate(block,p,n){
  const count=block.readUInt32LE(0)
  if(!count)return
  const d=block.subarray(8)
  let first=-1
  outer:for(let k=0;k+count<=n;k++){
    if(p[k]!==d[0]||p[k+n]!==d[count])continue
    for(let a=0;a<6;a++){
      if(!p.subarray(k+a*n,k+a*n+count).equals(d.subarray(a*count,(a+1)*count)))continue outer
    }
    if(first!==-1)return
    first=k
  }
  if(first>=0)return [first,count,shapeHash(p,n,first,count)]
}

function check(key,s,r){
  const crown=r[13]?.length===6&&Math.min(r[13][3],r[13][4])>=75
  const id=r[0],m=owner(s,r)
  if(id===3972880||direct.get(key)?.has(id)||siloSurvey(r)||landmark(m.x,m.z,id)||
    r[1].length<14||r[1].length>220||r[10]?.length||r[11]?.length||r[13]?.length&&!crown||r.length>14)return
  if(hasEntry(m)||serviceRole(id)||bays.has(id)||added.has(id)||links.has(id)||
    solarPage(s.x,s.z)?.has(id)||garageRow(r)||surveyedEaves(s,r)!==r)return
  const {a,b,c,d}=m
  if(Math.min(c-a,d-b)<Math.max(2.49,.769*Math.max(c-a,d-b)))return
  return {key,r,stamp:pitchStamp(r)}
}

if(mode==='inventory'||mode==='all'){
  const inventory={},all=mode==='all'
  const selection=all?[]:JSON.parse(readFileSync(new URL('./tank-references.json',import.meta.url)))
  const keys=all?atlas.keys:new Set(selection.map(row=>row[0]))
  const ids=new Set(selection.map(row=>row[1]))
  for(const key of keys){
    if(['0_-1','0_-2','12_11','1_-2'].includes(key))continue
    const s=atlas.get(key)
    for(const r of s.b){
      if(!all&&!ids.has(r[0]))continue
      const q=check(key,s,r)
      if(q)inventory[r[0]]=q
    }
  }
  if(!all)assert.equal(Object.keys(inventory).length,ids.size)
  save('inventory.json',JSON.stringify(inventory))
  console.log('eligible plans',Object.keys(inventory).length)
  process.exit(0)
}

const review=[]
for(const fit of read('tank-fits.json')){
  const {id,key,stamp,cm,fit:[power,family,tint],source}=fit
  const s=atlas.get(key),r=s.b.find(r=>r[0]===id)
  if(!r||check(key,s,r)?.stamp!==stamp){
    console.log('reserved',id)
    continue
  }
  const {i,j}=s,m=owner(s,r)
  const {p,n,size}=archived(key)
  const used=previous(i,j,p,n,size)
  if(used.some(q=>q.r?.[0]===id||q.parts?.some(t=>t[0]===id)))continue
  let span
  if(outlookLayer(m)==='town'){
    const copy=r.slice()
    if([1,2,9].includes(r[6]))copy[9]=[0x979895,0,r[6]===9?10:12]
    copy[15]=false
    span=locate(packRoofs(i,j,[copy]),p,n)
    if(!span||used.some(q=>span[0]<q.end&&span[0]+span[1]>q.first)){
      console.log('skyline missing or reserved',id)
      continue
    }
  }else if(outlookLayer(m)!=='small')continue
  const keep=cm[2]<360
  const flags=power+4*family+(keep?16:0)
  const row=[id,stamp,r[2],r[5],...cm,flags,tint,0,...span??[]]
  if(r[9])row[15]=r[9]
  if(fit.vents?.length)row[17]=fit.vents
  if(r[13]?.length)assert.equal(fit.vents.length,6)
  if(r[12]?.length||r[13]?.length)row[16]=pitchStamp(r.slice(0,12))
  const revised=tankRecord(row,r)
  row[11]=pitchStamp(revised)
  assert.notEqual(row[11],stamp)
  const page=pages[key]??=[n,size,[]]
  assert(!span||page[2].every(q=>q.length<13||span[0]>=q[12]+q[13]||span[0]+span[1]<=q[12]))
  page[2].push(row)
  review.push([key,id,...source])
}
const text='[\n'+review.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n]\n'
const note='// Generated by scripts/auckland/tank-register.mjs. Circular roof dimensions in cm.\n'
save('tank-references.json',text)
save('architecture-tank-data.js',note+'export const tankPages='+JSON.stringify(pages).replaceAll(']],"',']],\n"')+'\n')
if(mode!=='discover')assert.equal(text,readFileSync(new URL('./tank-references.json',import.meta.url),'utf8'))
console.log('tanks',review.length,'pages',Object.keys(pages).length)
