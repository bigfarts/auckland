// node test/property-lines.mjs           local driveways, paths and spans
// node test/property-lines.mjs --all     every parcel packet and a dense
//                                       and perimeter block in each one
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {parcelSheets} from '../src/auckland/streetscape-lot-index.js'
import {lotLines,localEdge,freeIntervals} from '../src/auckland/streetscape-lot-lines.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {propertySpans,boundaries,frontageFences} from '../src/auckland/streetscape-fronts.js'
import {hedgerows} from '../src/auckland/streetscape-lots.js'
import {accessPaths,frontagePlan,vehicleAccess,vergeLanes,usableRoad} from '../src/auckland/streetscape-access.js'
import {sealDistance} from '../src/auckland/road-footprint.js'

const full=process.argv.includes('--all'),diag=process.argv.includes('--diag')
const {world,area}=district()
const count={sheets:0,guides:0,screens:0,inferred:0,measured:0,hedges:0,blocks:0,
  runs:0,checks:0,homes:0,walls:0,frontages:0,sideDrives:0,planted:0}
const failures={},examples={}
function issue(id,x,z){
  failures[id]=(failures[id]||0)+1
  const log=examples[id]??=[]
  if(log.length<(diag?15:2))log.push([+x.toFixed(2),+z.toFixed(2)])
}

// A path crossing the edge, a path passing parallel to it, and a
// driveway terminating at the fence all have different cut profiles.
{
  const e=localEdge(null,0,0,1,0)
  const f=freeIntervals(e,-12,14)
  f.avoid({ax:-1,az:-30,bx:-1,bz:27},1.5)
  f.avoid({ax:2,az:1,bx:7,bz:1},Math.sqrt(2))
  f.avoid({ax:12,az:6,bx:12,bz:.75},1.25)
  assert.deepEqual(f.result().map(row=>row.map(a=>+a.toFixed(6))),
    [[-12,-2.5],[.5,1],[8,11],[13,14]])
}
function packet(id){
  const data=readFileSync(new URL('../Auckland-data/parcels/'+id+'.js',import.meta.url),'utf8')
  const bytes=gunzipSync(Buffer.from(data.split('"')[3],'base64'))
  assert(bytes.length>=40&&bytes.length%10===0)
  const bins=new Uint16Array(400)
  const seen=new Set()
  for(let i=0;i<bytes.length;i+=10){
    const x=bytes.readInt16LE(i),z=bytes.readInt16LE(i+2)
    const u=bytes.readInt16LE(i+4),v=bytes.readInt16LE(i+6)
    const k=bytes[i+8],h=bytes[i+9]
    assert(x+u>=0&&x+u<48000&&z+v>=0&&z+v<48000,'packet owner '+id)
    const length=Math.hypot(u-x,v-z)
    assert(length>=22&&length<=(k===1?962:542),'span length '+id)
    assert(x<u||x===u&&z<v,'endpoint order '+id)
    const signature=bytes.readBigUInt64LE(i)
    if(seen.has(signature))issue('duplicate',x,z)
    seen.add(signature)
    if(k===1)count.guides++
    if(k===1&&h>>2)count.screens++
    if(k===2)count.inferred++
    if(k===3)count.measured++
    if(k>3)count.hedges++
    assert(k===1&&(h<=3||(h>>2)>=31&&(h>>2)<=57)||k===2&&h===0||
      k===3&&h>=86&&h<=164||k>=23&&k<=32&&h>=67&&h<=215)
    if(k!==1)bins[Math.floor((z+v)/2400)*20+Math.floor((x+u)/2400)]++
  }
  count.sheets++
  return bins
}
const path=r=>!(r.flags&6)&&(vehicleAccess(r)||[10,11,12,13,14,17].includes(r.k))
function probe(x,z,access,hedge,front=false){
  count.checks++
  if(sealDistance(world,x,z,1)<.095)issue(front?'front/kerb':hedge?'plant/kerb':'fence/kerb',x,z)
  const near=world.roadAt(x,z,.65,path)
  if(near&&near.d<near.road.half-.05)issue(front?'front/path':hedge?'plant/path':'fence/path',x,z)
  for(const a of access){
    if(nearSegment(x,z,a.ax,a.az,a.bx,a.bz)<a.half*a.half){
      issue(a.tagged?'tagged footway':front?'front/drive':hedge?'plant/drive':'fence/drive',x,z)
      break
    }
  }
}

