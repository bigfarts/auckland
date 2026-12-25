// Compare measured and rendered upper crowns. See vegetation-lean.md.
import {readFileSync} from 'node:fs'
import {raster,safe} from './vegetation-lean-profile.mjs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {PlantingSite,resolvedTrees} from '../../src/auckland/vegetation-sites.js'
import {originalTree} from '../../src/auckland/forest.js'
import {treePacket} from '../../src/auckland/vegetation-packet.js'
import {amendedCanopy} from '../../src/auckland/canopy-changes.js'
import {treePage,loadChanges} from './canopy-tables.mjs'

const {world,area}=district(),changes=loadChanges()
const data=readFileSync(process.argv[2]),stride=(4+33*33)*4
if(data.length%stride)throw Error('Truncated canopy sample')
const sites=new Map()
const siteKey=(x,z)=>Math.floor(x)*262144+Math.floor(z)
for(let k=0;k<data.length;k+=stride){
  const x=data.readFloatLE(k),z=data.readFloatLE(k+4)
  const id=Math.floor(x/1200)+'_'+Math.floor(z/1200),block=Math.floor(x/60)*60+','+Math.floor(z/60)*60
  const page=sites.get(id)??new Map(),cells=page.get(block)??new Map()
  const addr=siteKey(x,z)
  if(cells.has(addr))throw Error('Ambiguous peak')
  cells.set(addr,{x,z,height:data.readFloatLE(k+8),area:data.readFloatLE(k+12),
      d:new Float32Array(data.buffer,data.byteOffset+k+16,33*33)})
  page.set(block,cells);sites.set(id,page)
}

// Three fifths of the metre cells propose the lean. One fifth screens
// alternatives and the final fifth is retained for reporting only.
function grid(t,m){
  const tags=new Int8Array(1089),surface=new Float32Array(1089)
  let n=0,u=0,v=0,w=0
  const limit=.44*t.h
  for(let k=0;k<1089;k++){
    const x=k%33-16,z=Math.floor(k/33)-16
    const dx=x+Math.floor(t.x),dz=z+Math.floor(t.z)
    const phase=((dx+3*dz)%5+5)%5
    tags[k]=phase<3?0:phase-2
    if(m.d[k]<=limit||Math.hypot(x/t.rx,z/t.rz)>1.52)continue
    surface[k]=m.d[k]
    if(tags[k]===0){n++;u+=x;v+=z;w+=m.d[k]}
  }
  if(n<.43*m.area||n>.84*m.area||w/n<.58*t.h)return
  return {tags,surface,x:u/n,z:v/n}
}

const metrics=r=>r.map(q=>Math.round(q*100)/100)

// Per split record shared cells, disagreements, overreach, error on
// shared cells and error over the union (unoccupied cells have no height).
function score(form,a,t,m){
  const logs=[]
  let x=0,z=0,n=0
  for(const level of [0,1,2]){
    const test=raster(form,a,level)
    const counts=Array.from({length:3},()=>[0,0,0,0,0])
    for(let k=0;k<1089;k++){
      const part=m.tags[k],r=counts[part]
      const obs=m.surface[k],height=test[k]>.44*t.h?test[k]:0
      if(!obs&&!height)continue
      if(obs&&height){
        r[0]++;r[3]+=Math.abs(obs-height)
      }else{
        r[1]++
        if(height)r[2]++
      }
      r[4]+=Math.abs(obs-height)
      if(!part&&level===0&&height){x+=k%33-16;z+=Math.floor(k/33)-16;n++}
    }
    logs.push(counts.map(metrics))
  }
  return {x:x/n,z:z/n,logs}
}

// Add the difference between observed and rendered centroids. Vary
// the amount and sample a small neighbourhood on the 25 cm grid.
function candidates(t,m,prior){
  const dx=m.x-prior.x,dz=m.z-prior.z
  const cap=t.h*.1245
  const shifts=new Set()
  for(const [s,u,v] of [[.68,0,0],[1,0,0],[1.25,0,0],[1,.4,0],[1,-.4,0],[1,0,.4],[1,0,-.4]]){
    const x=t.dx+dx*s+u,z=t.dz+dz*s+v
    const limit=Math.max(1,Math.hypot(x,z)/cap)
    let a=Math.round(x*4/limit),b=Math.round(z*4/limit)
    if(Math.hypot(a,b)>cap*4){
      if(Math.abs(a)>Math.abs(b))a-=Math.sign(a)
      else b-=Math.sign(b)
    }
    const delta=Math.hypot(a*.25-t.dx,b*.25-t.dz)
    if(delta>2||delta<.5)continue
    shifts.add([a,b].join(','))
  }
  return [...shifts].map(s=>s.split(',').map(n=>n*.25))
}

