// Run after sidewalk_survey.py. The orthophoto supplies the candidates.
// Separately surveyed sidewalks remain untouched and act as a control.
// node scripts/auckland/sidewalk-fit.mjs /tmp/walks.json OUTPUT_DIRECTORY
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {unpackSheet} from '../../src/auckland/archive.js'
import {streetFootway} from '../../src/auckland/streetscape-walkway.js'
import {footwayOffset,vergeLanes} from '../../src/auckland/streetscape-verge.js'
import {walkSection} from '../../src/auckland/streetscape-sections.js'
import {returnPaths} from '../../src/auckland/streetscape-turns.js'
import commercial from '../../src/auckland/streetscape-berm-offsets.js'
import kerbWalks from '../../src/auckland/streetscape-kerb-walks.js'
import bermPaths from '../../src/auckland/streetscape-berm-paths.js'
import {surveyedOffsets} from '../../src/auckland/streetscape-widths.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {nearCut} from '../../src/auckland/streetscape-retaining.js'
import {trackNear} from '../../src/auckland/streetscape-track-grade.js'
import {nearSegment} from '../../src/auckland/world.js'

// The second pass on concrete behind a planted berm has 15 cm imagery
// and measured widths. It must not displace any existing surveyed side.
const outer=process.argv.includes('--berm')
const plan=process.argv.includes('--plan')
const published=new Map(bermPaths)
const existing=outer||plan?new Map([...commercial,...kerbWalks,...surveyedOffsets]):commercial
const candidates=JSON.parse(readFileSync(process.argv[2],'utf8'))
const {world}=district()
const pages=new Set(Object.values(candidates).flatMap(a=>a.keys))
const rows=new Map()
const original=2.23
const read=path=>gunzipSync(Buffer.from(readFileSync(path,'ascii').split('"')[3],'base64'))
const data=key=>new URL('../../Auckland-data/'+key+'.js',import.meta.url)

// Sample original heights. Subsequent regeneration must not depend
// on a previous correction, or on the order in which sheets arrived.
function prepare(key){
  let tile=world.tiles.get(key)
  if(tile)return tile
  const ground=data('earth/'+key)
  if(!existsSync(ground))return
  tile=unpackSheet(read(data('sheets/'+key)),false,null,read(ground))
  world.tiles.set(key,tile)
  return tile
}
const local=(x,z)=>prepare(Math.floor(x/1200)+'_'+Math.floor(z/1200))

// Keep the overlap of two synthetic walks at corners. Evaluate both
// against the neighbour's unmodified route, even when running the
// generator in a checkout with a prior edition of the result.
function neighbours(q,world,id,x,z,oldX,oldZ){
  for(const e of world.segments(x,z,9)){
    if(e.id===id||e.k<3||e.k>8||!(e.flags&768))continue
    for(const l of vergeLanes(e)){
      const sign=(l.ax-e.ax)*e.tz-(l.az-e.az)*e.tx>0?1:-1,token=sign*e.id
      const live=footwayOffset(e,sign)
      const base=e.k<5?1.27:(existing.get(token)??223)*.01
      const f=(e.half+base)/(e.half+live)
      const ax=e.ax+(l.ax-e.ax)*f,az=e.az+(l.az-e.az)*f
      const bx=e.bx+(l.bx-e.bx)*f,bz=e.bz+(l.bz-e.bz)*f
      const half=published.has(token)?.845:l.half
      const a=nearSegment(oldX,oldZ,ax,az,bx,bz)<(half+.739)**2
      const b=nearSegment(x,z,ax,az,bx,bz)<(half+(outer?q.width*.005-.115:.769))**2
      if(a||b)q.ends.set(token,(q.ends.get(token)||0)|(a?1:0)|(b?2:0))
    }
  }
}

