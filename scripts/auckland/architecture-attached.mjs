// Run node scripts/auckland/architecture-attached.mjs [--write].
// The address, access, roof and adjoining-cell logic are the same as in
// the street worker. Match each silhouette to the immutable old page.
// A fully regenerated page can also contain the new geometry already.
import {readFileSync,readdirSync,existsSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {attachedCandidate,attachedPlan,attachedSides} from '../../src/auckland/architecture-attached.js'
import {district} from '../../test/district.mjs'
import {pathBounds,hash} from '../../src/auckland/world.js'
import {corners,edges} from '../../src/auckland/roofs.js'
import {packRoofs} from './packed-roofs.mjs'
import {withSeed} from '../../src/mesh.js'
import {roofColour} from '../../src/auckland/homes.js'
import {housePeriod,dwelling} from '../../src/auckland/architecture-front.js'
import {finishes} from '../../src/auckland/architecture-residence.js'
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
const load=(folder,key)=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+folder+'/'+key+'.js','utf8').split('"')[3],'base64'))
const pages=()=>{
 const out=new Set()
 for(const id of readdirSync('Auckland-data/sheets')){
   if(!id.endsWith('.js'))continue
   const key=id.slice(0,-3)
   const a=load('sheets',key)
   const rows=JSON.parse(a.subarray(-a.readUInt32LE(16))).b
   for(const r of rows)if(r[6]===3&&attachedCandidate(r)){
     const [i,j]=key.split('_').map(Number)
     const {x,z}=pathBounds(r[1],.1)
     for(let u=Math.floor((x-52)/1200);u<=Math.floor((x+52)/1200);u++)
       for(let v=Math.floor((z-52)/1200);v<=Math.floor((z+52)/1200);v++)
         if(existsSync('Auckland-data/sheets/'+(u+i)+'_'+(v+j)+'.js'))out.add((u+i)+'_'+(v+j))
   }
 }
 return [...out].sort()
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
    if(start!==-1)throw Error('Ambiguous historical geometry')
    start=k
  }
  if(start>=0)return [start,count,shapeHash(p,n,start,count)]
}
// Earlier domestic pages were written before the eave extension.
// Their walls still encode every end point of the same measured ring.
// Require an exact horizontal and floor match around the whole circuit.
function priorRoof(m,p,n){
  const {r,s}=m
  if((r[6]!==1&&r[6]!==2)||!r[12]?.length)return
  const short=(k,a)=>(p[k+a*n]|(p[k+(a+1)*n]<<8))<<16>>16
  const form=k=>p[k+11*n]
  const ring=edges(corners(r[1],s))
  const base=Math.round((r[2]*.1-6.86)*32)
  const match=(k,x,z)=>short(k,0)===Math.round((x-s.x-600)*32)&&
    short(k,4)===Math.round((z-s.z-600)*32)
  let block
  for(let k=1;k<n;k++){
    if(form(k-1)!==147&&form(k-1)!==19||!match(k,ring[0].x,ring[0].z)||short(k,2)!==base)continue
    let first=k,last=k
    while(first&&(form(first-1)===147||form(first-1)===19))first--
    if(!ring.every(e=>{
      const c=form(last)
      if(last+3>=n||c>>5!==4||form(last+1)!==c+32||form(last+2)!==c+96||form(last+3)!==c+64||
          !match(last,e.x,e.z)||!match(last+1,e.u,e.v)||short(last,2)!==base)return false
      last+=4
      while(last+3<n&&form(last)===18)last+=4
      return true
    }))continue
    if(block)throw Error('Duplicate old eave '+m.id)
    block=[first,last-first,shapeHash(p,n,first,last-first)]
  }
  return block
}
const {world,sheet}=district()
const selected=pages()
console.log('pages',selected.length)
const all=[],miss=[]
for(const key of selected){
 const b=sheet(key),s=world.tiles.get(key)
 const sites=[...world.houses(b.cx,b.cz,600)].filter(m=>attachedPlan(world,m))
 if(!sites.length)continue
 const [i,j]=key.split('_').map(Number)
 const raw=load('outlook',key)
 const o=16+14*raw.readUInt32LE(8)
 const n=raw.readUInt32LE(o),size=raw.readUInt32LE(o+4)
 const p=raw.subarray(o+8)
 for(const m of sites){
   const {id,r}=m
   const q=attachedPlan(world,m),other=attachedSides(world,m)
   const data=r.slice(0,15)
   withSeed(hash(m.x,m.z,id),()=>{
     data[5]=roofColour(r[5])
     if(dwelling(r)){
       const f=finishes(m,housePeriod(world,m),data[5],true)
       data[9]=[f.body,f.salt,f.shed?10:f.period==='villa'?11:f.brick?15:f.bungalow?13:12]
     }
   })
   data[15]=false
   const actual=packRoofs(i,j,[data])
   let k=contiguous(actual,p,n)||priorRoof(m,p,n)
   if(!k){
     // A full rebake no longer has the old apartment envelope. A zero
     // count records that state so the loader does not insert it twice.
     const rebuilt=contiguous(packRoofs(i,j,[data.slice(0,15)]),p,n)
     if(rebuilt)k=[rebuilt[0],0,rebuilt[2]]
   }
   if(!k){miss.push([id,key,r[6],actual.readUInt32LE(0),r[12]?.length]);continue}
   const {body,style}=q[0]
   const ring=corners(r[1],s),lines=edges(ring)
   const facets=lines.map(e=>q.filter(a=>a.wall.x===e.x&&a.wall.z===e.z).length)
   const coarse=lines.map(e=>other.filter(a=>a.wall.x===e.x&&a.wall.z===e.z&&a.french).length)
   all.push({key,n,size,k,id,r,colour:data[5],body,style,facets,coarse,doors:q.length})
 }
}
console.log('sites',all.length,'misses',miss.length,'first',miss.slice(0,14))

function archive(all){
 const records={}
 for(const {key,n,size,k,id,r,colour,body,style,facets,coarse} of all){
   const masks=facets.map((u,i)=>u||-coarse[i]||0)
   const material=['board','brick','metal','render'].indexOf(style)
   const row=[...k,id,r[1],...r.slice(2,5),colour,...r.slice(6,9),body,material,r[12]||[],masks]
   const page=records[key]??=[n,size]
   page.push(row)
 }
 const begin='// Generated by scripts/auckland/architecture-attached.mjs.\nexport const terracePages={\n'
 return begin+Object.entries(records).map(([key,entries])=>{
    const [n,size,...items]=entries
    items.sort((a,b)=>a[0]-b[0])
    for(let i=1;i<items.length;i++)if(items[i][0]<items[i-1][0]+items[i-1][1])throw Error('Overlapping units '+key)
    return '  "'+key+'":['+n+','+size+',\n    '+items.map(r=>JSON.stringify(r)).join(',\n    ')+']'
 }).join(',\n')+'\n}\n'
}
if(miss.length)throw Error('Unmatched former terrace. Check the site before writing.')
const data=archive(all)
console.log({sites:all.length,units:all.reduce((a,b)=>a+b.doors,0),raw:data.length,gzip:gzipSync(data).length})
const file='src/auckland/architecture-attached-data.js'
if(process.argv.includes('--write'))writeFileSync(file,data)
else if(readFileSync(file,'utf8')!==data)throw Error('Recheck changed terrace plans before writing.')
