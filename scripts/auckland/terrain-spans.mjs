// Measure only the unmeshed interval between two aligned bridge edges.
// Run against a cached LINZ height directory after updating bridges.js.
//   PYTHON=/path/to/python node scripts/auckland/terrain-spans.mjs /path/to/city --write
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {spanWays,spanPieces} from '../../src/auckland/terrain-span-geometry.js'

const {world}=district(),bridges=world.bridges
const ways=spanWays(bridges)
const alignments=new Map()
for(const road of ways.values()){
  // Rā Hihi has one full-width surface on the shared structural
  // alignment. The former ramps are retained for routing only.
  if(road.pakuranga)continue
  // A cycleway can sit between the carriageway and the footway.
  // Reconstruct the second interval independently, also covering
  // dedicated busways and the private access at Park Estate Road.
  const parallel=road.k>8
  if(parallel&&(road.ramp||road.estuary||road.gully||road.symonds||
    ![9,11,16].includes(road.k)&&road.id!==1385565929&&road.id!==602242007))continue
  for(const s of road.segments){
    const nearby=new Set()
    const x=Math.floor(s.x/60),z=Math.floor(s.z/60)
    for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
      for(const t of bridges.cells.get(i*32768+j)||[])nearby.add(t)
    }
    for(const t of nearby){
      const other=ways.get(t.route.id)
      if(!other||other.pakuranga||other.id===road.id||other.k>13)continue
      if(road.path&&other.id!==road.path)continue
      const dot=s.tx*t.tx+s.tz*t.tz
      if(parallel&&(other.ramp||other.estuary||other.k!==12&&!(road.k===16&&other.k===11)||
        Math.abs(dot)<.939||road.k===12&&other.id!==1385565940))continue
      const foot=other.k>9
      if(Math.abs(dot)<.87||!foot&&(!(road.flags&other.flags&1)||road.id>other.id))continue
      if(Math.abs(s.a.y+s.b.y-t.a.y-t.b.y)>3.1)continue
      const dx=t.x-s.x,dz=t.z-s.z
      const lateral=dx*s.tz-dz*s.tx
      const side=Math.sign(lateral)
      if(!parallel&&(!foot&&dot<0&&side!==-1||foot&&road.flags&1&&side!==1))continue
      if(Math.abs(dx*s.tx+dz*s.tz)>s.d*.5+t.d*.5+2.5)continue
      const gap=Math.abs(lateral)-road.half-other.half
      if(gap<-.35||gap>(parallel?2.35:9))continue
      const facing=dot<0?side:-side
      const key=[road.id,other.id,side,facing].join('_')
      if(!alignments.has(key))alignments.set(key,{ids:[road.id,other.id,side,facing],a:0,b:0,foot,parallel})
      const pair=alignments.get(key)
      pair.a+=s.tx-Math.sign(side*facing)*t.tx
      pair.b+=s.tz-Math.sign(side*facing)*t.tz
    }
  }
}

// A split way should use the same transverse seam at both sides of the
// node. Average the axis on all consecutive fragments of that span.
const parts=[]
const entries=[]
const groups=new Map()
for(const p of alignments.values()){
  for(const id of p.ids.slice(0,2)){
    const key=id+'/'+(p.parallel?'parallel':p.foot)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(p)
  }
}
for(const pair of alignments.values()){
  if(pair.seen)continue
  let dx=0,dz=0
  const group=new Set([pair])
  for(const p of group){
    p.seen=true
    const flip=p.a*pair.a+p.b*pair.b<0?-1:1
    dx+=p.a*flip
    dz+=p.b*flip
    for(const id of p.ids.slice(0,2))for(const q of groups.get(id+'/'+(p.parallel?'parallel':p.foot))){
      if(!q.seen)group.add(q)
    }
  }
  for(const p of group){
    const flip=p.a*dx+p.b*dz<0?-1:1
    const row=[...p.ids,Math.round(Math.atan2(dz*flip,dx*flip)*10000)]
    const strip=spanPieces(ways,row)
    if(!strip.length)continue
    const index=parts.length
    for(const seg of strip){
      const {p,q,tx,tz,nx,nz}=seg
      const point=(a,r,h)=>[a.u*tx+r*nx,a.u*tz+r*nz,h]
      parts.push([point(p,p.l,p.h),point(p,p.r,p.y),point(q,q.l,q.h),point(q,q.r,q.y)])
    }
    entries.push({row,foot:p.foot,parallel:p.parallel,name:ways.get(row[0]).name,strip,index})
  }
}

const path=fileURLToPath(new URL('terrain-spans.py',import.meta.url))
const root=process.argv.find((s,i)=>i>1&&!s.startsWith('--'))
if(!root)throw Error('Pass the cached LINZ source folder')
const proc=spawnSync(process.env.PYTHON||'python3',['-B',path,root],{
  input:JSON.stringify(parts),encoding:'utf8',maxBuffer:32*1024**2
})
if(proc.status!==0)throw Error(proc.stderr||proc.error)
const support=JSON.parse(proc.stdout)
if(support.length!==parts.length)throw Error('Incomplete deck survey')

