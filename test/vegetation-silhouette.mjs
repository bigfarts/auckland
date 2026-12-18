// Test reduced leaf sprays against the same canonical envelopes used
// for the collision solver and the far optical models.
import assert from 'node:assert/strict'
import {profiles} from '../src/auckland/vegetation-profiles.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {seasonalShoots} from '../src/auckland/vegetation-phenology.js'

const forms=['broad','plane','lime','road-verge','road-young','road-standard',
  'road-coast','road-thicket','bush','kauri','vault0','pine']
const cache=new Map()
const axes=Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)])
let vertices=0,triangles=0,compared=0
const error=[0,0]
function rim(p){
  const support=new Float64Array(axes.length*3)
  for(let k=0;k<p.length;k+=3)for(const [i,[c,s]] of axes.entries()){
    const r=p[k]*c+p[k+2]*s
    for(let j=0;j<3;j++){
      const a=i*3+j
      support[a]=Math.max(support[a],r+p[k+1]*j*.5)
    }
  }
  return support
}

for(const form of forms){
  const profile=atob(profiles[form])
  let near
  for(const level of [0,1,2]){
    const source=crown(form,level,cache)
    const draw=crown(form,level,cache,profiles[form])
    for(let i=0;i<source.length;i++){
      const [ref,id]=source[i],[g,name]=draw[i]
      assert.equal(name,id)
      const foliage=/^tree(Plane|Crown)/.test(id)
      if(foliage){
        seasonalShoots(ref,form)
        seasonalShoots(g,form)
      }
      const p=g.attributes.position.array,q=ref.attributes.position.array
      assert.equal(p.length,q.length)
      assert.deepEqual(g.index.array,ref.index.array)
      vertices+=p.length/3
      triangles+=g.index.count/3
      for(const [k,attr] of Object.entries(ref.attributes))
        if(k!=='position'||!foliage||!level||!cache.get(form).tips)assert.deepEqual(attr.array,g.attributes[k].array)
      if(!foliage)continue
      if(!level){near=rim(q);continue}
      // Any displacement must be a translation of the full triangle.
      const index=g.index.array
      for(let k=0;k<index.length;k+=3){
        for(let corner=1;corner<3;corner++)for(let dim=0;dim<3;dim++){
          const a=3*index[k]+dim,b=3*index[k+corner]+dim
          assert(Math.abs(p[a]-q[a]-p[b]+q[b])<.000003)
        }
      }
      // Check only moves. All other points are covered by the original
      // profile-generation tests.
      const scale=32*(level===1?.941:.836)
      for(let k=0;k<p.length;k+=3){
        if(p[k]===q[k]&&p[k+1]===q[k+1]&&p[k+2]===q[k+2])continue
        const row=Math.min(23,Math.floor(p[k+1]*2))*16
        for(const [a,[c,s]] of axes.entries()){
          const d=Math.round((p[k]*c+p[k+2]*s)*scale)
          assert(d<=profile.charCodeAt(row+a),form+' expanded clearance envelope')
        }
      }
      const [base,next]=[q,p].map(rim)
      for(let k=0;k<base.length;k++){
        error[0]+=(base[k]-near[k])**2
        error[1]+=(next[k]-near[k])**2
        compared++
      }
    }
  }
}
const rms=error.map(v=>Math.sqrt(v/compared))
assert(rms[1]<rms[0], 'No reduction in silhouette drift')
console.log('Aligned foliage',vertices,triangles,rms)
