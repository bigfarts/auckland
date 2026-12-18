// Partial overlaps between a tagged sidewalk and its separately mapped
// centreline. Run after walkways.mjs, berm_fit.mjs and median_survey.py:
// node scripts/auckland/walk_sections.mjs output.js [audit.json]
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {Region} from '../../src/auckland/world.js'
import {partialWidths,surveyedOffsets} from '../../src/auckland/streetscape-widths.js'
import {streetFootway,walkingPoint} from '../../src/auckland/streetscape-walkway.js'
import {measuredWalks} from '../../src/auckland/streetscape-measured-walks.js'
import {medianWalks} from '../../src/auckland/streetscape-medians.js'
import {returnPaths} from '../../src/auckland/streetscape-turns.js'
import offsets from '../../src/auckland/streetscape-berm-offsets.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'

import {sectionKey} from '../../src/auckland/streetscape-section-key.js'
import {trunkInPath} from '../../src/auckland/vegetation-measured.js'

// After changing a surveyed width, regenerate just those joins with
// --width-sheets=i_j,k_l using the new kerbs and the restored path centres.
const selection=process.argv.find(x=>x.startsWith('--width-sheets='))?.slice(15)
const projected=selection?new Set(partialWidths):null
const inset=new Map(surveyedOffsets)
const {keys,world,get,area}=district(),raw=new Region()
const sides=new Map(),vertices=new Map(),skip=new Set()
const pack=(x,z)=>Math.round(20*x)*8388608+Math.round(20*z)
const tag=(x,z)=>Math.floor(x/1200)+'_'+Math.floor(z/1200)
const r3=v=>+v.toFixed(3)
const rejected={}
function reject(key){
  rejected[key]=(rejected[key]||0)+1
  return true
}

// Match the rendered centreline at its actual stations. On a corner the
// nearest road chord can change inside one panel of the footway. Offsetting
// the middle independently there would send a join off the concrete.
function alongWalk(w,a,t){
  const n=Math.ceil(a.len/4.72),u=t*n/a.len,k=Math.min(Math.floor(u),n-1)
  function point(i){
    const d=a.len*i/n,x=a.ax+a.tx*d,z=a.az+a.tz*d
    return walkingPoint(w,x,z,a.tx,a.tz,a.half)||{x,z}
  }
  const p=point(k),q=point(k+1)
  return {x:p.x+(q.x-p.x)*(u-k),z:p.z+(q.z-p.z)*(u-k)}
}

