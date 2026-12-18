// node test/vegetation-school.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {siteGardens} from '../src/auckland/vegetation-site-beds.js'
import {beds} from '../src/auckland/vegetation-site-gardens.js'
import {sitePalms,sitePeaks} from '../src/auckland/vegetation-site-palms.js'
import {landings} from '../src/auckland/vegetation-landings.js'
import {fitSurveyLandings} from '../src/auckland/vegetation-landings-fit.js'
import {schoolFloor,stairSurface} from '../src/auckland/school-levels.js'
import {schoolAprons} from '../src/auckland/school-grounds-data.js'
import {groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {gridSampler} from '../src/auckland/paving.js'
import {plant} from '../src/auckland/vegetation-flora.js'
const {world,area}=district()
const id=(x,z)=>Math.round(x*100)+','+Math.round(z*100)
const positions=new Map(beds.map(t=>[id(t[0]/100,t[1]/100),t]))
assert.equal(positions.size,beds.length)
const grid=new Map()
function sample(x,z,level){
  const ox=Math.floor(x/120)*120,oz=Math.floor(z/120)*120
  const k=ox+','+oz+','+level
  if(!grid.has(k)){
    const b=new District(world,ox,oz,120,level,1)
    const step=groundStep(b),n=120/step+1,h=new Float32Array(n*n)
    for(let i=0;i<h.length;i++)h[i]=meshVertex(b,ox+(i%n)*step,oz+Math.floor(i/n)*step,step)
    if(level)stairSurface(b,h,n,step)
    grid.set(k,gridSampler(b,h,n,step,null))
  }
  return grid.get(k)(x,z)
}
function apron(x,z){
 for(const [u,v,a,b,rings]of schoolAprons){
  if(x<u||z<v||x>a||z>b)continue
  let inside=false
  for(const path of rings)for(let i=0,j=path.length-2;i<path.length;j=i,i+=2){
    const ax=u+.05*path[i],az=v+.05*path[i+1],bx=u+.05*path[j],bz=v+.05*path[j+1]
    if((az>z)!==(bz>z)&&x<ax+(z-az)*(bx-ax)/(bz-az))inside=!inside
  }
  if(inside)return true
 }
 return false
}

for(const [way,width,x,z,a,c,p,q,r,s] of landings){
  for(let i=Math.floor((x-2400)/24000);i<=Math.floor((x+2400)/24000);i++){
    const j=Math.floor(z/24000)
    const at=(u,v)=>[u-24000*i,v-24000*j]
    const original=[...at(x,z),...at(a,c)]
    const entry=[way,12,width,2,128,50,'',[...original]]
    const oldWidth=[...entry],revised=[...entry]
    oldWidth[2]++
    oldWidth[7]=[...original]
    revised[7]=[...original]
    revised[7][0]++
    for(let pass=0;pass<2;pass++)fitSurveyLandings([entry,oldWidth,revised],i,j)
    assert.deepEqual(entry[7],[...at(x,z),...at(p,q),...at(r,s),...at(a,c)])
    assert.deepEqual(oldWidth[7],original)
    assert.equal(revised[7].length,4)
  }
}
assert.equal(sitePalms.length,sitePeaks.length)
for(let i=0;i<sitePalms.length;i++){
  const [a,b,h]=sitePalms[i],[u,v]=sitePeaks[i]
  const x=a/100,z=b/100
  area(x,z,184)
  const cell=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  const trees=[...resolvedTrees(new PlantingSite(cell))]
  const close=trees.filter(t=>Math.hypot(t.x-x,t.z-z)<.014)
  assert.equal(close.length,1)
  assert.equal(close[0].form,'palm')
  assert.equal(Math.round(close[0].h*10),h)
  assert(!trees.some(t=>t.x===u+.5&&t.z===v+.5&&t.form!=='palm'))
}

const counts={}
for(const f of ['hedge','shrub','alyssum','hebe','griselinia']){
  const width=f==='shrub'?.201:.259
  counts[f]=[]
  for(let level=0;level<3;level++){
    let n=0
    for(const [g] of plant(f,level)){
      n+=g.index.count/3
      const p=g.attributes.position
      for(let j=0;j<p.count;j++){
        const x=p.getX(j)*width,z=p.getZ(j)*width
        if(f==='hedge')assert(Math.max(Math.abs(x),Math.abs(z))<1.078)
        else assert(Math.hypot(x,z)<(f==='alyssum'?1.134:1.269))
      }
    }
    counts[f].push(n)
  }
}

// Check the complete projected foliage, including low-resolution leaf
// planes. The disks covering a rectangular profile overlap on purpose.
let checked=0
function clear(site,x,z,t){
  const check=(x,z,r)=>{
    checked++
    assert(!site.paved(x,z)&&site.clear(x,z,r+.026,r),[x,z,r,t.form].join(' '))
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6
      assert.equal(schoolFloor(x+Math.cos(a)*r,z+Math.sin(a)*r),null)
    }
  }
  if(t.form!=='hedge'){
    check(x,z,(t.form==='alyssum'?1.134:1.269)*Math.max(t.rx,t.rz)+.028)
    return
  }
  const c=Math.cos(t.yaw),s=-Math.sin(t.yaw)
  const a=1.078*t.rx,b=1.078*t.rz
  const m=Math.max(2,Math.ceil(a/.251)),n=Math.max(2,Math.ceil(b/.251))
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){
    const u=a*((2*i+1)/m-1),v=b*((2*j+1)/n-1)
    check(x+c*u-s*v,z+s*u+c*v,Math.hypot(a/m,b/n)+.024)
  }
}

let peak=0,maximum=0,rendered=0
for(const [size,level] of [[60,0],[60,1],[120,0],[120,1]]){
  const seen=new Set()
  const cells=new Set(beds.map(([a,c])=>Math.floor(a/(100*size))+','+Math.floor(c/(100*size))))
  for(const cell of cells){
    const [i,j]=cell.split(',').map(Number)
    const ox=i*size,oz=j*size
    area(ox+size/2,oz+size/2,216)
    const b=new District(world,ox,oz,size,level,1),site=new PlantingSite(b)
    siteGardens(site)
    let triangles=0
    for(const t of b.crowns){
      const x=t.x+ox,z=t.z+oz,key=id(x,z)
      assert(positions.has(key)&&!seen.has(key),key)
      seen.add(key)
      assert(t.siteBed&&t.h>0&&t.rx>0&&t.rz>0)
      assert(!apron(x,z))
      if(size===60&&!level)clear(site,x,z,t)
      if(size===60){
        // Medium foreground models sometimes sit on a still-detailed
        // ground mesh until the whole 120 m tile can lower its detail.
        for(let k=0;k<=level;k++){
          const difference=t.y-sample(x,z,k)
          maximum=Math.max(maximum,difference)
          assert(difference<.005,key+': unsupported')
        }
        triangles+=counts[t.form][level]
      }
    }
    peak=Math.max(peak,triangles)
    for(const part of treePacket(b.crowns,1)){
      assert(part.data.every(Number.isFinite))
      rendered+=part.data.length/26
    }
  }
  assert.equal(seen.size,positions.size)
}
console.log({palms:sitePalms.length,landings:landings.length,beds:beds.length,checked,rendered,
  maxGapMm:Math.round(maximum*1000),peakAddedTrianglesPerBlock:peak})
