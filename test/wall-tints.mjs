// node test/wall-tints.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {hash} from '../src/auckland/world.js'
import {rgb,withSeed} from '../src/mesh.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {roofColour} from '../src/auckland/homes.js'
import {finishes,residence} from '../src/auckland/architecture-residence.js'
import {attachedHomes} from '../src/auckland/architecture-attached-shell.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {streetPaint} from '../src/auckland/architecture-home-colour.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {panelTints} from '../src/auckland/architecture-panel-tints-data.js'
import {gablePanel} from '../src/auckland/architecture-wing-math.js'
import {bandSurvey,fittedTints,fittedPanels} from '../src/auckland/architecture-band-plan.js'
import {appearanceFor} from '../src/auckland/architecture-appearance.js'
import {mappedWall} from '../src/auckland/architecture-house-wall.js'
import {measuredSides,sampledTones,panelPaint,panelFinish,measuredShell} from '../src/auckland/architecture-street-cladding.js'

const {world,area}=district(),pages=new Set()
const wallTints=[...fittedTints,...fittedPanels]
const ids=new Set(wallTints.map(t=>t[0]))
assert.equal(ids.size,wallTints.length)
const references=JSON.parse(readFileSync(new URL('../scripts/auckland/wall-tints.json',import.meta.url)))
const controls=Object.values(references.sequences).flatMap(s=>s.walls)
const panels=JSON.parse(readFileSync(new URL('../scripts/auckland/panel-tints.json',import.meta.url)))
const sources=JSON.parse(readFileSync(new URL('../scripts/auckland/street-cladding.json',import.meta.url))).sequences
assert.deepEqual(new Set(controls.map(v=>v[0])),new Set(fittedTints.map(v=>v[0])))
assert.deepEqual(new Set(panels.reviewed.map(v=>v[1])),new Set(panelTints.map(v=>v[0])))
assert.equal(panels.reviewed.length,panelTints.length)
const totals={homes:ids.size,meshes:0,direct:0,packed:0}
function verify(city){
  const live=new Uint8Array(city.colour.length/4)
  for(const i of city.index)live[i]=1
  let hits=0
  const c=city.colour
  for(let k=0;k+15<c.length;k+=4){
    const code=c[k+3]
    if(!live[k/4]||c[k+7]!==code+32||c[k+11]!==code+96||c[k+15]!==code+64)continue
    const salt=city.uv[k>>1]-1
    const tone=measuredShell(city,k,salt,true)
    if(tone==null||measuredShell(city,k,salt)!=null)continue
    for(let t=k;t<k+16;t+=4)assert.equal(c[t]*65536+c[t+1]*256+c[t+2],tone)
    assert.equal(measuredShell(city,k,(salt+1)%59,true),undefined)
    const t=k/4*3+2,prior=city.position[t]
    city.position[t]+=1
    assert.equal(measuredShell(city,k,salt,true),undefined)
    city.position[t]=prior
    hits++
  }
  return hits
}

