// Build a single historical AKV2 registration per affected building.
// Reproduce against the source revision used to generate the original
// export (before outline, class or roof changes). The source directory
// is read only; the survey sheets and packed pages are never rewritten.
//
// node scripts/auckland/architecture-registration.mjs --baseline=V100 \
//   --changes=WORK/reconcile.json --use=WORK/use.json --roof=WORK/roof.json \
//   --output=src/auckland
//
// --retirements=1 accepts architecture-overlap.py with optional architecture-row-survey.py additions.
// --access=1 registers only the dispositions from architecture-access.py.
// --lanes=1 requires full ownership of the additional dated through lanes.
// All edits must match the current plan and, if present, its replacement.
// --use and --roof accept { "i_j": [fid,...] }. They are independent
// selectors; geometry comes from the same archive as the street model.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {laneFallback,laneStamp,structureStamp as stamp} from '../../src/auckland/architecture-plan-stamp.js'

const args=Object.fromEntries(process.argv.slice(2).map(q=>q.replace(/^--/,'').split('=')))
const required=name=>{
  if(!args[name])throw Error('Missing --'+name+'=...')
  return args[name]
}
const baseline=resolve(required('baseline'))
const target=resolve(required('output'))
const source=name=>import(pathToFileURL(join(baseline,name)).href)
const {packRoofs}=await source('scripts/auckland/packed-roofs.mjs')
const {unpackSheet}=await source('src/auckland/archive.js')
const {shapeHash}=await source('src/auckland/architecture-clearance.js')
const {pathBounds,hash,within}=await source('src/auckland/world.js')
const {housePeriod,dwelling}=await source('src/auckland/architecture-front.js')
const {finishes}=await source('src/auckland/architecture-residence.js')
const {roofColour}=await source('src/auckland/homes.js')
const {withSeed}=await source('src/mesh.js')
const {oldEnvelopes}=await source('src/auckland/architecture-recovery-far.js')
const {oldTerraces}=await source('src/auckland/architecture-attached-far.js')
const {oldHalls}=await source('src/auckland/architecture-hall-far.js')
const {oldRoofLevels}=await source('src/auckland/roof-levels.js')
const {oldOutbuilding}=await source('src/auckland/architecture-shed-far.js')
const {serviceOutlook}=await source('src/auckland/architecture-service-far.js')
const {oldFickling}=await source('src/auckland/architecture-link-fickling.js')
const {oldFolds}=await source('src/auckland/architecture-fold-plan.js')
const {tierRows}=await source('src/auckland/architecture-tier-plan.js')
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const get=(folder,key)=>{
  const name=join(baseline,'Auckland-data',folder,key+'.js')
  if(existsSync(name))return gunzipSync(Buffer.from(readFileSync(name,'utf8').split('"')[3],'base64'))
}
const retirements=args.retirements==='1'
const lanes=args.lanes==='1'
const access=args.access==='1'||lanes
assert(!(access&&retirements),'Expected one disposition type')
const changes=read(required('changes'))
const uses=args.use?read(args.use):{}
const roofs=args.roof?read(args.roof):{}
const pages=[...new Set([...Object.keys(changes),...Object.keys(uses),...Object.keys(roofs)])].sort()
const adjustments={},registrations={},skipped=[],towers=[],overrides=[],reserved=[],walkOnly=[]
const prior=(i,j,p,n,len)=>{
  const first=oldTerraces(i,j,p,n,len,oldEnvelopes(i,j,p,n))
  const halls=oldHalls(i,j,p,n,len,oldRoofLevels(i,j,p,n,len,first))
  const sheds=serviceOutlook(i,j,p,n,len,oldOutbuilding(i,j,p,n,len,halls))
  return oldFolds(i,j,p,n,len,oldFickling(i,j,p,n,len,sheds))
}


