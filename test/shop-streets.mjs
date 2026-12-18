// Real occupied cases and address ambiguity on public retail facades.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {arcades,inventory} from '../src/auckland/architecture-arcades.js'
import {displayGrid} from '../src/auckland/architecture-shop-entry.js'
import {markedStreet} from '../src/auckland/architecture-shop-street.js'
import {points,streets} from '../src/auckland/architecture-shop-street-data.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {retailWalk} from '../src/auckland/architecture-walk.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {hash} from '../src/auckland/world.js'
import {columns,rows,stockSize} from '../src/auckland/architecture-stock-layout.js'

assert(points.length>15000&&points.length%2===0)
const mapped=points.length/2
for(let i=0;i<points.length;i+=2){
  if(i)assert(points[i]>points[i-2])
  const record=points[i+1]
  assert((record&2047)<streets.length)
  assert((record>>>29)<=5)
}
assert(columns*rows>=55)
for(const [q,budget] of [[0,1500],[1,1920],[2,1920]]){
  assert(columns*rows*stockSize(q)**2*.5<=budget**2)
}
const marked={name:'Smart Dumplings',x:-317,z:3435}
assert.deepEqual(markedStreet(marked),{street:'Dominion Road',number:555,level:1,food:2})
assert.equal(markedStreet({...marked,name:'Different business'}),undefined)
assert.equal(markedStreet({...marked,z:3437}),undefined)
for(const [name,detail] of [
  ['Thai Massage','massage'],['Indian Music World','variety_store'],
  ['Japanese Hair Design','hairdresser'],['Korean Cosmemart','cosmetics']
])assert(inventory({name,detail,k:2},true,0)<25,name)

const {world,area}=district()
let shops=0,upper=0
function survey(id,x,z,expected){
  area(x,z,255)
  const b=new District(world,x-108,z-108,216,0,1)
  const m=world.houses(x,z,67).find(q=>q.id===id)
  const p=profile(m),walk=retailWalk(m,world)
  const walls=walk.lines||edges(corners(m.r[1],m.s))
  const faces=arcades(b,m,walls,p)
  const assigned=new Map()
  for(const [e,a] of faces)for(const u of a.units){
    for(const [tenant,index] of [[u.label,0],...(u.above||[]).map(q=>[q,q.level])]){
      if(!tenant?.k)continue
      assert(!assigned.has(tenant.name),tenant.name+' duplicated across an entrance')
      const g=displayGrid(u,true,hash(u.x,u.z,p.seed))
      const centre=g.left+((u.entry??g.entry)+.5)*g.span
      const x=e.cx+e.nz*centre,z=e.cz-e.nx*centre
      const stock=inventory(tenant,true,0)
      const address=markedStreet(tenant)
      if(address?.number&&u.number&&!index)
        assert.equal(parseInt(u.number,10),address.number,tenant.name)
      assigned.set(tenant.name,{x,z,a,stock,index,i:walls.indexOf(e),u})
      if(index)upper++
      else shops++
    }
  }
  for(const [name,key,kind,h=0,ax,az] of expected){
    const q=assigned.get(name)
    assert(q,name)
    if(typeof key==='string')assert(q.a.street&&q.a.streetName===key,name)
    else assert.equal(q.i,key,name)
    assert(q.u.access!==false,name)
    assert.equal(q.index,h,name)
    if(kind)assert.equal(q.stock,kind,name)
    if(ax!==undefined)assert(Math.hypot(q.x-ax,q.z-az)<.037,name+' disconnected court')
  }
}

survey(3967027,-318,3434,[
  ['Smart Dumplings','Dominion Road',null,1],
  ['Hey! I am Yogost','Dominion Road',28],
  ['Golden Steamboat','Dominion Road',26]
])
survey(3977376,-201,61,[
  ['Long Room Bar','Ponsonby Road',25],
  ['Lumino The Dentists - Ponsonby','Ponsonby Road',null,1],
  ['BurgerFuel','Ponsonby Road',29]
])
survey(3961641,-502,-724,[['Ramen Takara Ponsonby','Ponsonby Road',27]])
survey(3961607,-435,-435,[['Prego','Ponsonby Road'],['Unichem','Ponsonby Road',7]])
survey(3979311,-334,-243,[['Lucky 8','Ponsonby Road',null,1]])
// Rocklands is a single civic address serving a customer parking court.
// All three doors must remain aligned with the entrance on that side.
survey(4023577,-199,3521,[
  ['Jacks Bar',14,25,0,-210.70,3515.09],
  ['Dim Sum And Dumpling House',13,26,0,-199.46,3515.55],
  ['Merchannts Liquor',12,1,0,-196.18,3509.79]
])
console.log({mapped,shops,upper})
