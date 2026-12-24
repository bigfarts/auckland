// Exercise all retained openings plus stale source, near, medium and horizon cases.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {roadPage} from '../src/auckland/outlook-routes.js'
import {roadLayers,raster} from '../src/auckland/paving.js'
import {parkingSurface} from '../src/auckland/parking-surface.js'
import {parkingCutouts,cutoutCover} from '../src/auckland/parking-cutouts.js'
import {pathBounds,within} from '../src/auckland/world-math.js'
import survey from '../scripts/auckland/parking-cutouts.json' with {type:'json'}

const {world,area,get}=district()
const pages=new Set()
const moved=(s,i)=>{
  const a=s.a.slice()
  a[i]=structuredClone(a[i])
  a[i][2][0]++
  return {...s,a}
}
const local=(s,p)=>p.map((v,i)=>v-(i%2?s.z:s.x)*10)
const counts={islands:0,gardens:0,panels:0,guards:0,sheets:0,centres:0,draws:0}
for(const [,kind,copies] of survey.islands){
  let points
  for(const [key,lot,,id] of copies){
    pages.add(key)
    const s=get(key),p=s.a[id][2],{areas,cuts}=parkingSurface(s)
    assert.equal(areas[lot],1)
    assert(cuts[lot].holes.includes(p))
    const coords=p.map((v,i)=>v+(i%2?s.z:s.x)*10)
    if(points)assert.deepEqual(coords,points)
    points=coords
    assert(!parkingCutouts(moved(s,lot),areas)[lot])
    const remaining=parkingCutouts(moved(s,id),areas)[lot]?.holes??[]
    assert.deepEqual(remaining,cuts[lot].holes.filter(h=>h!==p))
    assert(!parkingCutouts(s,areas.slice().fill(2,lot,lot+1))[lot])
  }
  counts.islands++
  if(kind==='garden')counts.gardens++
}
for(const [,,copies,finish,upper,paths]of survey.decks){
  for(const [key,index]of copies){
    pages.add(key)
    const s=get(key),{areas,cuts}=parkingSurface(s)
    assert.equal(areas[index],0)
    assert.deepEqual(cuts[index],{finish,holes:paths.map(p=>local(s,p))})
    assert(!parkingCutouts(moved(s,index),areas)[index])
    assert(!parkingCutouts(s,areas.slice().fill(1,index,index+1))[index])
    if(upper){
      const [i]=upper
      assert.equal(areas[i],1)
      assert(!cuts[i])
      assert(!parkingCutouts(moved(s,i),areas)[index])
      assert(!parkingCutouts(s,areas.slice().fill(0,i,i+1))[index])
      counts.guards++
    }
  }
  counts.panels+=paths.length
}
for(const key of pages){
  const s=get(key),{cuts}=parkingSurface(s)
  const land=new Uint8Array(90000).fill(15),cover=s.cover.slice()
  cutoutCover(s,cuts,land)
  const ids=new Set()
  for(const {holes} of Object.values(cuts))for(const p of holes){
    const {a,b,c,d}=pathBounds(p,.1)
    for(let j=Math.max(0,Math.ceil((b-2)/4));j<300&&j*4+2<=d;j++)
      for(let i=Math.max(0,Math.ceil((a-2)/4));i<300&&i*4+2<=c;i++)
        if(within(p,i*4+2,j*4+2,.1))ids.add(i+j*300)
  }
  assert.equal(land.filter(v=>v!==15).length,ids.size)
  for(const k of ids)assert.equal(land[k],cover[k]>14?2:5)
  assert.deepEqual(s.cover,cover)
  counts.centres+=ids.size
  counts.sheets++
}
assert.equal(counts.islands,35)
assert.equal(counts.gardens,11)
assert.equal(counts.panels,4)
assert.equal(counts.guards,1)
assert.equal(counts.sheets,28)
assert(counts.centres>500)

