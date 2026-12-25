import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {oldStages} from '../src/auckland/architecture-bandstands-shell.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {treesIn} from '../src/auckland/forest.js'
import {finishSources} from './wgsl-finish.mjs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {dwelling,frontage} from '../src/auckland/architecture-front.js'
import {insideArcade} from '../src/auckland/architecture-walk.js'
import {domain,zoo,cornwall,stage,bandSite,platformFloor,bandstandApproach} from '../src/auckland/architecture-bandstands-plan.js'
import {parkStage} from '../src/auckland/architecture-bandstands.js'

for(const {fragment} of finishSources('archSlate')){
  assert(fragment.includes('let scalloped = p.x < -128f;'))
  assert(fragment.includes('let banded = p.x > 128f;'))
}

const {world,area}=district()
for(const s of [domain,zoo,cornwall,stage]){
  const [x,z,a]=s.axis
  area(x,z,132)
  const m=[...world.houses(x,z,12)].find(q=>q.id===s.id)
  const {r}=m
  assert.equal(bandSite(r),s)
  assert(!bandSite([m.id,r[1],r[2]+1]))
  assert(!bandSite([m.id+1,r[1],r[2]]))
  assert(!bandSite([m.id,r[1].slice(2),r[2]]))
  assert(!dwelling(r))
  assert(!frontage({region:world},m))
  assert(insideArcade(m,x,z,.22,world))
  assert.equal(platformFloor(x,z,world),s.deck)
  assert.equal(platformFloor(x,z,{houses:()=>[]}),null)
  const pt=(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
  if(s===domain){
    const approach=m.s.r.find(q=>q[0]===586404604)
    const step=m.s.r.find(q=>q[0]===586404605)
    assert.deepEqual(approach[7],[21683,5845,21551,5607,21490,5529])
    assert.deepEqual(step[7],[21703,5878,...approach[7].slice(0,2)])
    assert.equal(step[1],14)
    assert.equal(step[2],275)
    assert.equal(approach[2],392)
    const changed={b:[r],r:[[586404604,12,156,2,2048,50,'',[21683,5845,21490,5530]],
      [586404605,14,163,2,0,50,'',step[7]]]}
    const snapshot=structuredClone(changed)
    bandstandApproach(changed)
    assert.deepEqual(changed,snapshot)
    // Independent left/right edge samples on the middle of the path.
    for(const [v,l,h] of [[13.45,-1.95,1.99],[17.3,-2.10,1.91],[20.6,-2.1,1.91],[23.9,-2.06,1.8]]){
      for(const u of [l,h]){
        const near=world.roadAt(...pt(u,v),3,q=>q.id===586404604)
        assert(near&&Math.abs(near.d-near.road.half)<.14)
      }
    }
  }
  let solids,peak,control
  const counts=[]
  for(const level of [0,1,2,0]){
    const b=new District(world,Math.floor(m.x)-1,Math.floor(m.z)-1,3,level,1)
    if(counts.length===3)homes(b)
    else assert(parkStage(b,r))
    const data=b.finish()
    let n=0,high=-Infinity,atDeck=0,scales=0
    for(const {i,p,n:normal,u,id} of data.parts){
      assert(i.every(t=>t<p.length/3)&&p.every(Number.isFinite)&&u.every(Number.isFinite))
      if(id==='archSlate')for(let k=0;k<u.length;k+=2){
        const along=u[k]*.615
        if(s===domain){
          assert(Math.abs(along+256)<2.01&&u[k+1]>=0)
          scales++
        }else assert(Math.abs(along)<128)
      }
      assert(!['urbanGlass','housePane','retailGlass','siding'].includes(id))
      for(let k=0;k<p.length;k+=3){
        assert(Math.hypot(normal[k],normal[k+1],normal[k+2])>=124)
        high=Math.max(high,p[k+1])
        if(Math.abs(p[k+1]-s.deck)<.001)atDeck++
      }
      n+=i.length/3
    }
    assert.equal(scales,s===domain?8*16*4:0)
    assert(atDeck>5&&high>s.deck+5)
    peak??=high
    assert.equal(high,peak)
    counts.push(n)
    solids??=b.obstacles
    assert.deepEqual(b.obstacles,solids)
  }
  assert.equal(counts.pop(),counts[0])
  assert(counts.every((n,i)=>n<[20000,15000,4500][i]))
  const position={}
  const walker=Object.assign(Object.create(Stream.prototype),{
    world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
    groups:new Map([[1,{solids}]]),reindex:true,ready:[],stats:{compile:0},
    view:{camera:{position}},gardenSteps:{rebuild(){},at(){return -Infinity}}
  })
  walker.apply()
  let rise=0,samples=0
  function walk(line){
    for(const path of [line,line.slice().reverse()]){
      let prior=null
      for(let k=1;k<path.length;k++){
        const [p,q]=path[k-1],[t,v]=path[k]
        const count=Math.ceil(Math.hypot(p-t,q-v)*20)
        for(let j=0;j<=count;j++){
          const u=p+(t-p)*j/count,w=q+(v-q)*j/count
          const [x,z]=toVilla(...pt(u,w))
          const h=walker.floor(x,z,prior)
          if(prior!=null){
            if(Math.abs(h-prior)>rise){rise=Math.abs(h-prior);control=[u,w,h+home.alt,prior+home.alt]}
            assert(!walker.blocked(x,z,prior),'Blocked '+[m.id,u,w,h+home.alt])
          }
          position.x=x;position.z=z
          prior=h
          samples++
        }
      }
    }
  }
  const rot=(j,u,v)=>[u*Math.cos(j*Math.PI/4)+v*Math.sin(j*Math.PI/4),
    -u*Math.sin(j*Math.PI/4)+v*Math.cos(j*Math.PI/4)]
  for(const d of [-.19,0,.19]){
    if(s===stage){
      walk([[-6.83+d,7.7],[-6.83+d,-1.92],[d,-1.92],[d,4.7]])
      walk([[6.17+d,-4.57],[6.17+d,-.79],[1.81,-.79]])
    }
    else if(s===cornwall)for(let j=0;j<8;j++){
      walk([rot(j,d,13.25),rot(j,d,j%2?0:4.984)])
    }
    else walk([[d,s===domain?30.54:8.2],[d,0],[d,-2.95]])
  }
  for(const [u,v] of s===stage?[[s.right,0],[s.left,1],[s.ramp.left,1],[0,s.back]]:
    s===cornwall?[[0,s.post],[-s.post,0]]:[[0,-s.post],[s.post,0],[s.stair.half+.13,s.rim+.46]]){
    const eye=toVilla(...pt(0,0))
    position.x=eye[0];position.z=eye[1]
    assert(walker.blocked(...toVilla(...pt(u,v)).slice(0,2)),'Missing collision '+[s.id,u,v])
  }
  assert(rise<.204,'Step height '+[s.id,rise,...control])
  // Compare to the upper grass/paving triangles, including the coarse
  // mesh one zoom out. Test actual geometry clearance, not just DTM.
  for(const level of [0,1]){
    const b=new District(world,Math.floor(x)-15,Math.floor(z)-15,30,level,1)
    for(let i=-38;i<=38;i++)for(let j=-38;j<=38;j++){
      const [u,v]=pt(i*.32,j*.32),y=platformFloor(u,v,world)
      if(y!=null)assert(groundAt(b,u,v)+.137<y,'Ground clip '+[s.id,i,j,y])
    }
  }
  if(s.court)for(let i=Math.floor((x-13)/60);i<=Math.floor((x+13)/60);i++)
    for(let j=Math.floor((z-13)/60);j<=Math.floor((z+13)/60);j++){
      const b=new District(world,60*i,60*j,60,0,1)
      treesIn(b)
      for(const t of b.crowns)if(t.form==='flax'||t.form==='shrub')
        assert(Math.hypot(t.x+b.ox-x,t.z+b.oz-z)>s.court)
    }

  const i=Math.floor(x/1200),j=Math.floor(z/1200)
  const file=new URL('../Auckland-data/outlook/'+i+'_'+j+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  const start=16+raw.readUInt32LE(8)*14,p=raw.subarray(start+8)
  const n=raw.readUInt32LE(start),len=raw.readUInt32LE(start+4)
  const rows=oldStages(i,j,p,n,len,null)
  const [{first,end,platform}]=rows
  assert.equal(platform,s)
  assert.equal(oldStages(i,j,p,n,len,rows),rows)
  assert.equal(oldStages(i,j,p,n+1,len,null),null)
  const city=outlook(raw,false).city
  assert(city.index.every(k=>k<first||k>=end))
  const far=blocks([[i,j,[r]]]),offset=n
  let high=0
  for(let k=0;k<far.position.length;k+=3)high=Math.max(high,far.position[k+1])
  assert(Math.abs(high-peak)<.157)
  const pts=new Set()
  for(const k of city.index)if(k>=offset){
    const q=city.position
    pts.add([q[3*k],q[3*k+1],q[3*k+2]].join(','))
  }
  for(let k=0;k<far.position.length;k+=3){
    const q=far.position
    const xyz=[q[k]-i*1200-600,q[k+1],q[k+2]-j*1200-600]
    assert(pts.has(xyz.map(t=>Math.round(t*32)).join(',')),'Outlook mismatch '+s.id)
  }
  p[first]^=1
  assert.equal(oldStages(i,j,p,n,len,null),null)
  console.log(s.id,{counts,peak,far:far.index.length/3,solids:solids.length,samples,rise})
}
