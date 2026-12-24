// Resolve the exact unmeasured roof surface used by both Auckland renderers.
// The companion Python pass fits only two levels to this fixed geometry.
import {gunzipSync} from 'node:zlib'
import {existsSync,readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'

const [task,root,work]=process.argv.slice(2)
const src=join(root,'src','auckland')
const app=path=>import(pathToFileURL(join(src,path+'.js')).href)
const {unpackSheet,bridgeClearances}=await app('archive')
const {corners,edges,houseWall,housePeak,ridge}=await app('roofs')
const {pathBounds}=await app('world')
const {recoverRoof}=await app('architecture-recovery')
const {tierRecord}=await app('architecture-tier-plan')
const {surveyFacets}=await app('architecture-roof-survey-data')
const {ridgeProfiles}=await app('architecture-fold-plan')
const {serviceRole}=await app('architecture-service-plan')
const {attachedCandidate}=await app('architecture-attached')
const {dwelling}=await app('architecture-front')
const {publicShell}=await app('architecture-public-data')
const {commercialUse}=await app('architecture-retail-use')
const {stationRoof}=await app('station-plans')
const {landmark}=await app('architecture-landmarks')
const {terrace}=await app('architecture-terraces')
const {profile}=await app('architecture-elevation')
const {outlinePages}=await app('architecture-reconcile-data')

const data=join(root,'Auckland-data')
function read(folder,key){
  const p=join(data,folder,key+'.js')
  return existsSync(p)?gunzipSync(Buffer.from(readFileSync(p,'utf8').split('"')[3],'base64')):null
}
function page(key){
  return unpackSheet(read('sheets',key),false,read('roofs',key))
}

// A specific building builder, existing plane, measured split, registered
// institution or recent footprint change always wins. Also reserve any
// rooftop equipment anchored to historical heights.
const dedicated=new Set(Object.values(outlinePages).flat().map(q=>q[0]))
for(const f of readdirSync(src)){
  if(!/^(architecture-|university|airport|ferry-|station-|vegetation-garden|port-|glenfield|outlook-build|homes).*\.js$/.test(f))continue
  if(/(data|changes|structure|stamp|survey|use|clearance|plans|roof-level|recovery|return|character|commercial|vegetation-distance|vegetation-lod|lighting|grade)/.test(f))continue
  const code=readFileSync(join(src,f),'utf8')
  for(const [,id] of code.matchAll(/(?:={1,3}|!==|\[|,|:|\bcase\s)\s*(-?\d{7,12})(?=[, ;:}&)|\]\n])/g))dedicated.add(+id)
}
function ordinary(s,r){
  const [id,path,datum,wall,peak,colour,k,n,style]=r
  if(id< -1e11||k<1||k>7&&k!==9||style>3||wall<21||wall>220||n<1||n>9||
     !colour||path.length<6||path.length>220||peak-wall>68||
     (style?peak-wall<4:peak!==wall))return
  for(let i=10;i<15;i++)if(r[i]?.length)return
  if(recoverRoof(r)!==r||dedicated.has(id)||bridgeClearances.has(id)||stationRoof(id)||
     serviceRole(id)||publicShell(r)||commercialUse(r)||surveyFacets[id]||ridgeProfiles.has(id)||attachedCandidate(r))return
  const m={id,s,r,...pathBounds(path,.1,s.x,s.z)}
  const spanX=m.c-m.a,spanZ=m.d-m.b
  if(spanX*spanZ<18||spanX*spanZ>12500||terrace(m)||landmark(m.x,m.z,id))return
  const p=profile(m)
  if(p.special||p.hall||p.use)return
  const ring=corners(path,s),walls=edges(ring)
  if(walls.length<3||tierRecord(m,ring))return
  const house=k===9||dwelling(r)
  if(house&&(Math.abs(houseWall(r,ring,walls)-wall*.1)>.001||
     Math.abs(housePeak(r,ring,walls)-peak*.1)>.001))return
  const {planes,span}=ridge(ring,walls,style)
  return {id,base:datum*.1,wall:wall*.1,peak:peak*.1,roofstyle:style,kind:k,n,span,planes,ring}
}

function catalogue(){
  const dir=join(work,'plates')
  mkdirSync(dir,{recursive:true})
  const sheets=readdirSync(join(data,'sheets')).filter(k=>k.endsWith('.js')).sort()
  let count=0,pages=0,processed=0
  const kinds=Array(10).fill(0),styles=[0,0,0,0]
  for(const file of sheets){
    const key=file.slice(0,-3)
    const s=page(key)
    const rows=[]
    for(const r of s.b){
      const q=ordinary(s,r)
      if(!q)continue
      rows.push(q)
      kinds[q.kind]++
      styles[q.roofstyle]++
    }
    if(rows.length){
      writeFileSync(join(dir,key+'.json'),JSON.stringify(rows))
      count+=rows.length
      pages++
    }
    if(++processed%250===0)console.log(processed,pages,count)
  }
  console.log({count,pages,kinds,styles})
}
if(task==='catalogue')catalogue()

