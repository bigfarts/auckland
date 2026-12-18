// Actual stream surfaces and both street directions through Pakūranga.
// Run with node test/terrain-pakuranga.mjs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {within} from '../src/auckland/world.js'
import {buildRidge} from '../src/auckland/ridge.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {shapeHash} from '../src/auckland/architecture-clearance.js'
import {formerParcels,activePakuranga,pakurangaRanges} from '../src/auckland/terrain-pakuranga-survey.js'
import {streetsNear,routePart,along} from '../src/auckland/junctions.js'
import {pakurangaStation as frame,pakurangaPoint as wp,pakurangaAxes as uv,
  pakurangaSpans as spans,pakurangaRows as rows,pakurangaStart as start,
  pakurangaEnd as end,pakurangaLights,pakurangaSeal} from '../src/auckland/terrain-pakuranga.js'
import {pakurangaMesh} from '../src/auckland/terrain-pakuranga-mesh.js'
import {pakurangaSupports} from '../src/auckland/terrain-pakuranga-piers.js'

const {world,area,get}=district()
area(10731,6590,610)
const raw=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))

// The historical sheets are still the source of record. Ensure both
// current directions exist, every dropped packet matches its original
// checksum and no retained triangle uses a removed vertex.
let superseded=0
for(const i of [8,9]){
  const key=i+'_5',sheet=raw('sheets/'+key)
  const original=JSON.parse(sheet.subarray(-sheet.readUInt32LE(16)))
  assert(activePakuranga(i,5,original.r))
  for(const id of [723015462,1107687998]){
    assert(!activePakuranga(i,5,original.r.filter(r=>r[0]!==id)))
  }
  const packet=raw('outlook/'+key)
  const offset=16+14*packet.readUInt32LE(8)
  const n=packet.readUInt32LE(offset),size=packet.readUInt32LE(offset+4)
  const p=packet.subarray(offset+8),replaced=new Uint8Array(n)
  const corrected=get(key)
  for(const [id,first,count,hash] of formerParcels[i][2]){
    assert(original.b.some(a=>a[0]===id)&&!corrected.b.some(a=>a[0]===id))
    assert.equal(shapeHash(p,n,first,count),hash)
    assert(!replaced.subarray(first,first+count).some(Boolean))
    replaced.fill(1,first,first+count)
    superseded++
  }
  const ranges=pakurangaRanges(i,5,p,n,size,null,shapeHash)
  assert.equal(ranges.length,formerParcels[i][2].length)
  assert.equal(pakurangaRanges(i,5,p,n,size+1,null,shapeHash),null)
  let prior=0
  for(let k=0;k<size;k+=3){
    const a=prior+=p.readInt8(16*n+k),b=prior+=p.readInt8(16*n+k+1),c=prior+=p.readInt8(16*n+k+2)
    assert(replaced[a]===replaced[b]&&replaced[b]===replaced[c])
  }
  const {city}=outlook(packet)
  assert(!city.index.some(j=>replaced[j]))
}
assert.equal(superseded,31)
assert.equal(spans.length,18)
assert.equal(pakurangaSupports.length,16)
assert.equal(pakurangaLights.length,36)
for(let j=1;j<spans.length;j++){
  const len=spans[j]-spans[j-1]
  assert(len>27&&len<=40)
}
// Independent western bearings traced from the orthophoto.
for(const [u,x,z] of [[390.78,10675.917,6660.487],[430.63,10645.788,6686.399],
  [509.27,10578.496,6725.005],[587.3,10503.291,6744.286]]){
  const p=frame(u)
  assert(Math.hypot(p.x-x,p.z-z)<.11)
}

