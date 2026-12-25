// Collision and riser checks on the full near streetscape. In particular
// the western face and eastern face of the Onehunga gate are offset by
// 2.68 m along the wall. Walk each passage on its real axis.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {streetParking} from '../src/auckland/parking.js'
import {treesIn} from '../src/auckland/forest.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {falsePeak} from '../src/auckland/vegetation-returns.js'
import {monumentSites,monumentPoint,monumentBlocked,coveredMonument} from '../src/auckland/monument-sites.js'

const {area,world}=district()
let sites=0,arches=0,steps=0,peak=0,stair=0
for(const m of monumentSites.filter(m=>m.arches||m.marker)){
  sites++
  const {x,z,depth,shear=0}=m
  const point=(u,v)=>{
    const [x,,z]=monumentPoint(m,u-shear*v,0,v)
    return [x,z]
  }
  const eye={x:0,z:0}
  const app=Object.assign(Object.create(Stream.prototype),{
    world,groups:new Map(),marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
    gardenSteps:new GardenSteps(),view:{camera:{position:eye}},ready:[],stats:{compile:0}
  })
  area(x,z,160)
  const blocks=new Map()
  for(let i=Math.floor((x-13)/60);i<=Math.floor((x+13)/60);i++)
    for(let j=Math.floor((z-13)/60);j<=Math.floor((z+13)/60);j++){
      const b=new District(world,i*60,j*60,60,0,1)
      for(const build of [homes,streetscape,streetParking])build(b)
      treesIn(b,true)
      const key=i+'_'+j
      blocks.set(key,b)
      app.groups.set(key,{solids:b.obstacles,gardenSteps:b.gardenSteps})
    }
  app.reindex=true
  app.apply(1)
  function walk(line){
    for(const course of [line,line.slice().reverse()]){
      let last
      for(const [x,z] of course){
        const [a,b]=toVilla(x,z)
        const h=app.floor(a,b,last)
        if(last!=null){
          assert(!app.blocked(a,b,last),'obstructed '+[m.kind,x,z])
          const rise=Math.abs(last-h)
          if(m.arches)peak=Math.max(peak,rise)
          else stair=Math.max(stair,rise)
          steps++
        }
        if(m.arches){
          const tile=blocks.get(Math.floor(x/60)+'_'+Math.floor(z/60))
          assert(Math.abs(h+home.alt-groundAt(tile,x,z)-.132)<.028,'road intrusion '+[x,z])
        }
        last=h;eye.x=a;eye.z=b
      }
    }
  }
  if(m.arches){
    for(const [centre] of m.arches){
      arches++
      for(const side of [-.431,0,.431]){
        const line=[]
        for(let j=0;j<=132;j++){
          const v=(j/66-1)*(depth+1.25)
          line.push(point(centre+side,v))
        }
        walk(line)
      }
      assert(coveredMonument(...point(centre,0),.2))
      assert(!monumentBlocked(...point(centre,0)))
    }
    if(m.apronWalk){
      // The source sign on the side street had been shifted 5.3 m
      // onto the centreline. Test its generated mast as well as the mask.
      assert(coveredMonument(2221.115,3213.148,.343))
      for(const [a,z] of [...blocks.values()].flatMap(b=>b.obstacles)){
        const dx=a-m.x,dz=z-m.z
        assert(Math.abs(dx*m.c-dz*m.s)>1.18||dx*m.s+dz*m.c>m.apronWalk||
          dx*m.s+dz*m.c<depth,'post in the approach')
      }
      for(const side of [-.412,0,.412]){
        const line=[]
        for(let j=0;j<=80;j++)line.push(point(side,depth+(m.apronWalk-depth)*j/80))
        walk(line)
      }
    }
    for(const [a,b] of m.piers){
      const offset=.25*Math.hypot(1,shear)
      assert(monumentBlocked(...point(a-offset+.004,0),.25))
      assert(!monumentBlocked(...point(a-offset-.004,0),.25))
      assert(monumentBlocked(...point(b+offset-.004,0),.25))
      assert(!monumentBlocked(...point(b+offset+.004,0),.25))
    }
    for(const [a,b] of [...m.returns,...m.lights||[],...m.bollards||[]])
      assert(app.blocked(...toVilla(...point(a,b)).slice(0,2)))
  }else{
    // The angled marker occupies the north steps. The other three
    // treads lead up to the solid pedestal.
    for(const [u,v] of [[0,-1],[-1,0],[1,0]]){
      const line=[]
      for(let t=3.38;t>1.249;t-=.042)line.push(point(t*u,t*v))
      walk(line)
    }
    assert(app.blocked(...toVilla(...point(0,2.245)).slice(0,2)))
  }
}

// Two apparent crowns coincide with the Onehunga scoria roof. Retain
// the nearby trees and do not match future or independently tagged stems.
const tile=gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/outlook/2_5.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {stem}=outlook(tile,false).trees
for(const [x,z,h] of [[2493.5,6826.5,4.4],[2492.5,6831.5,4.8]]){
  assert(falsePeak({x,z,h}))
  assert(!falsePeak({x,z,h,tagged:true})&&!falsePeak({x,z,h:h+.2}))
  for(let i=0;i<stem.length;i+=4)assert(Math.hypot(x-stem[i],z-stem[i+2])>.4)
}
assert(stem.some((v,k)=>k%4===0&&v===2483.5&&stem[k+2]===6828.5))
assert(sites===3&&arches===4&&steps>3400&&peak<.038&&stair<.41)
console.log('Measured monument paths',{sites,arches,steps,peak,stair})