// Match the palette selection in outlook.mjs. In this revision the era
// estimator uses only the source record and its physical coordinates.
function archived(s,r,priorDwelling=false){
  const id=r[0],data=r.slice(0,15)
  const m={...pathBounds(r[1],.1,s.x,s.z),id,s,r}
  withSeed(hash(m.x,m.z,id),()=>{
    data[5]=roofColour(r[5])
    if(priorDwelling||r[6]===9||dwelling(r)){
      const p=finishes(m,housePeriod(null,m),data[5],true)
      data[9]=[p.body,p.salt,p.shed?10:p.period==='villa'?11:p.brick?15:p.bungalow?13:12]
    }
  })
  return data
}

// Plant positions are sheet coordinates, unlike the local ridge anchors.
// Allow a cut only when the centre, corners and edge midpoints of every
// observed unit still lie on the retained roof.
function keepsPlant(units,path){
  const theta=units[0]*Math.PI/720,c=Math.cos(theta),s=Math.sin(theta)
  for(let k=1;k+4<units.length;k+=5){
    const x=units[k],z=units[k+1],w=units[k+2]*.5,d=units[k+3]*.5
    for(const u of [-w,0,w])for(const v of [-d,0,d]){
      if(!within(path,x+c*u-s*v,z+s*u+c*v))return false
    }
  }
  return true
}

function contiguous(block,p,n){
  const count=block.readUInt32LE(0)
  if(!count)return
  const coords=block.subarray(8,8+6*count)
  let start=-1
  outer:for(let k=0;k+count<=n;k++){
    if(p[k]!==coords[0]||p[n+k]!==coords[count])continue
    for(let a=0;a<6;a++){
      if(!p.subarray(a*n+k,a*n+k+count).equals(coords.subarray(a*count,(a+1)*count)))continue outer
    }
    assert(start===-1,'Ambiguous historical geometry')
    start=k
  }
  if(start>=0)return [start,count,shapeHash(p,n,start,count)]
}