// Generate against the same unmodified AKV2 pages as the application.
// Existing insertions are disjoint. A repacked skyline carries the new
// height in its own positions, so the historical span will not match it.
const {shapeHash,obsoleteShapes}=await app('architecture-clearance')
const {oldEnvelopes}=await app('architecture-recovery-far')
const {oldTerraces}=await app('architecture-attached-far')
const {oldRoofLevels}=await app('roof-levels')
const {oldHalls}=await app('architecture-hall-far')
const {oldOutbuilding,correctSheds}=await app('architecture-shed-far')
const {serviceOutlook}=await app('architecture-service-far')
const {oldFickling}=await app('architecture-link-fickling')
const {oldFolds}=await app('architecture-fold-plan')
const {registeredBuildings}=await app('architecture-registration')
const {pakurangaRanges}=await app('terrain-pakuranga-survey')
const {stationRanges}=await app('outlook-station-ranges')
const {eaveStamp,fitPackedEaves}=await app('architecture-eaves')
const {frontage}=await app('architecture-front')
const {stepPlan}=await app('architecture-steps')
const {shelter}=await app('architecture-overhang')
const {openingHeight}=await app('roofs')
const {schoolBuilding}=await app('architecture-schools')
const {retailWalk}=await app('architecture-walk')
const {floorCount}=await app('architecture-mall')
const {cuttingRoof}=await app('architecture-rail-walls')
const {crownProfiles}=await app('architecture-roof-crowns')
const {packRoofs}=await import(pathToFileURL(join(root,'scripts/auckland/packed-roofs.mjs')))
const {district}=await import(pathToFileURL(join(root,'test/district.mjs')))

function previous(i,j,p,n,size){
  const first=oldTerraces(i,j,p,n,size,oldEnvelopes(i,j,p,n))
  const halls=oldHalls(i,j,p,n,size,oldRoofLevels(i,j,p,n,size,first))
  const sheds=serviceOutlook(i,j,p,n,size,oldOutbuilding(i,j,p,n,size,halls))
  const folded=oldFolds(i,j,p,n,size,oldFickling(i,j,p,n,size,sheds))
  const roofs=registeredBuildings(i,j,p,n,size,folded)
  const cleared=pakurangaRanges(i,j,p,n,size,obsoleteShapes(i,j,p,n,size,roofs),shapeHash)
  return stationRanges(i,j,p,n,size,cleared)||[]
}

// Validate the actual sliding door, garage threshold and each front step
// against the new eave before accepting a downward correction. The fitter
// does not move the entrance, select a different bay or shorten a stair.
function checkOpenings(world,m,lines,changed){
  const layout=frontage({region:world},m,lines)
  if(!layout)return false
  const cover=openingHeight({...m,r:changed},lines)
  const wall=changed[3]*.1
  const fits=(portal,h,clearance)=>{
    if(!portal)return true
    if(!Number.isFinite(h))return false
    if(wall-h>=clearance)return true
    if(wall+1e-4<m.r[3]*.1&&wall-h<1.995)return false
    const w=portal.w*.5+.074
    for(const t of [-w,0,w]){
      if(cover(portal.x+portal.nz*t,portal.z-portal.nx*t)-h<clearance)return false
    }
    return true
  }
  if(changed[3]<m.r[3]){
    const overhang=shelter(m,world,lines,layout)
    if(overhang){
      const eave=(changed[2]+changed[3])*.1
      for(const quad of overhang.covered)for(const [x,z] of quad){
        if(world.terrain(x,z)+2.334>eave)return false
      }
    }
  }
  for(const unit of layout.units||[layout]){
    const {door,garage,service}=unit
    if(door){
      const tread=unit.steps?.y??stepPlan(world,m,layout)?.y??door.y
      if(!fits(door,Math.max(tread,door.y??tread),2.388))return false
    }
    if(garage&&!fits(garage,garage.y,2.087))return false
    if(service&&!fits(service,service.y,1.988))return false
  }
  return true
}

