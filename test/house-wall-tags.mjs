// Check appearance at both walking levels, direct and archived skyline.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {hash,pathBounds} from '../src/auckland/world.js'
import {rgb,withSeed} from '../src/mesh.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {roofColour} from '../src/auckland/homes.js'
import {housePeriod} from '../src/auckland/architecture-front.js'
import {finishes,residence} from '../src/auckland/architecture-residence.js'
import {appearanceFor} from '../src/auckland/architecture-appearance.js'
import {mappedWall,mappedPanel} from '../src/auckland/architecture-house-wall.js'
import {houseWalls} from '../src/auckland/architecture-house-wall-data.js'
import {streetPaint} from '../src/auckland/architecture-home-colour.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'

const {world,get,area}=district()
const totals={homes:0,materials:0,colours:0,newMaterials:0,meshes:0,direct:0,packed:0}
const pages=new Set(),expected=new Map()
function verify(city,packed){
  const visible=new Uint8Array(city.colour.length/4)
  for(const i of city.index)visible[i]=1
  const hits=new Map()
  const {colour:c,position:v}=city
  for(let k=0;k+15<c.length;k+=4){
    if(!visible[k/4])continue
    const code=c[k+3],salt=city.uv[k>>1]-1
    if(c[k+7]!==code+32||c[k+11]!==code+96||c[k+15]!==code+64)continue
    const tag=mappedPanel(city,k,salt)
    if(!tag)continue
    if(code!==146&&tag.form!=null)assert.equal(code,128+tag.form)
    for(let j=k;j<k+16;j+=4){
      const body=(c[j]<<16)+(c[j+1]<<8)+c[j+2]
      if(tag.tone!=null)assert.equal(body,tag.tone)
      if(!packed&&code!==146)assert.equal(body,expected.get(tag).body)
    }
    assert.equal(mappedPanel(city,k,(salt+1)%59),undefined)
    const at=k/4*3+5,old=v[at]
    v[at]+=packed?3:.1
    assert.equal(mappedPanel(city,k,salt),undefined)
    v[at]=old
    hits.set(tag,(hits.get(tag)||0)+1)
    k+=12
  }
  return hits
}

function walking(m,q,seed){
  area(m.x,m.z,202)
  const outline=corners(m.r[1],m.s),wall=q.material==='archBrick'?'homeBrick':q.material
  for(const level of [0,1]){
    const b=new District(world,m.x-30,m.z-30,60,level,1)
    const face=b.face.bind(b),target=rgb(q.body)
    let found=false
    b.face=(name,colour,...args)=>{
      if(name===wall){
        const c=rgb(colour)
        if(['r','g','b'].every(k=>Math.abs(c[k]-target[k])<.046*target[k]+.0002)){
          found=true
          if(name==='archBlock'){
            const [a,u,v,,uv]=args
            assert(Math.abs(u[0]-a[0]-(uv[2]-uv[0]))<1e-6)
            assert(Math.abs(v[1]-u[1]-(uv[5]-uv[3]))<1e-6)
          }
        }
      }
      face(name,colour,...args)
    }
    withSeed(seed,()=>residence(b,m,outline,edges(outline),m.r[2]*.1,null,roofColour(m.r[5])))
    assert(found,'Missing '+wall+' on '+m.id+' at '+level)
    for(const part of b.finish().parts){
      assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite))
      assert(part.i.every(k=>k<part.p.length/3))
    }
    totals.meshes++
  }
}

for(const [id,,,kind,material,tone,i,j,salt,form] of houseWalls){
  const key=Math.floor(i/20)+'_'+Math.floor(j/20),s=get(key)
  pages.add(key)
  const r=s.b.find(q=>q[0]===id)
  assert(r,String(id))
  const m={...pathBounds(r[1],.1,s.x,s.z),id,r,s},tag=mappedWall(m)
  assert(tag,String(id))
  assert.equal(mappedWall({...m,r:[r[0],[r[1][0]+1,...r[1].slice(1)],...r.slice(2)]}),undefined)
  assert.equal(mappedWall({...m,x:m.x+60}),undefined)
  assert.equal(mappedWall({...m,r:[...r.slice(0,6),kind===1?2:1,...r.slice(7)]}),undefined)
  const seed=hash(m.x,m.z,id),period=housePeriod(null,m)
  const choose=archive=>withSeed(seed,()=>finishes(m,period,roofColour(r[5]),archive))
  const p=choose(false),prior=appearanceFor(id)
  assert(p.mappedWall&&p.salt%59===salt)
  if(tone!=null){totals.colours++;assert.equal(p.body,tone)}
  if(material){
    totals.materials++
    assert.equal(p.material,material)
    assert.equal(p.brick,material==='archBrick')
    assert.equal(form,p.period==='villa'?11:p.brick?15:p.bungalow?13:12)
    if(!prior?.finish)totals.newMaterials++
  }
  if(!prior?.finish&&prior?.wall==null)walking(m,p,seed)
  const row=r.slice(0,15),archive=choose(true)
  row[5]=archive.roof
  row[9]=[archive.body,archive.salt,archive.period==='villa'?11:archive.brick?15:archive.bungalow?13:12]
  const city=blocks([[s.i,s.j,[row]]])
  expected.set(tag,{body:p.body,edges:edges(corners(r[1],s)).length,id})
  streetPaint(city)
  const count=verify(city,false).get(tag)??0
  // Roof folds can subdivide one wall into shorter segments. Leave
  // unmatched segments alone and require the same complete edges at
  // both scales. A colour update must account for the entire perimeter.
  assert(count>0,String(id))
  if(tone!=null)assert.equal(count,expected.get(tag).edges,String(id))
  expected.get(tag).edges=count
  totals.direct+=count
  totals.homes++
}

for(const key of pages){
  const file=new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  for(const [tag,n] of verify(outlook(raw).city,true)){
    const q=expected.get(tag)
    assert(q)
    assert.equal(n,q.edges,String(q.id))
    expected.delete(tag)
    totals.packed+=n
  }
}
assert.equal(expected.size,0)
assert(totals.newMaterials&&totals.colours)
assert.equal(totals.packed,totals.direct)
console.log(totals,pages.size,'sheets')