for(const key of pages){
  const [i,j]=key.split('_').map(Number)
  const sheet=unpackSheet(get('sheets',key),false,get('roofs',key))
  const rows=new Map(sheet.b.map(r=>[r[0],r]))
  const raw=get('outlook',key)
  assert.equal(raw.readUInt32BE(0),0x414b5632)
  const start=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(start),size=raw.readUInt32LE(start+4)
  const p=raw.subarray(start+8,start+8+n*16+size)
  const skyline=JSON.parse(raw.toString('utf8',start+8+n*16+size))
  const old=prior(i,j,p,n,size)||[]
  const updates=new Map((changes[key]||[]).map(q=>[q[0],q]))
  const selected=new Set([...updates.keys(),...uses[key]||[],...roofs[key]||[]])
  // A separated OSM volume is new to this page. Its geometry is
  // registered against the parent's historical range exactly once.
  const additions=new Set()
  for(const change of updates.values())if(change[6]){
    for(const [id,path,grade,wall,peak,kind,storeys,form] of change[6]){
      assert(!rows.has(id)&&!additions.has(id)&&!updates.has(id),'Duplicate wing '+id)
      assert([id,grade,wall,peak,kind,storeys,form].every(Number.isInteger))
      assert(path.length>=6&&path.length%2===0&&wall>0&&peak>=wall&&kind>0&&storeys>0)
      additions.add(id)
      selected.delete(id)
    }
  }
  const emitted=new Set()
  const spans=[]
  for(const id of selected){
    const r=rows.get(id)
    let edit=updates.get(id)
    const miss=reason=>skipped.push([key,id,reason])
    if(!r){miss('inactive');continue}
    // A site tagged building=no can acquire fictitious upper levels
    // from a tree or a real house inside it. Require the exact original
    // tier list as well as the base ring before removing that volume.
    const excluded=retirements&&edit[3]==='no'&&
      JSON.stringify(edit[4])===JSON.stringify(r[10]||[])
    if(edit&&(r[1].join(',')!==edit[1].join(',')||r[10]?.length&&!excluded||r[11]?.length)){
      miss('revised contour');continue
    }
    // Tier seams encode fractions of the original perimeter edges.
    // Re-cutting that perimeter would invalidate a measured level change.
    if(edit?.[2]&&tierRows(i,j)?.has(id)){
      reserved.push([key,id,'tier seam'])
      updates.delete(id)
      if(!uses[key]?.includes(id)&&!roofs[key]?.includes(id))continue
      edit=null
    }
    let owner
    if(access){
      assert(edit.length===5&&edit[2]===null&&['crossing','pad'].includes(edit[3]))
      // Match the current road polyline and its actual width. Never remove
      // a titled building or a roof carrying a measured ridge or plant.
      const [way,kind,width,flags,path]=edit[4]
      const link=sheet.r.find(q=>q[0]===way&&q[1]===kind&&q[2]===width&&q[4]===flags&&
        q[7].join(',')===path.join(','))
      if(!link||flags&6||![8,9,21].includes(kind)){
        miss('lane changed')
        continue
      }
      if(id<=0||r[5]||![1,9].includes(r[6])||r.slice(9).some(q=>q?.length)){
        miss('protected structure')
        continue
      }
      if(lanes){
        assert(edit[3]==='crossing'&&laneFallback(r,r[6]),'Lane crosses a revised plan '+id)
        owner=[r[6],way,laneStamp(link)]
      }
    }else if(retirements){
      assert(edit.length===5&&edit[2]===null,'Expected an overlap disposition')
      if(edit[3]==='no'){
        if(!excluded||id>=0){miss('different site');continue}
      }else{
        const [at,fid,ring]=edit[4],page=at.join('_')
        const host=page===key?sheet:unpackSheet(get('sheets',page),false,get('roofs',page))
        const q=host.b.find(row=>row[0]===fid)
        if(!q||fid>=0||id<=0||q[1].join(',')!==ring.join(',')||q[11]?.length){
          miss('replacement absent or revised')
          continue
        }
        owner=[fid,stamp(q),page]
        // A crossing eave requires different tests from a fully nested
        // plan. Retain the evidence class without loading the survey.
        if(['row','edge','court'].includes(edit[3])){
          if(r[9]||r[13]?.length||r[14]?.length||at.join('_')!==key){
            miss('protected feature')
            continue
          }
          owner.push(edit[3])
        }
      }
    }
    const current=archived(sheet,r)
    const tall=skyline.find(q=>q[0]===id)
    const changing=()=>{
      if(!edit)return
      const update=[id,stamp(r),edit[2]]
      if(owner)update.push(...owner)
      // A replacement volume has its own eaves, storeys and form.
      // Never transfer a previous roof's ridge coordinates onto it.
      if(edit[5]){
        const [eave,peak,kind,storeys,form]=edit[5]
        assert(edit[2]&&edit[5].length===5&&edit[5].every(Number.isInteger))
        assert(eave>0&&peak>=eave&&kind>0&&storeys>0&&form>=0)
        assert(!r[12]?.length&&!r[13]?.length&&!r[14]?.length,'Existing detailed roof on '+id)
        update.push(edit[5])
      }
      if(edit[6]){
        update[3]??=null
        update.push(edit[6])
        for(const child of edit[6])emitted.add(child[0])
      }
      const list=adjustments[key]??=[]
      list.push(update)
    }
    if(tall){
      if(stamp(tall)!==stamp(r)){miss('revised tower');continue}
      towers.push([key,id])
      changing()
      continue
    }
    let range
    const earlier=old.find(q=>q.r?.[0]===id)
    if(earlier){
      const {first,end}=earlier
      range=[first,end-first,shapeHash(p,n,first,end-first)]
      overrides.push([key,id])
    }else{
      const candidate=packRoofs(i,j,[current])
      range=contiguous(candidate,p,n)
      // The original measured house pass ended each fitted plane at
      // the eave quantile. Replay that branch with the domestic swatch
      // intact but without the subsequent residential eave extension.
      if(!range&&Array.isArray(current[9])&&r[12]?.length){
        const clipped=current.slice()
        clipped[6]=7
        range=contiguous(packRoofs(i,j,[clipped]),p,n)
      }
      // Older outbuilding pages used the uncapped survey peak.
      if(!range&&r[6]===9){
        const before=current.slice()
        before[15]=false
        range=contiguous(packRoofs(i,j,[before]),p,n)
      }
      // Some civic properties became public after the export. Replay
      // the original single-family palette only for the coordinate match.
      if(!range&&(r[6]===1||r[6]===2)&&!Array.isArray(current[9])){
        const before=archived(sheet,r,true)
        if(r[12]?.length)before[6]=7
        range=contiguous(packRoofs(i,j,[before]),p,n)
      }
      if(!range&&edit?.[2]===null){
        // Historic town() omitted structures under 18 square metres
        // measured by their axis-aligned bounds. A small shed enclosed
        // by a replacement needs only a street and collision correction.
        const {a,b,c,d}=pathBounds(r[1],.1,sheet.x,sheet.z)
        if((c-a)*(d-b)<18){
          changing()
          walkOnly.push([key,id])
          continue
        }
      }
      if(!range){
        miss('historical geometry mismatch')
        continue
      }
    }
    if(edit?.[2]&&r[13]?.length&&(!edit[6]||!keepsPlant(r[13],edit[2]))){
      miss('rooftop plant')
      continue
    }
    changing()
    // Restore the title only after matching the historical dwelling,
    // for which slot 9 was a facade palette instead of its source name.
    if(Array.isArray(current[9])&&(uses[key]?.includes(id)||edit?.[5]))current[9]=r[9]||''
    const [first,count]=range
    for(const [base,len] of spans)assert(base+len<=first||base>=first+count,'Duplicate ownership')
    // Keep original coordinates, class and grade for runtime verification.
    // A rejected inferred footprint needs its range retired, not redrawn.
    spans.push([...range,edit&&edit[2]===null?null:current])
  }
  assert.deepEqual(emitted,additions,'Unregistered split in '+key)
  if(spans.length)registrations[key]=[n,size,...spans.sort((a,b)=>a[0]-b[0])]
}

