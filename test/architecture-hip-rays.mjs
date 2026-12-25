// node test/architecture-hip-rays.mjs
import assert from 'node:assert/strict'
import {fold} from '../src/auckland/architecture-crimp.js'

// Shoot parallel sight lines obliquely across a ridge. On each vertical
// slice of its silhouette the visible faces must form one closed strip.
function sockets(fall,angle,length){
  const c=Math.cos(angle),s=Math.sin(angle),k=1/Math.hypot(1,fall)
  const project=([x,y,z])=>[c*k*(x-fall*y)-s*z,k*(x*fall+y)]
  const visible=[]
  function triangle(a,d,f){
    // Mirror the paint batch's back-face culling.
    const area=(d[0]-a[0])*(f[1]-a[1])-(f[0]-a[0])*(d[1]-a[1])
    if(area>0)visible.push([a,d,f])
  }
  const b={level:0,face(tag,tone,p,q,r,t){
    const [a,d,f]=[p,q,r].map(project)
    triangle(a,d,f)
    if(t)triangle(a,f,project(t))
  }}
  const w=length*k
  fold(b,[0,0,0],[w,-fall*w,0],true,1,(x,z)=>-fall*x-.37*Math.abs(z))
  for(let i=0;i<300;i++){
    const x=(.15+.7*(i+.5)/300)*length*c
    const spans=[]
    for(const points of visible){
      const y=[]
      for(let a=points[2],j=0;j<3;j++){
        const d=points[j]
        if((a[0]<x)!==(d[0]<x))y.push(a[1]+(d[1]-a[1])*(x-a[0])/(d[0]-a[0]))
        a=d
      }
      if(y.length)spans.push([Math.min(...y),Math.max(...y)])
    }
    let top=0
    for(const [lo,hi] of spans.sort((a,d)=>a[0]-d[0])){
      assert(lo<=top+1e-6,'Sky visible between ridge sockets')
      top=Math.max(top,hi)
    }
    assert(top>.086,'Missing exposed crown')
  }
}
for(const fall of [0,.16,.3,.54])for(const angle of [-1.44,-1.23,-.5,.2,.74,.96,1.17,1.42])for(const length of [.96,2.3,7.1])
  sockets(fall,angle,length)
console.log('Verified 28800 oblique ridge slices')
