// Compare measured low profiles with their actual street-level meshes.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {canopyCell} from '../src/auckland/canopy-light.js'

const {world,area}=district()
let checked=0
for(const [x,z,top,diameter] of [
  [-8690.39,-6729.71,25.45,3.4],
  [-1091.9,-1738.42,22.21,2.66],
  [317.24,3960.95,56.92,2.36]
]){
  area(x,z,160)
  for(const level of [0,1]){
    const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,level,2)
    treesIn(b)
    const site=new PlantingSite(b)
    const near=b.crowns.filter(t=>Math.hypot(t.x+b.ox-x,t.z+b.oz-z)<1.16)
    assert.equal(near.length,1,'Missing or duplicate planting at '+[x,z])
    const [t]=near,[{form,data:m}]=treePacket([t],2)
    assert.equal(form,'griselinia')
    assert(Math.hypot(t.x+b.ox-x,t.z+b.oz-z)<.001)
    assert.equal(canopyCell(t,193,1,1),canopyCell(t,46,1,1))
    for(const lod of [0,1,2,3]){
      let peak=-Infinity,lo=Infinity,hi=-Infinity
      const close=lod===3
      for(const [mesh] of plant(form,close?0:lod,undefined,close)){
        if(lod===0||close){
          // A few leaves on the right outer contour can still give the
          // correct width. Check the amount of projected foliage too.
          const {position:p,uv}=mesh.attributes
          const index=mesh.index.array
          let side=0
          for(let i=0;i<index.length;i+=3){
            const a=index[i],b=index[i+1],c=index[i+2]
            if(uv.getX(a)<0)continue
            side+=Math.abs((p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-
              (p.getX(c)-p.getX(a))*(p.getY(b)-p.getY(a)))*.5
          }
          const projected=side*Math.hypot(m[0],m[2])*m[5]
          assert(projected>1.5*diameter*(top-m[13]),'Sparse garden crown')
          assert(p.count<=(close?27000:11000),'Oversized garden mesh')
        }
        const p=mesh.attributes.position
        for(let k=0;k<p.count;k++){
          const u=p.getX(k),v=p.getZ(k)
          const X=x+m[0]*u+m[8]*v,Z=z+m[2]*u+m[10]*v
          const y=m[13]+m[5]*p.getY(k)
          peak=Math.max(peak,y)
          const along=(X-x)*Math.cos(t.yaw)-(Z-z)*Math.sin(t.yaw)
          lo=Math.min(lo,along)
          hi=Math.max(hi,along)
          assert(site.clear(X,Z,.02),'Crown crosses path or wall at '+[X,Z])
          checked++
        }
      }
      assert(Math.abs(peak-top)<.12,[x,z,lod,peak,top].join(' '))
      assert(Math.abs(hi-lo-diameter)<diameter*(lod===2?.13:.05),'Narrow side crown')
    }
  }
}
console.log({gardenVertices:checked})