// Measure cells of at most 1.33 m. The source way key is the original
// directed end vertex, in twentieths of a metre. Sheet collars clip at
// different chainages but their OSM vertices agree exactly.
for(const key of selection?selection.split(','):keys){
  const url=new URL('../../Auckland-data/sheets/'+key+'.js',import.meta.url)
  const bytes=gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
  const {r}=JSON.parse(bytes.subarray(bytes.length-bytes.readUInt32LE(16)).toString())

  measuredWalks(r)
  medianWalks(r)
  const [i,j]=key.split('_').map(Number)
  const x=i*1200,z=j*1200
  raw.tiles.clear()
  raw.tiles.set(key,{x,z,r})
  if(projected)area(x+600,z+600,616)
  const paths=r.some(a=>a[1]===12&&a[4]&32)
  for(const [id,k,w,,flags,speed,name,p] of r){
    if(projected&&!projected.has(id)&&!projected.has(-id))continue
    if(k<3||k>8||flags&94||!(flags&768)||!(flags&128)||speed>70||!name)continue
    if(/Wellesley Street|Tāmaki Drive|Tamaki Drive/.test(name))continue
    let keys=vertices.get(id)
    if(!keys){keys=new Map();vertices.set(id,keys)}
    const half=w*.005,nominal=k<5?1.27:2.23
    if(returnPaths(k,flags,half,p)){skip.add(id);continue}
    for(let n=2;n<p.length;n+=2){
      const ax=x+p[n-2]*.05,az=z+p[n-1]*.05
      const bx=x+p[n]*.05,bz=z+p[n+1]*.05
      const code=sectionKey(bx,bz),vertex=pack(bx,bz),start=pack(ax,az)
      const prior=keys.get(code)
      if(prior&&(prior.start!==start||prior.vertex!==vertex)){skip.add(id);continue}
      keys.set(code,{start,vertex})
      if(!paths)continue
      const length=Math.hypot(bx-ax,bz-az)
      if(length<.079)continue
      const tx=(bx-ax)/length,tz=(bz-az)/length
      const count=Math.ceil(length/1.33),d=length/count
      for(let j=0;j<count;j++){
        const t=(j+.5)*d,u=ax+tx*t,v=az+tz*t
        if(u<x||u>=x+1200||v<z||v>=z+1200)continue
        for(const sign of [1,-1]){
          if(!(flags&(sign===1?256:512))||offsets.has(sign*id))continue
          if(projected&&!projected.has(sign*id))continue
          const offset=projected&&inset.has(sign*id)?inset.get(sign*id)*.01:nominal
          const dx=tz*sign,dz=-tx*sign
          const kx=u+dx*half,kz=v+dz*half
          let hit=null,cost=Infinity
          for(const a of raw.segments(u,v,0)){
            if(!streetFootway(a)||Math.abs(a.tx*tx+a.tz*tz)<.91)continue
            const station=Math.max(0,Math.min(a.len,(kx-a.ax)*a.tx+(kz-a.az)*a.tz))
            const X=a.ax+station*a.tx,Z=a.az+station*a.tz
            const moved=projected&&alongWalk(world,a,station)
            const px=moved?.x??X,pz=moved?.z??Z
            const depth=(px-kx)*dx+(pz-kz)*dz
            const along=Math.abs((px-kx)*tx+(pz-kz)*tz)
            if(depth<.211||depth>6.89||along>1.34)continue
            const distance=2.47*along+Math.abs(depth-offset)
            if(distance>=cost)continue
            cost=distance
            hit={kx,kz,px,pz,t,j,depth,along,way:a.id}
          }
          if(!hit)continue
          const key=sign*id
          let side=sides.get(key)
          if(!side){
            side={key,id,k,sign,name,half,offset,edges:new Map()}
            sides.set(key,side)
          }
          let edge=side.edges.get(vertex)
          if(!edge){
            const normal=m=>{
              const i=Math.max(0,m-2),j=Math.min(p.length-2,m+2)
              const tx=p[j]-p[i],tz=p[j+1]-p[i+1]
              const r=(half+offset)*sign/Math.max(.001,Math.hypot(tx,tz))
              return [r*tz,-r*tx]
            }
            const a=normal(n-2),c=normal(n)
            edge={ax,az,bx,bz,tx,tz,length,count,d,vertex,start,parts:[],
              x:ax+a[0],z:az+a[1],u:bx+c[0],v:bz+c[1],code}
            side.edges.set(vertex,edge)
          }
          if(edge.start!==start||edge.count!==count){skip.add(id);continue}
          edge.parts[j]=hit
        }
      }
    }
  }
}

// Separate at missing matches, direction reversals, service entrances,
// and discontinuous path geometry. A matched run must retain one real
// street walk throughout, on the same side of the road at every sample.
const runs=[]
for(const {id,key,name,half,offset,edges} of sides.values()){
  if(skip.has(id))continue
  const next=new Map()
  for(const edge of edges.values()){
    if(next.has(edge.start)){skip.add(id);break}
    next.set(edge.start,edge)
  }
  if(skip.has(id))continue
  for(const first of edges.values()){
    if(edges.has(first.start))continue
    let run=[],length=0,prev
    function finish(){
      if(length>=23.66)runs.push({id,key,name,half,offset,length,run})
      run=[];length=0;prev=null
    }
    for(let edge=first;edge;edge=next.get(edge.vertex)){
      const {count,d,parts,tx,tz}=edge
      for(let j=0;j<count;j++){
        const a=parts[j]
        if(!a){finish();continue}
        if(prev&&(Math.abs(a.depth-prev.depth)>1.246||prev.edge.tx*tx+prev.edge.tz*tz<.795||
           Math.hypot(a.px-prev.px,a.pz-prev.pz)>(d+prev.edge.d)*.5+1.385))finish()
        run.push({edge,...a})
        length+=d
        prev=run.at(-1)
      }
    }
    finish()
  }
}
console.log({sides:sides.size,skipped:skip.size,runs:runs.length,
  metres:r3(runs.reduce((a,c)=>a+c.length,0))})

