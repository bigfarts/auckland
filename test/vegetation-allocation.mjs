// A visible shoot changes range, never the folded mesh or the number
// of detailed shoots allocated to the cluster that supports it.
import assert from 'node:assert/strict'
import {crown,tipMatrices} from '../src/auckland/vegetation-growth.js'
const cache=new Map()
let groups=0,shoots=0,selected=0
for(const form of ['broad','verge','road-standard','road-plane','coast','vault1']){
  const [[wood],[leaves]]=crown(form,0,cache)
  assert.ok(wood.index.count>0)
  const tree=cache.get(form),root=leaves.attributes.shootRoot
  assert.equal(root.itemSize,4)
  const near=tipMatrices(form,cache),inner=tipMatrices(form,cache,true)
  assert.equal(near.count+inner.count,tree.shoots.length)
  let outer=0,changed=0
  for(const group of tree.clusters){
    let budget=0,cost=0
    for(const a of group){
      if(!a.sheltered)budget++
      if(a.detail!==false)cost++
      if(a.sheltered===(a.detail!==false))changed++
    }
    assert.equal(cost,budget,form+' changed detail budget within a cluster')
    outer+=cost
    groups++
  }
  assert.ok(changed>0,form+' never exposed an alternative tip')
  assert.equal(outer,near.count)
  // The folded surface must point to the same distance band as its
  // matching leaf mesh, including repeated origins on the same stem.
  const bands=new Set()
  for(let i=0;i<root.count;i++)bands.add([root.getX(i),root.getY(i),root.getZ(i),root.getW(i)].join('/'))
  for(const [tips,flag] of [[near,1],[inner,0]])for(let i=0;i<tips.count;i++){
    const m=tips.matrices,n=i*16
    assert.ok(bands.has([m[n+12],m[n+13],m[n+14],flag].join('/')),form+' lost matching spray')
  }
  shoots+=tree.shoots.length
  selected+=outer
}
console.log({groups,shoots,selected})
