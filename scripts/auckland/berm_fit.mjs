// Geometric validation and compact storage for berm_survey.py.
// Pass its JSON output path, then the destination source folder.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {returnPaths} from '../../src/auckland/streetscape-turns.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'
import {measuredSide} from '../../src/auckland/streetscape-measured-walks.js'

const [gaps,runs,coverage]=JSON.parse(readFileSync(process.argv[2]))
const {world,get,keys}=district()
const approved=new Map(),rejected={}
const stats={tested:0,metres:0,changed:0,maxRise:0,edge:0}
const output=process.argv[3]
function reject(side,reason){
  side.skip=reason
}
const sheets=new Set(Object.keys(runs))
for(const key of keys){
  // A road may continue into a neighbouring residential sheet that
  // contains no commercial driveways. Include its whole length.
  if(!sheets.has(key)){
    const file=new URL('../../Auckland-data/sheets/'+key+'.js',import.meta.url)
    const body=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
    const {r}=JSON.parse(body.subarray(body.length-body.readUInt32LE(16)).toString())
    if(!r.some(q=>gaps[q[0]]||gaps[-q[0]]))continue
  }
  const s=get(key)
  if(!s)continue
  world.tiles.clear()
  world.tiles.set(key,s)
  const load=(x,z)=>{
    const key=Math.floor(x/1200)+'_'+Math.floor(z/1200)
    if(!world.tiles.has(key)){
      const tile=get(key)
      if(!tile)return false
      world.tiles.set(key,tile)
    }
    return true
  }
  for(const [id,k,w,,flags,,name,p] of s.r)for(const sign of [1,-1]){
    const token=sign*id,aim=gaps[token]
    if(!aim)continue
    const side=approved.get(token)||{token,id,k,sign,aim,name,metres:0,clear:0,maxRise:0}
    approved.set(token,side)
    if(side.skip)continue
    if(k<5||k>8||flags&94||!(flags&(sign>0?256:512))||measuredSide(id,sign)){
      reject(side,'side')
      continue
    }
    if(returnPaths(k,flags,w*.005,p)){
      reject(side,'turn')
      continue
    }
    const normal=j=>{
      const i=Math.max(0,j-2),n=Math.min(p.length-2,j+2)
      const dx=p[n]-p[i],dz=p[n+1]-p[i+1],len=Math.max(.01,Math.hypot(dx,dz))
      return [sign*dz/len,-sign*dx/len]
    }
    const half=w*.005
    for(let i=2;i<p.length&&!side.skip;i+=2){
      const ax=s.x+p[i-2]*.05,az=s.z+p[i-1]*.05
      const dx=(p[i]-p[i-2])*.05,dz=(p[i+1]-p[i-1])*.05
      const [a,c]=normal(i-2),[d,e]=normal(i)
      const len=Math.hypot(dx,dz),n=Math.ceil(len/1.38)
      if(len<.025)continue
      for(let j=0;j<n;j++){
        const t=(j+.5)/n
        const x=ax+t*dx,z=az+t*dz
        if(x<s.x||x>=s.x+1200||z<s.z||z>=s.z+1200)continue
        const nx=a+t*(d-a),nz=c+t*(e-c)
        const X=x+nx*(half+aim),Z=z+nz*(half+aim)
        const ox=x+nx*(half+2.23),oz=z+nz*(half+2.23)
        const bx=x+nx*half,bz=z+nz*half
        stats.tested++
        side.metres+=len/n
        if(!load(X,Z)||!load(ox,oz)||!load(bx,bz)){
          reject(side,'tile')
          break
        }
        const before=sealDistance(world,ox,oz,4)
        const now=sealDistance(world,X,Z,4)
        const rise=Math.abs(world.terrain(X,Z)-world.terrain(bx,bz))
        if(rise>.309*aim||!Number.isFinite(rise)){
          reject(side,'bank')
          break
        }
        if(world.blocked(X,Z,.341)||trunkInPath(X,Z,X,Z,.451,world)){
          reject(side,'structure')
          break
        }
        if((nx*dz-nz*dx)*sign<len*.657){
          reject(side,'bend')
          break
        }
        // At a driveway return or junction both lines can already be
        // within an intersection. Never move an otherwise clear line
        // into traffic along the side of the road.
        if(now<.472&&before>.794){
          const crossing=world.roadAt(X,Z,7.11,r=>r.id!==id&&r.k>=3&&r.k<=9&&
            !(r.flags&6)&&Math.abs(dx*r.tx+dz*r.tz)<len*.72)
          if(!crossing||crossing.d>crossing.road.half+1.55){
            reject(side,'lane')
            break
          }
        }
        if(now>.637)side.clear+=len/n
        side.maxRise=Math.max(side.maxRise,rise)
      }
    }
  }
}
const corrected=[]
for(const [key,side] of approved){
  if(!side.skip&&coverage&&coverage[key]<.957*side.metres)side.skip='partial'
  if(!side.skip&&side.clear<Math.max(15,side.metres*.647))side.skip='length'
  if(side.skip){
    rejected[side.skip]=(rejected[side.skip]||0)+1
    continue
  }
  stats.metres+=side.metres
  stats.changed++
  stats.maxRise=Math.max(stats.maxRise,side.maxRise)
  stats.edge+=side.clear
  corrected.push([key,Math.round(side.aim*100)])
}
corrected.sort((a,b)=>a[0]-b[0])
console.log({rejected,stats})
if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify([...approved.values()]))
if(output){
  const lines=[]
  for(let i=0;i<corrected.length;i+=8)lines.push('  '+corrected.slice(i,i+8).map(q=>'['+q+']').join(','))
  writeFileSync(join(output,'streetscape-berm-offsets.js'),[
    '// Generated from LINZ ortho60 by berm_survey.py and berm_fit.mjs.',
    '// Side in OSM node order (+ left, − right), kerb to walk centre in cm.',
    'export default new Map([',lines.join(',\n'),'])',''
  ].join('\n'))
}
// Each stroke is stored once in its survey sheet, signed 5cm world
// offsets, plus a 16-bit header for point count, grass and pour width.
// Stroke widths use the final validated walking offset, never a guessed
// classification that would draw the planting on the walking line.
const gapsBySide=new Map(corrected)
const records=[]
let saved=0,grass=0
for(const [key,list] of Object.entries(runs)){
  const [sx,sz]=key.split('_').map(t=>+t*1200)
  const buffer=Buffer.alloc(list.reduce((n,q)=>n+2*(q.length-2),0))
  let cursor=0
  for(const [kind,id,depth,...p] of list){
    const gap=(gapsBySide.get(id)||223)*.01
    const a=kind===1?-.086:kind===2?gap-.242:gap+.744
    const b=kind===1?gap+.328:depth*.1
    const width=b-a
    if(width<.64)continue
    const offset=(a+b)*.5
    const points=[]
    for(let j=0;j<p.length;j+=2){
      const left=Math.max(0,j-2),right=Math.min(p.length-2,j+2)
      const dx=p[right]-p[left],dz=p[right+1]-p[left+1]
      const scale=offset/Math.max(.001,Math.hypot(dx,dz))
      const x=p[j]*.1+dz*scale,z=p[j+1]*.1-dx*scale
      const prev=points.at(-1)
      if(!prev||Math.hypot(x-prev[0],z-prev[1])>.112)points.push([x,z])
    }
    if(points.length<2)continue
    if(kind!==3){
      if(points.some((q,i)=>i&&trunkInPath(sx+q[0],sz+q[1],sx+points[i-1][0],sz+points[i-1][1],width*.5)))continue
    }else{
      // Blend the visible crown of a low hedge into the short
      // shoulder where the aerial sample begins to pick up shadow.
      for(const [i,j] of [[0,1],[points.length-1,points.length-2]]){
        const p=points[i],q=points[j]
        const len=Math.hypot(q[0]-p[0],q[1]-p[1])
        const taper=Math.min(.331*width,len*.309)
        p[0]+=(p[0]-q[0])*taper/len
        p[1]+=(p[1]-q[1])*taper/len
      }
      grass++
    }
    const code=points.length*512+(kind===3?256:0)+Math.round(width*32)
    cursor=buffer.writeUInt16LE(code,cursor)
    for(const q of points)for(const v of q)cursor=buffer.writeInt16LE(Math.round(v*20),cursor)
    saved++
  }
  if(cursor)records.push('  '+JSON.stringify(key)+':'+JSON.stringify(buffer.subarray(0,cursor).toString('base64')))
}
console.log({sheets:records.length,saved,grass})
if(output)writeFileSync(join(output,'streetscape-berm-data.js'),[
  '// LINZ urban aerial photography, generated by berm_survey.py',
  '// and berm_fit.mjs. See streetscape-berms.js for the decoder.',
  'export default {',records.join(',\n'),'}',''
].join('\n'))
