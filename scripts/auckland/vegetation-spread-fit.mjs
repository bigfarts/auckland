// Compare the actual walking mesh with the original 1 m surface.
// Project only the foliage. An upper return on a branch can be real
// even where the coarse canopy filter had rejected its metre cell.
import {readFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {PlantingSite,resolvedTrees} from '../../src/auckland/vegetation-sites.js'
import {originalTree,fitHabit} from '../../src/auckland/forest.js'
import {crown} from '../../src/auckland/vegetation-growth.js'
import {treePacket,treeForm} from '../../src/auckland/vegetation-packet.js'
import {surveyedSpread,habitWidth} from '../../src/auckland/vegetation-spread.js'
import {profiles} from '../../src/auckland/vegetation-profiles.js'
import {crownLimits} from '../../src/auckland/vegetation-limits.js'
import {spreadPages} from '../../src/auckland/vegetation-spread-data.js'
import {within} from '../../src/auckland/world.js'

const {world,area}=district(),models=new Map(),shoots=new Map()
const data=readFileSync(process.argv[2])
// An optional ALTO index supplies 0.5 m peaks, equivalent diameters and
// immediate neighbours. Do not refit a previously corrected street tree.
const crowns=process.argv[3]?readFileSync(process.argv[3],'utf8').trim().split('\n').map(JSON.parse):null
const sites=new Map()
const diameter={'road-plane':8.06,'road-lime':7.44,'road-verge':7.46}
const prior=new Set()
if(crowns)for(const [id,code] of Object.entries(spreadPages)){
  const page=Buffer.from(code,'base64')
  for(let i=0;i<page.length;i+=8)prior.add(id+','+page.readUInt32LE(i))
}
const size=33*33,stride=(crowns?0:12)+4*size
if(crowns&&crowns.length*stride!==data.length)throw Error('Unmatched crowns')
if(data.length%stride)throw Error('Incomplete survey')
for(let k=0;k<data.length;k+=stride){
  const tree=crowns?.[k/stride]
  const [x,z,key]=tree?[...tree.source,tree.k]:[data.readFloatLE(k),data.readFloatLE(k+4),data.readUInt32LE(k+8)]
  const page=Math.floor(x/1200)+'_'+Math.floor(z/1200)
  if(!sites.has(page))sites.set(page,new Map())
  const list=sites.get(page),ox=Math.floor(x/60)*60,oz=Math.floor(z/60)*60
  const id=ox+','+oz
  if(!list.has(id))list.set(id,new Map())
  const cells=list.get(id)
  cells.set(key,{x,z,tree,chip:new Float32Array(data.buffer,data.byteOffset+k+(crowns?0:12),size)})
}

function mask(site,t,m){
  const {x,z,chip}=m
  const h=t.h
  const peers=[]
  for(const q of world.trees(t.x,t.z,24)){
    if(q.key===t.key||q.h<.38*h)continue
    const u=q.x+.33*q.dx,v=q.z+.33*q.dz
    peers.push([u,v])
  }
  const reach=Math.max(t.rx,t.rz)+2.12
  const centre=m.tree&&[(t.x+m.tree.peak[0])*.5,(t.z+m.tree.peak[1])*.5]
  const tags=new Int8Array(size),surface=new Float32Array(size)
  const homes=site.houses.filter(b=>b.r[6]!==11&&b.r[6]!==13&&
    b.a<t.x+reach&&b.b<t.z+reach&&b.c>t.x-reach&&b.d>t.z-reach)
  tags.fill(-1)
  for(let j=-16;j<=16;j++){
    ring:for(let i=-16;i<=16;i++){
      const k=(j+16)*33+16+i
      const X=x+i,Z=z+j,r=(X-t.x)**2+(Z-t.z)**2
      if(r>reach*reach)continue
      const y=chip[k]-t.y
      if(!Number.isFinite(y)||chip[k]===-9999||y>1.25*h)continue
      for(const [u,v] of peers)if((u-X)**2+(v-Z)**2<=.865*r)continue ring
      if(centre){
        // Where the old survey merged crowns, compare cells nearer the
        // halfway point between this root and its peak than a rival top.
        const d=(centre[0]-X)**2+(centre[1]-Z)**2
        for(const [u,v] of m.tree.peers)if((u-X)**2+(v-Z)**2<=d)continue ring
      }
      for(const a of homes)if(X>=a.a&&X<=a.c&&Z>=a.b&&Z<=a.d&&within(a.r[1],X-a.s.x,Z-a.s.z,.1))continue ring
      const part=((Math.floor(X)+3*Math.floor(Z))%5+5)%5
      tags[k]=part<3?0:part-2
      surface[k]=y>Math.max(2.15,.42*h)?y/h:0
    }
  }
  return {tags,surface}
}

function check(t,form,a,m,windows,scale){
  if(!shoots.has(form))shoots.set(form,crown(form,0,models)[1][0].attributes.position.array)
  const p=shoots.get(form),test=new Float32Array(size)
  const x=t.x-m.x+16.5,z=t.z-m.z+16.5
  for(let i=0;i<p.length;i+=3){
    const u=p[i]*scale,v=p[i+1],w=p[i+2]*scale
    const X=Math.floor(x+a[0]*u+a[4]*v+a[8]*w),Z=Math.floor(z+a[2]*u+a[6]*v+a[10]*w)
    if(X<0||X>32||Z<0||Z>32)continue
    const k=Z*33+X
    test[k]=Math.max(test[k],(v*a[5]+.055)/t.h)
  }
  const counts=Array.from({length:3},()=>[0,0,0,0])
  for(let k=0;k<size;k++){
    const part=windows.tags[k]
    if(part<0)continue
    const row=counts[part],obs=windows.surface[k],render=test[k]
    if(obs&&render)row[0]++
    else if(obs||render)row[1]++
    if(render&&!obs)row[2]++
    row[3]+=Math.min(1,Math.abs(obs-render))
  }
  return counts
}
// Compare the supports below every wall top, sidewalk, deck or road
// against the same height intervals as the walking clearance solver.
const table=new Map()
function clearance(cuts,form,m){
  if(!table.has(form))table.set(form,Buffer.from(profiles[form],'base64'))
  const data=table.get(form)
  return cuts.map(({x,z,room,low,high})=>{
    const a=x*m[0]+z*m[2],b=x*m[8]+z*m[10],lean=x*m[4]+z*m[6]
    const theta=Math.atan2(b,a)*8/Math.PI+16,bin=Math.floor(theta)
    const f=theta-bin,r=Math.hypot(a,b)/32
    let excess=0
    for(let j=low;j<=high;j++){
      const width=r*((1-f)*data[j*16+(bin&15)]+f*data[j*16+((bin+1)&15)])
      if(width)excess=Math.max(excess,width+lean*(j+.5)*.5-room)
    }
    return excess
  })
}

function compareHabits(site,raw,tree,m){
  const t=surveyedSpread(tree,treeForm)
  const [{data:a,form}]=treePacket([t],2)
  if(t.h<7||t.form||form!==m.tree.form)return
  const cuts=crownLimits(site,t),window=mask(site,t,m)
  const before=check(t,form,a,m,window,1),blocked=clearance(cuts,form,a)
  const choices=[],style=m.tree.style
  // Compare the segmented diameter with each alternative template at
  // its current scale. Never stack two diameter contractions.
  const projected=(style==='broad'?7.73:7.95)*Math.sqrt(Math.abs(a[0]*a[10]-a[2]*a[8]))
  const ratio=m.tree.diameter/projected
  const sizes=tree.rx===t.rx&&tree.rz===t.rz?[0,64,128,192]:[0]
  for(const size of sizes){
    if(size&&(!(ratio>=.37)||habitWidth(size)<ratio-.045))continue
    for(let mode=0;mode<=13;mode++){
      const test=fitHabit(site,raw,t,size+mode+1+(style==='broad'?16:0))
      const [{data:b,form:next}]=treePacket([test],2)
      const errors=clearance(cuts,next,b)
      const after=check(test,next,b,m,window,1)
      choices.push({size,mode,after,over:Math.max(0,...errors),worse:Math.max(0,...errors.map((x,k)=>x-blocked[k]))})
    }
  }
  const road=world.roadAt(t.x,t.z,8,r=>r.k>=3&&r.k<=8&&!(r.flags&6))
  console.log(JSON.stringify({form,x:t.x,z:t.z,h:t.h,before,choices,style,road:road?.road.name}))
  return true
}

function improve(previous,current){
  for(let j=0;j<2;j++){
    const [agree,miss,,loss]=previous[j]
    const [ok,off,,newLoss]=current[j]
    if(off+(j?1:3)>miss||newLoss+(j?1:2)>loss)return false
    if(ok/(ok+off)<agree/(agree+miss)+(j?.015:.04))return false
  }
  return true
}

let blocks=0,total=0,kept=0,tested=0
const start=performance.now()
for(const page of [...sites.keys()].sort((a,b)=>{
  const [x,z]=a.split('_').map(Number),[u,v]=b.split('_').map(Number)
  return z-v||x-u
})){
  const [i,j]=page.split('_').map(Number)
  area(i*1200+600,j*1200+600,840)
  for(const [id,items] of sites.get(page)){
    const [ox,oz]=id.split(',').map(Number)
    const site=new PlantingSite(new District(world,ox,oz,60,0,2))
    for(const raw of resolvedTrees(site)){
      const m=items.get(raw.key)
      if(!m||raw.kind!==0||!raw.beside||raw.form||raw.grove||raw.tagged||
        raw.reference||raw.berm||raw.avenue||raw.pit!==undefined||raw.vault!==undefined||raw.well)continue
      const t=originalTree(site,raw)
      if(m.tree?.style){
        tested++
        if(compareHabits(site,raw,t,m))kept++
        continue
      }
      const [{data:a,form}]=treePacket([t],2)
      if(!['road-plane','road-lime','road-verge'].includes(form)||t.form||t.h<4.9)continue
      let ratio
      if(crowns){
        const u=Math.round((t.x-i*1200+24)*50)-1200,v=Math.round((t.z-j*1200+24)*50)-1200
        if(prior.has(page+','+(u*65536+v))||m.tree.form!==form)continue
        ratio=m.tree.diameter/(diameter[form]*Math.sqrt(Math.abs(a[0]*a[10]-a[2]*a[8])))
        if(!(ratio>=.37&&ratio<=.93))continue
      }
      tested++
      const window=mask(site,t,m)
      const previous=check(t,form,a,m,window,1)
      if(previous[0][2]<6||previous[1][2]<2||Math.min(previous[0][0],previous[1][0])<4)continue
      let best=previous,scale
      for(const q of crowns?[.9,.8,.7]:[.9,.8]){
        if(crowns&&q<ratio-.045)continue
        const sample=check(t,form,a,m,window,q)
        if(!improve(previous,sample))continue
        if(sample[0][1]+sample[0][3]<best[0][1]+best[0][3]){scale=q;best=sample}
      }
      if(!scale)continue
      const road=world.roadAt(t.x,t.z,8,r=>r.k>=3&&r.k<=8&&!(r.flags&6))
      const pack={id,form,x:t.x,z:t.z,h:t.h,k:t.key,rx:t.rx,rz:t.rz,dx:t.dx,dz:t.dz,
        scale,prior:previous,next:best,source:[m.x,m.z],road:road?.road.name}
      console.log(JSON.stringify(pack))
      kept++
    }
    total+=items.size
    if(!(++blocks%500))console.error(blocks,total,tested,kept,Math.round((performance.now()-start)/1000)+' s')
  }
}
console.error('done',blocks,total,tested,kept,Math.round((performance.now()-start)/1000)+' s')
