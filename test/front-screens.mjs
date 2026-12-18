// node test/front-screens.mjs [--all] [--diag]
// Validate front boundary height records independently of roof outlines.
// Probe both sides of corner blocks, including addresses where a fence
// owner and its secondary frontage are in different geometry batches.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {parcelSheets} from '../src/auckland/streetscape-lot-index.js'
import {accessPaths,usableRoad,vehicleAccess,vergeLanes} from '../src/auckland/streetscape-access.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {secondaryScreens} from '../src/auckland/streetscape-fronts.js'

const {world,area}=district()
const full=process.argv.includes('--all'),diag=process.argv.includes('--diag')
const counts={sheets:0,records:0,blocks:0,spans:0,metres:0,samples:0}
const failures={},examples={}
function fail(type,x,z){
  failures[type]=(failures[type]||0)+1
  const list=examples[type]??=[]
  if(list.length<(diag?12:1))list.push([+x.toFixed(3),+z.toFixed(3)])
}

function check(x,z,n){
  area(x,z,251)
  const b=new District(world,x-30,z-30,60,0,1)
  const all=survey(b,31)
  const access=accessPaths(b,29)
  const lanes=[]
  counts.blocks++
  const entries=[...lotLines(world,x,z,30,0)].filter(p=>p.height)
  assert.equal(entries.length,n)
  for(const p of entries)assert(p.height>1.21&&p.height<2.29&&p.join<4&&p.length>5)
  const spans=[...secondaryScreens(b,all,access)]
  if(!spans.length)return
  for(const road of world.segments(x,z,61)){
    if(road.flags&6)continue
    if(vehicleAccess(road)||[10,11,12,13,14,17].includes(road.k))lanes.push(road)
    if(road.flags&768&&usableRoad(road))lanes.push(...vergeLanes(road))
  }
  for(const {p,l,r} of spans){
    counts.spans++
    counts.metres+=r-l
    const steps=Math.ceil((r-l)/.693)
    for(let i=0;i<=steps;i++){
      counts.samples++
      const t=l+(r-l)*i/steps
      const a=p.x+t*p.tx,c=p.z+t*p.tz
      if(world.blocked(a,c,.083))fail('wall',a,c)
      if(sealDistance(world,a,c,.46)<.196)fail('seal',a,c)
      const near=q=>nearSegment(a,c,q.ax,q.az,q.bx,q.bz)<q.half**2
      if(lanes.some(near))fail('footway',a,c)
      if(access.some(near))fail('access',a,c)
      if(world.motorways.obscures(a,c,b.ground(a,c),1.26,.226))fail('motorway',a,c)
    }
  }
}

const samples=['-1_-1','-1_-3','-1_2','0_-3','1_3','-3_-8','7_2','13_3','6_9','-8_8']
for(const key of full?parcelSheets:samples){
  if(!parcelSheets.has(key))continue
  const raw=readFileSync(new URL('../Auckland-data/parcels/'+key+'.js',import.meta.url),'utf8')
  const buf=gunzipSync(Buffer.from(raw.split('"')[3],'base64'))
  const [a,c]=key.split('_').map(Number),bins=new Uint16Array(400)
  for(let i=0;i<buf.length;i+=10){
    if(buf[i+8]!==1||buf[i+9]<4)continue
    counts.records++
    const x=Math.floor((buf.readInt16LE(i)+buf.readInt16LE(i+4))/2400)
    const z=Math.floor((buf.readInt16LE(i+2)+buf.readInt16LE(i+6))/2400)
    bins[z*20+x]++
  }
  for(let k=0;k<400;k++)if(bins[k])check(a*1200+k%20*60+30,c*1200+Math.floor(k/20)*60+30,bins[k])
  counts.sheets++
  if(diag&&counts.sheets%200===0)console.log(counts.sheets,counts.records,counts.spans,failures)
}
counts.metres=Math.round(counts.metres)
console.log(JSON.stringify({counts,failures,examples}))
assert.deepEqual(failures,{})
assert(counts.records>35&&counts.spans>3)