// A common top along a long party wall may be one continuous roof split
// into multiple cadastral records. Do not introduce a step at that join.
function sharedPlate(world,m,lines){
  const r=m.r,level=r[2]+r[3]
  const range=.5*Math.max(m.c-m.a,m.d-m.b)+.124
  for(const other of world.houses(m.x,m.z,range,true)){
    const h=other.r
    if(m.id===other.id||h[8]||h[6]===11||h[6]===13||Math.abs(level-h[2]-h[3])>1)continue
    if(other.a>m.c+.124||other.c<m.a-.124||other.b>m.d+.124||other.d<m.b-.124)continue
    const side=edges(corners(h[1],other.s))
    for(const a of lines)for(const b of side){
      if(a.nx*b.nx+a.nz*b.nz>-.999)continue
      const dx=b.cx-a.cx,dz=b.cz-a.cz
      const offset=Math.abs(dx*a.nx+dz*a.nz)
      const along=Math.abs(dx*a.nz-dz*a.nx)
      if(offset<.124&&Math.min(a.w,b.w,(a.w+b.w)*.5-along)>2.25)return true
    }
  }
  return false
}

function supported(atlas,s,r,fit){
  if(!r||!ordinary(s,r)||r[3]+fit.dw!==fit.wall||r[4]+fit.dp!==fit.peak)return 'source'
  if(fit.wall>220||fit.peak-fit.wall>68||crownProfiles(r))return 'envelope'
  const m={s,r,id:r[0],...pathBounds(r[1],.1,s.x,s.z)}
  const home=r[6]===9||dwelling(r),copy=r.slice(0,15)
  copy[3]=fit.wall
  copy[4]=fit.peak
  const ring=corners(r[1],s),lines=edges(ring)
  const {span}=ridge(ring,lines,r[8])
  const delta=r[4]-r[3],rise=copy[4]-copy[3]
  const stretch=Math.round(120*Math.log2(Math.hypot(span,rise*.1)/Math.hypot(span,delta*.1)))
  if(stretch< -128||stretch>127)return 'pitch'
  atlas.area(m.x,m.z,118+Math.max(m.c-m.a,m.d-m.b)*.5)
  if(!r[8]&&sharedPlate(atlas.world,m,lines))return 'party wall'
  if(home){
    if(Math.abs(houseWall(copy,ring,lines)-copy[3]*.1)>.001||
       Math.abs(housePeak(copy,ring,lines)-copy[4]*.1)>.001)return 'existing pitch'
    if(schoolBuilding(m,atlas.world))return 'campus'
    if(!checkOpenings(atlas.world,m,lines,copy))return 'openings'
  }else{
    const p=profile(m)
    const walk=retailWalk(m,atlas.world)
    if(cuttingRoof(m)||walk.cover||walk.fronts||walk.lines)return 'specific'
    if(floorCount(p,r[3]*.1,r[7])!==floorCount(p,copy[3]*.1,r[7]))return 'floors'
    if(copy[3]<(r[6]===6?29:31))return 'short'
  }
  // The compact palette flags a house in the skyline builder. Only the
  // position bytes matter for registration, not the choice of paint.
  const old=r.slice(0,15)
  if(home)old[9]=copy[9]=[0x979895,0,r[6]===9?10:12]
  return {m,old,copy,stretch}
}

function contiguous(p,n,block,count){
  const needle=block.subarray(0,Math.min(6,count))
  const firstAxis=p.subarray(0,n)
  let start=-1
  outer:for(let k=firstAxis.indexOf(needle);k!==-1&&k+count<=n;k=firstAxis.indexOf(needle,k+1)){
    for(let a=0;a<6;a++){
      if(!p.subarray(a*n+k,a*n+k+count).equals(block.subarray(a*count,(a+1)*count)))continue outer
    }
    if(start!==-1)return -1
    start=k
  }
  return start
}
const short=(p,n,axis,k)=>(p[n*axis+k]|p[n*(axis+1)+k]<<8)<<16>>16

function packed(key){
  const raw=read('outlook',key)
  if(!raw||raw.readUInt32BE(0)!==0x414b5632)return
  const [i,j]=key.split('_').map(Number)
  const start=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(start),size=raw.readUInt32LE(start+4)
  const p=raw.subarray(start+8,start+8+n*16+size)
  const prior=previous(i,j,p,n,size)
  const position=new Int16Array(n*3),uv=new Int16Array(n*2)
  for(let k=0;k<n;k++){
    position[3*k]=short(p,n,0,k)
    position[3*k+1]=short(p,n,2,k)
    position[3*k+2]=short(p,n,4,k)
    uv[2*k+1]=short(p,n,14,k)
  }
  if(task!=='flat-sheds')correctSheds(position,p,n)
  return {i,j,n,p,prior,position,uv}
}

