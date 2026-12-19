// Replay node test/kerb-contact.mjs with the road layers, driveway
// chains, crossing cutdowns and fitted ground used by the street worker.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {retain} from '../src/auckland/streetscape-cut.js'
import {groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {roadLayers,gridSampler} from '../src/auckland/paving.js'
import {grating} from '../src/auckland/streetscape-drains.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {apronVertex} from '../src/auckland/quay-profile.js'
import {stripBase,stripScale} from '../src/auckland/streetscape-kerb-section.js'

const {world,area}=district()
const sites=[
  [16493,4572],[-6134,5755],[-2410,-7542],[-6438,8094],[-277,2878],[8142,12648],[6504,1932],[-1421,1091],[-2198,-1177],[8991,12801],
  [-1128,3272],[-175,2992],[-131,2833],[-188,3039],[-236,3192],[649,-17817],
  [-2302,-7367],[-87,-585],[-204,-79],[-6956,5100],[-10889,-3092],[1260,-951]
]
// Read the actual triangles along the traffic-facing edge of an inlet.
// A long fascia can clear the road at both ends and still let light
// through under a wing or miss the concrete above it on a crossfall.
let drains=0,steep=0
function collar(b,pit,h,step){
  const {x,z,tx,tz,nx,nz}=pit
  const test=new District(world,b.ox,b.oz,120,0,1)
  assert(grating(test,pit,h))
  const {p,i}=test.batches.get('kerb')
  const top=[],face=[],feet=[]
  for(let j=0;j<i.length;j+=3){
    const row=[]
    for(let k=j;k<j+3;k++){
      const q=i[k]*3,dx=p[q]+b.ox-x,dz=p[q+2]+b.oz-z
      if(Math.abs(dx*nx+dz*nz+.632)<1e-6)row.push([dx*tx+dz*tz,p[q+1]])
    }
    const street=row.filter(([u,y])=>y<h(x+tx*u-.632*nx,z+tz*u-.632*nz))
    if(row.length===3){
      if(street.length===2)feet.push(street)
      else face.push(row.filter(v=>!street.includes(v)))
    }else if(row.length===2&&!street.length)top.push(row)
  }
  assert(face.length&&face.length===feet.length&&top.length)
  const line=([a,c],u)=>a[1]+(c[1]-a[1])*(u-a[0])/(c[0]-a[0])
  const at=(edges,u)=>line(edges.find(([a,c])=>(u-a[0])*(u-c[0])<=1e-10),u)
  // Verify each fold and every crossing of a terrain triangle edge.
  const cuts=[...top,...face,...feet].flat().map(v=>v[0])
  for(const [origin,d] of [[x-.632*nx,tx],[z-.632*nz,tz],[x+z-.632*(nx+nz),tx+tz]]){
    if(Math.abs(d)<1e-9)continue
    for(let k=Math.ceil((origin-.677*Math.abs(d))/step);k*step<=origin+.677*Math.abs(d);k++)
      cuts.push((k*step-origin)/d)
  }
  for(const u of cuts){
    const floor=h(x+tx*u-.632*nx,z+tz*u-.632*nz)
    assert(at(feet,u)<floor-.001,'floating inlet at '+[x,z])
    if(Math.abs(u)>.6520001)continue
    assert(at(face,u)>floor+.001,'buried inlet at '+[x,z])
    assert(Math.abs(at(face,u)-at(top,u))<.00001,'open inlet edge at '+[x,z])
  }
  drains++
  if(Math.abs(at(top,.62)-at(top,-.62))>.124)steep++
}

let slabs=0,channels=0,studs=0,tris=0,verts=0,peak=0,gap=0
for(const [x,z] of sites){
  const left=Math.floor(x/120)*120,top=Math.floor(z/120)*120
  area(left+60,top+60,331)
  const b=new District(world,left,top,120,0,1)
  const {items,kerbs}=roadLayers(b)
  const step=groundStep(b),n=120/step+1
  const y=new Float32Array(n*n),slope=new Int16Array(n*n*2)
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const u=left+i*step,v=top+j*step
    y[i+j*n]=apronVertex(u,v,meshVertex(b,u,v,step),step)
  }
  const h=gridSampler(b,y,n,step,retain(b,y,slope,n,step))

  // On a single terrain triangle, the residual height is linear.
  // Test every place each side of an apron or channel crosses a
  // terrain triangle. Also probe its centre for hidden ridges.
  function check(a,c,d,gutter){
    const turn=(d[0]-a[0])*(c[2]-a[2])-(d[2]-a[2])*(c[0]-a[0])
    assert(turn>=-1e-8,'Reversed face at '+a)
    const probe=(p,q,t)=>{
      const u=p[0]+(q[0]-p[0])*t,v=p[2]+(q[2]-p[2])*t
      const rise=p[1]+(q[1]-p[1])*t-h(u,v)
      if(gutter)assert(rise>.003,'Buried channel at '+[u,v])
      const miss=Math.abs(rise-p[3]-(q[3]-p[3])*t)
      if(gutter)gap=Math.max(gap,miss)
      else peak=Math.max(peak,miss)
    }
    const row=p=>[...p,p[1]-h(p[0],p[2])]
    const edges=[row(a),row(c),row(d)]
    for(let i=0;i<3;i++){
      const p=edges[i],q=edges[(i+1)%3]
      for(const k of [0,2,4]){
        const start=k===4?p[0]+p[2]:p[k],end=k===4?q[0]+q[2]:q[k]
        for(let j=Math.ceil(Math.min(start,end)/step);j*step<Math.max(start,end);j++)
          probe(p,q,(j*step-start)/(end-start))
      }
    }
    probe(edges[0],edges[1].map((v,i)=>(v+edges[2][i])*.5),2/3)
  }

  // Check identical support and winding of entire warning triangles.
  // Matching just the vertices would miss a diagonal through the pad.
  const faces=new Set(),warnings=[]
  const face=b.face.bind(b)
  b.face=(id,col,a,c,d,e,uv,...rest)=>{
    face(id,col,a,c,d,e,uv,...rest)
    const ramp=id==='kerb'&&col===0xe2e1d8&&uv[1]<stripBase
    // The top of the water table is the only kind-3 strip extending
    // above 21 mm along the profile. Ignore its short vertical return.
    const gutter=id==='kerb'&&uv?.some((v,i)=>i%2&&v>stripBase+3.02101*stripScale)
    const tactile=id==='tactile'
    if(!ramp&&!gutter&&!tactile)return
    function triangle(p,q,r){
      if(!tactile)check(p,q,r,gutter)
      if(gutter){channels++;return}
      const lift=tactile?.0041:0
      const key=[p,q,r].map(([x,y,z])=>[x,(y-lift).toFixed(6),z]).join('/')
      if(tactile){studs++;warnings.push(key)}
      else{slabs++;faces.add(key)}
    }
    triangle(a,c,d)
    if(e)triangle(a,d,e)
  }
  const inlets=[]
  createKerbs(b,kerbs,new Uint8Array(768*768*4),768,items,
    accessPaths(b,3.76),markings(b).cuts,h,inlets)
  for(const p of inlets)collar(b,p,h,step)
  for(const key of warnings)assert(faces.has(key),'Unsupported tactile at '+key)
  for(const part of b.batches.values()){
    assert(part.n.every(Number.isFinite)&&part.u.every(Number.isFinite))
    tris+=part.i.length/3
    verts+=part.p.length/3
  }
}
assert(slabs>3000&&channels>5000&&studs>200)
assert(peak<.00751&&gap<.004,JSON.stringify({peak,gap}))
assert(drains>100&&steep>0)
console.log('Kerb contact',{blocks:sites.length,drains,steep,slabs,channels,studs,peak,gap,tris,verts})
