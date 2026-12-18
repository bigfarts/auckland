// node test/vegetation-pits.mjs
// Audit the same measured marker at three scales: the source block, the
// high-detail street, and native AKV2 with and without a later rebake.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {forest} from '../src/auckland/outlook-build.js'
import {pitSurvey} from '../src/auckland/vegetation-pit-survey.js'
import {missingStems} from '../src/auckland/vegetation-pit-fill.js'
import {correctedTrees,PlantingSite} from '../src/auckland/vegetation-sites.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {treeGrate,plantedWells,pitOpening} from '../src/auckland/vegetation-pits.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {usableRoad} from '../src/auckland/streetscape-verge.js'

const {world,area}=district()
const forms=new Map(),positions=new Map()
let stems=0,grates=0,triangles=0

function skyline(key){
  const [i,j]=key.split('_').map(Number)
  const path=new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
  const count=view.getUint32(8,true),packet=forest(i,j,count,view)
  // Simulate a native rebake that now includes every new position.
  // A page may still contain survey returns from poles and masts.
  // They are filtered at decode time, so its decoded count cannot be
  // used as the length of the packed prefix in this test.
  const extra=missingStems(i,j,count,view)
  const n=count+extra.length
  const full=new DataView(new ArrayBuffer(16+14*n))
  new Uint8Array(full.buffer).set(raw.subarray(0,16+14*count))
  for(let k=count;k<n;k++){
    const [u,v,h,,,,,,y]=extra[k-count]
    full.setUint16(16+14*k,(u-12000*i+240)*5,true)
    full.setUint16(18+14*k,(v-12000*j+240)*5,true)
    full.setInt16(20+14*k,y,true)
    full.setUint8(22+14*k,Math.round(.4*h))
  }
  assert.equal(missingStems(i,j,n,full).length,0,key+' missing after repack')
  assert.deepEqual(forest(i,j,n,full).stem,packet.stem,key+' mismatch after repack')
  return packet
}

// Intersect the actual wood edges with the ironwork, in its own axes.
// Centre-to-vertex distance alone misses a long root passing through
// the plate between two rings, and a single height misses the upstand.
const collars=new Map()
function verifyOpening(t){
  const [{form,data:m}]=treePacket([t],1)
  if(!collars.has(form)){
    const [mesh]=crown(form,0,forms).find(([,id])=>id.startsWith('treeWood'))
    const p=mesh.attributes.position.array,f=mesh.index.array,edges=[]
    for(let k=0;k<f.length;k++){
      const i=3*f[k],j=3*f[k%3===2?k-2:k+1]
      if(p[i+1]<=.55&&p[j+1]>=.04&&p[i+1]<p[j+1])edges.push([i,j])
    }
    collars.set(form,{p,edges})
  }
  const {p,edges}=collars.get(form),c=Math.cos(t.yaw),s=Math.sin(t.yaw)
  const {inner:room}=pitOpening(t.form,t.h,t.rx,t.rz,t.pit)
  let samples=0,reach=0
  for(const [i,j] of edges)for(const h of [.091,.096,.099]){
    const f=(h/m[5]-p[i+1])/(p[j+1]-p[i+1])
    if(f<0||f>1)continue
    const x=p[i]+f*(p[j]-p[i]),z=p[i+2]+f*(p[j+2]-p[i+2])
    const dx=m[0]*x+m[8]*z,dz=m[2]*x+m[10]*z
    reach=Math.max(reach,Math.abs(c*dx-s*dz),Math.abs(s*dx+c*dz))
    samples++
  }
  assert(samples&&reach<room,'flare crosses grate at '+[t.x,t.z,form,reach,room])
}

function verifyGrate(b,t){
  const site=new PlantingSite(b)
  treeGrate(site,t)
  if(!t.pit)return
  verifyOpening(t)
  const origin=x=>Math.floor(x/120)*120
  const x=origin(t.x),z=origin(t.z)
  assert(plantedWells(x,z,120)(t.x-x,t.z-z),'turf suppression')
  assert(b.batches.size,'missing grate')
  for(const [id,g] of b.batches){
    for(const v of [g.p,g.n,g.c,g.u])assert(v.every(Number.isFinite),id)
    for(let i=0;i<g.i.length;i+=3){
      let px=0,py=0,pz=0
      for(let j=0;j<3;j++){
        const k=g.i[i+j]*3
        px+=g.p[k];py+=g.p[k+1];pz+=g.p[k+2]
      }
      const lift=py/3-site.elevation(b.ox+px/3,b.oz+pz/3)-.132
      assert(lift>.008&&lift<.023,'intersecting or floating grate at '+[t.x,t.z,lift])
      triangles++
    }
  }
  grates++
}

function verifyCanopy(t){
  const [{form,data:m}]=treePacket([t],1)
  if(!positions.has(form)){
    positions.set(form,[0,1,2].flatMap(l=>crown(form,l,forms).map(([g])=>g.attributes.position.array)))
  }
  const road=world.roadAt(t.x,t.z,6,usableRoad),nx=(road.x-t.x)/road.d,nz=(road.z-t.z)/road.d
  const seal=sealDistance(world,t.x,t.z,6)
  for(const p of positions.get(form))for(let q=0;q<p.length;q+=3){
    const dx=m[0]*p[q]+m[8]*p[q+2],dz=m[2]*p[q]+m[10]*p[q+2],y=p[q+1]*m[5]-.077
    if(y<.16||y>4.2||dx*dx+dz*dz<.187)continue
    const over=dx*nx+dz*nz-seal
    if(y<2.09||over>1.92||over>0&&y<2.3)assert.fail(form+' low branch at '+[t.x,t.z,y])
  }
}

for(const [key,row] of Object.entries(pitSurvey)){
  const packet=skyline(key)
  for(const [u,v,h,rx,rz,,light] of row){
    const x=u/10,z=v/10
    area(x,z,232)
    const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
    const source=Array.from(correctedTrees(b)).filter(t=>t.pit!==undefined&&t.x===x&&t.z===z)
    assert.equal(source.length,1,'street block ownership '+[x,z])
    const [t]=source
    assert.equal(t.h,h/10)
    let matches=0
    for(let k=0;k<packet.stem.length;k+=4){
      if(Math.abs(packet.stem[k]-x)>.027||Math.abs(packet.stem[k+2]-z)>.027)continue
      assert(Math.abs(packet.stem[k+1]-t.y)<.024,'ground height '+[x,z])
      assert(Math.abs(packet.stem[k+3]-t.h)<.129,'canopy height '+[x,z])
      assert.equal(packet.spread[k],rx)
      assert.equal(packet.spread[k+1],rz)
      assert.equal(packet.kind[k],1)
      assert.equal(packet.kind[k+1],light|64)
      assert.equal(packet.kind[k+2],Math.round(t.yaw*128/Math.PI)&255)
      matches++
    }
    assert.equal(matches,1,'horizon ownership '+[x,z])
    verifyGrate(b,t)
    verifyCanopy(t)
    stems++
  }
}
assert(stems&&grates&&triangles)
console.log({sheets:Object.keys(pitSurvey).length,stems,grates,triangles})
