import assert from 'node:assert/strict'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {roadLayers} from '../src/auckland/paving.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'

// Check the resulting kerb triangles on both shoulders of the
// previously missing lane, including the coarser neighbourhood mesh.
export function probeRamps(b,paths,lanes){
  const world=b.region
  let ramps=0
  const {items,kerbs}=roadLayers(b)
  createKerbs(b,kerbs,new Uint8Array(512*512*4),512,items,paths,[],(x,z)=>groundAt(b,x,z))
  const {p:v,i:t}=b.batches.get('kerb')
  for(const p of lanes)check(p)
  return ramps
  function check(p){
    const dx=p.ax-p.bx,dz=p.az-p.bz,d=Math.hypot(dx,dz)
    for(const s of [-.72,0,.72]){
      const edge=u=>[p.bx+(u*dx+s*dz)/d,p.bz+(u*dz-s*dx)/d]
      let lo=0,hi=2
      assert(sealDistance(world,...edge(lo))<0&&sealDistance(world,...edge(hi))>0)
      for(let k=0;k<18;k++){
        const m=(lo+hi)*.5
        if(sealDistance(world,...edge(m))>0)hi=m
        else lo=m
      }
      const [x,z]=edge(lo)
      let y=-Infinity
      for(let k=0;k<t.length;k+=3){
        const a=t[k]*3,c=t[k+1]*3,r=t[k+2]*3
        const u=x-b.ox-v[a],w=z-b.oz-v[a+2]
        if(Math.abs(u)>3||Math.abs(w)>3)continue
        const cx=v[c]-v[a],cz=v[c+2]-v[a+2],rx=v[r]-v[a],rz=v[r+2]-v[a+2]
        const det=cx*rz-rx*cz
        if(Math.abs(det)<1e-10)continue
        const g=(u*rz-w*rx)/det,h=(cx*w-cz*u)/det
        if(Math.min(g,h,1-g-h)<-.000006)continue
        y=Math.max(y,g*v[c+1]+h*v[r+1]+(1-g-h)*v[a+1])
      }
      const lip=y-groundAt(b,x,z)
      assert(lip>.008&&lip<.041,'Ramp height '+lip)
      ramps++
    }
  }
}