for(const [id,stamp,i,j,salt,kind,height,x,z,u,v,tone]of wallTints){
  const cx=i*60+30,cz=j*60+30
  area(cx,cz,178)
  const m=[...world.houses(cx,cz,84)].find(q=>q.id===id)
  assert(m,id)
  const review=panels.reviewed.find(v=>v[1]===id)
  const survey=bandSurvey(m.r),cover=survey?.sections.carport
  const cladding=measuredSides(m)
  assert(!mappedWall(m)&&(!cladding||review)&&appearanceFor(id)?.wall==null)
  if(review){
    assert.equal(cover?survey.before:stamp,review[3])
    if(cover){
      const raw=panelTints.find(row=>row[0]===id)
      assert.equal(survey.stamp,stamp)
      assert.deepEqual(cover.from,raw.slice(7,11))
      assert.equal(tone,raw[11])
    }
    const cameras=panels.cameras[review[0]]
    const frames=review.slice(4,7)
    assert.equal(new Set(frames).size,3)
    const shots=frames.map(f=>{
      const p=cameras.shared.includes(f)?sources[review[0]].frames[f]:cameras.extra[f]
      assert(p?.length===10&&p.every(Number.isFinite))
      return p[0]
    })
    assert.equal(new Set(shots).size,3)
    for(const p of cladding||[])assert.notDeepEqual([x,z,u,v],[p.x,p.z,p.u,p.v].map(v=>Math.round(v*10)))
  }
  const samples=sampledTones(m)
  assert.equal(samples?.[0].tone,tone)
  const q=samples[0]
  const stale=m.r.slice()
  stale[1]=stale[1].slice()
  stale[1][0]++
  for(const invalid of [{...m,r:stale},{...m,x:m.x+60},
    {...m,r:[...m.r.slice(0,3),height+1,...m.r.slice(4)]},
    {...m,r:[...m.r.slice(0,6),kind+1,...m.r.slice(7)]}])assert(!sampledTones(invalid))
  const outline=corners(m.r[1],m.s),lines=edges(outline)
  const layout=frontage({region:world},m,lines),seed=hash(m.x,m.z,id),swatch=roofColour(m.r[5])
  const skin=withSeed(seed,()=>finishes(m,layout?.period,swatch))
  const record=controls.find(r=>r[0]===id)
  const e=cover?gablePanel(cover):lines[review?.[2]??record[5]]
  assert.deepEqual([x,z,u,v],[e.x,e.z,e.u,e.v].map(x=>Math.round(x*10)))
  assert.equal(skin.salt%59,salt)
  assert.deepEqual(panelPaint(samples,e,skin),{...skin,body:tone,accent:tone})
  for(const line of [...lines.filter(a=>a!==e),{...e,x:e.u,z:e.v,u:e.x,v:e.z}])
    assert.equal(panelPaint(samples,line,skin),skin)
  function mesh(level,want){
    const b=new District(world,m.x-30,m.z-30,60,level,1)
    const face=b.face.bind(b)
    let hits=0
    b.face=(name,col,...args)=>{
      if(['homeBrick','siding','batten','plaster','urbanGlass','far'].includes(name)){
        const a=rgb(col),r=rgb(want)
        if(['r','g','b'].every(k=>Math.abs(a[k]-r[k])<=r[k]*.045+.0002)&&
           args.slice(0,4).filter(Boolean).every(p=>{
             const pt=b.worldPoint(...p),x=pt.x-e.cx,z=pt.z-e.cz
             const d=x*e.nx+z*e.nz
             return d<.04&&d>-.5&&Math.abs(x*e.nz-z*e.nx)<e.w*.5+.04
           }))hits++
      }
      return face(name,col,...args)
    }
    withSeed(seed,()=>{
      const lines=edges(outline)
      if(!attachedHomes(b,m,outline,lines,swatch))
        residence(b,m,outline,lines,m.r[2]*.1,null,swatch)
    })
    assert(hits,'Missing '+want.toString(16)+' on '+id+' at level '+level)
    return b.finish().parts
  }
  for(const level of [0,1,2]){
    const next=mesh(level,tone)
    // Changing only the paint must preserve every position, normal,
    // UV, index and material. A measured course is separate evidence,
    // so retain its signed endpoints while testing the original hue.
    const prior=cover?skin.body:review?.[7]??(record[1]===stamp?record[17]:skin.body)
    if(q.profile){
      assert(panelFinish(samples,e,skin,m.r[2]))
      assert.equal(panelFinish([{...q,x:q.x+1}],e,skin,m.r[2]),undefined)
      assert.equal(panelFinish(samples,e,skin,m.r[2]+1),undefined)
    }
    samples[0]=q.profile?{...q,tone:prior}:{...q,x:q.x+1}
    let old
    try{old=mesh(level,prior)}finally{samples[0]=q}
    assert.equal(next.length,old.length)
    let changed=false
    for(let i=0;i<next.length;i++){
      const {c:after,...a}=next[i],{c:before,...b}=old[i]
      assert.deepEqual(a,b)
      if(after.some((x,j)=>x!==before[j]))changed=true
    }
    assert(changed)
    totals.meshes++
  }
  const archive=withSeed(seed,()=>finishes(m,layout?.period,swatch,true))
  const row=m.r.slice(0,15)
  row[5]=swatch
  row[9]=[archive.body,archive.salt,archive.period==='villa'?11:archive.brick?15:archive.bungalow?13:12]
  const city=blocks([[m.s.i,m.s.j,[row]]])
  streetPaint(city)
  const n=verify(city)
  assert.equal(n,id===4100454?2:id===-157243307433?4:1,String(id))
  totals.direct+=n
  pages.add(m.s.i+'_'+m.s.j)
}
for(const key of pages){
  const file=new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  totals.packed+=verify(outlook(raw).city)
}
assert.equal(totals.packed,totals.direct)
console.log(totals)
