// Compare generated leaves with their source trees before and after
// worker packing. Each triangle has to disappear as a unit.
import assert from 'node:assert/strict'
import {District} from '../src/auckland/batch.js'
import {meshFrom} from '../src/auckland/materials.js'
import {leafFall,treeOffset} from '../src/auckland/vegetation-autumn.js'
import {seasonalFamily,fallenLeavesVisible} from '../src/auckland/canopy-calendar.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {treeForm} from '../src/auckland/vegetation-packet.js'
import {district} from './district.mjs'
import {MeshLambertMaterial} from 'three'

for(const name of ['lime','poplar','plane','avenue','verge','young','standard']){
  const k=seasonalFamily(name)
  assert(k>0&&k<=4)
  assert.equal(k,seasonalFamily('road-'+name))
}
const {area,world}=district()
const mat={autumnLeaf:new MeshLambertMaterial()}
let leaves=0,evergreens=0,late=0
for(const [x,z] of [[5038,4235],[-3948,-283],[1700,-528],[6047,-870]]){
  area(x,z,245)
  const u=Math.floor(x/60)*60,v=Math.floor(z/60)*60
  for(const quality of [0,1,2]){
    const b=new District(world,u,v,60,0,quality)
    const site=new PlantingSite(b),g=b.batch('autumnLeaf')
    for(const crown of resolvedTrees(site)){
      const start=g.u.length
      const tree={...crown,y:site.elevation(crown.x,crown.z)}
      const family=seasonalFamily(treeForm(tree))
      const offset=treeOffset(tree.x,tree.z)
      assert(offset>=-13&&offset<=13)
      leafFall(site,tree)
      if(!family||family>4){
        assert.equal(start,g.u.length)
        evergreens++
      }
      for(let i=start;i<g.u.length;i+=18){
        const date=Math.floor(g.u[i]),life=Math.floor(Math.abs(g.u[i+1]))
        assert(date+offset>=111.5&&date+offset<=169.5)
        assert(life>=9&&life<=74)
        assert.equal(g.u[i+1]<0,family===1)
        assert(fallenLeavesVisible(date)&&fallenLeavesVisible(date+life-1))
        if(date+life>196)late++
        leaves++
      }
    }
    b.flush()
    const item=b.parts.find(p=>p.id==='autumnLeaf')
    if(!item)continue
    const {p,i,u:uv,n}=item
    assert.equal(p.length%27,0)
    assert.equal(i.length*27,p.length*24)
    assert.equal(n.length,p.length)
    assert(p.every(Number.isFinite)&&uv.every(Number.isFinite))
    for(let j=0;j<i.length;j+=3){
      const a=i[j],b=i[j+1],c=i[j+2]
      for(const k of [b,c]){
        assert.equal(Math.floor(uv[2*k]),Math.floor(uv[2*a]))
        assert.equal(Math.trunc(uv[2*k+1]),Math.trunc(uv[2*a+1]))
      }
      const area=(p[3*b+2]-p[3*a+2])*(p[3*c]-p[3*a])-(p[3*b]-p[3*a])*(p[3*c+2]-p[3*a+2])
      assert(area>0&&area<.018)
    }
    const mesh=meshFrom(item,mat,b)
    assert(mesh.receiveShadow&&!mesh.castShadow)
  }
}
assert(evergreens>0&&leaves>100&&late>0&&late<leaves*.7)
assert(!fallenLeavesVisible(46)&&!fallenLeavesVisible(303))
const tree={x:5038,z:4235,y:5,h:9,key:7265,rx:6,rz:5,dx:.1,dz:.2,form:'plane'}
function pack(overrides,level=0){
  const block=new District(world,5010,4200,60,level,1)
  leafFall({block,world,elevation:()=>5},{...tree,...overrides})
  return block.batch('autumnLeaf').p
}
const flat=pack({})
assert(flat.length>0)
assert.deepEqual(flat,pack({}))
assert.deepEqual([],pack({},1))
for(const form of ['pine','kauri','nikau','norfolk','fern','coast','rock','broad'])assert.deepEqual(pack({form}),[])
for(const key of ['wet','deck','station','market','bluff'])assert.deepEqual(pack({[key]:true}),[])
console.log(leaves,'folded leaves,',evergreens,'evergreen crowns,',late,'leaves persisting into July')
