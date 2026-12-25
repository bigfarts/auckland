// node test/sport-evening.mjs
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {fieldLights,trainingLights} from '../src/auckland/streetscape-field-kit.js'
import {turfLights} from '../src/auckland/streetscape-turf-lights.js'
import {fieldTurfs} from '../src/auckland/streetscape-field-turfs.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {clubAxis} from '../src/auckland/architecture-ostend-plan.js'
import {hockeyPoint} from '../src/auckland/architecture-hockey-centre-plan.js'
import {shopLights,kind} from '../src/auckland/night-lamps-data.js'
import {lampPool,lampBulb,lampReflection} from '../src/wgsl/lamps.wgsl.js'
import {home} from '../src/auckland/archive.js'

import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createLamps} from '../src/auckland/night-lamps.js'
import {weatherUniforms} from '../src/auckland/weather-uniforms.js'
import {toVilla} from '../src/auckland/archive.js'
import * as T from '../vendor/three/three.module.js'

async function stream(groups){
  const prior={window:globalThis.window,fetch:globalThis.fetch,location:globalThis.location}
  try{
    globalThis.window={localAssets:{"light/night-lamps.bin":"night-lamps.bin"}}
    globalThis.location={search:''}
    globalThis.fetch=async url=>{
      assert.match(String(url),/night-lamps\.bin/)
      return new Response(readFileSync(new URL('../public/assets/light/night-lamps.bin',import.meta.url)))
    }
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(),info={},uniforms={}
    const region={groups:new Map(),world:{}}
    const weather=weatherUniforms(new T.Vector3(0,1,0))
    const lamps=createLamps({scene,camera,info,uniforms,weather,region,invalidate(){}},0)
    weather.weatherMode.value=1
    lamps.update()
    assert.equal(uniforms.lampPower.value,0)
    assert.equal(info.lampCores,0)
    weather.nightLevel.value=1
    weather.localHours.value=19.5
    lamps.update()
    await lamps.ready
    lamps.update()
    assert(info.lampCount>100000)
    for(const [x,z,y] of [groups[0][0],groups.at(-1)[0]]){
      const [u,v]=toVilla(x,z)
      camera.position.set(u,y,v)
      lamps.update()
      const {lampCores, lampPools}=info
      for(const lights of groups)region.groups.set(lights,{canopyLights:lights,group:{visible:true}})
      for(let i=0;i<2;i++){
        lamps.update()
        assert.equal(info.lampShops,83)
        assert.equal(info.lampCores,lampCores+344)
        assert.equal(info.lampPools,lampPools)
      }
      for(const {group} of region.groups.values())group.visible=false
      lamps.update()
      assert.equal(info.lampCores,lampCores)
      assert.equal(info.lampShops,0)
      region.groups.clear()
    }
    weather.nightLevel.value=0
    lamps.update()
    assert.equal(uniforms.lampPower.value,0)
    assert.equal(info.lampCores,0)
  }finally{
    if(prior.window===undefined)delete globalThis.window
    else globalThis.window=prior.window
    globalThis.fetch=prior.fetch
    if(prior.location===undefined)delete globalThis.location
    else globalThis.location=prior.location
  }
}

