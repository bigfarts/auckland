// Check the real shelf packer without requiring a display. A near number
// can use more texels, while its two copies still share a single tile.
import assert from 'node:assert/strict'
import {lettering} from '../src/auckland/lettering.js'

const noop=()=>{}
const ctx=new Proxy({},{get:(t,k)=>t[k]??noop})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
const plate=(number,x=0)=>[{type:'house',msg:number,extra:true},x,0,0,0,.18,.103,0xffffff,0,'traffic']

function pack(labels,quality,level=0){
  const result=[]
  lettering({add({geometry,material}){
    const {image:{width,height}}=material.map
    const {uv,position}=geometry.attributes
    for(let i=0;i<uv.count;i+=4){
      const u=uv.getX(i),v=uv.getY(i)
      const dx=Math.round((uv.getX(i+2)-u)*width),dy=Math.round((uv.getY(i+2)-v)*height)
      result.push({u,v,dx,dy,x:position.getX(i)})
    }
    material.map.dispose()
    material.dispose()
    geometry.dispose()
  }},{},labels,level,quality)
  return result
}

const copies=[plate('23'),plate('23',3)]
for(const [quality,dx,dy] of [[0,52,30],[1,114,66],[2,173,99]]){
  const [a,b]=pack(copies,quality)
  assert.deepEqual([a.dx,a.dy],[dx,dy])
  assert.deepEqual({...a,x:b.x},b)
  assert(Math.abs(b.x-a.x-3)<1e-5)
  for(const level of [1,2])assert.deepEqual(pack(copies,quality,level),pack(copies,0,level))
}
for(const quality of [1,2]){
  const group=Array.from({length:12},(_,i)=>plate(10+i+''))
  const cells=pack(group,quality)
  assert.equal(cells.length,group.length)
  assert(cells.every(c=>c.dx>=52&&c.dy>=30))
  const pixels=cells.reduce((sum,{dx,dy})=>sum+dx*dy,0)
  assert(pixels<=(quality===2?128000:57000))
}
console.log('Address atlas quality, layout, duplication and density checks passed')
