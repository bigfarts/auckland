// node test/architecture-infill.mjs [--all|--alignment|--offsets]
// Run against the actual AKL2 and AKV2 payloads. No network or GPU.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {withSeed} from '../src/mesh.js'
import {hash} from '../src/auckland/world-math.js'
import {placement,placementEdge,previousCentre} from '../src/auckland/architecture-placement.js'
import {facadeModel} from '../src/auckland/architecture-primary.js'
import {surveyTone} from '../src/auckland/architecture-colour.js'
import {housePeriod} from '../src/auckland/architecture-front.js'
import {finishes} from '../src/auckland/architecture-residence.js'
import {homes} from '../src/auckland/homes.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {Region,pathBounds,within} from '../src/auckland/world.js'
import {corners,edges,openingHeight,houseWall} from '../src/auckland/roofs.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {infillPages} from '../src/auckland/architecture-infill-data.js'
import {sectionData} from '../src/auckland/architecture-section-data.js'
import {volumeSurvey} from '../src/auckland/architecture-band-plan.js'
import {measuredHeight} from '../src/auckland/architecture-ridges.js'
import {eaveDrop} from '../src/auckland/roofs.js'
import {alignmentPages} from '../src/auckland/architecture-alignment-data.js'
import {offsetPages} from '../src/auckland/architecture-offset-data.js'
import {infillPage,alignmentPage,offsetPage} from '../src/auckland/architecture-infill.js'
import {applyReconciliation,rebase} from '../src/auckland/architecture-reconcile.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'