// Horizontal grade approximation to the angular transfer in lampPool.
// Unitless relative dose before albedo, fog, exposure and occluders.
// This checks coverage and bounds, not measured photometric output.
function step(a,b,x){
  const t=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
const mix=(a,b,t)=>a+t*(b-a)
function dose(lights,x,z){
  let total=0
  for(const [a,b,,h,yaw,power,k] of lights){
    const dx=(x-a)/h,dz=(z-b)/h,r=dx*dx+dz*dz
    if(r>=16.81)continue
    const along=dx*Math.cos(yaw)-dz*Math.sin(yaw),f=dx*Math.sin(yaw)+dz*Math.cos(yaw)
    const nl=1/Math.sqrt(1+r),c=Math.max(.26,nl)
    const pair=k===14,low=pair?1:step(12.5,14,h)*(1-step(15,17.2,h))
    const standard=Math.max(.781,Math.min(1.211,18/h))
    const scale=Math.max(.78,Math.min(1.29,18/h))
    const centre=mix(1.19*standard,(pair?1.69:1.34)*scale,low)
    const width=mix(1.31*standard,(pair?1.946:1.46)*scale,low)
    const length=mix(1.797*standard,(pair?2.55:1.87)*scale,low)
    const cut=1-step(.42,1.31,((f-centre)/width)**2+(along/length)**2)
    const regular=step(.239,.431,nl)*(1+2.28*(1-nl))/(.27+.73*nl)
    const wide=step(.19,.305,nl)*(1-step(12.96,16.81,r))*.708/(c*c*(.29+.71*c))
    total+=power*1.07*cut*step(-.113,.456,f)*mix(regular,wide,low)*nl/(r+1.137)
  }
  return total
}
function grid(lights,x,z,c,s,l,w){
  const values=[]
  for(let i=1-l;i<l;i+=1)for(let j=1-w;j<w;j+=1)values.push(dose(lights,x+c*i-s*j,z+s*i+c*j))
  values.sort((a,b)=>a-b)
  return [dose(lights,x,z),values[0],values[values.length/10|0],values[values.length/2|0],values.at(-1)]
}

function coverage(pools){
  const fields=fieldTurfs.filter(([id])=>turfLights.some(r=>r.way===id))
  assert.equal(fields.length,6)
  for(const [id,...frame] of fields){
    const [centre,min,,median,peak]=grid(pools,...frame)
    assert(centre>.7&&median>.6&&peak<1.95,[id,centre,median,peak])
    if(id===295585327||id===999818138)assert(min>.45, min)
  }
  // Two lit grass pitches and one unlit southern neighbour.
  for(const [x,z] of [[8507,-64],[8439,-83]]){
    const [centre,lowest,,,peak]=grid(pools,x,z,.26,-.966,41,27)
    assert(lowest>.5&&centre>1&&peak<1.72,[centre,lowest,peak])
  }
  const [centre,,,,peak]=grid(pools,8475,42,.26,-.966,41,27)
  assert(centre===0&&peak<.1,[centre,peak])
  // Only synthetic turf under an active sports pool consumes the
  // shadow correction. Both RGBA8 and HDR stay within the slab tag.
  for(let i=0;i<=100;i++){
    const opacity=96/255+Math.min(i/100,.78)/68
    for(const a of [opacity,Math.round(opacity*255)/255]){
      assert(Math.abs(a-.375)<.014&&Math.abs(a-.3125)>.014)
    }
  }
}
for(const generate of [lampPool,lampBulb,lampReflection]){
  const {vertex,fragment}=generate({ENTRY_LIGHTS:1,LAMP_STEPS:3,LAMP_SHADOWS:0})
  assert.match(vertex+fragment,/smoothstep\(21\.5, 22\.0, u.localHours\)/)
  assert.match(vertex+fragment,/smoothstep\(15\.5, 16\.5, u.localHours\)/)
  if(generate===lampPool){
    assert.match(fragment,/if sportPool\(kind\) && slab > 0\.5/)
    assert.match(fragment,/max\(0\.26, light\.y\)/)
  }
}

const {world,area}=district()
const tiles=new Set(),clubTiles=new Set()
function own(x,z,r=1,club=false){
  for(let i=Math.floor((x-r)/60);i<=Math.floor((x+r)/60);i++)
  for(let j=Math.floor((z-r)/60);j<=Math.floor((z+r)/60);j++){
    const key=i+','+j
    tiles.add(key)
    if(club)clubTiles.add(key)
  }
}
for(const {x,z} of turfLights)own(x,z)
for(const [x,z] of [...trainingLights,...fieldLights])own(x,z)
own(...hockeyPoint(16,-44),61)
own(clubAxis[0]+29,clubAxis[1]+37,59,true)

function packet(a,rows){
  assert.equal(a.length,rows.length*8)
  rows.forEach(([x,z,y,h,yaw,power,k],i)=>{
    const [u,v]=toVilla(x,z)
    const angle=yaw-home.angle
    const type=k===13?kind.sportLens:k===14?kind.pairedSport:kind.sport
    const expected=[u,y-home.alt,v,h,Math.sin(angle),Math.cos(angle),type,power]
    assert(h>9&&h<27&&power>0&&power<=1)
    expected.forEach((n,j)=>assert(Math.abs(a[8*i+j]-n)<(j<3?.002:.00001)))
  })
}

let previous
for(const level of [0,1,2]){
  const blocks=[]
  for(const key of tiles){
    const [i,j]=key.split(',').map(Number)
    const x=i*60,z=j*60
    area(x+30,z+30,158)
    const b=new District(world,x,z,60,level,1)
    if(clubTiles.has(key))homes(b)
    streetscape(b)
    const group=(b.canopyLights??[]).filter(r=>r[6]>=12&&r[6]<=14)
    if(group.length)blocks.push(group)
    assert(group.length<=40)
  }
  const rows=blocks.flat(),heads=rows.filter(r=>r[6]===13),pools=rows.filter(r=>r[6]!==13)
  assert.equal(new Set(rows.map(q=>[q[6],...q.slice(0,3)].map(v=>v.toFixed(3)).join(','))).size,rows.length)
  assert.equal(blocks.length,58)
  assert.equal(pools.length,83)
  assert.equal(pools.filter(r=>r[6]===14).length,8)
  assert.equal(heads.length,344)
  for(const [x,z] of [...trainingLights,...fieldLights]){
    assert(pools.some(q=>Math.hypot(q[0]-x,q[1]-z)<2&&q[6]===12))
  }
  for(const [x,z,y,,a] of heads){
    assert(pools.some(([u,v,h,,b])=>Math.hypot(u-x,v-z)<2.65&&Math.abs(y-h)<4.8&&Math.cos(a-b)>.829))
  }
  let doubled=0
  for(const p of pools)for(const q of pools){
    if(p!==q&&Math.hypot(p[0]-q[0],p[1]-q[1])<1.5){
      assert(Math.cos(p[4]-q[4])<-.35)
      doubled++
    }
  }
  assert.equal(pools.length-doubled/2,78)
  const lenses=[]
  packet(shopLights(blocks,lenses),pools)
  packet(lenses,heads)
  // Receiver grade can differ slightly between road LODs. The
  // physical lamp positions and power must stay fixed.
  const signature=rows.map(([x,z,y,h,a,g,k])=>[x,z,y,h,a,g,k])
  if(previous){
    signature.forEach((q,i)=>q.forEach((v,j)=>{
      assert(Math.abs(v-previous[i][j])<(j===3?.24:.0001),[i,j,v,previous[i][j]])
    }))
  }else{
    coverage(pools)
    await stream(blocks)
    previous=signature
  }
}
console.log('78 supports, 83 pools and 344 optical faces in 58 blocks at all three levels')
