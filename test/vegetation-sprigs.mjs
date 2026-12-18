// node test/vegetation-sprigs.mjs
// Check the carrier wood itself. A leaf can obscure a gap until it
// falls in autumn, and a cone can pinch out just short of a visible bud.
import assert from 'node:assert/strict'
import {crown} from '../src/auckland/vegetation-growth.js'
import {patterns} from '../src/auckland/vegetation-clusters.js'

const cell=x=>Math.floor(x*16)
const key=(x,y,z)=>x+y*512+z*262144

// Gather only indexed timber vertices. Model coordinates are in metres
// before each instance applies the survey height, spread and lean.
function timber(g){
  const p=g.attributes.position.array,bins=new Map()
  for(const i of new Set(g.index.array)){
    const j=3*i,k=key(cell(p[j]),cell(p[j+1]),cell(p[j+2]))
    if(!bins.has(k))bins.set(k,[])
    bins.get(k).push(j)
  }
  return (v,max,min=0)=>{
    let n=0
    for(let x=cell(v.x-max);x<=cell(v.x+max);x++)
      for(let y=cell(v.y-max);y<=cell(v.y+max);y++)
        for(let z=cell(v.z-max);z<=cell(v.z+max);z++){
          const row=bins.get(key(x,y,z))
          if(!row)continue
          for(const j of row){
            const d=(p[j]-v.x)**2+(p[j+1]-v.y)**2+(p[j+2]-v.z)**2
            if(d>=min*min&&d<=max*max)n++
          }
        }
    return n
  }
}

const counts={attachments:0,buds:0,arms:0,tips:0}
for(const form of patterns.map((_,i)=>'vault'+i)){
  const cache=new Map()
  const near=timber(crown(form,0,cache)[0][0])
  const middle=timber(crown(form,1,cache)[0][0])
  const {shoots,limbs}=cache.get(form)
  for(const {o} of shoots){
    assert(near(o,.00001),form+' missing leaf stalk')
    counts.attachments++
  }
  for(const {path,r,terminal} of limbs){
    if(terminal&&path.length===3){
      // At least three indexed vertices at the live node's radius.
      // A separate pointed cone plus a pair of flat tips fails this.
      assert(near(path[2],r[2]+.00001,r[2]-.00001)>=3,form+' pinched shaft')
      counts.buds++
    }
    if(path.length===2){
      assert(middle(path[0],.036),form+' lost lateral in middle tier')
      counts.arms++
    }
  }
}
for(const form of ['broad','bush','coast','fig','rock','thicket','kauri','podocarp']){
  const cache=new Map(),near=timber(crown(form,0,cache)[0][0])
  for(const {reach} of cache.get(form).tips){
    assert(near(reach,.00001),form+' missing terminal sleeve')
    counts.tips++
  }
}
for(const n of Object.values(counts))assert(n>0)
console.log(counts)
