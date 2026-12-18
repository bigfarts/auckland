// node scripts/auckland/architecture-basins.mjs WORK [--write] [--merge=prior.json ...]
// Emits a page-local basin index plus a correction ledger for the common
// historical geometry matcher. Keep new site edits separate for review.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {Region,within,pathBounds} from '../../src/auckland/world.js'
import {unpackSheet} from '../../src/auckland/archive.js'
import {nearBaths} from '../../src/auckland/architecture-public-baths-plan.js'

const work=process.argv[2]
const raw=name=>join(work,name+'.json')
const audit=JSON.parse(readFileSync(raw('pool-audit')))
const read=name=>{
  const path='Auckland-data/'+name+'.js'
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
const result={},changes={},checks=[],skip={}
const reject=reason=>{skip[reason]=(skip[reason]||0)+1}
const grade=(s,p)=>{
  const region=new Region(new Map([[s.i+'_'+s.j,s]]))
  const {x,z,a,b,c,d}=pathBounds(p,.1,s.x,s.z)
  const ground=[]
  for(let k=0;k<p.length;k+=2){
    const t=(k+2)%p.length
    const x0=s.x+p[k]*.1,z0=s.z+p[k+1]*.1
    const dx=.1*(p[t]-p[k]),dz=.1*(p[t+1]-p[k+1])
    const n=Math.ceil(Math.hypot(dx,dz)/.41)
    for(let i=0;i<n;i++)ground.push(region.terrain(x0+dx*i/n,z0+dz*i/n))
  }
  // The native terrain is piecewise linear with knots at metre centres.
  // Cover edges as well as interiors to avoid a dry corner through a plane.
  for(let u=Math.floor(a)+.5;u<c;u++)for(let v=Math.floor(b)+.5;v<d;v++){
    if(within(p,u-s.x,v-s.z,.1))ground.push(region.terrain(u,v))
  }
  ground.sort((a,b)=>a-b)
  const high=ground.at(-1)
  return {x,z,high,median:ground[ground.length>>1],low:ground[0]}
}
for(const [page,records] of Object.entries(audit)){
  const rawSheet=read('sheets/'+page)
  const source=JSON.parse(rawSheet.subarray(-rawSheet.readUInt32LE(16))).b
  const s=unpackSheet(rawSheet,false,read('roofs/'+page),read('earth/'+page)||read('grades/'+page))
  // A replay on the integrated application sees the old shells already
  // removed. Still verify their original footprint and fallback heights.
  const live=new Map(source.map(r=>[r[0],r]))
  for(const r of s.b)live.set(r[0],r)
  const used=new Set()
  for(const [way,index,stamp,area,rgb,blue,open,quantile,conflicts] of records){
    // A shallow basin in full sun can be nearly white in the compressed
    // ortho. Require a cyan bias and a completely open measured interior.
    const bright=rgb[1]>228&&rgb[2]>228&&Math.min(rgb[1],rgb[2])>rgb[0]+8&&open>.94
    if((blue<.52&&!bright)||open<.856||quantile[0]>7||quantile[1]>24){reject('roof or colour');continue}
    if(used.has(index)){reject('duplicate');continue}
    const path=s.a[index]?.[2]
    if(!path||path.length<6||path.length>88){reject('geometry');continue}
    const rm=[]
    let conflict=false
    for(const [id,old,newer,values,clean,q] of conflicts){
      const r=live.get(id)
      if(!r)continue
      // Only the fallback dimensions for an unmeasured low shell can be
      // retired. A real roof above a tagged pool is likely an indoor venue.
      if(old<.53||newer<.599||clean<.825||q[0]>7||
        r[3]!==32||r[4]!==50||r[5]||r[10]?.length||r[11]?.length||r[12]?.length||
        r[6]!==1&&r[6]!==7){
        conflict=true
        break
      }
      rm.push([id,r[1],null,null,[way,old,newer,blue,open,clean]])
    }
    if(conflict){reject('occupied');continue}
    const {x,z,high,median,low}=grade(s,path)
    if(nearBaths(x,z)){reject('mapped complex');continue}
    const y=Math.ceil((high+.183)*100)
    if(!Number.isFinite(y)||high-median>.51||high-low>1.13){reject('grade');continue}
    const tint=rgb[2]-rgb[1]>38?0:rgb[0]>170?1:rgb[1]>rgb[2]?2:3
    const ring=[index,stamp,y,tint]
    ;(result[page]??=[]).push(ring)
    if(rm.length)(changes[page]??=[]).push(...rm)
    used.add(index)
    checks.push({way,page,index,x,z,level:y*.01,high,median,low,area,blue,open,old:rm.map(r=>r[0])})
  }
}
const inputs=process.argv.filter(v=>v.startsWith('--merge=')).map(v=>JSON.parse(readFileSync(v.slice(8),'utf8')))
if(inputs.length){
  const merged={},seen=new Set()
  for(const pages of [...inputs,changes])for(const [key,rows] of Object.entries(pages)){
    for(const row of rows){
      if(seen.has(row[0]))throw Error('Conflicting source revisions '+row[0])
      seen.add(row[0])
      ;(merged[key]??=[]).push(row)
    }
  }
  writeFileSync(raw('combined'),JSON.stringify(merged)+'\n')
}
const out=['// Generated from surveyed outdoor basins by scripts/auckland/architecture-basins.mjs',
  '// Each entry is the sheet polygon index, original contour stamp, water level in cm, and tone.',
  'export const basinPages={']
for(const [k,v] of Object.entries(result))out.push('  '+JSON.stringify(k)+':'+JSON.stringify(v)+',')
out.push('}','')
const file=process.argv.includes('--write')?'src/auckland/architecture-basin-data.js':join(work,'architecture-basin-data.js')
writeFileSync(file,out.join('\n'))
writeFileSync(raw('pool-changes'),JSON.stringify(changes)+'\n')
writeFileSync(raw('pool-checks'),JSON.stringify(checks)+'\n')
console.log({pages:Object.keys(result).length,basins:checks.length,removed:Object.values(changes).flat().length,skip})
