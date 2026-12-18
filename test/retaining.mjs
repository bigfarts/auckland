// node test/retaining.mjs              Near and far cuts, kerbs, CMJ
// node test/retaining.mjs --all --diag Every mapped retaining alignment
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {retainingIndex} from '../src/auckland/streetscape-retaining.js'
import {retain,splitGround} from '../src/auckland/streetscape-cut.js'
import {groundStep,meshVertex,retainedHeight} from '../src/auckland/streetscape-height.js'
import {roadLayers,gridSampler} from '../src/auckland/paving.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {underpasses} from '../src/auckland/streetscape-underpasses.js'

import {forkSigns} from '../src/auckland/streetscape-gantries.js'
import {sealDistance} from '../src/auckland/road-footprint.js'

const {world,keys,area,get,sheet}=district()
const full=process.argv.includes('--all'),diag=process.argv.includes('--diag')
const failures={},examples={},seen=new Set(),edges=new Map()
const stats={blocks:0,cuts:0,triangles:0,checked:0,seams:0,kerbs:0,structure:0,gantries:0,clearance:Infinity}
function issue(type,b,data){
  failures[type]=(failures[type]||0)+1
  const list=examples[type]??=[]
  if(list.length<(diag?12:2))list.push([b.ox,b.oz,b.level,data])
}
function checkGeometry(b){
  let triangles=0
  for(const [id,g] of b.batches){
    for(const key of ['p','n','u','c'])if(g[key].some(v=>!Number.isFinite(v)))issue('invalid',b,id)
    for(let k=0;k<g.n.length;k+=3)if(Math.hypot(g.n[k],g.n[k+1],g.n[k+2])<.95)issue('normal',b,id)
    triangles+=g.i.length/3
  }
  return triangles
}
function checkEdges(b,points,n,step){
  for(const [a,c,t,hi,lo] of points){
    const x=(a%n+(c%n-a%n)*t)*step
    const z=(Math.floor(a/n)+(Math.floor(c/n)-Math.floor(a/n))*t)*step
    if(x!==0&&x!==120&&z!==0&&z!==120)continue
    const i=x===0?-1:x===120?1:0,j=z===0?-1:z===120?1:0
    const k=[b.level,(b.ox+x).toFixed(5),(b.oz+z).toFixed(5)].join('/')
    const prev=edges.get(k)
    if(!prev)edges.set(k,{hi,lo,b:{ox:b.ox,oz:b.oz,level:b.level},other:[b.ox+120*i,b.oz+120*j,b.level].join('/')})
    else{
      stats.seams++
      if(Math.abs(hi-prev.hi)>.001||Math.abs(lo-prev.lo)>.001)issue('edge',b,k)
      edges.delete(k)
    }
  }
}

// Reassemble the two-layer ground packet in the same order as landMesh.
// Test barycentres of all split triangles independently against the height
// queries used for placing trees and street detail. Include almost-vertical
// walls through a grid diagonal and very short returns at a survey vertex.
function checkTile(x,z,level,kerbs=false){
  const ox=120*Math.floor(x/120),oz=120*Math.floor(z/120),key=[ox,oz,level].join('/')
  if(seen.has(key))return
  seen.add(key)
  const b=new District(world,ox,oz,120,level,1),step=groundStep(b),n=120/step+1,v=n*n
  const heights=new Float32Array(v),slopes=new Int16Array(v*2)
  const positions=new Float32Array(v*6),uv=new Float32Array(v*4)
  const metric=new Float32Array(v*4),normals=new Int16Array(v*6)
  const raised=new Uint8Array(v*2),colour=new Uint8Array(v*6)
  const index=new Uint16Array((n-1)*(n-1)*12)
  let h=0
  for(let band=0;band<2;band++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*step,z=j*step,p=j*n+i,a=p+band*v
    if(!band)heights[p]=meshVertex(b,ox+x,oz+z,step)
    positions[a*3]=x
    positions[a*3+1]=heights[p]+band*.132
    positions[a*3+2]=z
    raised[a]=band
    normals[a*3+1]=32767
    if(i<n-1&&j<n-1){
      index[h++]=a;index[h++]=a+n;index[h++]=a+1
      index[h++]=a+n;index[h++]=a+n+1;index[h++]=a+1
    }
  }
  stats.blocks++
  const packet=retain(b,heights,slopes,n,step)
  const sample=gridSampler(b,heights,n,step,packet)
  // These three locations formerly emitted zero-length normals, poisoning
  // an entire HDR probe when even one pixel fell on the degenerate face.
  if(kerbs){
    const {items,kerbs}=roadLayers(b)
    createKerbs(b,kerbs,new Uint8Array(768*768*4),768,items,accessPaths(b,2),markings(b).cuts,sample)
    stats.kerbs+=b.batches.get('kerb')?.i.length/3||0
  }
  stats.triangles+=checkGeometry(b)
  if(!packet)return
  stats.cuts+=packet.cuts.length
  checkEdges(b,packet.points,n,step)
  const src=splitGround({positions,uv,metric,raised,normals,colour,index},packet)
  const a=src.positions
  let area=0
  for(let i=0;i<src.index.length;i+=3){
    const p=src.index[i]*3,q=src.index[i+1]*3,r=src.index[i+2]*3
    const det=(a[q+2]-a[p+2])*(a[r]-a[p])-(a[q]-a[p])*(a[r+2]-a[p+2])
    area+=det*.5
    if(!(det>=0))issue('winding',b,i)
    if(p<v*6&&q<v*6&&r<v*6||src.raised[p/3]||det<1e-7)continue
    const x=ox+(a[p]+a[q]+a[r])/3,z=oz+(a[p+2]+a[q+2]+a[r+2])/3
    const actual=(a[p+1]+a[q+1]+a[r+1])/3
    const y=retainedHeight(b,x,z),ground=sample(x,z)
    if(!(Math.abs(y-ground)<.0001&&Math.abs(y-actual)<.01))issue('height',b,[x,z,actual,y,ground])
    stats.checked++
  }
  if(!(Math.abs(area-28800)<.005))issue('area',b,area)
}

