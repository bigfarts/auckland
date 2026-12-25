// Exercise the generated label pipeline, including its CanvasTexture
// allocation, on anonymous and named approaches across several campuses.
import assert from 'node:assert/strict'
import {Group} from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds} from '../src/auckland/world.js'
import {lettering} from '../src/auckland/lettering.js'

const {world,get,area}=district()
const scenarios=[
  ['-10_0',3715432],['-12_-2',2666007],['-1_2',3965464],
  ['-5_-11',3821501,'hall'],['-12_-2',2665999,'school'],['-7_-6',3746446,'junior']
]
let frames=0,commands=0,balance=0
const posters=new Set()
function numbers(...v){
  assert(v.every(Number.isFinite))
  commands++
}
const ctx={translate:numbers,rotate:numbers,scale:numbers,arc:numbers,fill(){},beginPath(){},
  save(){balance++},restore(){balance--},fillRect(x,y,w,h){numbers(x,y,w,h);assert(w>0&&h>0)}}
const prior=globalThis.document
try{
  globalThis.document={createElement:()=>({getContext:()=>ctx})}
  for(const [tile,id,role] of scenarios){
    const s=get(tile),r=s.b.find(r=>r[0]===id)
    const {x,z}=pathBounds(r[1],.1,s.x,s.z)
    area(x,z,150)
    for(const level of [0,1]){
      const b=new District(world,x-.01,z-.01,.02,level,1)
      homes(b)
      const labels=b.finish().labels
      const boards=labels.filter(r=>r[9]==='notice')
      const expected=!!role&&!level
      assert.equal(boards.length,Number(expected),'Notice placement '+id)
      if(!role)assert(!labels.some(r=>r[9]==='shop'),'Repeated fascia '+id)
      if(!expected)continue
      const [board]=boards
      assert.equal(board[0].role,role)
      assert(board.slice(1,9).every(Number.isFinite))
      assert(labels.some(r=>r[9]==='shop'&&r[0].length>2))
      const c=Math.cos(board[4]),s=Math.sin(board[4])
      for(const [x,z,w,d] of b.obstacles){
        if(w!==.07||d!==.07)continue
        const a=x-b.ox-board[1],v=z-b.oz-board[3],depth=a*s+v*c
        if(depth>.08&&depth<2)assert(Math.abs(a*c-v*s)>.7,'Post obstructs notices at '+id)
      }
      posters.add(board[0].seed)
      const group=new Group()
      lettering(group,{},boards,0)
      assert.equal(group.children.length,1)
      const [{material,geometry}]=group.children
      assert(!geometry.attributes.letterLight,'Emissive paper')
      assert(geometry.attributes.position.array.every(Number.isFinite))
      assert(material.map.image.width<=300&&material.map.image.height<=200)
      material.map.dispose()
      material.dispose()
      geometry.dispose()
      frames++
    }
  }
}finally{
  if(prior===undefined)delete globalThis.document
  else globalThis.document=prior
}
assert.equal(posters.size,3)
assert.equal(balance,0)
assert(commands>1200)
console.log({frames,commands})