// Reject a second candidate on the same side (e.g. a dedicated cycleway
// beyond a mapped pavement). The nearer actual path has first claim.
function obstructed({a,b,p,q,tx,tz,nx,nz}){
  const u=(p.u+q.u)*.5,v=(p.l+p.r+q.l+q.r)*.25,y=(p.y+p.h+q.y+q.h)*.25
  const x=tx*u+nx*v,z=tz*u+nz*v
  const group=bridges.cells.get(Math.floor(x/60)*32768+Math.floor(z/60))
  for(const s of group||[]){
    if(s.route===a.route||s.route===b.route||s.route.ramp)continue
    if(Math.abs(s.tx*tx+s.tz*tz)<.79||Math.abs(.5*(s.a.y+s.b.y)-y)>1.05)continue
    const dx=x-s.a.x,dz=z-s.a.z,d=dx*s.tx+dz*s.tz
    if(d<0||d>s.d)continue
    const gap=(p.w+q.w)*.25
    if(Math.abs(dx*s.tz-dz*s.tx)<s.route.half+gap-.09)return true
  }
  return false
}

// Survey differences below 1 m include parapets, signs and vehicles.
// Require support along the span, not merely at a filled abutment.
// Narrow gaps above water can be interpolated in the elevation raster.
// Keep the openings visible in the LINZ aerial at Hibiscus and Ormiston.
const open=new Set([474239542,66405568])
const painted=new Set(['Newton Road','Hillsborough Road','Market Road','Hobsonville Road','East Tāmaki Road','Maioro Street','Cavendish Drive','Wellesley Street East'])
const island=new Set(['Saint Lukes Road','Lincoln Road','Te Atatū Road','Northcote Road','Highbrook Drive','Redoubt Road'])
const barrier=new Set(['South Eastern Highway','Pakuranga Highway','Dominion Road','Ti Rakau Drive'])
let metres=0,pieces=0
const confirmed=[]
// The original road connections have first claim on both their edges.
// In particular, Northcote's mapped footway is inside the road surface.
const occupied=new Map()
entries.sort((a,b)=>Number(a.parallel)-Number(b.parallel))
for(const {row,foot,name,strip,index,parallel} of entries){
  if(!foot&&open.has(row[0]))continue
  let n=0,air=0,good=0,low=0,high=0,width=0,raised=0,blocks=0
  for(const [i,s] of strip.entries()){
    const [floor,median,clearance]=support[index+i]
    const d=s.q.u-s.p.u
    n+=d
    width+=(s.p.w+s.q.w)*.5*d
    if(clearance>.8)air+=d
    if(floor>-.91&&median<1.73)good+=d
    if(median< -1.28)low+=d
    if(median>2.23)high+=d
    if(median>.36)raised+=d
    if(obstructed(s)||parallel&&(occupied.get(s.a)?.has(s.side)||occupied.get(s.b)?.has(s.other)))blocks+=d
  }
  // A short link such as the turn on Market Road passes across a
  // continuous straight median. Keep that original through surface.
  const through=!foot&&row[2]===row[3]&&name&&name===ways.get(row[1]).name&&
    !((ways.get(row[0]).flags|ways.get(row[1]).flags)&16)
  if(n<.009||air<n*.12||good<n*.72||low>Math.min(n*.079,4)||high>n*.18||!through&&blocks>n*.18)continue
  // Ignore short approach fragments and separately moored wharf decks.
  if(parallel&&(n<18||width/n>2.19||air<n*.48||good<n*.77))continue
  const k=ways.get(row[0]).k
  const style=parallel?(k===16||k===12?5:k===9?3:4):
    foot?3:row[2]!==row[3]||painted.has(name)?0:barrier.has(name)?2:island.has(name)?1:
    width/n>1.12&&raised>n*.49?1:0
  if(!parallel)for(const s of strip)for(const [segment,sign] of [[s.a,s.side],[s.b,s.other]]){
    if(!occupied.has(segment))occupied.set(segment,new Set())
    occupied.get(segment).add(sign)
  }
  confirmed.push([...row,style])
  metres+=n
  pieces+=strip.length
}
confirmed.sort(([a,b],[c,d])=>a-c||b-d)
const lines=confirmed.map((entry,i)=>(i%3===0?'\n  ':'')+'['+entry.join(',')+']').join(',')
const text='// Generated by scripts/auckland/terrain-spans.mjs from bridge ways and LINZ surface returns.\n'+
  '// source, opposite, source side, opposite side, sweep angle (0.0001 rad), surface type.\n'+
  'export const joinedSpans=['+lines+'\n]\n'
const dataFile=new URL('../../src/auckland/terrain-span-data.js',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(dataFile,text)
else if(readFileSync(dataFile,'utf8')!==text)throw Error('Outdated bridge insets. Refresh with --write.')
console.log('Measured spans',confirmed.length,'edge sections',pieces,'metres',metres.toFixed(1))
