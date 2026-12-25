// Generate from the source checkout that still contains pre-fit infill
// outlines. Prior registrations, terrace joins and all survey measurements
// must already be installed. These commands write into WORK, never AKV2.
//
// python scripts/auckland/infill_fit.py CITY_CACHE WORK
// python scripts/auckland/infill_clearance.py WORK
// node scripts/auckland/architecture-infill.mjs --baseline=APP --work=WORK
//
// Copy WORK/architecture-infill-data.js to src/auckland after validation.
// For the later orientation and placement survey use --align=1 and
// --refits=WORK/planes.json. See plan-alignment.py for the input gates.
// For translations with aerial controls use --offset=1 as in offset-survey.md.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gunzipSync,gzipSync} from 'node:zlib'

const args=Object.fromEntries(process.argv.slice(2).map(v=>v.replace(/^--/,'').split('=')))
assert(args.baseline&&args.work,'Specify --baseline=APP and --work=WORK')
const baseline=resolve(args.baseline),work=resolve(args.work)
const offsets=args.offset==='1',aligning=offsets||args.align==='1'
const kind=offsets?'offset':aligning?'alignment':'infill'
const tmp=join(work,'reg')
const read=file=>JSON.parse(readFileSync(file,'utf8'))
const source=name=>import(pathToFileURL(join(baseline,'src',name+'.js')).href)
const sheet=(name,key)=>gunzipSync(Buffer.from(readFileSync(
  join(baseline,'Auckland-data',name,key+'.js'),'utf8').split('"')[3],'base64'))

mkdirSync(tmp,{recursive:true})
execFileSync(process.execPath,[join(baseline,'scripts/auckland/architecture-registration.mjs'),
  '--baseline='+baseline,'--changes='+join(work,'clear.json'),'--output='+tmp,
  '--report='+join(tmp,'reg-report.json')])

const generated=name=>import(pathToFileURL(join(tmp,'architecture-'+name+'-data.js')).href)
const {registeredPages}=await generated('registration')
const {outlinePages}=await generated('reconcile')
const {outlinePages:existing}=await source('auckland/architecture-reconcile-data')
const {registeredPages:history}=await source('auckland/architecture-registration-data')
const {recovered}=await source('auckland/architecture-recovery-data')
const {hash,pathBounds}=await source('auckland/world')
const {housePeriod}=await source('auckland/architecture-front')
const {finishes}=await source('auckland/architecture-residence')
const {roofColour}=await source('auckland/homes')
const {withSeed}=await source('mesh')
const {structureStamp}=await source('auckland/architecture-plan-stamp')
const {hasEntry}=aligning?await source('auckland/architecture-entrances'):{}
const {solarPage}=aligning?await source('auckland/architecture-solar'):{}
const {surveyedEaves}=aligning?await source('auckland/architecture-eaves'):{}
// Don't displace an opening, a paired neighbour or a surveyed return.
const locked=new Set()
if(offsets){
  for(const [,id] of read(join(tmp,'reg-report.json')).overrides)locked.add(id)
  for(const name of ['garden-data','unserved-data','driveway-data','entry-bays','lane-apron-data','garage-data']){
    const {default:rows}=await source('auckland/architecture-'+name)
    for(const [id,q] of rows){
      locked.add(id)
      if(name==='unserved-data'&&q.length>1)locked.add(q[1])
    }
  }
  const {observedFaces}=await source('auckland/architecture-band-plan')
  for(const [id] of observedFaces)locked.add(id)
}
const {bandSurvey,surveyedProjection}=offsets?await source('auckland/architecture-band-plan'):{}
const {infillPage,alignmentPage}=aligning?await source('auckland/architecture-infill'):{}
const {retiredPlans}=aligning?await source('auckland/architecture-overlap-data'):{}

const fits=read(args.refits||new URL('./infill-refits.json',import.meta.url))
const refits=new Map(fits.map(([id,before,after])=>[id,{before,after}]))
const decode=p=>typeof p==='string'?JSON.parse(gunzipSync(Buffer.from(p,'base64'))):p
const peak=q=>Math.max(...q.filter((_,k)=>k%5===2))

// Use the longest edge after rounding to decimetres. Short return walls
// can introduce several degrees of quantisation error.
function deviation(q,path){
  let w=0,angle=0
  for(let j=0,k=path.length-2;j<path.length;k=j,j+=2){
    const x=path[j]-path[k],z=path[j+1]-path[k+1],d=x*x+z*z
    if(d>w){w=d;angle=Math.atan2(z,x)*180/Math.PI}
  }
  return Math.abs((angle-q[0]*.25+1125)%90-45)
}

