// Clipped rows need a strip of soft earth rather than a row of discs.
// Slice the rendered UV field at the centres and between adjacent roots.
import assert from 'node:assert/strict'
import {District} from '../src/auckland/batch.js'
import {plantingBed} from '../src/auckland/vegetation-soil.js'

function patch(x,step,depth,i){
  const block=new District({},0,0,60,0,0)
  const site={block,elevation:(x,z)=>.085*x-.137*z,bedRadius:(x,z,r)=>r,
    probe:()=>0,clear:()=>true,paved:()=>false}
  plantingBed(site,x,0,depth,i*57343,false,{yaw:0,rx:.58*step,rz:depth})
  const g=block.batches.get('plantBed')
  assert.equal(g.i.length,30*3)
  assert.equal(g.p.length,21*3)
  const triangles=[]
  for(let j=0;j<g.i.length;j+=3){
    const f=g.i.slice(j,j+3).map(k=>{
      const [x,y,z]=g.p.slice(3*k,3*k+3)
      assert.ok(y>site.elevation(x,z)+.132)
      return [x,z,g.u[2*k],g.u[2*k+1]]
    })
    const [[a,b],[c,d],[e,h]]=f
    assert.ok((d-b)*(e-a)>(c-a)*(h-b))
    triangles.push(f)
  }
  return triangles
}

// The shader mixes turf back in as length(uv) grows. Interpolate along
// the triangle edges and then test at a common depth across the strip.
function edge(faces,x,z){
  let minimum=Infinity
  for(const f of faces){
    let left
    for(let j=0;j<3;j++){
      const [ax,az,au,av]=f[j],[bx,bz,bu,bv]=f[(j+1)%3]
      if((ax>x)===(bx>x))continue
      const t=(x-ax)/(bx-ax),h=az+t*(bz-az),u=au+t*(bu-au),v=av+t*(bv-av)
      if(!left){left=[h,u,v];continue}
      const [l,a,b]=left
      if(h===l||z<Math.min(h,l)||z>Math.max(h,l))continue
      const w=(z-l)/(h-l)
      minimum=Math.min(minimum,Math.hypot(a+w*(u-a),b+w*(v-b)))
    }
  }
  return minimum
}

let samples=0
for(const [step,depth] of [[.91,.41],[1.08,.56],[1.34,.803],[1.454,.93]]){
  for(let i=0;i<25;i++){
    const faces=patch(0,step,depth,i).concat(patch(step,step,depth,i+1))
    for(let col=0;col<=24;col++)for(const side of [-1,1]){
      const x=step*col/24+.0001
      assert.ok(edge(faces,x,side*Math.min(.524,depth*.66))<.856,'break in the planted strip')
      samples++
    }
  }
}
console.log(samples,'continuous hedge-bed samples')
