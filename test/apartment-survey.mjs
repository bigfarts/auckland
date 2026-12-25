// node test/apartment-survey.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {lobbyEntries,retailEntrances} from '../src/auckland/architecture-lobby-entry.js'
import {surveyedApartment} from '../src/auckland/architecture-apartment-survey.js'
import {decodeEvidence} from '../src/survey/evidence.js'
import {footprint} from '../src/survey/geometry.js'

const {get,area,world}=district()
const cases=[
  ['2_0',2693,748,[[-1226630109,'Nathan Residences',63.3,11.2,19.9]]],
  ['-1_0',-233,198,[[-948842806,'Domus',55.5,15.9,20.5]]],
  ['1_-6',2002,-6877,[[-1066063480,'The Loxley',14.8,12,15.8],
    [-311066063480,'The Loxley (south wing)',11.8,12.1,15.4]]],
  ['0_-6',707,-6389,[[-832516648,'Endeavour',24.8,10.1,11.6],
    [-1088754398,'Fernlea',24.8,10.2,11.1],[-614927766,'Quail',24.8,5.3,8],[-1088754399,'Gardenia',24.8,16.5,18.1],
    [-1088754400,'Hauraki',24.8,16.5,17.2]]]
]
let n=0
for(const [key,x,z,sites] of cases){
  const s=get(key)
  const group=key.split('_').map(q=>Math.floor(+q/5)).join('_')
  const file=new URL('../survey-data/'+group+'.bin',import.meta.url)
  const page=decodeEvidence(readFileSync(file)).get(key)
  assert.equal(s.b.filter(r=>surveyedApartment(r,s)).length,sites.length)
  area(x,z,174)
  for(const [id,name,base,lower,top] of sites){
    const m=[...world.houses(x,z,128)].find(q=>q.id===id)
    const f=footprint(m.r,s),q=page(m.r)
    assert.equal(f.name,name)
    assert.deepEqual([f.base,f.lower,f.height].map(k=>+k.toFixed(1)),[base,lower,top])
    const derived=id===-311066063480
    assert.equal(q?.stamp,f.stamp)
    assert.equal(q.source,derived?'inferred':'osm')
    assert.equal(q.roof,'stepped')
    assert(q.valid>(id===-614927766?180:300))
    // Dedicated ground plans already carry the measured paths and steps.
    assert.deepEqual(lobbyEntries(world,m),[])
    assert.deepEqual(retailEntrances(world,m),[])
    // A coincidence in ID or a revised footprint cannot inherit the name.
    assert.equal(footprint(m.r,{...s,j:s.j+1}).name,undefined)
    if(derived)assert.equal(footprint(m.r,{...s,b:[m.r]}).name,undefined)
    for(const edit of [r=>r[1][0]++,r=>r[7]++,r=>r[9]='other',r=>r[10][0][0]++]){
      const r=structuredClone(m.r)
      edit(r)
      assert.equal(footprint(r,s).name,undefined)
    }
    n++
  }
}
console.log(n,'signed apartment records, names, stepped heights and approach checks')