// The original AKV2 body swatch was seeded at the old contour's bounds.
// Recompute at the corrected centre with exactly the normal exporter seed.
function colour(s,before,archive,path,shape){
  if(!Array.isArray(archive[9]))return
  const r=before.slice()
  r[1]=path
  if(shape)r[12]=shape
  const id=r[0],m={...pathBounds(path,.1,s.x,s.z),r,id,s}
  withSeed(hash(m.x,m.z,id),()=>{
    archive[5]=roofColour(r[5])
    const p=finishes(m,housePeriod(null,m),archive[5],true)
    archive[9]=[p.body,p.salt,p.shed?10:p.period==='villa'?11:p.brick?15:p.bungalow?13:12]
  })
}

const output=['// Generated by scripts/auckland/architecture-infill.mjs','export const '+kind+'Pages={']
const ids=[],fitted=[],counts={},excluded={}
function skip(reason){excluded[reason]=(excluded[reason]||0)+1}

for(const [key,v] of Object.entries(registeredPages)){
  const [i,j]=key.split('_').map(Number),s={x:i*1200,z:j*1200}
  const prior=decode(history[key])?.slice(2)||[]
  const changes=new Map(outlinePages[key].map(q=>[q[0],q]))
  const [n,size,...spans]=decode(v),result=[n,size]
  const raw=sheet('sheets',key)
  const sourceRows=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  const old=new Map(sourceRows.map(r=>[r[0],r]))

  for(const [first,count,digest,r] of spans){
    const [id,path]=r
    if(existing[key]?.some(q=>q[0]===id)||prior.some(q=>first<q[0]+q[1]&&first+count>q[0])){
      skip('registered');continue
    }
    if(recovered[id]||r[14]?.length||r[13]?.length){skip('plant or recovered ridge');continue}
    const [,stamp,p]=changes.get(id)
    const moved=aligning&&id> -100000000000
    if(aligning){
      if(hasEntry({id})||solarPage(s.x,s.z)?.has(id)||surveyedEaves(s,r)!==r||
        infillPage(i,j)?.byId.has(id)||retiredPlans[key]?.some(q=>q[0]===id||q[3]===id)){
        skip('measured feature');continue
      }
      if(offsets){
        if([2,3,4,6,7,8].some(k=>r[k]!==old.get(id)[k])){
          skip('updated heights or type');continue
        }
        if(locked.has(id)||alignmentPage(i,j)?.byId.has(id)||bandSurvey(r)||surveyedProjection(r)){
          skip('overlapping survey');continue
        }
        if(path.some((v,k)=>!(k%2)&&Math.hypot(v-path[(k+2)%path.length],path[k+1]-path[(k+3)%path.length])<=2.5)){
          skip('short return');continue
        }
        assert([1,2].includes(r[6])&&moved)
        const distance=Math.hypot(p[0]-path[0],p[1]-path[1])
        assert(distance>=6&&distance<=21.65)
      }else assert(id<0)
      assert(p.length===path.length&&p.every(Number.isInteger))
      if(moved){
        // Never reshape a mapped ring or weaken an existing shared wall.
        assert(p.every((v,k)=>v-path[k]===p[k%2]-path[k%2]))
        assert(Math.hypot(p[0]-path[0],p[1]-path[1])<=31)
      }else assert(path.length===8)
    }else assert(id< -100000000000&&path.length>=10&&path.every(v=>v%10===5))
    assert.equal(stamp,structureStamp(old.get(id)))
    assert.equal(stamp,structureStamp(r))
    assert.deepEqual(old.get(id).slice(2,5),r.slice(2,5))
    assert.deepEqual(old.get(id).slice(6,9),r.slice(6,9))
    let shape
    if(!moved&&r[12]?.length&&deviation(r[12],p)>8){
      const fit=refits.get(id)
      if(!fit){skip('uncertain direction');continue}
      assert.deepEqual(r[12],fit.before)
      assert.equal(peak(fit.before),peak(fit.after))
      assert(fit.after.length%5===1&&fit.after.every(Number.isInteger)&&deviation(fit.after,p)<=8)
      shape=fit.after
      fitted.push([id,r[12],shape])
    }
    colour(s,old.get(id),r,offsets?path:p,shape||r[12])
    // Keep the registration prefix identical to normal historical rows.
    // Remaining columns hold the replacement contour and optional planes.
    result.push(shape?[first,count,digest,r,p,stamp,shape]:[first,count,digest,r,p,stamp])
    ids.push(id)
    counts[r[6]]=(counts[r[6]]||0)+1
  }
  if(result.length>2){
    const encoded=gzipSync(JSON.stringify(result),{level:9}).toString('base64')
    output.push('  '+JSON.stringify(key)+':'+JSON.stringify(encoded)+',')
  }
}
const pages=output.length-2
assert(ids.length&&new Set(ids).size===ids.length)
output.push('}','')
writeFileSync(join(work,'architecture-'+kind+'-data.js'),output.join('\n'))
writeFileSync(join(work,'final.json'),JSON.stringify(ids)+'\n')
writeFileSync(join(work,'fits.json'),JSON.stringify(fitted)+'\n')
console.log({pages,accepted:ids.length,counts,refits:fitted.length,excluded})
