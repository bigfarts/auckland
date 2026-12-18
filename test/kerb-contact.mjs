// Replay node test/kerb-contact.mjs with the road layers, driveway
// chains, crossing cutdowns and fitted ground used by the street worker.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {retain} from '../src/auckland/streetscape-cut.js'
import {groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {roadLayers,gridSampler} from '../src/auckland/paving.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {apronVertex} from '../src/auckland/quay-profile.js'
import {stripBase,stripScale} from '../src/auckland/streetscape-kerb-section.js'

const {world,area}=district()
const sites=[
  [-6438,8094],[-277,2878],[8142,12648],[6504,1932],[-1421,1091],[-2198,-1177],[8991,12801],
  [-1128,3272],[-175,2992],[-131,2833],[-188,3039],[-236,3192],[649,-17817],
  [-2302,-7367],[-87,-585],[-204,-79],[-6956,5100],[-10889,-3092],[1260,-951]
]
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
  createKerbs(b,kerbs,new Uint8Array(768*768*4),768,items,
    accessPaths(b,3.76),markings(b).cuts,h)
  for(const key of warnings)assert(faces.has(key),'Unsupported tactile at '+key)
  for(const part of b.batches.values()){
    assert(part.n.every(Number.isFinite)&&part.u.every(Number.isFinite))
    tris+=part.i.length/3
    verts+=part.p.length/3
  }
}
assert(slabs>3000&&channels>5000&&studs>200)
assert(peak<.00751&&gap<.004,JSON.stringify({peak,gap}))
console.log('Kerb contact',{blocks:sites.length,slabs,channels,studs,peak,gap,tris,verts})
