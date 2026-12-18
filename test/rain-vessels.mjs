// A scheduled boat should not leave its cabin behind in the world-space
// rain survey. Check actual hull and superstructure triangles in boat
// coordinates and sample a boarded pedestrian before and after a turn.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {District} from '../src/auckland/batch.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {ferries,ferryPoint} from '../src/auckland/quay-ferries.js'
import {promenade} from '../src/auckland/ferry-passenger-access.js'
import {catamaran} from '../src/auckland/quay-catamaran.js'
import {seaway,saloon,observation} from '../src/auckland/ferry-seaway.js'
import {lowerDeck} from '../src/auckland/seaway-hull.js'
import {upperWorks} from '../src/auckland/seaway-house.js'
import {vesselCover} from '../src/auckland/rain-vessel.js'

function model(f,level){
  const b=new District(null,0,0,0,level,1)
  if(f.vehicle)b.at(0,f.y,0,0,()=>{lowerDeck(b);upperWorks(b)})
  else catamaran(b,{...f,x:0,z:0,r:0,s:0,c:1,dynamic:true})
  const mode=level?'hull':'cabin'
  return {children:b.finish().parts.map(({id,p,i})=>({
    name:'Passenger ferry '+mode+' '+id,
    geometry:{attributes:{position:{array:p}},index:{array:i}}
  }))}
}
const eye=new T.Vector3(),visible=new Map(),sim={active:[],display:{visible}}
const view={info:{},region:{marina:{ferries:sim}},camera:{position:eye},weather:{wetness:{value:1}}}
const rain=vesselCover(view)
let checked=0
for(const source of [...ferries,seaway]){
  const f={...source}
  if(!f.vehicle)f.decks=promenade(f)
  visible.set(f.id,{root:{children:[model(f,1),model(f,0)]}})
  const spots=f.vehicle?[
    [0,12,0,true],[-3,14,saloon,true],[-3,14,observation,true],
    [.156,5.414,observation,false],[4.178,33.7,0,false]
  ]:[
    [0,(f.aft+f.fore)*.5,0,true],[0,f.l-1,0,false],
    [0,(f.decks.deck+f.decks.tail)*.5,f.decks.mid,true],
    [0,4.25,f.big?f.decks.top:f.decks.mid,false]
  ]
  let version
  for(const [x,z,r] of [[1637,-1778,.318],[21746,-7901,-2.452]]){
    const boat={...f,x,z,r,c:Math.cos(r),s:Math.sin(r),y:f.y+.024}
    const [a,b]=ferryPoint(boat,0,f.l*.5)
    sim.active=[{id:f.id,x:a,z:b,model:boat,path:{f},speed:8.2,course:r}]
    for(const [u,d,y,sheltered] of spots){
      const [px,pz]=toVilla(...ferryPoint(boat,u,d))
      eye.set(px,boat.y+y+1.671-home.alt,pz)
      rain.update(true)
      const {rainHulls,rainCabin}=view.info
      assert.equal(rainHulls,1)
      assert.equal(rainCabin>.5,sheltered,`${f.id}: ${u},${d},${y} cover ${rainCabin}`)
      const {rainFleet,vesselStern,vesselBasis}=rain.uniforms
      version??=rainFleet.value.version
      assert.equal(version,rainFleet.value.version,'unchanged hull should reuse its survey')
      const [ox,,oz]=vesselStern.value,[c,s]=vesselBasis.value
      assert(Math.abs(-c*ox-s*oz-u)<.0001)
      assert(Math.abs(c*oz-s*ox-d)<.0001)
      checked++
    }
  }
}
rain.update(false)
assert.equal(view.info.rainHulls,0)
assert.equal(view.info.rainCabin,0)
console.log(checked,'sailing deck and weather shelter checks')
