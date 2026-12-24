// node test/vegetation-bed-contact.mjs
// Look across the real triangles, including the portions between the
// old spokes. A height at a vertex alone cannot detect a floating chord.
import assert from 'node:assert/strict'
import {home} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {plantingBed} from '../src/auckland/vegetation-soil.js'
import {meshFrom} from '../src/auckland/materials.js'
import {bindBeds,mulchCover,bedsAt,inBed} from '../src/auckland/vegetation-mulch.js'
import {finishSources} from './wgsl-finish.mjs'

const mat={plantQuality:2,plantBed:{userData:{}}}
const field=mulchCover(mat)
let faces=0,samples=0,worst=0
function check(axis,grade,tree,row){
  const block=new District({},-120,420,60,0,2)
  const x=-93.17,z=452.056
  const elevation=(a,b)=>{
    const d=[0,a+93,b-452,a+b-359][axis]
    return 12.033+.23*(a-x)-.14*(b-z)+grade*Math.max(0,d)
  }
  const site={block,elevation,step:1,probe:()=>axis?.173:0,bedRadius:(x,z,r)=>r,
    clear:()=>true,clearOfPaths:()=>true,paved:()=>false}
  plantingBed(site,x,z,.73,8424,tree,row)
  const g=block.batches.get('plantBed'),spokes=tree?17:10
  const point=i=>[g.p[3*i]+block.ox,g.p[3*i+1],g.p[3*i+2]+block.oz]
  const gap=([u,h,v])=>h-elevation(u,v)-.132
  assert.equal(point(0)[0],x)
  assert.equal(point(0)[2],z)
  for(let j=2;j<=2*spokes;j+=2)assert(Math.abs(gap(point(j))-.0008)<1e-7)
  if(axis)assert(g.i.length>spokes*9)
  else assert.equal(g.i.length,spokes*9)
  assert(g.i.length<spokes*24,'excess terrain subdivision')
  for(let j=0;j<g.i.length;j+=3){
    const p=g.i.slice(j,j+3).map(point)
    const [[a,,b],[c,,d],[e,,f]]=p
    assert((d-b)*(e-a)>(c-a)*(f-b),'degenerate soil face')
    const lift=p.map(gap)
    faces++
    for(let k=0;k<=8;k++)for(let i=0;i+k<=8;i++){
      const weights=[(8-i-k)/8,i/8,k/8]
      const q=[0,1,2].map(m=>weights.reduce((sum,t,n)=>sum+t*p[n][m],0))
      const target=weights.reduce((sum,t,n)=>sum+t*lift[n],0)
      const error=Math.abs(gap(q)-target)
      assert(error<.0061,'floating bed on axis '+axis+' at '+q+' by '+error)
      worst=Math.max(worst,error)
      samples++
    }
  }
  const packet=block.finish()
  const mesh=meshFrom(packet.parts.find(t=>t.id==='plantBed'),mat,packet)
  assert(mesh.receiveShadow&&!mesh.castShadow)
  bindBeds(mesh,packet,mat)
  const beds=bedsAt(field,Math.floor(x),Math.floor(z))
  assert.equal(beds.length,1)
  assert(inBed(beds,x,z))
  mesh.geometry.dispose()
  assert.equal(field.cells.size,0)
}
for(const grade of [-.13,.13])for(let axis=0;axis<4;axis++){
  check(axis,grade,false)
  check(axis,grade,true)
  check(axis,grade,false,{rx:.61,rz:.49,yaw:.43})
}
for(const key of ['Auckland root relief','Auckland root wells']){
  for(const {fragment} of finishSources(key)){
    assert.match(fragment,/if \(edge > rim\)/)
    assert.match(fragment,/let brokenEdge = .*thatch/)
    assert.equal(fragment.match(/textureSample\(bedTurfMap/g)?.length,1)
  }
}
for(const {fragment} of finishSources('Auckland roads')){
  assert.match(fragment,/dot\(view, dir\) \* lifted/)
  assert.match(fragment,/contact = .*live - cut/)
  // Rotate a 20% grade into the viewer basis. Saturating the edge
  // samples may turn the estimated bearing by up to 45 degrees.
  assert.match(fragment,/let across = dot\(dir, fall\) - abs\(dot\(vec2f\(-dir.y, dir.x\), fall\)\)/)
  const pair=re=>[...fragment.match(re)[0].matchAll(/(\d+\.\d+)f/g)].map(m=>+m[1])
  const [c,s]=pair(/let fall = vec2f\(n.x .+/)
  const [on,full]=pair(/let runoff = smoothstep\(.+/)
  assert(on>0&&full>on)
  for(let a=0;a<6.28;a+=.1){
    const x=Math.cos(a+home.angle)*.196,z=Math.sin(a+home.angle)*.196
    const R=x*c+z*s,S=z*c-x*s
    const flow=b=>R*Math.cos(b)+S*Math.sin(b)-Math.abs(S*Math.cos(b)-R*Math.sin(b))
    assert(flow(a)>full)
    for(let i=-4;i<=4;i++){
      const err=i*Math.PI/16
      for(const side of [Math.PI,-Math.PI/2,Math.PI/2])assert(flow(a+err+side)<on)
    }
  }
}
console.log({faces,samples,worst})