// Include the hard shoulders for the viaducts. Some directional signs
// have bases in the refuge strip, outside the running lanes.
function headroom(tile,shoulder){
  for(const {p} of tile.batches.values())for(let k=0;k<p.length;k+=3){
    const x=p[k]+tile.ox,y=p[k+1],z=p[k+2]+tile.oz
    for(const {route,a,b,d,tx,tz} of world.motorways.near(x,z)||[]){
      const t=((x-a.x)*tx+(z-a.z)*tz)/d
      if(t<0||t>=1)continue
      const off=(x-a.x)*tz-(z-a.z)*tx
      const r=off<0?a.right*(1-t)+b.right*t:a.left*(1-t)+b.left*t
      if(Math.abs(off)>(shoulder?r-.09:a.half+.001))continue
      const rise=y-(a.y+a.bank*off)*(1-t)-(b.y+b.bank*off)*t
      if(rise<-.04)continue
      stats.clearance=Math.min(stats.clearance,rise)
      if(rise<5.1)issue('headroom',tile,[route.id,x,z,rise])
    }
  }
}

area(540,184)
for(let i=8;i<=11;i++)for(let j=1;j<=7;j++){
  const tile=new District(world,60*i,60*j,60,0,1)
  underpasses(tile)
  stats.structure+=checkGeometry(tile)
  headroom(tile,true)
}
// West Terrace remains on the upper shelf south of Karangahape Road.
assert.notEqual(world.bridges.at(577.85,184.5,64.66)?.route.id,8371382)
assert(Math.abs(world.terrain(604.2,242.8)-62.75)<.08)
assert(sealDistance(world,582,210)>.7&&sealDistance(world,601.3,241.12)<-.75)
for(let i=5;i<=10;i++)for(let j=5;j<=10;j++){
  const tile=new District(world,60*i,60*j,60,0,1)
  forkSigns(tile)
  stats.gantries+=checkGeometry(tile)
  headroom(tile,false)
}
const ramp=world.motorways.routes.get(4282870)
const station=i=>world.motorways.station(ramp.first+i)
assert(station(48).goreR>0&&station(50).nose&&station(50).wall&1)
assert(station(64).wall&1&&!station(64).goreR)

for(const [x,z] of [[-1182,338],[-186,2992],[-200,3110]]){
  area(x,z)
  checkTile(x,z,0,true)
}
if(full){
  let count=0
  for(const key of keys){
    const s=get(key)
    if(!s.l.some(a=>a[0]===6)&&key!=='-1_2'&&key!=='0_0')continue
    sheet(key)
    const index=retainingIndex(world,s)
    if(!index)continue
    for(const {a,b} of index.edges)for(const level of [0,1]){
      checkTile(a.x,a.z,level)
      checkTile(b.x,b.z,level)
    }
    if(diag&&++count%50===0)console.log(count,stats.blocks,stats.cuts,failures)
  }
}else{
  for(const [x,z] of [[456,485],[462,472],[549,412],[585,390],[601,387],[581,210],[581,241],[581,119],[581,121],[601,243],[1682,1045],
    [-5794,5667],[290,1278],[1883,2852],[-2943,-14712],[-2318,-9033],[1790,-4329],
    [13295,20161],[-10979,1893],[1177,-1329],[471,-7637],[-6170,-29175],[3957,-4565],
    [-836,-11923],[-2634,-13620],[-209,3140]]){
    area(x,z)
    for(const level of [0,1])checkTile(x,z,level)
  }
}
for(const [k,{b,hi,lo,other}] of edges)if(seen.has(other)&&hi-lo>.01)issue('openEdge',b,[k,hi-lo])
console.log(stats,failures,JSON.stringify(examples))
assert.deepEqual(failures,{})
assert(stats.cuts>500&&stats.checked>1000&&stats.seams>=4&&stats.structure>6000&&stats.gantries>10000&&stats.kerbs>4000)
if(full)assert(stats.cuts>50000&&stats.seams>100)