const read=key=>{
  const path='Auckland-data/'+key+'.js'
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
function area(path){
  let a=0
  for(let i=0,j=path.length-2;i<path.length;j=i,i+=2)a+=path[i]*path[j+1]-path[j]*path[i+1]
  return a*.005
}
const peak=q=>Math.max(...q.filter((_,k)=>k%5===2))
const offsets=process.argv.includes('--offsets')
const aligning=offsets||process.argv.includes('--alignment')
const keys=Object.keys(offsets?offsetPages:aligning?alignmentPages:infillPages),all=aligning||process.argv.includes('--all')
const replacements=JSON.parse(readFileSync('scripts/auckland/alignment-ridges.json'))
let rotated=0,mapped=0,removed=0,tints=0
const seen=new Set(),examples=[]
let probes=0,schools=0,houses=0,refitted=0,heights=0,pages=0,beforeFaces=0,afterFaces=0
for(let keyIndex=0;keyIndex<keys.length;keyIndex++){
  const key=keys[keyIndex],[i,j]=key.split('_').map(Number)
  const [n,size,...entries]=offsets?offsetPage(i,j):aligning?alignmentPage(i,j):infillPage(i,j)
  if(!all&&keyIndex%27&&!entries.some(row=>row[3][6]===7||row[6]))continue
  const raw=read('sheets/'+key),survey=read('roofs/'+key)
  const source=new Map(JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b.map(r=>[r[0],r]))
  const roof=survey?JSON.parse(survey):{}
  const sheet=unpackSheet(raw,false,survey)
  const region=new Region(new Map([[key,sheet]]))
  const near=new Map(sheet.b.map(r=>[r[0],r]))
  const ptr=read('outlook/'+key),pos=16+14*ptr.readUInt32LE(8)
  assert.equal(n,ptr.readUInt32LE(pos))
  assert.equal(size,ptr.readUInt32LE(pos+4))
  const p=ptr.subarray(pos+8,pos+8+16*n+size)
  const rows=registeredBuildings(i,j,p,n,size)
  const badSize=registeredBuildings(i,j,p,n,size+1)
  const {city}=outlook(ptr,false)
  const used=new Uint8Array(n)
  for(const k of city.index){
    assert(k<city.position.length/3)
    if(k<n)used[k]=1
  }
  for(const [first,count,,old,aligned,stamp,fit] of entries){
    const id=old[0],before=source.get(id),r=near.get(id)
    assert((offsets?id>0:id<0)&&!seen.has(id))
    if(offsets)assert(!alignmentPage(i,j)?.byId.has(id))
    seen.add(id)
    assert.equal(structureStamp(before),stamp)
    assert.deepEqual(before[1],old[1])
    const contour=sectionData.find(q=>q.id===id)?.contour
    const moved=aligning&&id> -1e11
    if(aligning){
      assert.equal(aligned.length,old[1].length)
      assert(!infillPage(i,j)?.byId.has(id))
      assert.equal(r[9]||'',before[9]||'')
      if(moved){
        mapped++
        const step=aligned.slice(0,2).map((v,k)=>v-old[1][k])
        if(offsets)assert(Math.hypot(...step)>=6&&Math.hypot(...step)<=21.65)
        else{
          const distance=Math.hypot(...step)
          assert(distance>7&&distance<31)
          if(distance<=9)assert(contour&&contour.path.length!==aligned.length&&volumeSurvey(r)?.sections.elevation)
        }
        assert(aligned.every((v,k)=>v-old[1][k]===step[k%2]))
        assert.equal(area(aligned),area(old[1]))
      }else{
        rotated++
        assert.equal(aligned.length,8)
        const angle=q=>Math.atan2(q[3]-q[1],q[2]-q[0])
        assert(Math.abs(Math.sin(angle(aligned)-angle(old[1])))>.029)
      }
    }else assert(id< -1e11&&before[1].every(value=>value%10===5))
    assert(!before[10]?.length&&!before[11]?.length)
    assert.deepEqual(before.slice(2,9),r.slice(2,9))
    // Compare the historical translation separately from the subsequent
    // measured frontage. Use the final contour in every collision probe.
    const ring=contour?.path??aligned
    const priorPlan=structuredClone(old)
    if(contour){
      if(fit)priorPlan[12]=fit.slice()
      else rebase(priorPlan,aligned)
      priorPlan[1]=aligned
      assert.equal(structureStamp(priorPlan),contour.prior)
      assert.deepEqual(priorPlan[12],contour.planes)
      assert.deepEqual(volumeSurvey(r).contour,contour)
      rebase(priorPlan,ring)
      assert.deepEqual(priorPlan[12],r[12])
    }
    assert.deepEqual(r[1],ring)
    assert.deepEqual(old[12],roof[id])
    const ratio=area(ring)/area(old[1])
    // The laser survey excludes the unenclosed patches behind both
    // lower wings. Lock both areas without relaxing the other fits.
    if(id===-886342454){
      assert(aligning&&contour)
      assert.deepEqual([area(old[1]),area(ring)],[227.32,148.125])
    }else assert(aligning?ratio>.67&&ratio<1.57:ratio>1.06&&ratio<2.36)
    const after=edges(corners(ring,sheet)),prior=edges(corners(old[1],sheet))
    if(moved){
      assert.equal(edges(corners(aligned,sheet)).length,prior.length)
      assert(after.length>=4&&after.every(e=>e.w>.25))
    }
    else assert(after.length>=4&&after.every(e=>e.w>=1.35))
    for(let k=0;!moved&&k<after.length;k++){
      const a=after[k],b=after[(k+1)%after.length]
      assert(Math.abs(a.nx*b.nx+a.nz*b.nz)<.138,'Non-orthogonal join on '+id)
    }
    if(offsets){
      const origin=placement(r),base=pathBounds(old[1],.1,sheet.x,sheet.z)
      const m={id,s:sheet,r,...pathBounds(ring,.1,sheet.x,sheet.z)}
      const source={id,s:sheet,r:origin.r,...base}
      assert.deepEqual(previousCentre(m),base)
      assert.deepEqual(source.r[1],old[1])
      assert.deepEqual(facadeModel(m),source)
      assert(!placement(structuredClone(r)))
      assert.equal(after.length,prior.length)
      for(let k=0;k<after.length;k++){
        const {cx,cz}=placementEdge(origin,after[k])
        assert.deepEqual([cx,cz],[prior[k].cx,prior[k].cz])
      }
      // Surveyed position alone must not change inferred wall finishes
      // or age. Both passes use the same seed as the walking renderer.
      const palette=h=>{
        const c=previousCentre(h),period=housePeriod(region,h)
        return withSeed(hash(c.x,c.z,id),()=>finishes(h,period,0x999999))
      }
      assert.deepEqual(palette(m),palette(source))
      // The light grid uses the current row. The skyline reconstructs
      // an independent replacement. Neither should lose a roof tint
      // still active on the identical house at walking distance.
      const colour=surveyTone(origin.r,sheet)
      if(colour!=null){
        const live=rows.find(v=>v.first===first)?.r
        assert.equal(palette(m).roof,colour)
        assert.equal(surveyTone(r,sheet),colour)
        assert.equal(surveyTone(live,sheet,true),colour)
        assert.equal(surveyTone(structuredClone(r),sheet),undefined)
        assert.equal(surveyTone(r,{x:sheet.x+1200,z:sheet.z}),undefined)
        for(const row of [r,live]){
          for(const k of [0,2,3,4,6,7,8]){
            const prior=row[k]
            row[k]++
            assert.equal(surveyTone(row,sheet,true),undefined)
            row[k]=prior
          }
          row[1][2]++
          assert.equal(surveyTone(row,sheet,true),undefined)
          row[1][2]--
          assert.equal(surveyTone(row,sheet,true),colour)
        }
        tints++
      }
    }
    if(Array.isArray(old[9])){
      assert.equal(houseWall(old,corners(old[1],sheet),prior),houseWall(r,corners(ring,sheet),after))
    }
    assert(!used.subarray(first,first+count).includes(1),'Visible historical geometry '+id)
    assert(!badSize?.some(q=>q.first===first))
    const active=rows.filter(q=>q.first===first)
    assert.equal(active.length,1)
    assert.equal(active[0].end,first+count)
    for(const k of [0,1,2,3,4,6,7,8,12])assert.deepEqual(active[0].r[k],r[k])
    if(fit){
      if(moved){
        const survey=replacements.find(q=>q.id===id)
        assert(survey&&survey.stamp===(contour?.prior??structureStamp(r)))
        assert.deepEqual(old[12],survey.prior)
        assert.deepEqual(fit,survey.ridges)
      }else assert.equal(peak(old[12]),peak(fit))
      assert.deepEqual(fit,contour?.planes??r[12])
      refitted++
    }
    const m=pathBounds(ring,.1,sheet.x,sheet.z)
    assert([...region.houses(m.x,m.z,.01)].some(h=>h.id===id))
    const a=openingHeight({r:old,s:sheet},prior)
    // Check the transferred historical planes before the later stepped
    // survey is applied. roof-sections.mjs verifies the replacement itself.
    const b=volumeSurvey(r)?
      measuredHeight(r[12],corners(ring,sheet),houseWall(r,corners(ring,sheet),after),eaveDrop(r)):
      openingHeight({r,s:sheet},after)
    let newArea=0
    const step=aligning ? .135 : .69
    for(let x=m.a+.4*step;x<m.c;x+=step)for(let z=m.b+.4*step;z<m.d;z+=step){
      if(!within(ring,x-sheet.x,z-sheet.z,.1))continue
      if(!within(old[1],x-sheet.x,z-sheet.z,.1)){
        assert(region.blocked(x,z,0,h=>h.id===id),'New owner missing from collision')
        newArea++
      }else if(old[12]&&!fit){
        assert(Math.abs(a(x,z)-b(x,z))<.001,'Unintended ridge drift on '+id)
        heights++
      }
    }
    if(aligning){
      const base=pathBounds(old[1],.1,sheet.x,sheet.z)
      for(let x=base.a+.19;x<base.c;x+=.55)for(let z=base.b+.19;z<base.d;z+=.55){
        if(within(ring,x-sheet.x,z-sheet.z,.1)||!within(old[1],x-sheet.x,z-sheet.z,.1))continue
        assert(!region.blocked(x,z,0,h=>h.id===id),'Old collision remained')
        removed++
      }
    }
    assert(newArea>0,`No new area sampled for ${id}`)
    probes+=newArea
    // Re-running the same survey must be harmless. A later survey
    // changing the base, ring, height or measured ridge must win.
    const mismatch=structuredClone(old)
    mismatch[1][0]++
    for(const next of [mismatch,r,[...old.slice(0,3),old[3]+1,...old.slice(4)]]){
      const saved=structuredClone(next)
      applyReconciliation(i,j,[next])
      assert.deepEqual(next,saved)
    }
    if(fit||offsets&&old[12]?.length){
      const altered=structuredClone(old)
      altered[12][0]++
      applyReconciliation(i,j,[altered])
      assert.deepEqual(altered[1],old[1])
    }
    if(r[6]===7)schools++
    if(r[6]===1||r[6]===2)houses++
    if(aligning||r[6]===7||keyIndex%27===0&&first===entries[0][0]||fit&&refitted%7===1)
      examples.push([m.x,m.z,id])
  }
  beforeFaces+=blocks([[i,j,entries.map(q=>q[3])]]).index.length/3
  afterFaces+=blocks([[i,j,entries.map(q=>rows.find(s=>s.first===q[0]).r)]]).index.length/3
  const first=entries[0][0]
  p[first]^=1
  assert(!registeredBuildings(i,j,p,n,size)?.some(q=>q.first===first))
  pages++
}
assert(houses>0&&heights>100)
if(!offsets)assert(schools>0&&refitted>0)
if(offsets){
  assert.deepEqual([pages,houses,mapped,seen.size],[98,115,115,115])
  assert.equal(refitted+rotated,0)
  assert(removed>100&&beforeFaces>0)
}else if(aligning){
  assert.deepEqual([pages,rotated,mapped,refitted],[37,28,16,4])
  assert(removed>100)
}else if(all){
  assert.equal(pages,348)
  assert.equal(seen.size,826)
  assert.equal(schools,5)
  assert.equal(refitted,46)
  assert(afterFaces<=beforeFaces*1.05)
}

// Native district batches with the corrected spatial owner at all
// three walking LODs, including neighbourhood and education samples.
const {world,area:load}=district()
let triangles=0
for(const [x,z,id] of examples){
  load(x,z,140)
  assert([...world.houses(x,z,.5)].some(h=>h.id===id))
  for(const level of [0,1,2]){
    const b=new District(world,x-.5,z-.5,1,level,1)
    homes(b)
    const result=b.finish()
    assert(result.parts.length,'Missing walking mesh '+id)
    for(const part of result.parts){
      assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite))
      assert(part.i.length%3===0&&part.i.every(q=>3*q<part.p.length))
      triangles+=part.i.length/3
    }
  }
}
if(offsets)assert.equal(tints,21)
console.log({pages,rotated,mapped,removed,tints,buildings:seen.size,houses,schools,refitted,heights,probes,beforeFaces,afterFaces,examples:examples.length,triangles})
