// Compare the finished road widths to separately surveyed OSM sidewalks.
// Usage: node scripts/auckland/walkways.mjs output.js [audit.json]
// This second pass runs *after* the aerial-width fit and leaves both the
// original roads and the surveyed walks in the archive unchanged.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {Region} from '../../src/auckland/world.js'
import {streetFootway} from '../../src/auckland/streetscape-walkway.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'

const {keys,world,get}=district()
const streets=new Map()
const raw=new Region()
const tag=(x,z)=>Math.floor(x/1200)+'_'+Math.floor(z/1200)
const r3=x=>+x.toFixed(3)
for(const key of keys){
  // Read the original flags, independent of any previous correction.
  const url=new URL('../../Auckland-data/sheets/'+key+'.js',import.meta.url)
  const bytes=gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
  const {r}=JSON.parse(bytes.subarray(bytes.length-bytes.readUInt32LE(16)).toString())
  if(!r.length)continue
  const [i,j]=key.split('_').map(Number)
  const x=i*1200,z=j*1200
  raw.tiles.clear()
  raw.tiles.set(key,{x,z,r})
  for(const [id,k,width,,flags,,name,p] of r){
    if(k<3||k>8||flags&94||!(flags&768))continue
    const half=width*.005
    // A directed section's left/right bit follows its original node
    // order in the metric (east, south) frame. Only the owner of each
    // sample records it. Sheet collars have duplicate road fragments.
    for(let n=2;n<p.length;n+=2){
      const dx=p[n]-p[n-2],dz=p[n+1]-p[n-1],length=Math.hypot(dx,dz)*.05
      if(length<.08)continue
      const count=Math.ceil(length/2.45),tx=dx*.05/length,tz=dz*.05/length
      for(let h=0;h<count;h++){
        const t=(h+.5)/count
        const u=x+(p[n-2]+dx*t)*.05,v=z+(p[n-1]+dz*t)*.05
        if(u<x||u>=x+1200||v<z||v>=z+1200)continue
        for(const sign of [1,-1]){
          const bit=sign>0?256:512
          if(!(flags&bit))continue
          const idSide=sign*id
          let side=streets.get(idSide)
          if(!side){
            side={id,name,flags,bit,length:0,overlap:0,tests:[]}
            streets.set(idSide,side)
          }
          const d=length/count
          side.length+=d
          const nx=sign*tz,nz=-sign*tx
          const ax=u+half*nx,az=v+half*nz
          let best=Infinity,hit
          for(const walk of raw.segments(u,v,0)){
            if(!streetFootway(walk)||Math.abs(walk.tx*tx+walk.tz*tz)<.897)continue
            const t=Math.min(walk.len,Math.max(0,(ax-walk.ax)*walk.tx+(az-walk.az)*walk.tz))
            const a=walk.ax+t*walk.tx,c=walk.az+t*walk.tz
            const depth=(a-ax)*nx+(c-az)*nz
            // Explicitly reject the opposite verge and grade-separated
            // routes, even on short or one-way carriageways.
            if(depth<.174||depth>6.89)continue
            const along=Math.abs((a-ax)*tx+(c-az)*tz)
            if(along>1.96)continue
            const cost=along*3+Math.abs(depth-2.23)
            if(cost>=best)continue
            hit={a,c,ax,az,u,v,tx,tz,d,depth,way:walk.id}
            best=cost
          }
          if(hit){
            side.overlap+=d
            side.tests.push(hit)
          }
        }
      }
    }
  }
}

const sufficient=s=>s.overlap>8.52&&s.overlap>=s.length*.835&&s.length-s.overlap<=11.2+s.length*.031
const bySheet=new Map()
for(const q of streets.values())if(sufficient(q))for(const p of q.tests){
  const key=tag(p.a,p.c)
  if(!bySheet.has(key))bySheet.set(key,[])
  bySheet.get(key).push([q,p])
}
const rejected={}
let tested=0
for(const [key,list] of bySheet){
  world.tiles.clear()
  const load=(x,z)=>{
    const key=tag(x,z)
    if(!world.tiles.has(key)){
      const sheet=get(key)
      if(sheet)world.tiles.set(key,sheet)
    }
    return world.tiles.has(key)
  }
  for(const [q,p] of list){
    const {a,c,ax,az,d,depth,tx,tz,u,v}=p
    tested++
    function reject(reason){
      rejected[reason]=(rejected[reason]||0)+1
      q.blocked=true
    }
    if(!load(a,c)||!load(ax,az)){reject('missing');continue}
    // Compare the retained terrain and actual carriageway mask. Do not
    // merge a second path on a different level or across a central island.
    const y=world.terrain(a,c),kerb=world.terrain(ax,az)
    p.grade=r3((y-kerb)/Math.max(depth,1))
    if(!Number.isFinite(p.grade)||Math.abs(y-kerb)>.43+.135*depth){reject('bank');continue}
    if(world.blocked(a,c,.25)){reject('structure');continue}
    const free=sealDistance(world,a,c,7)
    if(free<.11){reject('traffic');continue}
    if(free<depth-2.2){reject('median');continue}
    if((a-u)*tz-(c-v)*tx<0? q.bit!==512:q.bit!==256)throw Error('opposite verge')
  }
}
const approved=[...streets.values()].filter(q=>sufficient(q)&&!q.blocked).sort((a,b)=>a.id-b.id)
const ids=approved.map(q=>q.bit===256?q.id:-q.id)
let lo=Infinity,hi=0,maxGrade=0
for(const q of approved)for(const {depth,grade} of q.tests){
  lo=Math.min(lo,depth)
  hi=Math.max(hi,depth)
  maxGrade=Math.max(maxGrade,Math.abs(grade))
}
const length=key=>r3(approved.reduce((n,s)=>n+s[key],0))
console.log({streets:streets.size,checkedSheets:bySheet.size,samples:tested,rejected,
  minGap:r3(lo),maxGap:r3(hi),maxGrade,sides:ids.length,left:ids.filter(x=>x>0).length,
  metres:length('length'),matched:length('overlap')})
for(const id of [7634112,27009449])for(const sign of [1,-1]){
  const q=streets.get(id*sign)
  if(!q)continue
  console.log(q.id,q.name,q.bit,r3(q.length),r3(q.overlap),q.tests.length,sufficient(q)&&!q.blocked)
}
if(process.argv[2]){
  const rows=[]
  for(let i=0;i<ids.length;i+=10)rows.push('  '+ids.slice(i,i+10).join(','))
  writeFileSync(process.argv[2],[
    '// Generated by scripts/auckland/walkways.mjs. Positive IDs are left',
    '// sidewalks, negative IDs are right sidewalks, in OSM node order.',
    'const measured=new Set([',rows.join(',\n'),'])',
    'export const measuredSide=(id,sign)=>measured.has(sign*id)',
    'export function measuredWalks(roads){',
    '  for(const r of roads){',
    '    if(!(r[4]&768))continue',
    '    if(measured.has(r[0]))r[4]&=~256',
    '    if(measured.has(-r[0]))r[4]&=~512',
    '  }',
    '}',''
  ].join('\n'))
}
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(approved))