const header='// Generated by scripts/auckland/architecture-registration.mjs\n'
function table(key,object,pack){
  const out=['export const '+key+'={']
  for(const [k,v] of Object.entries(object)){
    const json=JSON.stringify(v)
    const compressed=pack?JSON.stringify(gzipSync(json,{level:9}).toString('base64')):''
    out.push('  '+JSON.stringify(k)+':'+(pack&&compressed.length+40<json.length?compressed:json)+',')
  }
  out.push('}','')
  return out.join('\n')
}
if(lanes){
  for(const [key,rows] of Object.entries(changes)){
    assert(rows.length&&adjustments[key]?.length===rows.length&&registrations[key]?.length===rows.length+2,
      'Expected one distinct plan and one historical span per through lane on '+key)
  }
  assert(!towers.length&&!overrides.length&&!reserved.length&&!walkOnly.length&&!skipped.length,
    'Every reviewed lane must have its own unchanged original span')
  const data=table('lanePlans',adjustments,false)+table('laneRanges',registrations,false)
  writeFileSync(join(target,'architecture-lane-data.js'),header+data)
}else if(access){
  const data=table('accessPlans',adjustments,false)+table('accessRanges',registrations,false)
  writeFileSync(join(target,'architecture-access-data.js'),header+data)
}else if(retirements){
  const data=table('retiredPlans',adjustments,false)+table('retiredRanges',registrations,false)
  writeFileSync(join(target,'architecture-overlap-data.js'),header+data)
}else{
  writeFileSync(join(target,'architecture-reconcile-data.js'),header+table('outlinePages',adjustments,false))
  writeFileSync(join(target,'architecture-registration-data.js'),header+table('registeredPages',registrations,true))
}
const status={adjusted:Object.values(adjustments).flat().length,
  registered:Object.values(registrations).reduce((n,p)=>n+p.length-2,0),
  pages:Object.keys(registrations).length,towers,overrides,reserved,walkOnly,skipped}
console.log(JSON.stringify(status,null,1))
if(args.report)writeFileSync(args.report,JSON.stringify(status)+'\n')
