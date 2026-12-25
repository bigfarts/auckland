// node test/architecture-primary.mjs [--all] [--mesh] [--mono | --flare | --compound | --connected | --maxima | --opposed]
// Every changed street and skyline must share the normalized footprint,
// pitch, heights and owner. Simulate stale on-disk records independently.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync,existsSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds,hash} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {stackCover} from '../src/auckland/architecture-stack-covers.js'
import {dripMask} from '../src/auckland/architecture-dripline.js'
import {cellPages} from '../src/auckland/architecture-cell-data.js'
import {opposedPages} from '../src/auckland/architecture-opposed-data.js'
import {connectedPages} from '../src/auckland/architecture-connected-data.js'
import {compoundPages} from '../src/auckland/architecture-compound-data.js'
import {flarePages} from '../src/auckland/architecture-flare-data.js'
import {profilePages} from '../src/auckland/architecture-profile-data.js'
import {primaryPages} from '../src/auckland/architecture-primary-data.js'
import {workshopPages} from '../src/auckland/architecture-workshop-data.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {floorCount} from '../src/auckland/architecture-mall.js'
import {monoPages} from '../src/auckland/architecture-mono-data.js'
import {primaryRoofs,monoRoofs,applyPrimaryRoofs,facadeModel} from '../src/auckland/architecture-primary.js'
import {mainPitch} from '../src/auckland/architecture-evidence.js'
import {pitchStamp,decodePitches} from '../src/auckland/architecture-hips.js'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {corners,edges,openingHeight,edgeLevel,eaveDrop,roof} from '../src/auckland/roofs.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'

