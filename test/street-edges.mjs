// node test/street-edges.mjs           Selected residential and urban kerbs.
// node test/street-edges.mjs --all     Include every sheet with a mapped
//                                     crossing way, at its busiest block.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {retain} from '../src/auckland/streetscape-cut.js'
import {groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {roadLayers,gridSampler} from '../src/auckland/paving.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {frontageFootways} from '../src/auckland/streetscape-fronts.js'
import {kerbClosures} from '../src/auckland/streetscape-margins.js'
import {splitters,medianApproaches} from '../src/auckland/streetscape-splitters.js'
import {junctions} from '../src/auckland/streetscape-survey.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {returnPaths} from '../src/auckland/streetscape-turns.js'
import {markings} from '../src/auckland/streetscape-markings.js'

const {world,keys,area,get}=district()
const all=process.argv.includes('--all'),diag=process.argv.includes('--diag')
const seen=new Set(),failures={}
const count={blocks:0,walks:0,turns:0,catchpits:0,pairs:0,plain:0,zebra:0,signal:0,kerbs:0,paving:0,warning:0,contact:0,seals:0,islands:0,tapers:0}
function issue(kind,x,z){
  const result=failures[kind]??={n:0,spots:[]}
  result.n++
  if(result.spots.length<(diag?11:2))result.spots.push([+x.toFixed(3),+z.toFixed(3)])
}

function block(x,z){
  const a=120*Math.floor(x/120),c=120*Math.floor(z/120),id=a+'_'+c
  if(seen.has(id))return
  seen.add(id)
  area(a+60,c+60,331)
  const b=new District(world,a,c,120,0,1)
  const {items,kerbs}=roadLayers(b)
  const paths=accessPaths(b,2)
  const paint=markings(b)
  assert.equal(paint.cuts.length,paint.places.length*2)
  count.blocks++
  for(let i=0;i<paint.places.length;i++){
    const p=paint.places[i],l=paint.cuts[i*2],r=paint.cuts[2*i+1]
    if(!b.covers(p.x,p.z))continue
    count.pairs++
    count[p.kind]++
    // Project onto the local normal so oblique crossing ways can be
    // tested without assuming both sides are at the same chainage.
    const width=(l.x-r.x)*l.nx+(l.z-r.z)*l.nz
    if(Math.abs(width-2*p.half)>.00001)issue('span',p.x,p.z)
    if(Math.hypot(l.x+r.x-2*p.x,l.z+r.z-2*p.z)>.00001)issue('centre',p.x,p.z)
  }
  for(const p of frontageFootways(b,2)){
    const {ax,az,bx,bz,ux,uz,vx,vz,gapA,gapB}=p
    const delta=Math.hypot(ax-ux,az-uz),second=Math.hypot(bx-vx,bz-vz)
    if(!Number.isFinite(delta+second+gapA+gapB)||
        Math.max(Math.abs(delta-gapA-.845),Math.abs(second-gapB-.845))>.00001)issue('path',ax,az)
    count.paving++
  }
  kerbClosures(b,kerbs,(ax,az,bx,bz,nx,nz,l,r)=>{
    const x=(ax+bx)*.5,z=(az+bz)*.5
    if(!b.covers(x,z))return
    count.seals++
    if(!Number.isFinite(x+z+l+r+nx+nz)||Math.min(l,r)<.2259||Math.max(l,r)>.8451||
      Math.abs(nx*nx+nz*nz-1)>.001||Math.abs((ax-bx)*nx+(az-bz)*nz)>.001)issue('seal',x,z)
  },p=>{
    const {ax,az,bx,bz,half,tx,tz,len}=p
    if(!b.covers((ax+bx)*.5,(az+bz)*.5))return
    count.walks++
    if(!Number.isFinite(ax+az+bx+bz+tx+tz+len+half)||half<=0||len<.034||
      Math.abs(tx*tx+tz*tz-1)>.00001)issue('restored walk',ax,az)
  })
  for(const {k,flags,w,p,x,z} of items){
    const loop=returnPaths(k,flags,w*.5,p)
    if(!loop)continue
    const paths=[loop.positive,loop.negative]
    let segments=0
    for(const line of paths)for(let i=1;i<line.length;i++){
      const a=line[i-1],c=line[i]
      if(!Number.isFinite(a.x+a.z+c.x+c.z)||Math.hypot(a.x-c.x,a.z-c.z)<.0019)issue('loop',x+a.x,z+a.z)
      segments++
    }
    // Fence openings and expansion joints use the same chord endpoints
    // as the returned public footpath, including a stem drawn in reverse.
    const n=Array.from(loop.sections.values()).reduce((s,p)=>s+p.length,0)
    if(n!==segments)issue('loop chords',x,z)
    count.turns++
  }
  const islets=splitters(b,32)
  for(const p of islets){
    if(!b.covers(p.x,p.z))continue
    if(sealDistance(world,p.x,p.z,.4)<.239)issue('island',p.x,p.z)
    count.islands++
  }
  for(const m of medianApproaches(junctions(b,47),islets)){
    if(!b.covers(m.j.x,m.j.z))continue
    const [x,z]=m.at(m.d,0)
    if(Math.hypot(x-m.tip.x,z-m.tip.z)>.001||Math.abs(sealDistance(world,x,z,.5))>.046)
      issue('nose',x,z)
    for(let i=0;i<11;i++){
      const s=m.d*i/11,a=m.at(s,-m.half),c=m.at(s,m.half)
      const span=Math.hypot(a[0]-c[0],a[1]-c[1])
      if(!Number.isFinite(span)||Math.abs(span-2*m.half)>.0001)issue('median',x,z)
    }
    count.tapers++
  }
  const step=groundStep(b),n=120/step+1
  const heights=new Float32Array(n*n),slopes=new Int16Array(n*n*2)
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)
    heights[i+j*n]=meshVertex(b,a+i*step,c+j*step,step)
  const packet=retain(b,heights,slopes,n,step)
  const h=gridSampler(b,heights,n,step,packet)
  const pits=[]
  createKerbs(b,kerbs,new Uint8Array(512*512*4),512,items,paths,paint.cuts,h,pits)
  for(const p of pits){
    const {x,z,nx,nz,tx,tz}=p
    count.catchpits++
    if(!b.covers(x,z)||!Number.isFinite(x+z+nx+nz+tx+tz)||
       Math.abs(sealDistance(world,x,z,.2))>.018||
       sealDistance(world,x-.35*nx,z-.35*nz,.35)>-.31)issue('grating',x,z)
    if(pits.some(q=>q!==p&&(x-q.x)**2+(z-q.z)**2<9.72**2&&nx*q.nx+nz*q.nz>.386))
      issue('spacing',x,z)
    if(paint.cuts.some(q=>Math.hypot(q.x-x,q.z-z)<10))issue('approach',x,z)
  }
  const walls=b.batches.get('kerb'),warning=b.batches.get('tactile')
  for(const g of [walls,warning,b.batches.get('metal')]){
    if(!g)continue
    for(const key of ['p','u','n','c'])assert(g[key].every(Number.isFinite),'finite '+id)
    for(let i=0;i<g.n.length;i+=3){
      if(Math.hypot(g.n[i],g.n[i+1],g.n[i+2])<.948)
        issue('normal',a+g.p[i],c+g.p[i+2])
    }
  }
  if(walls)count.kerbs+=walls.i.length/3
  if(!warning)return
  count.warning+=warning.i.length/3
  // Every tactile triangle lies on the same triangulation as its apron,
  // 4.1 mm above the concrete. Compare the emitted vertices directly.
  const key=(p,i)=>p[i].toFixed(6)+'_'+p[i+2].toFixed(6)
  const required=new Map()
  for(let i=0;i<warning.p.length;i+=3)required.set(key(warning.p,i),warning.p[i+1]-.0041)
  for(let i=0;i<walls.p.length&&required.size;i+=3){
    const k=key(walls.p,i)
    if(Math.abs(required.get(k)-walls.p[i+1])<.000001)required.delete(k)
  }
  for(const k of required.keys()){
    const [x,z]=k.split('_').map(Number)
    issue('contact',x+a,z+c)
  }
  count.contact+=warning.p.length/3
}