function check(x,z,detail=false){
  count.blocks++
  area(x+30,z+30,223)
  const b=new District(world,x,z,60,0,1)
  const all=survey(b,31),access=accessPaths(b,15)
  const tagged=[]
  for(const r of world.segments(b.cx,b.cz,59))if(usableRoad(r)&&r.flags&768){
    for(const e of vergeLanes(r))tagged.push({...e,tagged:true})
  }
  const paths=access.concat(tagged)
  const lines=[...lotLines(world,b.cx,b.cz,30,1)]
  for(const e of lines)assert(b.covers(e.x,e.z))
  for(const {p,l,r} of propertySpans(b,all,access)){
    assert(r>l&&r-l<=p.length+.0001)
    count.runs++
    const n=Math.ceil((r-l)/1.31)
    for(let i=0;i<=n;i++){
      const t=l+(r-l)*i/n
      probe(p.x+p.tx*t,p.z+p.tz*t,paths,false)
    }
  }
  for(const {ax,az,bx,bz,depth,height} of hedgerows(b)){
    assert(height>.701&&depth>.577)
    count.planted++
    const n=Math.ceil(Math.hypot(bx-ax,bz-az)/1.36)
    for(let i=0;i<=n;i++)probe(ax+(bx-ax)*i/n,az+(bz-az)*i/n,paths,true)
  }
  const drives=access.filter(p=>p.drive).concat(tagged)
  for(const {ax,az,bx,bz,length} of frontageFences(b)){
    assert(length>.517)
    count.walls++
    const n=Math.ceil(length/1.275)
    for(let i=0;i<=n;i++)probe(ax+(bx-ax)*i/n,az+(bz-az)*i/n,drives,false,true)
  }
  for(const m of world.houses(b.cx,b.cz,30)){
    const edge=frontagePlan(b,m)
    if(!edge||m.r[6]===9)continue
    count.homes++
    const {drive,lot,rim}=edge
    if(!lot)continue
    count.frontages++
    assert(lot.left<0&&lot.right>0&&rim>0&&rim<edge.depth)
    if(drive?.side){
      count.sideDrives++
      if(drive.t-drive.half<lot.left||drive.t+drive.half>lot.right)issue('driveway',m.x,m.z)
    }
  }
  if(!detail)return
  boundaries(b,all)
  for(const mesh of b.batches.values()){
    for(const key of ['u','p','n','c'])assert(mesh[key].every(Number.isFinite))
  }
  // A flight tile should reuse an opaque building batch.
  const far=new District(world,x,z,60,2,1)
  far.batch('far')
  boundaries(far,all)
  if(far.batches.size>1)issue('extra flight draw',x,z)
}
const cases=['-1_2','-1_-6','1_3','-6_4','-8_3','4_5','7_2','-3_-4']
for(const id of full?parcelSheets:cases){
  if(!parcelSheets.has(id))continue
  const [i,j]=id.split('_').map(Number)
  const bins=packet(id)
  let middle=-1,edge=-1
  for(let k=0;k<400;k++){
    if(!bins[k])continue
    const a=k%20,b=Math.floor(k/20)
    if(!a||!b||a===19||b===19){
      if(edge<0||bins[k]>bins[edge])edge=k
    }else if(middle<0||bins[k]>bins[middle])middle=k
  }
  for(const k of [middle,edge])if(k>=0)check(i*1200+k%20*60,j*1200+Math.floor(k/20)*60,cases.includes(id))
}
for(const [x,z] of [[-235,2872],[-194,3114],[-716,3264],[-92,3051],[99.9,-6457.18],[-2814.4,-4476.3],
  [-227,-56],[-214,-98],[-12,-135],[2348,-7220],[1146,3463],[-10884,-3093],
  [-270,-40],[-236,-198],[41,-161],[15867,4223],[15917,4261]]){
  check(Math.floor(x/60)*60,Math.floor(z/60)*60,true)
}
// At Takapuna a parcel alignment crosses the cliff, intertidal basalt
// and sea. Omit its submerged end bay while keeping the next dry fence.
{
  area(2558,-8278)
  for(const level of [0,1]){
    function hasBay(tileZ,x,z){
      const b=new District(world,2520,tileZ,120,level,1)
      boundaries(b,survey(b,31))
      return b.obstacles.some(([u,v])=>Math.hypot(x-u,z-v)<.32)
    }
    assert(!hasBay(-8400,2560.45,-8283.2))
    assert(hasBay(-8280,2558.11,-8208.32))
  }
}
// At both edges of the Market Road overpass the source railing was
// projected onto the central median of SH1. Its midpoint alone passed
// the shoulder test. Validate the ends against the lower banked lanes.
{
  area(3194,2861,217)
  const b=new District(world,3150,2810,112,0,1)
  boundaries(b,survey(b,25))
  for(const [x,z,half,,angle] of b.obstacles){
    const n=Math.ceil(2*half/.385)
    for(let i=0;i<=n;i++){
      const d=(2*i/n-1)*half,a=x+d*Math.cos(angle),c=z-d*Math.sin(angle)
      if(world.motorways.obscures(a,c,b.ground(a,c),1.25,.23))issue('SH1',a,c)
    }
  }
}
console.log(JSON.stringify({count,failures,examples},null,diag?2:0))
assert(count.frontages>5&&count.runs>10&&count.hedges>11)
assert.deepEqual(failures,{})
