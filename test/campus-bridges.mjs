// A campus building and its short mapped footbridge stream separately.
// Check the public walking query at the actual intersections, including
// the overlapping steps of a pad and its door threshold.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {home,toVilla} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {pathBounds} from '../src/auckland/world.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {Stream} from '../src/auckland/stream.js'

const controls=[
  ['-5_-11',3821161,3821691],['-3_5',3658949],['-1_-6',-906019034],
  ['-1_5',3948989,3948991,3948993,3949011,3949015,3949041],
  ['-1_6',3671205],['9_6',4090153,4090165],['12_2',4126265,4126266]
]
const {world,get,area}=district()
const app=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},gardenSteps:new GardenSteps()
})
const routes=new Set()
let reaches=0,contacts=0,raised=0,deckWins=0,highest=0
for(const [tile,...ids] of controls)for(const id of ids){
  const s=get(tile),r=s.b.find(r=>r[0]===id)
  const {x,z}=pathBounds(r[1],.1,s.x,s.z)
  area(x,z,140)
  const b=new District(world,x-.01,z-.01,.02,0,1)
  homes(b)
  app.gardenSteps.rebuild([b])
  for(const q of b.gardenSteps){
    const {x,z,tx,tz,half,steps:[run]}=q
    const cols=Math.ceil(half/.079),rows=Math.ceil(run/.077)
    let seen=false
    for(let i=-cols;i<=cols;i++)for(let j=0;j<=rows;j++){
      const u=half*i/cols,v=run*j/rows
      const X=x+tz*u+tx*v,Z=z-tx*u+tz*v
      const ground=b.ground(X,Z),deck=world.bridges.at(X,Z,ground)
      if(!deck||world.blocked(X,Z,.22))continue
      const step=app.gardenSteps.at(X,Z),road=deck.height+.052
      if(Math.abs(road-step)>1)continue
      const [a,c]=toVilla(X,Z),y=app.floor(a,c)+home.alt
      routes.add(deck.route.id)
      const aim=Math.max(road,step)
      assert(y>=aim-.001&&y<=Math.max(aim,ground+.132)+.001,'Missed deck contact at '+id)
      if(road>step+.01){
        assert(y>=road-.001)
        deckWins++
      }
      if(y-road>.008){
        const moving=app.floor(a,c,road-home.alt)+home.alt
        assert(moving>=step-.001,'Missed arrival from deck at '+id)
        raised++
      }
      highest=Math.max(highest,y-road)
      contacts++
      seen=true
    }
    if(seen)reaches++
  }
}
assert(routes.has(1147211726)&&routes.has(1423276705))
assert(contacts>10000&&reaches>=45&&raised>3000&&deckWins>1000)

// Only a campus surface can take precedence over a low footbridge.
// Exercise a cell boundary and disposal of a streamed building.
const garage={x:11.71,z:9,tx:0,tz:1,half:.24,steps:[1,5.5]}
const school={...garage,campus:true,steps:[1,5.18]}
const index=app.gardenSteps
index.rebuild([{gardenSteps:[garage,school]}])
assert.equal(index.at(11.7,9.4),5.5)
assert.equal(index.at(11.7,9.4,5),5.18)
assert(Math.abs(index.at(11.999,9.4,5)-index.at(12.001,9.4,5))<.002)
assert(index.at(12.36,9.4,5)<5)
index.rebuild([{gardenSteps:[garage]}])
assert.equal(index.at(11.7,9.4,5),-Infinity)
console.log({routes:routes.size,reaches,contacts,raised,deckWins,highest})