// Preserve the walks, the curved ventilation inset and the marked upper lot.
function open(key,index,x,z){
  const s=get(key)
  assert(within(s.a[index][2],x-s.x,z-s.z,.1))
  return parkingSurface(s).cuts[index].holes.some(p=>within(p,x-s.x,z-s.z,.1))
}
for(const [key,i] of [['0_-1',74],['1_-1',80]]){
  assert(open(key,i,1145,-416))
  assert(open(key,i,1165.6,-433.6))
  assert(open(key,i,1185,-445))
  assert(!open(key,i,1172.4,-440.1))
  assert(!open(key,i,1176,-426))
}
assert(open('2_0',19,2460,601))
assert(!open('2_0',19,2444,580))
assert(within(get('2_0').a[25][2],44,580,.1))

// Inspect the original worker paths in metres before the canvas transform.
const fills=[],clips=[]
class Probe{
  getContext(){return this}
  getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)}}
  createImageData(w,h){return this.getImageData(0,0,w,h)}
  putImageData(){}
  createLinearGradient(){return {addColorStop(){}}}
  createRadialGradient(){return {addColorStop(){}}}
  quadraticCurveTo(){}
  bezierCurveTo(){}
  strokeRect(){}
  clearRect(){}
  resetTransform(){}
  getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}}
  beginPath(){this.loops=[]}
  moveTo(x,z){this.loops.push([x,z])}
  lineTo(x,z){
    if(this.loops.length)this.loops.at(-1).push(x,z)
    else this.moveTo(x,z)
  }
  stroke(){}
  setTransform(){}
  transform(){}
  translate(){}
  scale(){}
  roundRect(){}
  rotate(){}
  save(){}
  restore(){}
  rect(){}
  arc(){}
  ellipse(){}
  closePath(){}
  setLineDash(){}
  fillRect(){}
  measureText(t){return {width:t.length*21}}
  fillText(){}
  strokeText(){}
  fill(rule){if(rule==='evenodd')fills.push([this.fillStyle,this.loops])}
  clip(rule){if(rule==='evenodd')clips.push(this.loops)}
  drawImage(){}
}

const saved=globalThis.OffscreenCanvas
try{
  globalThis.OffscreenCanvas=Probe
  for(const [key,index,x,z] of [
    ['0_-1',74,1166,-434],['2_0',19,2462,602],
    ['3_13',22,3714,16500],['9_13',1,11897,15970]
  ]){
    area(x,z,155)
    const s=get(key),p=s.a[index][2],{areas,cuts}=parkingSurface(s)
    const cut=cuts[index],rings=[p,...cut.holes]
    const encoded=(paths,baseX,baseZ)=>paths.map(q=>q.map((v,i)=>Math.round((v-(i%2?baseZ:baseX))*10)))
    function matches(paths,baseX,baseZ){
      if(paths.length!==rings.length)return false
      const coords=encoded(paths,baseX,baseZ)
      return coords.every((q,j)=>q.length===rings[j].length&&q.every((v,i)=>v===rings[j][i]))
    }
    for(const [size,level]of [[60,0],[48,1],[120,1],[120,2]]){
      const b=new District(world,x-size*.5,z-size*.5,size,level,1)
      const a=roadLayers(b).areas.find(q=>q.p===p)
      assert.equal(a.parking,areas[index])
      assert.equal(a.holes,cut.holes)
      fills.length=clips.length=0
      raster(b,128)
      const draw=fills.find(([,paths])=>matches(paths,s.x,s.z))
      assert(draw)
      if(cut.finish<0){
        assert.equal(draw[0],'#00c400')
        if(size<120)assert(clips.some(paths=>matches(paths,s.x,s.z)))
      }
      counts.draws++
    }
    fills.length=0
    const file=new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url)
    const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
    const n=1204,map=roadPage(raw,n)
    assert.equal(fills.some(([,paths])=>matches(paths,0,0)),areas[index]===1)
    if(!areas[index])assert([2,5].includes(map[x-s.x+2+(z-s.z+2)*n]&15))
  }
}finally{globalThis.OffscreenCanvas=saved}
console.log(counts)