function rank(before,after){
  let cost=0
  for(let lod=0;lod<3;lod++){
    for(let j=0;j<2;j++){
      const [a,b,,,l]=before[lod][j],[u,v,,,y]=after[lod][j]
      if(a<6||!u)return
      const gain=u/(u+v)-a/(a+b)
      if(j===0){
        if(gain<[.034,.012,-.011][lod]||v>b-[3,1,-1][lod]||y>l*(lod===2?1.015:.965))return
        cost+=(v+y/12)/(1+lod)
      }else if(gain<[-.01,-.025,-.04][lod]||y>l*1.04)return
    }
  }
  return cost
}

// At the coarser grades a different wall or driveway can become the
// limiting edge. Reject changes in any fitted axis other than lean.
function coarse(t){
  for(const level of [1,2]){
    const size=60*(1<<level),u=Math.floor(t.x/size)*size,v=Math.floor(t.z/size)*size
    const site=new PlantingSite(new District(world,u,v,size,level,2))
    const raw=[...resolvedTrees(site)].find(q=>q.key===t.k&&q.x===t.x&&q.z===t.z)
    if(!raw)return false
    const prior=originalTree(site,raw),next=originalTree(site,{...raw,dx:t.dx,dz:t.dz})
    const [{data:a,form}]=treePacket([prior],2),[{data:b,form:kind}]=treePacket([next],2)
    if(kind!==form||form!==t.form||a.some((p,k)=>k!==4&&k!==6&&p!==b[k])||
          Math.abs(next.dx-t.dx)+Math.abs(next.dz-t.dz)>.001||!safe(site,next,a,b,form))return false
  }
  return true
}

const counts={}
const tally=k=>counts[k]=(counts[k]||0)+1
function fit(site,raw,m,match){
  const {x,z,h,rx,rz}=raw
  tally('active')
  if(x!==m.x||z!==m.z||Math.abs(h-m.height)>1.04||raw.kind!==0||raw.form||raw.tagged||raw.beside||
        raw.reference||raw.grove||raw.bank||raw.avenue||raw.deck||raw.berm||raw.wet||raw.pit!==undefined||
        raw.vault!==undefined||raw.well||raw.inferred)return
  tally('plain')
  const t=originalTree(site,raw),[{data:a,form}]=treePacket([t],2)
  if(!['plane','broad','lime'].includes(form)||t.form||t.rx!==rx||t.rz!==rz)return
  tally('shape')
  const old=[h*4,rx*10,rz*10,raw.dx*12+128,raw.dz*12+128,form==='broad'?0:1].map(Math.round)
  if(!match||match.some((n,i)=>n!==old[i]))return
  tally('same')
  const window=grid(t,m)
  if(!window)return
  tally('grid')
  const before=score(form,a,t,window)
  let best=Infinity,pick
  const tests=candidates(t,window,before)
  for(const [dx,dz] of tests){
    const next=originalTree(site,{...raw,dx,dz}),[{data:b,form:label}]=treePacket([next],2)
    if(form!==label||[0,2,8,10].some(k=>a[k]!==b[k])||Math.abs(next.dx-dx)>.001||Math.abs(next.dz-dz)>.001)continue
    if(!safe(site,next,a,b,form))continue
    const after=score(form,b,t,window),cost=rank(before.logs,after.logs)
    if(cost===undefined||cost>=best)continue
    best=cost
    pick={x,z,k:t.key,form,old,dx,dz,before:before.logs,after:after.logs}
  }
  if(pick&&coarse(pick)){
    tally('picked')
    const road=world.roadAt(x,z,48,r=>r.k>=3&&r.k<=8&&!(r.flags&6)&&r.name)
    if(road)pick.road=road.road.name
    console.log(JSON.stringify(pick))
  }
}

const start=performance.now()
let n=0
for(const id of [...sites.keys()].sort((a,b)=>{
  const [x,z]=a.split('_').map(Number),[u,v]=b.split('_').map(Number)
  return z-v||x-u
})){
  const [i,j]=id.split('_').map(Number)
  const view=amendedCanopy(treePage(id),changes)
  const rows=new Map()
  for(let k=16;k<16+14*view.getUint32(8,true);k+=14){
    const x=(view.getUint16(k,true)-1200)*.02+i*1200,z=(view.getUint16(k+2,true)-1200)*.02+j*1200
    if(Math.abs(x%1)!==.5||Math.abs(z%1)!==.5)continue
    rows.set(siteKey(x,z),Array.from({length:6},(_,i)=>view.getUint8(k+6+i)))
  }
  area(i*1200+600,j*1200+600,840)
  for(const [key,items] of sites.get(id)){
    const [ox,oz]=key.split(',').map(Number)
    const site=new PlantingSite(new District(world,ox,oz,60,0,2))
    for(const raw of resolvedTrees(site)){
      const m=items.get(siteKey(raw.x,raw.z))
      if(m)fit(site,raw,m,rows.get(siteKey(raw.x,raw.z)))
    }
  }
  if(!(++n%50))console.error(n,Math.round((performance.now()-start)/1000),counts)
}
console.error(counts,Math.round((performance.now()-start)/1000))
