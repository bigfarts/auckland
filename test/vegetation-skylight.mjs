// node test/vegetation-skylight.mjs
// Check the cached sky integral against independent ray marches from
// inside real crowns. Include every depth slab and the edges of cells.
import assert from 'node:assert/strict'
import {RGFormat} from '../vendor/three/three.module.js'
import {seasonalFamily} from '../src/auckland/canopy-calendar.js'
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
let checks=0,woodSamples=0
for(const form of ['plane','broad','road-verge','vault4','road-standard','road-trailing','coast']){
  const [[far],[leaves]]=crown(form,2,cache)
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
  const [[mid],[middle]]=crown(form,1,cache)
  const [[near],[close]]=crown(form,0,cache)
  assert.equal(close.getAttribute('standLayer').getX(0),id)
  // The stem looks up the same green channel as the foliage, filtered
  // at the vertex rather than once per fragment. Check all three tiers
  // and the evergreen, deciduous and late-spring encodings.
  const family=seasonalFamily(form)
  for(const wood of [near,mid,far]){
    const {color,position}=wood.attributes
    assert.equal(color.count,position.count)
    assert.equal(color.itemSize,4)
    for(let i=0;i<color.count;i+=29){
      const code=color.array[i*4+3]
      const season=code>>6
      assert.equal(Math.min(2,season),family===4?1:family===0||family===5?2:0)
      const sky=season>=2?(255-code)/127:(code&63)/63
      const axis=(v,shift)=>Math.max(0,Math.min(n-1,(v+shift)*n/12-.5))
      const x=axis(position.getX(i),6),y=axis(position.getY(i),1),z=axis(position.getZ(i),6)
      let expected=0
      for(let u=Math.floor(x);u<=Math.ceil(x);u++)
        for(let v=Math.floor(y);v<=Math.ceil(y);v++)
          for(let w=Math.floor(z);w<=Math.ceil(z);w++){
            const weight=(1-Math.abs(x-u))*(1-Math.abs(y-v))*(1-Math.abs(z-w))
            expected+=weight*data[at(u,v,w)+1]/255
          }
      assert.ok(Math.abs(sky-expected)<.0081,form+' bark sky sample')
      woodSamples++
    }
  }
  assert.equal(middle.getAttribute('standLayer').getX(0),id)
  assert.equal(atlas.version,version,'reuse the same atlas across distances')
}
console.log(woodSamples,'bark samples and',checks,'sky probes across',seen.size,'crowns')
