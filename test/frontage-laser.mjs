// The independent native-height pass must never replace earlier
// measurements, hard-surface gaps or walking approaches.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import {boundaryRuns,boundaries} from '../src/auckland/streetscape-fronts.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {nearSegment} from '../src/auckland/world.js'
import laser from '../src/auckland/streetscape-laser-data.js'

let profiles=0
for(const key of Object.keys(laser)){
  const [i,j]=key.split('_').map(Number)
  const parcels=gunzipSync(Buffer.from(readFileSync('Auckland-data/parcels/'+key+'.js','utf8').split('"')[3],'base64'))
  const s={i,j,x:i*1200,z:j*1200,parcels}
  for(const p of lotLines({near:()=>[s]},s.x+600,s.z+600,601,0)){
    if(!p.crest)continue
    assert.equal(p.k,1)
    assert(!p.join&&!p.height&&!p.coping&&!p.frontHint)
    assert(p.crest>=17&&p.crest<=55)
    profiles++
  }
}
assert.equal(profiles,645)
const samples=[
  [3674545,-10878.77,2463.95,1.4],
  [3773509,-14107.22,-11058.17,1.28],
  [2634258,-14183.38,-10739.23,1.6],
  [3962370,-922.97,-1078.5,1.64],
  [3923051,-50.9,-143.07,.92],
  [3923050,-32.2,-150.65,1.04],
  [3922497,-38.65,-118.45,1.16],
  [3836498,-140.9,-4021.9,1.52],
  [4000595,-1166.88,289.3,1.6],
  [3952167,-943.12,2183,1.44],
  [4021001,-1427.9,-1229.92,.72],
  [1020113,-1542.17,43376.02,1],
  [3852492,4906.58,-3581.38,1.84],
  [3929853,5657.55,313.75,1.04],
  [3947994,8541.15,-493.12,.96],
  [3934310,9897.3,-541.95,1.88]
]

const {world,area}=district()
let paths=0,runs=0,observed=0
for(const [id,x,z,h] of samples){
  area(x,z,360)
  const m=[...world.houses(x,z,40)].find(m=>m.id===id)
  for(const level of [0,1]){
    const b=new District(world,x-30,z-30,60,level,1)
    const q=frontagePlan(b,m)
    const p=q.lot.guide
    assert(Math.abs(p.crest*.04-h)<.001,'Unregistered crest '+id)
    const on=(a,c)=>nearSegment(a,c,p.ax,p.az,p.bx,p.bz)<.006**2
    const fences=boundaryRuns(b,8).filter(w=>on(w.ax,w.az)&&on(w.bx,w.bz))
    assert(fences.length&&fences.every(w=>Math.abs(w.height-h)<.001),'Mismatched top '+id)
    runs+=fences.length
    const clear=(u,v)=>!fences.some(w=>nearSegment(u,v,w.ax,w.az,w.bx,w.bz)<.338**2)
    for(const path of q.paths){
      paths++
      for(let step=0;step<=40;step++){
        const t=step/40
        assert(clear(path.ax+(path.bx-path.ax)*t,path.az+(path.bz-path.az)*t),'Closed path '+id)
      }
    }
    if(p.apron){
      const t=(p.apron&127)*.25
      for(const d of [-.912,0,.912]){
        assert(clear(p.ax+p.tx*(t+d),p.az+p.tz*(t+d)),'Obstructed crossing '+id)
      }
      observed++
    }
    boundaries(b,survey(b,31))
    for(const mesh of b.finish().parts){
      assert(mesh.p.every(Number.isFinite)&&mesh.u.every(Number.isFinite))
      assert(mesh.i.every(v=>v>=0&&v<mesh.p.length/3))
    }
  }
}
assert(observed>=4)
console.log(profiles,'native profiles',runs,'runs',paths,'links',observed,'mineral strips')