function section(tile,r,sign,token,c){
  const {id,k,flags,name,half,len,ax,az,tx,tz,vertex}=r
  const p=r.r[7],a=Math.max(0,vertex-4),b=Math.min(p.length-2,vertex+2)
  const start=Math.hypot(p[vertex]-p[a],p[vertex+1]-p[a+1])
  const stop=Math.hypot(p[b]-p[vertex-2],p[b+1]-p[vertex-1])
  const q=rows.get(token)||{token,name,k,target:c.target,width:c.width,metres:0,clear:0,samples:0,
    mapped:0,priorError:0,fitError:0,peak:0,links:new Map(),ends:new Map(),sheets:new Set(c.keys),collar:new Set()}
  rows.set(token,q)
  if(flags&95||k<5||k>7||!(flags&(sign>0?256:512)))q.skip='reserved'
  if(existing.has(token)||walkSection(r,sign,original)||returnPaths(k,flags,half,p))q.skip='fitted'
  if(Math.min(start,stop)<.001){q.skip='corner';return}
  const xa=sign*(p[vertex+1]-p[a+1])/start,za=sign*(p[a]-p[vertex])/start
  const xb=sign*(p[b+1]-p[vertex-1])/stop,zb=sign*(p[vertex-2]-p[b])/stop
  const n=Math.ceil(len/(outer?.331:.813)),w=len/n
  const offset=half+q.target
  const dx=len*tx+(xb-xa)*offset,dz=len*tz+(zb-za)*offset
  const chord=Math.max(.001,Math.hypot(dx,dz))
  for(let j=0;j<n;j++){
    const t=(j+.5)/n,u=ax+len*t*tx,v=az+len*t*tz
    // A way can cross into a page where its tags or speed differ.
    // Never extrapolate the signed correction onto unsampled geometry.
    if((outer||plan)&&!c.keys.includes(Math.floor(u/1200)+'_'+Math.floor(v/1200)))q.skip='coverage'
    if(u<tile.x||u>=tile.x+1200||v<tile.z||v>=tile.z+1200)continue
    // The shoulder, neighbour query and slope stencil may lie across
    // a survey seam. Load them independently of other candidates.
    if(outer||plan){
      for(let i=Math.floor((u-24)/1200);i<=Math.floor((u+24)/1200);i++)
        for(let j=Math.floor((v-24)/1200);j<=Math.floor((v+24)/1200);j++)
          prepare(i+'_'+j)
    }
    const nx=xa+(xb-xa)*t,nz=za+(zb-za)*t
    const kerbX=u+half*nx,kerbZ=v+half*nz
    const x=kerbX+q.target*nx,z=kerbZ+q.target*nz
    const oldX=kerbX+original*nx,oldZ=kerbZ+original*nz
    q.metres+=w
    if(!local(x,z)||!local(oldX,oldZ)||!local(kerbX,kerbZ)){q.skip='collar';continue}
    const line=world.roadAt(kerbX+nx*2.35,kerbZ+nz*2.35,3.71,
      e=>streetFootway(e)&&Math.abs(tx*e.tx+tz*e.tz)>.94,true)
    if(line&&Math.abs((line.x-kerbX)*tx+(line.z-kerbZ)*tz)<1.22){
      const d=(line.x-kerbX)*nx+(line.z-kerbZ)*nz
      if(d>.13&&d<6.1){
        q.mapped+=w
        q.priorError+=Math.abs(d-original)*w
        q.fitError+=Math.abs(d-q.target)*w
      }
    }
    if(q.skip)continue
    if((nx*tz-nz*tx)*sign<.753){q.skip='corner';continue}
    const sd=sealDistance(world,x,z,5)
    if(sd>.77)q.clear+=w
    if(sd<.78&&sealDistance(world,oldX,oldZ,5)>.81){
      const crossing=world.roadAt(x,z,6.78,e=>e.id!==id&&e.k>=3&&e.k<=9&&
        !(e.flags&6)&&Math.abs(tx*e.tx+tz*e.tz)<.731)
      if(!crossing||crossing.d>crossing.road.half+1.141){q.skip='traffic';continue}
    }
    if(world.blocked(x,z,.69)){q.skip='building';continue}
    if(trunkInPath(x-tx*w*.5,z-tz*w*.5,x+tx*w*.5,z+tz*w*.5,.82,world)){q.skip='tree';continue}
    const y=world.terrain(x,z)
    if(trackNear(world,x,z,3.62)||world.bridges.at(x,z,y)||nearCut(world,x,z,1.19)){
      q.skip='clearance'
      continue
    }
    const cross=(a,b)=>Math.abs(world.terrain(a+nx*.69,b+nz*.69)-world.terrain(a-nx*.69,b-nz*.69))/1.38
    const slope=cross(x,z)
    if(outer){
      // Measure across the actual walking chord, which can be oblique
      // to the road. A shallow centre can sit beside a sharp grass bank.
      const a=q.width*.004
      const lip=t=>world.terrain(x+t*dz/chord,z-t*dx/chord)
      if(Math.abs(lip(a)-lip(-a))>=.346*a){q.skip='bank';continue}
    }
    if(slope>.182||slope>.106&&slope>cross(oldX,oldZ)+.055||
      Math.abs(world.terrain(kerbX,kerbZ)-y)>.21*q.target){q.skip='slope';continue}
    const rise=Math.abs(world.terrain(x+tx*.48,z+tz*.48)-world.terrain(x-tx*.48,z-tz*.48))
    if(rise>.217){q.skip='step';continue}
    q.peak=Math.max(q.peak,slope)
    q.samples++
    neighbours(q,world,id,x,z,oldX,oldZ)
    if(!j||j===n-1){
      for(const [u,v,dx,dz] of [[ax,az,xa,za],[r.bx,r.bz,xb,zb]]){
        neighbours(q,world,id,u+(half+q.target)*dx,v+(half+q.target)*dz,
          u+(half+original)*dx,v+(half+original)*dz)
      }
    }
    // Retain connections to mapped crossing branches, steps and paths.
    for(const e of world.segments(x,z,4)){
      if(e.k<11||e.k>14||e.flags&14)continue
      const id=e.id
      const link=e.half+.845
      const a=nearSegment(oldX,oldZ,e.ax,e.az,e.bx,e.bz)<(link-.23)**2
      const b=nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<(outer?e.half+q.width*.005-.056:link-.056)**2
      if(a||b)q.links.set(id,(q.links.get(id)||0)|(a?1:0)|(b?2:0))
    }
    for(const p of [q.target,original]){
      const X=kerbX+nx*p,Z=kerbZ+nz*p
      for(let i=Math.floor((X-45)/1200);i<=Math.floor((X+45)/1200);i++){
        for(let j=Math.floor((Z-45)/1200);j<=Math.floor((Z+45)/1200);j++){
          const key=i+'_'+j
          q.collar.add(key)
          if(X>=i*1200-3&&X<i*1200+1203&&Z>=j*1200-3&&Z<j*1200+1203)q.sheets.add(key)
        }
      }
    }
  }
}