const mesh=process.argv.includes('--mesh')
const all=mesh||process.argv.includes('--all')
const mono=process.argv.includes('--mono')
const flare=process.argv.includes('--flare')
const compound=process.argv.includes('--compound')
const opposed=process.argv.includes('--opposed')
const maxima=process.argv.includes('--maxima')
const connected=opposed||maxima||process.argv.includes('--connected')
const pages=Object.keys(opposed?opposedPages:maxima?cellPages:connected?connectedPages:compound?compoundPages:flare?flarePages:mono?{...monoPages,...workshopPages}:{...primaryPages,...profilePages,...flarePages,...compoundPages,...connectedPages,...cellPages,...opposedPages})
const sample=pages.filter((_,i)=>all||!(i%Math.max(1,Math.floor(pages.length/16))))
const live=district()
const stats={pages:0,houses:0,newRidges:0,triangles:0,openings:0,meshes:0,faces:0}
const source=(key,folder)=>{
  const fname='Auckland-data/'+folder+'/'+key+'.js'
  if(existsSync(fname))return gunzipSync(Buffer.from(readFileSync(fname,'utf8').split('"')[3],'base64'))
}
const area=(a,b,c)=>Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))
// Match each replacement against the active, fully decoded skyline. The
// far mesh carries its own origin and is quantised to a 1/32 metre grid.
function farRoof(r,s,record,city,n,used,level){
  const model=blocks([[s.i,s.j,[record]]])
  const x=s.x+600,z=s.z+600,roof=[]
  for(let k=0;k<model.position.length/3&&model.colour[4*k+3]===147;k++){
    const p=model.position
    roof.push(Math.round((p[3*k]-x)*32),Math.round(p[3*k+1]*32),Math.round((p[3*k+2]-z)*32))
  }
  assert(roof.length>=9,'missing packed roof '+r[0])
  const p=city.position
  let matches=0
  search:for(let start=p.indexOf(roof[0],3*n);start!==-1;start=p.indexOf(roof[0],start+1)){
    if(start%3)continue
    for(let t=0;t<roof.length;t++)if(p[start+t]!==roof[t])continue search
    for(let t=0;t<roof.length;t+=3){
      assert(used[(start+t)/3])
      const y=level(x+p[start+t]/32,z+p[start+t+2]/32)+r[2]*.1
      assert(Math.abs(y-p[start+t+1]/32)<.05,'street and skyline disagree '+r[0])
    }
    matches++
  }
  assert.equal(matches,1,'active far roof '+r[0])
}
function surface(r,s,previous,record,city,n,used){
  const shape=corners(r[1],s),lines=edges(shape)
  const level=openingHeight({r,s},lines)
  if(mono){
    assert(!previous[12]?.length)
    assert.equal(r[8],3)
    assert.equal(r[12].length,6)
    const [angle,slope,rise,,,offset]=r[12]
    const x0=Math.min(...shape.map(q=>q[0])),z0=Math.min(...shape.map(q=>q[1]))
    const theta=angle*Math.PI/720
    assert.equal(r[3]+rise,r[4])
    for(const [x,z] of shape){
      const run=(z-z0)*Math.cos(theta)-(x-x0)*Math.sin(theta)-offset*.1
      assert(run<0)
      const y=.1*r[4]+run*slope*.01
      assert(Math.abs(y-level(x,z))<.001,'clipped plane '+r[0])
    }
  }
  farRoof(r,s,record,city,n,used,level)
  let sum=0
  const stub={level:3,face(type,colour,a,b,c,d){
    for(const q of d?[a,b,c,d]:[a,b,c]){
      assert(q.every(Number.isFinite))
      assert(Math.abs(level(q[0],q[2])-q[1])<.001,'pitch planes '+r[0])
    }
    if(compound||connected){
      // A triangle across a valley may have valid endpoints but a raised centre.
      const centre=(u,v,w)=>{
        const x=(u[0]+v[0]+w[0])/3,z=(u[2]+v[2]+w[2])/3
        assert(Math.abs(level(x,z)-(u[1]+v[1]+w[1])/3)<.001,'pitch junction '+r[0])
      }
      centre(a,b,c)
      if(d)centre(a,c,d)
    }
    sum+=area(a,b,c)+(d?area(a,c,d):0)
    stats.triangles+=d?2:1
  }}
  const height=roof(stub,shape,[],lines,r[3]*.1,r[4]*.1,r[8],r[5],false,'roof',r[12],shape,eaveDrop(r))
  const footprint=Math.abs(lines.reduce((v,e)=>v+e.x*e.v-e.u*e.z,0))
  assert(sum>0&&Math.abs(sum-footprint)<.025,'open roof '+r[0])
  for(const e of lines){
    const low=edgeLevel(e,height)
    for(const t of e.pitchBreaks||[0,.5,1]){
      const x=e.x+(e.u-e.x)*t,z=e.z+(e.v-e.z)*t
      assert(level(x,z)>=low-.001&&Math.abs(level(x,z)-height(x,z))<.001)
    }
  }
  if(!mesh)return
  const {world}=live
  const m={s,r,id:r[0],...pathBounds(r[1],.1,s.x,s.z)}
  live.area(m.x,m.z,135)
  const workshop=r[6]===4||r[6]===6
  const access=house=>{
    if(workshop){
      const p=profile(house)
      return [p.form,p.podium,floorCount(p,house.r[3]*.1,r[7])]
    }
    const f=frontage({region:world},house)
    const stair=stepPlan(world,house,f)
    const entry=q=>q&&[q.x,q.y,q.z,q.w,q.nx,q.nz]
    return [entry(f.door),entry(f.garage||f.wing?.garage),...(compound||connected?[f.period]:[]),
            stair&&[stair.count,stair.run,stair.rise,stair.turn,stair.depth,stair.y,...(connected?[stair.width,stair.l,stair.r,stair.canopy]:[])]]
  }
  assert.deepEqual(access(m),access({...m,r:previous}),'access '+m.id)
  const f=!workshop&&frontage({region:world},m)
  if(f)for(const q of [f.door,f.garage||f.wing?.garage])if(q){
    for(const t of [-.5,0,.5]){
      const h=level(q.x+q.w*t*q.nz,q.z-q.w*t*q.nx)-q.y
      assert(h>=1.93,'headroom '+m.id+' '+h)
    }
    stats.openings++
  }
  for(const detail of [0,1,2]){
    const b=new District(world,m.x-.01,m.z-.01,.02,detail,1)
    const build=workshop?commercial:residence
    withSeed(hash(m.x,m.z,m.id),()=>build(b,m,shape,lines,r[2]*.1,null,r[5]))
    let count=0
    const missing=new Set(mono?shape:[])
    const {parts}=b.finish()
    if(connected&&r[13]?.length){
      const [,i,j,,,rise]=r[13]
      const x=s.x+.1*i,z=s.z+.1*j,y=r[2]*.1+level(x,z)
      const kind=stackCover(m,x,z)?.kind
      let cap=false
      const apron=new Set(),knee=new Set()
      for(const {p}of parts)for(let k=0;k<p.length;k+=3){
        const dx=p[k]+b.ox-x,dz=p[k+2]+b.oz-z
        const radius=Math.hypot(dx,dz)
        if(radius>.77)continue
        const h=p[k+1]-y
        if(radius<.56&&Math.abs(h-rise*.1)<.023)cap=true
        // The folded apron has an open centre occupied by the shaft.
        // Both rectangular rings follow the local pitch at each corner.
        if(detail===2)continue
        const off=p[k+1]-r[2]*.1-level(x+dx,z+dz)
        const key=Math.round(dx*1000)+','+Math.round(dz*1000)
        const ring=(u,v)=>Math.abs(radius-Math.hypot(u,v))<.001
        if(Math.abs(off-.008)<.001&&(ring(.583,.476)||ring(.261,.261)))apron.add(key)
        if(Math.abs(off-.024)<.001&&(ring(.4535,.3575)||ring(.149,.149)))knee.add(key)
      }
      if(kind!=='clear')assert(cap,'missing measured shaft '+[r[0],detail])
      if(detail<2&&!['clear','pin','aerial'].includes(kind)){
        assert.equal(apron.size,4,'flashing apron '+[r[0],detail])
        assert.equal(knee.size,4,'flashing knee '+[r[0],detail])
      }
    }
    for(const block of parts){
      for(const attrs of [block.p,block.n,block.u,block.c])assert(attrs.every(Number.isFinite))
      assert(block.i.every(k=>k<block.p.length/3))
      if(missing.size&&(block.id==='archIron'||block.id==='panTiles')){
        for(let k=0;k<block.p.length;k+=3)for(const point of missing){
          const [x,z]=point
          if(Math.abs(x-b.ox-block.p[k])<.001&&Math.abs(z-b.oz-block.p[k+2])<.001&&
             Math.abs(level(x,z)+r[2]*.1-block.p[k+1])<.001)missing.delete(point)
        }
      }
      count+=block.i.length/3
    }
    assert(count>0)
    assert.equal(missing.size,0,'roof vertices '+r[0]+' detail '+detail)
    stats.faces+=count
    stats.meshes++
  }
}
const ids=new Set()
for(const key of sample){
  const [i,j]=key.split('_').map(Number)
  const livePage=live.get(key),byId=new Map(livePage.b.map(r=>[r[0],r]))
  const page=mono?monoRoofs(i,j):primaryRoofs(i,j),saved=primaryPages[key]
  const refined=profilePages[key],outer=flarePages[key]
  const groups=compoundPages[key],additions=connectedPages[key],cells=cellPages[key],voted=opposedPages[key]
  const slopes=monoPages[key],shops=workshopPages[key]
  let before
  try{
    if(mono){
      delete monoPages[key]
      delete workshopPages[key]
    }else{
      delete opposedPages[key]
      delete cellPages[key]
      delete connectedPages[key]
      delete compoundPages[key]
      delete flarePages[key]
      delete profilePages[key]
      delete primaryPages[key]
    }
    before=unpackSheet(source(key,'sheets'),false,source(key,'roofs'))
  }finally{
    if(slopes)monoPages[key]=slopes
    if(shops)workshopPages[key]=shops
    if(voted)opposedPages[key]=voted
    if(cells)cellPages[key]=cells
    if(additions)connectedPages[key]=additions
    if(groups)compoundPages[key]=groups
    if(outer)flarePages[key]=outer
    if(saved)primaryPages[key]=saved
    if(refined)profilePages[key]=refined
  }
  const low=outer&&decodePitches(outer,true)
  const wings=groups&&decodePitches(groups,true)
  const additionsHere=additions&&decodePitches(additions,true)
  const pairs=voted&&decodePitches(voted,true)
  const crests=cells&&decodePitches(cells,true)
  if(!mono)assert.equal(page.size,(pairs?.size??0)+(crests?.size??0)+(additionsHere?.size??0)+(wings?.size??0)+(saved?.length??0)+(refined?decodePitches(refined,true).size:0)+(low?.size??0))
  const prior=new Map(before.b.map(r=>[r[0],r]))
  const raw=source(key,'outlook'),start=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(start),p=raw.subarray(start+8)
  const historic=new Map(oldEnvelopes(i,j,p,n).map(q=>[q.r[0],q]))
  const city=outlook(raw).city,used=new Uint8Array(city.position.length/3)
  assert.equal(city.index.length%3,0)
  for(const k of city.index){
    if(k>=used.length)assert.fail('invalid skyline index')
    used[k]=1
  }
  let first=true
  for(const [id,q] of page){
    if((connected&&!(opposed?pairs:maxima?crests:additionsHere).has(id))||(compound&&!wings.has(id))||(flare&&!low.has(id)))continue
    assert(!ids.has(id))
    ids.add(id)
    const r=byId.get(id),old=prior.get(id),span=historic.get(id)
    assert(r&&old&&span&&!used.subarray(span.first,span.end).includes(1),'missing or duplicate '+id)
    assert.equal(pitchStamp(old),q.stamp)
    assert.deepEqual(corners(r[1],livePage),corners(span.r[1],livePage))
    assert.deepEqual(r[1],old[1])
    for(const k of [2,3,4,6,7,8,12])assert.deepEqual(r[k],span.r[k])
    assert.deepEqual([r[3],r[4],r[12]],[q.wall,q.peak,q.pitch])
    if(q.connected){
      assert.deepEqual(facadeModel({r}).r,old,'changed facade source '+id)
      assert.deepEqual(r[13],old[13],'relocated fitting '+id)
      assert.equal(dripMask({s:livePage,id,r:old}),0,'registered eave replaced '+id)
      const tops=q.pitch.filter((v,k)=>k%5===2)
      assert.equal(q.wall+Math.max(...tops),q.peak)
    }
    if(compound){
      assert.deepEqual(r.slice(1,9),old.slice(1,9))
      assert(r[6]===1||r[6]===2)
      assert.equal(dripMask({s:livePage,id,r:old}),0,'registered eave replaced '+id)
      assert(q.pitch.length<=21&&q.pitch.length%5===1)
    }
    if(!mono&&low?.has(id)){
      assert.equal(old[12].length,6)
      assert.equal(r[12].length,11)
      assert.deepEqual(r[12].slice(0,6),old[12])
      assert.deepEqual(r[12].slice(8),old[12].slice(3))
      assert.deepEqual(r.slice(1,12),old.slice(1,12))
      assert.equal(mainPitch({r}),mainPitch({r:old}))
      const lines=edges(corners(r[1],livePage))
      const revised=openingHeight({r,s:livePage},lines),prior=openingHeight({r:old,s:livePage},lines)
      for(const e of lines)for(const t of [0,.5,1,...revised.bends(e),...prior.bends(e)]){
        const x=e.x+(e.u-e.x)*t,z=e.z+(e.v-e.z)*t
        assert(revised(x,z)>=prior(x,z)-.0001,'headroom loss '+id)
      }
    }
    surface(r,livePage,old,span.r,city,n,used)
    if(first){
      const stale=[1,2,3,4,6,7,8,10,11,12,13,14].map(k=>{
        const copy=old.slice()
        if(k===1){copy[1]=old[1].slice();copy[1][0]++}
        else if(k<9)copy[k]++
        else copy[k]=[123]
        return copy
      })
      const snapshot=structuredClone(stale)
      applyPrimaryRoofs(i,j,stale)
      assert.deepEqual(stale,snapshot)
      p[span.first]^=1
      assert(!oldEnvelopes(i,j,p,n)?.some(q=>q.r[0]===id))
      p[span.first]^=1
      first=false
    }
    stats.houses++
    stats.newRidges+=q.implicit
  }
  stats.pages++
  if(process.env.VERBOSE&&!(stats.pages%100))console.error({...stats})
}
assert(stats.houses>0)
console.log(stats)