// The construction-era surface included fill higher than the finished
// approach deck. Check the triangles after simplification, including
// the 132 mm raised layer used for the middle-distance ground.
let ridge=0,cover=Infinity
for(const edge of [start,end]){
  const dir=edge===start?1:-1,{x,z}=frame(edge)
  const ring=[]
  pakurangaSeal({beginPath(){},moveTo(x,z){ring.push(x,z)},lineTo(x,z){ring.push(x,z)},
    closePath(){},fill(){}},x,z,62,1)
  assert.equal(ring.length,20)
  for(let offset=-6;offset<6;offset+=.5)for(const v of [-6.41,-3,0,3,6.41]){
    const [x,,z]=wp(edge+dir*offset,v)
    assert(within(ring,x,z))
  }
  for(const quality of [0,1,2]){
    const rays=new Map()
    for(let d=.002;d<38;d+=.38)for(let v=-8.66;v<=8.66;v+=.433){
      const [x,y,z]=wp(edge+dir*d,v)
      const ox=240*Math.floor(x/240),oz=240*Math.floor(z/240),id=ox*65536+oz
      if(!rays.has(id)){
        const b=new District(world,ox,oz,240,2,quality),g=buildRidge(b)
        b.batches.set('ridge',{p:g.position,i:g.index,n:g.normal,u:g.albedo})
        rays.set(id,districtHeights([b]))
      }
      let height=-Infinity
      rays.get(id)(x,z,(_,h)=>{height=Math.max(height,h)})
      assert(Number.isFinite(height)&&height<y-.015)
      cover=Math.min(cover,y-height)
      ridge++
    }
  }
}
const key=(x,z)=>Math.floor(x/60)*32768+Math.floor(z/60)
const blocks=new Set(rows.map(({x,z})=>key(x,z)))
const eye={x:0,y:0,z:0}
const path=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),view:{camera:{position:eye}},
  gardenSteps:{at:()=>-Infinity,rebuild(){}},stats:{compile:0},ready:[],reindex:true,groups:new Map()
})
function build(level){
  const tiles=new Map()
  for(const id of blocks){
    const b=new District(world,Math.floor(id/32768)*60,id%32768*60,60,level,1)
    pakurangaMesh(b)
    const g=b.batches.get('bridgeRoad')
    if(g)assert.equal(g.p.length*4,g.lining.length*3)
    if(!level)path.groups.set(id,{solids:b.obstacles})
    tiles.set(id,districtHeights([b]))
  }
  // Pier heads and curves can extend beyond the owner's page.
  return (x,z,fn)=>{
    for(let i=Math.floor((x-14)/60);i<=Math.floor((x+14)/60);i++)
      for(let j=Math.floor((z-14)/60);j<=Math.floor((z+14)/60);j++)
        tiles.get(i*32768+j)?.(x,z,fn)
  }
}
let ray,checked=0,peak=0
for(const level of [2,1,0]){
  ray=build(level)
  for(let u=start+.026;u<end;u+=1.167){
    const p=frame(u)
    for(const s of [-1,1])for(const v of [p.median+1.29,p.median+5.791,p.half-1.031]){
      const [x,y,z]=wp(p,s*v)
      const crossing=world.bridges.at(x,z,world.terrain(x,z),y)
      assert(crossing?.route.pakuranga)
      let support=Infinity
      ray(x,z,(kind,h)=>{
        if(kind==='bridgeRoad')support=Math.min(support,Math.abs(h-crossing.height-.052))
        if(kind==='pierFace'||kind==='paint')assert(h-y<.049||h-y>4.5)
      })
      assert(support<.019,'Gap in deck '+[level,u,v,s,support])
      peak=Math.max(peak,support)
      checked++
    }
  }
  if(level<2){
    for(let i=1;i<spans.length;i++){
      const p=frame((spans[i-1]+spans[i])*.5)
      for(let j=0;j<8;j++){
        const [x,y,z]=wp(p,(j-3.5)*2.184)
        let underside=false
        ray(x,z,(kind,h)=>{if(kind==='pierFace'&&Math.abs(y-h-1.554)<.023)underside=true})
        assert(underside,'Missing girder '+[i,j])
      }
    }
  }
}
path.apply(1)

