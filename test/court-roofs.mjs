// node test/court-roofs.mjs [planes.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds,within} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {courts} from '../src/auckland/architecture-court-roof-data.js'
import {courtSurfaces,packedCourtRoofs} from '../src/auckland/architecture-court-roofs.js'

const {world,area,get}=district()
const measures=process.argv[2]&&JSON.parse(readFileSync(process.argv[2]))
function walking(m,level){
  const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
  homes(b)
  return b.finish()
}
function grid(m){
  const n=64,h=44
  const cells=new Uint32Array(n*n*h)
  lightGrid(world,cells,{n,h,below:15,quality:1,spacing:.75,ratio:6},false,
    {x:m.x,z:m.z,y:m.r[2]*.1})
  return cells
}

// Cast straight down on actual triangles in all three coordinate systems.
function hits(mesh,samples,m,packed=false){
  const result=samples.map(()=>-Infinity),scale=packed?1/32:1
  const x=packed?m.s.x+600:mesh.x??0,z=packed?m.s.z+600:mesh.z??0
  for(const {p,i} of mesh.parts??[{p:mesh.position,i:mesh.index}]){
    for(let k=0;k<i.length;k+=3){
      const a=i[k]*3,b=i[k+1]*3,c=i[k+2]*3
      const ax=x+p[a]*scale,az=z+p[a+2]*scale
      if(ax<m.a-3||ax>m.c+3||az<m.b-3||az>m.d+3)continue
      const u=(p[b]-p[a])*scale,v=(p[b+2]-p[a+2])*scale
      const w=(p[c]-p[a])*scale,t=(p[c+2]-p[a+2])*scale
      const det=u*t-w*v
      if(Math.abs(det)<1e-7)continue
      for(let j=0;j<samples.length;j++){
        const dx=samples[j][0]-ax,dz=samples[j][1]-az
        const r=(dx*t-w*dz)/det,l=(u*dz-v*dx)/det
        if(Math.min(r,l,1-r-l)<-.00001)continue
        const y=scale*(p[a+1]+r*(p[b+1]-p[a+1])+l*(p[c+1]-p[a+1]))
        result[j]=Math.max(result[j],y)
      }
    }
  }
  return result
}

let count=0,samples=0,sqm=0,lit=0,nearError=0,farError=0,maxDelta=0
for(const [key,page] of Object.entries(courts)){
  const s=get(key),i=s.x/1200,j=s.z/1200
  const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/'+key+'.js','utf8').split('"')[3],'base64'))
  const r=s.b.find(r=>r[0]===page[0].id),original=JSON.stringify(r)
  const m={r,s,id:r[0],...pathBounds(r[1],.1,s.x,s.z)}
  area(m.x,m.z,527)
  const surfaces=courtSurfaces(m)
  assert.equal(surfaces.length,page.length)
  const stale=r.slice()
  stale[3]++
  assert(!courtSurfaces({r:stale,s})?.length)
  assert(!courtSurfaces({r,s:{x:s.x+1200,z:s.z}})?.length)
  const p=raw.subarray(16+14*raw.readUInt32LE(8)+8)
  const [n,size,first,len]=page[0].packed
  const sink={cell:()=>assert.fail('Drew on a changed host')}
  packedCourtRoofs(sink,page,s,p,n,size,[{first,end:first+len}])
  packedCourtRoofs(sink,page,s,p,n+1,size)
  const changed=Uint8Array.from(p)
  changed[first]^=1
  packedCourtRoofs(sink,page,s,changed,n,size)
  const probes=[]
  for(let k=0;k<page.length;k++){
    const q=page[k],roof=surfaces[k].roof,ring=r[11][q.hole]
    const record=measures?.find(a=>a.id===q.id&&a.hole===q.hole)
    if(measures)assert(record)
    const v=record?.check??roof.faces.map(({a,b,c})=>[(a[0]+b[0]+c[0])/3,(a[2]+b[2]+c[2])/3,(a[1]+b[1]+c[1])/3])
    for(const [x,z] of v){
      assert(within(ring,x-s.x,z-s.z,.1)&&!world.blocked(x,z))
      assert(!world.roadAt(x,z,1,()=>true))
      assert(roof.height(x,z)>.09+world.terrain(x,z)+2.3)
    }
    probes.push(...v)
    let twice=0
    for(let a=0,b=ring.length-2;a<ring.length;b=a,a+=2)
      twice+=ring[b]*ring[a+1]-ring[b+1]*ring[a]
    const surface=roof.faces.reduce((n,f)=>n-.5*f.det,0)
    assert(roof.faces.every(f=>f.det<0))
    assert(Math.abs(surface-Math.abs(twice)*.005)<.01)
    sqm+=surface
    count++
  }

  // Exercise exactly the same host with the supplementary records off.
  delete courts[key]
  const oldNear=walking(m,0),oldFar=outlook(raw).city,oldGrid=grid(m)
  courts[key]=page
  const near=walking(m,0),far=outlook(raw).city,newGrid=grid(m)
  assert.deepEqual(near.solids,oldNear.solids)
  assert.equal(JSON.stringify(r),original)
  const before=hits(oldNear,probes,m),packedBefore=hits(oldFar,probes,m,true)
  const a=hits(near,probes,m),b=hits(walking(m,1),probes,m)
  const direct=hits(blocks([[i,j,[r]]]),probes,m),c=hits(far,probes,m,true)
  for(let k=0;k<probes.length;k++){
    const y=probes[k][2]
    assert(before[k]<r[2]*.1+2&&packedBefore[k]<r[2]*.1+2)
    assert(Math.abs(a[k]-b[k])<.05&&Math.abs(direct[k]-a[k])<.05)
    const delta=Math.abs(c[k]-a[k])
    assert(delta<.06&&Math.abs(a[k]-y)<.36)
    nearError+=Math.abs(a[k]-y)
    farError+=Math.abs(c[k]-y)
    maxDelta=Math.max(maxDelta,delta)
    samples++
  }
  const columns=new Set()
  for(let k=0;k<newGrid.length;k++)if(newGrid[k]!==oldGrid[k]){
    assert(k>=17*64*64&&!columns.has(k%4096))
    columns.add(k%4096)
  }
  assert(columns.size,'Unlit roof '+m.id)
  lit+=columns.size
}
assert.equal(count,7)
assert(Math.abs(sqm-483.08)<.03)
assert(nearError/samples<.08&&farError/samples<.08)
console.log({count,sqm,lit,samples,nearMAE:nearError/samples,farMAE:farError/samples,maxDelta})
