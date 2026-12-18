// Filter the turn_arrows.py stream against actual packed junctions,
// stop bars, lane axes, crossing geometry and clipped road boundaries.
import {readFileSync,writeFileSync} from 'node:fs'
import {District} from '../../src/auckland/batch.js'
import {district} from '../../test/district.mjs'
import {streetNodes} from '../../src/auckland/intersection.js'
import {approaches,lanesAcross,markings} from '../../src/auckland/streetscape-markings.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {measuredApproach} from '../../src/auckland/streetscape-control-survey.js'
import {turnCount,turnMask,turnPitch,turnProfile,turnShapes,separatorTail} from '../../src/auckland/streetscape-arrows.js'

const {sheet,keys,world}=district()
const source=JSON.parse(readFileSync(0,'utf8'))
const tile=(x,z)=>Math.floor(x/1200)+'_'+Math.floor(z/1200)
const cells=new Set(source.map(([,x,z])=>tile(x,z)))
const entries=new Map(source.map(([id,x,z,n,single,turns,span])=>[id,{x,z,n,single,turns,span}]))
const rows=[],summary={},report=[]

function crossingGap(p,x,z){
  const u=Math.abs((x-p.x)*p.tz-(z-p.z)*p.tx)
  const v=Math.abs((x-p.x)*p.tx+(z-p.z)*p.tz)
  return Math.max(u-p.half,v-p.width*.5-(p.kind==='zebra'?1.83:.063))
}
function busSpace(p,x,z){
  const u=(x-p.kerbX)*p.nx+(z-p.kerbZ)*p.nz
  const v=(x-p.kerbX)*p.tx+(z-p.kerbZ)*p.tz
  return u<=.15&&u>=-3.1&&v<=.25&&v>=-15.25
}
const cycle=r=>r.k===11&&!(r.flags&6)
function candidate(a,key){
  const {e,j,distance,length,axis}=a
  const id=e.reverse?-e.id:e.id,ref=entries.get(id)
  if(!ref||Math.hypot(ref.x-j.x,ref.z-j.z)>.081||measuredApproach(j,e))return 'other'
  if(length<=11.3||ref.span<distance+8.6||e.n!==ref.n||ref.single!==!!(e.flags&1))return 'extent'
  const road=lanesAcross(e.width,e.n,e.flags,e.name,e.id)
  const count=turnCount(ref.turns)
  const base=road.single?road.count:Math.max(1,road.count*.5)
  const lane=turnPitch(road,count)
  const extra=count!==base
  if(extra&&(road.single||count!==base+1||e.n!==2*count-1||
    length<15.1||ref.span<distance+15.1))return 'count'
  if(lane<2.8)return 'width'
  const inside=road.single?count*.5*lane:-road.median
  const mid=axis.at(distance+6.31)
  // The renderer combines multiple nearby OSM footway chords into a
  // single crossing tied to the controller. Use those actual locations.
  const b=new District(world,120*Math.floor(mid.x/120),120*Math.floor(mid.z/120),120,0,1)
  const {places,stops}=markings(b)
  let gap=2,setback=2,glyphs=0,combinations=0,conflict
  const clearance=(x,z)=>{
    gap=Math.min(gap,-sealDistance(world,x,z,2))
    for(const c of places)setback=Math.min(setback,crossingGap(c,x,z))
    if(stops.some(p=>busSpace(p,x,z)))conflict='bus'
    if(world.blocked(x,z,.225))conflict='structure'
    if(world.roadAt(x,z,.225,cycle))conflict='cycle'
  }
  const stop=axis.at(distance),right=road.single?road.left-.17:-road.median
  for(let u=-road.left+.17;u<=right+.14;u+=.14){
    const x=stop.x-Math.min(u,right)*stop.tz,z=stop.z+Math.min(u,right)*stop.tx
    for(const c of places)setback=Math.min(setback,crossingGap(c,x,z)-(e.flags&128?.162:.225))
  }
  // Use the actual rigid stencil. Test the ink outline at 20 cm or less,
  // and ensure it stays in its own lane around bends.
  for(let i=0;i<count;i++){
    const mask=turnMask(ref.turns,i),shape=turnShapes[mask]
    if(!mask)continue
    glyphs++
    if(mask&(mask-1))combinations++
    const centre=inside-(i+.5)*lane
    for(let k=0;k<shape.length;k++){
      const [x0,y0]=shape[k],[x1,y1]=shape[(k+1)%shape.length]
      const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/.2)
      for(let m=0;m<n;m++){
        const u=centre+x0+(x1-x0)*m/n,v=y0+(y1-y0)*m/n-2.24
        const x=mid.x-u*mid.tz-v*mid.tx,z=mid.z+u*mid.tx-v*mid.tz
        const p=axis.at(distance+6.31+v)
        const side=(z-p.z)*p.tx-(x-p.x)*p.tz
        if(Math.abs(side-centre)>lane*.5-.185)return 'curve'
        clearance(x,z)
      }
    }
  }
  if(extra&&!glyphs)return 'blank'
  // Every additional separator must fit from the bar to its full tail.
  if(extra)for(let i=1;i<count;i++)for(let k=0;k<=75;k++){
    const d=k*.2,p=axis.at(distance+d)
    const offset=i*lane+(separatorTail(road,count,lane,i)-i*lane)*Math.max(0,(d-10)/5)
    clearance(p.x-p.tz*(inside-offset),p.z+p.tx*(inside-offset))
  }
  if(gap<.33)return 'kerb'
  if(setback<.31)return 'crossing'
  if(conflict)return conflict
  rows.push([id,Math.round(j.x*10),Math.round(j.z*10),turnProfile(e),ref.turns])
  report.push({key,id,name:e.name,x:j.x,z:j.z,mid,inside,lane,count,extra,glyphs,combinations,gap,setback,code:ref.turns})
  return extra?'expanded':'matched'
}

const rank=s=>parseInt(s)*128+parseInt(s.split('_')[1])
for(const key of keys.filter(k=>cells.has(k)).sort((a,b)=>rank(a)-rank(b))){
  const b=sheet(key)
  const signals=[...streetNodes(b)].filter(j=>j.gate&&j.branch)
  for(const a of approaches([],signals)){
    const status=candidate(a,key)
    summary[status]=(summary[status]||0)+1
  }
}

rows.sort((a,b)=>a[0]-b[0])
if(!rows.length||rows.some(([id],i)=>i&&id===rows[i-1][0]))throw Error('Missing or duplicate turn data')
const out=[
  '// Generated by scripts/auckland/turn_arrows.py and turn-arrows.mjs.',
  '// OpenStreetMap contributors, ODbL. Negative ids follow the way backwards.',
  '// Signed id, endpoint in decimetres, road profile and directed lane masks.',
  'export const turnRows=new Int32Array(['
]
for(let i=0;i<rows.length;i+=4)out.push('  '+rows.slice(i,i+4).map(row=>row.join(',')).join(', ')+',')
out.push('])','')
writeFileSync(process.argv[2],out.join('\n'))
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(report))
console.error(summary,rows.length,'verified approaches')