// Verify the path against the exact final topography and kerb rings,
// including the neighbouring sheet at a border. Keep an independent
// measured witness on every probe for the optional audit.
const bySheet=new Map()
for(const r of runs)for(const p of r.run){
  const key=tag(p.px,p.pz)
  if(!bySheet.has(key))bySheet.set(key,[])
  bySheet.get(key).push([r,p])
}
const loaded=(x,z)=>{
  const key=tag(x,z)
  if(!world.tiles.has(key)){
    const s=get(key)
    if(s)world.tiles.set(key,s)
  }
  return world.tiles.has(key)
}
for(const list of bySheet.values()){
  world.tiles.clear()
  for(const [r,p] of list){
    const {px,pz,kx,kz,depth,edge:e}=p
    if(!loaded(px,pz)||!loaded(kx,kz)){p.invalid=reject('tile');continue}
    const y=world.terrain(px,pz),grade=y-world.terrain(kx,kz)
    if(!Number.isFinite(grade)||Math.abs(grade)>.43+.135*depth){p.invalid=reject('grade');continue}
    if(world.blocked(px,pz,.27)){p.invalid=reject('building');continue}
    const gap=sealDistance(world,px,pz,7)
    if(gap<.129){p.invalid=reject('carriageway');continue}
    if(gap<depth-2.2){p.invalid=reject('island');continue}
    if(r.key*((px-kx)*e.tz-(pz-kz)*e.tx)<=0)throw Error('Crossed centre')
    p.grade=r3(grade)
    p.gap=r3(gap)
  }
}

const active=[]
for(const {id,key,name,half,offset,run:samples} of runs){
  let run=[],length=0,span=0,delta=0,wide=0
  function finish(){
    if(length>=23.66&&wide>.626&&delta/length>.46){
      const valid=run.map(p=>p.edge)
      const edges=valid.filter((a,i)=>a!==valid[i-1])
      active.push({id,key,name,half,offset,run,length,span,delta,wide,edges})
    }
    run=[];length=span=delta=wide=0
  }
  for(const p of samples){
    if(p.invalid){finish();continue}
    const d=p.edge.d,shift=Math.abs(p.depth-offset)
    length+=d
    delta+=d*shift
    wide=Math.max(wide,shift)
    if(shift>1.49)span+=d
    run.push(p)
  }
  finish()
}

console.log({sheets:bySheet.size,samples:[...bySheet.values()].reduce((a,c)=>a+c.length,0),
  rejected,matched:active.length,keys:new Set(active.map(a=>a.key)).size,
  edges:active.reduce((a,c)=>a+c.edges.length,0),metres:r3(active.reduce((a,c)=>a+c.length,0)),
  distinct:r3(active.reduce((a,c)=>a+c.span,0))})

// Ease each end of the retained inferred walk into a real point on
// the public path. If a bridge, trunk, kerb or building blocks a join,
// move that end in along the path. Never bridge a discontinuity by
// removing a longer section than the measured overlap.
const ends=new Map()
for(const r of active)for(const side of [0,1]){
  const p=side?r.run.at(-1):r.run[0]
  const key=tag(p.px,p.pz)
  if(!ends.has(key))ends.set(key,[])
  ends.get(key).push({r,side})
}

