// node test/shop-titles.mjs
// node scripts/auckland/identity-rows.mjs | node test/shop-titles.mjs --all
import assert from 'node:assert/strict'
import {createInterface} from 'node:readline'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {customers} from '../src/auckland/architecture-arcades.js'
import {pathBounds} from '../src/auckland/world.js'

const checks=new Map([
  [-871538577,['0_-1','Thomas Doo Building',[]]],
  [3952629,['-1_1',"Page's Building",['Taiko','Kingsland Social'],'460A']],
  [3935189,['-3_1','Pasadena Buildings',['Pasadena Bakery','Pasadena Dairy'],'2B']],
  [3979326,['-1_-1','Braemar Building',['Ponsonby Dental Boutique'],'187']],
  [3972727,['1_-1','Shortlands Apartments',['Graphic Novel Cafe'],null,true]],
  [3919381,['1_-1','Queens Residences',['Sealand'],'17D',true]]
])
const {world,get,area}=district()
const counts={plans:0,signs:0,numbers:0,plaques:0}
function check(key,id){
  const s=get(key),r=s.b.find(q=>q[0]===id)
  const m={r,id,s,...pathBounds(r[1],.1,s.x,s.z)}
  area(m.x,m.z,145)
  const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
  const actual=customers(b,m)
  homes(b)
  const labels=b.finish().labels
  const names=mode=>labels.filter(q=>q.at(-1)===mode).map(q=>q[0])
  const shops=names('shopfront'),numbers=names('number'),vinyl=names('vinyl')
  if(!actual.some(t=>t.name===r[9]))assert(!shops.includes(r[9]),'Unsupported shop name '+id)
  const sample=checks.get(id)
  if(sample){
    const [,title,operators,number,plaque]=sample
    assert.equal(r[9],title)
    for(const name of operators)assert(shops.includes(name),'Missing tenant '+name)
    if(number)assert(numbers.includes(number),'Missing number '+number)
    if(plaque)assert(vinyl.includes(title),'Missing lobby plaque '+title)
    checks.delete(id)
  }
  counts.plans++
  counts.signs+=shops.length
  counts.numbers+=numbers.length
  counts.plaques+=vinyl.filter(q=>q===r[9]).length
}

if(process.argv.includes('--all')){
  for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){
    const [key,rows]=JSON.parse(line)
    for(const r of rows)if((r[6]===4||r[6]===5)&&/\b(?:buildings?|towers?|apartments?|residences?)\s*$/i.test(r[9]))check(key,r[0])
  }
  assert(counts.plans>100)
}else for(const [id,[key]] of checks)check(key,id)
assert(!checks.size)
console.log(counts)