for(const key of Array.from(pages).sort()){
  world.tiles.clear()
  const tile=prepare(key)
  if(!tile)continue
  const roads=[...world.segments(tile.x+600,tile.z+600,600)]
  for(const r of roads)for(const sign of [1,-1]){
    const token=sign*r.id,c=candidates[token]
    if(c&&(!(outer||plan)||c.keys.includes(key)))section(tile,r,sign,token,c)
  }
}
const approved=[],sheets=new Set(),control={ways:0,metres:0,before:0,after:0,worse:0}
for(const q of rows.values()){
  if(q.mapped>.8*q.metres){
    control.ways++
    control.metres+=q.mapped
    control.before+=q.priorError
    control.after+=q.fitError
    if(q.fitError>q.priorError)control.worse++
  }
  if(q.mapped>(outer?0:.06*q.metres))q.skip??='survey'
  if(q.metres<Math.max(candidates[q.token].length*.955,31))q.skip??='coverage'
  if(q.clear<.82*q.metres)q.skip??='junction'
  if([...q.links.values()].includes(1))q.skip??='link'
  if([...q.ends.values()].includes(1))q.skip??='corner join'
  if(q.skip)continue
  approved.push(q)
  for(const key of q.sheets)sheets.add(key)
}
approved.sort((a,b)=>a.token-b.token)
console.log('Independent mapped controls',control)
console.log('Measured walks',approved.length,approved.reduce((a,b)=>a+b.metres,0),'m',sheets.size,'sheets')
const keys=Array.from(sheets).sort().filter(k=>existsSync(data('sheets/'+k)))
const collar=Array.from(new Set(approved.flatMap(q=>[...q.collar]))).sort().filter(k=>existsSync(data('sheets/'+k)))
console.log('Relief --keys='+keys.join(','))
console.log('Placement sheets',collar.join(','))
const lines=[outer?'// LINZ Auckland urban orthophotos, 2024–25. Generated by berm_paths.py and sidewalk-fit.mjs.':
  '// LINZ Auckland urban orthophotos. Produced by sidewalk_survey.py and sidewalk-fit.mjs.',
  '// Kerb to walk centre in centimetres. Positive left, negative right in OSM node order.',
  ...(outer?['// The third field is the walking width in cm. Zero retains the standard width.']:[]),
  'export default [']
const records=approved.map(q=>'['+q.token+','+Math.round(q.target*100)+(outer?','+(q.width===169?0:q.width):'')+']')
for(let i=0;i<records.length;i+=7)lines.push('  '+records.slice(i,i+7).join(',')+(i+7<records.length?',':''))
lines.push(']',(outer?'export const bermSheets=':'export const kerbWalkSheets=')+JSON.stringify(keys),'')
if(!approved.length)throw new Error('No verified sidewalks. Check the Auckland urban ortho60 cache.')
mkdirSync(process.argv[3],{recursive:true})
if(!plan)writeFileSync(join(process.argv[3],outer?'streetscape-berm-paths.js':'streetscape-kerb-walks.js'),lines.join('\n'))
if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify({control,keys,collar,rows:[...rows.values()]},
  (k,v)=>v instanceof Map||v instanceof Set?Array.from(v):v))
