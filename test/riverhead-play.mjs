// node test/riverhead-play.mjs [frame.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {riverPoint,riverShade} from '../src/auckland/architecture-riverhead-plan.js'
import {riverheadPlay} from '../src/auckland/streetscape-riverhead.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const {area,world}=district()
const [x,z]=riverPoint(.16,-30.61)
area(x,z,182)
const host=world.at(x,z).b.find(r=>r[0]===3657156)
assert(riverShade(host))
function build(level,dx=0,dz=0){
  const b=new District(world,x+dx,z+dz,8,level,2)
  riverheadPlay(b)
  return b.finish()
}
for(const [dx,dz] of [[-8,-8],[0,-8],[-8,0],[.01,.01]])assert.deepEqual(build(0,dx,dz).parts,[])
host[5]^=1
assert.deepEqual(build(0).parts,[])
host[5]^=1
assert(riverShade(host))

const measured=process.argv[2]&&JSON.parse(readFileSync(process.argv[2],'utf8'))
const stations={
  deck:[.15,-30.51,20.047],upper:[.22,-26.41,20.558],slide:[.24,-33.15,19.269],
  overhead:[4.01,-31.98,20.971],step:[3.91,-32.36,19.244],landing:[3.61,-28.7,19.642]
}
const boundaries=[
  [-6,-35.74,6,-35.74],[6,-35.74,6,-23.51],[6,-23.51,-6,-23.51],
  [-3.89,-35.74,-3.89,-23.51],[3.95,-31.44,3.95,-29.61],
  [1.21,-37.09,3.91,-37.09],[2.55,-38.76,2.55,-35.42]
]
const path=boundaries.flatMap(([a,b,c,d])=>Array.from({length:81},
  (_,j)=>riverPoint(a+(c-a)*j/80,b+(d-b)*j/80)))
const obstacles=[[.12,-30.33],[.38,-26.39],[.21,-32.9],[.16,-28.5],
  [4,-32.21],[3.57,-28.52],[3.49,-31.98],[-2.97,-28.65]]
let reference
for(let level=0;level<3;level++){
  const {parts,solids}=build(level)
  assert.equal(parts.length,1)
  assert.equal(solids.length,38)
  reference??=solids
  assert.deepEqual(solids,reference)
  const blocked=(u,v,r)=>solids.some(([a,b,w,h,angle])=>{
    const p=u-a,q=v-b,c=Math.cos(angle),s=Math.sin(angle)
    return Math.abs(p*c-q*s)<w+r&&Math.abs(p*s+q*c)<h+r
  })
  for(const [u,v] of obstacles)assert(blocked(...riverPoint(u,v),.13))
  const {p,n,i}=parts[0]
  assert.equal(parts[0].id,'paint')
  assert(i.length/3<[3000,1800,960][level])
  assert(i.every(k=>3*k<p.length)&&p.every(Number.isFinite))
  for(let j=0;j<n.length;j+=3)assert(Math.abs(Math.hypot(n[j],n[j+1],n[j+2])-127)<1)
  for(let j=0;j<i.length;j+=3){
    const [a,b,c]=[3*i[j],3*i[j+1],3*i[j+2]]
    const [ux,uy,uz]=[0,1,2].map(k=>p[b+k]-p[a+k])
    const [vx,vy,vz]=[0,1,2].map(k=>p[c+k]-p[a+k])
    assert(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)>1e-7)
  }
  function heights(data,low=false,selection=i){
    const ray=rays(data,'levels')
    ray.mesh(low?p.map((e,k)=>k%3===1?-e:e):p,selection,x,z)
    return ray.error()
  }
  const under=heights(path,true)
  for(const [j,[u,v]] of path.entries()){
    assert(!blocked(u,v,.23)&&!world.blocked(u,v,.2),JSON.stringify([j,u,v]))
    assert(-under[j]-world.terrain(u,v)>1.94,JSON.stringify([j,u,v,-under[j]]))
  }
  for(const [name,[u,v,y]] of Object.entries(stations)){
    const [h]=heights([riverPoint(u,v)])
    assert(Math.abs(h-y)<.124,JSON.stringify([name,level,y,h]))
    if(!measured)continue
    const data=measured[name]
    assert(data.length>=8)
    // Narrow beams and handholds are smaller than the spacing
    // between pulses. Only compare the median elevation of the run.
    if(name==='overhead'){
      const observations=data.map(p=>p[2]).sort((a,b)=>a-b)
      assert(Math.abs(h-observations[Math.floor(data.length/2)])<.041)
      continue
    }
    // Apply the same 20 m cutoff to the two low landing meshes
    // and the raw sections beneath the overhead apparatus.
    const below=name==='step'||name==='landing'
    const selected=below?i.filter((k,j)=>{
      const a=j-j%3
      return Math.max(p[3*i[a]+1],p[3*i[a+1]+1],p[3*i[a+2]+1])<20
    }):i
    const samples=heights(data,false,selected)
    const residual=Array.from(samples,(e,j)=>Math.abs(data[j][2]-e)).sort((a,b)=>a-b)
    const median=residual[Math.floor(residual.length/2)],high=residual.at(-1)
    assert(median<(below?.09:name==='slide'?.06:.028)&&high<.224)
    console.log(name,level,residual.length,median,high)
  }
}
