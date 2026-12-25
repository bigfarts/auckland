// node test/vegetation-receivers.mjs
// Compare the filtered receiver against exact sun rays on bent blades.
import assert from 'node:assert/strict'
import {DirectionalLight,Vector3} from '../vendor/three/three.module.js'
import {tipPattern} from '../src/auckland/vegetation-growth.js'
import {evergreenTip} from '../src/auckland/vegetation-shoots.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {surfaces} from '../src/wgsl/surfaces/index.js'

let families=0
for(const [name,variants] of Object.entries(surfaces)){
  const leaf=/Auckland vegetation (crown|plane|blade|lamina)\b/.test(name)
  for(const [vertex,fragment] of Object.values(variants)){
    const text=vertex.join('\n')
    assert.equal(text.includes('scene.sunBearing * allowance'),leaf,name)
    assert.equal(text.includes('toLight * allowance'),/Auckland vegetation (bushBlade|strap|spines)\b/.test(name))
    if(!leaf)continue
    assert(text.includes('1.5f * max(0f, 1f - incidence * incidence)'))
    assert(text.includes('select(shadowWorldNormal, scene.sunBearing * allowance, vertexIn.uv.x >= 0f)'))
    assert(fragment.join('\n').includes('let shoulder = f * g * 0.8f * (f * g)'))
    families++
  }
}
assert(families>=12)

// Recover the sun direction in garden meshes from the orthographic
// map. Test the orientation and absence of lateral receiver motion.
const light=new DirectionalLight()
light.shadow.camera.up.set(0,0,-1)
for(let i=0;i<11;i++){
  light.position.setFromSphericalCoords(180,.047+i*.14,i*.53)
  light.updateMatrixWorld()
  light.shadow.updateMatrices(light)
  const m=light.shadow.matrix,e=m.elements
  const axis=new Vector3(-e[2],-e[6],-e[10]).normalize()
  assert(axis.distanceTo(light.position.clone().normalize())<1e-9)
  const old=new Vector3().applyMatrix4(m)
  const moved=axis.multiplyScalar(.019).applyMatrix4(m)
  assert(Math.hypot(old.x-moved.x,old.y-moved.y)<1e-8&&moved.z<old.z)
}

const garden=[3,4,5].map(i=>tipPattern(i,false,true))
for(const form of ['griselinia','karamu','hebe','camellia']){
  const [[g]]=plant(form,0)
  const {uv,color}=g.attributes
  const green=i=>uv.getX(i)>=0&&color.getY(i)>Math.max(color.getX(i),color.getZ(i))
  let blades=0
  for(let k=0;k<g.index.count;k+=3){
    const i=g.index.array
    const keep=green(i[k])
    assert(keep===green(i[k+1])&&keep===green(i[k+2]))
    blades+=Number(keep)
  }
  assert(blades>500&&blades<g.index.count/3)
}

// contactSun combines four bilinear comparison taps. Expand them to
// individual texels. The four weights per axis sum to one.
function weights(f){
  const g=1-f,s=.8*(f*g)**2,l=.25*g*g+s,r=.25*f*f+s,w=.25+.5*f
  return [l,1-w-l,w-r,r]
}
const bias=.0145,depth=.000046*194,width=176,centre=width*.5
const scratch=new Float64Array(width*width)
function coverage(x,y,z){
  const i=Math.floor(x),j=Math.floor(y)
  const a=weights(x-i),b=weights(y-j)
  let sum=0
  for(let v=0;v<4;v++)for(let u=0;u<4;u++){
    if(z+depth>=scratch[(j+v-1)*width+i+u-1])sum+=b[v]*a[u]
  }
  return sum
}

// Coordinates are in shadow texels, except z which increases towards
// the light in metres. Do not use the vertex normals for the reference.
function check(g,phase,texel,scale,stats){
  const light=new Vector3().setFromSphericalCoords(1,.41+1.89*phase,phase*32)
  const east=new Vector3(light.z,0,-light.x).normalize()
  const up=new Vector3().crossVectors(light,east)
  const {position,normal,uv}=g.attributes
  const vertices=Array.from({length:position.count},(_,i)=>{
    const p=new Vector3().fromBufferAttribute(position,i).multiplyScalar(scale)
    const n=new Vector3().fromBufferAttribute(normal,i).normalize()
    const nz=n.dot(light)
    return {x:centre+p.dot(east)/texel,y:centre+p.dot(up)/texel,z:p.dot(light),
      nx:n.dot(east),ny:n.dot(up),nz,offset:1.5*Math.max(0,1-nz*nz),green:uv.getX(i)>=0}
  })
  scratch.fill(-Infinity)
  const faces=[]
  function hit(t,x,y){
    const dx=x-t.a.x,dy=y-t.a.y
    const u=(t.cy*dx-t.cx*dy)/t.det,v=(t.bx*dy-t.by*dx)/t.det
    if(u<0||v<0||u+v>1)return -Infinity
    return t.a.z+(t.b.z-t.a.z)*u+(t.c.z-t.a.z)*v
  }
  const indices=g.index.array
  for(let i=0;i<indices.length;i+=3){
    const a=vertices[indices[i]],b=vertices[indices[i+1]],c=vertices[indices[i+2]]
    const bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y,det=bx*cy-by*cx
    if(Math.abs(det)<1e-8)continue
    const t={a,b,c,bx,by,cx,cy,det}
    faces.push(t)
    const x0=Math.ceil(Math.min(a.x,b.x,c.x)),y0=Math.ceil(Math.min(a.y,b.y,c.y))
    const x1=Math.floor(Math.max(a.x,b.x,c.x)),y1=Math.floor(Math.max(a.y,b.y,c.y))
    assert(Math.min(x0,y0)>=3&&Math.max(x1,y1)<width-3)
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const k=y*width+x
      scratch[k]=Math.max(scratch[k],hit(t,x,y))
    }
  }
  for(const t of faces){
    const {a,b,c,det}=t
    if(!a.green)continue
    const avg=key=>(a[key]+b[key]+c[key])/3
    const x=avg('x'),y=avg('y'),z=avg('z')
    const reference=faces.some(f=>f!==t&&hit(f,x,y)>z+1e-7)?0:1
    const old=coverage(x+avg('nx')*bias/texel,y+avg('ny')*bias/texel,z+bias*avg('nz'))
    const next=coverage(x,y,z+bias*avg('offset'))
    const w=Math.abs(det)*texel*texel
    stats.area+=w
    stats.prior+=w*Math.abs(reference-old)
    stats.next+=w*Math.abs(reference-next)
    stats.count++
  }
}

// Narrow and broad evergreen blades have fully opaque surfaces.
// Include the woody bearers in the shadow map. Deciduous leaf cutouts
// use the same receiver and have an independent seasonal coverage test.
for(const texel of [62/4096,74/2048]){
  const s={area:0,prior:0,next:0,count:0}
  for(const g of [tipPattern(1,false,true),evergreenTip('coast',false,true),evergreenTip('fig',true,false)]){
    for(let i=0;i<8;i++)check(g,(i+.3)/8,texel,.36+.06*i,s)
  }
  const shrubs={area:0,prior:0,next:0,count:0}
  for(const g of garden)for(let i=0;i<4;i++)check(g,(i+.6)/4,texel,.15+.062*i,shrubs)
  console.log({shrubs:shrubs.count,prior:shrubs.prior/shrubs.area,next:shrubs.next/shrubs.area})
  assert(shrubs.next<shrubs.prior)
  const prior=s.prior/s.area,next=s.next/s.area
  console.log({families,texel,receivers:s.count,prior,next})
  assert(next<prior*.89)
}
