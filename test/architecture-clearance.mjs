import {sentinel} from '../src/auckland/architecture-takapuna-plan.js'
// node test/architecture-clearance.mjs
// Read the immutable sources behind each reviewed omission. Verify that
// nearby records remain untouched and no skipped vertices are sampled.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {replacement,replaced} from '../scripts/auckland/architecture-renewal.mjs'
import {railDecks,railSamples} from '../scripts/auckland/architecture-rail-decks.mjs'
import {unpackSheet} from '../src/auckland/archive.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {reviewed} from '../src/auckland/architecture-clearance-data.js'
import {mahunga} from '../src/auckland/architecture-mahunga-plan.js'
import {schoolSource,rewaBlocks,rewaBlock} from '../src/auckland/architecture-rewa-plan.js'
import {kawana} from '../src/auckland/architecture-kawana-plan.js'
import {roofIdentity} from '../src/auckland/roof-levels.js'
import {formerNathan,nathanID} from '../src/auckland/architecture-nathan-plan.js'
import {feedmill} from '../src/auckland/architecture-feedmill-plan.js'
import {siloSurvey} from '../src/auckland/architecture-silo-plan.js'
import {domusFormer,domusPlan} from '../src/auckland/architecture-domus-plan.js'
import {northbridge} from '../src/auckland/architecture-northbridge-plan.js'
import {gardens} from '../src/auckland/architecture-kowhai-plan.js'
import {apartmentStamp} from '../src/auckland/architecture-apartment-site.js'
import {formerSites,originalStamp} from '../src/auckland/architecture-renewed.js'
import {groundPlans} from '../src/auckland/architecture-ground-data.js'
import {plazaPlans} from '../src/auckland/architecture-plaza-data.js'
import {estatePlans} from '../src/auckland/architecture-estate-data.js'
import {venuePlans} from '../src/auckland/architecture-venue-data.js'
import {commonsPlans} from '../src/auckland/architecture-commons-data.js'
import {infieldPlans} from '../src/auckland/architecture-infield-data.js'
import {victoriaPlans} from '../src/auckland/architecture-victoria.js'
import {formerGate} from '../src/auckland/architecture-lloyd-gate.js'
import {pitchPlans} from '../src/auckland/architecture-pitch-data.js'
import {fieldPlans} from '../src/auckland/architecture-field-data.js'
import {routePlans} from '../src/auckland/architecture-route-data.js'
import {streetPlans} from '../src/auckland/architecture-street-openings.js'
import {pavingPlans} from '../src/auckland/architecture-paving-data.js'
import {lanePlans} from '../src/auckland/architecture-lane-data.js'
import {pathCrownPlans} from '../src/auckland/architecture-path-crown-data.js'
import {retiredInferences} from '../src/auckland/architecture-inferred-data.js'
import {crownPlans} from '../src/auckland/architecture-crown-data.js'
import {accessPlans} from '../src/auckland/architecture-access-data.js'
import {retiredPlans} from '../src/auckland/architecture-overlap-data.js'
import {outlinePages} from '../src/auckland/architecture-reconcile-data.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {crowns} from '../src/auckland/architecture-crowns.js'
import {obsoleteShapes} from '../src/auckland/architecture-clearance.js'
import {sites} from '../src/auckland/architecture-clearance-sites.js'
import {formerParcels} from '../src/auckland/terrain-pakuranga-survey.js'
import {pathBounds,Region,within} from '../src/auckland/world.js'
import structures from '../src/auckland/structures.json' with {type:'json'}
import plots from '../scripts/auckland/architecture-plots.json' with {type:'json'}