// Rebuild both envelopes offline. Require an unambiguous contiguous match
// in the existing page and a vertical-only change in the new one. Bound
// the error of rescaling already quantised vertices to one packing unit.
function register(sheet,candidate,fit){
  const {i,j,n,p,prior,position,uv}=sheet
  const {m,old,copy,stretch}=candidate
  const block=packRoofs(i,j,[old]),fresh=packRoofs(i,j,[copy])
  const count=block.readUInt32LE(0)
  if(!count||fresh.readUInt32LE(0)!==count||fresh.length!==block.length)return 'topology'
  const a=block.subarray(8),b=fresh.subarray(8)
  const first=contiguous(p,n,a,count),end=first+count
  if(first<0)return 'unregistered'
  if(prior.some(q=>first<q.end&&q.first<end))return 'reserved'
  if(!a.subarray(16*count).equals(b.subarray(16*count)))return 'indices'
  // The only permitted surfaces are triangles, eave quads and walls.
  let body=first
  while(body<end&&p[11*n+body]===19)body++
  if((body-first)%3||body-first<3||end-body<12||(end-body)%4)return 'surface'
  for(let k=body;k<end;k+=4){
    const tag=11*n+k,c=p[tag]
    if(c===18&&p[tag+1]===18&&p[tag+2]===18&&p[tag+3]===18)continue
    if(c>>5!==4||p[tag+1]!==c+32||p[tag+2]!==c+96||p[tag+3]!==c+64||
       Math.abs(position[3*k+1]/32+6.86-old[2]*.1)>.017)return 'wall'
    if(uv[2*k+7]!==short(b,count,14,k-first+3))return 'row change'
  }
  const q={id:m.id,stamp:eaveStamp(m.r),first,end,hash:shapeHash(p,n,first,count),
    rise:old[4]-old[3],wall:fit.dw,peak:fit.dp,stretch:2**(stretch/120)}
  if(!fitPackedEaves(q,p,n,position,uv))return 'incompatible'
  let drift=0
  for(let k=0;k<count;k++){
    const at=(k+first)*3
    if(short(b,count,0,k)!==position[at]||short(b,count,4,k)!==position[at+2])return 'footprint'
    drift=Math.max(drift,Math.abs(short(b,count,2,k)-position[at+1]))
  }
  if(drift>1)return 'quantisation'
  prior.push({first,end})
  return {...q,stretch,drift}
}

function encode(records){
  const bytes=[]
  const integer=v=>{
    while(v>=128){
      bytes.push((v&127)+128)
      v=Math.floor(v/128)
    }
    bytes.push(v)
  }
  const digest=h=>bytes.push(h,h>>8,h>>16,h>>24)
  const code=q=>q.id<0?-q.id*2-1:q.id*2
  records.sort((a,b)=>code(a)-code(b))
  let last=0
  for(const q of records){
    const next=code(q)
    assert(next>last)
    integer(next-last)
    digest(q.stamp)
    integer(q.first)
    integer(q.end-q.first)
    digest(q.hash)
    bytes.push(q.rise,q.wall,q.peak)
    if(q.rise)bytes.push(q.stretch)
    last=next
  }
  return Buffer.from(bytes).toString('base64')
}

function align(){
  const atlas=district(),dir=join(work,'fits'),out=process.argv[5]
  const result=[],audit=[],reject={}
  const skip=name=>reject[name]=(reject[name]||0)+1
  let count=0,maxDrift=0
  for(const file of readdirSync(dir).filter(name=>name.endsWith('.json')).sort()){
    const entries=JSON.parse(readFileSync(join(dir,file),'utf8'))
    if(!entries.length)continue
    const key=file.slice(0,-5),s=atlas.get(key)
    const sheet=packed(key),rows=[]
    if(!s||!sheet)continue
    const footprints=new Map(s.b.map(r=>[r[0],r]))
    for(const fit of entries){
      const r=footprints.get(fit.id)
      const candidate=supported(atlas,s,r,fit)
      if(typeof candidate==='string'){skip(candidate);continue}
      const q=register(sheet,candidate,fit)
      if(typeof q==='string'){skip(q);continue}
      rows.push(q)
      const {x,z}=candidate.m
      audit.push({...fit,key,x,z,kind:r[6],form:r[8],drift:q.drift})
      maxDrift=Math.max(maxDrift,q.drift)
      count++
    }
    if(rows.length)result.push(`  '${key}':'${encode(rows)}',`)
    if(rows.length&&result.length%100===0)console.log('aligned',result.length,count)
  }
  writeFileSync(join(work,'accepted.json'),JSON.stringify(audit))
  const header='// LINZ Auckland surface and terrain, 1 m. See scripts/auckland/architecture-eaves.py.\n'
  const text=header+'export const eavePages={\n'+result.join('\n')+'\n}\n'
  writeFileSync(out,text)
  console.log({count,pages:result.length,bytes:text.length,maxDrift,reject})
}
if(task==='align')align()
if(task==='flat-sheds'){
  const {registerFlatSheds}=await import('./register-flat-sheds.mjs')
  registerFlatSheds({district,packRoofs,packed,contiguous,checkOpenings,encode,work})
}
