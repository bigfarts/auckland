// Emit the actual old roof triangles from the ordinary city pipeline.
// Compare measured sidecars and stepped roofs, not just the nominal eave.
import {gunzipSync} from 'node:zlib'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=process.argv[2]||fileURLToPath(new URL('../../',import.meta.url))
const src=root+'/src/auckland/'
const {unpackSheet,bridgeClearances}=await import(src+'archive.js')
const {corners,edges}=await import(src+'roofs.js')
const {podiumHeight,upperFloors}=await import(src+'architecture-towerlines.js')
const {pathBounds}=await import(src+'world.js')
const {profile}=await import(src+'architecture-elevation.js')
const {publicShell}=await import(src+'architecture-public-data.js')
const {hallRoof}=await import(src+'architecture-podium.js')
const {terrace}=await import(src+'architecture-terraces.js')
const {stationRoof}=await import(src+'station-plans.js')
const {landmark}=await import(src+'architecture-landmarks.js')
// Dedicated builders can reference their own FIDs directly in the geometry.
// Be deliberately conservative. Generic measured sidecars, metadata, colour
// registries, classification and packed volume tables are not bespoke shells.
const direct=new Map()
for(const f of readdirSync(src)){
  if(!/^(architecture-|university|airport|ferry-|station-|vegetation-garden|port-|glenfield|outlook-build|homes).*\.js$/.test(f))continue
  if(/(data|changes|structure|stamp|survey|use|clearance|plans|roof-level|recovery|return|character|commercial|vegetation-distance|vegetation-lod|lighting|grade)/.test(f))continue
  const code=readFileSync(src+f,'utf8')
  for(const [,id] of code.matchAll(/(?:={1,3}|!==|\[|,|:|\bcase\s)\s*(-?\d{7,12})(?=[, ;:}&)|\]\n])/g))direct.set(+id,f)
}
function load(k,sub){
  const path=root+'/Auckland-data/'+sub+'/'+k+'.js'
  return existsSync(path)?gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64')):null
}
function record(s,r){
  const [id,path,baseDm,wallDm,topDm,colour,kind,,shape,title,levels=[],holes=[]]=r
  const m={id,s,r,...pathBounds(path,.1,s.x,s.z)}
  const p=profile(m)
  const flags=[]
  if(p.special||landmark(m.x,m.z,id))flags.push('landmark')
  if(p.hall)flags.push('hall')
  if(bridgeClearances.has(id)||stationRoof(id))flags.push('transit')
  if(publicShell(r))flags.push('publicShell')
  if(direct.has(id))flags.push(direct.get(id))
  if(terrace(m))flags.push('deck')
  const out={kind,plant:!!r[13]?.length,flags,title:typeof title==='string'?title:'',roof:!!r[12]?.length,levels:levels.length}
  if(flags.includes('deck') || (flags.length&&!projection))return out
  const wall=podiumHeight(p,wallDm*.1),base=baseDm*.1
  const ring=corners(path,s),voids=holes.map(q=>corners(q,s))
  const triangles=[]
  const face=(a,b,c)=>triangles.push(...[a,b,c].flatMap(([x,y,z])=>[x-s.x,z-s.z,y]))
  const sink={level:3,mode:19,face(_mat,_col,a,b,c,d){
    if(this.mode!==19)return
    face(a,b,c)
    if(d)face(a,c,d)
  },line(){}}
  const height=hallRoof(sink,m,ring,voids,edges(ring),base+wall,base+wall+(topDm-wallDm)*.1,shape,colour)
  if(height.nursery)flags.push('nursery')
  for(const {ring,walls,h} of upperFloors(s,p,wall,levels))
    hallRoof(sink,m,ring,[],walls,base+h,base+h,0,colour,h)
  if(!triangles.length||triangles.some(x=>!Number.isFinite(x)))flags.push('baseline')
  return {...out,triangles}
}
const projection=process.argv[3]==='--projection'
const request=JSON.parse(readFileSync(0,'utf8'))
const pages=projection?request.pages:request
const output={}
for(const [page,ids] of Object.entries(pages)){
  const s=unpackSheet(load(page,'sheets'),false,load(page,'roofs'))
  const want=new Set(ids)
  const measured=new Map(s.b.map(r=>[r[0],r]))
  const rows=projection?ids.map(id=>{
    const next=request.rows[id],existing=measured.get(id)
    // Keep measured ridge and plant payloads on unchanged baselines. They
    // can be encoded in a separate side stream invisible in the raw record.
    const stamp=r=>JSON.stringify([r[2],r[1],r[11]||[]])
    return existing&&stamp(existing)===stamp(next)?existing:next
  }):s.b
  for(const r of rows)if(want.has(r[0]))output[r[0]]=record(s,r)
}
process.stdout.write(JSON.stringify(output))
