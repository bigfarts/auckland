// Run after the common stamp/row and survey sidecar have been generated.
// Inspect every outer and court edge against the actual path-facing terrain.
import {gunzipSync} from 'node:zlib'
import {existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=process.argv[2]||fileURLToPath(new URL('../../',import.meta.url))
const src=root+'/src/auckland/'
const {corners,edges}=await import(src+'roofs.js')
const {unpackSheet,surfaceAt}=await import(src+'archive.js')
const {surveyRoof}=await import(process.argv[4]||src+'architecture-roof-survey.js')
const {commercialSites}=await import(src+'architecture-retail-use.js')
const {serviceRole}=await import(src+'architecture-service-plan.js')
const {hallSites}=await import(src+'architecture-hall-data.js')
const {surveyedAwnings}=await import(src+'architecture-awning-data.js')
const {terracePages}=await import(src+'architecture-attached-data.js')
const {recovered}=await import(src+'architecture-recovery-data.js')
const retail=new Map(commercialSites()),terraces=new Set()
for(const page of Object.values(terracePages))for(const row of page.slice(2))terraces.add(row[3])
function load(page,kind){
 const path=root+'/Auckland-data/'+kind+'/'+page+'.js'
 return existsSync(path)?gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64')):null
}
const rows=process.argv[3]?JSON.parse(readFileSync(process.argv[3],'utf8')):{}
const pages=JSON.parse(readFileSync(0,'utf8')),res={}
for(const [page,ids] of Object.entries(pages)){
  const s=unpackSheet(load(page,'sheets'),false,load(page,'roofs'),load(page,'earth'))
  const targets=new Set(ids)
  const native=new Map(s.b.map(row=>[row[0],row]))
  for(const id of targets){
    const original=native.get(id)
    if(!rows[id]&&!original)throw Error('Missing footprint '+id)
    const r=rows[id]||original
    const flags=[]
    if(serviceRole(id))flags.push('service')
    if(retail.has(id))flags.push('retail')
    if(hallSites[id])flags.push('hall')
    if(surveyedAwnings[id])flags.push('awning')
    if(terraces.has(id))flags.push('terrace')
    if(recovered[id])flags.push('recovered')
    if(r[6]===13)flags.push('covered')
    const roof=surveyRoof({s,r,id})
    if(!roof)throw Error('Stale plan '+id)
    const walls=[...edges(corners(r[1],s)),...(r[11]||[]).flatMap(h=>edges(corners(h,s).reverse()))]
    let min=1e4,max=-1e4,low=0,clipped=0,gaps=0,missing=0
    const outer=[]
    for(const e of walls){
      const parts=roof.runs(e)
      let pos=0
      for(const p of parts){
        if(Math.abs(p.a-pos)>.00001)gaps++
        pos=p.b
        const n=Math.ceil(p.w/.32)
        for(let i=0;i<n;i++){
          const t=(i+.5)/n,x=p.x+p.w*t*p.nz,z=p.z-p.w*t*p.nx
          const h=p.y0+(p.y1-p.y0)*t-surfaceAt(s,x+.2*p.nx,z+.2*p.nz)
          if(h<min)min=h
          if(h>max)max=h
          if(h<1.85)low+=p.w/n
          if(h<.67)clipped+=p.w/n
        }
      }
      if(Math.abs(e.w-pos)>.00001)missing++
      outer.push({start:[e.x,e.z],end:[e.u,e.v],w:e.w,paths:parts.map(p=>[p.a,p.b,p.y0,p.y1])})
    }
    res[id]={flags,min,max,low,clipped,gaps,missing,outer}
  }
}
process.stdout.write(JSON.stringify(res,(_,v)=>typeof v==='number'?+v.toFixed(4):v))
