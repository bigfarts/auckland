// Real occupied cases and address ambiguity on public retail facades.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {arcades,inventory,customers} from '../src/auckland/architecture-arcades.js'
import {displayGrid} from '../src/auckland/architecture-shop-entry.js'
import {streetEntrances} from '../src/auckland/architecture-lobby-entry.js'
import {markedStreet,frontageTenants} from '../src/auckland/architecture-shop-street.js'
import {points,streets} from '../src/auckland/architecture-shop-street-data.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {retailWalk} from '../src/auckland/architecture-walk.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {hash} from '../src/auckland/world.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {roofColour} from '../src/auckland/homes.js'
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
  const walkable=streetEntrances(world,m)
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
    const door=walkable.find(d=>d.label.name===name||d.unit.above?.some(l=>l.name===name))
    assert(door&&Math.hypot(q.x-door.x,q.z-door.z)<1e-5,name+' pedestrian alignment')
    assert(Math.abs(door.grade-q.u.grade)<1e-4,name+' landing elevation')
  }
  return assigned
}

// A room behind a signed venue remains in the source places. The side
// service lane does not gain a separate public door or fascia for it.
{
  const id=3922378
  const assigned=survey(id,748,145,[['Saloon Bar','Karangahape Road'],['Apero','Karangahape Road'],['Cosmic','Karangahape Road']])
  assert(!assigned.has('Secret Garden Bar'))
  const m=world.houses(748,145,60).find(q=>q.id===id)
  const b=new District(world,700,90,120,0,1)
  const places=customers(b,m)
  const room=places.find(q=>q.name==='Secret Garden Bar')
  assert(room&&frontageTenants(m,places).length===places.length-1)
  for(const changed of [places.filter(q=>q.name!=='Saloon Bar'),
    places.map(q=>q===room?{...q,x:q.x+1}:q),
    places.map(q=>q===room?{...q,name:'Changed'}:q)])assert.equal(frontageTenants(m,changed),changed)
  const moved=structuredClone(m.r)
  moved[1][0]++
  assert.equal(frontageTenants({...m,r:moved},places),places)
  const lines=retailWalk(m,world).lines||edges(corners(m.r[1],m.s))
  for(const e of arcades(b,m,lines,profile(m)).keys())assert(e.nz<-.95)
  assert(customers(b,m).some(q=>q.name===room.name))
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
// Keep small neighbouring tenancies on their shared public frontage
// even where the street number is shared or an upper suite is unsigned.
survey(3967234,-289,3434,[
  ['Jadetown Uyghur Cuisine','Dominion Road'],['Vape Hookah','Dominion Road']
])
survey(4213036,16752,23343,[
  ['Infusion','Great South Road'],['Gold Coin','Great South Road']
])
survey(3980768,9383,5039,[
  ['Classics Dental','Queens Road',null,31],['Chang Thai','Queens Road']
])
survey(3960628,2322,1324,[['Muse Cafe','Kent Street'],['Choice Bakery','Kent Street']])
survey(4242772,13026,38451,[
  ['The Beauty Station','King Street'],['k+k','King Street'],['Muse Salon','King Street']
])
// Rounding a shop position onto the shared Victoria Road wall must not
// put the same business on two distinct shopfronts.
const north=survey(3802347,4308,-2832,[['Subway','Victoria Road']])
assert(!north.has('House of Travel'))
survey(3802349,4308,-2832,[['House of Travel','Victoria Road']])
// All seven of the neighbouring Henderson units face the open parking
// court. A fenced strip along the south wall is the service side.
survey(3730642,-10580,-336,[
  ['Jomaru',5,null,0,-10602.562,-348.502],
  ['H Mart',5,null,0,-10562.238,-343.125],['Daldang',5],
  ['Pho Bien Vietnamese Restaurant',5],["Ko's Dumplings",5],
  ['Moto Japanese Restaurant',5],['Papaghetti',5]
])
// Rocklands is a single civic address serving a customer parking court.
// All three doors must remain aligned with the entrance on that side.
const rocklands=survey(4023577,-199,3521,[
  ['Jacks Bar',14,25,0,-210.70,3515.09],
  ['Dim Sum And Dumpling House',13,26,0,-199.46,3515.55],
  ['Merchannts Liquor',12,24,0,-196.18,3509.79]
])
assert.equal(rocklands.get('Merchannts Liquor').u.label.detail,'alcohol')
// Adjacent gallery and dairy must keep different contents on one wall.
survey(4023993,-150,2848,[
  ['Cabello','Dominion Road',5],['Domino Superette','Dominion Road',1]
])
survey(4023991,-150,2848,[['Flash - the dentists','Dominion Road',5]])
survey(3968092,-212,3064,[['Majestic Cuts Barbershop','Dominion Road',11]])
survey(3914478,-6743,-50799,[['Mahurangi Vision Centre','Neville Street',5]])

// Kingsland's platforms pass a storey below the street. Check the
// actual wall and roof vertices at every detail tier. No glazing or
// hanging shop signage may intrude on either retaining wall.
area(-561,1763,248)
for(const [id,i,peak,lowest] of [[3952622,2,62.3,55.9],[3951588,0,59.6,55.2]]){
  const m=world.houses(-561,1763,84).find(q=>q.id===id)
  for(const level of [0,1,2]){
    const b=new District(world,-600,1680,120,level,1)
    const r=m.r,outline=corners(r[1],m.s),walls=edges(outline),e=walls[i]
    commercial(b,m,outline,walls,r[2]*.1,null,roofColour(r[5]))
    let high=-Infinity,windows=0
    for(const [name,{p}] of b.batches){
      assert(p.every(Number.isFinite))
      for(let k=0;k<p.length;k+=3){
        const x=p[k]+b.ox-e.cx,z=p[k+2]+b.oz-e.cz,h=p[k+1]
        if(name==='archIron'||name==='roof'||name==='far')high=Math.max(high,h)
        if(Math.abs(x*e.nz-z*e.nx)>e.w*.5-.182)continue
        if(x*e.nx+z*e.nz<-.058||x*e.nx+z*e.nz>2.2)continue
        assert(name!=='archSign'&&name!=='archLantern',id+' false platform shop')
        if(name==='urbanGlass'){
          assert(h>=lowest,id+' window below the rail-side sill')
          windows++
        }
      }
    }
    assert(Math.abs(high-peak)<.114,id+' warehouse ridge '+high)
    if(!level)assert(windows>8,id+' missing service windows')
  }
}
console.log({mapped,shops,upper})
