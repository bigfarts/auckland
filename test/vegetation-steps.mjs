// The lawn and raised pavement can arrive in either order. Test an
// independent grass patch beneath a stair, a sloping apron and a slab.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {toVilla,home} from '../src/auckland/archive.js'
import {lawnMesh,lawnMaterial} from '../src/auckland/vegetation-lawn.js'
import {mulchCover,bindSteps} from '../src/auckland/vegetation-mulch.js'

const size=60,n=size+1,pad=3,width=(size+2*pad)*8,x=-180,z=-240
const heights=new Float32Array(n*n).fill(45),mask=new Uint8Array(width*width*4)
for(let m=0;m<mask.length;m+=4){mask[m+1]=32;mask[m+3]=255}
const [u,v]=toVilla(x+size/2,z+size/2)
let clipped=0,vertices=0,edge=0
for(const plantQuality of [1,2]){
  const mat={plantQuality,plantEye:new T.Vector3(u,46.82-home.alt,v)}
  lawnMaterial(mat)
  const group=new T.Group(),field=mulchCover(mat)
  lawnMesh(group,{mask,heights,n,step:1,width,pad},{x,z,size},mat)
  const s=group.children[0]
  s.update(null)
  const before=s.grass.count
  for(const yaw of [0,.391,Math.PI/4,1.137,Math.PI,-2.859]){
    const tx=Math.sin(yaw),tz=Math.cos(yaw)
    const flight=(a,b,half,steps,lip)=>({x:x+30+a*tx+b*tz,z:z+30+a*tz-b*tx,tx,tz,half,steps,lip})
    const steps=[flight(-1,-.1,4.31,[1.761,45.162]),
      flight(.761,-1,.63,[.38,45.32,.76,45.48,1.14,45.64,1.53,45.8]),
      flight(-3,1.2,1.51,[1.3,45.9],[-.48,-.39,-.42])]
    const packet={gardenSteps:steps,level:0,x:x+60,z}
    const first=new T.Mesh(),second=new T.Mesh()
    bindSteps(first,{...packet,level:1},mat)
    assert.equal(field.cells.size,0)
    bindSteps(first,packet,mat)
    s.update(null)
    const after=s.grass.count
    assert(after<before-50)
    clipped+=before-after
    const gap=(a,b)=>{
      let d=Infinity
      for(const p of steps){
        const i=a+x-p.x,j=b+z-p.z,t=i*tx+j*tz
        d=Math.min(d,Math.max(Math.abs(i*tz-j*tx)-p.half,-t,t-p.steps.at(-2)))
      }
      return d
    }
    for(const mesh of s.children){
      if(!mesh.visible)continue
      const wind=mesh===s.grass||mesh===s.thatch
      const p=mesh.geometry.attributes.position.array,d=mesh.instanceMatrix.array
      for(let k=0;k<mesh.count*16;k+=16){
        const a=d[k+12],b=d[k+14],rim=gap(a,b)
        assert(rim>0,'Root on a step')
        if(rim>.42)continue
        if(mesh===s.grass&&rim<.131)edge++
        for(let j=0;j<p.length;j+=3){
          const A=p[j],B=p[j+1],C=p[j+2]
          const X=a+A*d[k]+B*d[k+4]+C*d[k+8],Z=b+A*d[k+2]+B*d[k+6]+C*d[k+10]
          const bend=wind?Math.max(.0073,.741*B*d[k+5]):0
          assert(gap(X,Z)>bend-.0001,'Blade over pavement '+[yaw,mesh.name,rim,gap(X,Z),bend])
          vertices++
        }
      }
    }
    bindSteps(second,packet,mat)
    first.geometry.dispose()
    s.update(null)
    assert.equal(s.grass.count,after)
    second.geometry.dispose()
    assert.equal(field.cells.size,0)
    s.update(null)
    assert.equal(s.grass.count,before)
  }
}
assert(edge>120,'Bare strip outside the raised edge')
console.log({clipped,vertices,edge})