const read=(key,kind)=>{
  const path='Auckland-data/'+kind+'/'+key+'.js'
  return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
const approved=Object.values(reviewed).flat().sort((a,b)=>a-b)
const digest=createHash('sha256').update('['+approved.join(', ')+']').digest('hex')
const check=readFileSync('scripts/auckland/architecture-clearance.py','utf8').match(/REVIEW = '([a-f0-9]{64})'/)
assert(check&&check[1]===digest,'Unreviewed demolition list')
assert.equal(new Set(approved).size,approved.length)
// Two vacant plots immediately east of Dress Smart, BA32_1000_4707.
// The 2024 surface and terrain differ by at most 8 mm inside the first.
{
  const key='2_5',raw=read(key,'sheets')
  const source=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b.find(r=>r[0]===3957731)
  assert.deepEqual(source.slice(2),[194,32,50,0,1,1,1])
  const page=unpackSheet(raw),world=new Region()
  world.tiles.set(key,page)
  assert(!world.blocked(3141,7182,.23)&&!world.blocked(3157,7177,.23))
  for(const id of [3957728,3957729])assert(page.b.some(r=>r[0]===id&&r[5]))
  assert(unpackSheet(read('2_6','sheets')).b.some(r=>r[0]===3957320&&r[5]))
  const roof=outlook(read(key,'outlook')).city,p=roof.position
  for(const k of new Set(roof.index)){
    const x=600+p[3*k]/32,z=600+p[3*k+2]/32
    if(x<735||x>749||z<1168||z>1197)continue
    assert(!within(source[1],x,z,.1),'Roof left on the vacant Onehunga plot')
  }
}
// Individually surveyed trees in the plaza replace the whole line of
// one spurious roof. A single inferred replacement would duplicate them.
const library=-155258544382
const candidates=approved.filter(id=>id< -100000000000&&id!==library&&!railDecks.has(id))
let verifiedRails=0
for(const [id,[i,j]] of railDecks){
  const key=i+'_'+j
  const raw=read(key,'sheets')
  const r=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b.find(row=>row[0]===id)
  assert(r&&(approved.includes(id)||structures.omit.includes(id)))
  const page=unpackSheet(raw),world=new Region()
  world.tiles.set(key,page)
  assert(!page.b.some(row=>row[0]===id))
  for(const q of railSamples(r,i,j)){
    assert(!world.blocked(q.x,q.z,.12),'Inferred building on a bridge '+id)
    verifiedRails++
  }
}
assert.equal(candidates.length,crowns.length)
const dated=new Set(Object.values(plots).flat())
assert.deepEqual(Object.keys(plots),['2017','2020','2022'])
assert.equal(dated.size,351)
let clearSamples=0,reconciled=0,overlaps=0
let removed=0,retained=0,ranges=0,renewed=0,flyover=0
for(const [key,ids] of Object.entries(reviewed)){
  const [i,j]=key.split('_').map(Number)
  const raw=read(key,'sheets')
  const original=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  const live=unpackSheet(raw)
  const records=new Set(live.b.map(r=>r[0]))
  const world=new Region()
  world.tiles.set(key,live)
  // Rā Hihi supersedes a separate set of 31 footprints whose original
  // geometry and distant triangle checksums are checked in terrain-pakuranga.
  const works=new Set(j===5&&formerParcels[i]?formerParcels[i][2].map(row=>row[0]):[])
  // Separate survey corrections retire only an exact archived plan. A
  // replacement outline must keep its owner and pass the usual retention test.
  const prior=(outlinePages[key]||[]).filter(q=>q[2]===null)
  const trees=Object.entries(crownPlans[key]||{}).map(([id,[stamp]])=>[Number(id),stamp])
  const nested=[...retiredPlans[key]||[],...accessPlans[key]||[],...lanePlans[key]||[],...pavingPlans[key]||[],...groundPlans[key]||[],...plazaPlans[key]||[],
    ...estatePlans[key]||[],...streetPlans[key]||[],...routePlans[key]||[],...victoriaPlans[key]||[],...fieldPlans[key]||[],...infieldPlans[key]||[],
    ...pitchPlans[key]||[],...commonsPlans[key]||[],...venuePlans[key]||[],...pathCrownPlans[key]||[],...trees,...formerSites(i,j)]
  if(key==='11_4')nested.push([formerGate[0],structureStamp(formerGate)])
  if(retiredInferences[key])nested.push(retiredInferences[key])
  if(key==='11_16'){
    for(const [id] of feedmill.original)assert(siloSurvey(live.b.find(q=>q[0]===id)))
    for(const [id,,digest] of feedmill.retired)nested.push([id,digest])
  }
  if(key==='10_15'){
    // Two old classroom plans retain their OSM identities.
    for(const unit of rewaBlocks)assert.equal(live.b.filter(q=>rewaBlock(q)===unit).length,1)
    for(const [id,digest] of schoolSource)if(id>0)nested.push([id,digest])
  }
  // Replacement depots retire each former plan as a group. Check their
  // exact archived identity and require every replacement on this sheet.
  for(const site of [mahunga,kawana])if(site.i===i&&site.j===j){
    for(const u of site.units)assert.equal(live.b.filter(q=>site.unit(q)===u).length,1)
    for(const [id,digest] of site.former){
      const source=original.find(q=>q[0]===id)
      assert.equal(roofIdentity(source),digest,'Different depot source '+id)
      nested.push([id,structureStamp(source)])
    }
  }
  if(key==='2_0'){
    assert(records.has(nathanID))
    for(const [id,stamp] of formerNathan){
      const r=original.find(q=>q[0]===id)
      assert.equal(originalStamp(r),stamp)
      nested.push([id,structureStamp(r)])
    }
  }
  if(key==='0_-6')for(const site of [northbridge,gardens]){
    for(const u of site.units)assert.equal(live.b.filter(q=>site.unit(q)===u).length,1)
    for(const [id,d,stamp] of site.former){
      const source=original.find(q=>q[0]===id)
      assert.equal(apartmentStamp(source),stamp,'Different Akoranga source '+id)
      nested.push([id,d])
    }
  }
  if(key==='1_-7'){
    assert.equal(live.b.filter(sentinel.unit).length,1)
    for(const [id,d,stamp] of sentinel.former){
      const source=original.find(q=>q[0]===id)
      assert.equal(apartmentStamp(source),stamp,'Different Northcroft source '+id)
      nested.push([id,d])
    }
  }
  if(key==='-1_0'){
    assert.equal(live.b.filter(domusPlan).length,1)
    for(const [id,stamp] of domusFormer){
      const source=original.find(q=>q[0]===id)
      assert.equal(originalStamp(source),stamp,'Different Rose Road source '+id)
      nested.push([id,structureStamp(source)])
    }
  }
  const retired=new Map([...prior,...nested].map(q=>[q[0],q[1]]))
  assert.equal(retired.size,prior.length+nested.length,'Duplicate removal '+key)
  overlaps+=nested.length
  for(const r of original){
    const id=r[0]
    if(ids.includes(id)){
      removed++
      assert(!records.has(id),'Obsolete collision persisted '+id)
      if(id<0&&id>= -100000000000){
        assert(structures.omit.includes(id)&&r[6]===7)
        // Eight LINZ centres inside the amenity outline and a ninth
        // touching it. All sports field test points remain navigable.
        const region=new Region()
        region.tiles.set(key,live)
        for(const [x,z] of [[7848,-95],[7810,-89],[7874,-92],[7780,-85]])
          assert(!region.blocked(x,z,.12))
        assert(region.blocked(7848,-57,.12)&&records.has(3989081))
        continue
      }
      assert(!r.slice(9).some(field=>field?.length),'Lost named or surveyed building '+id)
      const current=replacement(r,original)
      if(current){
        assert(records.has(current[0])&&current[6]===3,'Missing replacement for '+id)
        renewed++
      }else if(id<0){
        if(railDecks.has(id))continue
        assert(id< -100000000000&&r[6]===1&&r[4]>=46)
        if(id===library){
          assert.equal(key,'-9_1')
          assert.deepEqual(r[1],[3131,11090,3008,11003,3046,10950,3168,11038])
          const region=new Region()
          region.tiles.set(key,live)
          assert(!region.blocked(-10491.2,2302,.12))
          continue
        }
        const [x,z,h,rx,rz,ground]=crowns[candidates.indexOf(id)]
        const bb=pathBounds(r[1],.1,i*1200,j*1200)
        assert(x>=bb.a&&x<=bb.c&&z>=bb.b&&z<=bb.d,'Crown centre outside infill '+id)
        assert(h>=3&&h<=32&&rx>=2&&rz>=2&&Math.abs(ground-r[2]*.1)<3,'Crown dimensions '+id)
      }else if(!structures.omit.includes(id)){
        assert(!r[5],'Lost measured roof colour '+id)
        assert.deepEqual([r[3],r[4],r[7],r[8]],r[6]===1?[32,50,1,1]:[30,30,1,0])
        assert(r[6]===1||r[6]===9)
        if(dated.delete(id)){
          if(id===2690953){
            assert.equal(key,'-11_-10')
            assert.deepEqual(r[1],[3074,-136,3208,-141,3222,239,3088,244])
            assert(!records.has(2744939))
            world.tiles.set('-11_-11',unpackSheet(read('-11_-11','sheets')))
          }
          // Probe the footprint interior only. A live neighbour can still
          // bound a plot right at its original wall line.
          const b=pathBounds(r[1],.1,live.x,live.z)
          const inside=(x,z)=>within(r[1],x-live.x,z-live.z,.1)
          const start=clearSamples
          for(let x=b.a+1;x<b.c-1;x+=1.5)for(let z=b.b+1;z<b.d-1;z+=1.5){
            if(!inside(x,z)||!inside(x+.86,z)||!inside(x-.86,z)||
                !inside(x,z+.86)||!inside(x,z-.86))continue
            assert(!world.blocked(x,z,.16),'Residual collision on plot '+id)
            clearSamples++
          }
          assert(clearSamples>start,'Missing open ground check for '+id)
        }
      }
    }else if(works.has(id)){
      assert(!records.has(id),'Obsolete Pakūranga footprint '+id)
      flyover++
    }else if(retired.has(id)){
      assert.equal(structureStamp(r),retired.get(id),'Different archived contour '+id)
      assert(!records.has(id),'Retired survey plan remains '+id)
      retired.delete(id)
      reconciled++
    }else if(!structures.omit.includes(id)){
      retained++
      assert(records.has(id),'Unexpected removal '+id)
    }
  }
  assert.equal(retired.size,0,'Unmatched survey retirements in '+key)
  if(!sites[key])continue
  const archive=read(key,'outlook')
  const start=16+14*archive.readUInt32LE(8)
  const n=archive.readUInt32LE(start),size=archive.readUInt32LE(start+4)
  const p=archive.subarray(start+8)
  const stale=obsoleteShapes(i,j,p,n,size,null)
  // A future complete rebuild has no historical spans.
  if(!stale)continue
  const body=outlook(archive).city
  const used=new Uint8Array(body.position.length/3)
  for(const v of body.index){
    if(v>=used.length)assert.fail('Out-of-range remaining vertex '+key)
    used[v]=1
  }
  for(const {first,end}of stale){
    ranges++
    assert(!used.subarray(first,end).includes(1),'Stale distant triangle '+key)
  }
  assert.equal(obsoleteShapes(i,j,p,n+1,size,null),null)
  const copy=new Uint8Array(p)
  copy[stale[0].first]^=1
  assert(!(obsoleteShapes(i,j,copy,n,size,null)||[]).some(s=>s.first===stale[0].first),
    'Changed geometry must be kept')
}
assert.equal(reconciled-overlaps,41)
assert(overlaps>0)
assert.equal(flyover,31)
assert.equal(dated.size,0,'All cleared lots must match their archived house or outbuilding')
assert.equal(removed,approved.length)
assert.equal(renewed,replaced.size)
console.log({removed,retained,reconciled,overlaps,flyover,ranges,crowns:crowns.length,clearSamples,verifiedRails})
