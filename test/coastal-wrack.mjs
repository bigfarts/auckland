import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {gridSampler} from '../src/auckland/paving.js'
import {wrack} from '../src/auckland/coastal-wrack.js'

const {area,world}=district()
const field=new Uint8Array(121*121*3)
for(let i=2;i<field.length;i+=3)field[i]=255
const empty=new Uint8Array(field.length)
let stations=0,triangles=0,highest=0,lowest=0
for(const [x,z,west] of [[2386,-7685,false],[7336,-891,false],[9410,-506,false],
  [-25515,9942,true],[-29148,-4426,true],[-25136,14033,true]]){
  area(x,z,176)
  const ox=Math.floor(x/120)*120,oz=Math.floor(z/120)*120
  const make=(q=1,level=0)=>new District(world,ox,oz,120,level,q)
  // Use the actual triangle heights at Takapuna, Mission Bay, St Heliers,
  // Piha, Muriwai and Karekare. Include a path across the centre of each.
  const b=make(),step=groundStep(b),n=120/step+1
  const heights=new Float32Array(n*n)
  for(let i=0;i<n*n;i++){
    heights[i]=meshVertex(b,ox+i%n*step,oz+Math.floor(i/n)*step,step)
  }
  const grid=gridSampler(b,heights,n,step)
  const open=(x,z)=>Math.abs(x-ox-60)>2
  const run=(tile,mask=field,test=open)=>{
    wrack(tile,grid,test,mask,west)
    assert(!tile.obstacles.length)
    return tile.batches.get('paint')
  }
  assert.equal(run(make(2,1)),undefined)
  assert.equal(run(make(2,2)),undefined)
  assert.equal(run(make(),empty),undefined)
  assert.equal(run(make(),field,()=>false),undefined)
  const full=run(make(2))
  assert(full.i.length/3>500)
  for(const q of [0,1,2]){
    const {p,i,c,n}=run(make(q))
    assert(p.every(Number.isFinite)&&n.every(Number.isFinite)&&c.every(Number.isFinite))
    assert.deepEqual(p,full.p.slice(0,p.length))
    assert(i.length/3<[1420,5780,8390][q])
    triangles+=i.length/3
    let buried=0,tide=0
    for(let k=0;k<p.length;k+=3){
      const x=ox+p[k],y=p[k+1],z=oz+p[k+2]
      assert(open(x,z))
      const h=y-grid(x,z)-.132
      assert(h>-.024&&h<.066)
      if(h<0)buried++
      if(Math.abs(y-(west?1.949:1.438))<.185)tide++
      lowest=Math.min(lowest,h)
      highest=Math.max(highest,h)
    }
    assert(buried*3/p.length>.191)
    assert(tide*3/p.length>.41)
    stations++
  }
}
console.log({stations,triangles,lowest,highest})