for(const [x,z] of [[-204,-79],[-280,-35],[-1076,3166],[-87,-585],[386,-951],[1240,1246],
  [-242,-223],[49,-163],[15869,4227],[15908,4267],[-12,-135],[-199,2992],[-30,3106],[766,112],
  [15999,4359],[1191,1144],[4941,13544],[-1465,2673],[103,4936],[-11354,4785],
  [2333,482],[1260,-951],[-1182,338],[2348,-7220],[-10889,-3092],[13923,14604],
  [-9963,806],[7447,4218],[14137,4857],[-7242,8741],[13264,17542],[14561,5220],
  [14280,5062],[-3629,43101]])block(x,z)
if(all)for(const key of keys){
  const s=get(key),bins=new Uint16Array(100)
  let best=-1
  for(const [,k,,,flags,,,path] of s.r){
    if(k!==17||flags&14)continue
    const i=Math.floor(path[0]/2400),j=Math.floor(path[1]/2400)
    if(i<0||i>9||j<0||j>9)continue
    const c=i+10*j
    bins[c]++
    if(best<0||bins[c]>bins[best])best=c
  }
  if(best>=0)block(s.x+120*(best%10),s.z+120*Math.floor(best/10))
}
console.log(JSON.stringify({count,failures},null,diag?2:0))
assert(count.kerbs>1200&&count.signal>=2&&count.plain>=1&&count.zebra>=2&&count.warning&&count.contact&&count.paving>4)
assert(count.walks>10&&count.turns>=2)
assert(count.catchpits>8&&count.seals>4&&count.islands>3&&count.tapers>=2)
assert.deepEqual(failures,{})