// Check the actual motion envelopes under the bearing seats, through
// the lower medians and around both curves. A single square metre
// directly under each wheel path would miss a protruding pier.
let lower=0,upper=0,headroom=Infinity,verge=Infinity,bounce=0
const graph=streetsNear(world,10731,6590,480)
for(const e of graph.links.values()){
  if(!uv(e.a.x,e.a.z)&&!uv(e.b.x,e.b.z))continue
  for(const {next} of e.tips.length?e.tips:[{next:null}]){
    const part=routePart(world,e,next)
    let prev
    for(let s=0;s<part.length;s+=.247){
      const p=along(part,s),q=uv(p.x,p.z)
      if(!q||q.u<start||q.u>end)continue
      if(prev)bounce=Math.max(bounce,Math.abs(prev.y-p.y))
      prev=p
      if(Math.abs(q.v)>q.half+1.02)continue
      const above=Math.abs(p.y-q.y)<1.04
      assert.equal(above,e.name==='Rā Hihi','Changed road level on '+[e.id,s,q.u,p.y])
      if(above){
        const edge=Math.min(Math.abs(q.v)-q.median,q.half-.638-Math.abs(q.v))-1
        assert(edge>1.08&&Math.abs(q.y-p.y)<.012)
        verge=Math.min(verge,edge)
        upper++
      }else{
        const a=along(part,s-1.326),c=along(part,s+1.326)
        const dx=c.x-a.x,dz=c.z-a.z,l=Math.hypot(dx,dz)
        for(const side of [-1,0,1]){
          const x=p.x+side*dz/l,z=p.z-side*dx/l
          ray(x,z,(kind,y)=>{
            if(y<=p.y+.032)return
            headroom=Math.min(headroom,y-p.y)
            assert(y-p.y>5.5,'Low clearance '+[e.id,x,z,kind,y-p.y])
          })
        }
        lower++
      }
    }
  }
}
assert(upper>5800&&lower>2100&&headroom<10&&bounce<.033)

// Use both controller directions on six upper tracks and on the
// mapped foot and cycle paths occupying the same horizontal space.
let walked=0,step=0,paths=0
function walk(points,above){
  let prior=null
  for(const [x,z] of points){
    const [a,c]=toVilla(x,z),ground=world.terrain(x,z)
    if(prior===null&&!above)prior=ground-home.alt
    const y=path.floor(a,c,prior)
    if(prior!==null){
      step=Math.max(step,Math.abs(y-prior))
      assert(!path.blocked(a,c,prior),'Blocked route at '+[x,z,y+home.alt])
    }
    if(above)assert(Math.abs(y+home.alt-uv(x,z).y)<.09)
    else assert(y+home.alt<ground+.25)
    eye.x=a;eye.z=c;eye.y=y+1.67;prior=y
    walked++
  }
}
for(const v of [-7.86,-5.8,-2.16,2.16,5.8,7.86]){
  const route=[]
  for(let u=start-1;u<=end+1;u+=.196){
    const [x,,z]=wp(u,v)
    route.push([x,z])
  }
  walk(route,true)
  walk(route.reverse(),true)
}
for(const r of world.segments(10731,6590,552)){
  if(r.k<11||r.k>13||r.flags&2||!uv(r.ax,r.az)&&!uv(r.bx,r.bz))continue
  const m=Math.ceil(r.len/.247)
  for(const v of [-.583,0,.583]){
    const chain=[]
    for(let i=0;i<=m;i++){
      chain.push([r.ax+(r.bx-r.ax)*i/m+v*r.tz,r.az+(r.bz-r.az)*i/m-v*r.tx])
    }
    walk(chain,false)
    walk(chain.reverse(),false)
  }
  paths++
}
assert(walked>75000&&paths>60&&step<.23)
console.log('Rā Hihi',{superseded,spans:spans.length-1,checked,peak,upper,lower,
  headroom,verge,bounce,walked,paths,step,ridge,cover})
