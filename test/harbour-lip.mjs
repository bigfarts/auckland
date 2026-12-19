import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {bend,slope,pier} from '../src/auckland/crossing.js'
import {Ray,Vector3} from '../vendor/three/three.module.js'
import {crossingGeometry} from '../src/auckland/harbour.js'
import {spanSignature} from '../src/auckland/span-layout.js'
import {ephemeris,observer,cityInstant} from '../src/auckland/celestial.js'
import {surfaces} from '../src/wgsl/surfaces/index.js'
import {reflectStage} from '../src/webgpu/layout.js'

// Exercise the shipping compact geometry, including the transport pass.
const meta={bridgeSurf:{userData:{tile:4.65}},pierFace:{userData:{tile:3.81}},compact:true}
const {group}=crossingGeometry(new Proxy(meta,{get:(o,k)=>o[k]||{userData:{}}}))
const data=readFileSync(new URL('../Auckland-data/iron.js',import.meta.url),'utf8')
const transport=gunzipSync(Buffer.from(data.split('"')[3],'base64'))
assert.equal(spanSignature(group),transport.readUInt32LE(4))
assert.equal(transport.length,8+4*group.children.reduce((n,m)=>n+m.geometry.attributes.position.count,0))

const variants=surfaces['lambert/Auckland daylight crossing steel lights steel']
for(const [name,[v,f]] of Object.entries(variants)){
  const box=name.includes('both')
  const vertex=reflectStage(v.join('\n'),true),fragment=reflectStage(f.join('\n'),false)
  assert.equal(vertex.attributes.some(a=>a.location===2&&a.name==='uv'),box)
  assert.equal(fragment.code.includes('lipOffset'),box)
  assert.equal(fragment.code.includes('smoothstep(cell, 2f * cell, gap)'),box)
  assert.equal(fragment.code.includes('vehicleShadow(visible * light'),box)
}

const sky=minutes=>new Vector3(...ephemeris(
  cityInstant('2027-02-11',minutes),observer(-44,-3556.96),true
).vector).applyQuaternion(group.quaternion.clone().invert())
const lights=[sky(17*60+48),sky(8*60+40)]
let panels=0,maxError=0,almashadow=0,probes=0
for(const m of group.children){
  if(!m.name.endsWith('bridgeBox'))continue
  const {position:p,uv}=m.geometry.attributes
  const point=i=>new Vector3().fromBufferAttribute(p,i)
  const delta=i=>new Vector3(uv.getX(i)+8,uv.getY(i),0)
  for(let i=0;i<p.count;i++){
    if(uv.getX(i)>=0)continue
    // The fourth quad in each wing is the fascia. Test against the
    // actual lower edge, independent of the formula encoding offsets.
    const a=point(i+12),b=point(i+15),edge=b.clone().sub(a).normalize()
    assert.ok(point(i+13).y>a.y&&point(i+14).y>b.y)
    const panel=[]
    for(let j=i;j<i+4;j++){
      assert.ok(uv.getX(j)<0)
      const d=delta(j),v=point(j)
      assert.ok(Math.abs(d.x)>.8)
      const error=d.clone().add(v).sub(a).cross(edge).length()
      assert.ok(error<.00015,'deck edge detached '+error)
      maxError=Math.max(error,maxError)
      panel.push({v,d})
    }
    const {v:top,d:start}=panel[1],{v:base,d:end}=panel[0]
    const light=lights[+(start.x>0)]
    const upright=edge.clone().cross(light).normalize()
    if(upright.y<0)upright.negate()
    const darkness=start.dot(upright),open=end.dot(upright)
    if(darkness<0&&open>0){
      const f=darkness/(darkness-open)
      const boundary=top.clone().lerp(base,f)
      // Intersect the solar ray with the vertical plane containing the
      // fascia. Its hit must be on the lower edge, regardless of bank.
      const horizontal=edge.clone().cross(new Vector3(0,1,0))
      const reach=a.clone().sub(boundary).dot(horizontal)/light.dot(horizontal)
      assert.ok(reach>0)
      const residual=boundary.clone().addScaledVector(light,reach).sub(a).cross(edge).length()
      assert.ok(residual<.00025,'solar shadow drift '+residual)
      if(start.x<0&&Math.abs(top.z+1371.875)<.01){
        almashadow=top.y-boundary.y
        // Check the top 14 cm separately. The lower shadow transition is
        // further than two district texels away, but the whole strip is
        // directly behind the fascia at this time.
        for(const h of [0,.035,.07,.105,.14]){
          const v=top.clone().lerp(base,h/(top.y-base.y))
          const run=a.clone().sub(v).dot(horizontal)/light.dot(horizontal)
          const hit=v.addScaledVector(light,run)
          const y=a.y+edge.y*(hit.z-a.z)/edge.z
          assert.ok(hit.y>y&&hit.y<y+point(i+13).y-a.y)
        }
      }
      probes++
    }
    panels++
    i+=3
  }
}
assert.equal(panels,1024)
assert.ok(probes>900)
// The 17:48 sun projects the rim onto the banked west web.
assert.ok(Math.abs(almashadow-.59165)<.0001)

// On the banked viaduct the crossheads must touch both flanges, while
// each upright still ends inside the cap. Probe the actual intersections.
const caps=[group.children.find(n=>n.name.endsWith('pierFace')).geometry]
const boxes=group.children.filter(n=>n.name.endsWith('bridgeBox')).map(n=>n.geometry)
const ray=new Ray(new Vector3(),new Vector3(0,-1,0))
const a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3()
function layers(meshes,s,r){
  const across=r/Math.hypot(1,slope(s))
  ray.origin.set(bend(s)+across,80,-s+slope(s)*across)
  const heights=[]
  for(const g of meshes){
    const p=g.attributes.position,idx=g.index.array
    for(let i=0;i<idx.length;i+=3){
      a.fromBufferAttribute(p,idx[i])
      if(Math.abs(a.z-ray.origin.z)>6)continue
      b.fromBufferAttribute(p,idx[i+1])
      c.fromBufferAttribute(p,idx[i+2])
      if(ray.intersectTriangle(a,b,c,false,hit))heights.push(hit.y)
    }
  }
  return heights.sort((u,v)=>v-u).filter((y,i,h)=>!i||h[i-1]-y>.001)
}
let contacts=0,posts=0
for(const [from,to,count] of [[pier[7],1356,12],[1356,1597,16]]){
  for(let j=1;j<=(to===1356?count:count-1);j++){
    const s=from+(to-from)*j/count
    for(const r of [-16.25,16.25]){
      const overlap=layers(caps,s,r)[0]-layers(boxes,s,r).at(-1)
      assert.ok(overlap>.012&&overlap<.026,'Flange contact at '+s+'/'+r)
      contacts++
    }
    for(const r of [-13,-4.676,4.676,13]){
      const [head,post,bottom]=layers(caps,s,r)
      assert.ok(head-post>.85&&post>bottom,'Column contact at '+s+'/'+r)
      posts++
    }
  }
}
assert.equal(contacts,54)
assert.equal(posts,108)
console.log({panels,probes,maxError,almashadow,contacts,posts,signature:spanSignature(group)})
