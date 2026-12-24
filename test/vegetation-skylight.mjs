// node test/vegetation-skylight.mjs
// Check the cached sky integral against independent ray marches from
// inside real crowns. Include every depth slab and the edges of cells.
import assert from 'node:assert/strict'
import {RGFormat} from '../vendor/three/three.module.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {leafTransport} from '../src/auckland/vegetation-transport.js'

const shader={uniforms:{}}
leafTransport(shader,{})
const atlas=shader.uniforms.densityField.value
const {data,width,height,depth}=atlas.image,n=width/4
assert.equal(atlas.format,RGFormat)
assert.equal(width,height)
assert.equal(depth,n*3)
assert.equal(data.length,width*height*depth*2)
const cache=new Map(),seen=new Set()
let checks=0
for(const form of ['plane','broad','road-verge','vault4','road-standard']){
  const [,[leaves]]=crown(form,2,cache)
  const id=leaves.getAttribute('standLayer').getX(0)
  assert(!seen.has(id))
  seen.add(id)
  const X=(id%4)*n,Y=((id>>2)%4)*n,Z=(id>>4)*n
  const at=(x,y,z)=>2*(X+x+width*(Y+y+height*(Z+z)))
  // Independently integrate extinction from each centre to the sky.
  // The step lengths change with the inclination of each ray.
  function blocked(x,y,z){
    let intercepted=0
    for(let i=-1;i<=1;i++)for(let k=-1;k<=1;k++){
      let column=.5*data[at(x,y,z)]
      for(let d=1;y+d<n;d++){
        const u=x+d*i,v=z+d*k
        if(u<0||u>=n||v<0||v>=n)break
        column+=data[at(u,y+d,v)]
      }
      const metres=12*Math.sqrt(1+i*i+k*k)/n
      const transmission=Math.exp(-column*metres/21.25)
      intercepted+=(1-transmission)*[.28,.10,.08][i*i+k*k]
    }
    return 255*intercepted
  }
  let inner=0,outer=0
  for(let x=0;x<n;x++)for(let y=0;y<n;y++)for(let z=0;z<n;z++){
    const p=at(x,y,z)
    if(x===0||y===0||z===0||x===n-1||y===n-1||z===n-1){
      assert.equal(data[p]+data[p+1],0,form+' atlas border')
    }else if(data[p]){
      if(data[p+1]>192)inner++
      if(data[p+1]<64)outer++
      assert(Math.abs(data[p+1]-blocked(x,y,z))<.501,form+' sky visibility')
      checks++
    }
  }
  assert(inner>20&&outer>20,form+' needs foliage in sun and shade')
  const version=atlas.version
  const [,[middle]]=crown(form,1,cache)
  assert.equal(middle.getAttribute('standLayer').getX(0),id)
  assert.equal(atlas.version,version,'reuse the same atlas across distances')
}
console.log(checks,'sky probes across',seen.size,'crowns')