function transition(r,back){
  const parts=r.run,n=parts.length,sign=Math.sign(r.key)
  const at=i=>parts[back?n-1-i:i]
  let used=0
  for(let i=0;i<n&&used<6.68;i++){
    const p=at(i),e=p.edge,from=(back?e.count-1-p.j:p.j)*e.d
    used+=e.d
    const station=Math.round(from*10),trim=Math.min(e.length,station*.1)
    const t=back?e.length-trim:trim,f=t/e.length
    const sx=e.x+(e.u-e.x)*f,sz=e.z+(e.v-e.z)*f
    const nominal=(r.half+r.offset)*sign
    const ox=e.ax+e.tx*t+e.tz*nominal,oz=e.az+e.tz*t-e.tx*nominal
    const taper=Math.min(5.7,Math.abs(p.depth-r.offset)*1.477+.25)
    let j=i,d=p.edge.d*.5
    while(d<taper&&j+1<n){
      d+=(at(j).edge.d+at(j+1).edge.d)*.5
      j++
    }
    const target=at(j)
    const dx=Math.round((target.px-ox)*10),dz=Math.round((target.pz-oz)*10)
    if(Math.abs(dx)>127||Math.abs(dz)>127)continue
    const px=ox+dx*.1,pz=oz+dz*.1
    const length=Math.hypot(px-sx,pz-sz)
    if(length>8.467||!loaded(px,pz)||!loaded(sx,sz))continue
    if(trunkInPath(sx,sz,px,pz,.623,world))continue
    let ok=true,last
    const count=Math.max(1,Math.ceil(length/.384))
    for(let k=0;k<=count;k++){
      const x=sx+(px-sx)*k/count,z=sz+(pz-sz)*k/count
      if(!loaded(x,z)||sealDistance(world,x,z)<.134||world.blocked(x,z,.34)){ok=false;break}
      const h=world.terrain(x,z)
      if(k&&Math.abs(h-last)>.081+.269*length/count){ok=false;break}
      last=h
    }
    if(!ok)continue
    return {i,station,dx,dz,used:used-e.d,way:target.way,x:r3(px),z:r3(pz)}
  }
}

for(const list of ends.values()){
  world.tiles.clear()
  for(const {r,side} of list)r[side?'right':'left']=transition(r,side)
}

const profiles=new Map(),audit=[]
for(const {key,run,length,left,right,name,offset,half,span} of active){
  if(!left||!right){reject('no clear approach');continue}
  const metres=length-left.used-right.used
  if(metres<21.69){reject('short');continue}
  const samples=run.slice(left.i,run.length-right.i),codes=[]
  for(const s of samples)if(codes.at(-1)!==s.edge.code)codes.push(s.edge.code)
  const index=Math.abs(key)*2+(key<0?1:0)
  let row=profiles.get(index)
  if(!row){row=[];profiles.set(index,row)}
  row.push({codes,left,right})
  if(process.argv[3])audit.push({key,name,length:r3(metres),span:r3(span),left,right,codes,half,offset,
    samples:samples.map(({way,kx,kz,px,pz,depth,grade,gap,edge})=>
      [way,r3(kx),r3(kz),r3(px),r3(pz),r3(depth),grade,gap,edge.code])})
}

// Unsigned base-128 integers. Store each signed OSM ID once, then
// the directed vertex sequence and just two end transitions per run.
function number(out,k){
  while(k>=128){out.push(k%128+128);k=Math.floor(k/128)}
  out.push(k)
}
if(projected)for(const key of projected){
  if(!profiles.has(Math.abs(key)*2+(key<0?1:0)))throw Error('Missing retained walk '+key)
}
let prev=0
const bytes=[]
for(const key of [...profiles.keys()].sort((a,c)=>a-c)){
  const row=[]
  for(const {codes,left,right} of profiles.get(key)){
    number(row,codes.length)
    for(const k of codes)row.push(k&255,k>>8&255,k>>16)
    for(const q of [left,right]){
      number(row,q.station)
      row.push(q.dx+128,q.dz+128)
    }
  }
  number(bytes,key-prev);prev=key
  number(bytes,row.length)
  bytes.push(...row)
}
const text=Buffer.from(bytes).toString('base64')
const output=[
  '// Generated by scripts/auckland/walk_sections.mjs, original way direction.',
  'export default '+text.match(/.{1,256}/g).map(a=>"'"+a+"'").join('+\n  '),''
].join('\n')
if(process.argv[2])writeFileSync(process.argv[2],output)
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(audit))
console.log({rejected,keys:profiles.size,sections:[...profiles.values()].flat().length,
  bytes:bytes.length,module:output.length,metres:r3(audit.reduce((a,c)=>a+c.length,0))})
